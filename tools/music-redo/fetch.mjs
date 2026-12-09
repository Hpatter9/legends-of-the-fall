// MUSIC-REDO: downloads the candidates listed in music-source/sources.json into music-source/candidates-src/ (kept out of git: the
// sources are large; this fetches them again). Each OpenGameArt page is read again first and its licence checked: CC0, CC-BY 3.0/4.0
// or OGA-BY 3.0 only (never NC, ND, SA or GPL); a page whose licence no longer says so is skipped and reported. A zip's largest audio
// file is taken. Kevin MacLeod's pieces come from incompetech.com, all CC-BY 4.0.
//
//   node tools/music-redo/fetch.mjs [candidate ids ...]        (e.g. camp-1 battle-2; none: every candidate not yet fetched)

import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, renameSync, rmSync, statSync } from 'node:fs';
import { readFileSync } from 'node:fs';

const root = new URL('../../', import.meta.url).pathname;
const DIR = `${root}music-source/candidates-src`;
const { candidates } = JSON.parse(readFileSync(`${root}music-source/sources.json`, 'utf8'));
const want = process.argv.slice(2);
const ALLOWED = ['CC0', 'CC-BY 3.0', 'CC-BY 4.0', 'OGA-BY 3.0'];
const UA = 'Mozilla/5.0 (game music licence check)';
mkdirSync(DIR, { recursive: true });

const curl = (url, out) => execFileSync('curl', ['-s', '-L', '--fail', '--max-time', '300', '-A', UA, ...(out ? ['-o', out] : []), url], { encoding: out ? undefined : 'utf8', maxBuffer: 64 << 20 });
const have = (id) => readdirSync(DIR).find((f) => f.startsWith(`${id}.`));

let got = 0;
for (const c of candidates) {
  if (want.length && !want.includes(c.id)) continue;
  if (!want.length && have(c.id)) continue;
  if (c.site === 'OpenGameArt') {
    const page = curl(c.url);
    const lic = [...page.matchAll(/class=['"]license-name['"][^>]*>([^<]+)</g)].map((m) => m[1].trim());
    if (!lic.includes(c.licence) || !lic.some((l) => ALLOWED.includes(l))) {
      console.log(`${c.id}: the page's licence is now ${lic.join(', ') || 'unreadable'}: skipped`);
      continue;
    }
  }
  const ext = decodeURIComponent(c.file).split('.').pop().toLowerCase();
  const out = `${DIR}/${c.id}.${ext}`;
  curl(c.file, out);
  if (ext === 'zip') {
    // (a zip: its largest audio file is the candidate)
    const tmp = `${DIR}/${c.id}-zip`;
    rmSync(tmp, { recursive: true, force: true });
    execFileSync('unzip', ['-q', '-o', out, '-d', tmp]);
    const walk = (d) => readdirSync(d).flatMap((f) => (statSync(`${d}/${f}`).isDirectory() ? walk(`${d}/${f}`) : [`${d}/${f}`]));
    const audio = walk(tmp).filter((f) => /\.(wav|ogg|mp3|flac)$/i.test(f)).sort((a, b) => statSync(b).size - statSync(a).size)[0];
    if (!audio) throw new Error(`${c.id}: no audio in the zip`);
    renameSync(audio, `${DIR}/${c.id}.${audio.split('.').pop().toLowerCase()}`);
    rmSync(tmp, { recursive: true, force: true });
    rmSync(out);
  }
  got++;
  console.log(`${c.id.padEnd(10)} ${c.title} (${c.composer}, ${c.licence})`);
}
console.log(`${got} fetched into music-source/candidates-src/`);
