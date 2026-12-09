// MUSIC-REDO: the listening page for the new tracks, next to the built game so it reads the same audio/ files.
//
//   npm run web && node tools/music-redo/listen.mjs [port]        then open http://localhost:<port>/listen-music.html
//   node tools/music-redo/listen.mjs --shot <file.png>            (a screenshot, and no server left running)
//
// For each landed track (`src/render/redoManifest.ts`): play it from its start as the game does (the intro once, then the loop), hear its
// seam (the loop's last seconds running into its start again, then on, as the game plays them: the same Web Audio loop window), hear the
// end alone and the start alone, and the old track it replaces; with what the ingest found (the tempo, the loop, how well its two ends
// match, its loudness). A plan track still to land is listed as needed.
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';

const args = process.argv.slice(2);
const port = +(args.find((a) => /^\d+$/.test(a)) ?? 8795);
const shot = args.includes('--shot') ? args[args.indexOf('--shot') + 1] : null;
const ROOT = 'out/web';
if (!existsSync(`${ROOT}/audio`)) throw new Error('build the page first: npm run web');
const plan = JSON.parse(readFileSync('src/render/musicPlan.json', 'utf8'));
const redo = JSON.parse(/REDO_MANIFEST: Record<string, RedoEntry> = (\{[\s\S]*?\});\s*$/m.exec(readFileSync('src/render/redoManifest.ts', 'utf8'))?.[1] ?? '{}');
const old = Object.fromEntries([...readFileSync('src/render/epicManifest.ts', 'utf8').matchAll(/^\s+(\w+): \{ file: '([^']+)'/gm)].map((m) => [m[1], m[2]]));
const report = existsSync('tools/music-redo/ingested.json') ? JSON.parse(readFileSync('tools/music-redo/ingested.json', 'utf8')) : {};
const data = { tracks: plan.tracks.map((t) => ({ id: t.id, title: t.title, loop: t.loop, replaces: t.replaces, entry: redo[t.id] ?? null, found: report[t.id] ?? null, old: old[t.replaces[0]] ?? null })) };

writeFileSync(`${ROOT}/listen-music.html`, `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Music Listening</title>
<style>
:root { --bg: #16121a; --fg: #efe6d6; --dim: #a99e8c; --line: #3a3140; --gold: #d9b36a; --ok: #8fd18f; --warn: #e6a96a; }
@media (prefers-color-scheme: light) { :root { --bg: #f6f1e7; --fg: #2a2128; --dim: #6c6258; --line: #d8cdbc; --gold: #8a6420; --ok: #2f7a2f; --warn: #a0521a; } }
body { margin: 0; padding: 16px; background: var(--bg); color: var(--fg); font: 14px/1.4 system-ui, sans-serif; }
h1 { font-size: 20px; margin: 0 0 6px; color: var(--gold); } header p { color: var(--dim); margin: 0 0 14px; max-width: 70ch; }
.track { border-top: 1px solid var(--line); padding: 10px 0; display: grid; gap: 6px; }
.track h2 { font-size: 15px; margin: 0; } .track h2 small { color: var(--dim); font-weight: 400; }
.facts { color: var(--dim); font-size: 12px; font-variant-numeric: tabular-nums; } .facts b { color: var(--fg); font-weight: 600; }
.good { color: var(--ok); } .warn { color: var(--warn); } .need { color: var(--dim); font-style: italic; }
button { font: inherit; padding: 4px 10px; margin: 0 4px 4px 0; border-radius: 6px; border: 1px solid var(--line); background: transparent; color: var(--fg); cursor: pointer; }
button.seam { border-color: var(--gold); color: var(--gold); } button:disabled { opacity: 0.4; cursor: default; }
#now { position: sticky; top: 0; background: var(--bg); padding: 6px 0; color: var(--gold); min-height: 1.4em; }
</style>
<header><h1>Music listening</h1><p>Each new track as the game plays it. <b>Seam</b> plays the loop's last six seconds running into its start again,
through the same Web Audio loop window the game uses: listen for a click, a jump in the beat, or a change of chord. <b>Old</b> is the track it replaces.</p></header>
<div id="now"></div><button id="stop">Stop</button>
<main id="list"></main>
<script>
const DATA = ${JSON.stringify(data)};
const LEAD = 0.1;
const ac = new AudioContext();
const bufs = {};
let src = null;
const now = document.getElementById('now');
const load = async (file) => bufs[file] ??= ac.decodeAudioData(await (await fetch('audio/' + file)).arrayBuffer());
const stop = () => { try { src?.stop(); } catch {} src = null; now.textContent = ''; };
document.getElementById('stop').onclick = stop;
async function play(file, o, label) {
  stop();
  await ac.resume();
  const b = await load(file);
  const s = ac.createBufferSource();
  s.buffer = b;
  if (o.loop) { s.loop = true; s.loopStart = o.loop[0]; s.loopEnd = o.loop[1]; }
  s.connect(ac.destination);
  s.start(0, o.from ?? 0);
  if (o.dur) s.stop(ac.currentTime + o.dur);
  src = s;
  now.textContent = '▶ ' + label;
}
const list = document.getElementById('list');
for (const t of DATA.tracks) {
  const d = document.createElement('section');
  d.className = 'track';
  const e = t.entry, f = t.found;
  const h = document.createElement('h2');
  h.innerHTML = t.title + ' <small>' + t.id + ' · ' + (t.loop ? 'loop' : 'once') + ' · plays for ' + t.replaces.join(', ') + '</small>';
  d.append(h);
  const facts = document.createElement('div');
  facts.className = 'facts';
  if (!e) facts.innerHTML = '<span class="need">Not landed yet: the old track plays.</span>';
  else {
    const parts = ['<b>' + e.lufs + '</b> LUFS', '<b>' + e.tp + '</b> dBTP', 'phone <b>' + e.phone + '</b>', (e.bytes / 1024).toFixed(0) + ' KB'];
    if (e.loop) parts.unshift('loop <b>' + e.start + ' s</b> to <b>' + e.seconds + ' s</b> (' + (e.seconds - e.start).toFixed(1) + ' s)' + (f ? ' of a ' + f.song + ' s take' : ''));
    else parts.unshift('<b>' + e.seconds + ' s</b>');
    if (f && e.loop) parts.push(f.bpm + ' BPM', 'ends match <b class="' + (f.match > 0.8 ? 'good' : 'warn') + '">' + f.match + '</b>', 'waveforms <b class="' + (f.phase > 0.8 ? 'good' : 'warn') + '">' + f.phase + '</b>', 'seam step <b class="' + (f.seam < 0.05 ? 'good' : 'warn') + '">' + f.seam + '</b>');
    if (f) parts.push('from ' + f.source + ', ' + f.at);
    facts.innerHTML = parts.join(' · ');
  }
  d.append(facts);
  const row = document.createElement('div');
  const btn = (label, cls, fn) => { const b = document.createElement('button'); b.textContent = label; if (cls) b.className = cls; b.disabled = !fn; if (fn) b.onclick = fn; row.append(b); };
  if (e && e.loop) {
    const win = [LEAD + e.start, LEAD + e.seconds];
    btn('Play', '', () => play(e.file, { from: LEAD, loop: win }, t.title + ', from its start'));
    btn('Seam', 'seam', () => play(e.file, { from: win[1] - 6, loop: win, dur: 14 }, t.title + ': the loop\\'s end into its start'));
    btn('End alone', '', () => play(e.file, { from: win[1] - 6, dur: 6 }, t.title + ': the loop\\'s last six seconds'));
    btn('Start alone', '', () => play(e.file, { from: win[0], dur: 6 }, t.title + ': the loop\\'s first six seconds'));
  } else if (e) btn('Play', '', () => play(e.file, {}, t.title));
  else btn('Play', '', null);
  btn('Old', '', t.old ? () => play(t.old, { from: LEAD }, 'the old ' + t.replaces[0]) : null);
  d.append(row);
  list.append(d);
}
</script>`);

const types = { html: 'text/html', js: 'text/javascript', opus: 'audio/ogg', json: 'application/json' };
const srv = createServer((q, r) => {
  const p = `${ROOT}/` + decodeURIComponent(q.url.split('?')[0].slice(1) || 'listen-music.html');
  if (!existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': types[p.split('.').pop()] ?? 'application/octet-stream' });
  r.end(readFileSync(p));
}).listen(port);
console.log(`http://localhost:${port}/listen-music.html  (${Object.keys(redo).length} of ${plan.tracks.length} tracks landed)`);
if (shot) {
  const { chromium } = createRequire('/opt/node-tools/node_modules/')('playwright');
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const page = await browser.newPage({ viewport: { width: 900, height: 900 } });
  await page.goto(`http://localhost:${port}/listen-music.html`);
  await page.waitForTimeout(500);
  await page.screenshot({ path: shot, fullPage: true });
  await browser.close();
  srv.close();
}
