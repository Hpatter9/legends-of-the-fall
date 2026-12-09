// MUSIC-REDO: makes each fetched candidate (music-source/candidates-src/, `fetch.mjs`) into what the game would play, for the listening
// page: a looping track's seamless loop (`loop.py`, from at most its first 200 seconds, so a ten-minute piece stays a small file), or
// a sting trimmed (and cut to half again its target length at most, faded), levelled to -18 LUFS with peaks under -1 dBTP as the game's
// music is (`tools/epic-music/loudness.mjs`), encoded to Opus at 32 kbps (an audition copy: a landed track is encoded at 40) into music-source/candidates/<id>.opus, with what was found in
// music-source/candidates.json. Nothing here touches the game: a candidate is landed by copying its source to music-source/<track>.<ext>
// and running `ingest.mjs <track>` (docs/notes/music-redo.md).
//
//   node tools/music-redo/candidates.mjs [candidate ids ...]

import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { level, meter, meterPhone, PEAK_MAX } from '../epic-music/loudness.mjs';

const root = new URL('../../', import.meta.url).pathname;
const SRC = `${root}music-source/candidates-src`;
const OUT = `${root}music-source/candidates`;
const TABLE = `${root}music-source/candidates.json`;
const SCRATCH = '/tmp/music-redo/candidates';
const KBPS = 32;
const MAX_SONG = 200;
const { candidates } = JSON.parse(readFileSync(`${root}music-source/sources.json`, 'utf8'));
const plan = Object.fromEntries(JSON.parse(readFileSync(`${root}src/render/musicPlan.json`, 'utf8')).tracks.map((t) => [t.id, t]));
const want = process.argv.slice(2);
mkdirSync(OUT, { recursive: true });
mkdirSync(SCRATCH, { recursive: true });
const table = existsSync(TABLE) ? JSON.parse(readFileSync(TABLE, 'utf8')) : {};

for (const c of candidates) {
  if (want.length && !want.includes(c.id)) continue;
  const src = existsSync(SRC) ? readdirSync(SRC).find((f) => f.startsWith(`${c.id}.`)) : null;
  if (!src) {
    console.log(`${c.id}: not fetched (node tools/music-redo/fetch.mjs ${c.id})`);
    continue;
  }
  const t = plan[c.track];
  // (its first four minutes, as a plain WAV)
  const head = `${SCRATCH}/${c.id}-head.wav`;
  execFileSync('ffmpeg', ['-y', '-v', 'error', '-i', `${SRC}/${src}`, '-t', String(MAX_SONG), '-ar', '48000', '-ac', '2', '-c:a', 'pcm_f32le', head]);
  const wav = `${SCRATCH}/${c.id}.wav`;
  const args = [`${root}tools/music-redo/loop.py`, head, wav, t.loop ? 'loop' : 'once', ...(t.loop ? [] : [String(Math.round(t.seconds * 1.5))])];
  let found;
  try {
    found = JSON.parse(execFileSync('python3', args, { encoding: 'utf8' }).trim().split('\n').pop());
  } catch (e) {
    console.log(`${c.id}: could not be made into a ${t.loop ? 'loop' : 'sting'}: ${String(e.message).split('\n')[0]}`);
    continue;
  }
  const dest = `${OUT}/${c.id}.opus`;
  let lv = level(wav, dest, KBPS);
  for (let k = 0; k < 5 && lv.after.tp > PEAK_MAX; k++) {
    const held = `${SCRATCH}/${c.id}-held.wav`;
    const lim = 10 ** ((meter(wav).tp - (lv.after.tp - PEAK_MAX + 1 + 2 * k)) / 20);
    execFileSync('ffmpeg', ['-y', '-v', 'error', '-i', wav, '-af', `alimiter=limit=${Math.min(1, lim).toFixed(4)}:level=disabled:latency=1:attack=2:release=80`, '-c:a', 'pcm_f32le', held]);
    lv = level(held, dest, KBPS);
  }
  const songSeconds = Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', `${SRC}/${src}`], { encoding: 'utf8' }));
  table[c.id] = {
    track: c.track, file: `${c.id}.opus`, loop: t.loop, start: found.start, seconds: found.seconds, bpm: found.bpm ?? null, match: found.match ?? null,
    phase: found.phase ?? null, seam: found.seam ?? null, song: +songSeconds.toFixed(1), lufs: +lv.after.lufs.toFixed(1), tp: +lv.after.tp.toFixed(1),
    phone: +meterPhone(dest).toFixed(1), bytes: statSync(dest).size,
  };
  const r = table[c.id];
  console.log(`${c.id.padEnd(10)} ${t.loop ? `loop ${r.start}s to ${r.seconds}s (${(r.seconds - r.start).toFixed(0)} s) of ${r.song}s, ${r.bpm} BPM, ends match ${r.match}, seam ${r.seam}` : `sting ${r.seconds}s of ${r.song}s`}  ${r.lufs} LUFS ${r.tp} dBTP  ${(r.bytes / 1024).toFixed(0)} KB  ${c.title} (${c.composer})`);
}
writeFileSync(TABLE, `${JSON.stringify(Object.fromEntries(Object.keys(table).sort().map((k) => [k, table[k]])), null, 1)}\n`);
