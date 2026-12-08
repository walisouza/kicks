import {getCrmUser} from '@/lib/auth';
import {handleEstudioPulso} from '@/lib/handlers/estudio';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  const user = await getCrmUser();
  if (!user) return Response.json({error: 'Entre na sua conta para continuar.'}, {status: 401, headers: {'cache-control': 'no-store'}});
  return handleEstudioPulso(user.ownerId, request);
}
