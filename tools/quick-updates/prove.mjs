// QUICK-UPDATES (docs/notes/quick-updates.md): the proofs, on the built game in a real browser opened as an installed app is. The server
// counts every file it sends, so each proof says how many files and megabytes an install or an update fetched.
//
//   npm run web && node tools/quick-updates/prove.mjs [upgrade] [cut-upgrade] [ten] [cut-install] [cut-update] [progress]      (all when none is named)
//       NEW=out/web        the game with the new worker
//       MAIN=out/main-web  the game as players have it today (main built as it is: a worktree of main, `node build.mjs --out …`)
//
//       PAGES=1            the files served as GitHub Pages does (max-age=600, ETag and 304, gzip), and the megabytes sent told zipped
//
//   upgrade      today's worker and its cache, then the new worker: what it fetched, the game starting, the save whole, every file of
//                the list given with the server stopped, the old cache gone
//   cut-upgrade  that upgrade cut off half way and finished at the next start, under today's worker, which clears caches it does not know
//   ten          an update that changes ten files: fetched by today's worker (MAIN), and by the new one (NEW)
//   cut-install  a first install cut off part of the way, then finished at the next start: only the rest fetched
//   cut-update   an update of 400 changed files cut off half way: the version before still whole and playing with the server stopped;
//                then finished: only the rest fetched
//   progress     the line on Settings' Updates page as an update comes down a slow line
// (a run in progress through an update is `node tools/fix-first-hour/offline.mjs --only-update`)
// Each proof fails the tool (exit 1) with what went wrong.
import { createRequire } from 'node:module';
import { createHash } from 'node:crypto';
import { createServer } from 'node:http';
import { gzipSync } from 'node:zlib';
import { existsSync, mkdirSync, readFileSync, rmSync, statSync } from 'node:fs';
import { chromiumPath } from '../lib/browser.mjs';
import { settled } from '../lib/settledSave.mjs';
import { listedFiles } from '../fix-first-hour/list.mjs';
const { chromium } = createRequire(existsSync('/opt/node-tools/node_modules/playwright') ? '/opt/node-tools/node_modules/' : import.meta.url)('playwright');

const NEW = process.env.NEW ?? 'out/web';
const MAIN = process.env.MAIN ?? 'out/main-web';
const OUT = process.env.OUT ?? 'out/quick-updates';
const PORT = Number(process.env.PORT ?? 8741);
const base = `http://localhost:${PORT}/`;
const which = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const wanted = (name) => !which.length || which.includes(name);
mkdirSync(OUT, { recursive: true });
/** PAGES=1: the files served with GitHub Pages' headers. */
const PAGES = process.env.PAGES === '1';
const PAGES_DATE = new Date().toUTCString();
const zips = new Map();
const zipped = (tag, body) => { if (!zips.has(tag)) zips.set(tag, gzipSync(body)); return zips.get(tag); };
let failed = false;
const fail = (what) => { failed = true; console.log(`   FAIL ${what}`); };
const mb = (n) => `${(n / 1048576).toFixed(1)} MB`;
const hashOf = (buf) => createHash('sha256').update(buf).digest('hex').slice(0, 16);

/* ------------------------------------------------------------------ the server: a folder, or a version made of one */

const types = { html: 'text/html', js: 'text/javascript', png: 'image/png', webp: 'image/webp', woff2: 'font/woff2', json: 'application/json', webmanifest: 'application/manifest+json', ogg: 'audio/ogg', opus: 'audio/ogg', mp4: 'video/mp4', css: 'text/css' };
/** `state.root`: the folder served. `state.over`: files served in place of the folder's (path -> Buffer). `state.left`: how many more
 *  files are sent before the connection drops (every request after it is cut). `state.sent`: what has been sent since it was last emptied. */
