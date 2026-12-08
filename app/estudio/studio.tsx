'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, Download, Film, Image as ImageIcon, LoaderCircle, Music, Pause, Play, Search, Send, Trash2, Upload, X } from 'lucide-react';
import type { CrmData, Offer } from '@/lib/crm-types';
import {
  autoCaption, autoCopy, autoDirect, decodeAudio, ensureFonts, FORMATS, largeImageUrl, loadImage,
  money, recordCaptionVideo, recordReel, recordStoryMotion, renderArt, renderCaption, softenPhoto, toJpeg,
} from '@/lib/art-studio.mjs';
import './studio.css';
import { ensureStoryMotionFonts, storyMotionOpts } from '@/lib/story-motion.mjs';

type StudioOffer = Offer & { imageUrl?: string };
type Copy = { title: string; band: string; cta: string };
type Kind = 'feed' | 'story' | 'reels';
type Template = 'offer' | 'caption';
type Layout = 'single' | 'grid4' | 'video';
type Slot = { src: CanvasImageSource; fit: 'cover' | 'contain'; thumb: string; label: string };
type AudioItem = { id: string; name: string; duration: number; uses: number };

const kindLabels: Record<Kind, string> = { feed: 'Foto no feed', story: 'Stories', reels: 'Reels' };
const layoutLabels: Record<Layout, string> = { single: '1 foto', grid4: '4 fotos', video: 'Vídeo' };
const live = (o: StudioOffer) => ['ready', 'published'].includes(o.status) && (!o.expiresAt || Date.parse(o.expiresAt) > Date.now());
const slug = (s: string) => s.toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'arte';
const cleanTitle = (t: string) => t.replace(/^black friday\s*•\s*/i, '');
const proxied = (url: string) => '/api/estudio/imagem?url=' + encodeURIComponent(url);
const seconds = (s: number) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;
const CAPTION_TITLE = 'Meu novo vício: achar achadinho em promoção';
const CAPTION_SUB = 'Criei um grupo pra compartilhar as melhores ofertas';

