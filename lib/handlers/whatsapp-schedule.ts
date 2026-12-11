import { db, noStore, owned, publicLinksEnabled, sameOrigin } from '@/lib/crm-server';
import type { Offer } from '@/lib/crm-types';
import { readJson, RequestBodyError } from '@/lib/request-json';
import { parseScheduleTime, resolveTarget, sessionStatus, wahaConfig, wahaRequest } from '@/lib/whatsapp-schedule.mjs';
import { automaticOffersEnabled } from '@/lib/automatic-offers.mjs';
import { z } from 'zod';
import { hasFlag } from '@/lib/flags';

const noAutoWhatsapp = 'O envio automático pelo WhatsApp não está disponível na sua conta.';

const json = (body: unknown, status = 200) => Response.json(body, { status, headers: noStore });

async function activeGroup(owner: string, target: string) {
  const groups = await db().prepare(
    "SELECT id FROM groups WHERE owner_id=? AND lower(btrim(data::jsonb->>'name'))=lower(?) AND data::jsonb->>'status'='active' LIMIT 2"
  ).bind(owner, target).all<{id: string}>();
  return groups.results.length === 1 ? groups.results[0] : null;
}

export async function handleScheduleGet(owner: string, request: Request): Promise<Response> {
  if (!(await hasFlag(owner, 'auto_whatsapp'))) return json({ error: noAutoWhatsapp }, 403);
  const config = wahaConfig();
  if (!config) return json({ error: 'O agendamento ainda não está disponível neste endereço.' }, 503);
  try {
    const call = wahaRequest(config);
    const status = await sessionStatus(call, config.session).catch(() => 'UNAVAILABLE');
    if (new URL(request.url).searchParams.get('qr') === '1') {
      if (status !== 'SCAN_QR_CODE') return json({ error: 'O QR não está disponível.' }, 409);
      const result = await call('/api/' + config.session + '/auth/qr', { headers: { Accept: 'image/png' } });
      if (!result.ok || !result.headers.get('content-type')?.startsWith('image/png')) {
        return json({ error: 'Atualize a conexão para carregar outro QR.' }, 502);
      }
      return new Response(await result.arrayBuffer(), {
        headers: { ...noStore, 'Content-Type': 'image/png', 'X-Content-Type-Options': 'nosniff' },
      });
    }
    const [group, chatId, offers, jobs] = await Promise.all([
      activeGroup(owner, config.target),
      status === 'WORKING' ? resolveTarget(call, config.session, config.target).catch(() => null) : null,
      db().prepare("SELECT data FROM offers WHERE owner_id=? AND data::jsonb->>'status' IN ('ready','published') ORDER BY data::jsonb->>'createdAt' DESC").bind(owner).all<{data:string}>(),
      db().prepare(`SELECT s.publication_id AS id, s.scheduled_at, s.status, o.data::jsonb->>'title' AS title
        FROM whatsapp_schedule s JOIN publications p ON p.id=s.publication_id AND p.owner_id=s.owner_id
        JOIN offers o ON o.id=p.offer_id AND o.owner_id=s.owner_id
        WHERE s.owner_id=? ORDER BY (s.status IN ('pending','sending')) DESC, s.scheduled_at DESC LIMIT 50`).bind(owner).all(),
    ]);
    return json({
      status, target: config.target, groupReady: Boolean(group), targetReady: Boolean(chatId),
      automatic: automaticOffersEnabled(),
      offers: offers.results.map(row => JSON.parse(row.data) as Offer)
        .filter(offer => !offer.expiresAt || Date.parse(offer.expiresAt) > Date.now())
        .map(({ id, title }) => ({ id, title })),
      jobs: jobs.results,
    });
  } catch {
    return json({ error: 'Não foi possível carregar o agendamento. Tente atualizar.' }, 502);
  }
}

