import type { CrmData } from '../../lib/crm-types';

// Datas fixas; o teste congela o relógio em FIXED_NOW.
export const FIXED_NOW = Date.parse('2026-12-08T15:00:00-03:00');
const g1 = '11111111-1111-4111-8111-111111111111', g2 = '22222222-2222-4222-8222-222222222222';
const o1 = 'aaaaaaa1-0000-4000-8000-000000000001', o2 = 'aaaaaaa2-0000-4000-8000-000000000002', o3 = 'aaaaaaa3-0000-4000-8000-000000000003';
const p1 = 'bbbbbbb1-0000-4000-8000-000000000001', p2 = 'bbbbbbb2-0000-4000-8000-000000000002';

export const crmFixture: CrmData = {
  groups: [
    { id: g1, name: 'ACHADINHOS DO WALLIE', category: 'Casa', inviteUrl: 'https://chat.whatsapp.com/AbCdEf123', members: 120, status: 'active', createdAt: '2026-11-10T12:00:00.000Z' },
    { id: g2, name: 'Grupo pausado', category: '', inviteUrl: '', members: 0, status: 'paused', createdAt: '2026-11-01T12:00:00.000Z' },
  ],
  offers: [
    { id: o1, title: 'Fone Samsung Galaxy Buds Core, branco', platform: 'mercadolivre', price: 264, originalPrice: 299.9, installments: 10, coupon: '', affiliateUrl: 'https://mercadolivre.com.br/p/MLB1?matt_word=x&matt_tool=1', status: 'ready', expiresAt: '', notes: '', createdAt: '2026-12-07T12:00:00.000Z' },
    { id: o2, title: 'Frigideira antiaderente 4 em 1', platform: 'shopee', price: 42.99, originalPrice: null, coupon: 'CASA10', affiliateUrl: 'https://s.shopee.com.br/abc', status: 'published', expiresAt: '2026-12-31T23:59:00.000Z', notes: 'nota', createdAt: '2026-12-06T12:00:00.000Z' },
    { id: o3, title: 'Suporte de TV fixo', platform: 'amazon', price: null, originalPrice: null, coupon: '', affiliateUrl: 'https://amazon.com.br/dp/B0?tag=x', status: 'draft', expiresAt: '', notes: '', createdAt: '2026-12-05T12:00:00.000Z' },
  ],
  publications: [
    { id: p1, offerId: o1, groupId: g1, code: 'c'.repeat(32), status: 'generated', createdAt: '2026-12-07T13:00:00.000Z', publishedAt: null },
    { id: p2, offerId: o2, groupId: g1, code: 'd'.repeat(32), status: 'published', createdAt: '2026-12-06T13:00:00.000Z', publishedAt: '2026-12-06T14:00:00.000Z' },
  ],
  clicks: [
    { publicationId: p1, day: '2026-12-07', count: 4 },
    { publicationId: p2, day: '2026-12-06', count: 6 },
  ],
  platforms: ['mercadolivre', 'shopee'],
  publicLinksEnabled: false,
};