function save(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

// opções do Stories animado: foto da oferta + até 2 fotos de outras ofertas para a abertura
async function motionOpts(offer: StudioOffer, others: StudioOffer[] = []) {
  await ensureStoryMotionFonts();
  const image = await offerPhoto(offer);
  const pool = others.filter((o) => o.imageUrl && o.id !== offer.id).slice(0, 4);
  const extras = (await Promise.all(pool.map((o) => offerPhoto(o).catch(() => null)))).filter(Boolean).slice(0, 2);
  return storyMotionOpts(offer, image, extras, money, cleanTitle(offer.title));
}
async function offerPhoto(offer: StudioOffer) {
  if (!offer.imageUrl) throw new Error('Essa oferta não tem foto cadastrada.');
  try { return await loadImage(proxied(largeImageUrl(offer.imageUrl))); }
  catch { return await loadImage(proxied(offer.imageUrl)); }
}

function captionText(title: string, sub: string) {
  return [title, '', sub ? sub + '.' : '', '', 'Comenta QUERO que eu te mando os links no direct.', '', '#achadinhos #achadinhosdowallie #casa'].join('\n').replace(/\n{3,}/g, '\n\n');
}

export default function Studio({ pulsoBridge = true }: { pulsoBridge?: boolean }) {
  const [template, setTemplate] = useState<Template>('offer');
  const [offers, setOffers] = useState<StudioOffer[] | null>(null);
  const [groupUrl, setGroupUrl] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [search, setSearch] = useState('');
  const [busy, setBusy] = useState('');
  const [fontsReady, setFontsReady] = useState(false);
  // template de oferta
  const [selected, setSelected] = useState<StudioOffer | null>(null);
  const [image, setImage] = useState<HTMLCanvasElement | null>(null);
  const [copy, setCopy] = useState<Copy>({ title: '', band: '', cta: '' });
  // template legenda
  const [layout, setLayout] = useState<Layout>('grid4');
  const [picks, setPicks] = useState<StudioOffer[]>([]);
  const [slots, setSlots] = useState<(Slot | null)[]>([null, null, null, null]);
  const [capTitle, setCapTitle] = useState(CAPTION_TITLE);
  const [capSub, setCapSub] = useState(CAPTION_SUB);
  const [videoUrl, setVideoUrl] = useState('');
  // publicação
  const [caption, setCaption] = useState('');
  const [direct, setDirect] = useState('');
  const [kind, setKind] = useState<Kind>('feed');
  const [photoUrl, setPhotoUrl] = useState('');
  const [storyAnimated, setStoryAnimated] = useState(true);

  const feedRef = useRef<HTMLCanvasElement>(null);
  const storyRef = useRef<HTMLCanvasElement>(null);
  const reelRef = useRef<HTMLCanvasElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);


  const [embedded, setEmbedded] = useState(false);
  useEffect(() => { setEmbedded(window.self !== window.top); }, []);
  useEffect(() => {
    ensureFonts('').then(() => setFontsReady(true)).catch(() => setError('Não foi possível carregar as fontes do Estúdio.'));
    fetch('/api/crm', { cache: 'no-store' }).then(async r => {
      const data = await r.json();
      if (!r.ok) throw new Error(data.error);
      setOffers((data as CrmData).offers as StudioOffer[]);
      setGroupUrl((data as CrmData).groups.find(g => g.status === 'active' && g.inviteUrl)?.inviteUrl || '');
    }).catch(e => setError(e instanceof Error ? e.message : 'Não foi possível carregar as ofertas.'));
  }, []);

  const list = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (offers || []).filter(live).filter(o => !q || o.title.toLowerCase().includes(q))
      .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
  }, [offers, search]);

  const kinds: Kind[] = template === 'offer' ? ['feed', 'story', 'reels'] : layout === 'video' ? ['reels', 'story'] : ['feed', 'story'];
  useEffect(() => { if (!kinds.includes(kind)) setKind(kinds[0]); }, [kinds, kind]);
  const slotCount = layout === 'grid4' ? 4 : 1;

  // ----- template de oferta -----
  const choose = useCallback(async (offer: StudioOffer) => {
    setSelected(offer); setImage(null); setNotice(''); setError('');
    setCopy(autoCopy(offer)); setCaption(autoCaption(offer)); setDirect(autoDirect([offer], groupUrl));
    try { setImage(softenPhoto(await offerPhoto(offer))); }
    catch (e) { setError(e instanceof Error ? e.message : 'Não consegui carregar a foto desta oferta.'); }
  }, [groupUrl]);

  // ----- template legenda -----
  const togglePick = useCallback(async (offer: StudioOffer) => {
    setError(''); setNotice('');
    const has = picks.some(p => p.id === offer.id);
    const next = has ? picks.filter(p => p.id !== offer.id) : [...picks, offer].slice(-4);
    setPicks(next);
    setDirect(autoDirect(next, groupUrl));
    if (has || layout === 'video') return;
    try {
      const img = await offerPhoto(offer);
      // o quadro vazio é escolhido só quando a foto chega (cliques rápidos não disputam o mesmo quadro)
      setSlots(cur => {
        const index = cur.slice(0, slotCount).findIndex(s => !s);
        return index < 0 ? cur : cur.map((s, i) => (i === index ? { src: img, fit: 'contain', thumb: proxied(offer.imageUrl!), label: cleanTitle(offer.title) } : s));
      });
    } catch (e) { setError(e instanceof Error ? e.message : 'Não consegui carregar a foto desta oferta.'); }
  }, [picks, groupUrl, layout, slotCount]);

  async function uploadSlot(index: number, file: File | undefined) {
    if (!file) return;
    try {
      const bitmap = await createImageBitmap(file);
      setSlots(cur => cur.map((s, i) => (i === index ? { src: bitmap, fit: 'cover', thumb: URL.createObjectURL(file), label: file.name } : s)));
    } catch { setError('Não consegui abrir essa imagem.'); }
  }
  function chooseVideo(file: File | undefined) {
    if (!file) return;
    if (file.size > 300 * 1024 * 1024) { setError('O vídeo pode ter no máximo 300 MB.'); return; }
    if (videoUrl) URL.revokeObjectURL(videoUrl);
    setVideoUrl(URL.createObjectURL(file));
  }
  useEffect(() => { if (template === 'caption' && !caption.includes(capTitle)) setCaption(captionText(capTitle, capSub)); }, [template]); // eslint-disable-line react-hooks/exhaustive-deps

  const offerOpts = useMemo(() => selected && image ? { image, copy, price: selected.price, originalPrice: selected.originalPrice } : null, [selected, image, copy]);
  const capOpts = useMemo(() => ({ layout, images: slots.slice(0, slotCount).map(s => s && { src: s.src, fit: s.fit }), title: capTitle, subtitle: capSub }), [layout, slots, slotCount, capTitle, capSub]);

  // prévias paradas
  useEffect(() => {
    if (!fontsReady) return;
    if (template === 'offer' && offerOpts) {
      if (feedRef.current) renderArt(feedRef.current, { ...offerOpts, format: 'feed' });
      if (storyRef.current) renderArt(storyRef.current, { ...offerOpts, format: 'story' });
    }
    if (template === 'caption' && layout !== 'video') {
      if (feedRef.current) renderCaption(feedRef.current, { ...capOpts, format: 'feed' });
      if (storyRef.current) renderCaption(storyRef.current, { ...capOpts, format: 'story' });
    }
  }, [template, offerOpts, capOpts, layout, fontsReady]);

  // prévias animadas (Reels da oferta e vídeo da legenda)
  useEffect(() => {
    if (!fontsReady || !reelRef.current || busy === 'record') return;
    const canvas = reelRef.current, v = videoRef.current;
    if (template === 'offer' && !offerOpts) return;
    if (template === 'caption' && layout !== 'video') return;
    if (template === 'caption' && v && videoUrl) { v.muted = true; void v.play().catch(() => {}); }
    let frame = 0; const t0 = performance.now();
    const loop = () => {
      if (template === 'offer' && offerOpts) renderArt(canvas, { ...offerOpts, format: 'reel' }, ((performance.now() - t0) / 1000) % (FORMATS.reel.duration + 1));
      else renderCaption(canvas, { ...capOpts, layout: 'video', video: videoUrl ? v : null, format: 'story' });
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, [template, offerOpts, capOpts, layout, videoUrl, fontsReady, busy]);

  // O áudio do Reels agora é escolhido no Pulso, na hora de agendar (áudios do Instagram).
  const chosenAudio = async () => undefined;
  const markUsed = async () => {};

  // ----- gerar arquivos -----
  const ready = template === 'offer' ? !!offerOpts : layout === 'video' ? !!videoUrl : slots.slice(0, slotCount).some(Boolean);
  async function makeBlob(k: Kind): Promise<Blob> {
    const c = document.createElement('canvas');
    if (template === 'offer') {
      if (!offerOpts) throw new Error('Escolha uma oferta primeiro.');
      if (k === 'reels' || (k === 'story' && storyAnimated)) {
        const audio = await chosenAudio();
        setBusy('record');
        try { return k === 'story' && selected ? await recordStoryMotion(c, await motionOpts(selected), audio) : await recordReel(c, offerOpts, audio); } finally { setBusy(''); }
      }
      renderArt(c, { ...offerOpts, format: k === 'feed' ? 'feed' : 'story' });
      return toJpeg(c);
    }
    if (layout === 'video') {
      if (!videoUrl) throw new Error('Escolha um vídeo primeiro.');
      const audio = await chosenAudio();
      // vídeo novo a cada gravação: o som de um <video> só pode ser ligado à gravação uma vez
      const v = document.createElement('video');
      v.src = videoUrl; v.playsInline = true; v.preload = 'auto';
      await new Promise((resolve, reject) => { v.onloadedmetadata = resolve; v.onerror = () => reject(new Error('Não consegui abrir esse vídeo.')); });
      setBusy('record');
      try { return await recordCaptionVideo(c, capOpts, v, audio); } finally { setBusy(''); v.removeAttribute('src'); v.load(); }
    }
    renderCaption(c, { ...capOpts, format: k === 'feed' ? 'feed' : 'story' });
    return toJpeg(c);
  }
  const isVideoKind = (k: Kind) => k === 'reels' || (template === 'caption' && layout === 'video') || (template === 'offer' && k === 'story' && storyAnimated);
  const name = () => slug(template === 'offer' ? copy.title : capTitle);

  async function download(k: Kind) {
    setError(''); setNotice(isVideoKind(k) ? 'Gravando o vídeo… deixe esta aba aberta.' : '');
    try {
      const blob = await makeBlob(k);
      const ext = blob.type === 'video/mp4' ? 'mp4' : blob.type.startsWith('video') ? 'webm' : 'jpg';
      save(blob, `${name()}-${k}.${ext}`);
      if (blob.type.startsWith('video')) await markUsed();
      setNotice('Arquivo baixado.');
    } catch (e) { setError(e instanceof Error ? e.message : 'Não foi possível gerar o arquivo.'); setNotice(''); }
  }

  async function sendToPulso() {
    setError(''); setNotice(isVideoKind(kind) ? 'Gravando o vídeo e enviando para o Pulso… deixe esta aba aberta.' : 'Enviando para o Pulso…');
    try {
      const blob = await makeBlob(kind);
      if (blob.type.startsWith('video') && blob.type !== 'video/mp4') throw new Error('Este navegador gravou em WebM. Use o Chrome para gerar MP4.');
      setBusy('send');
      const form = new FormData();
      form.set('kind', kind); form.set('caption', caption); form.set('direct', direct);
      form.set('file', blob, `${name()}.${blob.type === 'video/mp4' ? 'mp4' : 'jpg'}`);
      const response = await fetch('/api/estudio/pulso', { method: 'POST', body: form });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error);
      if (blob.type.startsWith('video')) await markUsed();
      setNotice(`Pronto! Ficou como rascunho no Pulso (${kindLabels[kind]}). Abra o Pulso para agendar ou publicar.`);
    } catch (e) { setError(e instanceof Error ? e.message : 'Não foi possível enviar para o Pulso.'); setNotice(''); }
    finally { setBusy(''); }
  }

  // ----- Stories do dia: um Stories por envio pendente do WhatsApp, agendado no mesmo horário
  async function storiesDoDia() {
    if (!fontsReady) { setError('Espere as fontes carregarem e tente de novo.'); return; }
    setError(''); setNotice('Buscando os envios de hoje do WhatsApp…'); setBusy('send');
    try {
      const [sch, crm] = await Promise.all([
        fetch('/api/whatsapp-schedule').then(r => r.json()) as Promise<{ jobs?: { id: string; scheduled_at: string; status: string; title: string }[] }>,
        fetch('/api/crm').then(r => r.json()) as Promise<CrmData>,
      ]);
      const pubs = new Map(((crm.publications || []) as unknown as { id: string; offerId: string }[]).map(p => [p.id, p]));
      const byId = new Map((crm.offers as StudioOffer[]).map(o => [o.id, o]));
      const end = new Date(); end.setHours(23, 59, 59, 999);
      const day = new Date().toLocaleDateString('sv-SE');
      const doneKey = 'kicks-stories-' + day;
      let done: string[] = [];
      try { done = JSON.parse(localStorage.getItem(doneKey) || '[]'); } catch { done = []; }
      const jobs = (sch.jobs || []).filter(j => j.status === 'pending' && Date.parse(j.scheduled_at) > Date.now() + 5 * 60000 && Date.parse(j.scheduled_at) <= end.getTime() && !done.includes(j.id))
        .sort((a, b) => Date.parse(a.scheduled_at) - Date.parse(b.scheduled_at));
      if (!jobs.length) { setNotice('Nenhum envio do WhatsApp pendente sem Stories para o resto de hoje.'); return; }
      const dayOffers = jobs.map((j) => { const p = pubs.get(j.id); return p ? byId.get(p.offerId) : undefined; }).filter((o): o is StudioOffer => !!o);
      let ok = 0; const semFoto: string[] = []; const falhas: string[] = [];
      for (let i = 0; i < jobs.length; i++) {
        const j = jobs[i];
        const pub = pubs.get(j.id); const offer = pub ? byId.get(pub.offerId) : undefined;
        if (!offer) { falhas.push(j.title); continue; }
        if (!offer.imageUrl) { semFoto.push(cleanTitle(offer.title)); continue; }
        setNotice(`Gravando o Stories ${i + 1} de ${jobs.length} (deixe esta aba aberta e visível): ${cleanTitle(offer.title)}…`);
        try {
          const c = document.createElement('canvas');
          const others = [...dayOffers.slice(i + 1), ...dayOffers.slice(0, i)];
          const blob = await recordStoryMotion(c, await motionOpts(offer, others));
          if (blob.type !== 'video/mp4') throw new Error('Este navegador não grava MP4. Use o Chrome.');
          const fd = new FormData();
          fd.set('kind', 'story'); fd.set('caption', ''); fd.set('direct', autoDirect([offer], groupUrl));
          fd.set('scheduledAt', new Date(j.scheduled_at).toISOString());
          fd.set('file', blob, `${slug(offer.title)}-story.mp4`);
          const response = await fetch('/api/estudio/pulso', { method: 'POST', body: fd });
          const result = await response.json();
          if (!response.ok) throw new Error(result.error);
          ok++; done.push(j.id);
          try { localStorage.setItem(doneKey, JSON.stringify(done)); } catch {}
        } catch { falhas.push(cleanTitle(offer.title)); }
      }
      setNotice(`Pronto: ${ok} Stories agendados no Pulso, cada um no horário do seu envio no WhatsApp.`
        + (semFoto.length ? ` Sem foto (cole a foto na oferta e rode de novo): ${semFoto.join(', ')}.` : '')
        + (falhas.length ? ` Não foram: ${falhas.join(', ')}.` : ''));
    } catch (e) { setError(e instanceof Error ? e.message : 'Não foi possível montar os Stories do dia.'); setNotice(''); }
    finally { setBusy(''); }
  }
  // ----- colar a foto de uma oferta que está sem foto
  async function savePhoto() {
    if (!selected) return;
    const url = photoUrl.trim();
    if (!/^https:\/\//.test(url)) { setError('Cole o link da foto (começa com https://).'); return; }
    setBusy('send'); setError('');
    try {
      const response = await fetch('/api/crm', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ action: 'offer.save', offer: { ...selected, imageUrl: url } }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Não consegui salvar a foto.');
      const updated = { ...selected, imageUrl: url };
      setOffers(cur => (cur ? cur.map(o => (o.id === updated.id ? updated : o)) : cur));
      setPhotoUrl(''); setNotice('Foto salva na oferta.');
      await choose(updated);
    } catch (e) { setError(e instanceof Error ? e.message : 'Não consegui salvar a foto.'); }
    finally { setBusy(''); }
  }
  const working = busy !== '';
  const showAudio = template === 'offer' || layout === 'video';
  const showEditor = template === 'offer' ? !!selected : true;

  return <div className="studio-shell">
    <header className="studio-header">
      {!embedded && <a className="studio-back" href="/"><ArrowLeft size={18} />Voltar ao Kicks</a>}
      <div><h1>Estúdio de artes</h1><p>Monte a arte da oferta ou um post com fotos e vídeo, sempre com o @achadinhosdowallie.</p></div>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center', marginLeft: 'auto' }}>
        {pulsoBridge && <button className="button primary" type="button" disabled={working} onClick={() => void storiesDoDia()} title="Um Stories para cada envio pendente de hoje no WhatsApp, já agendado no Pulso no mesmo horário"><Send size={16} />Stories do dia → Pulso</button>}
        {template === 'offer' && selected && !selected.imageUrl && <span style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
          <input className="input" style={{ minWidth: 260 }} placeholder="Cole o link da foto do produto" value={photoUrl} onChange={e => setPhotoUrl(e.target.value)} />
          <button className="button" type="button" disabled={working || !photoUrl.trim()} onClick={() => void savePhoto()}>Salvar foto</button>
        </span>}
      </div>
      <div className="studio-tabs" role="tablist">
        <button role="tab" aria-selected={template === 'offer'} className={template === 'offer' ? 'active' : ''} onClick={() => setTemplate('offer')}>Oferta (verde)</button>
        <button role="tab" aria-selected={template === 'caption'} className={template === 'caption' ? 'active' : ''} onClick={() => setTemplate('caption')}>Legenda (fotos e vídeo)</button>
      </div>
    </header>
    {error && <div className="studio-alert error" role="alert">{error}</div>}
    {notice && <div className="studio-alert" role="status">{notice}</div>}
    <div className="studio-grid">
      <aside className="studio-list">
        <p className="studio-hint">{template === 'offer' ? 'Escolha a oferta.' : layout === 'video' ? 'Marque as ofertas que aparecem no vídeo (os links vão no direct do QUERO).' : 'Marque até 4 ofertas. As fotos entram nos quadros e os links vão no direct do QUERO.'}</p>
        <label className="studio-search"><Search size={16} /><input value={search} onChange={e => setSearch(e.target.value)} placeholder="Buscar oferta" aria-label="Buscar oferta" /></label>
        {!offers && !error && <p className="studio-muted"><LoaderCircle className="spin" size={16} /> Carregando ofertas…</p>}
        {offers && !list.length && <p className="studio-muted">Nenhuma oferta pronta e dentro da validade.</p>}
        <ul>{list.map(o => {
          const active = template === 'offer' ? selected?.id === o.id : picks.some(p => p.id === o.id);
          return <li key={o.id}><button className={active ? 'active' : ''} onClick={() => void (template === 'offer' ? choose(o) : togglePick(o))}>
            {o.imageUrl && <img src={o.imageUrl} alt="" loading="lazy" />}
            <span><strong>{cleanTitle(o.title)}</strong><small>{money(o.price)}{o.originalPrice && o.price && o.originalPrice > o.price ? ` · de ${money(o.originalPrice)}` : ''}</small></span>
          </button></li>;
        })}</ul>
      </aside>
      <section className="studio-editor">
        {!showEditor && <div className="studio-empty"><ImageIcon size={28} /><p>Escolha uma oferta na lista para criar a arte.</p></div>}
        {showEditor && <>
          {template === 'caption' && <div className="studio-kinds" role="radiogroup" aria-label="Modelo">
            {(Object.keys(layoutLabels) as Layout[]).map(l => <label key={l} className={layout === l ? 'active' : ''}><input type="radio" name="layout" checked={layout === l} onChange={() => setLayout(l)} />{layoutLabels[l]}</label>)}
          </div>}

          <div className={`studio-previews ${template === 'caption' && layout === 'video' ? 'one' : template === 'caption' ? 'two' : ''}`}>
            {!(template === 'caption' && layout === 'video') && <>
              <figure><canvas ref={feedRef} /><figcaption>Feed 4:5</figcaption></figure>
              <figure><canvas ref={storyRef} /><figcaption>Stories 9:16</figcaption></figure>
            </>}
            {(template === 'offer' || layout === 'video') && <figure><canvas ref={reelRef} /><figcaption>{template === 'offer' ? 'Reels animado' : 'Vídeo 9:16 (Reels e Stories)'}</figcaption></figure>}
          </div>
          {template === 'offer' && !image && !error && <p className="studio-muted"><LoaderCircle className="spin" size={16} /> Carregando a foto…</p>}

          {template === 'offer' && <div className="studio-fields">
            <label>Título<input value={copy.title} maxLength={40} onChange={e => setCopy({ ...copy, title: e.target.value.toUpperCase() })} /></label>
            <label>Faixa amarela<input value={copy.band} maxLength={40} onChange={e => setCopy({ ...copy, band: e.target.value })} /></label>
            <label>Chamada (Stories e Reels)<input value={copy.cta} maxLength={50} onChange={e => setCopy({ ...copy, cta: e.target.value })} /><small>Escreva QUERO em maiúsculas para ele ficar em destaque.</small></label>
          </div>}

          {template === 'caption' && <>
            {layout !== 'video' && <div className={`studio-slots n${slotCount}`}>
              {slots.slice(0, slotCount).map((s, i) => <div key={i} className="studio-slot">
                {s ? <img src={s.thumb} alt={s.label} /> : <span className="studio-slot-empty">Quadro {i + 1}</span>}
                <div className="studio-slot-actions">
                  <label className="button small"><Upload size={14} />Foto<input type="file" accept="image/*" hidden onChange={e => void uploadSlot(i, e.target.files?.[0])} /></label>
                  {s && <button className="button small" onClick={() => setSlots(cur => cur.map((x, j) => (j === i ? null : x)))} aria-label="Limpar quadro"><X size={14} /></button>}
                </div>
              </div>)}
            </div>}
            {layout === 'video' && <div className="studio-video">
              <label className="button"><Film size={16} />{videoUrl ? 'Trocar vídeo' : 'Escolher vídeo'}<input type="file" accept="video/mp4,video/quicktime,video/webm" hidden onChange={e => chooseVideo(e.target.files?.[0])} /></label>
              <small>Até 90 segundos entram no Reels. Se não escolher um áudio da biblioteca, fica o som original do vídeo.</small>
              <video ref={videoRef} src={videoUrl || undefined} muted loop playsInline preload="auto" hidden />
            </div>}
            <div className="studio-fields two">
              <label>Título (faixa preta)<textarea rows={2} maxLength={120} value={capTitle} onChange={e => setCapTitle(e.target.value)} /></label>
              <label>Subtítulo (faixa branca)<textarea rows={2} maxLength={140} value={capSub} onChange={e => setCapSub(e.target.value)} /></label>
            </div>
          </>}

          {showAudio && <p className="studio-hint">🎵 O áudio do Instagram (em alta ou busca) você escolhe no Pulso, ao agendar o Reels.{template === 'caption' ? ' Aqui o vídeo sai com o som original.' : ''}</p>}

          <div className="studio-actions">
            {kinds.map(k => <button key={k} className="button" disabled={!ready || working} onClick={() => void download(k)}>
              {isVideoKind(k) ? <Film size={16} /> : <Download size={16} />}{kindLabels[k]} ({isVideoKind(k) ? 'MP4' : 'JPG'})</button>)}
            {busy === 'record' && <span className="studio-muted"><LoaderCircle className="spin" size={16} /> Gravando…</span>}
          </div>

          <div className="studio-pulso">
            <h2>Enviar para o Pulso</h2>
            <p>Vai como <b>rascunho</b> no Instagram do Achadinhos. Você agenda ou publica pelo Pulso.</p>
            <div className="studio-kinds" role="radiogroup" aria-label="Formato">
              {kinds.map(k => <label key={k} className={kind === k ? 'active' : ''}><input type="radio" name="kind" checked={kind === k} onChange={() => setKind(k)} />{kindLabels[k]}</label>)}
            </div>
            {template === 'offer' && kind === 'story' && <label className="studio-check"><input type="checkbox" checked={storyAnimated} onChange={e => setStoryAnimated(e.target.checked)} />Stories animado (o mesmo vídeo de 7 s do Reels)</label>}
            {kind !== 'story' && <label>Legenda<textarea rows={6} maxLength={2200} value={caption} onChange={e => setCaption(e.target.value)} /></label>}
            <label>Direct de quem comentar QUERO neste post<textarea rows={6} maxLength={1000} value={direct} onChange={e => setDirect(e.target.value)} /><small>{'{{nome}}'} vira o @ da pessoa. Funciona depois que o post for publicado pelo Pulso.</small></label>
            <button className="button primary" disabled={!ready || working} onClick={() => void sendToPulso()}>{busy === 'send' || busy === 'record' ? <LoaderCircle className="spin" size={16} /> : <Send size={16} />}Enviar como rascunho</button>
          </div>
        </>}
      </section>
    </div>
  </div>;
}
