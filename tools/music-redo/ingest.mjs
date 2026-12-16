// MUSIC-REDO (docs/notes/music-redo.md): takes the new score's chosen tracks from music-source/ into the game.
//
//   node tools/music-redo/ingest.mjs [id ...] [--src DIR] [--kbps N] [--dry]
//
// For each file music-source/<id>.<wav|mp3|flac|m4a|ogg> whose <id> is a track of the plan (`src/render/musicPlan.json`; `docs/music-needed.md`):
//   1. `loop.py` beside this: a looping track gets a seamless loop found in it (a whole number of bars after its intro, before its
//      ending, its seam crossfaded and lined up to the sample); a once track (a sting) has the silence around it trimmed;
//   2. levelled to the music's one target, -18 LUFS integrated with true peaks under -1 dBTP, as `tools/epic-music/level.mjs` does
//      (its `loudness.mjs`), and encoded to Opus at KBPS (40 kbps: about 0.3 MB a minute, well enough for a phone's speaker and
//      earbuds) into src/audio/redo/<id>.opus, which `build.mjs` serves as audio/redo/<id>.opus and lists in the service worker;
//   3. measured on a phone's speaker too, and written with its loop into `src/render/redoManifest.ts`: from then on the track plays
//      for every old id it replaces (`musicRedo.ts`), and the old file no longer does;
//   4. `docs/music-needed.md` is written again with the track marked landed, and `tools/music-redo/ingested.json` keeps what was found
//      (the tempo, the loop, how well its two ends match) for the listening page (`listen.mjs`).
// --dry does the work into the scratch folder and changes nothing in the game. With no ids, every file in the folder.

import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { level, meter, meterPhone, PEAK_MAX } from '../epic-music/loudness.mjs';

const root = new URL('../../', import.meta.url).pathname;
const args = process.argv.slice(2);
const opt = (name, d) => (args.includes(name) ? args[args.indexOf(name) + 1] : d);
const SRC = opt('--src', `${root}music-source`);
const KBPS = Number(opt('--kbps', 40));
const DRY = args.includes('--dry');
const ids = args.filter((a, i) => !a.startsWith('--') && !['--src', '--kbps'].includes(args[i - 1]));
const SCRATCH = '/tmp/music-redo';
const DEST = DRY ? `${SCRATCH}/redo` : `${root}src/audio/redo`;
const MANIFEST = `${root}src/render/redoManifest.ts`;
const REPORT = `${root}tools/music-redo/ingested.json`;
const plan = JSON.parse(readFileSync(`${root}src/render/musicPlan.json`, 'utf8'));
const { candidates } = JSON.parse(readFileSync(`${root}music-source/sources.json`, 'utf8'));
/** Which candidate each track's source in music-source/ is (`music-source/picks.json`: track to candidate id). */
const picks = existsSync(`${root}music-source/picks.json`) ? JSON.parse(readFileSync(`${root}music-source/picks.json`, 'utf8')).picks : {};
const MAX_SONG = 200;
const byId = Object.fromEntries(plan.tracks.map((t) => [t.id, t]));
mkdirSync(SCRATCH, { recursive: true });
mkdirSync(DEST, { recursive: true });

/** The landed entries the manifest holds now (its one JSON literal). */
export function readManifest(path = MANIFEST) {
  const s = readFileSync(path, 'utf8');
  const m = /REDO_MANIFEST: Record<string, RedoEntry> = (\{[\s\S]*?\});\s*$/m.exec(s);
  return m ? JSON.parse(m[1]) : {};
}

export function writeManifest(entries, path = MANIFEST) {
  const sorted = Object.fromEntries(Object.keys(entries).sort().map((k) => [k, entries[k]]));
  const head = readFileSync(path, 'utf8').split('export const REDO_MANIFEST')[0];
  writeFileSync(path, `${head}export const REDO_MANIFEST: Record<string, RedoEntry> = ${JSON.stringify(sorted, null, 2)};\n`);
}

