import {getCrmUser} from '@/lib/auth';
import {noStore} from '@/lib/crm-server';
import {handleLinksPost} from '@/lib/handlers/links';
export const dynamic='force-dynamic';
export async function POST(request:Request){const user=await getCrmUser();if(!user)return Response.json({error:'Entre na sua conta para continuar.'},{status:401,headers:noStore});return handleLinksPost(user.ownerId,request);}
