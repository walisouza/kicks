export type Platform = 'mercadolivre' | 'shopee' | 'amazon';
export type Group = { id: string; name: string; category: string; inviteUrl: string; members: number; status: 'active' | 'paused'; createdAt: string };
export type Offer = { id: string; title: string; platform: Platform; price: number | null; originalPrice: number | null; installments?: number | null; coupon: string; affiliateUrl: string; status: 'draft' | 'ready' | 'published' | 'ended'; expiresAt: string; notes: string; createdAt: string; imageUrl?: string; category?: string; persona?: { nota?: number; tema?: string }; commissionRate?: number | null; rating?: number | null; soldCount?: number | null };
export type Publication = { id: string; offerId: string; groupId: string; code: string; status: 'generated' | 'published'; createdAt: string; publishedAt: string | null };
export type ClickDay = { publicationId: string; day: string; count: number };
export type CrmData = { groups: Group[]; offers: Offer[]; publications: Publication[]; clicks: ClickDay[]; platforms: Platform[]; publicLinksEnabled: boolean };
export const platforms: Record<Platform, string> = { mercadolivre: 'Mercado Livre', shopee: 'Shopee', amazon: 'Amazon' };
export const offerStages = { draft: 'Rascunho', ready: 'Pronta para publicar', published: 'Publicada', ended: 'Encerrada' };
