'use client';

import { useState, type FormEvent } from 'react';
import { Copy, ExternalLink, LoaderCircle, Plus, Wand2, Link2 } from 'lucide-react';
import { platforms as platformNames, type Offer, type Platform } from '../../lib/crm-types';

type Result = { platform: Platform; link: string; title: string };

export default function GeneratorView({ copy, onCreateOffer, onConnections }: { copy: (text: string, success: string) => void; onCreateOffer: (draft: Partial<Offer>) => void; onConnections: () => void }) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const [needsConnection, setNeedsConnection] = useState(false);
  const [result, setResult] = useState<Result | null>(null);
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
  return <>
    <section className="panel api-panel">
      <div className="panel-heading"><div><span className="eyebrow">LINK DE AFILIADO</span><h2>Do produto ao seu link</h2><p>Cole o endereço de um produto do Mercado Livre, da Shopee ou da Amazon. O link sai com a identificação da sua conta, sem rastreio de mais ninguém.</p></div></div>
      <form onSubmit={submit}><fieldset className="form-fields" disabled={pending}><label>Endereço do produto<input name="url" type="url" required maxLength={2000} placeholder="https://www.mercadolivre.com.br/…" autoComplete="off" /></label></fieldset><button className="button primary full" disabled={pending}>{pending ? <LoaderCircle className="spin" size={16} /> : <Wand2 size={16} />}{pending ? 'Gerando seu link…' : 'Gerar link'}</button></form>
      {error && <div className="error-banner" role="alert"><p>{error}</p>{needsConnection && <button className="button" onClick={onConnections}><Link2 size={16} />Ir para Conexões</button>}</div>}
      {result && <div className="secret-box"><strong>Seu link de afiliado · {platformNames[result.platform]}</strong><input aria-label="Link de afiliado gerado" readOnly value={result.link} onFocus={event => event.currentTarget.select()} /><button className="button" onClick={() => copy(result.link, 'Link copiado.')}><Copy size={15} />Copiar link</button><a className="button" href={result.link} target="_blank" rel="noopener noreferrer"><ExternalLink size={15} />Abrir</a><button className="button primary" onClick={() => onCreateOffer({ platform: result.platform, affiliateUrl: result.link, title: result.title })}><Plus size={15} />Criar oferta com este link</button></div>}
    </section>
  </>;
}
