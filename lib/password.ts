import {randomBytes,scrypt,timingSafeEqual,createHash} from 'node:crypto';
const derive=(password:string,salt:string)=>new Promise<Buffer>((resolve,reject)=>scrypt(password,salt,64,(error,key)=>error?reject(error):resolve(key)));
export async function hashPassword(password:string){const salt=randomBytes(24).toString('hex');return `${salt}:${(await derive(password,salt)).toString('hex')}`;}
export async function verifyPassword(password:string,stored:string){const [salt,hash]=stored.split(':');if(!salt||!hash||!/^[0-9a-f]{128}$/.test(hash))return false;const actual=await derive(password,salt);return timingSafeEqual(actual,Buffer.from(hash,'hex'));}
export function validSetupKey(key:string){const expected=process.env.CRM_SETUP_TOKEN_HASH;if(!expected||!/^[a-f0-9]{64}$/.test(expected)||key.length>200)return false;const actual=createHash('sha256').update(key).digest();return timingSafeEqual(actual,Buffer.from(expected,'hex'));}
