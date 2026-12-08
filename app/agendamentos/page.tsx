import { requireCrmUser } from '@/lib/auth';
import Schedule from './schedule';

export const dynamic = 'force-dynamic';

export default async function SchedulePage() {
  await requireCrmUser();
  return <Schedule />;
}
