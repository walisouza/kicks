const currency = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const formatPrice = value => currency.format(value).replace(/\u00a0/g, ' ');

/** @param {{title:string, price:number|null, originalPrice?:number|null, installments?:number|null, coupon:string}} offer
 *  @param {string} link */
export function offerMessage(offer, link) {
  const hasPrice = typeof offer.price === 'number';
  const hasDiscount = hasPrice && typeof offer.originalPrice === 'number' && offer.originalPrice > offer.price;
  const installments = Number.isSafeInteger(offer.installments) && offer.installments > 1
    ? ' em ' + offer.installments + 'x'
    : '';
  const details = [
    hasDiscount && 'De ' + formatPrice(offer.originalPrice),
    hasPrice ? '💵 Por ' + formatPrice(offer.price) + installments : '💵 Confira o preço na loja',
    offer.coupon && 'Cupom: ' + offer.coupon,
  ].filter(Boolean);
  const linkLabel = hasDiscount || offer.coupon ? 'Link com desconto' : 'Link da oferta';

  return [
    '🛍️' + offer.title,
    details.join('\n'),
    linkLabel + ' ⤵️ ' + link,
    '👀 Conhece um amigo que ia curtir esse achado? Manda pra ele!',
  ].join('\n\n');
}
