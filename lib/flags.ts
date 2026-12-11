import {database} from './db';
export type Flag='auto_whatsapp'|'pulso_bridge';
export type AccountFlags={autoWhatsapp:boolean;pulsoBridge:boolean};
export async function hasFlag(ownerId:string,flag:Flag):Promise<boolean>{
  const r=await database.prepare('SELECT 1 FROM account_flags WHERE owner_id=? AND flag=? AND enabled').bind(ownerId,flag).first();
  return Boolean(r);
}
export async function ownersWithFlag(flag:Flag):Promise<string[]>{
  const r=await database.prepare('SELECT owner_id FROM account_flags WHERE flag=? AND enabled ORDER BY owner_id').bind(flag).all<{owner_id:string}>();
  return r.results.map(x=>x.owner_id);
}
export async function accountFlags(ownerId:string):Promise<AccountFlags>{
  const r=await database.prepare('SELECT flag FROM account_flags WHERE owner_id=? AND enabled').bind(ownerId).all<{flag:Flag}>();
  const on=new Set(r.results.map(x=>x.flag));
  return {autoWhatsapp:on.has('auto_whatsapp'),pulsoBridge:on.has('pulso_bridge')};
}
