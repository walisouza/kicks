import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { createTestDatabase } from './helpers/db';
import { database } from '../lib/db';
import { hashPassword } from '../lib/password';
import { normalizeEmail, createUser, findUserByEmail, authorizeLogin } from '../lib/users';

process.env.AUTH_SECRET ??= 'segredo-de-teste-com-tamanho-suficiente';
const SENHA_DE_HOJE = 'senha-atual-do-wallie';
let t: Awaited<ReturnType<typeof createTestDatabase>>;

beforeEach(async () => {
  t = await createTestDatabase();
  await database.prepare('INSERT INTO owner_access (id, password_hash) VALUES (?, ?)').bind('owner', await hashPassword(SENHA_DE_HOJE)).run();
  const hash = await database.prepare('SELECT password_hash FROM owner_access WHERE id = ?').bind('owner').first<{ password_hash: string }>();
  await createUser({ email: 'G2.Walisson@Gmail.com', name: 'Wallie', passwordHash: hash!.password_hash, role: 'admin', ownerId: 'owner' });
});
afterEach(async () => { await t.close(); });

test('normaliza e-mail', async () => {
  assert.equal(normalizeEmail(' G2.Walisson@Gmail.com '), 'g2.walisson@gmail.com');
  const u = await findUserByEmail(' G2.WALISSON@gmail.com ');
  assert.equal(u?.ownerId, 'owner');
  assert.ok(await authorizeLogin(' G2.Walisson@GMAIL.com ', SENHA_DE_HOJE, '1.1.1.1'));
});

test('senha atual continua valendo', async () => {
  const r = await authorizeLogin('g2.walisson@gmail.com', SENHA_DE_HOJE, '1.1.1.1');
  assert.equal(r?.ownerId, 'owner');
  assert.equal(r?.role, 'admin');
  assert.equal(r?.name, 'Wallie');
});

test('senha errada e conta desativada recusam', async () => {
  assert.equal(await authorizeLogin('g2.walisson@gmail.com', 'senha-errada-qualquer', '1.1.1.1'), null);
  await database.prepare('UPDATE users SET disabled_at = now() WHERE email = ?').bind('g2.walisson@gmail.com').run();
  assert.equal(await authorizeLogin('g2.walisson@gmail.com', SENHA_DE_HOJE, '1.1.1.1'), null);
});

test('e-mail desconhecido recusa', async () => {
  assert.equal(await authorizeLogin('ninguem@exemplo.com', SENHA_DE_HOJE, '1.1.1.1'), null);
});

test('bloqueio após 10 tentativas no mesmo e-mail e IP', async () => {
  for (let i = 0; i < 10; i++) assert.equal(await authorizeLogin('g2.walisson@gmail.com', 'senha-errada-qualquer', '2.2.2.2'), null);
  assert.equal(await authorizeLogin('g2.walisson@gmail.com', SENHA_DE_HOJE, '2.2.2.2'), null);
  assert.ok(await authorizeLogin('g2.walisson@gmail.com', SENHA_DE_HOJE, '3.3.3.3'), 'outro IP não fica bloqueado');
});

test('e-mail repetido não cria segunda conta', async () => {
  await assert.rejects(createUser({ email: 'g2.walisson@gmail.com ', name: 'X', password: 'outra-senha-longa', role: 'member', ownerId: 'outra' }));
});
