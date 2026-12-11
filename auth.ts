import NextAuth from 'next-auth';
import Credentials from 'next-auth/providers/credentials';
import {authorizeLogin} from '@/lib/users';
export const {handlers,auth,signIn,signOut}=NextAuth({
  trustHost:true,secret:process.env.AUTH_SECRET,pages:{signIn:'/login'},session:{strategy:'jwt',maxAge:7*86400},
  providers:[Credentials({credentials:{email:{label:'E-mail',type:'email'},password:{label:'Senha',type:'password'}},async authorize(credentials,request){
    if(typeof credentials.email!=='string'||typeof credentials.password!=='string')return null;
    const ip=request.headers.get('x-forwarded-for')?.split(',')[0]?.trim()??'unknown';
    return authorizeLogin(credentials.email,credentials.password,ip);
  }})],
  callbacks:{
    jwt({token,user}){if(user){token.userId=user.id;token.ownerId=user.ownerId;token.role=user.role;}return token;},
    session({session,token}){if(session.user){session.user.id=typeof token.userId==='string'?token.userId:'';session.user.ownerId=typeof token.ownerId==='string'?token.ownerId:'';session.user.role=token.role==='admin'||token.role==='member'?token.role:undefined;}return session;}
  }
});
