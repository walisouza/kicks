import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { createTestDatabase } from './helpers/db';
import { createUser, authorizeLogin } from '../lib/users';
import { handleAccessGet, handleAccessPost } from '../lib/handlers/admin-users';
import { handleCrmGet } from '../lib/handlers/crm';
import { temporaryPassword } from '../lib/admin-users';
import type { CrmUser } from '../lib/session-user';

process.env.AUTH_SECRET ??= 'segredo-de-teste-com-tamanho-suficiente';
let t: Awaited<ReturnType<typeof createTestDatabase>>;
let admin: CrmUser;
let member: CrmUser;

const post = (body: unknown, origin = 'https://kicks.test') => new Request('https://kicks.test/api/acessos', {
  method: 'POST',
  headers: { 'content-type': 'application/json', origin, host: 'kicks.test', 'x-forwarded-proto': 'https' },
  body: JSON.stringify(body),
});

beforeEach(async () => {
  t = await createTestDatabase();
  const a = await createUser({ email: 'g2.walisson@gmail.com', name: 'Wallie', password: 'senha-do-wallie-123', role: 'admin', ownerId: 'owner' });
  const m = await createUser({ email: 'outra@pessoa.com', name: 'Outra', password: 'senha-da-outra-123', role: 'member', ownerId: 'conta-outra' });
  admin = { userId: a.id, ownerId: 'owner', role: 'admin', displayName: 'Wallie' };
  member = { userId: m.id, ownerId: 'conta-outra', role: 'member', displayName: 'Outra' };
});
afterEach(async () => { await t.close(); });

test('senha provisória tem 16 caracteres sem os que confundem', () => {
  const p = temporaryPassword();
  assert.equal(p.length, 16);
  assert.doesNotMatch(p, /[0O1lI]/);
});

test('sem login ou sem ser admin, nada passa', async () => {
  assert.equal((await handleAccessGet(null)).status, 401);
  assert.equal((await handleAccessGet(member)).status, 403);
  assert.equal((await handleAccessPost(member, post({ action: 'create', email: 'x@y.com' }))).status, 403);
});

test('pedido de outro site é recusado', async () => {
  const r = await handleAccessPost(admin, post({ action: 'create', email: 'x@y.com' }, 'https://malicioso.test'));
  assert.equal(r.status, 403);
});

test('admin cadastra e-mail, a pessoa entra com a senha provisória numa conta separada', async () => {
  const r = await handleAccessPost(admin, post({ action: 'create', email: ' Teste@Exemplo.com ', name: 'Teste' }));
  assert.equal(r.status, 201);
  const { user, password } = await r.json();
  assert.equal(user.email, 'teste@exemplo.com');
  const login = await authorizeLogin('teste@exemplo.com', password, '1.1.1.1');
  assert.ok(login);
  assert.equal(login!.role, 'member');
  assert.notEqual(login!.ownerId, 'owner');
  assert.notEqual(login!.ownerId, 'conta-outra');
  const crm = await (await handleCrmGet(login!.ownerId)).json();
  assert.equal(crm.offers.length, 0);
});

test('e-mail repetido não cria segundo acesso', async () => {
  const r = await handleAccessPost(admin, post({ action: 'create', email: 'outra@pessoa.com' }));
  assert.equal(r.status, 409);
});

test('lista mostra os acessos e marca o próprio admin', async () => {
  const { users } = await (await handleAccessGet(admin)).json();
  assert.equal(users.length, 2);
  assert.equal(users.find((u: { isSelf: boolean }) => u.isSelf).email, 'g2.walisson@gmail.com');
  assert.ok(!('passwordHash' in users[0]) && !('password_hash' in users[0]));
});

test('desativar bloqueia o login e reativar libera', async () => {
  assert.equal((await handleAccessPost(admin, post({ action: 'disable', id: member.userId }))).status, 200);
  assert.equal(await authorizeLogin('outra@pessoa.com', 'senha-da-outra-123', '1.1.1.2'), null);
  assert.equal((await handleAccessPost(admin, post({ action: 'enable', id: member.userId }))).status, 200);
  assert.ok(await authorizeLogin('outra@pessoa.com', 'senha-da-outra-123', '1.1.1.3'));
});

test('nova senha troca a senha e a antiga para de funcionar', async () => {
  const r = await handleAccessPost(admin, post({ action: 'reset', id: member.userId }));
  const { password } = await r.json();
  assert.equal(await authorizeLogin('outra@pessoa.com', 'senha-da-outra-123', '1.1.1.4'), null);
  assert.ok(await authorizeLogin('outra@pessoa.com', password, '1.1.1.5'));
});

test('o acesso principal não pode ser desativado nem ter a senha trocada por aqui', async () => {
  assert.equal((await handleAccessPost(admin, post({ action: 'disable', id: admin.userId }))).status, 403);
  assert.equal((await handleAccessPost(admin, post({ action: 'reset', id: admin.userId }))).status, 403);
  assert.ok(await authorizeLogin('g2.walisson@gmail.com', 'senha-do-wallie-123', '1.1.1.6'));
});
