// INTRO-ROLLCALL's score: the game's main theme (tools/epic-music/theme.mjs) set for this one film by the game's own
// generator, so every cut can sit on a beat and the piece has a real build and a real ending.
//   node tools/intro-rollcall/music.mjs <out.wav>
// 160 beats a minute in D minor, as the battle track: at 24 frames a second a beat is exactly 9 frames and a bar 36.
// The film's beats (docs/notes/intro-rollcall.md) are in BEATS below, and film.js reads the same numbers.
import { writeFileSync } from 'node:fs';
import { Song } from '../epic-music/song.mjs';
import { MELODY } from '../epic-music/theme.mjs';
import { SR } from '../epic-music/dsp.mjs';

/** Where each part of the film starts, in beats. A warlord's card is a two-beat stop: the band cuts out and comes back on a new downbeat.
 *  The roll call quickens: three heroes of four beats (a1), three of three (a2, in bars of three), four of two (a3). */
export const BEATS = { open: 0, a1: 8, lord1: 20, a2: 22, lord2: 31, a3: 33, lord3: 41, burst: 43, rush: 49, title: 51, tag: 55, end: 59 };

const B = BEATS;
const bar = (beat) => beat / 4;
const A = MELODY.A.split('|').map((x) => x.trim());

export function score() {
  const s = new Song({ id: 'rollcall', key: 'D', bpm: 160, bars: B.end / 4, loop: false, tail: 3.2, target: 0.17, seed: 29, mix: { levels: { brass: 1.08, strings: 1, guitar: 0.9, drums: 1 } } });
  // the chords: the theme's A section, cut in three by the warlords, then the dominant for the build and the tonic for the title
  s.prog(bar(B.open), 'd1 d1');
  s.prog(bar(B.a1), 'd1 d6 d3');
  s.beatsPerBar = 3; s.prog(B.a2 / 3, 'd7 d1 d6'); s.beatsPerBar = 4;
  s.prog(bar(B.a3), 'd4+d5M d1');
  s.prog(bar(B.burst), 'd5M d5M7');   // (six beats of build and two of the rush: two bars on the dominant)
  s.prog(bar(B.title), 'd1 d1');

  // the cold open: three drum strokes for the three cards, a low drone, and a fill into the drop
  for (const [beat, v] of [[0, 1], [4, 1], [6, 0.9]]) {
    s.hit('taiko', beat, v);
    s.hit('wardrum', beat, v * 0.9);
    if (beat !== 6) s.hit('gong', beat, 0.5);
  }
  s.add('organ', 0, 7.5, 26, 0.5, { reg: 'pedal', r: 0.4 });
  s.add('cello', 0, 7.5, 38, 0.45, {});
  s.add('choir', 4, 3.6, 50, 0.4, { vowel: 'oo' });
  s.fill(bar(B.a1) - 1, 'war', 1);
  s.swellTo(B.a1, 2.5, 0.8);

  // the roll call: the whole band on the theme, a bar a hero
  // (the middle three are bars of three: the tune's bars cut to their first three beats, the kit's to twelve sixteenths)
  const THREE = ['^4:.75 ^3:.75 ^4:.5 ^2:1', '^1:.75 5:.75 ^1:.5 ^5:1', '^6:1.5 ^5:.5 ^3:1'];
  const bands = [[B.a1, B.lord1, A.slice(0, 3), 4], [B.a2, B.lord2, THREE, 3], [B.a3, B.lord3, A.slice(6, 8), 4]];
  bands.forEach(([from, to, tune, per], i) => {
    s.beatsPerBar = per;
    const f = from / per, t = to / per - 1e-6;
    const cutTo = (pat) => pat.slice(0, per * 4);
    const text = tune.join(' | ');
    s.mel('trumpet', f, text, { oct: 4, vel: 0.8 });
    s.mel('violins', f, text, { oct: 4, vel: 0.58 });
    if (i > 0) s.mel('guitar', f, text, { oct: 4, vel: 0.7, glide: 1.5, o: { slide: 0 } });
    if (i === 2) s.mel('trumpet', f, text, { oct: 3, vel: 0.6 });
    s.line('horn', f, t, { lo: 55, hi: 70, vel: 0.58, rhythm: per === 3 ? [1.5, 1, 0.5] : [2, 1.5, 0.5] });
    s.pad('strings', f, t, { lo: 50, hi: 69, vel: 0.5 });
    if (i > 0) s.pad('choir', f, t, { lo: 57, hi: 77, vel: 0.42 + i * 0.06, o: { vowel: 'ah' } });
    s.bassline('bass', f, t, { pat: cutTo('r.ror.ror.ror.ro'), base: 26, vel: 0.84 });
    s.bassline('chug', f, t, { pat: cutTo('r.rrr.rrr.rrr.r.'), base: 38, vel: 0.6, len: 0.5, o: { mute: true } });
    s.stab('brass', f, t, { pat: cutTo('X..X..X.X...x...'), step: 0.25, lo: 53, hi: 72, n: 3, vel: 0.68, len: 0.4 });
    // (every bar's downbeat is a hero's slam: a crash and a timpani stroke under each)
    const groove = [{ kick: 'X.xxx.x.X.xxx.x.', snare: '....X.......X...', hat: 'x.x.x.x.x.x.x.xo' }, { kick: 'X.xxx.x.X.x.', snare: '....X.....X.', hat: 'x.x.x.x.x.xo' }, { kick: 'X.xxX.xxX.xxX.xx', snare: '....X.......X...', hat: 'x.x.x.x.x.x.x.x.' }][i];
    // (every hero's slam is a crash and a timpani stroke: each bar's downbeat, and in the last band each half bar)
    const slams = [];
    for (let b = from; b < to; b += i === 2 ? 2 : per) slams.push(b);
    s.kit(f, t, { groove, map: { kick: 'kick2', snare: 'snare2' } });
    for (const b of slams) { s.hit('crash', b, 0.95, { pan: -0.2 }); s.add('timp', b, 0.5, 38, 0.8, {}); }
    s.timp(f, t, { pat: cutTo('........r.r.....'), vel: 0.7 });
    // (the last beat before a warlord: the hero's blow, a hard stop)
    s.hit('snare2', to - 0.5, 0.9);
    s.hit('snare2', to - 0.25, 1);
    s.beatsPerBar = 4;
  });

  // the warlords' answers: the band gone, a low wrong chord (the flat second under the tonic), a gong and a great drum
  for (const [k, beat] of [B.lord1, B.lord2, B.lord3].entries()) {
    s.hit('gong', beat, 0.85);
    s.hit('taiko', beat, 1);
    s.hit('wardrum', beat + 1, 0.7);
    s.hit('wardrum', beat + 1.5, 0.85);
    for (const [m, v] of [[27, 0.6], [39, 0.5], [45, 0.42], [50, 0.42]]) s.add('tuba', beat, 1.8, m - (k === 2 ? 0 : 0), v, {});
    s.add('organ', beat, 1.8, 27, 0.55, { reg: 'reed', r: 0.1 });
    s.add('choir', beat, 1.8, 51, 0.5, { vowel: 'oh' });
    s.add('choir', beat, 1.8, 57, 0.42, { vowel: 'oh' });
    s.swellTo(beat + 2, 1.2, 0.55);
  }

  // the build: the roster's burst over the dominant, a climbing line, a galloping kick and a snare roll that grows
  const bf = bar(B.burst);
  s.kit(bf, bf + 1.5, { groove: { kick: 'X.xxX.xxX.xxX.xx', hat: 'xxxxxxxxxxxxxxxx' }, crash: [bf], map: { kick: 'kick2' } });
  s.roll('drum', B.burst, 6, 'snare2', 0.3, 1, 48);
  s.bassline('bass', bf, bf + 2, { pat: 'rrrrrrrrrrrrrrrr', base: 26, vel: 0.85 });
  s.bassline('chug', bf, bf + 1.5, { pat: 'rrrrrrrrrrrrrrrr', base: 38, vel: 0.62, len: 0.5, o: { mute: true } });
  s.pad('strings', bf, bf + 2, { lo: 52, hi: 76, vel: 0.6 });
  s.pad('choir', bf, bf + 2, { lo: 57, hi: 79, vel: 0.55, o: { vowel: 'ah' } });
  const climb = '5:.5 6:.5 7#:.5 ^1:.5 ^2:.5 ^3:.5 ^4:.5 ^5:.5 ^4:.5 ^5:.5 ^6:.5 ^7#:.5';
  s.mel('trumpet', bf, climb, { oct: 4, vel: 0.8 });
  s.mel('violins', bf, climb, { oct: 4, vel: 0.6 });
  s.mel('horn', bf, climb, { oct: 3, vel: 0.66 });
  s.stab('brass', bf, bf + 1.5, { pat: 'X.X.X.X.X.X.X.X.', step: 0.25, lo: 53, hi: 74, n: 3, vel: 0.6, len: 0.3 });
  // the rush: two beats of drums alone under one held high note, into the title
  s.add('trumpet', B.rush, 1.9, 81, 0.85, {});
  s.add('violins', B.rush, 1.9, 81, 0.6, {});
  s.roll('timp', B.rush, 2, 45, 0.5, 1, 16);
  ['wardrum', 'wardrum', 'tom1', 'tom1', 'tom2', 'tom2', 'tom3', 'tom3', 'taiko', 'wardrum', 'taiko', 'wardrum', 'taiko', 'taiko', 'taiko', 'taiko']
    .forEach((k, i) => s.hit(k, B.rush + i * 0.125, 0.7 + i * 0.02, { pan: -0.3 + i * 0.04 }));
  s.swellTo(B.title, 3, 0.9);

  // the title: the whole orchestra on the tonic, the hook once over it as a fanfare, and a last stroke that rings out
  const tf = bar(B.title);
  for (const beat of [B.title, B.tag]) {
    s.hit('taiko', beat, 1); s.hit('gong', beat, beat === B.title ? 0.9 : 0.7); s.hit('crash', beat, 1); s.hit('kick2', beat, 1);
    s.add('timp', beat, 1, 38, 1, {}); s.add('bell', beat, 4, 50, 0.7, { ring: 5 });
  }
  s.pad('brass', tf, tf + 2, { lo: 50, hi: 74, vel: 0.8, o: { sus: 0.9, r: 0.7, a: 0.03 } });
  s.pad('strings', tf, tf + 2, { lo: 50, hi: 77, vel: 0.66 });
  s.pad('organ', tf, tf + 2, { lo: 38, hi: 62, vel: 0.5, o: { reg: 'full', r: 0.8 } });
  s.pad('choir', tf, tf + 2, { lo: 57, hi: 79, vel: 0.7, o: { vowel: 'ah' } });
  s.add('organ', B.title, 7.8, 26, 0.6, { reg: 'pedal', r: 1 });
  s.mel('trumpet', tf, A[0], { oct: 4, vel: 0.84 });
  s.mel('horn', tf, A[0], { oct: 3, vel: 0.7 });
  s.mel('trumpet', tf + 1, '^1:3.8', { oct: 4, vel: 0.86 });
  s.mel('horn', tf + 1, '5:3.8', { oct: 4, vel: 0.7 });
  s.roll('timp', B.title + 1, 3, 38, 0.35, 0.9, 20);
  return s;
}

function wav(L, R, n) {
  const buf = Buffer.alloc(44 + n * 4);
  buf.write('RIFF', 0); buf.writeUInt32LE(36 + n * 4, 4); buf.write('WAVEfmt ', 8); buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20); buf.writeUInt16LE(2, 22); buf.writeUInt32LE(SR, 24); buf.writeUInt32LE(SR * 4, 28);
  buf.writeUInt16LE(4, 32); buf.writeUInt16LE(16, 34); buf.write('data', 36); buf.writeUInt32LE(n * 4, 40);
  for (let i = 0; i < n; i++) {
    buf.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(L[i] * 32767))), 44 + i * 4);
    buf.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(R[i] * 32767))), 46 + i * 4);
  }
  return buf;
}

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split('/').pop())) {
  const out = process.argv[2] ?? 'out/intro-rollcall/music.wav';
  const { L, R, N } = score().render();
  writeFileSync(out, wav(L, R, N));
  console.log(`${out}: ${(N / SR).toFixed(2)} s`);
}
