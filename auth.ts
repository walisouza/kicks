import NextAuth from 'next-auth';
import Credentials from 'next-auth/providers/credentials';
import {createHmac} from 'node:crypto';
import {database} from '@/lib/db';
import {verifyPassword} from '@/lib/password';
export const workspaceId=()=>process.env.CRM_WORKSPACE_ID??'owner';
export const {handlers,auth,signIn,signOut}=NextAuth({
  trustHost:true,secret:process.env.AUTH_SECRET,pages:{signIn:'/login'},session:{strategy:'jwt',maxAge:7*86400},
  providers:[Credentials({credentials:{password:{label:'Senha',type:'password'}},async authorize(credentials,request){
    if(typeof credentials.password!=='string'||credentials.password.length<12||credentials.password.length>128)return null;
    const id=workspaceId();const secret=process.env.AUTH_SECRET;if(!secret)throw new Error('Acesso não configurado.');
    const ip=request.headers.get('x-forwarded-for')?.split(',')[0]?.trim()??'unknown';const ipHash=createHmac('sha256',secret).update(ip).digest('hex');
    const attempts=await database.prepare("SELECT count(*)::int AS count FROM login_attempts WHERE workspace_id=? AND ip_hash=? AND occurred_at>now()-interval '10 minutes'").bind(id,ipHash).first<{count:number}>();if((attempts?.count??0)>=10)return null;
    const row=await database.prepare('SELECT password_hash FROM owner_access WHERE id=?').bind(id).first<{password_hash:string}>();
    if(!row||!await verifyPassword(credentials.password,row.password_hash)){await database.prepare('INSERT INTO login_attempts (workspace_id,ip_hash) VALUES (?,?)').bind(id,ipHash).run();return null;}
    await database.prepare('DELETE FROM login_attempts WHERE workspace_id=? AND (ip_hash=? OR occurred_at<now()-interval \'1 day\')').bind(id,ipHash).run();
    return {id,name:'Minha operação'};
  }})],
  callbacks:{jwt({token,user}){if(user)token.ownerId=user.id;return token;},session({session,token}){if(session.user)session.user.id=typeof token.ownerId==='string'?token.ownerId:'';return session;}}
});
