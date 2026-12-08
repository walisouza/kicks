import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const root = join(__dirname, '..');
const run = (script: string) => spawnSync(process.execPath, [script], { env: { PATH: process.env.PATH ?? '' } as unknown as NodeJS.ProcessEnv, encoding: 'utf8' });

for (const name of ['send-whatsapp-schedule.mjs', 'migrate.mjs']) {
  test(`${name} roda quando chamado direto (sem configuração → sai com erro)`, () => {
    assert.equal(run(join(root, 'scripts', name)).status, 1);
  });

  test(`${name} roda também por um caminho com atalho (symlink)`, () => {
    const dir = mkdtempSync(join(tmpdir(), 'kicks-link-'));
    symlinkSync(root, join(dir, 'app'));
    assert.equal(run(join(dir, 'app', 'scripts', name)).status, 1);
  });
}
