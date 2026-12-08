// Cria um usuário (cadastro fechado: só o admin cria contas).
// Uso: node scripts/create-user.mjs --email e@x.com --name "Nome" [--role member|admin] [--owner <id>]
//      node scripts/create-user.mjs --email e@x.com --name "Wallie" --from-owner-access
// A senha é pedida no terminal (nunca por argumento). --from-owner-access reaproveita a senha atual
// de owner_access e cria o admin da conta (padrão: CRM_WORKSPACE_ID ou "owner").
// A conexão vem de CRM_DATABASE_URL.
import { randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { hashPassword } from '../lib/password-hash.mjs';

/**
 * @param {{ query(sql: string, params?: unknown[]): Promise<{ rows: Record<string, unknown>[] }> }} client
 * @param {{ email: string; name: string; role?: 'admin' | 'member'; owner?: string; password?: string; fromOwnerAccess?: boolean }} opts
 */
export async function createAccountUser(client, opts) {
  const email = String(opts.email ?? '').trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error('E-mail inválido.');
  let role = opts.role ?? 'member';
  let owner = opts.owner;
  let passwordHash;
  if (opts.fromOwnerAccess) {
    role = 'admin';
    owner ??= process.env.CRM_WORKSPACE_ID ?? 'owner';
    const r = await client.query('SELECT password_hash FROM owner_access WHERE id = $1', [owner]);
    if (!r.rows[0]) throw new Error(`Não existe senha em owner_access para a conta "${owner}".`);
    passwordHash = String(r.rows[0].password_hash);
  } else {
    if (!opts.password || opts.password.length < 12 || opts.password.length > 128) throw new Error('Use uma senha com 12 a 128 caracteres.');
    passwordHash = await hashPassword(opts.password);
    owner ??= randomUUID();
  }
  if (role !== 'admin' && role !== 'member') throw new Error('Papel inválido.');
  const r = await client.query(
    'INSERT INTO users (email, name, password_hash, role, owner_id) VALUES ($1, $2, $3, $4, $5) RETURNING id, email, name, role, owner_id',
    [email, String(opts.name ?? '').trim(), passwordHash, role, owner],
  );
  return /** @type {{ id: string; email: string; name: string; role: string; owner_id: string }} */ (r.rows[0]);
}

function arg(name) { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : undefined; }

async function askHidden(question) {
  const { stdin, stdout } = process;
  if (!stdin.isTTY) throw new Error('Rode num terminal para digitar a senha.');
  stdout.write(question);
  stdin.setRawMode(true); stdin.resume(); stdin.setEncoding('utf8');
  return new Promise(resolve => {
    let value = '';
    const onData = ch => {
      if (ch === '\r' || ch === '\n' || ch === '\u0004') { stdin.setRawMode(false); stdin.pause(); stdin.off('data', onData); stdout.write('\n'); resolve(value); }
      else if (ch === '\u0003') process.exit(1);
      else if (ch === '\u007f') value = value.slice(0, -1);
      else value += ch;
    };
    stdin.on('data', onData);
  });
}

async function main() {
  const url = process.env.CRM_DATABASE_URL;
  if (!url) throw new Error('CRM_DATABASE_URL não configurada.');
  const fromOwnerAccess = process.argv.includes('--from-owner-access');
  let password;
  if (!fromOwnerAccess) {
    password = await askHidden('Senha (12+ caracteres): ');
    if (password !== await askHidden('Repita a senha: ')) throw new Error('As senhas não batem.');
  }
  const { Client } = await import('@neondatabase/serverless');
  const client = new Client(url);
  await client.connect();
  try {
    const u = await createAccountUser(client, { email: arg('--email'), name: arg('--name') ?? '', role: arg('--role'), owner: arg('--owner'), password, fromOwnerAccess });
    console.log(`Criado: ${u.email} (${u.role}) na conta ${u.owner_id}`);
  } finally { await client.end(); }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  main().catch(error => { console.error(error instanceof Error ? error.message : error); process.exit(1); });
}
