// Estúdio de artes do Kicks: monta a arte da oferta na identidade do Achadinhos do Wallie.
// Só Canvas 2D, sem dependências. A mesma função desenha a arte parada e cada quadro do Reels.
// Fontes: "Kicks Title" (Archivo Black) e "Kicks Text" (Manrope, variável 200–800).

export const BRAND = {
  green: '#4FBA32',
  greenLight: '#A0DF45',
  navy: '#0C1D76',
  cream: '#FFF0CF',
  yellow: '#FCD605',
  ink: '#020302',
  white: '#FFFFFF',
  handle: '@achadinhosdowallie',
};

// O Instagram só aceita foto de feed entre 4:5 e 1,91:1, por isso o feed é 1080 × 1350.
export const FORMATS = {
  feed: { w: 1080, h: 1350, label: 'Feed 4:5' },
  story: { w: 1080, h: 1920, label: 'Stories 9:16' },
  reel: { w: 1080, h: 1920, label: 'Reels 9:16', duration: 7 },
};

// ---------- texto automático ----------
const BRANDS = /^(electrolux|philco|mondial|britânia|britania|tramontina|intelbras|stanley|samsung|lg|tp-link|tapo|consul|brastemp|midea|kabum!?|oster|arno|wap|multilaser|xiaomi|positivo|elgin|hisense|gazin|luvinco|omo|neve|personal|quick|flip)$/i;
const LINK = /^(de|da|do|para|sem|com)$/i;
const NOISE = /^(kit|conjunto|jogo)$/i;

export function shortName(title) {
  const clean = String(title || '').replace(/^black friday\s*•\s*/i, '').replace(/[,()].*$/, '').trim();
  const words = clean.split(/\s+/).filter((w) => !BRANDS.test(w));
  const out = [];
  for (let i = 0; i < words.length && out.length < 2; i++) {
    const w = words[i];
    if (/\d/.test(w) || /^[-–|•]$/.test(w)) break;
    if (out.length === 0 && NOISE.test(w) && words[i + 1] && /\d/.test(words[i + 1])) { i++; continue; }
    if (LINK.test(w)) {
      const next = words[i + 1];
      if (out.length === 1 && next && !/\d/.test(next) && !BRANDS.test(next)) { out.push(w, next); break; }
      break;
    }
    out.push(w);
  }
  return out.join(' ');
}

const isBlackFriday = (offer) => /black friday/i.test(offer.title || '') || /black friday/i.test(offer.notes || '');

export function money(v) {
  if (v == null || Number.isNaN(Number(v))) return '';
  return 'R$ ' + Number(v).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export function autoCopy(offer) {
  return {
    title: (shortName(offer.title) || 'Achadinho do dia').toUpperCase(),
    band: isBlackFriday(offer) ? 'Achado de Black Friday' : 'Achado do dia no grupo',
    cta: 'Comenta QUERO que eu te mando o link',
  };
}

const productName = (offer) => String(offer.title || '').replace(/^black friday\s*•\s*/i, '').trim();

// Legenda na voz do Wallie (editável no Estúdio).
export function autoCaption(offer) {
  const name = shortName(offer.title) || productName(offer).split(' ').slice(0, 3).join(' ');
  const lower = name.charAt(0).toUpperCase() + name.slice(1).toLowerCase();
  const price = money(offer.price);
  const de = offer.originalPrice && offer.price && offer.originalPrice > offer.price ? `De ${money(offer.originalPrice)} por ${price}` : `Por ${price}`;
  return [
    `Mano, olha esse ${lower.toLowerCase()} 👀`,
    `${de}${isBlackFriday(offer) ? ', achado de Black Friday' : ''}.`,
    '',
    'Comenta QUERO que eu te mando o link no direct.',
    '',
    '#achadinhos #achadinhosdowallie #casa',
  ].join('\n');
}

// Mensagem que o Pulso manda no direct de quem comentar QUERO neste post.
// {{nome}} vira o @ da pessoa (o Pulso preenche). O link do grupo vai escrito direto.
export function autoDirect(offers, groupUrl = '') {
  const lines = ['Opa {{nome}}! Aqui o link do achado 👇', ''];
  for (const o of offers) {
    lines.push(`${productName(o).slice(0, 80)}${o.price != null ? ' — ' + money(o.price) : ''}`);
    lines.push(o.affiliateUrl);
    lines.push('');
  }
  if (groupUrl) lines.push(`E pra não perder os próximos, entra no grupo: ${groupUrl}`);
  return lines.join('\n').trim().slice(0, 1000);
}

// ---------- imagem ----------
export function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Não foi possível carregar a foto.'));
    img.src = src;
  });
}

