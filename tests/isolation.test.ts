import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { createTestDatabase } from './helpers/db';
import { database } from '../lib/db';
import { handleCrmGet, handleCrmPost } from '../lib/handlers/crm';
import { handleFinanceGet, handleFinancePost } from '../lib/handlers/finance';
import { handleScheduleGet, handleSchedulePost } from '../lib/handlers/whatsapp-schedule';

process.env.KICKS_WAHA_URL ??= 'http://127.0.0.1:9';
process.env.KICKS_WAHA_KEY ??= 'chave-de-teste';

type Seed = { offer: string; group: string; publication: string; sale: string };
const A = 'conta-a', B = 'conta-b';
let t: Awaited<ReturnType<typeof createTestDatabase>>;
const seeds: Record<string, Seed> = {};

async function seed(owner: string): Promise<Seed> {
  const s = { offer: randomUUID(), group: randomUUID(), publication: randomUUID(), sale: randomUUID() };
  const now = new Date().toISOString();
  await database.prepare('INSERT INTO groups (id, owner_id, data) VALUES (?, ?, ?)').bind(s.group, owner, JSON.stringify({ id: s.group, name: 'Grupo ' + owner, category: '', inviteUrl: '', members: 0, status: 'active', createdAt: now })).run();
  await database.prepare('INSERT INTO offers (id, owner_id, data) VALUES (?, ?, ?)').bind(s.offer, owner, JSON.stringify({ id: s.offer, title: 'Oferta ' + owner, platform: 'mercadolivre', price: 10, originalPrice: null, coupon: '', affiliateUrl: 'https://mercadolivre.com.br/p/1', status: 'ready', expiresAt: '', notes: '', createdAt: now })).run();
  await database.prepare("INSERT INTO publications (id, owner_id, offer_id, group_id, code, status, created_at) VALUES (?, ?, ?, ?, ?, 'generated', ?)").bind(s.publication, owner, s.offer, s.group, randomUUID().replaceAll('-', ''), now).run();
  await database.prepare("INSERT INTO whatsapp_schedule (publication_id, owner_id, chat_id, scheduled_at, status) VALUES (?, ?, 'chat', now() + interval '1 hour', 'pending')").bind(s.publication, owner).run();
  await database.prepare('INSERT INTO affiliate_sales (id, owner_id, platform, reference, data) VALUES (?, ?, ?, ?, ?)').bind(s.sale, owner, 'shopee', 'ref-' + owner, JSON.stringify({ id: s.sale, platform: 'shopee', reference: 'ref-' + owner })).run();
  await database.prepare("INSERT INTO settings (owner_id, platforms) VALUES (?, '[\"mercadolivre\"]')").bind(owner).run();
  return s;
}

async function snapshot(owner: string) {
  const tables = ['groups', 'offers', 'publications', 'whatsapp_schedule', 'affiliate_sales', 'settings'];
  const rows = await Promise.all(tables.map(tb => database.prepare(`SELECT * FROM ${tb} WHERE owner_id = ? ORDER BY 1`).bind(owner).all().then(r => r.results)));
  return JSON.stringify(rows);
}

const post = (body: unknown) => new Request('https://kicks.test/api', {
  method: 'POST',
  headers: { 'content-type': 'application/json', origin: 'https://kicks.test', host: 'kicks.test', 'x-forwarded-proto': 'https' },
  body: JSON.stringify(body),
});

beforeEach(async () => {
  t = await createTestDatabase();
  seeds[A] = await seed(A);
  seeds[B] = await seed(B);
  await database.prepare("INSERT INTO account_flags (owner_id, flag, enabled) VALUES (?, 'auto_whatsapp', true)").bind(A).run();
});
afterEach(async () => { await t.close(); });

test('leitura do CRM de A não traz nada de B', async () => {
  const data = await (await handleCrmGet(A)).json();
  const text = JSON.stringify(data);
  for (const id of Object.values(seeds[B])) assert.ok(!text.includes(id), id);
  assert.equal(data.offers.length, 1);
});

test('A não altera grupo, oferta, publicação nem plataformas de B', async () => {
  const before = await snapshot(B);
  const b = seeds[B];
  const tries = [
    { action: 'group.save', group: { id: b.group, name: 'Invadido', status: 'active' } },
    { action: 'offer.save', offer: { id: b.offer, title: 'Invadida', platform: 'mercadolivre', affiliateUrl: 'https://mercadolivre.com.br/p/2', status: 'ready' } },
    { action: 'publication.create', offerId: b.offer, groupId: b.group },
    { action: 'publication.mark', id: b.publication },
  ];
  for (const body of tries) assert.equal((await handleCrmPost(A, post(body))).status, 404, body.action);
  await handleCrmPost(A, post({ action: 'settings.save', platforms: ['shopee'] }));
  assert.equal(await snapshot(B), before);
});

test('finanças: A não lê nem apaga venda de B', async () => {
  const before = await snapshot(B);
  const fin = JSON.stringify(await (await handleFinanceGet(A)).json());
  assert.ok(!fin.includes(seeds[B].sale));
  await handleFinancePost(A, post({ action: 'sale.delete', id: seeds[B].sale }));
  await handleFinancePost(A, post({ action: 'key.revoke' }));
  assert.equal(await snapshot(B), before);
});

test('agendamento: A não cancela nem enxerga envio de B', async () => {
  const before = await snapshot(B);
  const res = await handleSchedulePost(A, post({ action: 'cancel', id: seeds[B].publication }));
  assert.equal(res.status, 409);
  assert.equal(await snapshot(B), before);
  const get = JSON.stringify(await (await handleScheduleGet(A, new Request('https://kicks.test/api/whatsapp-schedule'))).json());
  assert.ok(!get.includes(seeds[B].publication));
});
