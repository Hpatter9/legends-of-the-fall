// Lists string literals in src that look like prose: file:line<TAB>text  (a small hand tokenizer: skips comments)
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
const walk = (d) => readdirSync(d).flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? walk(p) : [p]; });
const files = walk('src').filter((f) => f.endsWith('.ts') && !/artData|Atlas\.ts$|ArtData|Data\.ts$/.test(f) || /questData|quipData|bookData|eidolonChainData|legacyData|BattleData/.test(f) && f.endsWith('.ts'));
for (const f of files) {
  const s = readFileSync(f, 'utf8');
  if (s.length > 2_000_000) continue;
  let i = 0, line = 1;
  const emit = (l, t) => { if (/[A-Za-z]{3,} [A-Za-z]{2,}/.test(t) || /^[A-Z][a-z]{2,}[.!?…]?$/.test(t)) console.log(`${f}:${l}\t${t.replace(/\n/g, '\\n')}`); };
  while (i < s.length) {
    const c = s[i], d = s[i + 1];
    if (c === '\n') { line++; i++; }
    else if (c === '/' && d === '/') { while (i < s.length && s[i] !== '\n') i++; }
    else if (c === '/' && d === '*') { const e = s.indexOf('*/', i + 2); const end = e < 0 ? s.length : e + 2; line += (s.slice(i, end).match(/\n/g) || []).length; i = end; }
    else if (c === "'" || c === '"' || c === '`') {
      const l0 = line; let j = i + 1, t = '';
      while (j < s.length && s[j] !== c) {
        if (s[j] === '\\') { const n = s[j + 1]; t += n === 'n' ? '\n' : n === 'u' ? String.fromCharCode(parseInt(s.slice(j + 2, j + 6), 16)) : n; j += n === 'u' ? 6 : 2; continue; }
        if (s[j] === '\n') { line++; if (c !== '`') break; }
        t += s[j]; j++;
      }
      emit(l0, t); i = j + 1;
    } else i++;
  }
}