// Troca a miniatura do Mercado Livre (448 px) pela foto grande (1200 px).
export function largeImageUrl(url) {
  const m = String(url || '').match(/^https:\/\/http2\.mlstatic\.com\/D_(?:Q_|NQ_)?NP_(?:2X_)?(\d+-ML[AB]\d+_\d+)-[A-Z]+\.(webp|jpe?g|png)$/i);
  return m ? `https://http2.mlstatic.com/D_NQ_NP_2X_${m[1]}-F.${m[2]}` : url;
}

// Prepara a foto para o quadro branco: as bordas somem no branco, então sombras
// ou recortes que encostam na borda da foto original não aparecem cortados.
export function softenPhoto(img) {
  const w = img.naturalWidth || img.width, h = img.naturalHeight || img.height;
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const x = c.getContext('2d');
  x.fillStyle = '#fff'; x.fillRect(0, 0, w, h);
  x.drawImage(img, 0, 0, w, h);
  const f = Math.round(Math.min(w, h) * 0.07);
  const edges = [
    [0, 0, 0, f, 0, 0, w, f], [0, h, 0, h - f, 0, h - f, w, f],
    [0, 0, f, 0, 0, 0, f, h], [w, 0, w - f, 0, w - f, 0, f, h],
  ];
  for (const [x0, y0, x1, y1, rx, ry, rw, rh] of edges) {
    const g = x.createLinearGradient(x0, y0, x1, y1);
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g; x.fillRect(rx, ry, rw, rh);
  }
  return c;
}

// ---------- animação ----------
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const span = (t, start, dur) => clamp((t - start) / dur);
const easeOut = (p) => 1 - Math.pow(1 - p, 3);
const easeInOut = (p) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);
const easeBack = (p) => { const c = 1.7; return 1 + (c + 1) * Math.pow(p - 1, 3) + c * Math.pow(p - 1, 2); };

// ---------- desenho ----------
function fit(ctx, text, font, maxW, maxSize, minSize) {
  let s = maxSize;
  for (; s > minSize; s -= 2) { ctx.font = font(s); if (ctx.measureText(text).width <= maxW) break; }
  return s;
}

function titleLines(ctx, text, maxW, maxSize) {
  const font = (s) => `${s}px "Kicks Title"`;
  const one = fit(ctx, text, font, maxW, maxSize, 40);
  const words = text.split(' ');
  if (one >= maxSize * 0.72 || words.length < 2) return { lines: [text], size: one };
  let best = { lines: [text], size: one };
  for (let i = 1; i < words.length; i++) {
    const a = words.slice(0, i).join(' '), b = words.slice(i).join(' ');
    const s = Math.min(fit(ctx, a, font, maxW, maxSize, 40), fit(ctx, b, font, maxW, maxSize, 40));
    if (s > best.size) best = { lines: [a, b], size: s };
  }
  return best;
}

function outlinedText(ctx, text, x, y, size) {
  ctx.font = `${size}px "Kicks Title"`;
  ctx.textAlign = 'center';
  ctx.lineJoin = 'round';
  ctx.lineWidth = size * 0.26;
  ctx.strokeStyle = 'rgba(2,3,2,0.22)';
  ctx.strokeText(text, x, y + size * 0.07);
  ctx.strokeStyle = BRAND.cream;
  ctx.strokeText(text, x, y);
  ctx.fillStyle = BRAND.navy;
  ctx.fillText(text, x, y);
}

