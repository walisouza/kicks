import {createHmac} from 'node:crypto';
import {database} from './db';
import {hashPassword,verifyPassword} from './password-hash.mjs';

export type Role='admin'|'member';
export type User={id:string;email:string;name:string;role:Role;ownerId:string;passwordHash:string;disabledAt:string|null};
export type LoginResult={id:string;name:string;ownerId:string;role:Role};

const MAX_ATTEMPTS=10;
const DUMMY_HASH='0'.repeat(48)+':'+'0'.repeat(128);
type Row={id:string;email:string;name:string;role:Role;owner_id:string;password_hash:string;disabled_at:string|null};
const mapUser=(r:Row):User=>({id:String(r.id),email:r.email,name:r.name,role:r.role,ownerId:r.owner_id,passwordHash:r.password_hash,disabledAt:r.disabled_at?String(r.disabled_at):null});

export function normalizeEmail(raw:string){return raw.trim().toLowerCase();}

export async function findUserByEmail(email:string):Promise<User|null>{
  const r=await database.prepare('SELECT id,email,name,role,owner_id,password_hash,disabled_at FROM users WHERE email=?').bind(normalizeEmail(email)).first<Row>();
  return r?mapUser(r):null;
}

export async function createUser(input:{email:string;name:string;password?:string;passwordHash?:string;role:Role;ownerId:string}):Promise<User>{
  const email=normalizeEmail(input.email);
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))throw new Error('E-mail inválido.');
  if(input.role!=='admin'&&input.role!=='member')throw new Error('Papel inválido.');
  if(!input.ownerId.trim())throw new Error('Conta inválida.');
  const passwordHash=input.passwordHash??(input.password&&input.password.length>=12&&input.password.length<=128?await hashPassword(input.password):null);
  if(!passwordHash)throw new Error('Use uma senha com 12 a 128 caracteres.');
  const r=await database.prepare('INSERT INTO users (email,name,password_hash,role,owner_id) VALUES (?,?,?,?,?) RETURNING id,email,name,role,owner_id,password_hash,disabled_at').bind(email,input.name.trim(),passwordHash,input.role,input.ownerId).first<Row>();
  return mapUser(r!);
}

function hmac(value:string){const secret=process.env.AUTH_SECRET;if(!secret)throw new Error('Acesso não configurado.');return createHmac('sha256',secret).update(value).digest('hex');}

/** Confere e-mail e senha, com limite de 10 tentativas por e-mail+IP em 10 minutos. */
export async function authorizeLogin(email:string,password:string,ip:string):Promise<LoginResult|null>{
  if(typeof password!=='string'||password.length<12||password.length>128)return null;
  const normalized=normalizeEmail(email);
  if(!normalized||normalized.length>254)return null;
  const subject=hmac('email:'+normalized),ipHash=hmac(ip||'unknown');
  const attempts=await database.prepare("SELECT count(*)::int AS count FROM login_attempts WHERE subject_hash=? AND ip_hash=? AND occurred_at>now()-interval '10 minutes'").bind(subject,ipHash).first<{count:number}>();
  if((attempts?.count??0)>=MAX_ATTEMPTS)return null;
  const user=await findUserByEmail(normalized);
  const ok=await verifyPassword(password,user?.passwordHash??DUMMY_HASH);
  if(!user||!ok||user.disabledAt){await database.prepare('INSERT INTO login_attempts (subject_hash,ip_hash) VALUES (?,?)').bind(subject,ipHash).run();return null;}
  await database.prepare("DELETE FROM login_attempts WHERE (subject_hash=? AND ip_hash=?) OR occurred_at<now()-interval '1 day'").bind(subject,ipHash).run();
  return {id:user.id,name:user.name,ownerId:user.ownerId,role:user.role};
}
