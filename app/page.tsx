import Crm from './crm';
import {requireCrmUser} from '@/lib/auth';
import {signOut} from '@/auth';
export const dynamic='force-dynamic';
export default async function Home(){const user=await requireCrmUser();return <><Crm displayName={user.displayName} pulsoBridge={user.flags.pulsoBridge} tutorialKey={user.userId}/><form className="owner-logout" action={async()=>{'use server';await signOut({redirectTo:'/login'});}}>{user.role==='admin'&&<a href="/acessos" style={{fontSize:9,color:'#697a87',marginRight:14}}>Acessos de teste</a>}<button type="submit">Sair</button></form></>;}
