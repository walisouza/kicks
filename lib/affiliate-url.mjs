const hosts = {
  mercadolivre: ['mercadolivre.com.br', 'mercadolivre.com', 'mercadolibre.com', 'meli.la'],
  shopee: ['shopee.com.br', 'shope.ee'],
  amazon: ['amazon.com.br', 'amazon.com', 'amzn.to', 'a.co'],
};

/** @param {string} value @param {keyof typeof hosts} platform */
export function validAffiliateUrl(value, platform) {
  try {
    if (/[^\x21-\x7E]/.test(value)) return false;
    new Headers({ Location: value });
    const url = new URL(value);
    return url.protocol === 'https:' && !url.username && !url.password &&
      (!url.port || url.port === '443') &&
      (hosts[platform] ?? []).some(host => url.hostname === host || url.hostname.endsWith('.' + host));
  } catch {
    return false;
  }
}

/** @param {{platform:string, affiliateUrl:string}} offer @param {string} trackingLink */
export function whatsappOfferLink(offer, trackingLink) {
  return offer.affiliateUrl;
}
