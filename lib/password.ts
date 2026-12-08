import {timingSafeEqual,createHash} from 'node:crypto';
export {hashPassword,verifyPassword} from './password-hash.mjs';
export function validSetupKey(key:string){const expected=process.env.CRM_SETUP_TOKEN_HASH;if(!expected||!/^[a-f0-9]{64}$/.test(expected)||key.length>200)return false;const actual=createHash('sha256').update(key).digest();return timingSafeEqual(actual,Buffer.from(expected,'hex'));}
