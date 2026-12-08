import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createTestDatabase } from './helpers/db';
import { database } from '../lib/db';

const tabelasDoKicks = ['offers', 'groups', 'publications', 'clicks', 'settings', 'owner_access', 'login_attempts', 'affiliate_connections', 'affiliate_sales', 'sales_imports', 'sales_api_keys', 'whatsapp_schedule', 'whatsapp_automation'];

test('baseline cria as tabelas usadas pelo Kicks', async () => {
  const t = await createTestDatabase();
  try {
    const rows = await database.prepare("SELECT table_name FROM information_schema.tables WHERE table_schema='public'").all<{ table_name: string }>();
    const names = rows.results.map(r => r.table_name);
    for (const n of tabelasDoKicks) assert.ok(names.includes(n), n);
  } finally {
    await t.close();
  }
});

test('batch roda em transação: um erro desfaz o lote inteiro', async () => {
  const t = await createTestDatabase();
  try {
    await assert.rejects(database.batch([
      database.prepare('INSERT INTO settings (owner_id, platforms) VALUES (?, ?)').bind('a', '[]'),
      database.prepare('INSERT INTO settings (owner_id, platforms) VALUES (?, ?)').bind('a', '[]'),
    ]));
    const r = await database.prepare('SELECT count(*)::int AS n FROM settings').first<{ n: number }>();
    assert.equal(r?.n, 0);
  } finally {
    await t.close();
  }
});
