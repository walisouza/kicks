import {getCrmUser} from '@/lib/auth';
import {noStore} from '@/lib/crm-server';
import {handleCrmGet,handleCrmPost} from '@/lib/handlers/crm';
export const dynamic='force-dynamic';
const json=(value:unknown,status=200)=>Response.json(value,{status,headers:noStore});
export async function GET(){const user=await getCrmUser();if(!user)return json({error:'Entre na sua conta para acessar o painel.'},401);return handleCrmGet(user.ownerId);}
export async function POST(request:Request){const user=await getCrmUser();if(!user)return json({error:'Entre na sua conta para continuar.'},401);return handleCrmPost(user.ownerId,request);}
