// Recursos ligados por conta. Usado pelos robôs (sql em template, da Neon) e por lib/flags.ts no app.
export const FLAGS = /** @type {const} */ (['auto_whatsapp', 'pulso_bridge']);

/** @param {(s: TemplateStringsArray, ...v: unknown[]) => Promise<Record<string, unknown>[]>} sql @param {string} flag */
export async function ownersWithFlagSql(sql, flag) {
  const rows = await sql`SELECT owner_id FROM account_flags WHERE flag=${flag} AND enabled ORDER BY owner_id`;
  return rows.map(r => String(r.owner_id));
}
