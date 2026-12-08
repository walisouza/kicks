import {randomBytes} from 'node:crypto';
import {NextResponse} from 'next/server';
import {getCrmUser} from '@/lib/auth';
import {database as db} from '@/lib/db';
import {sameOrigin,noStore} from '@/lib/crm-server';
import {connectionInput,salesInput,readFinance,importSales,keyHash,readJson,inputError} from '@/lib/finance-server';
export const runtime='nodejs';
const json=(data:unknown,status=200)=>NextResponse.json(data,{status,headers:noStore});
export async function GET(){const user=await getCrmUser();if(!user)return json({error:'Faça login para continuar.'},401);try{return json(await readFinance(user.ownerId));}catch{return json({error:'Não foi possível carregar as conexões e vendas.'},500);}}
export async function POST(request:Request){const user=await getCrmUser();if(!user)return json({error:'Faça login para continuar.'},401);if(!sameOrigin(request))return json({error:'Origem inválida.'},403);let body;try{body=await readJson(request);if(body.action==='sales.import'){if(!['manual','csv'].includes(body.source))throw new Error('Origem inválida.');body.sales=salesInput.parse(body.sales);}else if(body.action==='connection.save')body.connection=connectionInput.parse(body.connection);else if(!['key.create','key.revoke','sale.delete'].includes(body.action))throw new Error('Ação desconhecida.');if(body.action==='sale.delete'&&(typeof body.id!=='string'||body.id.length>100))throw new Error('Venda inválida.');}catch(error){return json({error:inputError(error)},400);}try{
 if(body.action==='sales.import')return json(await importSales(user.ownerId,body.sales,body.source));
 if(body.action==='connection.save'){const c=body.connection;await db.prepare('INSERT INTO affiliate_connections(owner_id,platform,data) VALUES(?,?,?) ON CONFLICT(owner_id,platform) DO UPDATE SET data=EXCLUDED.data').bind(user.ownerId,c.platform,JSON.stringify(c)).run();}
 if(body.action==='key.create'){const key='ofcrm_'+randomBytes(32).toString('base64url');await db.prepare('INSERT INTO sales_api_keys(owner_id,key_hash,created_at) VALUES(?,?,?) ON CONFLICT(owner_id) DO UPDATE SET key_hash=EXCLUDED.key_hash,created_at=EXCLUDED.created_at,last_used_at=NULL').bind(user.ownerId,keyHash(key),new Date().toISOString()).run();return json({ok:true,key});}
 if(body.action==='key.revoke')await db.prepare('DELETE FROM sales_api_keys WHERE owner_id=?').bind(user.ownerId).run();
 if(body.action==='sale.delete')await db.prepare('DELETE FROM affiliate_sales WHERE owner_id=? AND id=?').bind(user.ownerId,body.id).run();
 return json({ok:true});
 }catch{return json({error:'Não foi possível salvar. Tente novamente.'},500);}}
