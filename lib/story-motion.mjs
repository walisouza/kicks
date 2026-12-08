// Stories animado "Do grupo pro seu carrinho" (base: prompt 02 "Sua loja em comercial").
// 1080 × 1920, 15 s. Desenha o quadro do tempo t (segundos) no canvas.
// opts: { image, extras: [img, img], title, price, original, seal: {num, txt}, store, date,
//         opening: [a, b], headline, final: [a, b], cta, handle }
export const STORY_MOTION_DURATION = 15;

const W = 1080, H = 1920;
const C = {
  creme: '#F1E6D2', creme2: '#FFF1D6', verde: '#0B4930', verde2: '#0E5638', claro: '#DDE6A6',
  marrom: '#261B15', cinza: '#8B7B6B', card: '#FBF8F2', floor: '#E4D5BB',
};
const F = {
  title: (s) => `${s}px "Kicks Title", "Archivo Black", sans-serif`,
  text: (s, w = 600) => `${w} ${s}px "Kicks Text", Manrope, sans-serif`,
  script: (s) => `${s}px "Kicks Script", Yellowtail, cursive`,
};

export async function ensureStoryMotionFonts(base = '') {
  if ([...document.fonts].some((f) => f.family.replace(/"/g, '') === 'Kicks Script')) return;
  const f = new FontFace('Kicks Script', `url(${base}/fonts/yellowtail.woff2)`);
  await f.load(); document.fonts.add(f);
}

/* ---------- tempo ---------- */
const cl = (v) => Math.max(0, Math.min(1, v));
const P = (t, a, b) => cl((t - a) / (b - a));
const lerp = (a, b, k) => a + (b - a) * k;
const eOut = (k) => 1 - Math.pow(1 - k, 3);
const eIn = (k) => k * k * k;
const eIO = (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
const eBack = (k) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(k - 1, 3) + c1 * Math.pow(k - 1, 2); };
const eOutQ = (k) => 1 - Math.pow(1 - k, 5);
function dist(t) { // px percorridos pela caixa (linhas e estrada)
  const v = 2900, a0 = 8.0, a1 = 8.6;
  if (t < a0) return 0;
  if (t < a1) { const d = t - a0; return 0.5 * (v / (a1 - a0)) * d * d; }
  return 0.5 * v * (a1 - a0) + v * (t - a1);
}

/* ---------- desenho ---------- */
function rr(ctx, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r);
}
function shadow(ctx, color, blur, oy = 0) { ctx.shadowColor = color; ctx.shadowBlur = blur; ctx.shadowOffsetY = oy; ctx.shadowOffsetX = 0; }
function noShadow(ctx) { ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0; ctx.shadowOffsetY = 0; }
function fitSize(ctx, text, font, size, maxW) {
  ctx.font = font(size);
  const w = ctx.measureText(text).width;
  return w > maxW ? Math.floor(size * maxW / w) : size;
}
function wrap(ctx, text, maxW, maxLines) {
  const words = String(text).split(/\s+/); const lines = []; let cur = '';
  for (const w of words) {
    const test = cur ? cur + ' ' + w : w;
    if (ctx.measureText(test).width > maxW && cur) { lines.push(cur); cur = w; } else cur = test;
  }
  if (cur) lines.push(cur);
  if (lines.length > maxLines) {
    const kept = lines.slice(0, maxLines);
    let last = kept[maxLines - 1];
    while (ctx.measureText(last + '…').width > maxW && last.includes(' ')) last = last.replace(/\s+\S+$/, '');
    kept[maxLines - 1] = last + '…';
    return kept;
  }
  return lines;
}
// foto do produto sobre cartão branco (cx, cy = centro; size = lado)
function prod(ctx, img, cx, cy, size, rot = 0, alpha = 1, blur = 0) {
  if (!img || alpha <= 0.001 || size <= 1) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(cx, cy); ctx.rotate(rot * Math.PI / 180);
  if (blur > 0.3) ctx.filter = `blur(${blur.toFixed(1)}px)`;
  const r = size * 44 / 560;
  shadow(ctx, 'rgba(38,27,21,.34)', size * 0.09, size * 0.05);
  rr(ctx, -size / 2, -size / 2, size, size, r); ctx.fillStyle = '#fff'; ctx.fill();
  noShadow(ctx);
  ctx.clip();
  const pad = size * 36 / 560, box = size - pad * 2;
  const iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height;
  const k = Math.min(box / iw, box / ih);
  ctx.drawImage(img, -iw * k / 2, -ih * k / 2, iw * k, ih * k);
  ctx.restore();
}
let GRAIN = null;
function grain() {
  if (GRAIN) return GRAIN;
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d'); const d = g.createImageData(256, 256);
  let s = 11;
  for (let i = 0; i < d.data.length; i += 4) {
    s = (s * 16807) % 2147483647; const v = (s / 2147483647) * 255;
    d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255;
  }
  g.putImageData(d, 0, 0); GRAIN = c; return c;
}
const LINES = (() => {
  let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647; const out = [];
  for (let i = 0; i < 22; i++) out.push({ w: 160 + rnd() * 520, h: 6 + rnd() * 12, y: 120 + rnd() * 1700, off: rnd() * 2400, k: 0.6 + rnd() * 0.9, o: 0.25 + rnd() * 0.5 });
  return out;
})();

// linha de texto com máscara (entra de baixo, sai pra cima)
function maskLine(ctx, top, size, k, out, draw) {
  if (k <= 0 || out >= 1) return;
  const h = size * 1.3 + 24;
  const off = (1 - eOut(k)) * size * 1.15 - eIn(out) * size * 1.25;
  ctx.save(); ctx.beginPath(); ctx.rect(0, top, W, h); ctx.clip();
  ctx.translate(0, off); draw(top + 10 + size * 0.98); ctx.restore();
}
function centerText(ctx, text, font, color, baseline, spacing = 0) {
  ctx.font = font; ctx.fillStyle = color; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
  ctx.letterSpacing = spacing + 'px';
  ctx.fillText(text, W / 2, baseline);
  ctx.letterSpacing = '0px';
}

function drawBox(ctx, st) {
  const { x, y, s, sk, sx, sy, flapL, flapR, label } = st;
  const setup = () => { ctx.translate(x, y); ctx.transform(1, 0, Math.tan(sk * Math.PI / 180), 1, 0, 0); ctx.scale(s * sx, s * sy); if (st.blur) ctx.filter = `blur(${st.blur}px)`; };
  return {
    back() { ctx.save(); setup(); rr(ctx, -300, -100, 600, 80, 10); ctx.fillStyle = '#6E4C27'; ctx.fill(); ctx.restore(); },
    front() {
      ctx.save(); setup();
      const flap = (ox, dir, k) => {
        ctx.save(); ctx.translate(ox, -96); ctx.rotate(lerp(20 * dir, 0, k) * Math.PI / 180); ctx.scale(1, lerp(1, 0.1, k));
        const gx = dir < 0 ? 0 : -310;
        const g = ctx.createLinearGradient(0, -180, 0, 0); g.addColorStop(0, '#D4A86F'); g.addColorStop(1, '#A97C46');
        rr(ctx, gx, -180, 310, 180, 10); ctx.fillStyle = g; ctx.fill(); ctx.restore();
      };
      flap(-310, -1, flapL); flap(310, 1, flapR);
      const g = ctx.createLinearGradient(0, -100, 0, 320); g.addColorStop(0, '#C79A62'); g.addColorStop(1, '#BE905A');
      rr(ctx, -310, -100, 620, 420, 14); ctx.fillStyle = g; ctx.fill();
      ctx.save(); ctx.clip(); ctx.fillStyle = 'rgba(0,0,0,.10)'; ctx.fillRect(-310, -100, 620, 22); ctx.fillStyle = 'rgba(0,0,0,.06)'; ctx.fillRect(-310, 306, 620, 14); ctx.restore();
      if (label > 0) {
        ctx.save(); ctx.translate(0, 125); ctx.rotate(-4 * Math.PI / 180);
        const ls = label < 1 ? lerp(1.5, 1, eOut(label)) : 1; ctx.scale(ls, ls);
        shadow(ctx, 'rgba(0,0,0,.18)', 14, 6); rr(ctx, -190, -75, 380, 150, 18); ctx.fillStyle = C.creme2; ctx.fill(); noShadow(ctx);
        ctx.textAlign = 'center'; ctx.fillStyle = C.marrom; ctx.font = F.title(42); ctx.fillText('Achadinhos', 0, -8);
        ctx.fillStyle = C.verde; ctx.font = F.script(54); ctx.fillText('do Wallie', 0, 48);
        ctx.restore();
      }
      ctx.restore();
    },
  };
}

export function renderStoryMotion(canvas, o, tRaw) {
  if (canvas.width !== W) canvas.width = W;
  if (canvas.height !== H) canvas.height = H;
  const ctx = canvas.getContext('2d');
  const t = Math.max(0, Math.min(STORY_MOTION_DURATION, tRaw));
  const ex = (o.extras || []).filter(Boolean);
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.filter = 'none'; ctx.globalAlpha = 1; noShadow(ctx);

  /* fundo */
  let bg = C.creme;
  if (t >= 0.8 && t < 1.5) bg = C.claro;
  if (t >= 5.95) bg = C.verde;
  ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);

  /* cena 3: faixas, linhas, estrada (tela) */
  const close = t >= 9.35;
  if (t >= 6.0 && t < 11.05) {
    ctx.fillStyle = C.verde2; ctx.globalAlpha = 0.9;
    ctx.fillRect(0, close ? 280 : 520, W, 220); ctx.fillRect(0, close ? 1700 : 1640, W, 120);
    ctx.globalAlpha = 1;
  }
  if (t >= 7.9 && t < 11.05) {
    const d = dist(t), lo = P(t, 7.9, 8.4) * (1 + P(t, 10.5, 11) * 0.6);
    ctx.fillStyle = C.creme2;
    for (const L of LINES) {
      const xx = ((L.off - d * L.k) % 2400 + 2400) % 2400 - 700;
      const yy = close ? (L.y - 960) * 1.3 + 960 : L.y;
      ctx.globalAlpha = Math.min(1, L.o * lo); rr(ctx, xx, yy, L.w, L.h, 6); ctx.fill();
    }
    ctx.globalAlpha = P(t, 7.9, 8.3) * 0.55;
    const ry = close ? 1648 : 1632, off = ((-d % 220) + 220) % 220 - 220;
    for (let xx = off; xx < W; xx += 220) ctx.fillRect(xx, ry, 120, 12);
    ctx.globalAlpha = 1;
  }

  /* cena 4: parede, porta, chão (painel que entra pela direita) */
  if (t >= 10.75) {
    const k = eIn(P(t, 10.75, 11.05));
    ctx.save(); ctx.translate((1 - k) * 1100, 0);
    ctx.fillStyle = C.creme; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = C.floor; ctx.fillRect(0, 1520, W, H - 1520);
    ctx.fillStyle = 'rgba(38,27,21,.08)'; ctx.fillRect(0, 1520, W, 10);
    ctx.fillStyle = '#3E2A1E'; rr(ctx, 720, 640, 400, 880, 8); ctx.fill();
    ctx.fillStyle = '#5A3E2B'; ctx.fillRect(740, 660, 360, 860);
    ctx.strokeStyle = 'rgba(0,0,0,.18)'; ctx.lineWidth = 6;
    ctx.strokeRect(787, 723, 266, 294); ctx.strokeRect(787, 1073, 266, 334);
    ctx.fillStyle = '#D8B46A'; ctx.beginPath(); ctx.arc(787, 1117, 17, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#8E6B4A'; rr(ctx, 700, 1536, 440, 74, 14); ctx.fill();
    ctx.fillStyle = C.creme2; ctx.font = F.script(44); ctx.textAlign = 'center'; ctx.fillText('bem-vindo', 920, 1588);
    ctx.restore();
  }

  /* ---------- mundo (câmera) ---------- */
  let c = 1, tx = 0, ty = 0;
  if (t >= 3.0 && t < 6.0) {
    const k = eIO(P(t, 4.55, 5.3)), cz = 1.4;
    c = lerp(1, cz, k); tx = lerp(0, 600 - cz * 820, k); ty = lerp(0, 760 - cz * 500, k);
  }
  ctx.save(); ctx.setTransform(c, 0, 0, c, tx, ty);

  // caixa: estado
  const box = { x: 540, y: 1300, s: 1, sk: 0, sx: 1, sy: 1, o: 0, flapL: 0, flapR: 0, label: 0, blur: 0 };
  if (t >= 6.2 && t < 11.05) {
    box.o = 1;
    box.y = lerp(2300, 1300, eOut(P(t, 6.2, 6.7)));
    box.flapL = eIO(P(t, 7.2, 7.48)); box.flapR = eIO(P(t, 7.38, 7.66));
    box.label = P(t, 7.78, 8.0);
    const acc = P(t, 8.0, 8.6);
    box.sk = -7 * eOut(acc); box.x = lerp(540, 500, eOut(acc)); box.y += Math.sin(t * 30) * 7 * acc;
    if (t >= 9.35) { const k = eOut(P(t, 9.35, 9.55)); box.s = lerp(1, 1.42, k); box.y = lerp(box.y, 1180 + Math.sin(t * 30) * 9, k); box.x = lerp(box.x, 520, k); }
    if (t >= 10.55) box.x = lerp(box.x, 1750, eIn(P(t, 10.55, 11.0)));
    const land = P(t, 6.62, 6.85);
    if (land > 0 && land < 1) { const q = Math.sin(land * Math.PI); box.sx = 1 + 0.06 * q; box.sy = 1 - 0.06 * q; }
  }
  if (t >= 11.0) {
    box.o = 1; box.flapL = 1; box.flapR = 1; box.label = 1;
    const k = P(t, 11.0, 11.9);
    box.x = lerp(-520, 540, eOutQ(k)); box.y = 1330; box.s = 0.88; box.sk = lerp(-7, 0, eOut(k));
    const sq = P(t, 11.75, 12.1); if (sq > 0 && sq < 1) { const q = Math.sin(sq * Math.PI); box.sx = 1 + 0.07 * q; box.sy = 1 - 0.07 * q; }
    const op = eOut(P(t, 12.1, 12.5)); box.flapL = 1 - op; box.flapR = 1 - op;
  }
  if (t > 10.6 && t < 11.6) box.blur = 6;

  // sombra da caixa
  if (box.o) {
    ctx.save(); ctx.filter = 'blur(18px)'; ctx.fillStyle = 'rgba(0,0,0,.32)';
    ctx.beginPath(); ctx.ellipse(box.x, box.y + 322 * box.s, 320 * box.s, 35, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  }

  // cena 2: o anúncio
  if (t >= 3.0 && t < 5.95) {
    const k = eOut(P(t, 3.0, 3.45));
    const cy = 1030 + (1 - k) * 60, s = lerp(0.94, 1, k);
    ctx.save(); ctx.globalAlpha = k; ctx.translate(540, cy); ctx.scale(s, s);
    shadow(ctx, 'rgba(38,27,21,.38)', 70, 36); rr(ctx, -440, -620, 880, 1240, 56); ctx.fillStyle = C.card; ctx.fill(); noShadow(ctx);
    const part = (a, draw) => { const q = P(t, a, a + 0.3); if (q <= 0) return; ctx.save(); ctx.globalAlpha = k * q; ctx.translate(0, (1 - eOut(P(t, a, a + 0.35))) * 30); draw(); ctx.restore(); };
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    part(3.3, () => {
      ctx.font = F.text(50, 700); ctx.fillStyle = C.marrom;
      wrap(ctx, o.title, 720, 2).forEach((ln, i) => ctx.fillText(ln, -360, 72 + i * 58));
    });
    part(3.45, () => { const sz = fitSize(ctx, o.price, F.title, 112, 720); ctx.font = F.title(sz); ctx.fillStyle = C.verde; ctx.fillText(o.price, -358, 290); });
    if (o.original) part(3.55, () => {
      ctx.font = F.text(42, 500); ctx.fillStyle = C.cinza; ctx.fillText('era ', -356, 370);
      const w0 = ctx.measureText('era ').width, w1 = ctx.measureText(o.original).width;
      ctx.fillText(o.original, -356 + w0, 370); ctx.fillRect(-356 + w0, 356, w1, 4);
    });
    part(3.65, () => {
      const pressed = t >= 4.3, sc = t > 4.22 && t < 4.42 ? 0.95 : 1;
      ctx.save(); ctx.translate(0, 465); ctx.scale(sc, sc);
      rr(ctx, -380, -75, 760, 150, 75); ctx.fillStyle = pressed ? C.claro : C.verde; ctx.fill();
      const rk = P(t, 4.25, 4.75);
      if (rk > 0 && rk < 1) { ctx.save(); ctx.clip(); ctx.globalAlpha *= (1 - rk) * 0.55; ctx.fillStyle = C.claro; ctx.beginPath(); ctx.arc(0, 0, 20 * rk * 24, 0, Math.PI * 2); ctx.fill(); ctx.restore(); }
      ctx.fillStyle = pressed ? C.verde : C.creme2; ctx.font = F.text(60, 800); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(pressed ? 'Bora ✓' : 'Quero', 0, 4); ctx.restore();
    });
    ctx.restore();
  }

  // cena 1: dois achados de apoio
  if (ex[0] && t >= 0.15 && t < 2.65) {
    const kin = eOut(P(t, 0.15, 0.6)), kout = eIn(P(t, 2.15, 2.6));
    prod(ctx, ex[0], lerp(-380, 250, kin) - kout * 700, 1210, 560 * 0.72, lerp(-24, -8, kin), 1, (1 - P(t, 0.15, 0.45)) * 6 + kout * 10);
  }
  if (ex[1] && t >= 1.5 && t < 2.65) {
    const kin = P(t, 1.5, 1.9), kout = eIn(P(t, 2.15, 2.6));
    prod(ctx, ex[1], 835 + kout * 720, 1235, 560 * 0.72 * eBack(kin), 9, 1, kout * 10);
  }

  // brilho atrás do produto (final)
  if (t >= 12.4) {
    const gs = eOut(P(t, 12.4, 13.1)) * 450;
    if (gs > 1) {
      const g = ctx.createRadialGradient(540, 800, 0, 540, 800, gs);
      g.addColorStop(0, 'rgba(221,230,166,.85)'); g.addColorStop(0.65, 'rgba(221,230,166,0)');
      ctx.fillStyle = g; ctx.fillRect(540 - gs, 800 - gs, gs * 2, gs * 2);
    }
  }

  const B = drawBox(ctx, box);
  if (box.o) B.back();

  // herói
  {
    let x = 540, y = 1000, s = 1, r = 0, a = 1, blur = 0;
    if (t < 0.8) a = 0;
    else if (t < 1.3) { const k = P(t, 0.8, 1.3); y = lerp(-420, 1000, eBack(k)); r = lerp(10, 0, eOut(k)); blur = (1 - P(t, 0.8, 1.05)) * 8; }
    else if (t < 3.0) { const k = eIO(P(t, 2.2, 2.9)); s = lerp(1, 1.06, k); y = lerp(1000, 985, k); }
    else if (t < 6.0) { const k = eIO(P(t, 3.0, 3.5)); s = lerp(1.06, 0.92, k); y = lerp(985, 762, k); }
    else if (t < 7.2) {
      if (t < 6.6) { const k = P(t, 6.0, 6.4); y = 640; s = lerp(0.55, 0.9, eBack(k)); }
      else { const k = P(t, 6.6, 7.12); y = lerp(640, 1260, eIn(k)); s = lerp(0.9, 0.62, k); blur = k * 4; }
    } else if (t < 12.35) a = 0;
    else {
      const k = P(t, 12.35, 13.0); y = lerp(1260, 800, eBack(k)); s = lerp(0.5, 1.0, eOut(k));
      s *= 1 + 0.012 * Math.sin((t - 13) * 2.2) * P(t, 13, 13.6);
    }
    prod(ctx, o.image, x, y, 560 * s, r, a, blur);
  }

  if (box.o) B.front();

  // selo
  if (o.seal && t >= 3.8 && t < 5.95) {
    const sIn = eBack(P(t, 3.8, 4.15));
    const pop = t < 4.35 ? 1 : lerp(1, 1.22, eBack(P(t, 4.35, 4.6)));
    const grow = 1 + eIn(P(t, 5.2, 5.6)) * 0.5;
    ctx.save(); ctx.translate(820, 500); ctx.rotate((-8 + eIn(P(t, 5.2, 5.6)) * 140) * Math.PI / 180);
    const sc = sIn * pop * grow; ctx.scale(sc, sc);
    shadow(ctx, 'rgba(11,73,48,.5)', 30, 14);
    ctx.beginPath(); ctx.arc(0, 0, 125, 0, Math.PI * 2); ctx.fillStyle = C.claro; ctx.fill(); noShadow(ctx);
    ctx.beginPath(); ctx.arc(0, 0, 117, 0, Math.PI * 2); ctx.fillStyle = C.verde; ctx.fill();
    ctx.textAlign = 'center'; ctx.fillStyle = C.creme2;
    const ns = fitSize(ctx, o.seal.num, F.title, 88, 190); ctx.font = F.title(ns); ctx.fillText(o.seal.num, 0, 12);
    ctx.font = F.text(27, 600);
    wrap(ctx, o.seal.txt || '', 180, 2).forEach((ln, i) => ctx.fillText(ln, 0, 50 + i * 30));
    ctx.restore();
  }

  // dedo
  if (t >= 3.85 && t < 4.7) {
    const fk = eIO(P(t, 3.85, 4.2)), press = t > 4.2 && t < 4.38 ? 0.82 : 1;
    ctx.save(); ctx.globalAlpha = 1 - P(t, 4.45, 4.7); ctx.translate(lerp(980, 560, fk), lerp(1840, 1450, fk)); ctx.scale(press, press);
    shadow(ctx, 'rgba(0,0,0,.25)', 24, 10); ctx.beginPath(); ctx.arc(0, 0, 46, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,255,255,.75)'; ctx.fill(); noShadow(ctx);
    ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(38,27,21,.55)'; ctx.stroke(); ctx.restore();
  }
  ctx.restore(); // fim da câmera

  // onda verde que sai do selo
  if (t >= 5.35 && t < 6.0) {
    const r = eIn(P(t, 5.35, 5.95)) * 2400;
    ctx.fillStyle = C.verde; ctx.beginPath(); ctx.arc(600, 760, r, 0, Math.PI * 2); ctx.fill();
  }

  /* ---------- textos ---------- */
  const [op1, op2] = o.opening || ['Mano,', 'olha isso.'];
  maskLine(ctx, 170, 150, P(t, 0.1, 0.45), P(t, 2.6, 2.9), (b) => centerText(ctx, op1, F.script(150), C.verde, b));
  maskLine(ctx, 330, 170, P(t, 0.25, 0.62), P(t, 2.62, 2.95), (b) => { const sz = fitSize(ctx, op2, F.title, 170, 1000); centerText(ctx, op2, F.title(sz), C.marrom, b, -4); });
  const head = o.headline || 'Tá no grupo hoje.';
  maskLine(ctx, 205, 118, P(t, 3.55, 3.95), P(t, 5.2, 5.45), (b) => { const sz = fitSize(ctx, head, F.title, 110, 1000); centerText(ctx, head, F.title(sz), C.marrom, b, -3); });
  // "Do grupo" / "pro seu carrinho" andam junto com a caixa
  const slide = (a0, a1, b0, b1, top, size, draw) => {
    if (t < a0 || t >= b1) return;
    const a = P(t, a0, a1), b = P(t, b0, b1);
    const xo = lerp(1100, 0, eOutQ(a)) - eIn(b) * 1300, bl = (a < 1 ? (1 - a) * 10 : 0) + b * 14;
    ctx.save(); ctx.translate(xo, 0); if (bl > 0.3) ctx.filter = `blur(${bl.toFixed(1)}px)`; draw(top + 10 + size * 0.98); ctx.restore();
  };
  slide(8.15, 8.5, 9.05, 9.3, 330, 190, (b) => centerText(ctx, 'Do grupo', F.title(170), C.creme2, b, -4));
  slide(9.4, 9.75, 10.55, 10.85, 300, 170, (b) => {
    ctx.font = F.script(150); const w1 = ctx.measureText('pro seu ').width;
    ctx.font = F.title(150); ctx.letterSpacing = '-3px'; const w2 = ctx.measureText('carrinho').width; ctx.letterSpacing = '0px';
    const x0 = (W - w1 - w2) / 2; ctx.textAlign = 'left'; ctx.fillStyle = C.claro;
    ctx.font = F.script(150); ctx.fillText('pro seu ', x0, b);
    ctx.font = F.title(150); ctx.letterSpacing = '-3px'; ctx.fillText('carrinho', x0 + w1, b); ctx.letterSpacing = '0px';
  });
  const [f1, f2] = o.final || ['Seu próximo achado', 'tá no grupo.'];
  maskLine(ctx, 150, 96, P(t, 12.6, 13.0), 0, (b) => { const sz = fitSize(ctx, f1, F.title, 92, 1000); centerText(ctx, f1, F.title(sz), C.marrom, b, -3); });
  maskLine(ctx, 250, 150, P(t, 12.75, 13.15), 0, (b) => centerText(ctx, f2, F.script(150), C.verde, b));
  // selo de preço
  if (t >= 13.0) {
    const k = eBack(P(t, 13.0, 13.35));
    ctx.save(); ctx.translate(815, 545); ctx.rotate(6 * Math.PI / 180); ctx.scale(k, k);
    ctx.font = F.title(68); const pw = ctx.measureText(o.price).width;
    ctx.font = F.text(30, 500); const sub = o.original ? 'era ' + o.original : ''; const sw = ctx.measureText(sub).width;
    const bw = Math.max(pw, sw) + 64, bh = o.original ? 138 : 104;
    shadow(ctx, 'rgba(11,73,48,.5)', 30, 16); rr(ctx, -bw / 2, -bh / 2, bw, bh, 28); ctx.fillStyle = C.verde; ctx.fill(); noShadow(ctx);
    ctx.textAlign = 'left'; ctx.fillStyle = C.creme2;
    ctx.font = F.title(68); ctx.fillText(o.price, -bw / 2 + 32, -bh / 2 + 76);
    if (sub) { ctx.globalAlpha = 0.85; ctx.font = F.text(30, 500); ctx.fillText(sub, -bw / 2 + 32, -bh / 2 + 118); const w0 = ctx.measureText('era ').width; ctx.fillRect(-bw / 2 + 32 + w0, -bh / 2 + 108, ctx.measureText(o.original).width, 3); }
    ctx.restore();
  }
  {
    const c1 = P(t, 13.15, 13.5);
    if (c1 > 0) {
      ctx.save(); ctx.globalAlpha = c1; ctx.translate(0, (1 - eOut(c1)) * 24);
      centerText(ctx, o.cta || 'O link do grupo tá na bio', F.text(50, 700), C.marrom, 1748);
      centerText(ctx, o.handle || '@achadinhosdowallie', F.text(38, 600), C.verde, 1806);
      ctx.restore();
    }
    const c2 = P(t, 13.3, 13.6);
    if (c2 > 0 && o.disclaimer) { ctx.save(); ctx.globalAlpha = c2; centerText(ctx, o.disclaimer, F.text(24, 500), C.cinza, 1890); ctx.restore(); }
  }

  /* vinheta e grão */
  const v = ctx.createRadialGradient(540, 864, 500, 540, 864, 1250);
  v.addColorStop(0, 'rgba(38,27,21,0)'); v.addColorStop(1, 'rgba(38,27,21,.18)');
  ctx.fillStyle = v; ctx.fillRect(0, 0, W, H);
  ctx.globalAlpha = 0.07; ctx.globalCompositeOperation = 'multiply';
  ctx.fillStyle = ctx.createPattern(grain(), 'repeat'); ctx.fillRect(0, 0, W, H);
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  ctx.restore();
}

// Monta as opções a partir de uma oferta do Kicks.
// fmt = money() do art-studio; extras = até 2 imagens de outras ofertas do dia.
export function storyMotionOpts(offer, image, extras, fmt, title) {
  const price = Number(offer.price), orig = Number(offer.originalPrice);
  const hasOrig = orig > price && price > 0;
  const pct = hasOrig ? Math.round((1 - price / orig) * 100) : 0;
  const src = String(offer.platform || '') + ' ' + String(offer.affiliateUrl || offer.url || '');
  const store = /shopee/i.test(src) ? 'Shopee' : /meli|mercado/i.test(src) ? 'Mercado Livre' : 'na loja';
  const d = new Date(); const date = String(d.getDate()).padStart(2, '0') + '/' + String(d.getMonth() + 1).padStart(2, '0');
  return {
    image, extras: (extras || []).slice(0, 2), title: title || offer.title,
    price: fmt(offer.price), original: hasOrig ? fmt(orig) : '',
    seal: pct >= 10 ? { num: `-${pct}%`, txt: 'de desconto' } : { num: 'top', txt: 'achado do dia' },
    disclaimer: `Preço visto ${store === 'na loja' ? 'na loja' : 'no ' + store} em ${date} · pode mudar`,
  };
}
