import {sameOrigin} from "@/lib/crm-server";
import { db,publicOffer,noStore } from '@/lib/crm-server';
export const dynamic='force-dynamic';
export async function POST(request:Request,{params}:{params:Promise<{code:string}>}){if(!sameOrigin(request))return new Response('Solicitação inválida.',{status:403,headers:noStore});const {code}=await params;const record=await publicOffer(code);if(!record)return new Response('Oferta indisponível.',{status:404,headers:noStore});try{await db().prepare('INSERT INTO clicks (publication_id,occurred_at) VALUES (?,?)').bind(record.publicationId,new Date().toISOString()).run();}catch(e){console.error('Click record failed',e);}return new Response(null,{status:303,headers:{...noStore,Location:record.offer.affiliateUrl,'Referrer-Policy':'no-referrer'}});}
