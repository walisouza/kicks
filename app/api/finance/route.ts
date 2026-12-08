import {NextResponse} from 'next/server';
import {getCrmUser} from '@/lib/auth';
import {noStore} from '@/lib/crm-server';
import {handleFinanceGet,handleFinancePost} from '@/lib/handlers/finance';
export const runtime='nodejs';
const json=(data:unknown,status=200)=>NextResponse.json(data,{status,headers:noStore});
export async function GET(){const user=await getCrmUser();if(!user)return json({error:'Faça login para continuar.'},401);return handleFinanceGet(user.ownerId);}
export async function POST(request:Request){const user=await getCrmUser();if(!user)return json({error:'Faça login para continuar.'},401);return handleFinancePost(user.ownerId,request);}
