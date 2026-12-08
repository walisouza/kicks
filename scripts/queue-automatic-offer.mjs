import { randomBytes, randomUUID } from 'node:crypto';
import { resolveTarget } from '../lib/whatsapp-schedule.mjs';

export async function queueAutomaticOffer(sql, owner, slot, config, request, now = Date.now()) {
  const [group, duplicate] = await sql`
    SELECT id FROM groups
    WHERE owner_id=${owner} AND lower(btrim(data::jsonb->>'name'))=lower(${config.target})
      AND data::jsonb->>'status'='active'
    LIMIT 2`;
  if (!group || duplicate) return;
  const candidates = await sql`
    WITH last_offer AS (
      SELECT COALESCE(nullif(o.data::jsonb->>'featuredUntil','')::timestamptz > now(), false) AS featured
      FROM whatsapp_schedule s JOIN publications p ON p.id=s.publication_id AND p.owner_id=s.owner_id
      JOIN offers o ON o.id=p.offer_id AND o.owner_id=p.owner_id
      WHERE s.owner_id=${owner} AND p.group_id=${group.id} AND s.status='sent'
      ORDER BY s.updated_at DESC LIMIT 1
    )
    SELECT o.id, o.data::jsonb->>'expiresAt' AS expires_at
    FROM offers o
    WHERE o.owner_id=${owner} AND o.data::jsonb->>'status'='ready'
    AND COALESCE(NULLIF(o.data::jsonb->'persona'->>'nota','')::int, 0) >= 7
      AND NOT EXISTS (
        SELECT 1 FROM whatsapp_schedule
        WHERE owner_id=${owner} AND automatic AND scheduled_at=${slot}::timestamptz
      )
      AND NOT EXISTS (
        SELECT 1 FROM publications p LEFT JOIN whatsapp_schedule s ON s.publication_id=p.id
        WHERE p.owner_id=${owner} AND p.offer_id=o.id AND p.group_id=${group.id}
          AND (p.status<>'generated' OR s.publication_id IS NOT NULL)
      )
    ORDER BY
      COALESCE(nullif(o.data::jsonb->>'featuredUntil','')::timestamptz > now(), false)
        = COALESCE((SELECT featured FROM last_offer), false),
      o.data::jsonb->>'createdAt',o.id`;
  const offer = candidates.find(candidate => !candidate.expires_at || Date.parse(candidate.expires_at) > now);
  if (!offer) return;
  const chatId = await resolveTarget(request, config.session, config.target);
  if (!chatId) return;
  if (!slot) {
    await sql`
      INSERT INTO whatsapp_automation (owner_id,started_at)
      VALUES (${owner},date_trunc('minute',now())) ON CONFLICT DO NOTHING`;
    return;
  }
  await sql`
    WITH publication AS (
      INSERT INTO publications (id,owner_id,offer_id,group_id,code,status,created_at)
      SELECT ${randomUUID()},${owner},o.id,${group.id},${randomBytes(24).toString('base64url')},'generated',${new Date(now).toISOString()}
      FROM offers o WHERE o.id=${offer.id} AND o.owner_id=${owner} AND o.data::jsonb->>'status'='ready'
      ON CONFLICT (offer_id,group_id) DO UPDATE SET group_id=EXCLUDED.group_id
      WHERE publications.owner_id=EXCLUDED.owner_id
      RETURNING id,status
    )
    INSERT INTO whatsapp_schedule (publication_id,owner_id,chat_id,scheduled_at,status,automatic)
    SELECT id,${owner},${chatId},${slot}::timestamptz,'pending',true FROM publication WHERE status='generated'
    ON CONFLICT DO NOTHING`;
}
