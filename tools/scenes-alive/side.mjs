// SCENES-ALIVE: the film as it was beside the film alive, from clip.mjs's two recordings (docs/notes/scenes-alive.md).
//   node tools/scenes-alive/side.mjs <still.mp4> <alive.mp4> <out.mp4>
// Each labelled at its foot ("Stills", "Alive"), cut to the shorter.
import { execFileSync } from 'node:child_process';
const [a, b, out] = process.argv.slice(2);
const font = '/usr/share/fonts/truetype/liberation/LiberationSerif-Bold.ttf';
const label = (t) => `drawtext=fontfile=${font}:text='${t}':fontsize=22:fontcolor=white:box=1:boxcolor=black@0.6:boxborderw=8:x=(w-tw)/2:y=46`;
execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', a, '-i', b, '-filter_complex', `[0]${label('Stills (now)')}[l];[1]${label('Alive (loops)')}[r];[l][r]hstack=shortest=1,format=yuv420p`, '-c:v', 'libx264', '-crf', '23', '-movflags', '+faststart', out]);
console.log('wrote', out);
