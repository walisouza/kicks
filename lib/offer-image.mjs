const imagePattern = /^https:\/\/http2\.mlstatic\.com\/D_[A-Za-z0-9_-]+\.(jpe?g|png|webp)$/i;

export function productImage(url) {
  const extension = typeof url === 'string' && url.match(imagePattern)?.[1]?.toLowerCase();
  if (!extension) return null;
  return { url, mimetype: 'image/' + (extension === 'jpg' ? 'jpeg' : extension) };
}

function listingUrl(url, id) {
  if (url.protocol !== 'https:' || url.username || url.password || url.port ||
      !['produto.mercadolivre.com.br', 'www.mercadolivre.com.br'].includes(url.hostname)) return false;
  return url.searchParams.get('pdp_filters')?.split(',').includes('item_id:' + id) ||
    url.pathname.toUpperCase().match(/\/MLB-\d+(?=\/|-|$)/)?.[0].replace('/MLB-', 'MLB') === id;
}

export async function resolveOfferImage(offer) {
  const stored = productImage(offer.imageUrl);
  if (stored) return stored;
  const id = offer.sourceProductId;
  if (offer.platform !== 'mercadolivre' || typeof id !== 'string' || !/^MLB\d+$/.test(id)) return null;
  let url = new URL('https://produto.mercadolivre.com.br/' + id.replace(/^MLB/, 'MLB-'));
  try {
    const signal = AbortSignal.timeout(4500);
    for (let redirect = 0; redirect < 4 && listingUrl(url, id); redirect++) {
      const response = await fetch(url, { redirect: 'manual', signal });
      const location = response.headers.get('location');
      if (response.status >= 300 && response.status < 400 && location) {
        await response.body?.cancel();
        url = new URL(location, url);
        continue;
      }
      if (!response.ok || !response.headers.get('content-type')?.includes('text/html') || !response.body) {
        await response.body?.cancel();
        return null;
      }
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let head = '';
      try {
        while (head.length < 150000 && !/<\/head>/i.test(head)) {
          const { value, done } = await reader.read();
          if (done) break;
          head += decoder.decode(value, { stream: true });
          const tag = head.match(/<meta\b(?=[^>]*\bproperty=["']og:image["'])[^>]*>/i)?.[0];
          if (tag) return productImage(tag.match(/\bcontent=["']([^"']+)["']/i)?.[1]);
        }
      } finally {
        await reader.cancel().catch(() => {});
      }
      return null;
    }
  } catch {
    return null;
  }
  return null;
}
