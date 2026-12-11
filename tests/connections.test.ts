import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { createTestDatabase } from './helpers/db';
import { handleFinanceGet, handleFinancePost } from '../lib/handlers/finance';

process.env.KICKS_SECRETS_KEY ??= randomBytes(32).toString('base64');
const A = 'conta-a', B = 'conta-b';
let t: Awaited<ReturnType<typeof createTestDatabase>>;
const post = (body: unknown) => new Request('https://kicks.test/api/finance', {
  method: 'POST',
  headers: { 'content-type': 'application/json', origin: 'https://kicks.test', host: 'kicks.test', 'x-forwarded-proto': 'https' },
  body: JSON.stringify(body),
});
const connections = async (owner: string) => (await (await handleFinanceGet(owner)).json()).connections as Record<string, unknown>[];
const byPlatform = async (owner: string, platform: string) => (await connections(owner)).find(c => c.platform === platform);
const okShopee = (async () => new Response(JSON.stringify({ data: { generateShortLink: { shortLink: 'https://s.shopee.com.br/ok' } } }))) as unknown as typeof fetch;
const badShopee = (async () => new Response(JSON.stringify({ errors: [{ message: 'Invalid Signature', extensions: { code: 10020 } }] }))) as unknown as typeof fetch;

beforeEach(async () => { t = await createTestDatabase(); });
afterEach(async () => { await t.close(); });

test('ML: salva etiqueta e ID a partir de um link longo', async () => {
  const r = await handleFinancePost(A, post({ action: 'connection.save', connection: { platform: 'mercadolivre', account: 'Wallie', affiliateLink: 'https://www.mercadolivre.com.br/p/MLB1?matt_word=wallie&matt_tool=12345678' } }));
  assert.equal(r.status, 200);
  const c = await byPlatform(A, 'mercadolivre');
  assert.equal(c?.mattWord, 'wallie');
  assert.equal(c?.mattTool, '12345678');
  assert.equal(c?.status, 'saved');
});

test('ML: link curto meli.la é expandido pelo servidor', async () => {
  const resolveShortLink = async (url: string) => url === 'https://meli.la/1AbC' ? 'https://www.mercadolivre.com.br/p/MLB1?matt_word=curto&matt_tool=999' : url;
  await handleFinancePost(A, post({ action: 'connection.save', connection: { platform: 'mercadolivre', affiliateLink: 'https://meli.la/1AbC' } }), { resolveShortLink });
  assert.equal((await byPlatform(A, 'mercadolivre'))?.mattWord, 'curto');
});

test('ML: link sem etiqueta é recusado', async () => {
  const r = await handleFinancePost(A, post({ action: 'connection.save', connection: { platform: 'mercadolivre', affiliateLink: 'https://www.mercadolivre.com.br/p/MLB1' } }));
  assert.equal(r.status, 400);
  assert.match((await r.json()).error, /etiqueta/i);
});

test('Shopee: segredo nunca volta na leitura', async () => {
  await handleFinancePost(A, post({ action: 'connection.save', connection: { platform: 'shopee', appId: '18300000001', secret: 'segredo-super-secreto-9876' } }));
  const all = JSON.stringify(await (await handleFinanceGet(A)).json());
  assert.ok(!all.includes('segredo-super-secreto-9876'));
  assert.ok(!all.includes('secretBox'));
  assert.ok(!all.includes('v1:'));
  const c = await byPlatform(A, 'shopee');
  assert.equal(c?.appId, '18300000001');
  assert.equal(c?.secretHint, '••••9876');
});

test('Shopee: salvar sem segredo mantém o anterior', async () => {
  await handleFinancePost(A, post({ action: 'connection.save', connection: { platform: 'shopee', appId: '18300000001', secret: 'primeiro-segredo-1111' } }));
  await handleFinancePost(A, post({ action: 'connection.save', connection: { platform: 'shopee', appId: '18300000002', secret: '' } }));
  const c = await byPlatform(A, 'shopee');
  assert.equal(c?.appId, '18300000002');
  assert.equal(c?.secretHint, '••••1111');
});

test('Shopee: teste com credencial errada volta para "salva"; certa vira "testada"', async () => {
  await handleFinancePost(A, post({ action: 'connection.save', connection: { platform: 'shopee', appId: '18300000001', secret: 'segredo-qualquer-0000' } }));
  const bad = await handleFinancePost(A, post({ action: 'connection.test', platform: 'shopee' }), { fetchImpl: badShopee });
  assert.equal(bad.status, 400);
  assert.match((await bad.json()).error, /recusou o AppID ou o segredo/);
  assert.equal((await byPlatform(A, 'shopee'))?.status, 'saved');
  const ok = await handleFinancePost(A, post({ action: 'connection.test', platform: 'shopee' }), { fetchImpl: okShopee });
  assert.equal(ok.status, 200);
  assert.equal((await byPlatform(A, 'shopee'))?.status, 'tested');
});

test('Amazon: tag inválida é recusada e válida testa sem rede', async () => {
  assert.equal((await handleFinancePost(A, post({ action: 'connection.save', connection: { platform: 'amazon', tag: 'tag com espaço' } }))).status, 400);
  await handleFinancePost(A, post({ action: 'connection.save', connection: { platform: 'amazon', tag: 'wallie-20' } }));
  const r = await handleFinancePost(A, post({ action: 'connection.test', platform: 'amazon' }));
  assert.equal(r.status, 200);
  assert.match((await r.json()).link, /tag=wallie-20/);
  assert.equal((await byPlatform(A, 'amazon'))?.status, 'tested');
});

test('teste sem conexão salva avisa', async () => {
  const r = await handleFinancePost(A, post({ action: 'connection.test', platform: 'mercadolivre' }));
  assert.equal(r.status, 409);
});

test('conta A não vê conexões de B', async () => {
  await handleFinancePost(B, post({ action: 'connection.save', connection: { platform: 'shopee', appId: '77777777777', secret: 'segredo-de-b-5555' } }));
  assert.ok(!JSON.stringify(await connections(A)).includes('77777777777'));
});
