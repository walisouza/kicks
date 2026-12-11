import { requireCrmUser } from '@/lib/auth';
import Studio from './studio';

export const dynamic = 'force-dynamic';

export default async function StudioPage() {
  const user = await requireCrmUser();
  return <Studio pulsoBridge={user.flags.pulsoBridge} />;
}
