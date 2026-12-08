import {getCrmUser} from '@/lib/auth';

// Busca a foto do anúncio pelo próprio Kicks, para o Canvas do Estúdio poder exportar a arte
// (foto de outro domínio "suja" o canvas e bloqueia o download).
export const dynamic = 'force-dynamic';
const allowed = /^(http2\.mlstatic\.com|down-[a-z0-9-]+\.img\.susercontent\.com|cf\.shopee\.com\.br)$/;
const MAX = 8 * 1024 * 1024;

export async function GET(request: Request) {
  if (!(await getCrmUser())) return new Response('Entre na sua conta.', {status: 401});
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
