import { test, mock } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { createTestDatabase } from './helpers/db';
import { database } from '../lib/db';
import { processAllOwners } from '../scripts/send-whatsapp-schedule.mjs';

const A = 'conta-a', B = 'conta-b';
const TARGET = 'ACHADINHOS DO WALLIE';
const CHAT_A = '120363000000000001@g.us', CHAT_B = '120363000000000002@g.us';
const config = { origin: 'http://waha.test', key: 'k', session: 'default', target: TARGET };
// 15h em São Paulo: dentro da janela de envio (9h–23h).
const DENTRO_DA_JANELA = Date.parse('2026-12-08T15:00:00-03:00');

async function seedDueJob(owner: string, chat: string) {
  const group = randomUUID(), offer = randomUUID(), pub = randomUUID(), now = new Date().toISOString();
  await database.prepare('INSERT INTO groups (id, owner_id, data) VALUES (?, ?, ?)').bind(group, owner, JSON.stringify({ id: group, name: TARGET, status: 'active', createdAt: now })).run();
  await database.prepare('INSERT INTO offers (id, owner_id, data) VALUES (?, ?, ?)').bind(offer, owner, JSON.stringify({ id: offer, title: 'Oferta ' + owner, platform: 'mercadolivre', price: 10, originalPrice: null, coupon: '', affiliateUrl: 'https://mercadolivre.com.br/p/MLB1', status: 'ready', expiresAt: '', notes: '', createdAt: now, persona: { nota: 8 } })).run();
  await database.prepare("INSERT INTO publications (id, owner_id, offer_id, group_id, code, status, created_at) VALUES (?, ?, ?, ?, ?, 'generated', ?)").bind(pub, owner, offer, group, randomUUID().replaceAll('-', ''), now).run();
  await database.prepare("INSERT INTO whatsapp_schedule (publication_id, owner_id, chat_id, scheduled_at, status) VALUES (?, ?, ?, now() - interval '1 minute', 'pending')").bind(pub, owner, chat).run();
}

test('robô envia o agendamento vencido da conta com auto_whatsapp e não toca na conta sem o recurso', async () => {
  const t = await createTestDatabase();
  const previous = process.env.KICKS_AUTO_OFFERS;
  process.env.KICKS_AUTO_OFFERS = 'true';
  mock.timers.enable({ apis: ['Date'], now: DENTRO_DA_JANELA });
  try {
    await database.prepare("INSERT INTO account_flags (owner_id, flag, enabled) VALUES (?, 'auto_whatsapp', true)").bind(A).run();
    await seedDueJob(A, CHAT_A);
    await seedDueJob(B, CHAT_B);
    const sent: { path: string; chatId: string }[] = [];
    const request = async (path: string, options: { body?: string } = {}) => {
      if (path.startsWith('/api/sessions/')) return new Response(JSON.stringify({ status: 'WORKING' }));
      if (path.startsWith('/api/default/groups/')) {
        const chat = decodeURIComponent(path.split('/')[4].split('?')[0]);
        return new Response(JSON.stringify({ id: chat, subject: TARGET }));
      }
      if (path === '/api/sendText' || path === '/api/sendImage') {
        sent.push({ path, chatId: JSON.parse(options.body ?? '{}').chatId });
        return new Response(JSON.stringify({ id: 'mensagem-1' }));
      }
      return new Response('[]');
    };
    const sql = (strings: TemplateStringsArray, ...values: unknown[]) => t.pg.sql(strings, ...values).then(r => r.rows as Record<string, unknown>[]);

    await processAllOwners(sql, { config, request, site: 'https://kicks.test' });

    assert.deepEqual(sent, [{ path: '/api/sendText', chatId: CHAT_A }]);
    const status = async (owner: string) => (await database.prepare('SELECT status, automatic FROM whatsapp_schedule WHERE owner_id = ? ORDER BY scheduled_at').bind(owner).all()).results;
    assert.deepEqual(await status(A), [{ status: 'sent', automatic: false }]);
    assert.deepEqual(await status(B), [{ status: 'pending', automatic: false }]);
    const automation = await database.prepare('SELECT owner_id FROM whatsapp_automation').all();
    assert.ok(!automation.results.some(r => r.owner_id === B), 'B não ganha automação');
  } finally {
    mock.timers.reset();
    process.env.KICKS_AUTO_OFFERS = previous;
    await t.close();
  }
});