function serve() {
  const state = { root: NEW, over: new Map(), left: Infinity, sent: [], bytes: 0, wire: 0, same: 0, rate: 0 };
  /** The body sent, at `state.rate` bytes a second when one is set. */
  const send = (r, body) => {
    if (!state.rate) return r.end(body);
    let at = 0;
    const step = () => { if (r.destroyed) return; const n = Math.max(1, Math.round(state.rate / 20)); r.write(body.subarray(at, at + n)); at += n; if (at < body.length) setTimeout(step, 50); else r.end(); };
    step();
  };
  const srv = createServer((q, r) => {
    const name = decodeURIComponent(q.url.split('?')[0]).slice(1) || 'index.html';
    if (state.left <= 0) return void q.socket.destroy();
    const body = state.over.get(name) ?? (existsSync(`${state.root}/${name}`) && !statSync(`${state.root}/${name}`).isDirectory() ? readFileSync(`${state.root}/${name}`) : null);
    if (!body) { r.writeHead(404); return r.end(); }
    state.left--;
    if (name !== 'sw.js') { state.sent.push(name); state.bytes += body.length; }
    const type = types[name.split('.').pop()] ?? 'application/octet-stream';
    if (!PAGES) { r.writeHead(200, { 'content-type': type, 'content-length': body.length, 'cache-control': 'no-cache' }); return send(r, body); }
    // (as GitHub Pages serves a file: kept by the browser ten minutes, named by an ETag, a 304 for one it has, text sent gzipped)
    const head = { 'content-type': /text|json/.test(type) ? `${type}; charset=utf-8` : type, 'cache-control': 'max-age=600', etag: `"${hashOf(body)}"`, 'last-modified': PAGES_DATE, vary: 'Accept-Encoding', 'access-control-allow-origin': '*', 'accept-ranges': 'bytes' };
    if (q.headers['if-none-match']?.includes(head.etag)) { state.same++; r.writeHead(304, head); return r.end(); }
    const zip = /text|json/.test(type) && /gzip/.test(q.headers['accept-encoding'] ?? '');
    const out = zip ? zipped(head.etag, body) : body;
    state.wire += out.length;
    r.writeHead(200, { ...head, ...(zip ? { 'content-encoding': 'gzip' } : {}), 'content-length': out.length });
    send(r, out);
  }).listen(PORT);
  srv.state = state;
  return srv;
}
const reset = (server) => { server.state.sent = []; server.state.bytes = 0; server.state.wire = 0; server.state.same = 0; };

/** A next version of the game in `root`: another name, and `n` files changed (the code, and pictures after it; a few bytes added to
 *  each, which no decoder minds). For the new worker the changed files' hashes are written into its list; today's worker has none. */
function nextOf(root, n, label = 'next') {
  const files = listedFiles(root);
  const sw = readFileSync(`${root}/sw.js`, 'utf8');
  const pick = ['game.js', ...files.filter((f) => /^art\/.*\.webp$/.test(f))].slice(0, n);
  if (pick.length !== n) throw new Error(`only ${pick.length} files to change, ${n} asked for`);
  const over = new Map(pick.map((f) => [f, Buffer.concat([readFileSync(`${root}/${f}`), Buffer.from(f === 'game.js' ? `\n// ${label}\n` : `\0${label}`)])]));
  let text;
  if (/const HASHES = '/.test(sw)) {
    let hashes = /const HASHES = '([0-9a-f]*)'/.exec(sw)[1];
    for (const [f, buf] of over) { const i = files.indexOf(f); hashes = hashes.slice(0, i * 16) + hashOf(buf) + hashes.slice((i + 1) * 16); }
    text = sw.replace(/const HASHES = '[0-9a-f]*'/, `const HASHES = '${hashes}'`).replace(/const VERSION = "([^"]*)"/, (_, v) => `const VERSION = "${v}-${label}"`);
  } else text = sw.replace(/const CACHE = '([^']*)'/, (_, v) => `const CACHE = '${v}-${label}'`);
  over.set('sw.js', Buffer.from(text));
  return { over, changed: pick, bytes: pick.reduce((s, f) => s + over.get(f).length, 0) };
}