function background(ctx, W, H) {
  ctx.fillStyle = BRAND.green; ctx.fillRect(0, 0, W, H);
  const g = ctx.createRadialGradient(W / 2, H * 1.05, 0, W / 2, H * 1.05, H * 0.85);
  g.addColorStop(0, 'rgba(160,223,69,0.95)'); g.addColorStop(1, 'rgba(160,223,69,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
}

// Chamada com a palavra QUERO destacada (amarela, em Archivo Black).
function ctaPill(ctx, text, cx, cy, maxW, pulse) {
  const parts = String(text).split(/(QUERO)/);
  const fontFor = (p, s) => (p === 'QUERO' ? `${Math.round(s * 1.25)}px "Kicks Title"` : `800 ${s}px "Kicks Text"`);
  let size = 46, total = 0;
  for (; size > 26; size -= 2) {
    total = parts.reduce((sum, p) => { ctx.font = fontFor(p, size); return sum + ctx.measureText(p).width; }, 0);
    if (total + 110 <= maxW) break;
  }
  const aw = total + 110, ah = size * 2.4;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = BRAND.navy;
  ctx.shadowColor = 'rgba(2,3,2,0.28)'; ctx.shadowOffsetX = 6; ctx.shadowOffsetY = 8;
  ctx.beginPath(); ctx.roundRect(-aw / 2, -ah / 2, aw, ah, ah / 2); ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.lineWidth = 5; ctx.strokeStyle = BRAND.cream; ctx.stroke();
  ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
  let x = -total / 2;
  for (const p of parts) {
    ctx.font = fontFor(p, size);
    const w = ctx.measureText(p).width;
    if (p === 'QUERO') {
      ctx.save();
      ctx.translate(x + w / 2, 2);
      ctx.scale(pulse, pulse);
      ctx.fillStyle = BRAND.yellow;
      ctx.fillText(p, -w / 2, 0);
      ctx.restore();
    } else {
      ctx.fillStyle = BRAND.cream;
      ctx.fillText(p, x, 3);
    }
    x += w;
  }
  ctx.restore();
  ctx.textBaseline = 'alphabetic';
}

export function renderArt(canvas, { image, copy, price, originalPrice, format = 'feed' }, t = 99) {
  const F = FORMATS[format];
  if (canvas.width !== F.w) canvas.width = F.w;
  if (canvas.height !== F.h) canvas.height = F.h;
  const ctx = canvas.getContext('2d');
  const W = F.w, H = F.h, cx = W / 2;
  const tall = format !== 'feed';
  const animated = format === 'reel';
  const T = animated ? t : 99;
  ctx.save();
  ctx.clearRect(0, 0, W, H);
  background(ctx, W, H);

  // 1. título (cai e assenta)
  const top = tall ? 170 : 80;
  const { lines, size } = titleLines(ctx, copy.title || '', W - 150, tall ? 150 : 124);
  const pT = easeBack(span(T, 0.1, 0.55));
  const lineH = size * 1.0;
  ctx.save();
  ctx.globalAlpha = clamp(pT * 1.5);
  ctx.translate(cx, top + lineH * lines.length / 2);
  ctx.scale(0.6 + 0.4 * pT, 0.6 + 0.4 * pT);
  lines.forEach((l, i) => outlinedText(ctx, l, 0, (i - lines.length / 2) * lineH + size * 0.8, size));
  ctx.restore();
  let y = top + lineH * lines.length + 24;

  // 2. faixa amarela (entra deslizando)
  if (copy.band) {
    ctx.font = `800 ${tall ? 46 : 40}px "Kicks Text"`;
    const bw = ctx.measureText(copy.band).width + 64, bh = tall ? 78 : 68;
    const pB = easeOut(span(T, 0.45, 0.45));
    ctx.save();
    ctx.translate(cx + (1 - pB) * -W, y + bh / 2);
    ctx.rotate(-0.015);
    ctx.fillStyle = BRAND.yellow;
    ctx.fillRect(-bw / 2, -bh / 2, bw, bh);
    ctx.strokeStyle = BRAND.ink; ctx.lineWidth = 4; ctx.strokeRect(-bw / 2, -bh / 2, bw, bh);
    ctx.fillStyle = BRAND.navy; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(copy.band, 0, 3);
    ctx.restore();
    ctx.textBaseline = 'alphabetic';
    y += bh + (tall ? 60 : 40);
  }

  // 3. quadro branco com a foto do produto (sem recorte)
  const reserve = tall ? 360 : 150;
  const cardW = W - (tall ? 140 : 200);
  const cardH = Math.min(cardW, H - y - reserve);
  const cardX = cx - cardW / 2, cardY = y;
  const pC = easeBack(span(T, 0.75, 0.6));
  const float = animated && T > 2 ? Math.sin((T - 2) * 2.2) * 8 : 0;
  ctx.save();
  ctx.translate(cx, cardY + cardH / 2 + float);
  ctx.rotate((1 - pC) * -0.12);
  ctx.scale(0.5 + 0.5 * pC, 0.5 + 0.5 * pC);
  ctx.globalAlpha = clamp(pC * 2);
  ctx.shadowColor = 'rgba(2,3,2,0.28)'; ctx.shadowBlur = 0; ctx.shadowOffsetX = 12; ctx.shadowOffsetY = 14;
  ctx.fillStyle = BRAND.white;
  ctx.beginPath(); ctx.roundRect(-cardW / 2, -cardH / 2, cardW, cardH, 40); ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.lineWidth = 6; ctx.strokeStyle = BRAND.ink; ctx.stroke();
  if (image) {
    const pad = 40;
    const iw0 = image.naturalWidth || image.width, ih0 = image.naturalHeight || image.height;
    const k = Math.min((cardW - pad * 2) / iw0, (cardH - pad * 2) / ih0);
    const iw = iw0 * k, ih = ih0 * k;
    ctx.save();
    ctx.beginPath(); ctx.roundRect(-cardW / 2 + 6, -cardH / 2 + 6, cardW - 12, cardH - 12, 34); ctx.clip();
    ctx.drawImage(image, -iw / 2, -ih / 2, iw, ih);
    ctx.restore();
  }
  ctx.restore();

  // 4. etiqueta de preço: no Reels o preço "cai" do valor antigo até o preço atual
  if (price != null) {
    const hasDe = originalPrice && originalPrice > price;
    const bw = 480, bh = hasDe ? 160 : 120;
    const bx = cardX - 18, by = cardY + cardH - bh * 0.45 + float;
    const pP = easeBack(span(T, 1.3, 0.45));
    const drop = animated && hasDe ? easeInOut(span(T, 1.5, 1.1)) : 1;
    const shown = hasDe ? originalPrice + (price - originalPrice) * drop : price;
    const landed = animated ? span(T, 2.6, 0.35) : 0;
    const bump = animated ? 1 + Math.sin(landed * Math.PI) * 0.12 : 1;
    ctx.save();
    ctx.translate(bx + bw / 2, by + bh / 2 + (1 - pP) * 160);
    ctx.globalAlpha = clamp(pP * 2);
    ctx.rotate(-0.03);
    ctx.scale(bump, bump);
    ctx.fillStyle = BRAND.cream;
    ctx.shadowColor = 'rgba(2,3,2,0.28)'; ctx.shadowOffsetX = 8; ctx.shadowOffsetY = 10;
    ctx.beginPath(); ctx.roundRect(-bw / 2, -bh / 2, bw, bh, 28); ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.lineWidth = 5; ctx.strokeStyle = BRAND.ink; ctx.stroke();
    ctx.textAlign = 'left';
    if (hasDe) {
      const pDe = animated ? span(T, 2.2, 0.4) : 1;
      ctx.font = '600 32px "Kicks Text"';
      ctx.fillStyle = BRAND.navy;
      ctx.globalAlpha = clamp(pP * 2) * 0.7 * pDe;
      const lead = 'de ', old = money(originalPrice);
      ctx.fillText(lead + old, -bw / 2 + 32, -bh / 2 + 50);
      ctx.fillRect(-bw / 2 + 32 + ctx.measureText(lead).width, -bh / 2 + 39, ctx.measureText(old).width * pDe, 3);
      ctx.globalAlpha = clamp(pP * 2);
    }
    const por = money(shown);
    const ps = fit(ctx, money(Math.max(shown, price)), (s) => `${s}px "Kicks Title"`, bw - 64, 82, 40);
    ctx.font = `${ps}px "Kicks Title"`;
    ctx.fillStyle = BRAND.navy;
    ctx.fillText(por, -bw / 2 + 32, bh / 2 - 30);
    ctx.restore();

    // 5. selo de desconto (gira, entra quando o preço termina de cair, e pulsa)
    const pct = hasDe ? Math.round((1 - price / originalPrice) * 100) : 0;
    if (pct >= 5) {
      const pD = easeBack(span(T, animated ? 2.6 : 0, 0.4));
      const pulse = animated && T > 3.1 ? 1 + Math.sin((T - 3.1) * 5) * 0.05 : 1;
      ctx.save();
      ctx.translate(cardX + cardW - 20, cardY + 30 + float);
      ctx.rotate((1 - pD) * 1.2 + 0.18);
      ctx.scale(pD * pulse, pD * pulse);
      const r = 96;
      ctx.fillStyle = BRAND.navy;
      ctx.shadowColor = 'rgba(2,3,2,0.28)'; ctx.shadowOffsetX = 6; ctx.shadowOffsetY = 8;
      ctx.beginPath();
      for (let i = 0; i < 28; i++) { const a = (i / 28) * Math.PI * 2, rr = i % 2 ? r : r * 0.88; ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
      ctx.closePath(); ctx.fill();
      ctx.shadowColor = 'transparent';
      ctx.lineWidth = 5; ctx.strokeStyle = BRAND.cream; ctx.stroke();
      ctx.fillStyle = BRAND.yellow; ctx.textAlign = 'center';
      ctx.font = '54px "Kicks Title"'; ctx.fillText(`-${pct}%`, 0, 14);
      ctx.font = '800 22px "Kicks Text"'; ctx.fillStyle = BRAND.cream; ctx.fillText('OFF', 0, 46);
      ctx.restore();
    }
  }

  // 6. chamada com QUERO (Stories e Reels)
  if (tall && copy.cta) {
    const pA = easeOut(span(T, animated ? 3.2 : 0, 0.5));
    const pulse = animated && T > 3.7 ? 1 + Math.max(0, Math.sin((T - 3.7) * 4)) * 0.12 : 1;
    ctx.save();
    ctx.globalAlpha = pA;
    ctxSafe(ctx, () => ctaPill(ctx, copy.cta, cx, H - 220 + (1 - pA) * 40, W - 100, pulse));
    ctx.restore();
  }

  // 7. assinatura
  ctx.globalAlpha = 1;
  ctx.fillStyle = BRAND.navy; ctx.textAlign = 'center';
  ctx.font = '800 30px "Kicks Text"';
  ctx.fillText(BRAND.handle, cx, H - (tall ? 90 : 46));
  ctx.restore();
  return canvas;
}

function ctxSafe(ctx, draw) { ctx.save(); try { draw(); } finally { ctx.restore(); } }

export function toJpeg(canvas, quality = 0.92) {
  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Não foi possível gerar a imagem.'))), 'image/jpeg', quality));
}

// ---------- gravação de vídeo (com ou sem áudio) ----------
const VIDEO_TYPES_AUDIO = ['video/mp4;codecs=avc1.640028,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm'];
const VIDEO_TYPES = ['video/mp4;codecs=avc1.640028', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm'];

// Decodifica um áudio da biblioteca (Blob/ArrayBuffer) para usar na gravação.
export async function decodeAudio(data) {
  const ac = new AudioContext();
  try { return await ac.decodeAudioData(data instanceof ArrayBuffer ? data : await data.arrayBuffer()); }
  finally { void ac.close(); }
}

// Grava `draw(t)` no canvas por `duration` segundos. audio = { buffer, start, volume } e/ou
// mediaElement (som original de um vídeo enviado).
// O vídeo SEMPRE sai com trilha de som (muda, se não houver som): o Instagram recusa
// o áudio escolhido no Pulso (erro 2207082) quando o vídeo não tem trilha de áudio.
//
// Animações (sem vídeo enviado) são gravadas quadro a quadro: cada quadro é desenhado no
// tempo exato i/fps e codificado em H.264 com timestamp fixo, então o motion não trava
// mesmo quando um quadro demora para desenhar, e a aba não precisa ficar visível.
// Sem WebCodecs (ou se der erro), volta para a gravação em tempo real.
async function recordCanvas(canvas, draw, duration, opts = {}, fps = 30) {
  if (!opts.mediaElement && !opts.onStart) {
    draw(0);
    if (await framesSupported(canvas.width, canvas.height, fps)) {
      try { return await recordCanvasFrames(canvas, draw, duration, opts, fps); }
      catch (e) { console.warn('[estúdio] gravação quadro a quadro falhou, usando a gravação em tempo real', e); }
    }
  }
  return recordCanvasRealtime(canvas, draw, duration, opts, fps);
}

const AAC = 'mp4a.40.2';
const SAMPLE_RATE = 48000;
// High profile; nível 4.0 aguenta 1080×1920 a 30 qps, 4.2 a 60 qps.
const avcCodec = (fps) => (fps > 30 ? 'avc1.64002a' : 'avc1.640028');

async function framesSupported(width, height, fps) {
  const g = globalThis;
  if (!g.VideoEncoder || !g.VideoFrame || !g.AudioEncoder || !g.AudioData || !g.OfflineAudioContext) return false;
  try {
    const [v, a] = await Promise.all([
      VideoEncoder.isConfigSupported({ codec: avcCodec(fps), width, height, bitrate: 8_000_000, framerate: fps }),
      AudioEncoder.isConfigSupported({ codec: AAC, sampleRate: SAMPLE_RATE, numberOfChannels: 2, bitrate: 160_000 }),
    ]);
    return !!(v.supported && a.supported);
  } catch { return false; }
}

// Monta a trilha de som já mixada (fade de entrada e saída), ou silêncio.
async function renderAudioTrack(duration, audio) {
  const ctx = new OfflineAudioContext(2, Math.ceil(duration * SAMPLE_RATE), SAMPLE_RATE);
  if (audio?.buffer) {
    const src = ctx.createBufferSource();
    src.buffer = audio.buffer;
    const g = ctx.createGain();
    const v = Math.max(0, Math.min(1, audio.volume ?? 0.9));
    g.gain.setValueAtTime(0, 0);
    g.gain.linearRampToValueAtTime(v, 0.4);
    g.gain.setValueAtTime(v, Math.max(0.5, duration - 0.8));
    g.gain.linearRampToValueAtTime(0, duration);
    src.connect(g).connect(ctx.destination);
    src.start(0, Math.max(0, Math.min(audio.start || 0, Math.max(0, audio.buffer.duration - 0.5))));
  }
  return ctx.startRendering();
}

async function recordCanvasFrames(canvas, draw, duration, { audio } = {}, fps = 30) {
  const { Muxer, ArrayBufferTarget } = await import('mp4-muxer');
  const width = canvas.width, height = canvas.height;
  const muxer = new Muxer({
    target: new ArrayBufferTarget(),
    video: { codec: 'avc', width, height, frameRate: fps },
    audio: { codec: 'aac', sampleRate: SAMPLE_RATE, numberOfChannels: 2 },
    fastStart: 'in-memory',
    firstTimestampBehavior: 'offset',
  });
  let failure = null;
  const venc = new VideoEncoder({ output: (c, m) => muxer.addVideoChunk(c, m), error: (e) => { failure = e; } });
  venc.configure({ codec: avcCodec(fps), width, height, bitrate: 8_000_000, framerate: fps });
  const aenc = new AudioEncoder({ output: (c, m) => muxer.addAudioChunk(c, m), error: (e) => { failure = e; } });
  aenc.configure({ codec: AAC, sampleRate: SAMPLE_RATE, numberOfChannels: 2, bitrate: 160_000 });
  try {
    // som
    const track = await renderAudioTrack(duration, audio);
    const left = track.getChannelData(0), right = track.getChannelData(1);
    for (let off = 0; off < track.length; off += 1024) {
      const n = Math.min(1024, track.length - off);
      const data = new Float32Array(n * 2);
      data.set(left.subarray(off, off + n), 0);
      data.set(right.subarray(off, off + n), n);
      const ad = new AudioData({ format: 'f32-planar', sampleRate: SAMPLE_RATE, numberOfFrames: n, numberOfChannels: 2, timestamp: Math.round(off * 1e6 / SAMPLE_RATE), data });
      aenc.encode(ad);
      ad.close();
    }
    // imagem, um quadro por vez no tempo exato
    const total = Math.round(duration * fps);
    const frameUs = 1e6 / fps;
    for (let i = 0; i < total; i++) {
      if (failure) throw failure;
      draw(i / fps);
      const frame = new VideoFrame(canvas, { timestamp: Math.round(i * frameUs), duration: Math.round(frameUs) });
      venc.encode(frame, { keyFrame: i % fps === 0 });
      frame.close();
      // segura a fila para não acumular quadros na memória
      while (venc.encodeQueueSize > 4) {
        if ('ondequeue' in venc) await new Promise((r) => venc.addEventListener('dequeue', r, { once: true }));
        else await venc.flush();
      }
    }
    await Promise.all([venc.flush(), aenc.flush()]);
    if (failure) throw failure;
    muxer.finalize();
    return new Blob([muxer.target.buffer], { type: 'video/mp4' });
  } finally {
    if (venc.state !== 'closed') venc.close();
    if (aenc.state !== 'closed') aenc.close();
  }
}

async function recordCanvasRealtime(canvas, draw, duration, { audio, mediaElement, onStart } = {}, fps = 30) {
  let type = VIDEO_TYPES_AUDIO.find((m) => MediaRecorder.isTypeSupported(m));
  const withTrack = !!type;
  if (!type) type = VIDEO_TYPES.find((m) => MediaRecorder.isTypeSupported(m));
  if (!type) throw new Error('Este navegador não grava vídeo. Use o Chrome.');
  draw(0);
  const video = canvas.captureStream(fps);
  let ac = null, gain = null;
  const tracks = [...video.getVideoTracks()];
  if (withTrack) {
    ac = new AudioContext();
    const dest = ac.createMediaStreamDestination();
    gain = ac.createGain();
    gain.connect(dest);
    // fonte muda para garantir que a trilha exista mesmo sem som
    const silence = ac.createConstantSource();
    const mute = ac.createGain();
    mute.gain.value = 0;
    silence.connect(mute).connect(dest);
    silence.start();
    if (mediaElement) ac.createMediaElementSource(mediaElement).connect(gain);
    tracks.push(...dest.stream.getAudioTracks());
  }
  const rec = new MediaRecorder(new MediaStream(tracks), { mimeType: type, videoBitsPerSecond: 8_000_000, audioBitsPerSecond: 160_000 });
  const chunks = [];
  rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
  const done = new Promise((r) => (rec.onstop = r));
  if (ac) await ac.resume();
  rec.start();
  if (ac && audio?.buffer) {
    const src = ac.createBufferSource();
    src.buffer = audio.buffer;
    const g = ac.createGain();
    const v = Math.max(0, Math.min(1, audio.volume ?? 0.9)), now = ac.currentTime;
    g.gain.setValueAtTime(0, now);
    g.gain.linearRampToValueAtTime(v, now + 0.4);
    g.gain.setValueAtTime(v, now + Math.max(0.5, duration - 0.8));
    g.gain.linearRampToValueAtTime(0, now + duration);
    src.connect(g).connect(gain);
    src.start(now, Math.max(0, Math.min(audio.start || 0, Math.max(0, audio.buffer.duration - 0.5))));
  }
  if (onStart) await onStart();
  const start = performance.now();
  await new Promise((resolve) => {
    const frame = () => {
      const t = (performance.now() - start) / 1000;
      draw(t);
      if (t < duration) requestAnimationFrame(frame); else resolve();
    };
    requestAnimationFrame(frame);
  });
  rec.stop();
  video.getTracks().forEach((tr) => tr.stop());
  await done;
  if (ac) void ac.close();
  return new Blob(chunks, { type: type.split(';')[0] });
}

// Grava o Reels animado do template de oferta (MP4 quando o navegador permite).
export function recordReel(canvas, opts, audio) {
  return recordCanvas(canvas, (t) => renderArt(canvas, { ...opts, format: 'reel' }, t), FORMATS.reel.duration, { audio });
}

// ---------- template "Legenda": fotos ou vídeo em tela cheia + faixas de texto ----------
// layout: 'single' (1 foto), 'grid4' (4 fotos) ou 'video'. Título em faixas pretas, subtítulo em faixas brancas.
// item pode ser a imagem direto ou { src, fit }: 'cover' preenche o quadro (fotos e vídeos enviados),
// 'contain' mostra o produto inteiro sobre branco (fotos de anúncio).
function cover(ctx, item, x, y, w, h) {
  const src = item && item.src ? item.src : item, fit = item && item.fit === 'contain' ? 'contain' : 'cover';
  const sw = src.videoWidth || src.naturalWidth || src.width, sh = src.videoHeight || src.naturalHeight || src.height;
  if (!sw || !sh) { ctx.fillStyle = '#d9d9d9'; ctx.fillRect(x, y, w, h); return; }
  if (fit === 'contain') {
    ctx.fillStyle = '#FFFFFF'; ctx.fillRect(x, y, w, h);
    const pad = Math.min(w, h) * 0.06, k = Math.min((w - pad * 2) / sw, (h - pad * 2) / sh);
    ctx.drawImage(src, x + (w - sw * k) / 2, y + (h - sh * k) / 2, sw * k, sh * k);
    return;
  }
  const k = Math.max(w / sw, h / sh), cw = w / k, ch = h / k;
  ctx.drawImage(src, (sw - cw) / 2, (sh - ch) / 2, cw, ch, x, y, w, h);
}

function wrap(ctx, text, maxW) {
  const out = [];
  for (const para of String(text || '').split('\n')) {
    let line = '';
    for (const word of para.split(/\s+/).filter(Boolean)) {
      const next = line ? line + ' ' + word : word;
      if (line && ctx.measureText(next).width > maxW) { out.push(line); line = word; } else line = next;
    }
    if (line) out.push(line);
  }
  return out;
}

function boxedLines(ctx, lines, cx, y, size, lineH, fg, bg, pad) {
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  for (const l of lines) {
    const w = ctx.measureText(l).width;
    ctx.fillStyle = bg;
    ctx.fillRect(cx - w / 2 - pad, y, w + pad * 2, lineH);
    ctx.fillStyle = fg;
    ctx.fillText(l, cx, y + lineH / 2 + size * 0.04);
    y += lineH;
  }
  return y;
}

/**
 * @param {HTMLCanvasElement} canvas
 * @param {{ layout?: string, images?: any[], video?: any, title?: string, subtitle?: string, format?: string }} opts
 */
export function renderCaption(canvas, { layout = 'grid4', images = [], video = null, title = '', subtitle = '', format = 'feed' }) {
  const F = FORMATS[format === 'story' ? 'story' : 'feed'];
  if (canvas.width !== F.w) canvas.width = F.w;
  if (canvas.height !== F.h) canvas.height = F.h;
  const ctx = canvas.getContext('2d');
  const W = F.w, H = F.h, tall = format === 'story';
  ctx.save();
  ctx.fillStyle = '#111'; ctx.fillRect(0, 0, W, H);
  if (layout === 'video' && video) cover(ctx, video, 0, 0, W, H);
  else if (layout === 'single') { if (images[0]) cover(ctx, images[0], 0, 0, W, H); }
  else {
    const hw = W / 2, hh = H / 2;
    [[0, 0], [hw, 0], [0, hh], [hw, hh]].forEach(([x, y], i) => {
      if (images[i]) cover(ctx, images[i], x, y, hw, hh);
      else { ctx.fillStyle = i % 3 ? '#cfcfcf' : '#e2e2e2'; ctx.fillRect(x, y, hw, hh); }
    });
  }

  // faixas de texto, centralizadas (no 4 fotos ficam bem no cruzamento)
  const maxW = W * 0.84;
  const tSize = tall ? 66 : 60, sSize = tall ? 52 : 46;
  ctx.font = `800 ${tSize}px "Kicks Text"`;
  const tLines = wrap(ctx, title, maxW);
  ctx.font = `600 ${sSize}px "Kicks Text"`;
  const sLines = wrap(ctx, subtitle, maxW);
  const tH = tSize * 1.28, sH = sSize * 1.3;
  const total = tLines.length * tH + sLines.length * sH;
  let y = (layout === 'grid4' ? H / 2 : H * (tall ? 0.58 : 0.55)) - total / 2;
  ctx.font = `800 ${tSize}px "Kicks Text"`;
  y = boxedLines(ctx, tLines, W / 2, y, tSize, tH, '#FFFFFF', '#000000', 26);
  ctx.font = `600 ${sSize}px "Kicks Text"`;
  boxedLines(ctx, sLines, W / 2, y, sSize, sH, '#000000', '#FFFFFF', 22);

  // @ do perfil, sempre na arte
  ctx.font = `800 ${tall ? 34 : 30}px "Kicks Text"`;
  const hb = tall ? 150 : 52, hw2 = ctx.measureText(BRAND.handle).width + 40, hh2 = tall ? 56 : 50;
  ctx.fillStyle = 'rgba(0,0,0,0.78)';
  ctx.beginPath(); ctx.roundRect(W / 2 - hw2 / 2, H - hb - hh2, hw2, hh2, hh2 / 2); ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText(BRAND.handle, W / 2, H - hb - hh2 / 2 + 2);
  ctx.restore();
  return canvas;
}

// Grava o template Legenda em cima de um vídeo enviado (Reels/Stories 9:16). Usa o som original
// do vídeo, ou o áudio da biblioteca quando um for escolhido. Máximo de 90 s.
export async function recordCaptionVideo(canvas, opts, videoEl, audio) {
  const duration = Math.min(90, videoEl.duration || 0);
  if (!duration) throw new Error('Não consegui ler a duração do vídeo.');
  videoEl.pause();
  videoEl.currentTime = 0;
  videoEl.muted = !!audio?.buffer;
  await new Promise((r) => (videoEl.readyState >= 2 ? r() : (videoEl.onloadeddata = r)));
  try {
    return await recordCanvas(canvas, () => renderCaption(canvas, { ...opts, layout: 'video', video: videoEl, format: 'story' }), duration,
      { audio, mediaElement: audio?.buffer ? null : videoEl, onStart: () => videoEl.play() });
  } finally { videoEl.pause(); }
}

export async function ensureFonts(base = '') {
  const faces = [
    new FontFace('Kicks Title', `url(${base}/fonts/archivo-black.ttf)`),
    new FontFace('Kicks Text', `url(${base}/fonts/manrope.ttf)`, { weight: '200 800' }),
  ];
  for (const f of faces) { await f.load(); document.fonts.add(f); }
}

import { renderStoryMotion } from './story-motion.mjs';
// Grava o Stories animado "Do grupo pro seu carrinho" (15 s, 60 qps)
export function recordStoryMotion(canvas, opts, audio) {
  return recordCanvas(canvas, (t) => renderStoryMotion(canvas, opts, t), 15, { audio }, 60);
}
