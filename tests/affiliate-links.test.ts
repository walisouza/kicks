import { test } from 'node:test';
import assert from 'node:assert/strict';
import { detectPlatform, parseMlAffiliate, mlAffiliateLink, amazonAsin, amazonAffiliateLink, validAmazonTag } from '../lib/affiliate-links.mjs';

test('detecta a loja pelo domínio', () => {
  assert.equal(detectPlatform('https://www.mercadolivre.com.br/fone-samsung/p/MLB123'), 'mercadolivre');
  assert.equal(detectPlatform('https://produto.mercadolivre.com.br/MLB-123-fone'), 'mercadolivre');
  assert.equal(detectPlatform('https://meli.la/1AbCdE'), 'mercadolivre');
  assert.equal(detectPlatform('https://shopee.com.br/Frigideira-i.123.456'), 'shopee');
  assert.equal(detectPlatform('https://s.shopee.com.br/abc'), 'shopee');
  assert.equal(detectPlatform('https://www.amazon.com.br/dp/B0ABCDEF12'), 'amazon');
  assert.equal(detectPlatform('https://amzn.to/3xyz'), 'amazon');
  assert.equal(detectPlatform('https://exemplo.com/produto'), null);
  assert.equal(detectPlatform('não é url'), null);
});

test('extrai etiqueta e ID de um link de afiliado do ML', () => {
  assert.deepEqual(parseMlAffiliate('https://www.mercadolivre.com.br/p/MLB1?matt_word=wallie&matt_tool=12345678&forceInApp=true'), { mattWord: 'wallie', mattTool: '12345678' });
  assert.equal(parseMlAffiliate('https://www.mercadolivre.com.br/p/MLB1?matt_word=wallie'), null);
  assert.equal(parseMlAffiliate('https://www.mercadolivre.com.br/p/MLB1'), null);
});

test('link do ML usa só a etiqueta da conta e limpa o rastreio', () => {
  const link = mlAffiliateLink('https://www.mercadolivre.com.br/fone-samsung/p/MLB123?matt_word=outra&matt_tool=999&utm_source=x&pdp_filters=item_id:MLB9#reviews', { mattWord: 'wallie', mattTool: '12345678' });
  const u = new URL(link);
  assert.equal(u.origin + u.pathname, 'https://www.mercadolivre.com.br/fone-samsung/p/MLB123');
  assert.equal(u.searchParams.get('matt_word'), 'wallie');
  assert.equal(u.searchParams.get('matt_tool'), '12345678');
  assert.equal(u.searchParams.get('pdp_filters'), 'item_id:MLB9');
  assert.equal(u.searchParams.get('utm_source'), null);
  assert.equal(u.hash, '');
});

test('link do ML recusa endereço que não é do Mercado Livre', () => {
  assert.throws(() => mlAffiliateLink('https://exemplo.com/p/MLB1', { mattWord: 'w', mattTool: '1' }), /Mercado Livre/);
});

test('ASIN da Amazon nos formatos comuns', () => {
  assert.equal(amazonAsin('https://www.amazon.com.br/dp/B0ABCDEF12'), 'B0ABCDEF12');
  assert.equal(amazonAsin('https://www.amazon.com.br/Suporte-TV/dp/B0ABCDEF12/ref=sr_1_1?keywords=tv'), 'B0ABCDEF12');
  assert.equal(amazonAsin('https://www.amazon.com.br/gp/product/B0ABCDEF12?psc=1'), 'B0ABCDEF12');
  assert.equal(amazonAsin('https://www.amazon.com.br/s?k=tv'), null);
});

test('link da Amazon fica curto e com a tag da conta', () => {
  assert.equal(amazonAffiliateLink('https://www.amazon.com.br/Suporte-TV/dp/B0ABCDEF12/ref=sr_1_1?tag=outra-20&keywords=tv', 'wallie-20'), 'https://www.amazon.com.br/dp/B0ABCDEF12?tag=wallie-20');
  assert.throws(() => amazonAffiliateLink('https://www.amazon.com.br/s?k=tv', 'wallie-20'), /produto/);
});

test('tag da Amazon válida', () => {
  assert.equal(validAmazonTag('wallie-20'), true);
  assert.equal(validAmazonTag('loja_ofertas-20'), true);
  assert.equal(validAmazonTag(''), false);
  assert.equal(validAmazonTag('tag com espaço'), false);
  assert.equal(validAmazonTag('x'.repeat(80)), false);
});

test('título sugerido a partir do endereço do ML', async () => {
  const { titleFromMlUrl } = await import('../lib/affiliate-links.mjs');
  assert.equal(titleFromMlUrl('https://www.mercadolivre.com.br/fone-de-ouvido-samsung-galaxy-buds-core/p/MLB123'), 'Fone de ouvido samsung galaxy buds core');
  assert.equal(titleFromMlUrl('https://produto.mercadolivre.com.br/MLB-123456-suporte-de-tv-fixo-_JM'), 'Suporte de tv fixo');
  assert.equal(titleFromMlUrl('https://www.amazon.com.br/dp/B0ABCDEF12'), '');
});
