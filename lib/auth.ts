import {auth} from '@/auth';
import {redirect} from 'next/navigation';
import {crmUserFromSession} from './session-user';
import {accountFlags,type AccountFlags} from './flags';
export type {CrmUser} from './session-user';
export async function getCrmUser(){const user=crmUserFromSession(await auth());if(!user)return null;const flags:AccountFlags=await accountFlags(user.ownerId);return {...user,flags};}
export async function requireCrmUser(){const user=await getCrmUser();if(!user)redirect('/login');return user;}
