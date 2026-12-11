import { test } from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { encryptSecret, decryptSecret, maskSecret } from '../lib/secrets.mjs';

const withKey = <T>(key: string | undefined, fn: () => T): T => {
  const previous = process.env.KICKS_SECRETS_KEY;
  if (key === undefined) delete process.env.KICKS_SECRETS_KEY; else process.env.KICKS_SECRETS_KEY = key;
  try { return fn(); } finally { if (previous === undefined) delete process.env.KICKS_SECRETS_KEY; else process.env.KICKS_SECRETS_KEY = previous; }
};
const key = randomBytes(32).toString('base64');

test('cifra e decifra', () => withKey(key, () => {
  const box = encryptSecret('segredo-da-shopee-123');
  assert.match(box, /^v1:/);
  assert.ok(!box.includes('segredo-da-shopee-123'));
  assert.equal(decryptSecret(box), 'segredo-da-shopee-123');
}));

test('texto adulterado não decifra', () => withKey(key, () => {
  const box = encryptSecret('segredo');
  const parts = box.split(':');
  parts[3] = parts[3].slice(0, -2) + (parts[3].endsWith('AA') ? 'AB' : 'AA');
  assert.throws(() => decryptSecret(parts.join(':')));
}));

test('sem chave configurada recusa', () => withKey(undefined, () => {
  assert.throws(() => encryptSecret('x'), /Cifra não configurada/);
}));

test('chave de tamanho errado recusa', () => withKey(Buffer.from('curta').toString('base64'), () => {
  assert.throws(() => encryptSecret('x'), /Cifra não configurada/);
}));

test('máscara mostra só os 4 últimos', () => {
  assert.equal(maskSecret('abcdef123456'), '••••3456');
  assert.equal(maskSecret('ab'), '••••');
});
