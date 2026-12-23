// SHADOW-SCENES: every scripted scene looked over: node tools/shadow-scenes/audit.mjs [web dir] [out dir] [--kind=bond,awaken] [--from=0] [--n=40] [--w=360]
//   [--port=8871] [--every] (a still of each view; without it, one a film; --still=1.0@0.92: that shot, line and time of each)
// Each film is played, made whole, and stopped at each line three times (early, midway, late: the views a line is seen from); those walking on or off are let be. Checked at each: everybody
// wanted is there; nobody on the stage stands over another; a figure the picture is on is not off its edge, nor its head cut by the top; the words are
// inside their place, clear of the picture's foot and of the bottom; it is the shadow play still, and nothing faulted. Writes a line for each fault and
// a sheet of stills for the eye.
import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { arg, begin, has, launch, open, serve } from './lib.mjs';
const [root = 'out/web', out = 'out/shadow-scenes/audit'] = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const w = Number(arg('w', 360));
const port = Number(arg('port', 8871));
mkdirSync(out, { recursive: true });
mkdirSync('out/shadow-scenes', { recursive: true });
const bundle = `out/shadow-scenes/all-${port}.cjs`;
execFileSync('npx', ['esbuild', 'tools/shadow-scenes/all.ts', '--bundle', '--platform=node', `--outfile=${bundle}`, '--log-level=error', '--loader:.png=empty', '--loader:.webp=empty']);
let films = JSON.parse(execFileSync('node', [bundle], { maxBuffer: 1 << 28 }).toString());
const kinds = arg('kind', '');
const kindOf = (id) => id.split(/[:-]/)[0];
if (has('list')) {
  const n = {};
  for (const f of films) n[kindOf(f.id)] = (n[kindOf(f.id)] ?? 0) + 1;
  console.log(films.length, JSON.stringify(n));
  process.exit(0);
}
if (kinds) films = films.filter((f) => kinds.split(',').some((k) => kindOf(f.id) === k || f.id === k));
films = films.slice(Number(arg('from', 0)), Number(arg('from', 0)) + Number(arg('n', 1e9)));
const srv = await serve(root, port);
const browser = await launch();
const page = await open(browser, port, w);
const faults = [];
const shots = [];
let views = 0;
for (const f of films) {
  const bad = (where, what) => faults.push(`${f.id} ${where}: ${what}`);
  page.faults.length = 0;
  await begin(page, f.play);
  // (its clock is held at once, so that a short film is not over before it has been looked at)
  await page.waitForFunction(() => (window.__game.scenes.run ? (window.__game.scenes.seek(0, 0, 0.01), true) : false), null, { timeout: 20000 }).catch(() => {});
  const whole = await page.waitForFunction(() => window.__game.scenes.run?.shadow?.whole || window.__over, null, { timeout: 60000 }).then(() => true, () => false);
  if (!whole) { bad('-', 'not all made in a minute'); continue; }
  // (each line's length is the player's own: a view is taken as it begins, midway and before it ends)
  const lens = await page.evaluate(() => { const r = window.__game.scenes.run; return r ? r.lengths() : null; });
  if (!lens) { bad('-', 'over before it was looked at'); continue; }
  let kept = 0;
  for (let i = 0; i < lens.length; i++)
    for (let b = 0; b < lens[i].length; b++)
      for (const at of [0.35, 0.62, 0.92]) {
        const t = Math.min(lens[i][b] - 0.05, Math.max(0.6, lens[i][b] * at));
        await page.evaluate((a) => window.__game.scenes.seek(...a), [i, b, t]);
        await page.evaluate(() => new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(ok)))));
        views++;
        const r = await page.evaluate(() => {
          const run = window.__game.scenes.run;
          const st = run?.shadow;
          if (!st) return null;
          const box = (q) => { const e = document.querySelector(q); if (!e || e.hidden || getComputedStyle(e).opacity === '0' || !e.textContent) return null; const b = e.getBoundingClientRect(); return [b.left, b.top, b.right, b.bottom].map(Math.round); };
          return { seen: st.seen.map((s) => ({ ...s })), missing: [...st.missing], text: box('.pcText'), name: box('.pcName:not([hidden])'), cap: box('.pcCap'), title: box('.pcTitle'), h: innerHeight, w: innerWidth, sh: st.gl.sh };
        });
        const where = `shot ${i} line ${b} at ${t.toFixed(1)} s`;
        if (!r) { bad(where, 'FELL BACK to the painted panels'); break; }
        if (r.missing.length) bad(where, `missing ${r.missing.join(', ')}`);
        const on = r.seen.filter((s) => s.how === 'stage' && !s.moving && s.x1 > 0 && s.x0 < 720).sort((a, c) => a.x0 + a.x1 - c.x0 - c.x1);
        for (let k = 1; k < on.length; k++) { const over = on[k - 1].x1 - on[k].x0; if (over > 12) bad(where, `${on[k - 1].who} and ${on[k].who} overlap by ${Math.round(over)}`); }
        const close = r.seen.filter((s) => s.how === 'close');
        for (const s of [...on, ...close]) {
          const room = s.how === 'close' ? 0.6 : 0.18;
          const cut = (Math.max(0, -s.x0) + Math.max(0, s.x1 - 720)) / (s.x1 - s.x0);
          if (cut > room) bad(where, `${s.who} (${s.how}) is ${Math.round(cut * 100)}% off the edge`);
          if (s.top < 0) bad(where, `${s.who} (${s.how}) is cut by the top`);
        }
        const foot = r.h * 0.7;
        if (r.text) {
          if (r.text[3] > r.h - 20) bad(where, `the words run ${r.text[3] - r.h + 20} px too low`);
          if ((r.name ?? r.text)[1] < foot) bad(where, 'the words stand on the picture');
          for (const [n, q] of [['title', r.title], ['caption', r.cap]]) if (q && q[3] > (r.name ?? r.text)[1] + 2 && q[1] < r.text[3]) bad(where, `the ${n} lies on the words`);
        }
        if (r.title && r.cap && r.title[1] < r.cap[3] && r.cap[1] < r.title[3]) bad(where, 'the title lies on the caption');
        for (const [n, q] of [['title', r.title], ['words', r.text]]) if (q && (q[0] < 0 || q[2] > r.w)) bad(where, `the ${n} run off the side`);
        if (has('every') || (arg('still') === `${i}.${b}@${at}`) || (!arg('still') && (at === 0.62 && kept < 1 && i > 0) || (lens.length === 1 && at === 0.92 && kept < 1))) {
          kept++;
          const file = `${out}/${String(shots.length).padStart(4, '0')}-${port}.png`;
          await page.screenshot({ path: file });
          shots.push([file, `${f.id} ${i}.${b}`]);
        }
      }
  for (const e of page.faults) bad('-', `fault: ${e}`);
}
writeFileSync(`${out}/faults-${port}.txt`, faults.join('\n') + '\n');
writeFileSync(`${out}/stills-${port}.json`, JSON.stringify(shots));
console.log(`${films.length} films, ${views} views, ${faults.length} faults`);
await browser.close();
srv.close();
process.exit(0);
