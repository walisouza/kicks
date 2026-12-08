'use client';
import {useState} from 'react';
import {ArrowUpRight, Check, ChevronRight, Link2, Plus, ShoppingBag, Users} from 'lucide-react';
import type {CrmData, Offer} from '../lib/crm-types';
import {offerStages, platforms} from '../lib/crm-types';
import BrandLogo, {brandNames, type Brand} from './brand-logo';
type Props = {data:CrmData; clicks:number; onView:(view:'offers'|'groups'|'links'|'platforms')=>void; onCreate:()=>void; onGroup:()=>void; onEdit:(offer:Offer)=>void; onPublish:(id:string)=>void};
const count=(value:number)=>new Intl.NumberFormat('pt-BR').format(value);
const money=(value:number|null)=>value===null?'Preço não informado':new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'}).format(value);
const stageKeys=Object.keys(offerStages) as Offer['status'][];
export default function Overview({data,clicks,onView,onCreate,onGroup,onEdit,onPublish}:Props) {
  const [selectedId,setSelectedId]=useState<string|null>(null);
  const selected=data.offers.find(offer=>offer.id===selectedId)??data.offers[0];
  const active=data.groups.filter(group=>group.status==='active');
  const ready=data.offers.filter(offer=>offer.status==='ready'&&(!offer.expiresAt||Date.parse(offer.expiresAt)>Date.now()));
  const published=data.publications.filter(publication=>publication.status==='published');
  const canPublish=selected&&active.length>0&&['ready','published'].includes(selected.status)&&(!selected.expiresAt||Date.parse(selected.expiresAt)>Date.now());
  const complete=[data.groups.length>0,data.offers.length>0,data.publications.length>0];
  return <>
    <div className="summary-grid">
      <section className="operation-summary" aria-label="Resumo da operação">
        <div className="summary-heading"><span>Seu alcance, organizado</span><span className="period-pill">Sua operação</span></div>
        <div className="summary-numbers">
          <button onClick={()=>onView('groups')}><span>Grupos ativos</span><strong>{count(active.length)}<Users size={19}/></strong><small>{count(data.groups.reduce((total,group)=>total+group.members,0))} membros informados</small></button>
          <button onClick={()=>onView('offers')}><span>Ofertas prontas</span><strong>{count(ready.length)}<ShoppingBag size={19}/></strong><small>{count(data.offers.length)} ofertas no catálogo</small></button>
          <button onClick={()=>onView('links')}><span>Publicações confirmadas</span><strong>{count(published.length)}<Link2 size={19}/></strong><small>Envios confirmados por você</small></button>
        </div>
        <div className="pipeline-caption"><span>Do rascunho ao grupo</span><button onClick={()=>onView('offers')}>Abrir funil<ArrowUpRight size={13}/></button></div>
        <div className={`pipeline-track ${data.offers.length?'':'is-empty'}`} aria-label="Distribuição das ofertas no funil">{data.offers.length>0&&stageKeys.map(stage=>{const n=data.offers.filter(offer=>offer.status===stage).length;return n?<span key={stage} className={`pipeline-segment segment-${stage}`} style={{flex:n}} title={`${offerStages[stage]}: ${n}`}/>:null;})}</div>
        <div className="pipeline-legend">{stageKeys.map(stage=><span key={stage}><i className={`segment-${stage}`}/>{offerStages[stage]}<b>{count(data.offers.filter(offer=>offer.status===stage).length)}</b></span>)}</div>
      </section>
      <section className="click-summary">
        <div className="summary-heading"><span>Cliques de saída</span><button className="round-button" aria-label="Ver relatório de cliques" onClick={()=>onView('links')}><ArrowUpRight size={19}/></button></div>
        <strong className="click-value">{count(clicks)}<MouseCursor/></strong>
        <span className="click-period">{data.publicLinksEnabled?'Nos últimos 90 dias':'Aguardando links públicos'}</span>
        <div className="source-cards">{(['mercadolivre','shopee','amazon'] as const).map(brand=><button key={brand} aria-label={`${brandNames[brand]}: ${data.platforms.includes(brand)?'habilitada':'para depois'}`} onClick={()=>onView('platforms')} className={data.platforms.includes(brand)?'enabled':''}><BrandLogo brand={brand} decorative/><small>{data.platforms.includes(brand)?'Habilitada':'Para depois'}</small></button>)}</div>
      </section>
    </div>
    {!complete.every(Boolean)&&<div className="setup-strip"><span>Comece por aqui<small>{complete.filter(Boolean).length}/3 passos</small></span>{[{label:'Adicione um grupo',done:complete[0],action:onGroup},{label:'Cadastre uma oferta',done:complete[1],action:onCreate},{label:'Prepare a mensagem',done:complete[2],action:()=>selected&&canPublish?onPublish(selected.id):onView('offers')}].map((step,i)=><button key={step.label} onClick={step.action}><span className={step.done?'step-check':'step-index'}>{step.done?<Check size={13}/>:i+1}</span>{step.label}<ChevronRight size={13}/></button>)}</div>}
    <section className="offer-workspace">
      <div className="workspace-heading"><h2>Central de ofertas<span>{count(data.offers.length)}</span></h2><div className="workspace-tabs"><button className="selected" onClick={()=>onView('offers')}>Ofertas<ShoppingBag size={14}/></button><button onClick={()=>onView('groups')}>Grupos<Users size={14}/></button><button onClick={()=>onView('links')}>Publicações<Link2 size={14}/></button></div><button className="round-button" aria-label="Cadastrar oferta" onClick={onCreate}><Plus size={19}/></button></div>
      <div className="offer-desk">
        <div className="desk-list"><div className="desk-list-caption"><span>Últimas ofertas</span><span>Etapa</span></div>{data.offers.length?data.offers.slice(0,5).map(offer=><button key={offer.id} className={`desk-offer ${selected?.id===offer.id?'selected':''}`} onClick={()=>setSelectedId(offer.id)} aria-pressed={selected?.id===offer.id}><BrandLogo brand={offer.platform} small decorative/><span><strong>{offer.title}</strong><small>{platforms[offer.platform]}</small></span><span className={`desk-stage stage-${offer.status}`}>{offerStages[offer.status]}</span><ChevronRight size={14}/></button>):<div className="desk-empty-list"><ShoppingBag size={28} strokeWidth={1.3}/><p>Seu catálogo está pronto para receber a primeira oferta.</p></div>}<button className="desk-add" onClick={onCreate}><Plus size={15}/>Adicionar oferta</button></div>
        {selected?<div className="offer-detail"><div className="detail-top"><span>Detalhes da oferta</span><button aria-label={`Editar ${selected.title}`} onClick={()=>onEdit(selected)}><ArrowUpRight size={17}/></button></div><div className="detail-title"><h3>{selected.title}</h3><span className={`badge ${canPublish?'green':'neutral'}`}>{offerStages[selected.status]}</span></div><div className="detail-source"><BrandLogo brand={selected.platform} decorative/><span>{platforms[selected.platform]}</span><span className="detail-channel"><BrandLogo brand="whatsapp" small decorative/>Para seus grupos</span></div><div className="detail-facts"><div><span>Preço da oferta</span><strong>{money(selected.price)}</strong></div><div><span>Cupom</span><strong>{selected.coupon||'Sem cupom'}</strong></div><div><span>Publicações preparadas</span><strong>{count(data.publications.filter(p=>p.offerId===selected.id).length)}</strong></div></div><div className="detail-bottom"><span>{selected.expiresAt?`Validade: ${new Date(selected.expiresAt).toLocaleDateString('pt-BR')}`:'Sem data de encerramento'}<small>Mensagem pronta para copiar e enviar.</small></span><button className="button primary" onClick={()=>canPublish?onPublish(selected.id):onEdit(selected)}>{canPublish?'Preparar publicação':'Editar oferta'}<ArrowUpRight size={15}/></button></div></div>:<div className="offer-detail detail-empty"><div className="empty-brand-stack"><BrandLogo brand="mercadolivre"/><BrandLogo brand="shopee"/><BrandLogo brand="amazon"/></div><span>Do link ao grupo.</span><h3>Sua próxima oferta<br/>começa aqui.</h3><p>Cadastre um produto, adicione seu link de afiliado e prepare a mensagem para o WhatsApp.</p><button className="button primary" onClick={onCreate}>Cadastrar primeira oferta<Plus size={16}/></button></div>}
      </div>
    </section>
    <section className="ecosystem"><div><span className="ecosystem-title">Seu ecossistema</span><small>Plataformas de ofertas e canais</small></div><div className="ecosystem-brands">{(['mercadolivre','shopee','amazon','whatsapp','facebook'] as Brand[]).map(brand=><button key={brand} onClick={()=>onView('platforms')}><BrandLogo brand={brand} small decorative/><span>{brandNames[brand]}<small>{brand==='facebook'?'Canal futuro':brand==='whatsapp'?'Envio manual':data.platforms.includes(brand as 'mercadolivre'|'shopee'|'amazon')?'Habilitada':'Para depois'}</small></span></button>)}</div><button className="round-button" aria-label="Ver plataformas e canais" onClick={()=>onView('platforms')}><ArrowUpRight size={17}/></button></section>
  </>;
}
function MouseCursor(){return <svg width="26" height="30" viewBox="0 0 26 30" fill="none" aria-hidden="true"><path d="M3 2L23 17L14 19L10 27L3 2Z" fill="currentColor"/><path d="M3 2L23 17L14 19L10 27L3 2Z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round"/></svg>;}
