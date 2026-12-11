// Geração de links de afiliado. Sem rede: o servidor resolve encurtadores antes de chamar estas funções.
const hosts = {
  mercadolivre: ['mercadolivre.com.br', 'mercadolivre.com', 'mercadolibre.com', 'meli.la'],
  shopee: ['shopee.com.br', 'shope.ee'],
  amazon: ['amazon.com.br', 'amazon.com', 'amzn.to', 'a.co'],
};
const TRACKING = /^(matt_|utm_|ref$|ref_|tag$|fbclid$|gclid$|smid$|psc$|th$|sp_atk$|xptdk$)/;

function parse(value) {
  try {
    const url = new URL(String(value).trim());
    return url.protocol === 'https:' || url.protocol === 'http:' ? url : null;
  } catch { return null; }
}
const matches = (url, platform) => hosts[platform].some(h => url.hostname === h || url.hostname.endsWith('.' + h));

/** @param {string} value @returns {'mercadolivre'|'shopee'|'amazon'|null} */
export function detectPlatform(value) {
  const url = parse(value);
  if (!url) return null;
  for (const platform of /** @type {const} */ (['mercadolivre', 'shopee', 'amazon'])) if (matches(url, platform)) return platform;
  return null;
}

/** Etiqueta (matt_word) e ID (matt_tool) de um link de afiliado do ML já expandido. */
export function parseMlAffiliate(value) {
  const url = parse(value);
  const mattWord = url?.searchParams.get('matt_word')?.trim();
  const mattTool = url?.searchParams.get('matt_tool')?.trim();
  if (!mattWord || !mattTool || !/^[A-Za-z0-9_.-]{1,80}$/.test(mattWord) || !/^\d{1,20}$/.test(mattTool)) return null;
  return { mattWord, mattTool };
}

/** URL do produto + etiqueta e ID da conta, sem rastreio de terceiros. */
export function mlAffiliateLink(productUrl, { mattWord, mattTool }) {
  const url = parse(productUrl);
  if (!url || !matches(url, 'mercadolivre') || url.hostname === 'meli.la') throw new Error('Use o endereço de um produto do Mercado Livre.');
  const clean = new URL('https://' + url.hostname + url.pathname);
  for (const [key, value] of url.searchParams) if (!TRACKING.test(key)) clean.searchParams.append(key, value);
  clean.searchParams.set('matt_word', mattWord);
  clean.searchParams.set('matt_tool', mattTool);
  return clean.href;
}

/** @param {string} value */
export function amazonAsin(value) {
  const url = parse(value);
  if (!url || !matches(url, 'amazon')) return null;
  return url.pathname.match(/\/(?:dp|gp\/product|gp\/aw\/d)\/([A-Z0-9]{10})(?:[/?]|$)/i)?.[1]?.toUpperCase() ?? null;
}

export function validAmazonTag(tag) {
  return typeof tag === 'string' && /^[A-Za-z0-9_-]{2,64}$/.test(tag);
}

export function amazonAffiliateLink(productUrl, tag) {
  const asin = amazonAsin(productUrl);
  if (!asin) throw new Error('Use o endereço de um produto da Amazon (com /dp/ no link).');
  if (!validAmazonTag(tag)) throw new Error('Tag da Amazon inválida.');
  return `https://www.amazon.com.br/dp/${asin}?tag=${encodeURIComponent(tag)}`;
}

/** Título sugerido a partir do endereço do ML (o slug do anúncio tem o nome do produto). */
export function titleFromMlUrl(value) {
  const url = parse(value);
  if (!url || !matches(url, 'mercadolivre')) return '';
  const slug = url.pathname.split('/').filter(Boolean).find(part => /[a-z]-[a-z]/i.test(part) && !/^MLB-?\d+$/i.test(part)) ?? '';
  const words = slug.replace(/^MLB-?\d+-/i, '').replace(/-_JM$/i, '').split('-').filter(Boolean);
  if (!words.length) return '';
  const text = words.join(' ');
  return (text.charAt(0).toUpperCase() + text.slice(1)).slice(0, 180);
}
