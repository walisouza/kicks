import {randomBytes} from 'node:crypto';
import {NextResponse} from 'next/server';
import {z} from 'zod';
import {database as db} from '@/lib/db';
import {sameOrigin,noStore} from '@/lib/crm-server';
import {salesInput,readFinance,importSales,keyHash,readJson,inputError} from '@/lib/finance-server';
import {saveConnection,testConnection,ConnectionError,type ConnectionDeps} from '@/lib/connections';
const json=(data:unknown,status=200)=>NextResponse.json(data,{status,headers:noStore});
export async function handleFinanceGet(owner:string):Promise<Response>{try{return json(await readFinance(owner));}catch{return json({error:'Não foi possível carregar as conexões e vendas.'},500);}}
export async function handleFinancePost(owner:string,request:Request,deps:ConnectionDeps={}):Promise<Response>{if(!sameOrigin(request))return json({error:'Origem inválida.'},403);let body:any;try{body=await readJson(request);if(body.action==='sales.import'){if(!['manual','csv'].includes(body.source))throw new Error('Origem inválida.');body.sales=salesInput.parse(body.sales);}else if(!['connection.save','connection.test','key.create','key.revoke','sale.delete'].includes(body.action))throw new Error('Ação desconhecida.');if(body.action==='sale.delete'&&(typeof body.id!=='string'||body.id.length>100))throw new Error('Venda inválida.');}catch(error){return json({error:inputError(error)},400);}try{
 if(body.action==='sales.import')return json(await importSales(owner,body.sales,body.source));
 if(body.action==='connection.save'||body.action==='connection.test'){try{if(body.action==='connection.save')return json({ok:true,connection:await saveConnection(owner,body.connection,deps)});const platform=z.enum(['mercadolivre','shopee','amazon']).parse(body.platform);return json({ok:true,...await testConnection(owner,platform,deps)});}catch(error){if(error instanceof ConnectionError)return json({error:error.message},error.status);if(error instanceof z.ZodError)return json({error:inputError(error)},400);throw error;}}
 if(body.action==='key.create'){const key='ofcrm_'+randomBytes(32).toString('base64url');await db.prepare('INSERT INTO sales_api_keys(owner_id,key_hash,created_at) VALUES(?,?,?) ON CONFLICT(owner_id) DO UPDATE SET key_hash=EXCLUDED.key_hash,created_at=EXCLUDED.created_at,last_used_at=NULL').bind(owner,keyHash(key),new Date().toISOString()).run();return json({ok:true,key});}
 if(body.action==='key.revoke')await db.prepare('DELETE FROM sales_api_keys WHERE owner_id=?').bind(owner).run();
 if(body.action==='sale.delete')await db.prepare('DELETE FROM affiliate_sales WHERE owner_id=? AND id=?').bind(owner,body.id).run();
 return json({ok:true});
 }catch{return json({error:'Não foi possível salvar. Tente novamente.'},500);}}
