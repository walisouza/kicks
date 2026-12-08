// Aplica as migrações de migrations/ que ainda não rodaram.
// Uso: node scripts/migrate.mjs            (aplica as pendentes)
//      node scripts/migrate.mjs --baseline (marca 0000_baseline como aplicada, sem executar)
// A conexão vem de CRM_DATABASE_URL.
import { readdirSync, readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const BASELINE = '0000_baseline';
const ID = /^(\d{4}_[a-z0-9_]+)\.sql$/;

/**
 * @param {{ exec(sql: string): Promise<unknown>; query(sql: string, params?: unknown[]): Promise<{ rows: Record<string, unknown>[] }> }} client
 * @param {string} dir
 * @param {{ baseline?: boolean }} [opts]
 * @returns {Promise<string[]>} ids aplicados (ou marcados) nesta execução
 */
export async function runMigrations(client, dir, opts = {}) {
  await client.exec('CREATE TABLE IF NOT EXISTS schema_migrations (id text PRIMARY KEY, applied_at timestamptz NOT NULL DEFAULT now())');
  const done = new Set((await client.query('SELECT id FROM schema_migrations')).rows.map(r => String(r.id)));
  if (opts.baseline) {
    if (done.has(BASELINE)) return [];
    await client.query('INSERT INTO schema_migrations (id) VALUES ($1)', [BASELINE]);
    return [BASELINE];
  }
  const ids = readdirSync(dir).map(f => f.match(ID)?.[1]).filter(Boolean).sort();
  const appliedNow = [];
  for (const id of ids) {
    if (done.has(id)) continue;
    const sql = readFileSync(join(dir, `${id}.sql`), 'utf8');
    try {
      await client.exec(`BEGIN;\n${sql}\n;\nINSERT INTO schema_migrations (id) VALUES ('${id}');\nCOMMIT;`);
    } catch (error) {
      await client.exec('ROLLBACK').catch(() => {});
      throw new Error(`Migração ${id} falhou: ${error instanceof Error ? error.message : error}`);
    }
    appliedNow.push(id);
  }
  return appliedNow;
}

async function main() {
  const url = process.env.CRM_DATABASE_URL;
  if (!url) throw new Error('CRM_DATABASE_URL não configurada.');
  const { Client } = await import('@neondatabase/serverless');
  const client = new Client(url);
  await client.connect();
  try {
    const dir = join(dirname(fileURLToPath(import.meta.url)), '..', 'migrations');
    const ids = await runMigrations({ exec: sql => client.query(sql), query: (sql, params) => client.query(sql, params) }, dir, { baseline: process.argv.includes('--baseline') });
    console.log(ids.length ? `Aplicadas: ${ids.join(', ')}` : 'Nada pendente.');
  } finally {
    await client.end();
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  main().catch(error => { console.error(error instanceof Error ? error.message : error); process.exit(1); });
}
