import { test } from 'node:test';
import assert from 'node:assert/strict';
import { crmUserFromSession } from '../lib/session-user';

test('sessão antiga (senha única) não entra', () => {
  assert.equal(crmUserFromSession({ user: { id: 'owner', name: 'Minha operação' } }), null);
  assert.equal(crmUserFromSession(null), null);
});

test('sessão nova devolve conta e papel', () => {
  const u = crmUserFromSession({ user: { id: '7d6c0b9e-1111-4222-8333-944455556666', name: 'Wallie', ownerId: 'owner', role: 'admin' } });
  assert.deepEqual(u, { userId: '7d6c0b9e-1111-4222-8333-944455556666', ownerId: 'owner', role: 'admin', displayName: 'Wallie' });
});

test('papel desconhecido não entra', () => {
  assert.equal(crmUserFromSession({ user: { id: '7d6c0b9e-1111-4222-8333-944455556666', ownerId: 'owner', role: 'root' } }), null);
});