/* ------------------------------------------------------------------ the phone */

const HEROES = (() => { const u = readFileSync('src/sim/units.ts', 'utf8'); const list = (n) => [...(u.match(new RegExp(`export const ${n}[^=]*= \\[([^\\]]*)\\]`))?.[1] ?? '').matchAll(/'([A-Za-z]+)'/g)].map((m) => m[1]); return [...new Set([...list('HEROES'), ...list('ALL_HEROES'), ...list('MYTHIC_KINDS')])]; })();
function save() {
  const s = { seed: 7, crowns: 4321, stones: 9, unlocked: HEROES, party: HEROES.slice(0, 5), pulls: 0, dry: 0, dryMythic: 0, castle: { treasury: 2, barracks: 2, armoury: 1, mageTower: 1, stable: 1, library: 1 }, shards: {}, stars: {}, xp: Object.fromEntries(HEROES.map((k) => [k, 26000])), bestStage: 20, daily: {}, bosses: [], achievements: [], armies: { orcs: { met: { 0: 7 }, best: 15 } }, armySeen: ['orcs'], stash: [] };
  return { ...s, ...settled(s) };
}
async function phone(name, app = true) {
  const profile = `${OUT}/profile-${name}`;
  rmSync(profile, { recursive: true, force: true });
  const ctx = await chromium.launchPersistentContext(profile, {
    executablePath: chromiumPath(), args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'],
    viewport: { width: 393, height: 852 }, deviceScaleFactor: 1, hasTouch: true, isMobile: true,
  });
  const page = ctx.pages()[0] ?? (await ctx.newPage());
  const cdp = await ctx.newCDPSession(page);
  // (opened as an installed app is: the page tells the worker so)
  const asApp = () => cdp.send('Emulation.setEmulatedMedia', { features: [{ name: 'display-mode', value: 'standalone' }] });
  if (app) await asApp();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  return { ctx, page, errors, asApp };
}
/** The page opened, with the save put in first if it has none; true when the camp is up. */
async function start(page, withSave = false) {
  if (withSave) {
    const t0 = Date.now();
    const first = await page.goto(base, { timeout: 60000 }).then(() => true, () => false);
    if (!first) console.log(`   (the very first page did not open in ${((Date.now() - t0) / 1000).toFixed(0)} s)`);
    await page.evaluate((s) => { for (const k of Object.keys(localStorage)) if (k.startsWith('legends.')) localStorage.removeItem(k); localStorage.setItem('legends.meta', JSON.stringify(s)); localStorage.setItem('lotf-tips-off', '1'); }, save());
  }
  const t0 = Date.now();
  const opened = await page.goto(base, { timeout: 60000 }).then(() => true, () => false);
  if (Date.now() - t0 > 10000) console.log(`   (the page took ${((Date.now() - t0) / 1000).toFixed(0)} s to open${opened ? '' : ', and did not'})`);
  if (!opened) return false;
  return page.waitForFunction(() => !!window.__game?.home && !document.getElementById('home').hidden, null, { timeout: 180000 }).then(() => true, () => false);
}
/** How many files the phone holds (every cache but the small records), and its caches' names. */
const holds = (page) => page.evaluate(async () => {
  const out = {};
  for (const k of await caches.keys()) out[k] = (await (await caches.open(k)).keys()).length;
  return out;
});
const count = (h) => Object.entries(h).filter(([k]) => k !== 'legends-meta' && k !== 'legends-installed' && k !== 'legends-extra').reduce((s, [, n]) => s + n, 0);
/** Wait until the server has sent nothing for `ms`: nothing still under way is counted into what comes next. */
async function quiet(page, server, ms = 12000) {
  let was = -1;
  let since = Date.now();
  while (Date.now() - since < ms) { if (server.state.sent.length !== was) { was = server.state.sent.length; since = Date.now(); } await page.waitForTimeout(500); }
}
/** Wait until the phone holds `n` files (or `ms` have passed) and the server is quiet; what it holds then. The page has told the worker
 *  that it is installed as it started; that is said again only when nothing has been sent or kept for 20 s. (Never on a timer: today's
 *  worker begins another whole filling each time it is told, beside the one under way, and its count came out more than doubled.) */
