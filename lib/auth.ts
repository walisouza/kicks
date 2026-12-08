import {auth} from '@/auth';
import {redirect} from 'next/navigation';
import {crmUserFromSession} from './session-user';
export type {CrmUser} from './session-user';
export async function getCrmUser(){return crmUserFromSession(await auth());}
export async function requireCrmUser(){const user=await getCrmUser();if(!user)redirect('/login');return user;}
