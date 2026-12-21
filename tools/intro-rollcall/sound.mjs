// INTRO-ROLLCALL: the film's sound. The score (music.mjs) with one of the game's own cues on every slam, blow and cut,
// each laid on its frame, then levelled like the other films (about -19.5 LUFS, peaks under -2.5 dB) and joined to the frames.
//   node tools/intro-rollcall/sound.mjs [--from 0] [--to 570] [--frames out/intro-rollcall/frames] [--out out/intro-rollcall/rollcall.mp4]
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { BEATS } from './music.mjs';

const arg = (n, d) => (process.argv.includes(n) ? process.argv[process.argv.indexOf(n) + 1] : d);
const FPS = 24, BEAT = 9;
const TOTAL = BEATS.title * BEAT + 96;
const from = Number(arg('--from', 0)), to = Number(arg('--to', TOTAL));
const frames = arg('--frames', 'out/intro-rollcall/frames');
const out = arg('--out', 'out/intro-rollcall/rollcall.mp4');
const music = 'out/intro-rollcall/music.wav';
if (!existsSync(music)) execFileSync('node', ['tools/intro-rollcall/music.mjs', music], { stdio: 'inherit' });

/** The cues: [frame, cue, gain in dB]. A hero's time: the slam on its first frame; the swing, the blow and the cut on its last thirteen, nine and eight. */
const cues = [];
const add = (frame, cue, db = 0) => cues.push([frame, cue, db]);
for (const [b, c] of [[0, 'drumHit-1'], [2, 'drumHit-2'], [4, 'slam-2']]) add(b * BEAT, c, -9);
add(45, 'cineWhoosh-1', -10);
const HERO = {
  knight: { at: 6, len: 4, swing: ['swingHeavy-1', -10], blow: ['block-1', 2], cut: ['frostShatter-1', 0], cut2: ['wallBreak-1', -6] },
  samurai: { at: 10, len: 4, swing: ['swingSword-1', -2], blow: ['ultSlash-1', 3], cut: ['hitSword-1', -3], cut2: ['cineWhoosh-1', -10] },
  archer: { at: 14, len: 4, swing: ['swingLight-1', -10], blow: ['arrowFly-1', -2], cut: ['cineWhoosh-2', -8] },
  lightningMage: { at: 20, len: 3, swing: ['crackle-1', 0], blow: ['thunder-1', 1], cut: ['crackle-2', 0], cut2: ['fireWhoosh-1', -3] },
  barbarian: { at: 23, len: 3, swing: ['swingHeavy-2', -10], blow: ['hitHeavy-1', -1], cut: ['frostCrack-1', 0], cut2: ['wallBreak-2', -5] },
  minotaur: { at: 26, len: 3, swing: ['steps-1', -5], blow: ['ramHit-1', -4], cut: ['earthRumble-1', -14] },
  lancer: { at: 31, len: 2, swing: ['steps-2', -4], blow: ['hitSpear-1', 2], cut: ['dash-1', -6] },
  ninjaMonk: { at: 33, len: 2, swing: ['swingFist-1', -6], blow: ['hitFist-1', 1], cut: ['hitFist-2', 0], cut2: ['hitFist-3', 0] },
  beastmaster: { at: 35, len: 2, swing: ['horn-1', -8], blow: ['wolfHowl-1', -9], cut: ['windGust-2', -10] },
  kunoichi: { at: 37, len: 2, swing: ['swingLight-2', -10], blow: ['hitLight-1', -2], cut: ['windGust-1', -8] },
};
let n = 0;
for (const h of Object.values(HERO)) {
  const f = h.at * BEAT, L = h.len * BEAT;
  add(f, n++ % 2 ? 'slam-2' : 'slam-1', -5);
  if (h.len > 2) add(f + 9, 'crit-1', -4);
  add(f + L - 13, ...h.swing);
  add(f + L - 9, ...h.blow);
  add(f + L - 8, ...h.cut);
  if (h.cut2) add(f + L - 6, ...h.cut2);
}
for (const b of [BEATS.lord1, BEATS.lord2, BEATS.lord3]) { add(b * BEAT, 'bossImpact-1', -3); add(b * BEAT + 2, 'shadowHum-1', -9); }
add(BEATS.lord1 * BEAT, 'arrowHit-1', 3);
add(BEATS.lord1 * BEAT + 5, 'frostCrack-2', -4);
add(BEATS.lord1 * BEAT + 10, 'frostShatter-2', -2);
add(BEATS.lord2 * BEAT + 10, 'windGust-2', -8);
add(BEATS.lord3 * BEAT + 12, 'swingHeavy-3', -8);
add(BEATS.burst * BEAT, 'hitHeavy-2', 0);
for (const k of [3, 6, 9, 12]) add(BEATS.rush * BEAT + k - 3, k % 2 ? 'dash-1' : 'dash-2', -8);
add(BEATS.rush * BEAT, 'cineWhoosh-2', -9);
add(BEATS.title * BEAT - 2, 'hitSword-2', -5);
add(BEATS.title * BEAT, 'ultImpact-1', 0);
add(BEATS.title * BEAT, 'gateBreak-1', 0);
add(BEATS.title * BEAT + 3, 'crowdCheer-1', -16);
add(BEATS.tag * BEAT, 'cineHit-1', -8);
add(BEATS.tag * BEAT, 'holyChime-1', 0);

