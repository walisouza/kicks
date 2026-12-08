import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { createTestDatabase } from './helpers/db';
import { handleFinancePost } from '../lib/handlers/finance';
import { handleLinksPost } from '../lib/handlers/links';

process.env.KICKS_SECRETS_KEY ??= randomBytes(32).toString('base64');
const A = 'conta-a', B = 'conta-b';
let t: Awaited<ReturnType<typeof createTestDatabase>>;
const req = (path: string, body: unknown) => new Request('https://kicks.test' + path, {
  method: 'POST',
  headers: { 'content-type': 'application/json', origin: 'https://kicks.test', host: 'kicks.test', 'x-forwarded-proto': 'https' },
  body: JSON.stringify(body),
});
const connect = (owner: string, connection: unknown) => handleFinancePost(owner, req('/api/finance', { action: 'connection.save', connection }));
const generate = async (owner: string, url: string, deps = {}) => {
  const r = await handleLinksPost(owner, req('/api/links', { action: 'generate', url }), deps);
  return { status: r.status, body: await r.json() };
};

beforeEach(async () => {
  t = await createTestDatabase();
  await connect(A, { platform: 'mercadolivre', affiliateLink: 'https://www.mercadolivre.com.br/p/MLB1?matt_word=conta_a&matt_tool=111' });
  await connect(B, { platform: 'mercadolivre', affiliateLink: 'https://www.mercadolivre.com.br/p/MLB1?matt_word=conta_b&matt_tool=222' });
  await connect(A, { platform: 'amazon', tag: 'contaa-20' });
  await connect(A, { platform: 'shopee', appId: '18300000001', secret: 'segredo-shopee-a-1234' });
});
afterEach(async () => { await t.close(); });

test('ML: cada conta recebe o link com a própria etiqueta', async () => {
  const url = 'https://www.mercadolivre.com.br/fone-samsung-galaxy/p/MLB123?matt_word=terceiro&matt_tool=9&utm_source=grupo';
  const a = await generate(A, url), b = await generate(B, url);
  assert.equal(a.status, 200);
  assert.equal(a.body.platform, 'mercadolivre');
  assert.match(a.body.link, /matt_word=conta_a&matt_tool=111$/);
  assert.match(b.body.link, /matt_word=conta_b&matt_tool=222$/);
  assert.ok(!a.body.link.includes('terceiro') && !a.body.link.includes('utm_'));
  assert.equal(a.body.title, 'Fone samsung galaxy');
});

test('Amazon: link curto com a tag da conta', async () => {
  const a = await generate(A, 'https://www.amazon.com.br/Suporte-TV/dp/B0ABCDEF12/ref=sr_1_1?tag=outra-20');
  assert.equal(a.body.link, 'https://www.amazon.com.br/dp/B0ABCDEF12?tag=contaa-20');
});

test('Shopee: usa a API com as credenciais da conta', async () => {
  const fetchImpl = (async () => new Response(JSON.stringify({ data: { generateShortLink: { shortLink: 'https://s.shopee.com.br/contaA' } } }))) as unknown as typeof fetch;
  const a = await generate(A, 'https://shopee.com.br/Frigideira-i.1.2', { fetchImpl });
  assert.equal(a.status, 200);
  assert.equal(a.body.link, 'https://s.shopee.com.br/contaA');
});

test('loja não conectada avisa com 409', async () => {
  const b = await generate(B, 'https://www.amazon.com.br/dp/B0ABCDEF12');
  assert.equal(b.status, 409);
  assert.match(b.body.error, /Conexões/);
});

test('endereço que não é de loja dá 400', async () => {
  const a = await generate(A, 'https://exemplo.com/produto');
  assert.equal(a.status, 400);
});

test('origem diferente é recusada', async () => {
  const r = await handleLinksPost(A, new Request('https://kicks.test/api/links', { method: 'POST', headers: { 'content-type': 'application/json', origin: 'https://malicioso.test', host: 'kicks.test' }, body: '{"action":"generate","url":"https://www.amazon.com.br/dp/B0ABCDEF12"}' }));
  assert.equal(r.status, 403);
});
