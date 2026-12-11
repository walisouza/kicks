import { platforms as platformNames, offerStages, type Offer, type Platform } from '../../lib/crm-types';

export const platformCodes = Object.keys(platformNames) as Platform[];
export const stages = Object.keys(offerStages) as Offer['status'][];
export const currency = (value: number | null) => value === null ? 'Preço não informado' : new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);
export const number = (value: number) => new Intl.NumberFormat('pt-BR').format(value);
export const date = (value: string) => new Date(value).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' });
export const expired = (offer: Offer) => !!offer.expiresAt && new Date(offer.expiresAt).getTime() <= Date.now();
export const initials = (name: string) => name.trim().split(/\s+/).slice(0, 2).map(part => part[0]).join('').toUpperCase();
