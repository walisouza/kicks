import { realpathSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

/** true quando o arquivo foi chamado direto pelo node (e não importado), mesmo por um caminho com symlink. */
export function isMain(meta) {
  if (typeof meta.main === 'boolean') return meta.main;
  const entry = process.argv[1];
  if (!entry) return false;
  try { return realpathSync(entry) === realpathSync(fileURLToPath(meta.url)); } catch { return false; }
}
