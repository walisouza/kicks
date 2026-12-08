import { PGlite } from '@electric-sql/pglite';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { setDatabaseClient, type DatabaseClient } from '../../lib/db';

export const migrationsDir = join(__dirname, '..', '..', 'migrations');

/** Consulta preguiçosa: só roda quando é aguardada, ou dentro de `transaction`, como na Neon. */
class LazyQuery implements PromiseLike<unknown[]> {
  constructor(private pg: { query: PGlite['query'] }, readonly sql: string, readonly params: unknown[]) {}
  run(target: { query: PGlite['query'] } = this.pg) {
    return target.query(this.sql, this.params as never[]).then(r => r.rows as unknown[]);
  }
  then<A = unknown[], B = never>(ok?: ((v: unknown[]) => A | PromiseLike<A>) | null, fail?: ((e: unknown) => B | PromiseLike<B>) | null) {
    return this.run().then(ok, fail);
  }
}

export function pgliteClient(pg: PGlite): DatabaseClient {
  return {
    query: (sql, params) => new LazyQuery(pg, sql, params),
    transaction: queries => pg.transaction(async tx => {
      const out: unknown[] = [];
      for (const q of queries) out.push(await (q as LazyQuery).run(tx));
      return out;
    }),
  };
}

export function migrationFiles(dir = migrationsDir) {
  return readdirSync(dir).filter(f => /^\d{4}_.+\.sql$/.test(f)).sort();
}

/** Postgres em memória com as migrações aplicadas, ligado a `database`. */
export async function createTestDatabase() {
  const pg = new PGlite();
  for (const f of migrationFiles()) await pg.exec(readFileSync(join(migrationsDir, f), 'utf8'));
  setDatabaseClient(pgliteClient(pg));
  return {
    pg,
    async close() { setDatabaseClient(null); await pg.close(); },
  };
}
