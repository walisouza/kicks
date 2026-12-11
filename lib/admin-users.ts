// Acessos de teste: o admin (Wallie) cadastra e-mails para outras pessoas testarem o Kicks.
// Cada pessoa ganha uma conta própria (owner_id novo), separada da conta do admin.
// A senha provisória é gerada aqui e mostrada uma única vez para o admin repassar.
import {randomBytes, randomUUID} from 'node:crypto';
import {database} from './db';
import {hashPassword} from './password-hash.mjs';
import {createUser, normalizeEmail, type Role} from './users';

export type AccessUser = {id: string; email: string; name: string; role: Role; createdAt: string; disabledAt: string | null; isSelf: boolean};
type Row = {id: string; email: string; name: string; role: Role; created_at: string; disabled_at: string | null};

export class AccessError extends Error {readonly status: number; constructor(message: string, status = 400) {super(message); this.status = status;}}

// Sem caracteres que confundem na hora de ditar ou copiar (0/O, 1/l/I).
const ALPHABET = 'abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export function temporaryPassword(length = 16) {
  const bytes = randomBytes(length);
  let out = '';
  for (const b of bytes) out += ALPHABET[b % ALPHABET.length];
  return out;
}

export async function listAccessUsers(selfId: string): Promise<AccessUser[]> {
  const {results} = await database.prepare('SELECT id,email,name,role,created_at,disabled_at FROM users ORDER BY created_at').all<Row>();
  return results.map(r => ({id: String(r.id), email: r.email, name: r.name, role: r.role, createdAt: String(r.created_at), disabledAt: r.disabled_at ? String(r.disabled_at) : null, isSelf: String(r.id) === selfId}));
}

/** Cria a conta de teste (papel member, conta própria) e devolve a senha provisória. */
export async function createTesterAccess(input: {email: string; name: string}) {
  const email = normalizeEmail(input.email);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) throw new AccessError('Digite um e-mail válido.');
  const exists = await database.prepare('SELECT 1 AS ok FROM users WHERE email=?').bind(email).first();
  if (exists) throw new AccessError('Esse e-mail já tem acesso.', 409);
  const password = temporaryPassword();
  const user = await createUser({email, name: input.name.trim().slice(0, 80), password, role: 'member', ownerId: randomUUID()});
  return {user: {id: user.id, email: user.email, name: user.name}, password};
}

async function targetUser(id: string, selfId: string) {
  const row = await database.prepare('SELECT id,role FROM users WHERE id=?').bind(id).first<{id: string; role: Role}>();
  if (!row) throw new AccessError('Acesso não encontrado.', 404);
  if (String(row.id) === selfId || row.role === 'admin') throw new AccessError('O acesso principal não pode ser alterado por aqui.', 403);
  return row;
}

export async function setAccessDisabled(id: string, disabled: boolean, selfId: string) {
  await targetUser(id, selfId);
  await database.prepare(disabled ? 'UPDATE users SET disabled_at=now() WHERE id=?' : 'UPDATE users SET disabled_at=NULL WHERE id=?').bind(id).run();
}

export async function resetAccessPassword(id: string, selfId: string) {
  await targetUser(id, selfId);
  const password = temporaryPassword();
  await database.prepare('UPDATE users SET password_hash=? WHERE id=?').bind(await hashPassword(password), id).run();
  return {password};
}