async function until(page, server, n, ms = 900000) {
  const t0 = Date.now();
  let h = await holds(page);
  let was = '';
  let since = Date.now();
  let stalls = 0;
  while (count(h) < n && Date.now() - t0 < ms) {
    const now = `${count(h)}/${server.state.sent.length}`;
    if (now !== was) { was = now; since = Date.now(); }
    else if (Date.now() - since > 20000) { since = Date.now(); stalls++; console.log(`   (nothing for 20 s at ${count(h)} of ${n} files: ${stalls > 1 ? 'the page opened again' : 'told again'})`); if (stalls > 1) await page.goto(base, { timeout: 60000 }).catch(() => {}); else await page.evaluate(() => navigator.serviceWorker.ready.then((reg) => reg.active?.postMessage({ kind: 'installed' }))).catch(() => {}); }
    await page.waitForTimeout(1500);
    h = await holds(page);
  }
  await quiet(page, server);
  return holds(page);
}
/** A phone with today's game (MAIN) installed whole: its cache filled by its own worker, a file at a time as the page asks for each. Not by
 *  its own install: that asks for forty files at once with `addAll`, which reads none until all forty have begun to answer, and over six
 *  connections (HTTP/1.1, this tool's server) a batch with more than six large files waits for good, however often it is begun again. */
async function today(name, server) {
  const ph = await phone(name, false);
  if (!(await start(ph.page, true))) fail('the game of today did not start');
  await ph.page.evaluate(async (files) => {
    await caches.open('legends-installed');
    let i = 0;
    await Promise.all(Array.from({ length: 5 }, async () => { while (i < files.length) await fetch(files[i++]).then((r) => r.arrayBuffer()); }));
  }, listedFiles(MAIN).filter((f) => f !== '.'));
  await quiet(ph.page, server, 3000);
  await ph.asApp();
  if (!(await start(ph.page))) fail('the game of today did not start as an app');
  await quiet(ph.page, server, 4000);
  const before = await holds(ph.page);
  // (a worker that keeps files by their content holds one entry a content, not one a name: main's own since 0.801.0)
  const mainHashes = /HASHES = '([0-9a-f]+)'/.exec(readFileSync(`${MAIN}/sw.js`, 'utf8'))?.[1];
  const whole = mainHashes ? new Set(mainHashes.match(/.{16}/g)).size : listedFiles(MAIN).length;
  if (count(before) !== whole) fail(`today's game is not whole: ${count(before)} files of ${whole}`);
  return { ...ph, before };
}
/** Ask after a new version, as a browser does at a start, and wait for its worker to end its install: 'took over' or 'failed'. */
async function update(page, ms = 1200000) {
  return page.evaluate(async (ms) => {
    const reg = await navigator.serviceWorker.getRegistration();
    const was = reg.active;
    await reg.update().catch(() => {});
    const w = reg.installing ?? reg.waiting;
    if (!w) return reg.active !== was ? 'took over' : 'no new version seen';
    return new Promise((done) => {
      const t = setTimeout(() => done('still installing'), ms);
      const look = () => { if (w.state === 'activated') { clearTimeout(t); done('took over'); } else if (w.state === 'redundant') { clearTimeout(t); done('failed'); } };
      w.addEventListener('statechange', look);
      look();
    });
  }, ms);
}
/** Every file of a list asked of the worker with the server stopped: those it could not give. */
const lostOffline = (page, files) => page.evaluate(async (files) => {
  const out = [];
  for (let i = 0; i < files.length; i += 24) await Promise.all(files.slice(i, i + 24).map((f) => fetch(f).then(async (r) => { if (!r.ok || (await r.arrayBuffer()).byteLength === 0) out.push(`${f} (${r.status})`); }, (e) => out.push(`${f} (${e.message})`))));
  return out;
}, files.filter((f) => f !== '.'));
const saveOf = (page) => page.evaluate(() => { const m = JSON.parse(localStorage.getItem('legends.meta') ?? 'null'); return m ? { crowns: m.crowns, stones: m.stones, heroes: m.unlocked?.length, orcs: m.armies?.orcs?.best } : null; });
const stop = (server) => new Promise((ok) => { server.closeAllConnections?.(); server.close(ok); });
/** Files sent more than once since the count was begun: more than one download is in it. (Today's worker asks for the page under both its
 *  names, `.` and `index.html`: that one pair is expected.) */
