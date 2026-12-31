import { readdirSync, readFileSync, statSync, existsSync } from 'node:fs';
import { join, extname } from 'node:path';

export function walkFiles(dir) {
  if (!existsSync(dir)) return [];
  const out = [];
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) out.push(...walkFiles(p)); else out.push(p);
  }
  return out;
}
export const read = (p) => readFileSync(p, 'utf8');
export const byExt = (files, ...exts) => files.filter((f) => exts.includes(extname(f).toLowerCase()));
