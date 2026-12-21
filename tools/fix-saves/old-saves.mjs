// FIX-SAVES (docs/notes/fix-saves.md): saves as older versions of the game wrote them, made by those versions' own code. For each
// version taken the sim of that commit is taken out of git (`git archive`, into a scratch folder), bundled, and asked for a new
// keep, a keep past the starter pick and a run at wave 1 by its own `newMeta`, `startedMeta`, `pickStarter` and `armyRun` (whichever it
// had), with some progress written into the fields it had then. Each is written to test/fixtures/fix-saves/<version>.json, which
// `test/fix-saves-old.test.ts` loads with today's code. Needs the repo's whole history (`git fetch --filter=blob:none --unshallow`).
//
//   node tools/fix-saves/old-saves.mjs [commit ...]     (none: twenty-four versions spread evenly over the history)
import { execFileSync } from 'node:child_process';
import { mkdirSync, rmSync, writeFileSync, existsSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import * as esbuild from 'esbuild';

/** How many versions to take, spread evenly over the history (or the commits named on the command line). */
const COUNT = 24;
const OUT = 'test/fixtures/fix-saves';
mkdirSync(OUT, { recursive: true });
const all = execFileSync('git', ['log', '--first-parent', '--format=%H', 'origin/main'], { encoding: 'utf8', maxBuffer: 1 << 26 }).trim().split('\n').reverse();
const WANT = process.argv.slice(2).length ? process.argv.slice(2) : Array.from({ length: COUNT }, (_, i) => all[Math.round(((i + 1) * (all.length - 1)) / COUNT)]);
const scratch = join(tmpdir(), `fix-saves-old-${process.pid}`);

const ENTRY = `
import * as meta from './src/sim/meta';
let run = {};
try { run = require('./src/sim/run'); } catch {}
const out = {};
const grow = (m) => {
  // (some progress, in the fields this version had)
  if (typeof m.crowns === 'number') m.crowns = 5000;
  if (typeof m.stones === 'number') m.stones = 12;
  if (typeof m.pulls === 'number') m.pulls = 20;
  if (typeof m.bestStage === 'number') m.bestStage = 18;
  if (typeof m.tower === 'number') m.tower = 9;
  const heroes = Array.isArray(m.unlocked) && m.unlocked.length ? m.unlocked : ['knight', 'archer', 'wizard', 'cleric', 'rogue'];
  if (m.xp && typeof m.xp === 'object') heroes.forEach((k, i) => (m.xp[k] = 2500 * (i + 1)));
  if (m.shards && typeof m.shards === 'object') heroes.forEach((k, i) => (m.shards[k] = 3 * i));
  if (m.castle && typeof m.castle === 'object') for (const k of Object.keys(m.castle)) if (typeof m.castle[k] === 'number') m.castle[k] = Math.max(m.castle[k], 2);
  if (Array.isArray(m.achievements)) m.achievements.push('first', 'tower1', 'stage20');
  if (m.armies && typeof m.armies === 'object' && !Array.isArray(m.armies)) m.armies.orcs = { waves: 15, best: 15, won: 15, clears: 2, stars: { 0: 3 } };
  return m;
};
try { out.fresh = meta.newMeta(7); } catch (e) { out.freshError = String(e); }
try {
  const m = meta.newMeta(8);
  if (meta.pickStarter) meta.pickStarter(m, 0);
  out.picked = grow(m);
} catch (e) { out.pickedError = String(e); }
try { if (meta.startedMeta) out.started = grow(meta.startedMeta(9)); } catch (e) { out.startedError = String(e); }
const party = (out.started ?? out.picked ?? {}).party ?? ['knight', 'archer', 'wizard', 'cleric', 'rogue'];
try { if (run.armyRun) out.run = run.armyRun(11, 'orcs', party, (out.started ?? out.picked).castle); else if (run.newRun) out.run = run.newRun(11, party); } catch (e) { out.runError = String(e); }
try { if (out.run && run.summon) { run.summon(out.run); run.summon(out.run); } } catch (e) { out.summonError = String(e); }
module.exports = out;
`;

const seen = new Set();
for (const commit of WANT) {
  let v;
  try {
    v = JSON.parse(execFileSync('git', ['show', `${commit}:package.json`], { encoding: 'utf8' })).version;
  } catch {
    continue;
  }
  if (seen.has(v)) continue;
  seen.add(v);
  const dir = join(scratch, v);
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  // (the code only: no art)
  const files = execFileSync('git', ['ls-tree', '-r', '--name-only', commit, 'src'], { encoding: 'utf8', maxBuffer: 1 << 26 }).split('\n').filter((f) => /\.(ts|json)$/.test(f) && !f.includes('/art/'));
  if (!files.includes('src/sim/meta.ts')) {
    console.log(`${v} (${commit.slice(0, 8)}): no src/sim/meta.ts yet`);
    continue;
  }
  execFileSync('sh', ['-c', `git archive ${commit} ${files.map((f) => `"${f}"`).join(' ')} | tar -x -C "${dir}"`], { stdio: ['ignore', 'ignore', 'inherit'], maxBuffer: 1 << 26 });
  if (!existsSync(join(dir, 'node_modules'))) symlinkSync(resolve('node_modules'), join(dir, 'node_modules'));
  writeFileSync(join(dir, 'entry.js'), ENTRY);
  try {
    await esbuild.build({ entryPoints: [join(dir, 'entry.js')], outfile: join(dir, 'out.cjs'), bundle: true, platform: 'node', format: 'cjs', logLevel: 'silent', loader: { '.png': 'empty', '.webp': 'empty', '.opus': 'empty', '.css': 'empty' } });
    const made = (await import(pathToFileURL(join(dir, 'out.cjs')).href)).default;
    writeFileSync(join(OUT, `${v}.json`), `${JSON.stringify({ version: v, commit: commit.slice(0, 8), ...made })}\n`);
    console.log(`${v} (${commit.slice(0, 8)}): ${Object.keys(made).join(', ')}`);
  } catch (e) {
    console.log(`${v}: ${String(e).split('\n').slice(0, 3).join(' | ')}`);
  }
}
rmSync(scratch, { recursive: true, force: true });
