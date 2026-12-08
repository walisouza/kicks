import {auth,workspaceId} from '@/auth';
import {redirect} from 'next/navigation';
export async function getCrmUser(){const session=await auth();return session?.user?.id===workspaceId()?{userId:session.user.id,displayName:session.user.name??'Minha operação'}:null;}
export async function requireCrmUser(){const user=await getCrmUser();if(!user)redirect('/login');return user;}
