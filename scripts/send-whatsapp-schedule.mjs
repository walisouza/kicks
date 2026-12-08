import { neon } from '@neondatabase/serverless';
import { fileURLToPath } from 'node:url';
import { ownersWithFlagSql } from '../lib/account-flags.mjs';
import { offerMessage } from '../lib/offer-message.mjs';
import { resolveOfferImage } from '../lib/offer-image.mjs';
import { automaticOfferIntervalMinutes, automaticOffersEnabled, automaticSlotGraceMinutes, currentSlot, isOfferWindowOpen } from '../lib/automatic-offers.mjs';
import { validAffiliateUrl, whatsappOfferLink } from '../lib/affiliate-url.mjs';
import { queueAutomaticOffer } from './queue-automatic-offer.mjs';
import { findScheduledMessage, isSameGroup, sendScheduledText, sessionStatus, wahaConfig, wahaRequest } from '../lib/whatsapp-schedule.mjs';

async function recordSent(sql, owner, publicationId, at) {
  await sql`
    WITH confirmed AS (
      UPDATE whatsapp_schedule SET status='sent',updated_at=now()
      WHERE publication_id=${publicationId} AND owner_id=${owner} AND status IN ('sending','review')
      RETURNING publication_id
    )
    UPDATE publications SET status='published',published_at=COALESCE(published_at,${at})
    WHERE owner_id=${owner} AND id IN (SELECT publication_id FROM confirmed)`;
}

