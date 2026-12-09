'use client';

import { useEffect, useRef, useState } from 'react';
import { Copy, ExternalLink, ImageDown, ImageOff, Link2, Palette, Pencil, Share2, Star, X } from 'lucide-react';
import BrandLogo from '../brand-logo';
import { currency } from './format';
import { offerCategory, commissionValue } from '../views/catalog';
import { offerMessage } from '@/lib/offer-message.mjs';
import { whatsappOfferLink } from '@/lib/affiliate-url.mjs';
import { platforms as platformNames, type Offer } from '../../lib/crm-types';

/** Copia a foto como PNG (formato aceito pela área de transferência), passando pelo Kicks para não "sujar" o canvas. */
async function copyProductImage(url: string) {
  const response = await fetch('/api/estudio/imagem?url=' + encodeURIComponent(url));
  if (!response.ok) throw new Error('Foto indisponível.');
  const bitmap = await createImageBitmap(await response.blob());
  const canvas = document.createElement('canvas');
  canvas.width = bitmap.width; canvas.height = bitmap.height;
  canvas.getContext('2d')!.drawImage(bitmap, 0, 0);
  const png = await new Promise<Blob>((resolve, reject) => canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error('png')), 'image/png'));
  await navigator.clipboard.write([new ClipboardItem({ 'image/png': png })]);
}

export default function ProductModal({ offer, onClose, copy, notify, onEdit, onPublish }: { offer: Offer; onClose: () => void; copy: (text: string, success: string) => void; notify: (message: string) => void; onEdit: (offer: Offer) => void; onPublish: (offer: Offer) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const [copyingImage, setCopyingImage] = useState(false);
  useEffect(() => {
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    ref.current?.focus();
    return () => { document.body.style.overflow = overflow; document.removeEventListener('keydown', onKey); };
  }, [onClose]);
  const link = whatsappOfferLink(offer, offer.affiliateUrl);
  const message = offerMessage(offer, link);
  const commission = commissionValue(offer);
  const hasDiscount = typeof offer.price === 'number' && typeof offer.originalPrice === 'number' && offer.originalPrice > offer.price;
  const store = platformNames[offer.platform];
  async function share() {
    if (navigator.share) { try { await navigator.share({ text: message }); } catch { /* cancelado */ } }
    else copy(message, 'Mensagem copiada.');
  }
  async function copyImage() {
    if (!offer.imageUrl) return;
    setCopyingImage(true);
    try { await copyProductImage(offer.imageUrl); notify('Imagem copiada. Cole no WhatsApp antes do texto.'); }
    catch { notify('Não foi possível copiar a imagem neste navegador. Abra a foto e copie por ela.'); }
    finally { setCopyingImage(false); }
  }
  return <div className="modal-backdrop" onMouseDown={event => { if (event.target === event.currentTarget) onClose(); }}>
    <div ref={ref} tabIndex={-1} className="modal kx-product-modal" role="dialog" aria-modal="true" aria-label={offer.title}>
      <button className="icon-button kx-close" onClick={onClose} aria-label="Fechar"><X size={20} /></button>
      <div className="kx-product">
        <div className="kx-product-media">
          <div className="kx-product-photo"><span className="kx-card-store"><BrandLogo brand={offer.platform} decorative /></span>{offer.imageUrl ? <img src={offer.imageUrl} alt={offer.title} /> : <ImageOff size={40} />}</div>
          <div className="kx-stats">
            {typeof offer.rating === 'number' && <div className="kx-stat"><span>Avaliação</span><strong><Star size={13} /> {offer.rating.toFixed(1)}</strong></div>}
            {typeof offer.soldCount === 'number' && <div className="kx-stat"><span>Vendidos</span><strong>{offer.soldCount.toLocaleString('pt-BR')}</strong></div>}
            <div className="kx-stat"><span>Preço</span><strong>{currency(offer.price)}</strong></div>
            {hasDiscount && <div className="kx-stat"><span>Antes</span><strong><s>{currency(offer.originalPrice)}</s></strong></div>}
          </div>
        </div>
        <div className="kx-product-info">
          <h2 className="kx-product-title">{offer.title}</h2>
          <span className="kx-chip">{offerCategory(offer)}</span>
          <div className="kx-stats">
            <div className="kx-stat"><span>Preço</span><strong>{currency(offer.price)}</strong></div>
            <div className="kx-stat"><span>Comissão{typeof offer.commissionRate === 'number' ? ` (${offer.commissionRate}%)` : ''}</span><strong>{commission !== null ? '+' + currency(commission) : '—'}</strong></div>
          </div>
          <div className="kx-field-label">Seu link de afiliado</div>
          <div className="kx-inline"><input readOnly value={link} aria-label="Seu link de afiliado" onFocus={event => event.currentTarget.select()} /><button className="button primary" onClick={() => copy(link, 'Link copiado.')}><Copy size={15} />Copiar</button></div>
          <a className="text-button" href={link} target="_blank" rel="noopener noreferrer"><ExternalLink size={13} />Abrir no {store}</a>
          <div className="kx-field-label">Mensagem pronta para divulgar</div>
          <div className="kx-whatsapp"><div className="kx-bubble">{offer.imageUrl && <img src={offer.imageUrl} alt="" />}{message}</div><p className="kx-bubble-note">Prévia de como chega no WhatsApp</p></div>
          <div className="kx-actions">
            <button className="button primary" onClick={() => copy(message, 'Mensagem copiada.')}><Copy size={15} />Copiar mensagem</button>
            <button className="button" onClick={() => void share()} aria-label="Compartilhar"><Share2 size={15} /></button>
            <button className="button" onClick={() => onEdit(offer)} aria-label="Editar oferta"><Pencil size={15} /></button>
          </div>
          {offer.imageUrl && <button className="button full" disabled={copyingImage} onClick={() => void copyImage()}><ImageDown size={15} />{copyingImage ? 'Copiando imagem…' : 'Copiar imagem do produto'}</button>}
          <p className="kx-hint">Cole a imagem primeiro no WhatsApp e depois o texto: assim a foto vai junto, sem esperar a prévia do link carregar.</p>
          <div className="kx-actions two">
            <a className="button" href="/estudio"><Palette size={15} />Criar imagem para Story</a>
            <button className="button" onClick={() => onPublish(offer)}><Link2 size={15} />Preparar publicação</button>
          </div>
        </div>
      </div>
    </div>
  </div>;
}
