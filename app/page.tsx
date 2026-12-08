import Crm from './crm';
import {requireCrmUser} from '@/lib/auth';
import {signOut} from '@/auth';
export const dynamic='force-dynamic';
export default async function Home(){const user=await requireCrmUser();return <><Crm displayName={user.displayName} pulsoBridge={user.flags.pulsoBridge}/><form className="owner-logout" action={async()=>{'use server';await signOut({redirectTo:'/login'});}}><button type="submit">Sair</button></form></>;}
