// STORE-CLIP (docs/notes/play-listing.md): the short upright clip cut from the takes `clip.mjs` filmed: each cut keeps the sound the game made in it, one
// piece of the game's battle music runs under the fights, and the game's own title, from the end of its intro film, closes it. 1080x1920, 30 frames
// a second, H.264 and AAC.
//
//   node tools/store-ready/clip-cut.mjs [out.mp4]
import { execFileSync } from 'node:child_process';
const DIR = 'out/store-clip', OUT = process.argv[2] ?? `${DIR}/clip.mp4`, INTRO = 'src/films/intro.mp4', MUSIC = 'src/audio/redo/battle.opus';
/** The cuts, in order: the take, from and to (s). */
const CUTS = [
  ['vaelkhar', 3.2, 4.5], // the sun is his eye
  ['vaelkhar', 5.3, 7.9], // he rises, and the host is dragged in
  ['vaelkhar', 9.4, 13.4], // the claw closes, and the blow lands on the board
  ['fight', 2.9, 5.9],
  ['ult', 0.4, 1.4],
  ['ult', 3.9, 5.4],
  ['askel', 7.9, 11.1],
  ['intro', 33.2, 36.4],
];
/** The music runs from the first of the fights, from this moment of its file (s), and fades out under the title. */
const FIRST = 3, MUSIC_AT = 0.1, FADE = 2.4;
const len = (c) => c[2] - c[1];
const start = (i) => CUTS.slice(0, i).reduce((n, c) => n + len(c), 0);
const total = start(CUTS.length);
const args = [], parts = [];
CUTS.forEach(([take, from], i) => {
  const d = len(CUTS[i]).toFixed(3);
  if (take === 'intro') args.push('-ss', String(from), '-t', d, '-i', INTRO, '-ss', String(from), '-t', d, '-i', INTRO);
  else args.push('-ss', String(from), '-t', d, '-i', `${DIR}/${take}.mp4`, '-ss', String(from), '-t', d, '-i', `${DIR}/${take}.wav`);
  parts.push(`[${i * 2}:v]fps=30,scale=1080:1920:flags=lanczos,setsar=1,format=yuv420p,setpts=PTS-STARTPTS[v${i}]`);
  // (a breath of a fade at each end, so that no cut clicks)
  parts.push(`[${i * 2 + 1}:a]aresample=48000,aformat=channel_layouts=stereo,asetpts=PTS-STARTPTS,apad,atrim=0:${d},afade=t=in:d=0.03,afade=t=out:st=${(len(CUTS[i]) - 0.06).toFixed(3)}:d=0.06[a${i}]`);
});
const at = start(FIRST), upTo = total - at - FADE;
args.push('-ss', String(MUSIC_AT), '-t', (upTo + FADE).toFixed(3), '-i', MUSIC);
parts.push(`[${CUTS.length * 2}:a]aresample=48000,aformat=channel_layouts=stereo,volume=0.9,afade=t=in:d=0.05,afade=t=out:st=${upTo.toFixed(3)}:d=${FADE},adelay=${Math.round(at * 1000)}:all=1[m]`);
parts.push(`${CUTS.map((_, i) => `[v${i}][a${i}]`).join('')}concat=n=${CUTS.length}:v=1:a=1[v][s]`);
parts.push(`[v]fade=t=out:st=${(total - 0.35).toFixed(3)}:d=0.35[vo]`);
parts.push(`[s][m]amix=inputs=2:normalize=0:duration=first,loudnorm=I=-15:TP=-1.5:LRA=11,aresample=48000,afade=t=out:st=${(total - 0.5).toFixed(3)}:d=0.5[ao]`);
execFileSync('ffmpeg', ['-loglevel', 'error', '-y', ...args, '-filter_complex', parts.join(';'), '-map', '[vo]', '-map', '[ao]', '-c:v', 'libx264', '-preset', 'slow', '-crf', '19', '-profile:v', 'high', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', OUT], { stdio: 'inherit' });
console.log(OUT, `${total.toFixed(1)} s`);