const twiceSent = (server) => { const seen = new Map(); for (const f of server.state.sent) seen.set(f, (seen.get(f) ?? 0) + 1); return [...seen].filter(([f, k]) => k > (f === 'index.html' ? 2 : 1)).map(([f]) => f); };
/** How many different files a game is made of (two names with one content are kept once by the new worker). */
const different = (root) => new Set(listedFiles(root).map((f) => hashOf(readFileSync(`${root}/${f === '.' ? 'index.html' : f}`)))).size;
const total = (root) => listedFiles(root).filter((f) => f !== '.').reduce((s, f) => s + statSync(`${root}/${f}`).size, 0);

/* ------------------------------------------------------------------ the proofs */

async function upgrade() {
  console.log('upgrade: from the worker players have today to the new one');
  if (!existsSync(`${MAIN}/sw.js`)) return fail(`no build of main at ${MAIN}`);
  const server = serve();
  server.state.root = MAIN;
  const { ctx, page, errors, before } = await today('upgrade', server);
  const n = listedFiles(MAIN).length;
  console.log(`   today's game installed: ${count(before)} of ${n} files held (${mb(total(MAIN))}), in ${Object.keys(before).join(', ')}`);
  const saved = await saveOf(page);
  server.state.root = NEW;
  reset(server);
  const t0 = Date.now();
  const how = await update(page);
  console.log(`   the new worker: ${how} after ${((Date.now() - t0) / 1000).toFixed(0)} s, having fetched ${server.state.sent.length} files, ${mb(server.state.bytes)} (the whole game is ${listedFiles(NEW).length} files, ${mb(total(NEW))})`);
  if (how !== 'took over') fail(`the new worker ${how}`);
  if (twiceSent(server).length) fail('files sent more than once: the count is not one update\'s');
  if (server.state.sent.length > 200) fail('it fetched far more than what changed');
  console.log(`   fetched: ${server.state.sent.slice(0, 12).join(', ')}${server.state.sent.length > 12 ? ', …' : ''}`);
  // (the next start is the new version: the game up, the save as it was)
  reset(server);
  if (!(await start(page))) fail('the new version did not start');
  const after = await saveOf(page);
  if (JSON.stringify(after) !== JSON.stringify(saved)) fail(`the save changed: ${JSON.stringify(saved)} -> ${JSON.stringify(after)}`);
  else console.log(`   the next start is the new version; the save is whole: ${JSON.stringify(after)}`);
  // (the old cache is taken into the store a file at a time, then dropped)
  let h = await holds(page);
  for (let i = 0; i < 200 && Object.keys(h).some((k) => k.startsWith('legends-0')); i++) { await page.waitForTimeout(3000); h = await holds(page); }
  console.log(`   a little later the phone holds: ${JSON.stringify(h)}`);
  if (Object.keys(h).some((k) => k.startsWith('legends-0'))) fail('the old cache is still there');
  await stop(server);
  if (!(await start(page))) fail('the new version did not start with the server stopped');
  const lost = await lostOffline(page, listedFiles(NEW));
  if (lost.length) fail(`${lost.length} files could not be given with the server stopped: ${lost.slice(0, 5).join(', ')}`);
  else console.log(`   with the server stopped: the game starts, and every one of its ${listedFiles(NEW).length} files is given`);
  if (errors.length) fail(`page errors: ${errors.slice(0, 3).join(' | ')}`);
  await ctx.close();
}

