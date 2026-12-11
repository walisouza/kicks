import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PGlite } from '@electric-sql/pglite';
import { cpSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { runMigrations } from '../scripts/migrate.mjs';
import { migrationFiles, migrationsDir } from './helpers/db';

const applied = async (pg: PGlite) =>
  (await pg.query<{ id: string }>('SELECT id FROM schema_migrations ORDER BY id')).rows.map(r => r.id);

test('aplica só o que falta', async () => {
  const pg = new PGlite();
  const first = await runMigrations(pg, migrationsDir);
  assert.deepEqual(first, migrationFiles().map(f => f.replace(/\.sql$/, '')));
  assert.deepEqual(await runMigrations(pg, migrationsDir), []);
  await pg.close();
});

test('baseline não executa a 0000', async () => {
  const pg = new PGlite();
  await pg.exec(readFileSync(join(migrationsDir, '0000_baseline.sql'), 'utf8'));
  assert.deepEqual(await runMigrations(pg, migrationsDir, { baseline: true }), ['0000_baseline']);
  assert.deepEqual(await applied(pg), ['0000_baseline']);
  assert.deepEqual(await runMigrations(pg, migrationsDir, { baseline: true }), []);
  await pg.close();
});

test('falha numa migração desfaz só ela', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'kicks-mig-'));
  cpSync(join(migrationsDir, '0000_baseline.sql'), join(dir, '0000_baseline.sql'));
  writeFileSync(join(dir, '0001_quebrada.sql'), 'CREATE TABLE ok_parcial (id int);\nSELEC isto nao e sql;');
  const pg = new PGlite();
  await assert.rejects(runMigrations(pg, dir), /0001_quebrada/);
  assert.deepEqual(await applied(pg), ['0000_baseline']);
  const parcial = await pg.query("SELECT 1 FROM information_schema.tables WHERE table_name='ok_parcial'");
  assert.equal(parcial.rows.length, 0);
  await pg.close();
});

test('Pulso continua gravando em offers depois das migrações', async () => {
  const pg = new PGlite();
  await runMigrations(pg, migrationsDir);
  await pg.query('INSERT INTO offers (id, owner_id, data) VALUES ($1, $2, $3)', ['o1', 'owner', JSON.stringify({ title: 'Teste', persona: { nota: 8 } })]);
  const r = await pg.query<{ data: string }>('SELECT data FROM offers WHERE id = $1', ['o1']);
  assert.equal(JSON.parse(r.rows[0].data).persona.nota, 8);
  await pg.close();
});
