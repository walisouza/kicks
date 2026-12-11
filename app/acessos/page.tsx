import {notFound} from 'next/navigation';
import {requireCrmUser} from '@/lib/auth';
import AccessManager from './access-manager';

export const dynamic = 'force-dynamic';

// Só o acesso principal (papel admin) enxerga esta tela.
export default async function AccessPage() {
  const user = await requireCrmUser();
  if (user.role !== 'admin') notFound();
  return <AccessManager />;
}
