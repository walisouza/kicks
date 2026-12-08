import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
const derive = (password, salt) => new Promise((resolve, reject) => scrypt(password, salt, 64, (error, key) => error ? reject(error) : resolve(key)));
/** @param {string} password */
export async function hashPassword(password) { const salt = randomBytes(24).toString('hex'); return `${salt}:${(await derive(password, salt)).toString('hex')}`; }
/** @param {string} password @param {string} stored */
export async function verifyPassword(password, stored) { const [salt, hash] = stored.split(':'); if (!salt || !hash || !/^[0-9a-f]{128}$/.test(hash)) return false; const actual = await derive(password, salt); return timingSafeEqual(actual, Buffer.from(hash, 'hex')); }
