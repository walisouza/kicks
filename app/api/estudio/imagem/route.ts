import {getCrmUser} from '@/lib/auth';
import {handleEstudioImagem} from '@/lib/handlers/estudio';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const user = await getCrmUser();
  if (!user) return new Response('Entre na sua conta.', {status: 401});
  return handleEstudioImagem(user.ownerId, request);
}
