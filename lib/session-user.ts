export type CrmUser={userId:string;ownerId:string;role:'admin'|'member';displayName:string};
type SessionLike={user?:{id?:unknown;name?:unknown;ownerId?:unknown;role?:unknown}|null}|null|undefined;

/** Só aceita sessões do login por e-mail (com conta e papel). Sessões da senha única antiga voltam null. */
export function crmUserFromSession(session:SessionLike):CrmUser|null{
  const u=session?.user;
  if(!u||typeof u.id!=='string'||!u.id||typeof u.ownerId!=='string'||!u.ownerId)return null;
  if(u.role!=='admin'&&u.role!=='member')return null;
  return {userId:u.id,ownerId:u.ownerId,role:u.role,displayName:typeof u.name==='string'&&u.name?u.name:'Minha operação'};
}
