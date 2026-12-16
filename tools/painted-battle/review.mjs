// node tools/painted-battle/review.mjs /absolute/path/to/the/comparisons
// Rewrap the existing comparisons on a common clock. Preserve both 30 fps and 24 fps frames.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

// Each short magic scene includes 26 live frames and a 24-frame replay at half speed.
const magicSeconds = (26 + 24 * 2) / 24;
const parts = [
  ['Battle-Effects', 'Meteor Swarm and Critical Strike'],
  ['Painted-Magic-Revised', 'Chain Lightning, Frost Nova, Heal and Hex', [4 * magicSeconds, 'Smite, Venom Fang and Fire Wizard']],
  ['Six-Spells', 'Sunbeam, Light Lance, Poison Cloud, Wall of Fire, Shield and Bulwark'],
  ['Ice-and-Bone', 'Ice Wall and Bone Wall'],
  ['Resurrect-and-Raise-Dead', 'Resurrect and Raise Dead'],
  ['Blink-and-Mirage', 'Blink and Mirage'],
  ['Earthquake-and-Gale', 'Earthquake and Gale'],
  ['Royal-Variants', 'Meteor and Meteor Shower', [7.25, 'Renewal, Deep Freeze, Shatter and Thunderclap']],
  ['Royal-and-Hero-Effects', 'Drain Life and Charm', [11, 'Thorn Snare and Foresight'],
    [22, 'Haste, Rally and Battle Cry'], [38.5, 'Cleanse and Call the Wolves'],
    [49.5, 'Call Lightning'], [56.5, 'Spirit Guardians']],
];
const root = resolve(process.argv[2] ?? 'out');
const temp = mkdtempSync(join(tmpdir(), 'painted-review-'));
const ffmpeg = args => execFileSync('ffmpeg', ['-nostdin', '-v', 'error', '-xerror', '-y', ...args], { cwd: temp });
const clock = 120000;
const inputs = [], chapters = [];
let time = 0;
for (const [name, title, ...extra] of parts) {
  const file = join(root, name + '.mp4');
  const info = JSON.parse(execFileSync('ffprobe', ['-v', 'error', '-show_streams', '-of', 'json', file])).streams[0];
  if (info.width !== 1280 || info.height !== 812 || info.codec_name !== 'h264') throw Error('Unexpected format for ' + name);
  const part = inputs.length + '.mp4';
  ffmpeg(['-i', file, '-map', '0:v', '-c', 'copy', '-video_track_timescale', String(clock), part]);
  inputs.push("file '" + part + "'");
  for (const [offset, text] of [[0, title], ...extra]) chapters.push([time + offset * clock, text]);
  time += Math.round(Number(info.duration) * clock);
}
const tags = chapters.map(([start, title], i) => {
  const end = chapters[i + 1]?.[0] ?? time;
  if (start >= end) throw Error('Invalid chapter ' + title);
  return '[CHAPTER]\nTIMEBASE=1/' + clock + '\nSTART=' + start + '\nEND=' + end + '\ntitle=' + title;
});
writeFileSync(join(temp, 'chapters'), [';FFMETADATA1', 'title=Battle effects | Original and hand-painted', ...tags].join('\n'));
writeFileSync(join(temp, 'list'), inputs.join('\n'));
ffmpeg(['-f', 'concat', '-safe', '0', '-i', 'list', '-i', 'chapters', '-map', '0:v', '-map_metadata', '1',
  '-map_chapters', '1', '-c', 'copy', '-movflags', '+faststart', join(root, 'Battle-Effects-Review.mp4')]);
