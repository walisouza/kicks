import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createTestDatabase } from './helpers/db';
import { database } from '../lib/db';
import { hashPassword } from '../lib/password';
import { authorizeLogin } from '../lib/users';
import { createAccountUser } from '../scripts/create-user.mjs';

process.env.AUTH_SECRET ??= 'segredo-de-teste-com-tamanho-suficiente';

test('--from-owner-access cria o admin da conta owner com a senha de hoje', async () => {
  const t = await createTestDatabase();
  try {
    await database.prepare('INSERT INTO owner_access (id, password_hash) VALUES (?, ?)').bind('owner', await hashPassword('senha-atual-do-wallie')).run();
    const u = await createAccountUser(t.pg, { email: 'Admin@Exemplo.com', name: 'Wallie', fromOwnerAccess: true });
    assert.equal(u.owner_id, 'owner');
    assert.equal(u.role, 'admin');
    const r = await authorizeLogin('admin@exemplo.com', 'senha-atual-do-wallie', '9.9.9.9');
    assert.equal(r?.ownerId, 'owner');
  } finally { await t.close(); }
});

test('membro novo ganha conta própria e senha nova', async () => {
  const t = await createTestDatabase();
  try {
    const u = await createAccountUser(t.pg, { email: 'afiliado@exemplo.com', name: 'Afiliado', role: 'member', password: 'senha-do-afiliado-1' });
    assert.equal(u.role, 'member');
    assert.notEqual(u.owner_id, 'owner');
    assert.equal((await authorizeLogin('afiliado@exemplo.com', 'senha-do-afiliado-1', '9.9.9.9'))?.ownerId, u.owner_id);
  } finally { await t.close(); }
});

test('sem owner_access, --from-owner-access falha com mensagem clara', async () => {
  const t = await createTestDatabase();
  try {
    await assert.rejects(createAccountUser(t.pg, { email: 'a@b.co', name: 'A', fromOwnerAccess: true }), /owner_access/);
  } finally { await t.close(); }
});
