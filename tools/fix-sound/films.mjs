// FIX-SOUND (docs/notes/fix-sound.md): meters every film's sound (EBU R128, integrated LUFS, by ffmpeg) and writes `src/filmLoudness.json`, from which the page
// takes how much to turn each down as it plays (`filmGain` in `src/filmGainRules.ts`). The films themselves are not touched. Run it when a film lands or changes:
//   node tools/fix-sound/films.mjs [--check]      (--check writes nothing, and fails if a film is missing from the table or measures 0.5 LU off it)
import { execFile } from 'node:child_process';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { cpus } from 'node:os';
const OUT = 'src/filmLoudness.json';
const files = ['src/films', 'src/films/ending'].flatMap((d) => readdirSync(d).filter((f) => f.endsWith('.mp4')).map((f) => `${d}/${f}`)).sort();
const meter = (f) => new Promise((ok, no) => execFile('ffmpeg', ['-hide_banner', '-nostats', '-i', f, '-vn', '-af', 'ebur128', '-f', 'null', '-'], { maxBuffer: 1 << 26 }, (e, _, err) => {
  const m = [...err.matchAll(/I:\s+(-?[\d.]+) LUFS/g)].pop();
  if (e || !m) no(new Error(`${f}: no loudness`));
  else ok([f.split('/').pop().replace('.mp4', ''), Number(m[1])]);
}));
const left = [...files];
const got = [];
await Promise.all(cpus().map(async () => { while (left.length) got.push(await meter(left.shift())); }));
const table = Object.fromEntries(got.sort((a, b) => (a[0] < b[0] ? -1 : 1)));
if (process.argv.includes('--check')) {
  const was = JSON.parse(readFileSync(OUT, 'utf8'));
  const off = Object.entries(table).filter(([k, v]) => was[k] === undefined || Math.abs(was[k] - v) > 0.5);
  console.log(off.length ? `off the table: ${off.map(([k, v]) => `${k} ${v} (${was[k] ?? 'none'})`).join(', ')}` : `${got.length} films as the table says`);
  process.exit(off.length ? 1 : 0);
}
writeFileSync(OUT, `${JSON.stringify(table, null, 1)}\n`);
console.log(`${got.length} films, ${Math.min(...got.map((g) => g[1]))} to ${Math.max(...got.map((g) => g[1]))} LUFS`);
