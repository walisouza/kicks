'use server';
import {AuthError} from 'next-auth';
import {signIn,workspaceId} from '@/auth';
import {database} from '@/lib/db';
import {hashPassword,validSetupKey} from '@/lib/password';
import {redirect} from 'next/navigation';
export type AccessState={error:string};
export async function loginAction(_previous:AccessState,data:FormData):Promise<AccessState>{const password=data.get('password');if(typeof password!=='string')return {error:'Informe sua senha.'};try{await signIn('credentials',{password,redirectTo:'/'});}catch(e){if(e instanceof AuthError)return {error:'Senha inválida ou excesso de tentativas. Tente novamente em alguns minutos.'};throw e;}return {error:''};}
export async function setupAction(_previous:AccessState,data:FormData):Promise<AccessState>{const key=data.get('key'),password=data.get('password'),confirm=data.get('confirm');if(typeof key!=='string'||!validSetupKey(key))return {error:'Link de ativação inválido.'};if(typeof password!=='string'||password.length<12||password.length>128)return {error:'Use uma senha com pelo menos 12 caracteres.'};if(password!==confirm)return {error:'As senhas precisam ser iguais.'};const hash=await hashPassword(password);const row=await database.prepare('INSERT INTO owner_access (id,password_hash) VALUES (?,?) ON CONFLICT(id) DO NOTHING RETURNING id').bind(workspaceId(),hash).first<{id:string}>();if(!row)return {error:'Seu acesso já foi configurado. Entre com sua senha.'};redirect('/login?activated=1');}
