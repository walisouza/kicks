import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { shopeeAuthorization, generateShopeeShortLink, SHOPEE_AFFILIATE_URL } from '../lib/shopee-affiliate.mjs';

test('assinatura no formato da API de Afiliados', () => {
  const payload = '{"query":"x"}';
  const sig = createHash('sha256').update('123' + '1700000000' + payload + 'segredo').digest('hex');
  assert.equal(shopeeAuthorization('123', 'segredo', payload, 1700000000), `SHA256 Credential=123, Timestamp=1700000000, Signature=${sig}`);
});

test('gera link curto com a chamada certa', async () => {
  const calls: { url: string; init: RequestInit }[] = [];
  const fetchImpl = (async (url: string, init: RequestInit) => {
    calls.push({ url, init });
    return new Response(JSON.stringify({ data: { generateShortLink: { shortLink: 'https://s.shopee.com.br/abc123' } } }));
  }) as unknown as typeof fetch;
  const link = await generateShopeeShortLink({ appId: '123', secret: 'segredo', originUrl: 'https://shopee.com.br/Frigideira-i.1.2', fetchImpl, now: () => 1700000000000 });
  assert.equal(link, 'https://s.shopee.com.br/abc123');
  assert.equal(calls[0].url, SHOPEE_AFFILIATE_URL);
  const body = String(calls[0].init.body);
  assert.match(body, /generateShortLink/);
  assert.match(body, /Frigideira-i\.1\.2/);
  const headers = new Headers(calls[0].init.headers);
  assert.equal(headers.get('authorization'), shopeeAuthorization('123', 'segredo', body, 1700000000));
});

test('credencial recusada vira mensagem clara', async () => {
  const fetchImpl = (async () => new Response(JSON.stringify({ errors: [{ message: 'Invalid Signature', extensions: { code: 10020 } }] }))) as unknown as typeof fetch;
  await assert.rejects(generateShopeeShortLink({ appId: '1', secret: 'x', originUrl: 'https://shopee.com.br/a-i.1.2', fetchImpl }), /A Shopee recusou o AppID ou o segredo/);
});

test('falha de rede vira mensagem clara', async () => {
  const fetchImpl = (async () => { throw new Error('ECONNRESET'); }) as unknown as typeof fetch;
  await assert.rejects(generateShopeeShortLink({ appId: '1', secret: 'x', originUrl: 'https://shopee.com.br/a-i.1.2', fetchImpl }), /Não foi possível falar com a Shopee/);
});
