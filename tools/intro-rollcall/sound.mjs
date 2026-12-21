// INTRO-ROLLCALL: the film's sound. The score (music.mjs) with one of the game's own cues on every slam, blow and cut,
// each laid on its frame, then levelled like the other films (about -19.5 LUFS, peaks under -2.5 dB) and joined to the frames.
//   node tools/intro-rollcall/sound.mjs [--from 0] [--to 570] [--frames out/intro-rollcall/frames] [--out out/intro-rollcall/rollcall.mp4]
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { BEATS } from './music.mjs';

const arg = (n, d) => (process.argv.includes(n) ? process.argv[process.argv.indexOf(n) + 1] : d);
const FPS = 24, BEAT = 9;
const TOTAL = BEATS.title * BEAT + 84;
const from = Number(arg('--from', 0)), to = Number(arg('--to', TOTAL));
const frames = arg('--frames', 'out/intro-rollcall/frames');
const out = arg('--out', 'out/intro-rollcall/rollcall.mp4');
const music = 'out/intro-rollcall/music.wav';
if (!existsSync(music)) execFileSync('node', ['tools/intro-rollcall/music.mjs', music], { stdio: 'inherit' });

/** The cues: [frame, cue, gain in dB]. A hero's time: the slam on its first frame; the swing, the blow and the cut on its last thirteen, nine and eight. */
const cues = [];
const add = (frame, cue, db = 0) => cues.push([frame, cue, db]);
for (const [b, c] of [[0, 'drumHit-1'], [4, 'drumHit-2'], [6, 'slam-2']]) add(b * BEAT, c, -4);
add(63, 'cineWhoosh-1', -10);
const HERO = {
  knight: { at: 8, len: 4, swing: ['swingHeavy-1', -12], blow: ['block-1', -2], cut: ['frostShatter-1', -3], cut2: ['wallBreak-1', -9] },
  samurai: { at: 12, len: 4, swing: ['swingSword-1', -3], blow: ['ultSlash-1', 0], cut: ['hitSword-1', -6], cut2: ['cineWhoosh-1', -12] },
  archer: { at: 16, len: 4, swing: ['swingLight-1', -12], blow: ['arrowFly-1', -6], cut: ['cineWhoosh-2', -10] },
  lightningMage: { at: 22, len: 3, swing: ['crackle-1', 0], blow: ['thunder-1', -3], cut: ['crackle-2', -2], cut2: ['fireWhoosh-1', -4] },
  barbarian: { at: 25, len: 3, swing: ['swingHeavy-2', -12], blow: ['hitHeavy-1', -5], cut: ['frostCrack-1', -3], cut2: ['wallBreak-2', -8] },
  minotaur: { at: 28, len: 3, swing: ['steps-1', -6], blow: ['ramHit-1', -8], cut: ['earthRumble-1', -16] },
  lancer: { at: 33, len: 2, swing: ['steps-2', -5], blow: ['hitSpear-1', -2], cut: ['dash-1', -8] },
  ninjaMonk: { at: 35, len: 2, swing: ['swingFist-1', -8], blow: ['hitFist-1', -3], cut: ['hitFist-2', -4], cut2: ['hitFist-3', -4] },
  beastmaster: { at: 37, len: 2, swing: ['horn-1', -12], blow: ['wolfHowl-1', -12], cut: ['windGust-2', -12] },
  kunoichi: { at: 39, len: 2, swing: ['swingLight-2', -12], blow: ['hitLight-1', -6], cut: ['windGust-1', -10] },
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
for (const b of [BEATS.lord1, BEATS.lord2, BEATS.lord3]) { add(b * BEAT, 'bossImpact-1', -7); add(b * BEAT + 2, 'shadowHum-1', -9); }
add(BEATS.lord1 * BEAT, 'arrowHit-1', 0);
add(BEATS.lord1 * BEAT + 7, 'frostShatter-2', -5);
add(BEATS.rush * BEAT, 'cineWhoosh-2', -9);
add(BEATS.title * BEAT - 2, 'hitSword-2', -5);
add(BEATS.title * BEAT, 'ultImpact-1', -5);
add(BEATS.title * BEAT, 'gateBreak-1', -4);
add(BEATS.tag * BEAT, 'cineHit-1', -8);
add(BEATS.tag * BEAT, 'holyChime-1', 0);

const t0 = from / FPS, len = (to - from) / FPS;
const used = cues.filter(([f]) => f >= from && f < to);
const args = ['-y', '-v', 'error', '-framerate', String(FPS), '-start_number', String(from), '-i', `${frames}/f%04d.png`, '-ss', String(t0), '-t', String(len), '-i', music];
for (const [, cue] of used) args.push('-i', `src/sfx/cues/${cue}.opus`);
// (the score's shape: the cold open and the warlords' stops a little under the band, the build climbing, the title on top)
const s = (b) => (b * BEAT / FPS - t0).toFixed(3);
const shape = [
  `volume='if(lt(t,${s(BEATS.a1)}),0.8,1)':eval=frame`,
  `volume='if(between(t,${s(BEATS.burst)},${s(BEATS.title)}),0.72+0.28*(t-${s(BEATS.burst)})/${((BEATS.title - BEATS.burst) * BEAT / FPS).toFixed(3)},1)':eval=frame`,
  `afade=t=out:st=${(len - 0.7).toFixed(3)}:d=0.7`,
].join(',');
const parts = [`[1:a]aresample=48000,${shape},volume=-3dB[m]`];
used.forEach(([f, , db], i) => parts.push(`[${i + 2}:a]aresample=48000,volume=${db}dB,adelay=${Math.round((f - from) / FPS * 1000)}:all=1[c${i}]`));
// (levelled in two passes: measure, then one plain gain, with a limiter only for the peaks)
const mixTo = (gain) => [...parts, `[m]${used.map((_, i) => `[c${i}]`).join('')}amix=inputs=${used.length + 1}:normalize=0:duration=first,volume=${gain}dB,alimiter=limit=0.74:attack=2:release=60:level=disabled[a]`].join(';');
const pass1 = spawnSync('ffmpeg', ['-hide_banner', ...args.filter((a) => a !== '-v' && a !== 'error'), '-filter_complex', mixTo(0) + ';[a]ebur128=peak=true[o]', '-map', '[o]', '-f', 'null', '-'], { encoding: 'utf8' });
const lufs = Number(/I:\s+(-?[\d.]+) LUFS/.exec(pass1.stderr.slice(pass1.stderr.lastIndexOf('Summary')))?.[1]);
if (!Number.isFinite(lufs)) throw new Error('could not measure the mix:\n' + pass1.stderr.slice(-800));
const TARGET = -19.5;
const gain = (TARGET - lufs).toFixed(2);
execFileSync('ffmpeg', [...args, '-filter_complex', mixTo(gain), '-map', '0:v', '-map', '[a]', '-c:v', 'libx264', '-preset', 'slow', '-crf', arg('--crf', '19'), '-pix_fmt', 'yuv420p',
  '-c:a', 'aac', '-b:a', '160k', '-ar', '48000', '-t', String(len), '-movflags', '+faststart', out], { stdio: 'inherit' });
const check = spawnSync('ffmpeg', ['-hide_banner', '-i', out, '-af', 'ebur128=peak=true', '-f', 'null', '-'], { encoding: 'utf8' });
const sum = check.stderr.slice(check.stderr.lastIndexOf('Summary'));
console.log(`${out}: ${len.toFixed(2)} s, ${used.length} cues, mix ${lufs} LUFS + ${gain} dB -> ${/I:\s+(-?[\d.]+) LUFS/.exec(sum)?.[1]} LUFS, peak ${/Peak:\s+(-?[\d.]+) dBFS/.exec(sum)?.[1]} dBFS`);