const EXT = /\.(wav|mp3|flac|m4a|ogg|aif|aiff)$/i;
if (!existsSync(SRC)) {
  console.log(`no ${SRC}: nothing to take in`);
  process.exit(0);
}
const files = readdirSync(SRC).filter((f) => EXT.test(f)).filter((f) => !ids.length || ids.includes(f.replace(EXT, '')));
const entries = DRY ? {} : readManifest();
const report = existsSync(REPORT) ? JSON.parse(readFileSync(REPORT, 'utf8')) : {};
let done = 0;
for (const f of files) {
  const id = f.replace(EXT, '');
  const t = byId[id];
  if (!t) {
    console.log(`${f}: not a track of the plan (the names are in docs/music-needed.md): skipped`);
    continue;
  }
  // (the candidate it came from (music-source/picks.json), and how it plays: a piece too short to loop plays whole and repeats; a piece
  //  its composer made as a seamless loop plays whole as made)
  const pick = picks[id] ? candidates.find((c) => c.id === picks[id]) : null;
  const how = !t.loop ? 'once' : pick?.play === 'whole' || pick?.play === 'native' ? pick.play : 'loop';
  // (made as the candidate was made for the listening page (`candidates.mjs`), so what lands is what was chosen: a loop from at most
  //  the source's first MAX_SONG seconds, a sting cut to half again its length at most)
  const head = `${SCRATCH}/${id}-head.wav`;
  execFileSync('ffmpeg', ['-y', '-v', 'error', '-i', `${SRC}/${f}`, ...(how === 'loop' ? ['-t', String(MAX_SONG)] : []), '-ar', '48000', '-ac', '2', '-c:a', 'pcm_f32le', head]);
  const wav = `${SCRATCH}/${id}.wav`;
  const found = JSON.parse(execFileSync('python3', [`${root}tools/music-redo/loop.py`, head, wav, how, ...(how === 'once' ? [String(Math.round(t.seconds * 1.5))] : [])], { encoding: 'utf8' }).trim().split('\n').pop());
  const dest = `${DEST}/${id}.opus`;
  // (levelled as the old music is; a track whose encoded peaks still stand over -1 dBTP (Opus overshoots a bright, peaky master) has its
  //  own peaks held down first, by as much as they stood over and a little more, and is levelled again: its loudness is unchanged)
  let lv = level(wav, dest, KBPS);
  for (let k = 0; k < 5 && lv.after.tp > PEAK_MAX; k++) {
    const over = lv.after.tp - PEAK_MAX + 1 + 2 * k;
    const held = `${SCRATCH}/${id}-held.wav`;
    const lim = 10 ** ((meter(wav).tp - over) / 20);
    execFileSync('ffmpeg', ['-y', '-v', 'error', '-i', wav, '-af', `alimiter=limit=${Math.min(1, lim).toFixed(4)}:level=disabled:latency=1:attack=2:release=80`, '-c:a', 'pcm_f32le', held]);
    lv = level(held, dest, KBPS);
  }
  if (lv.after.tp > PEAK_MAX) console.log(`${id}: its peaks stand at ${lv.after.tp} dBTP, over ${PEAK_MAX}: listen before shipping`);
  const phone = meterPhone(dest);
  const e = { file: `redo/${id}.opus`, loop: t.loop, seconds: found.seconds, start: found.start, bytes: statSync(dest).size, replaces: t.replaces, lufs: +lv.after.lufs.toFixed(1), tp: +lv.after.tp.toFixed(1), phone: +phone.toFixed(1) };
  entries[id] = e;
  report[id] = { source: f, ...(pick ? { candidate: pick.id, title: pick.title, composer: pick.composer, licence: pick.licence } : {}), ...found, kbps: KBPS, gain: lv.gain, limited: lv.limited, at: new Date().toISOString().slice(0, 10) };
  done++;
  console.log(`${id.padEnd(9)} ${how === 'loop' ? `loop ${found.start}s to ${found.seconds}s of ${found.song}s, ${found.bpm} BPM, match ${found.match}, seam ${found.seam}` : how === 'whole' || how === 'native' ? `${how}, ${found.seconds}s, repeating, seam ${found.seam}` : `once, ${found.seconds}s`}  ${e.lufs} LUFS ${e.tp} dBTP  ${(e.bytes / 1024).toFixed(0)} KB  -> plays for ${t.replaces.join(', ')}`);
}
if (!DRY && done) {
  writeManifest(entries);
  writeFileSync(REPORT, `${JSON.stringify(report, null, 1)}\n`);
  execFileSync('node', [`${root}tools/music-redo/doc.mjs`], { stdio: 'inherit' });
}
console.log(DRY ? `${done} taken in, into ${DEST} (dry: the game is unchanged)` : `${done} taken in. Next: npm run web, then node tools/music-redo/listen.mjs to hear each seam.`);
