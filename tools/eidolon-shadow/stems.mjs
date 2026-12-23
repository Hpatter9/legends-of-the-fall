// EIDOLON-SHADOW: the parts of Voltara's sound that are notes, played on the game's own instruments (tools/epic-music): the Loom's strings, which gather to one chord; the
// Engine's bell at midnight; the Walk's drums under the thunder. Written as wavs into work/, where sound.py mixes them like any music.
//   node tools/eidolon-shadow/stems.mjs
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { SR } from '../epic-music/dsp.mjs';
import { Bus, pluck, cello, strings, choir, timpani, bell } from '../epic-music/instruments.mjs';
import { hallIR, reverbOf } from '../epic-music/fx.mjs';
const OUT = path.join(path.dirname(fileURLToPath(import.meta.url)), 'work');
const save = (name, seconds, wet, play) => { const n = Math.round(seconds * SR), b = new Bus(n, false); play(b); const [wl, wr] = reverbOf(b.L, b.R, hallIR({ seconds: 3.2, dark: 0.9 }), false); let top = 0; const L = new Float32Array(n), R = new Float32Array(n); for (let i = 0; i < n; i++) { L[i] = b.L[i] + wet * wl[i]; R[i] = b.R[i] + wet * wr[i]; top = Math.max(top, Math.abs(L[i]), Math.abs(R[i])); }
  const w = Buffer.alloc(44 + n * 4), k = 0.89 / top; w.write('RIFF', 0); w.writeUInt32LE(36 + n * 4, 4); w.write('WAVEfmt ', 8); w.writeUInt32LE(16, 16); w.writeUInt16LE(1, 20); w.writeUInt16LE(2, 22); w.writeUInt32LE(SR, 24); w.writeUInt32LE(SR * 4, 28); w.writeUInt16LE(4, 32); w.writeUInt16LE(16, 34); w.write('data', 36); w.writeUInt32LE(n * 4, 40); for (let i = 0; i < n; i++) { w.writeInt16LE(Math.round(L[i] * k * 32767), 44 + i * 4); w.writeInt16LE(Math.round(R[i] * k * 32767), 46 + i * 4); } writeFileSync(path.join(OUT, `${name}.wav`), w); console.log(name, seconds, 's'); };
const long = { ring: 3.2, bright: 0.75, pos: 0.12, damp: 0.6 };

// ---- the Loom: D, and what stands on it. Eight strings come down; five are touched; nine go through the ranks, climbing; all of them together; the last, the lowest of all
const FALLS = [38, 45, 50, 53, 57, 62, 64, 69], TOUCH = [[1.86, 69], [2.06, 65], [2.26, 62], [2.44, 57], [2.62, 53]], CHORD = [38, 45, 50, 53, 57, 62, 65, 69, 74], man = (i) => 2.85 + 1.75 * (i + 0.5) / 8.9, END = 4.60;
save('volt-loom', 5.80, 0.42, (b) => {
  FALLS.forEach((m, i) => pluck(b, 0.17 + i * 0.17, 4, m, 0.72 + 0.03 * i, { ...long, gain: 1.15, pan: -0.6 + i * 0.17 })); TOUCH.forEach(([t, m], i) => { pluck(b, t, 3, m, 0.85, { ...long, gain: 1.35, pan: 0.5 - i * 0.25 }); pluck(b, t + 0.012, 3, m + 12, 0.6, { ...long, gain: 0.6, pan: 0.5 - i * 0.25 }); });
  CHORD.forEach((m, i) => { const t = man(i), v = 0.66 + 0.035 * i; pluck(b, t, 5, m, v, { ...long, gain: 1.5, pan: -0.5 + i * 0.12 }); pluck(b, t + 0.01, 5, m + 12, v * 0.6, { ...long, gain: 0.7, pan: -0.5 + i * 0.12 }); timpani(b, t, 0.6, 38, 0.05 + 0.01 * i, {}); if (i < 6) cello(b, t, END - t + 1.0, m, 0.07 + 0.012 * i, { a: 0.5, r: 0.4 }); });
  for (const m of [38, 50, 57, 62, 65, 69, 74]) strings(b, END - 0.25, 1.25, m, 0.26, { a: 0.25, r: 0.25 }); for (const m of [50, 57, 62, 65, 69]) choir(b, END - 0.15, 1.2, m, 0.32, { a: 0.3, r: 0.25 }); for (let i = 0; i < 22; i++) pluck(b, END + 0.05 * i, 1.2, CHORD[(i * 5) % 9] + 12, 0.30 + 0.012 * i, { ...long, gain: 0.8, pan: ((i * 0.618) % 1) * 1.4 - 0.7 }); });
// (the last string drawn: one low note, bowed, leaning up as it is pulled; stopped; and let go)
save('volt-last', 1.05, 0.25, (b) => { for (const [t, m, v] of [[0, 26, 0.55], [0, 38, 0.40], [0.30, 38.35, 0.40], [0.55, 38.8, 0.46], [0, 50, 0.5], [0.30, 50.35, 0.6], [0.55, 50.8, 0.75], [0.30, 62.35, 0.45], [0.55, 62.8, 0.6]]) cello(b, t, 0.92 - t, m, v, { a: 0.12, r: 0.05, cut: 3200 }); });
save('volt-loose', 1.95, 0.45, (b) => { for (const [m, g] of [[26, 1.3], [38, 1.2], [45, 0.9], [50, 0.9], [57, 0.7], [62, 0.7], [66, 0.7], [69, 0.6], [74, 0.5]]) pluck(b, 0, 3, m, 1, { ...long, gain: g, bend: 0.8 }); timpani(b, 0, 1.6, 38, 1, {}); for (const m of [38, 50, 57, 62, 66, 69]) { strings(b, 0.02, 1.7, m, 0.7, { a: 0.06, r: 0.3 }); choir(b, 0.04, 1.7, m, 0.65, { a: 0.10, r: 0.3 }); } });
// ---- the Engine: midnight
save('volt-midnight', 2.3, 0.45, (b) => { for (const [m, v] of [[38, 1], [50, 0.8], [57, 0.5]]) bell(b, 0, 2.2, m, v, { ring: 4 }); timpani(b, 0, 1.8, 38, 1, {}); timpani(b, 0.02, 1.8, 33, 0.9, {}); for (const m of [26, 38, 45, 50, 53, 57, 62]) strings(b, 0.03, 2.0, m, 0.65, { a: 0.08, r: 0.3 }); for (const m of [50, 57, 62, 65]) choir(b, 0.05, 2.0, m, 0.7, { a: 0.12, r: 0.3 }); });
// ---- the Walk: a step, three times, each nearer; and the blow
const step = (name, v, m) => save(name, 2.2, 0.35, (b) => { timpani(b, 0, 1.8, m, v, {}); timpani(b, 0.015, 1.8, m - 7, v * 0.9, { ring: 2.2 }); cello(b, 0, 1.4, m - 12, 0.35 * v, { a: 0.03, r: 0.7 }); });
step('volt-step1', 0.6, 40); step('volt-step2', 0.8, 37); step('volt-step3', 1, 33);
save('volt-gather', 1.9, 0.4, (b) => { [38, 45, 50, 56, 62, 68].forEach((m, i) => strings(b, i * 0.24, 1.75 - i * 0.24, m, 0.25 + 0.09 * i, { a: 0.4, r: 0.06 })); });
