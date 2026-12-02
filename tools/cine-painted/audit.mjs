// CINE-PAINTED: the audit of every film a player can meet (the hidden Calamity's and the Last Stand's left out): its beats, and which
// paintings each of its panels and speakers needs, painted or missing. Prints the tables of docs/notes/cine-painted.md:
//   node tools/cine-painted/audit.mjs [--json]
import * as esbuild from 'esbuild';
import { existsSync, readdirSync, rmSync } from 'node:fs';
const out = 'out/cine-audit.cjs';
await esbuild.build({ entryPoints: ['tools/cine-painted/audit-entry.ts'], outfile: out, bundle: true, platform: 'node', format: 'cjs', logLevel: 'warning', loader: { '.png': 'empty', '.webp': 'empty' } });
const { rows, names } = await import(`../../${out}`).then((m) => m.default ?? m);
rmSync(out);
const HIDDEN = new Set(['calOpen', 'calBoss', 'calVictory', 'calAct', 'spire']);
// (the highlands are the Battle Overlook's painting; every other land is painted once `src/art/cine/land-<area>.webp` is in)
const landPainted = (l) => l === 'highlands' || l.startsWith('place:') || existsSync(`src/art/cine/land-${l}.webp`);
const painted = (key) => {
  const [k, id] = key.split(':');
  if (k === 'hero') return existsSync(`src/art/heroes/${id}-portrait.webp`);
  if (k === 'awake') return existsSync(`src/art/heroes/awakened-${id}.webp`);
  if (k === 'herald') return existsSync(`src/art/heralds/${id}.webp`);
  if (k === 'giver') return existsSync(`src/art/quests/${id}-face.png`) || existsSync(`src/art/quests/${id}.png`);
  if (k === 'duchess') return true;
  if (k === 'eidolon') return true;
  if (k === 'foe') return existsSync(`src/art/cine/foe-${id}.webp`);
  // (the king: whichever ruler the player has, so all ten must be painted, `src/art/cine/ruler-<id>.webp`)
  return readdirSync('src/art/cine').filter((f) => f.startsWith('ruler-')).length >= 10;
};
const seen = rows.filter((r) => !r.calamity && !HIDDEN.has(r.moment));
if (process.argv.includes('--json')) {
  console.log(JSON.stringify(seen, null, 1));
  process.exit(0);
}
const nm = (key) => (key.startsWith('foe:') ? names[key.slice(4)] ?? key : key);
const missLands = new Map();
const missFoes = new Map();
let king = 0;
console.log('| Scene | Family | Shots | Lines | Lands (painted / stand-in) | Figures painted | Figures missing |');
console.log('|---|---|---|---|---|---|---|');
for (const r of seen) {
  const lands = r.lands.map((l) => (landPainted(l) ? `**${l}**` : l)).join(', ');
  const have = r.figs.filter(painted);
  const miss = r.figs.filter((f) => !painted(f));
  for (const l of r.lands) if (!landPainted(l)) missLands.set(l, (missLands.get(l) ?? 0) + 1);
  for (const f of miss) if (f === 'king') king++; else missFoes.set(f, (missFoes.get(f) ?? 0) + 1);
  console.log(`| \`${r.id.replace(/\|/g, "\\|")}\` ${r.title} | ${r.family || r.moment} | ${r.shots} | ${r.lines} | ${lands} | ${have.length} | ${miss.map(nm).join(', ') || '-'} |`);
}
console.log(`\n${seen.length} scenes (of ${rows.length}; ${rows.length - seen.length} hidden Calamity / Last Stand ones left out).`);
console.log(`Lands without a painting: ${missLands.size}: ${[...missLands].sort((a, b) => b[1] - a[1]).map(([l, n]) => `${l} (${n})`).join(', ')}`);
console.log(`Foes without a painting: ${missFoes.size}: ${[...missFoes].sort((a, b) => b[1] - a[1]).map(([f, n]) => `${nm(f)} (${n})`).join(', ')}`);
console.log(`The ruler without a painting: in ${king} scenes.`);