const t0 = from / FPS, len = (to - from) / FPS;
const used = cues.filter(([f]) => f >= from && f < to);

// The score's shape, so the hits hit: the cold open and the warlords' stops well under the band, a breath of near silence before each
// hero's blow, the build climbing, the rush pulled back, and the title on top. [frame, gain]; the gain holds to the next entry, eased over 25 ms.
const env = [[0, 0.16], [BEATS.a1 * BEAT, 0.55], [BEATS.a2 * BEAT, 0.78], [BEATS.a3 * BEAT, 1]];
const level = (f) => (f < BEATS.lord1 * BEAT ? 0.55 : f < BEATS.lord2 * BEAT ? 0.78 : 1);
for (const h of Object.values(HERO)) { const f = (h.at + h.len) * BEAT; env.push([f - 12, 0.15], [f - 9, level(f - 9) * 1.15], [f - 3, level(f - 3)]); }
for (const b of [BEATS.lord1, BEATS.lord2, BEATS.lord3]) env.push([b * BEAT, 0.32], [(b + 2) * BEAT, level((b + 2) * BEAT + 1)]);
for (let i = 0; i < 6; i++) env.push([(BEATS.burst + i) * BEAT, 0.45 + i * 0.12]);
env.push([BEATS.rush * BEAT, 0.5], [BEATS.title * BEAT - 3, 0.1], [BEATS.title * BEAT, 2], [BEATS.tag * BEAT, 1.8], [BEATS.tag * BEAT + 18, 1.4]);
env.sort((a, b) => a[0] - b[0]);
const shaped = 'out/intro-rollcall/music-shaped.wav';
{
  const wav = readFileSync(music);
  const sr = wav.readUInt32LE(24), data = 44, n = (wav.length - data) / 4;
  let g = env[0][1], e = 0;
  const ease = 1 - Math.exp(-1 / (0.025 * sr));
  for (let i = 0; i < n; i++) {
    const fr = (i / sr) * FPS;
    while (e + 1 < env.length && env[e + 1][0] <= fr) e++;
    g += (env[e][1] - g) * ease;
    for (const o of [0, 2]) wav.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(wav.readInt16LE(data + i * 4 + o) * g * 0.6))), data + i * 4 + o);
  }
  writeFileSync(shaped, wav);
}
const args = ['-y', '-v', 'error', '-framerate', String(FPS), '-start_number', String(from), '-i', `${frames}/f%04d.png`, '-ss', String(t0), '-t', String(len), '-i', shaped];
for (const [, cue] of used) args.push('-i', `src/sfx/cues/${cue}.opus`);
const shape = `afade=t=out:st=${(len - 0.7).toFixed(3)}:d=0.7`;
const parts = [`[1:a]aresample=48000,${shape}[m]`];
used.forEach(([f, , db], i) => parts.push(`[${i + 2}:a]aresample=48000,volume=${db}dB,adelay=${Math.round((f - from) / FPS * 1000)}:all=1[c${i}]`));
// (levelled in two passes: measure, then one plain gain, with a limiter only for the peaks)
const mixTo = (gain) => [...parts, `[m]${used.map((_, i) => `[c${i}]`).join('')}amix=inputs=${used.length + 1}:normalize=0:duration=first,volume=${gain}dB,alimiter=limit=0.84:attack=2:release=60:level=disabled[a]`].join(';');
const pass1 = spawnSync('ffmpeg', ['-hide_banner', ...args.filter((a) => a !== '-v' && a !== 'error'), '-filter_complex', mixTo(0) + ';[a]ebur128=peak=true[o]', '-map', '[o]', '-f', 'null', '-'], { encoding: 'utf8' });
const lufs = Number(/I:\s+(-?[\d.]+) LUFS/.exec(pass1.stderr.slice(pass1.stderr.lastIndexOf('Summary')))?.[1]);
if (!Number.isFinite(lufs)) throw new Error('could not measure the mix:\n' + pass1.stderr.slice(-800));
const TARGET = -19.5;
const gain = (TARGET - lufs).toFixed(2);
execFileSync('ffmpeg', [...args, '-filter_complex', mixTo(gain), '-map', '0:v', '-map', '[a]', '-c:v', 'libx264', '-preset', 'slow', '-crf', arg('--crf', '19'), '-pix_fmt', 'yuv420p',
  '-c:a', 'aac', '-b:a', '160k', '-ar', '48000', '-t', String(len), '-movflags', '+faststart', out], { stdio: 'inherit' });
const check = spawnSync('ffmpeg', ['-hide_banner', '-i', out, '-af', 'ebur128=peak=true', '-f', 'null', '-'], { encoding: 'utf8' });
const sum = check.stderr.slice(check.stderr.lastIndexOf('Summary'));
console.log(`${out}: ${len.toFixed(2)} s, ${used.length} cues, mix ${lufs} LUFS + ${gain} dB -> ${/I:\s+(-?[\d.]+) LUFS/.exec(sum)?.[1]} LUFS, range ${/LRA:\s+(-?[\d.]+) LU/.exec(sum)?.[1]} LU, peak ${/Peak:\s+(-?[\d.]+) dBFS/.exec(sum)?.[1]} dBFS`);
