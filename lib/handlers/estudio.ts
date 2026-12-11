import {sameOrigin} from '@/lib/crm-server';
import {hasFlag} from '@/lib/flags';
// Busca a foto do anúncio pelo próprio Kicks, para o Canvas do Estúdio poder exportar a arte
// (foto de outro domínio "suja" o canvas e bloqueia o download).
const allowed = /^(http2\.mlstatic\.com|down-[a-z0-9-]+\.img\.susercontent\.com|cf\.shopee\.com\.br)$/;
const MAX = 8 * 1024 * 1024;

export async function handleEstudioImagem(_owner: string, request: Request): Promise<Response> {
  let url: URL;
  try { url = new URL(new URL(request.url).searchParams.get('url') || ''); } catch { return new Response('Foto inválida.', {status: 400}); }
  if (url.protocol !== 'https:' || url.username || url.password || url.port || !allowed.test(url.hostname)) return new Response('Foto inválida.', {status: 400});
  try {
    const response = await fetch(url, {redirect: 'error', signal: AbortSignal.timeout(8000)});
    const type = response.headers.get('content-type') || '';
    if (!response.ok || !/^image\/(jpeg|png|webp)$/.test(type.split(';')[0]) || !response.body) return new Response('Foto indisponível.', {status: 502});
    const length = Number(response.headers.get('content-length') || 0);
    if (length > MAX) return new Response('Foto grande demais.', {status: 413});
    const body = new Uint8Array(await response.arrayBuffer());
    if (body.byteLength > MAX) return new Response('Foto grande demais.', {status: 413});
    return new Response(body, {headers: {'content-type': type, 'cache-control': 'private, max-age=3600', 'x-content-type-options': 'nosniff'}});
  } catch {
    return new Response('Foto indisponível.', {status: 502});
  }
}

// Envia a arte do Estúdio para o Pulso como RASCUNHO no Instagram do Achadinhos do Wallie.
// Agendar e publicar continuam no Pulso. A chave da ponte só cria rascunhos neste projeto.
const json = (value: unknown, status = 200) => Response.json(value, {status, headers: {'cache-control': 'no-store'}});
const CHUNK = 2 * 1024 * 1024;
const kinds = {feed: ['image/jpeg'], story: ['image/jpeg', 'video/mp4'], reels: ['video/mp4']} as const;
type Kind = keyof typeof kinds;

function config() {
  const url = process.env.PULSO_URL, apikey = process.env.PULSO_APIKEY, token = process.env.PULSO_BRIDGE_TOKEN;
  return url && apikey && token ? {url: url.replace(/\/$/, ''), apikey, token} : null;
}

async function rpc(cfg: NonNullable<ReturnType<typeof config>>, name: string, args: Record<string, unknown>) {
  const response = await fetch(`${cfg.url}/rest/v1/rpc/${name}`, {
    method: 'POST',
    headers: {'content-type': 'application/json', apikey: cfg.apikey, authorization: `Bearer ${cfg.token}`},
    body: JSON.stringify(args),
    signal: AbortSignal.timeout(30000),
  });
  const text = await response.text();
  if (!response.ok) {
    const message = (() => { try { return String(JSON.parse(text).message || ''); } catch { return ''; } })();
    throw new Error(message || `Pulso respondeu ${response.status}`);
  }
  return text ? JSON.parse(text) : null;
}

function friendly(message: string) {
  if (/not connected/.test(message)) return 'O Instagram do Achadinhos não está conectado no Pulso.';
  if (/does not match/.test(message)) return 'A mídia não combina com o formato escolhido.';
  if (/too large/i.test(message)) return 'O arquivo é grande demais para o Instagram.';
  if (/Too many uploads/.test(message)) return 'Muitos envios na última hora. Espere um pouco e tente de novo.';
  if (/hashtags/.test(message)) return 'O Instagram aceita até 30 hashtags.';
  if (/Caption too long/.test(message)) return 'A legenda passou de 2.200 caracteres.';
  if (/Bridge not allowed|JWT|42501/.test(message)) return 'A ponte com o Pulso não está autorizada. Confira a configuração.';
  return 'Não foi possível enviar para o Pulso. Tente de novo.';
}

export async function handleEstudioPulso(owner: string, request: Request): Promise<Response> {
  if (!(await hasFlag(owner, 'pulso_bridge'))) return json({error: 'A ponte com o Pulso não está disponível na sua conta.'}, 403);
  if (!sameOrigin(request)) return json({error: 'Origem da solicitação inválida.'}, 403);
  const cfg = config();
  if (!cfg) return json({error: 'A ponte com o Pulso ainda não foi configurada.'}, 503);
  let form: FormData;
  try { form = await request.formData(); } catch { return json({error: 'Envio inválido.'}, 400); }
  const kind = String(form.get('kind') || '') as Kind;
  const file = form.get('file');
  const caption = String(form.get('caption') || '').slice(0, 2200);
  const direct = String(form.get('direct') || '').trim().slice(0, 1000);
  const atRaw = String(form.get('scheduledAt') || '');
  const atMs = atRaw ? Date.parse(atRaw) : NaN;
  const scheduledAt = Number.isFinite(atMs) && atMs > Date.now() + 60000 && atMs < Date.now() + 30 * 864e5 ? new Date(atMs).toISOString() : null;
  if (!(kind in kinds) || !(file instanceof Blob)) return json({error: 'Escolha o formato e gere a arte antes de enviar.'}, 400);
  const mime = file.type;
  if (!(kinds[kind] as readonly string[]).includes(mime)) return json({error: kind === 'reels' ? 'O Reels precisa ser MP4. Grave no Chrome.' : kind === 'feed' ? 'A arte precisa ser JPEG.' : 'O Stories precisa ser JPEG ou MP4.'}, 400);
  if (file.size < 1 || file.size > (mime === 'image/jpeg' ? 8 : 100) * 1024 * 1024) return json({error: 'O arquivo é grande demais para o Instagram.'}, 413);
  try {
    const bytes = new Uint8Array(await file.arrayBuffer());
    const mediaId = await rpc(cfg, 'kicks_media_begin', {mime, size: bytes.byteLength});
    for (let i = 0, idx = 0; i < bytes.byteLength; i += CHUNK, idx++) {
      const data = Buffer.from(bytes.subarray(i, i + CHUNK)).toString('base64');
      let tries = 0;
      for (;;) {
        try { await rpc(cfg, 'kicks_media_chunk', {media_id: mediaId, idx, data}); break; }
        catch (e) { if (++tries >= 3) throw e; await new Promise(r => setTimeout(r, 800 * tries)); }
      }
    }
    await rpc(cfg, 'kicks_media_finish', {media_id: mediaId});
    const draft = {kind, caption: kind === 'story' ? '' : caption, media: [mediaId], dm_text: direct || null};
    const post = scheduledAt ? await rpc(cfg, 'kicks_post_draft_at', {...draft, scheduled_at: scheduledAt}) : await rpc(cfg, 'kicks_post_draft', draft);
    return json({ok: true, post});
  } catch (e) {
    console.error('Pulso bridge failed', e);
    return json({error: friendly(e instanceof Error ? e.message : '')}, 502);
  }
}
