// Cliente mínimo da API oficial de Afiliados da Shopee (GraphQL).
import { createHash } from 'node:crypto';

export const SHOPEE_AFFILIATE_URL = 'https://open-api.affiliate.shopee.com.br/graphql';
const AUTH_ERRORS = new Set([10020, 10030, 10031, 10032, 10035]);

/** SHA256 Credential={appId}, Timestamp={ts}, Signature=sha256(appId+ts+payload+secret) */
export function shopeeAuthorization(appId, secret, payload, timestamp) {
  const signature = createHash('sha256').update(String(appId) + String(timestamp) + payload + String(secret)).digest('hex');
  return `SHA256 Credential=${appId}, Timestamp=${timestamp}, Signature=${signature}`;
}

async function call({ appId, secret, query, fetchImpl = fetch, now = Date.now }) {
  const payload = JSON.stringify({ query });
  const timestamp = Math.floor(now() / 1000);
  let response;
  try {
    response = await fetchImpl(SHOPEE_AFFILIATE_URL, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: shopeeAuthorization(appId, secret, payload, timestamp) },
      body: payload,
      signal: AbortSignal.timeout(15000),
    });
  } catch {
    throw new Error('Não foi possível falar com a Shopee. Tente de novo em instantes.');
  }
  let body;
  try { body = await response.json(); } catch { throw new Error('A Shopee respondeu de um jeito inesperado.'); }
  const error = body?.errors?.[0];
  if (error) {
    const code = Number(error.extensions?.code);
    if (AUTH_ERRORS.has(code) || /signature|credential|app ?id|auth/i.test(String(error.message))) throw new Error('A Shopee recusou o AppID ou o segredo. Confira os dados na aba Conexões.');
    throw new Error('A Shopee recusou o pedido: ' + String(error.message || 'erro desconhecido'));
  }
  if (!response.ok) throw new Error('A Shopee respondeu com erro ' + response.status + '.');
  return body?.data;
}

/** @param {{appId: string, secret: string, originUrl: string, subIds?: string[], fetchImpl?: typeof fetch, now?: () => number}} opts */
export async function generateShopeeShortLink({ appId, secret, originUrl, subIds = ['kicks'], fetchImpl, now }) {
  const input = `originUrl:${JSON.stringify(originUrl)},subIds:${JSON.stringify(subIds)}`;
  const data = await call({ appId, secret, query: `mutation{generateShortLink(input:{${input}}){shortLink}}`, fetchImpl, now });
  const link = data?.generateShortLink?.shortLink;
  if (typeof link !== 'string' || !link.startsWith('https://')) throw new Error('A Shopee não devolveu o link.');
  return link;
}