/** Processa a fila de uma conta (antes era a única conta de CRM_WORKSPACE_ID). */
export async function processOwner(sql, owner, { config, request, site }) {
  await sql`
    UPDATE whatsapp_schedule
    SET status=CASE WHEN status='sending' THEN 'review' ELSE 'failed' END, updated_at=now()
    WHERE owner_id=${owner} AND (
      (status='sending' AND updated_at<now()-interval '5 minutes') OR
      (status='pending' AND scheduled_at<=now()-make_interval(
        mins => CASE WHEN automatic THEN ${automaticSlotGraceMinutes}::int ELSE 30 END
      ))
    )`;
  const [due] = await sql`SELECT 1 FROM whatsapp_schedule WHERE owner_id=${owner} AND status='pending' AND scheduled_at<=now() LIMIT 1`;
  const reviews = await sql`
    SELECT s.publication_id,s.chat_id,s.scheduled_at,s.message_link,p.code
    FROM whatsapp_schedule s JOIN publications p ON p.id=s.publication_id AND p.owner_id=s.owner_id
    WHERE s.owner_id=${owner} AND s.status='review' AND s.updated_at>now()-interval '30 minutes'
    ORDER BY s.updated_at LIMIT 5`;
  const automatic = automaticOffersEnabled();
  const [automation] = automatic
    ? await sql`
        SELECT started_at, (
          SELECT max(updated_at) FROM whatsapp_schedule
          WHERE owner_id=${owner} AND status='sent'
        ) AS last_sent_at
        FROM whatsapp_automation WHERE owner_id=${owner}`
    : [];
  const slot = automation ? currentSlot(automation.started_at, Date.now(), automation.last_sent_at) : null;
  const autoSlotIsDue = automatic && isOfferWindowOpen() && (!automation || slot);
  const [manualBeforeNextSlot] = autoSlotIsDue ? await sql`
    SELECT 1 FROM whatsapp_schedule
    WHERE owner_id=${owner} AND NOT automatic AND status='pending'
      AND scheduled_at < now() + make_interval(mins => ${automaticOfferIntervalMinutes}::int)
    LIMIT 1` : [];
  const shouldQueue = autoSlotIsDue && !manualBeforeNextSlot;
  if ((!due && !shouldQueue && !reviews.length) || await sessionStatus(request, config.session) !== 'WORKING') return;
  for (const job of reviews) {
    const link = job.message_link ?? new URL('/r/' + job.code, site).href;
    const since = Math.floor(Date.parse(job.scheduled_at) / 1000);
    const timestamp = await findScheduledMessage(request, config.session, job.chat_id, link, since);
    if (timestamp) await recordSent(sql, owner, job.publication_id, timestamp);
  }
  if (shouldQueue) {
    try {
      await queueAutomaticOffer(sql, owner, slot, config, request);
    } catch {
      console.error('Não foi possível preparar a próxima oferta automática.');
    }
  }
  for (let count = 0; count < 5; count++) {
    if (!isOfferWindowOpen()) return;
    const [job] = await sql`
      WITH due AS (
        SELECT job.publication_id FROM whatsapp_schedule job
        WHERE job.owner_id=${owner} AND job.status='pending' AND job.scheduled_at<=now()
          AND (NOT job.automatic OR NOT EXISTS (
            SELECT 1 FROM whatsapp_schedule sent
            WHERE sent.owner_id=job.owner_id AND sent.chat_id=job.chat_id AND sent.status='sent'
              AND sent.updated_at>now()-make_interval(mins => ${automaticOfferIntervalMinutes}::int)
          ))
        ORDER BY job.scheduled_at,job.publication_id LIMIT 1 FOR UPDATE SKIP LOCKED
      )
      UPDATE whatsapp_schedule s SET status='sending',updated_at=now()
      FROM due WHERE s.publication_id=due.publication_id RETURNING s.publication_id,s.chat_id,s.automatic`;
    if (!job) return;
    const [publication] = await sql`
      SELECT p.status, p.code, o.data::jsonb AS offer, g.data::jsonb AS group
      FROM publications p JOIN offers o ON o.id=p.offer_id AND o.owner_id=p.owner_id
      JOIN groups g ON g.id=p.group_id AND g.owner_id=p.owner_id
      WHERE p.id=${job.publication_id} AND p.owner_id=${owner}`;
    const setStatus = status => sql`
      UPDATE whatsapp_schedule SET status=${status},updated_at=now()
      WHERE publication_id=${job.publication_id} AND owner_id=${owner} AND status='sending'`;
    if (!publication || publication.status !== 'generated' ||
        publication.group.status !== 'active' ||
        publication.group.name.trim().toLocaleLowerCase('pt-BR') !== config.target.toLocaleLowerCase('pt-BR') ||
        !(job.automatic ? publication.offer.status === 'ready' : ['ready', 'published'].includes(publication.offer.status)) ||
        (publication.offer.expiresAt && Date.parse(publication.offer.expiresAt) <= Date.now())) {
      await setStatus('failed');
      continue;
    }
    const offer = publication.offer;
    const direct = true;
    if (!validAffiliateUrl(offer.affiliateUrl, offer.platform) ||
        (!direct && process.env.PUBLIC_LINKS_ENABLED !== 'true')) {
      await setStatus('failed');
      continue;
    }
    const trackingLink = new URL('/r/' + publication.code, site).href;
    const link = whatsappOfferLink(offer, trackingLink);
    let groupMatches, publicOffer;
    try {
      [groupMatches, publicOffer] = await Promise.all([
        isSameGroup(request, config.session, job.chat_id, config.target),
        direct ? null : fetch(trackingLink, { redirect: 'error', signal: AbortSignal.timeout(10000) }),
      ]);
    } catch {
      await setStatus('pending');
      return;
    }
    await publicOffer?.body?.cancel();
    if (!groupMatches || publicOffer?.status === 404) {
      await setStatus('failed');
      continue;
    }
    if (publicOffer && !publicOffer.ok) {
      await setStatus('pending');
      return;
    }
    const [attempt] = await sql`
      UPDATE whatsapp_schedule SET message_link=${link},updated_at=now()
      WHERE publication_id=${job.publication_id} AND owner_id=${owner} AND status='sending'
      RETURNING publication_id`;
    if (!attempt) continue;
    const text = offerMessage(offer, link);
    const image = await resolveOfferImage(offer);
    if (!isOfferWindowOpen()) {
      await setStatus('pending');
      return;
    }
    const status = await sendScheduledText(request, config.session, job.chat_id, text, image);
    if (status !== 'sent') {
      await setStatus(status);
      continue;
    }
    await recordSent(sql, owner, job.publication_id, new Date().toISOString());
  }
}

/** Roda a fila só das contas com o recurso auto_whatsapp ligado. Uma conta com erro não para as outras. */
export async function processAllOwners(sql, deps) {
  const run = deps.processOwner ?? processOwner;
  let failed = false;
  for (const owner of await ownersWithFlagSql(sql, 'auto_whatsapp')) {
    try { await run(sql, owner, deps); } catch { failed = true; console.error('Não foi possível processar a fila do WhatsApp de uma conta.'); }
  }
  if (failed) process.exitCode = 1;
}

async function run() {
  const config = wahaConfig();
  const { CRM_DATABASE_URL: databaseUrl, AUTH_URL: site } = process.env;
  if (!config || !databaseUrl || !site) {
    throw new Error('Incomplete schedule configuration');
  }
  const sql = neon(databaseUrl);
  await processAllOwners(sql, { config, request: wahaRequest(config), site });
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  run().catch(() => {
    console.error('Não foi possível processar a fila do WhatsApp.');
    process.exitCode = 1;
  });
}
