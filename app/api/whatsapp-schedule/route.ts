import { getCrmUser } from '@/lib/auth';
import { noStore } from '@/lib/crm-server';
import { handleScheduleGet, handleSchedulePost } from '@/lib/handlers/whatsapp-schedule';

const json = (body: unknown, status = 200) => Response.json(body, { status, headers: noStore });

export async function GET(request: Request) {
  const user = await getCrmUser();
  if (!user) return json({ error: 'Entre no Kicks para continuar.' }, 401);
  return handleScheduleGet(user.ownerId, request);
}

export async function POST(request: Request) {
  const user = await getCrmUser();
  if (!user) return json({ error: 'Entre no Kicks para continuar.' }, 401);
  return handleSchedulePost(user.ownerId, request);
}
