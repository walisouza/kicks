import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const read = (f: string) => JSON.parse(readFileSync(join(__dirname, '..', f), 'utf8'));

test('build do app não checa os testes (que usam devDependencies)', () => {
  const app = read('tsconfig.json');
  assert.ok((app.exclude ?? []).includes('tests'), 'tsconfig.json precisa excluir "tests"');
});

test('tsconfig.test.json checa os testes', () => {
  const t = read('tsconfig.test.json');
  assert.equal(t.extends, './tsconfig.json');
  assert.ok((t.include ?? []).some((p: string) => p.startsWith('tests')));
  assert.deepEqual(t.exclude, ['node_modules']);
});
