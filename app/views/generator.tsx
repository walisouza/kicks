'use client';

import { useState, type FormEvent } from 'react';
import { ArrowLeft, ArrowRight, ChevronDown, Copy, ExternalLink, Link2, LoaderCircle, Plus, Wand2 } from 'lucide-react';
import BrandLogo from '../brand-logo';
import Finance from '../finance';
import { platforms as platformNames, type Offer, type Platform } from '../../lib/crm-types';

type Result = { platform: Platform; link: string; title: string };
const markets: { id: Platform; text: string; placeholder: string }[] = [
  { id: 'shopee', text: 'Cole a URL de um produto da Shopee e gere seu link de afiliado.', placeholder: 'https://shopee.com.br/produto…' },
  { id: 'mercadolivre', text: 'Cole a URL de um produto do Mercado Livre e gere seu link de afiliado.', placeholder: 'https://www.mercadolivre.com.br/produto…' },
  { id: 'amazon', text: 'Cole a URL de um produto da Amazon e gere seu link de afiliado.', placeholder: 'https://www.amazon.com.br/dp/…' },
];

export default function GeneratorView({ copy, onCreateOffer, onConnections }: { copy: (text: string, success: string) => void; onCreateOffer: (draft: Partial<Offer>) => void; onConnections: () => void }) {
  const [platform, setPlatform] = useState<Platform | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const [needsConnection, setNeedsConnection] = useState(false);
  const [result, setResult] = useState<Result | null>(null);
  const market = markets.find(item => item.id === platform);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const url = String(new FormData(event.currentTarget).get('url') || '').trim();
    setPending(true); setError(''); setNeedsConnection(false); setResult(null);
    try {
      const response = await fetch('/api/links', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'generate', url }) });
      const body = await response.json();
      if (!response.ok) { setNeedsConnection(response.status === 409); throw new Error(body.error || 'Não foi possível gerar o link.'); }
      setResult(body as Result);
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : 'Não foi possível gerar o link.');
    } finally {
      setPending(false);
    }
  }

  if (!market) return <>
    <div className="page-heading"><div><h1>Gerar link de afiliado</h1><p>Escolha o marketplace para gerar o seu link de afiliado.</p></div></div>
    <div className="kx-market-grid">{markets.map(item => <button key={item.id} className="kx-market" onClick={() => { setPlatform(item.id); setResult(null); setError(''); }}>
      <BrandLogo brand={item.id} decorative /><h3>{platformNames[item.id]}</h3><p>{item.text}</p><span className="text-button">Abrir gerador <ArrowRight size={13} /></span>
    </button>)}</div>
  </>;

  return <div className="kx-narrow">
    <button className="kx-back" onClick={() => setPlatform(null)}><ArrowLeft size={14} />Voltar para Gerar link de afiliado</button>
    <section className="kx-hero">
      <span className="kx-field-label"><span><Wand2 size={12} /> Gerador de links {platformNames[market.id]}</span></span>
      <h2>Gere seu link de afiliado</h2>
      <p>Cole a URL de um produto e receba o link pronto para divulgar, com a identificação da sua conta e sem rastreio de mais ninguém.</p>
      <form className="kx-inline" onSubmit={submit}><input name="url" type="url" required maxLength={2000} placeholder={market.placeholder} autoComplete="off" aria-label="Endereço do produto" disabled={pending} /><button className="button primary" disabled={pending}>{pending ? <LoaderCircle className="spin" size={16} /> : <Wand2 size={16} />}{pending ? 'Gerando…' : 'Gerar link'}</button></form>
      {error && <div className="error-banner" role="alert"><p>{error}</p>{needsConnection && <button className="button" onClick={onConnections}><Link2 size={16} />Configurar credenciais</button>}</div>}
      {result && <div className="secret-box"><strong>Seu link de afiliado · {platformNames[result.platform]}</strong><input aria-label="Link de afiliado gerado" readOnly value={result.link} onFocus={event => event.currentTarget.select()} /><button className="button" onClick={() => copy(result.link, 'Link copiado.')}><Copy size={15} />Copiar link</button><a className="button" href={result.link} target="_blank" rel="noopener noreferrer"><ExternalLink size={15} />Abrir</a><button className="button primary" onClick={() => onCreateOffer({ platform: result.platform, affiliateUrl: result.link, title: result.title })}><Plus size={15} />Criar oferta com este link</button></div>}
    </section>
    <details className="kx-accordion">
      <summary><BrandLogo brand={market.id} decorative /><span>Credenciais {platformNames[market.id]}<small>Dados da sua conta usados para gerar os links.</small></span><ChevronDown size={16} style={{ marginLeft: 'auto' }} /></summary>
      <Finance view="connections" only={market.id} />
    </details>
  </div>;
}