/** An upgrade from today's worker cut off, then finished at a start still under today's worker, which a few seconds after its page opens
 *  deletes every cache it does not know, the new worker's store among them. The new version must still take over only when whole. */
async function cutUpgrade() {
  console.log('cut-upgrade: the upgrade from today\'s worker, 300 files changed, cut off half way, then finished under it');
  const server = serve();
  server.state.root = MAIN;
  const { ctx, page } = await today('cut-upgrade', server);
  const next = nextOf(NEW, 300);
  server.state.root = NEW;
  server.state.over = next.over;
  reset(server);
  server.state.left = 151;
  console.log(`   cut off after 150 files: the new worker ${await update(page)}`);
  const h = await holds(page);
  console.log(`   the phone holds ${JSON.stringify(h)}`);
  server.state.left = Infinity;
  reset(server);
  // (the next start: today's worker answers it, and clears what it does not know while the new worker installs)
  if (!(await start(page))) fail('today\'s game did not start after the cut');
  const how = await update(page);
  console.log(`   the next start, the connection back: the new worker ${how}, ${server.state.sent.length} files sent, ${mb(server.state.bytes)}`);
  const kinds = {};
  for (const f of server.state.sent) kinds[next.changed.includes(f) ? 'changed' : 'not changed'] = (kinds[next.changed.includes(f) ? 'changed' : 'not changed'] ?? 0) + 1;
  console.log(`   of those: ${JSON.stringify(kinds)}, ${new Set(server.state.sent).size} different`);
  if (how !== 'took over') fail(`the upgrade did not finish: ${how}`);
  await stop(server);
  const lost = await lostOffline(page, listedFiles(NEW));
  if (lost.length) fail(`${lost.length} files missing the moment it took over: ${lost.slice(0, 5).join(', ')}`);
  if (!(await start(page))) fail('the new version did not start with the server stopped');
  else if (!lost.length) console.log(`   with the server stopped at once: every one of its ${listedFiles(NEW).length} files is given, and the game starts`);
  await ctx.close();
}

async function ten() {
  console.log('ten: an update that changes ten files');
  for (const [label, root] of [['today\'s worker', MAIN], ['the new worker', NEW]]) {
    if (!existsSync(`${root}/sw.js`)) { fail(`no build at ${root}`); continue; }
    const server = serve();
    server.state.root = root;
    const { ctx, page } = root === MAIN ? await today('ten-main', server) : await phone('ten-new');
    const n = listedFiles(root).length;
    if (root !== MAIN) {
      if (!(await start(page, true))) fail(`${label}: the game did not start`);
      await until(page, server, different(root));
    }
    const next = nextOf(root, 10);
    server.state.over = next.over;
    reset(server);
    const t0 = Date.now();
    const how = await update(page);
    console.log(`   ${label}: ${how} after ${((Date.now() - t0) / 1000).toFixed(0)} s; fetched ${server.state.sent.length} files, ${mb(server.state.bytes)} (ten files changed, ${mb(next.bytes)}; the whole game ${n} files, ${mb(total(root))})`);
    if (how !== 'took over') fail(`${label}: the update ${how}`);
    const twice = twiceSent(server);
    if (twice.length) fail(`${label}: ${twice.length} files sent more than once in one update: the count is not one update's (${twice.slice(0, 3).join(', ')})`);
    if (root === NEW && server.state.sent.length !== 10) fail(`the new worker fetched ${server.state.sent.length} files for ten changed: ${server.state.sent.slice(0, 14).join(', ')}`);
    if (root === NEW) {
      await start(page);
      await page.waitForTimeout(8000);
      await stop(server);
      if (!(await start(page))) fail('the updated game did not start with the server stopped');
      const lost = await lostOffline(page, listedFiles(root));
      if (lost.length) fail(`${lost.length} files lost after the update: ${lost.slice(0, 5).join(', ')}`);
      else console.log('   after it, with the server stopped: the game starts and every file is given');
    } else await stop(server);
    await ctx.close();
  }
}

