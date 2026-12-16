// ART-WIRE-5: a montage film for the owner of all ten rulers on their discs, side by side, through the same beats at once: idling, two
// casts, raising a fallen hero, the whole party's rise, kneeling in defeat, and idling again. Each frame is picked by the game's own
// rules (`sheetFrame` and `discFrame`, bundled from src/kingRigRules.ts and src/kingDiscRules.ts) from the cut sheets in
// src/art/king-field/ and the discs in src/art/fx/king-disc/, so it plays as the field plays them; laid out and encoded by montage.py.
//   node tools/combat-king/montage.mjs <out.mp4>
import { build } from 'esbuild';
import { readFileSync, writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';

const out = process.argv[2];
if (!out) throw new Error('node tools/combat-king/montage.mjs <out.mp4>');
const dir = mkdtempSync(join(tmpdir(), 'king-montage-'));
await build({ stdin: { contents: "export * from './src/kingRigRules'; export * from './src/kingDiscRules';", resolveDir: '.', loader: 'ts' }, bundle: true, format: 'esm', platform: 'node', outfile: join(dir, 'rules.mjs'), logLevel: 'error' });
const R = await import(join(dir, 'rules.mjs'));

const RULERS = ['iron_stag', 'ash_empress', 'ember_sovereign', 'frost_witch', 'gilded_necromancer', 'moon_oracle', 'rose_duchess', 'starlit_empress', 'storm_corsair', 'sun_viper'];
// (a WebP's width from its header (the extended form, as cut-art.py writes it): a strip's frames are its width over its height)
const size = (file) => {
  const b = readFileSync(file);
  if (b.toString('ascii', 12, 16) === 'VP8X') return [1 + b.readUIntLE(24, 3), 1 + b.readUIntLE(27, 3)];
  throw new Error(`${file}: not an extended WebP`);
};
const frames = (ruler) => (sheet) => {
  try {
    const [w, h] = size(`src/art/king-field/${ruler}-${sheet}.webp`);
    return Math.floor(w / h);
  } catch {
    return 0;
  }
};
// (the beats, one after another, each with how long it plays (ms))
const BEATS = [['idle', 3400], ['cast', 900], ['idle', 700], ['cast', 900], ['idle', 700], ['revive', 2600], ['rise', 1900], ['kneel', 1900], ['idle', 1600]];
const FPS = 30;
const schedule = [];
let at = 0;
for (const [pose, ms] of BEATS) {
  for (let t = 0; t < ms; t += 1000 / FPS) {
    const clock = at + t;
    const row = RULERS.map((r) => {
      const f = R.sheetFrame(pose, 'se', pose === 'idle' ? clock : pose === 'cast' ? t : pose === 'rise' ? t : t, false, frames(r));
      return [f.sheet, f.frame, f.flip ? 1 : 0, R.discFrame(clock, 16, false)];
    });
    schedule.push({ pose, row });
  }
  at += ms;
}
const plan = join(dir, 'plan.json');
writeFileSync(plan, JSON.stringify({ rulers: RULERS, fps: FPS, feetUp: 12 / 224, kingH: R.KING_FIELD_H ?? 92, discW: R.DISC_W, schedule }));
execFileSync('python3', ['tools/combat-king/montage.py', plan, out], { stdio: 'inherit' });
