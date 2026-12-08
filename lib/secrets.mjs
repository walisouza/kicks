// Segredos de afiliado cifrados com AES-256-GCM. Chave em KICKS_SECRETS_KEY (32 bytes em base64).
import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';

function key() {
  const raw = process.env.KICKS_SECRETS_KEY;
  const buf = raw ? Buffer.from(raw, 'base64') : null;
  if (!buf || buf.length !== 32) throw new Error('Cifra não configurada.');
  return buf;
}
const b64 = buf => Buffer.from(buf).toString('base64url');

/** @param {string} plain */
export function encryptSecret(plain) {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', key(), iv);
  const data = Buffer.concat([cipher.update(String(plain), 'utf8'), cipher.final()]);
  return ['v1', b64(iv), b64(cipher.getAuthTag()), b64(data)].join(':');
}

/** @param {string} box */
export function decryptSecret(box) {
  const [version, iv, tag, data] = String(box).split(':');
  if (version !== 'v1' || !iv || !tag || !data) throw new Error('Segredo inválido.');
  const decipher = createDecipheriv('aes-256-gcm', key(), Buffer.from(iv, 'base64url'));
  decipher.setAuthTag(Buffer.from(tag, 'base64url'));
  return Buffer.concat([decipher.update(Buffer.from(data, 'base64url')), decipher.final()]).toString('utf8');
}

/** @param {string} plain */
export function maskSecret(plain) {
  const s = String(plain);
  return '••••' + (s.length > 6 ? s.slice(-4) : '');
}
