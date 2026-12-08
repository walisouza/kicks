import {NextResponse} from 'next/server';
import {database as db} from '@/lib/db';
import {workspaceId} from '@/auth';
import {noStore} from '@/lib/crm-server';
import {salesInput,importSales,keyHash,readJson,inputError} from '@/lib/finance-server';
export const runtime='nodejs';
const json=(data:unknown,status=200)=>NextResponse.json(data,{status,headers:noStore});
export async function POST(request:Request){const token=request.headers.get('authorization')?.match(/^Bearer (ofcrm_[A-Za-z0-9_-]{43})$/)?.[1];if(!token)return json({error:'Chave inválida.'},401);try{const hash=keyHash(token);const key=await db.prepare('SELECT owner_id FROM sales_api_keys WHERE key_hash=? AND owner_id=?').bind(hash,workspaceId()).first<{owner_id:string}>();if(!key)return json({error:'Chave inválida ou revogada.'},401);let sales;try{const body=await readJson(request);sales=salesInput.parse(body.sales);}catch(error){return json({error:inputError(error)},400);}return json(await importSales(key.owner_id,sales,'api',hash));}catch{return json({error:'Não foi possível registrar o envio. Tente novamente.'},500);}}