export async function handleSchedulePost(owner: string, request: Request): Promise<Response> {
  if (!(await hasFlag(owner, 'auto_whatsapp'))) return json({ error: noAutoWhatsapp }, 403);
  if (!sameOrigin(request)) return json({ error: 'Origem inválida.' }, 403);
  const config = wahaConfig();
  if (!config) return json({ error: 'O agendamento ainda não está disponível neste endereço.' }, 503);
  try {
    const body = await readJson(request, 2000);
    const call = wahaRequest(config);
    if (body.action === 'connect') {
      const status = await sessionStatus(call, config.session);
      if (!['MISSING', 'STOPPED', 'FAILED'].includes(status)) return json({ ok: true });
      const path = status === 'MISSING' ? '/api/sessions' : '/api/sessions/' + config.session + '/start';
      const payload = status === 'MISSING' ? { name: config.session, start: true } : {};
      const result = await call(path, { method: 'POST', body: JSON.stringify(payload) });
      return result.ok ? json({ ok: true }) : json({ error: 'Não foi possível iniciar a conexão.' }, 502);
    }
    if (body.action === 'cancel') {
      const id = z.string().uuid().parse(body.id);
      const cancelled = await db().prepare(`UPDATE whatsapp_schedule SET status='cancelled',updated_at=now()
        WHERE publication_id=? AND owner_id=? AND status='pending' RETURNING publication_id`).bind(id, owner).first();
      return cancelled ? json({ ok: true }) : json({ error: 'O envio já saiu da fila.' }, 409);
    }
    if (body.action !== 'schedule') return json({ error: 'Ação desconhecida.' }, 400);
    const { offerId, localTime } = z.object({ offerId: z.string().uuid(), localTime: z.string().length(16) }).parse(body);
    const time = parseScheduleTime(localTime);
    if (!time) return json({ error: 'Escolha uma data e um horário futuros.' }, 400);
    const [group, offer, status] = await Promise.all([
      activeGroup(owner, config.target), owned<Offer>('offers', offerId, owner), sessionStatus(call, config.session),
    ]);
    if (!group) return json({ error: 'Cadastre um único grupo ativo com o nome ' + config.target + ' no Kicks.' }, 409);
    if (!offer || !['ready', 'published'].includes(offer.status) ||
        (offer.expiresAt && Date.parse(offer.expiresAt) <= Date.parse(time))) {
      return json({ error: 'Escolha uma oferta pronta e válida no horário do envio.' }, 400);
    }
    if (offer.platform !== 'mercadolivre' && !publicLinksEnabled()) {
      return json({ error: 'Os links rastreáveis precisam estar habilitados.' }, 503);
    }
    const chatId = status === 'WORKING' ? await resolveTarget(call, config.session, config.target) : null;
    if (!chatId) return json({ error: 'Conecte o WhatsApp e confirme o acesso ao grupo antes de agendar.' }, 409);
    const code = Buffer.from(crypto.getRandomValues(new Uint8Array(24))).toString('base64url');
    const result = await db().prepare(`
      WITH publication AS (
        INSERT INTO publications (id, owner_id, offer_id, group_id, code, status, created_at)
        VALUES (?, ?, ?, ?, ?, 'generated', ?)
        ON CONFLICT (offer_id, group_id) DO UPDATE SET group_id=EXCLUDED.group_id
        WHERE publications.owner_id=EXCLUDED.owner_id
        RETURNING id, status
      )
      INSERT INTO whatsapp_schedule (publication_id, owner_id, chat_id, scheduled_at, status)
      SELECT id, ?, ?, ?::timestamptz, 'pending' FROM publication WHERE status='generated'
      ON CONFLICT (publication_id) DO UPDATE
      SET chat_id=EXCLUDED.chat_id, scheduled_at=EXCLUDED.scheduled_at, status='pending', updated_at=now()
      WHERE whatsapp_schedule.owner_id=EXCLUDED.owner_id AND whatsapp_schedule.status IN ('pending','cancelled','failed')
      RETURNING publication_id`).bind(crypto.randomUUID(), owner, offer.id, group.id, code, new Date().toISOString(), owner, chatId, time).first();
    return result ? json({ ok: true }) : json({ error: 'Esta publicação já foi enviada ou está aguardando conferência.' }, 409);
  } catch (error) {
    if (error instanceof RequestBodyError) return json({ error: error.message }, error.status);
    if (error instanceof z.ZodError || error instanceof SyntaxError) return json({ error: 'Confira os dados do agendamento.' }, 400);
    return json({ error: 'Não foi possível salvar. Atualize a página para conferir o agendamento.' }, 502);
  }
}
