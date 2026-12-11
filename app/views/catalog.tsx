'use client';

import { useMemo, useState } from 'react';
import { ArrowUpDown, ImageOff, LayoutGrid, Search } from 'lucide-react';
import BrandLogo from '../brand-logo';
import { currency, expired } from '../ui/format';
import { platforms as platformNames, type Offer, type Platform } from '../../lib/crm-types';

type Sort = 'recent' | 'price' | 'discount';
const PAGE = 40;

const capitalize = (text: string) => text ? text.charAt(0).toLocaleUpperCase('pt-BR') + text.slice(1) : text;
export const offerCategory = (offer: Offer) => { const name = capitalize((offer.category || offer.persona?.tema || '').trim()); return !name || name.toLowerCase() === 'outros' ? 'Outros' : name; };
export const commissionValue = (offer: Offer) => typeof offer.commissionRate === 'number' && typeof offer.price === 'number' ? offer.price * offer.commissionRate / 100 : null;
const discount = (offer: Offer) => typeof offer.price === 'number' && typeof offer.originalPrice === 'number' && offer.originalPrice > offer.price ? 1 - offer.price / offer.originalPrice : 0;

export function catalogOffers(offers: Offer[]) {
  return offers.filter(offer => (offer.status === 'ready' || offer.status === 'published') && !expired(offer));
}

export default function CatalogView({ offers, platforms, onOpen }: { offers: Offer[]; platforms: Platform[]; onOpen: (offer: Offer) => void }) {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [store, setStore] = useState<Platform | ''>('');
  const [sort, setSort] = useState<Sort>('recent');
  const [limit, setLimit] = useState(PAGE);
  const available = useMemo(() => catalogOffers(offers), [offers]);
  const categories = useMemo(() => {
    const map = new Map<string, { name: string; image?: string; count: number }>();
    for (const offer of available) {
      const name = offerCategory(offer);
      const entry = map.get(name) ?? { name, count: 0 };
      entry.count++;
      if (!entry.image && offer.imageUrl) entry.image = offer.imageUrl;
      map.set(name, entry);
    }
    return [...map.values()].sort((a, b) => (a.name === 'Outros' ? 1 : 0) - (b.name === 'Outros' ? 1 : 0) || b.count - a.count);
  }, [available]);
  const visible = useMemo(() => {
    const term = search.trim().toLowerCase();
    const list = available.filter(offer =>
      (!term || offer.title.toLowerCase().includes(term)) &&
      (!category || offerCategory(offer) === category) &&
      (!store || offer.platform === store));
    if (sort === 'price') return [...list].sort((a, b) => (a.price ?? Infinity) - (b.price ?? Infinity));
    if (sort === 'discount') return [...list].sort((a, b) => discount(b) - discount(a));
    return [...list].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [available, search, category, store, sort]);
  const stores = (['shopee', 'mercadolivre', 'amazon'] as Platform[]).filter(p => platforms.includes(p) || available.some(o => o.platform === p));

  return <div className="kx-catalog">
    <label className="kx-search"><Search size={17} /><input value={search} onChange={event => { setSearch(event.target.value); setLimit(PAGE); }} placeholder="Buscar produtos…" aria-label="Buscar produtos" /></label>
    <div className="kx-categories" role="list" aria-label="Categorias">
      <button role="listitem" className={`kx-category ${category === '' ? 'active' : ''}`} onClick={() => setCategory('')}><span className="kx-category-art"><LayoutGrid size={26} /></span>Todas</button>
      {categories.map(item => <button role="listitem" key={item.name} className={`kx-category ${category === item.name ? 'active' : ''}`} onClick={() => { setCategory(item.name); setLimit(PAGE); }}><span className="kx-category-art">{item.image ? <img src={item.image} alt="" loading="lazy" /> : <LayoutGrid size={22} />}</span>{item.name}</button>)}
    </div>
    <div className="kx-filters">
      <label className="kx-pill"><ArrowUpDown size={14} /><select value={sort} onChange={event => setSort(event.target.value as Sort)} aria-label="Ordenar"><option value="recent">Mais recentes</option><option value="price">Menor preço</option><option value="discount">Maior desconto</option></select></label>
      {stores.map(p => <button key={p} className={`kx-pill ${store === p ? 'active' : ''}`} onClick={() => { setStore(store === p ? '' : p); setLimit(PAGE); }}><BrandLogo brand={p} decorative />{platformNames[p]}</button>)}
    </div>
    {visible.length === 0 ? <p className="kx-empty">Nenhuma oferta encontrada. Ajuste a busca ou os filtros.</p> : <div className="kx-grid">
      {visible.slice(0, limit).map(offer => {
        const commission = commissionValue(offer);
        return <article className="kx-card" key={offer.id}>
          <span className="kx-card-store" title={platformNames[offer.platform]}><BrandLogo brand={offer.platform} decorative /></span>
          <button className="kx-card-image" onClick={() => onOpen(offer)} aria-label={`Ver ${offer.title}`}>{offer.imageUrl ? <img src={offer.imageUrl} alt="" loading="lazy" /> : <ImageOff size={30} />}</button>
          <div className="kx-card-body">
            <h3 className="kx-card-title">{offer.title}</h3>
            <span className="kx-chip">{offerCategory(offer)}</span>
            <p className="kx-price">Preço: <strong>{currency(offer.price)}</strong>{typeof offer.originalPrice === 'number' && typeof offer.price === 'number' && offer.originalPrice > offer.price && <s>{currency(offer.originalPrice)}</s>}</p>
            {commission !== null && <p className="kx-commission">Comissão: {currency(commission)} <small>({offer.commissionRate}%)</small></p>}
          </div>
          <button className="button primary kx-card-action" onClick={() => onOpen(offer)}>Divulgar este produto</button>
        </article>;
      })}
    </div>}
    {visible.length > limit && <div style={{ display: 'flex', justifyContent: 'center', marginTop: 20 }}><button className="kx-pill" onClick={() => setLimit(limit + PAGE)}>Ver mais ofertas ({visible.length - limit})</button></div>}
  </div>;
}
