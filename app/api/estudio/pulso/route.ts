import {getCrmUser} from '@/lib/auth';
import {sameOrigin} from '@/lib/crm-server';

// Envia a arte do Estúdio para o Pulso como RASCUNHO no Instagram do Achadinhos do Wallie.
// Agendar e publicar continuam no Pulso. A chave da ponte só cria rascunhos neste projeto.
export const dynamic = 'force-dynamic';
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

export async function POST(request: Request) {
  if (!(await getCrmUser())) return json({error: 'Entre na sua conta para continuar.'}, 401);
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