async function cutInstall() {
  console.log('cut-install: a first install cut off part of the way, then finished');
  const server = serve();
  const { ctx, page } = await phone('cut-install');
  const files = listedFiles(NEW);
  const n = different(NEW);
  server.state.left = 1500;
  await start(page, true);
  // (until the connection has dropped, or, the worker having stopped of itself, nothing more is sent)
  for (let i = 0; i < 90 && server.state.left > 0; i++) await page.waitForTimeout(1000);
  await quiet(page, server, 8000);
  let h = await holds(page);
  const first = h['legends-store'] ?? 0;
  console.log(`   the connection dropped after 1,500 files sent: the phone holds ${first} of ${n} (${files.length} names)`);
  if (!(first > 500 && first < n)) fail(`expected part of the game held, got ${first}`);
  server.state.left = Infinity;
  reset(server);
  if (!(await start(page))) fail('the game did not start once the connection was back');
  h = await until(page, server, n);
  const second = h['legends-store'] ?? 0;
  const again = server.state.sent.filter((f) => /^(art|audio|films|heroes|ui|fx|sfx)\//.test(f));
  console.log(`   at the next start it carried on: ${second} of ${n} held; ${server.state.sent.length} files sent in all this time (the page's own start among them), ${mb(server.state.bytes)}`);
  if (second !== n) fail(`the install did not finish: ${second} of ${n}`);
  if (again.length > n - first + 400) fail(`it fetched ${again.length} files to finish, with only ${n - first} missing`);
  await stop(server);
  if (!(await start(page))) fail('the game did not start with the server stopped');
  const lost = await lostOffline(page, files);
  if (lost.length) fail(`${lost.length} files lost: ${lost.slice(0, 5).join(', ')}`);
  else console.log('   with the server stopped: the game starts and every file is given');
  await ctx.close();
}

async function cutUpdate() {
  console.log('cut-update: an update of 400 changed files cut off half way');
  const server = serve();
  const { ctx, page } = await phone('cut-update');
  const files = listedFiles(NEW);
  const n = different(NEW);
  if (!(await start(page, true))) fail('the game did not start');
  await until(page, server, n);
  const next = nextOf(NEW, 400);
  server.state.over = next.over;
  reset(server);
  // (the worker's own file, then 200 of the 400)
  server.state.left = 201;
  const how = await update(page);
  const got = server.state.sent.length;
  console.log(`   cut off after ${got} of 400 files: the new worker ${how}`);
  if (how !== 'failed') fail(`a cut-off update should not take over; it ${how}`);
  const h = await holds(page);
  console.log(`   the phone holds ${h['legends-store']} files: the ${n} of the version before and what the new one fetched so far`);
  // (the version before, with the server stopped: starts, and whole)
  await stop(server);
  if (!(await start(page))) fail('the version before did not start with the server stopped');
  const code = await page.evaluate(() => fetch('game.js').then((r) => r.text()).then((t) => /\/\/ next\n$/.test(t)));
  if (code) fail('the code served is the new version\'s: a mix');
  const lost = await lostOffline(page, files);
  if (lost.length) fail(`${lost.length} files of the version before lost: ${lost.slice(0, 5).join(', ')}`);
  else console.log(`   with the server stopped the version before starts, its own code served, and every one of its ${files.length} files is given`);
  // (the connection back: the update carries on)
  const server2 = serve();
  server2.state.over = next.over;
  const how2 = await update(page);
  console.log(`   the connection back: the new worker ${how2}, having fetched ${server2.state.sent.length} more files, ${mb(server2.state.bytes)} (${400 - got} were missing)`);
  if (how2 !== 'took over') fail(`the update did not finish: ${how2}`);
  if (server2.state.sent.length > 400 - got + 6) fail('it fetched files it already had');
  await start(page);
  await page.waitForTimeout(9000);
  const after = await holds(page);
  console.log(`   after the next start the phone holds ${after['legends-store']} files (what only the version before needed is cleared)`);
  if ((after['legends-store'] ?? 0) !== n) fail(`expected ${n} files held, got ${after['legends-store']}`);
  await stop(server2);
  if (!(await start(page))) fail('the new version did not start with the server stopped');
  const isNew = await page.evaluate(() => fetch('game.js').then((r) => r.text()).then((t) => /\/\/ next\n$/.test(t)));
  if (!isNew) fail('the code served is not the new version\'s');
  const lost2 = await lostOffline(page, files);
  if (lost2.length) fail(`${lost2.length} files of the new version lost: ${lost2.slice(0, 5).join(', ')}`);
  else console.log('   with the server stopped the new version starts and every file is given');
  await ctx.close();
}

/** The line on Settings' Updates page while an update comes down a slow line: nothing before it, megabytes counted up, nothing after. */
async function progress() {
  console.log('progress: the line on the Updates page while an update of ten files is fetched, in a browser tab');
  const server = serve();
  const { ctx, page, errors } = await phone('progress', false);
  if (!(await start(page, true))) fail('the game did not start');
  if (!(await start(page))) fail('the game did not start again');
  await page.locator('#hmGear').click();
  await page.getByText('Updates and notes').first().click();
  const line = () => page.evaluate(() => { const e = document.querySelector('.updateFetching'); return !e ? 'no line at all' : e.hidden || !e.getBoundingClientRect().height ? '' : e.textContent; });
  const first = await line();
  if (first) fail(`a line with nothing to fetch: ${first}`);
  server.state.over = nextOf(NEW, 10).over;
  server.state.rate = 2 * 1048576;
  let over = false;
  const done = update(page, 90000).then((how) => { over = true; return how; });
  const said = [];
  let shot = false;
  while (!over) {
    const now = await line();
    if (now && now !== said.at(-1)) said.push(now);
    if (!shot && said.length > 4) { shot = true; await page.screenshot({ path: `${OUT}/progress.png` }); }
    await page.waitForTimeout(150);
    // (installed, it waits to be asked in, which the page does from the home screen alone: the fetching is over then)
    if (!over && (await page.evaluate(() => navigator.serviceWorker.getRegistration().then((r) => !!r.waiting)))) break;
  }
  void done.catch(() => {});
  await page.waitForTimeout(1500);
  console.log(`   it said: ${said.join(' | ')}`);
  const nums = said.map((t) => /, (\d+) of (\d+) MB$/.exec(t)).filter(Boolean).map((m) => [+m[1], +m[2]]);
  if (nums.length < 4) fail('it did not count up');
  if (nums.some(([a, b], i) => a > b || (i && a < nums[i - 1][0]))) fail('it counted wrong');
  const last = await line();
  if (last) fail(`the line stayed after the end: ${last}`);
  else console.log('   and nothing once it had been fetched');
  if (errors.length) fail(`page errors: ${errors.slice(0, 3).join(' | ')}`);
  await ctx.close();
  await stop(server);
}

if (wanted('upgrade')) await upgrade();
if (wanted('cut-upgrade')) await cutUpgrade();
if (wanted('ten')) await ten();
if (wanted('cut-install')) await cutInstall();
if (wanted('cut-update')) await cutUpdate();
if (wanted('progress')) await progress();
console.log(failed ? 'FAILED' : 'OK');
process.exit(failed ? 1 : 0);
