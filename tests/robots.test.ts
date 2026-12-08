import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { createTestDatabase } from './helpers/db';
import { database } from '../lib/db';
import { hasFlag, ownersWithFlag } from '../lib/flags';
import { queueAutomaticOffer } from '../scripts/queue-automatic-offer.mjs';
import { processAllOwners } from '../scripts/send-whatsapp-schedule.mjs';
import { handleEstudioPulso } from '../lib/handlers/estudio';
import { handleScheduleGet, handleSchedulePost } from '../lib/handlers/whatsapp-schedule';

process.env.KICKS_WAHA_URL ??= 'http://127.0.0.1:9';
process.env.KICKS_WAHA_KEY ??= 'chave-de-teste';
const A = 'conta-a', B = 'conta-b';
const TARGET = 'ACHADINHOS DO WALLIE';
const CHAT = '120363000000000000@g.us';
const config = { origin: 'http://waha.test', key: 'k', session: 'default', target: TARGET };
const fakeWaha = async (path: string) => path.includes('/groups')
  ? new Response(JSON.stringify([{ id: CHAT, subject: TARGET }]))
  : new Response(JSON.stringify({ status: 'WORKING' }));
let t: Awaited<ReturnType<typeof createTestDatabase>>;
let sql: (strings: TemplateStringsArray, ...values: unknown[]) => Promise<Record<string, unknown>[]>;

async function seedOwner(owner: string, nota: number) {
  const group = randomUUID(), offer = randomUUID(), now = new Date().toISOString();
  await database.prepare('INSERT INTO groups (id, owner_id, data) VALUES (?, ?, ?)').bind(group, owner, JSON.stringify({ id: group, name: TARGET, status: 'active', createdAt: now })).run();
  await database.prepare('INSERT INTO offers (id, owner_id, data) VALUES (?, ?, ?)').bind(offer, owner, JSON.stringify({ id: offer, title: 'Oferta', platform: 'mercadolivre', affiliateUrl: 'https://mercadolivre.com.br/p/1', status: 'ready', expiresAt: '', createdAt: now, persona: { nota } })).run();
  return { group, offer };
}
const scheduled = async (owner: string) => (await database.prepare('SELECT status FROM whatsapp_schedule WHERE owner_id = ?').bind(owner).all<{ status: string }>()).results;
const slot = new Date(Math.floor(Date.now() / 60000) * 60000).toISOString();

beforeEach(async () => {
  t = await createTestDatabase();
  sql = (strings, ...values) => t.pg.sql(strings, ...values).then(r => r.rows as Record<string, unknown>[]);
  await database.prepare("INSERT INTO account_flags (owner_id, flag, enabled) VALUES (?, 'auto_whatsapp', true), (?, 'pulso_bridge', true)").bind(A, A).run();
});
afterEach(async () => { await t.close(); });

test('migração liga os recursos da conta owner', async () => {
  assert.equal(await hasFlag('owner', 'auto_whatsapp'), true);
  assert.equal(await hasFlag('owner', 'pulso_bridge'), true);
  assert.equal(await hasFlag(B, 'auto_whatsapp'), false);
  assert.deepEqual((await ownersWithFlag('auto_whatsapp')).sort(), [A, 'owner'].sort());
});

test('só conta com auto_whatsapp é processada pelo robô', async () => {
  await seedOwner(A, 8); await seedOwner(B, 8);
  const visited: string[] = [];
  await processAllOwners(sql, { processOwner: async (_sql: unknown, owner: string) => { visited.push(owner); } });
  assert.ok(visited.includes(A));
  assert.ok(!visited.includes(B));
});

test('envio respeita a conta: agendamento vencido de B não é tocado', async () => {
  const b = await seedOwner(B, 8);
  const pub = randomUUID();
  await database.prepare("INSERT INTO publications (id, owner_id, offer_id, group_id, code, status, created_at) VALUES (?, ?, ?, ?, ?, 'generated', ?)").bind(pub, B, b.offer, b.group, randomUUID(), new Date().toISOString()).run();
  await database.prepare("INSERT INTO whatsapp_schedule (publication_id, owner_id, chat_id, scheduled_at, status) VALUES (?, ?, ?, now() - interval '1 minute', 'pending')").bind(pub, B, CHAT).run();
  await processAllOwners(sql, { processOwner: async () => {} });
  assert.deepEqual(await scheduled(B), [{ status: 'pending' }]);
});

test('fila: oferta nota 8 entra, nota 6 não', async () => {
  await seedOwner(A, 6);
  await queueAutomaticOffer(sql, A, slot, config, fakeWaha);
  assert.equal((await scheduled(A)).length, 0);
  const offer = randomUUID();
  await database.prepare('INSERT INTO offers (id, owner_id, data) VALUES (?, ?, ?)').bind(offer, A, JSON.stringify({ id: offer, title: 'Boa', platform: 'mercadolivre', affiliateUrl: 'https://mercadolivre.com.br/p/2', status: 'ready', expiresAt: '', createdAt: new Date().toISOString(), persona: { nota: 8 } })).run();
  await queueAutomaticOffer(sql, A, slot, config, fakeWaha);
  assert.deepEqual(await scheduled(A), [{ status: 'pending' }]);
});

test('sem auto_whatsapp, agendamento recusa', async () => {
  const req = new Request('https://kicks.test/api', { method: 'POST', headers: { 'content-type': 'application/json', origin: 'https://kicks.test', host: 'kicks.test', 'x-forwarded-proto': 'https' }, body: '{"action":"cancel","id":"' + randomUUID() + '"}' });
  assert.equal((await handleSchedulePost(B, req)).status, 403);
  assert.equal((await handleScheduleGet(B, new Request('https://kicks.test/api'))).status, 403);
});

test('sem pulso_bridge, rota do Pulso recusa', async () => {
  const req = new Request('https://kicks.test/api', { method: 'POST', headers: { origin: 'https://kicks.test', host: 'kicks.test', 'x-forwarded-proto': 'https' }, body: new FormData() });
  assert.equal((await handleEstudioPulso(B, req)).status, 403);
});
