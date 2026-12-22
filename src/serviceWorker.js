// The service worker (QUICK-UPDATES, docs/notes/quick-updates.md): `build.mjs` writes it to out/web/sw.js with the version's name, its
// files and each file's content hash filled in. It keeps the game for play with no connection (docs/notes/offline.md) and takes in a new
// version by fetching only the files that changed.
//
// - The files are kept once each, by their content, in one store shared by every version (STORE: the key is the file's hash). A version
//   is its list: FILES with a hash a file. A file two versions share is held once and never fetched twice.
// - A new version is whole before it takes over. An installed game's worker fetches, at its install, every file of its list the store
//   does not hold (a few at a time, each tried again when it fails, each checked against its hash), and the install ends only when all
//   are there. Cut off, it is begun again by the browser at the next start and carries on from what is already kept. Until then the
//   version before is served, whole: nothing of it is touched.
// - A file a version before needed and this one does not is cleared once a page has been opened under this worker and is the only one
//   open (FIX-FIRST-HOUR's rule: the page of the version before may still be on show, mid-run, and has not fetched all it will need).
// - A browser tab that is not installed keeps the shell up front and the rest as the game fetches it, up to RUNTIME_CAP files
//   (IPHONE-MEMORY: a tab asked to store the whole game risks the site's data, the save with it, being cleared for space). The whole game
//   is kept once the page has said it is installed (opened from the Home Screen), which MARK remembers.
// - The caches of the workers before this one (one cache a version, a file under its own address) are taken over where they lie: a file
//   whose content is the one this version lists is served from there, fetched by no one, and moved into the store a file at a time once
//   this worker's page is the only one; then those caches go.
// Plain JavaScript, no imports: the tests run this very file against a pretend browser (`test/quick-updates.test.ts`).

const VERSION = '__VERSION__';
const FILES = __FILES__;
/** Each file's hash, sixteen characters a file, in FILES' order. */
const HASHES = '__HASHES__';
/** Each file's size in kilobytes, rounded up, in base 36, in FILES' order: for the line of progress alone (`tell`). */
const SIZES = '__SIZES__';
const SHELL = __SHELL__;
const STORE = 'legends-store';
const META = 'legends-meta';
const EXTRA = 'legends-extra';
const MARK = 'legends-installed';
const RUNTIME_CAP = 1500;
/** How many files are fetched at once, and how often one is tried before it counts as failed. */
const AT_ONCE = 6;
const TRIES = 4;
/** An installed game's filling gives up for now after this many files have failed. */
const GIVE_UP = 3;
/** How often a filling is looked over again when files kept were lost meanwhile (`fillWhole`). */
const ROUNDS = 4;
/** How long nothing must have been asked of the worker in charge before it lets a new one in (ms). */
const REST_MS = 2000;
/** A file being fetched is given up, and tried again, when nothing of it has come for this long (ms). */
const STALL_MS = 45000;
const HASH_LEN = 16;

const scope = self.registration.scope;
const hrefOf = (f) => new URL(f, scope).href;
/** Each of this version's files, by its address: its hash. */
const HASH_AT = new Map(FILES.map((f, i) => [hrefOf(f), HASHES.slice(i * HASH_LEN, (i + 1) * HASH_LEN)]));
const SHELL_HASHES = new Set(SHELL.map((f) => HASH_AT.get(hrefOf(f))));
const keyOf = (hash) => `${scope}__f/${hash}`;
const metaKey = (name) => `${scope}__m/${name}`;
// (a page asked for with ?seed= or ?band= is the same page)
const bare = (url) => { const u = new URL(url); u.search = ''; u.hash = ''; return u.href; };
const wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
const hashesOf = (list) => { const out = []; for (let i = 0; i + HASH_LEN <= list.length; i += HASH_LEN) out.push(list.slice(i, i + HASH_LEN)); return out; };

/** A file's hash: the first eight bytes of its SHA-256, as the build wrote it. */
const hashOf = async (buf) => {
  const d = new Uint8Array(await crypto.subtle.digest('SHA-256', buf));
  let s = '';
  for (let i = 0; i < HASH_LEN / 2; i++) s += d[i].toString(16).padStart(2, '0');
  return s;
};

/* ------------------------------------------------------------------ how far a new version's fetching has come */

/** The line on Settings' Updates page (`src/updateProgress.ts`): while an install fetches, the open pages are told how many bytes of how
 *  many have come, at most every TELL_MS, and once at its end. Nothing waits on it, and nothing of it can fail the install. */
const TELL_MS = 400;
const tell = (message) => { pages().then((all) => { for (const p of all) p.postMessage?.({ kind: 'fetching', version: VERSION, ...message }); }).catch(() => {}); };
const progressOf = (need) => {
  const size = new Map(SIZES.split(',').map((kb, i) => [HASHES.slice(i * HASH_LEN, (i + 1) * HASH_LEN), (parseInt(kb, 36) || 0) * 1024]));
  const of = need.reduce((n, [, hash]) => n + (size.get(hash) ?? 0), 0);
  let done = 0;
  let said = 0;
  tell({ done, of });
  return (bytes) => {
    done += bytes;
    if (Date.now() - said < TELL_MS) return;
    said = Date.now();
    tell({ done, of });
  };
};

/* ------------------------------------------------------------------ the small records (META) */

const readMeta = async (name) => {
  const r = await caches.match(metaKey(name), { cacheName: META });
  return r ? r.json().catch(() => null) : null;
};
const writeMeta = async (name, value) => (await caches.open(META)).put(metaKey(name), new Response(JSON.stringify(value), { headers: { 'content-type': 'application/json' } }));
const dropMeta = async (name) => ((await caches.has(META)) ? (await caches.open(META)).delete(metaKey(name)) : false);
const listOf = () => ({ version: VERSION, files: FILES, hashes: HASHES });

/** The caches of the workers before this one: a cache a version, each file under its own address. */
const legacy = async () => (await caches.keys()).filter((k) => k.startsWith('legends-') && k !== STORE && k !== META && k !== EXTRA && k !== MARK);

/** The files of those caches found to hold what this version lists: address -> [cache, hash]. Read once a worker's life. */
let taken = null;
const takenOver = async () => (taken ??= (await readMeta('adopted')) ?? {});

/* ------------------------------------------------------------------ the store */

/** The hashes the store holds. */
const held = async () => {
  if (!(await caches.has(STORE))) return new Set();
  const at = keyOf('').length;
  return new Set((await (await caches.open(STORE)).keys()).map((r) => r.url.slice(at)));
};

/** A file of this version from what the phone holds: the store, or a cache of a worker before that holds the same content. */
const fromStore = async (href, hash) => {
  const hit = await caches.match(keyOf(hash), { cacheName: STORE });
  if (hit) return hit;
  const old = (await takenOver())[href];
  return old && old[1] === hash && (await caches.has(old[0])) ? (await caches.open(old[0])).match(href) : undefined;
};

/** Look through the caches of the workers before for the files still needed: one whose content is the one listed is taken over where
 *  it lies (read and hashed, never written). Returns how many were. */
const adopt = async (need) => {
  const names = await legacy();
  if (!names.length || !need.length) return 0;
  const index = await takenOver();
  // (each cache opened once: asked by name for every file, the browser looks the cache up afresh each time, hundreds of times slower)
  const olds = [];
  for (const name of names) olds.push([name, await caches.open(name)]);
  let found = 0;
  let next = 0;
  let kept = 0;
  const worker = async () => {
    while (next < need.length) {
      const [href, hash] = need[next++];
      for (const [name, old] of olds) {
        const r = await old.match(href);
        if (!r || !r.ok) continue;
        if ((await hashOf(await r.arrayBuffer())) !== hash) continue;
        index[href] = [name, hash];
        found++;
        break;
      }
      // (kept as it goes: a worker stopped half way through does not hash them all again)
      if (found - kept >= 200) { kept = found; await writeMeta('adopted', index); }
    }
  };
  await Promise.all(Array.from({ length: AT_ONCE }, worker));
  if (found) await writeMeta('adopted', index);
  return found;
};

/** A file fetched whole: its answer and its bytes. Nothing come for STALL_MS, it is dropped: a connection that dies without a word would
 *  hold its place, and with six of them the install, for good. A slow one that still brings something is let be. */
const fetchWhole = async (href, came = () => {}) => {
  const stop = new AbortController();
  let timer;
  const alive = () => { clearTimeout(timer); timer = setTimeout(() => stop.abort(), STALL_MS); };
  try {
    alive();
    const r = await fetch(new Request(href, { cache: 'reload', signal: stop.signal }));
    if (!r.ok || !r.body) return { r, buf: r.ok ? await r.arrayBuffer() : null };
    const parts = [];
    const reader = r.body.getReader();
    for (;;) {
      alive();
      const { done, value } = await reader.read();
      if (done) break;
      parts.push(value);
      came(value.length);
    }
    return { r, buf: await new Blob(parts).arrayBuffer() };
  } finally {
    clearTimeout(timer);
  }
};

/** Fetch one file into the store, checked against its hash: tried again after a failure, a little later each time. */
const fetchOne = async (store, href, hash, came = () => {}) => {
  for (let t = 0; t < TRIES; t++) {
    let part = 0;
    try {
      const { r, buf } = await fetchWhole(href, (n) => { part += n; came(n); });
      if (buf) {
        // (the server holds another version's file, a release half way out: never kept under this version's name)
        if ((await hashOf(buf)) === hash) {
          await store.put(keyOf(hash), new Response(buf, { headers: { 'content-type': r.headers.get('content-type') ?? 'application/octet-stream' } }));
          return true;
        }
      }
    } catch {
      /* (no connection, or it dropped: tried again) */
    }
    // (what came of a try that failed comes again: not counted twice)
    came(-part);
    if (t < TRIES - 1) await wait(400 * 3 ** t);
  }
  return false;
};

/** The files of a list the phone does not hold at this moment, looked at afresh: [address, hash], one for each content. */
const missing = async (files) => {
  const have = await held();
  const index = await takenOver();
  const there = new Set(await caches.keys());
  const need = new Map();
  for (const f of files) {
    const href = hrefOf(f);
    const hash = HASH_AT.get(href);
    const old = index[href];
    if (have.has(hash) || (old && old[1] === hash && there.has(old[0]))) continue;
    if (!need.has(hash)) need.set(hash, href);
  }
  return [...need].map(([hash, href]) => [href, hash]);
};

/** Keep every one of `files` the phone does not hold yet: taken over from an older cache where it lies, else fetched, AT_ONCE at a time.
 *  What is fetched stays kept whatever happens next, so a fill cut off carries on from there. Returns how many could not be fetched;
 *  with `must` it stops at the first and throws (an install: all of it, or the version before stays). */
const fill = async (files, must) => {
  const index = await takenOver();
  let need = await missing(files);
  if (need.length) {
    for (const [href] of need) delete index[href];
    if (await adopt(need)) need = need.filter(([href, hash]) => index[href]?.[1] !== hash);
  }
  if (!need.length) return 0;
  const store = await caches.open(STORE);
  const came = must ? progressOf(need) : undefined;
  let next = 0;
  let failed = 0;
  // (an install stops at the first file that cannot be had; the filling of an installed game after three, the connection being gone:
  //  it is asked again at the next start)
  const worker = async () => {
    // (nor does it go on once a newer version stands ready: this one's files are about to be needless, and the work would hold it off)
    while (next < need.length && failed < (must ? 1 : GIVE_UP) && (must || !self.registration.waiting)) {
      const [href, hash] = need[next++];
      // (the page may have asked for it since the list was made, and `own` kept it: looked for again just before each fetch, or the
      //  pictures the game loads late in its first visit came twice)
      if (await store.match(keyOf(hash))) continue;
      if (!(await fetchOne(store, href, hash, came))) failed++;
    }
  };
  await Promise.all(Array.from({ length: Math.min(AT_ONCE, need.length) }, worker));
  if (failed && must) throw new Error(`${VERSION}: ${failed} of ${need.length} files could not be fetched`);
  return failed;
};

/** Fill, then look again, until nothing is missing: true when the phone holds every one of `files`. The worker of 0.795 to 0.797 deletes
 *  every cache it does not know a few seconds after a page opens, the store of an install under way among them, and what is put into a
 *  deleted cache is lost without a word: so an install never trusts its own count, and ends on what is there. */
const fillWhole = async (files, must) => {
  for (let round = 0; round < ROUNDS; round++) {
    await fill(files, must);
    if (!(await missing(files)).length) {
      // (the record of what was taken over goes with the caches: written again)
      const index = await takenOver();
      if (Object.keys(index).length) await writeMeta('adopted', index);
      return true;
    }
  }
  if (must) throw new Error(`${VERSION}: files kept were lost again`);
  return false;
};

/** In a tab not installed, the store is held to RUNTIME_CAP files, the oldest kept given up first (looked at every 50 puts); the shell
 *  is never given up. */
let puts = 0;
const trim = async () => {
  if (++puts % 50 || (await caches.has(MARK))) return;
  const store = await caches.open(STORE);
  const keys = await store.keys();
  const at = keyOf('').length;
  const spare = keys.filter((k) => !SHELL_HASHES.has(k.url.slice(at)));
  for (const k of spare.slice(0, Math.max(0, keys.length - RUNTIME_CAP))) await store.delete(k);
};

/* ------------------------------------------------------------------ clearing what no version needs */

const pages = () => self.clients.matchAll({ type: 'window', includeUncontrolled: true });

/** Move the files taken over from the older caches into the store, one at a time (the new copy kept before the old is given up, so
 *  never two whole games), then drop those caches. Stops quietly where the phone refuses a write: they are served from where they lie. */
const moveIn = async () => {
  const index = await takenOver();
  const store = await caches.open(STORE);
  try {
    for (const [href, [name, hash]] of Object.entries(index)) {
      if (!(await caches.has(name))) continue;
      const old = await caches.open(name);
      if (HASH_AT.get(href) === hash && !(await store.match(keyOf(hash)))) {
        const r = await old.match(href);
        if (r) await store.put(keyOf(hash), r);
      }
      await old.delete(href);
    }
  } catch {
    return false;
  }
  for (const name of await legacy()) await caches.delete(name);
  taken = {};
  await dropMeta('adopted');
  return true;
};

/** Clear from the store every file that neither this version, nor one being fetched, nor the one in charge lists. (This worker may be the
 *  old one by now, its clearing come late: the new one is then written down as in charge, and is so before it is no longer `next`.) */
const sweep = async () => {
  if (!(await caches.has(STORE))) return;
  const keep = new Set(HASH_AT.values());
  for (const name of ['next', 'current']) {
    const list = await readMeta(name);
    if (list?.hashes) for (const h of hashesOf(list.hashes)) keep.add(h);
  }
  const store = await caches.open(STORE);
  const at = keyOf('').length;
  for (const k of await store.keys()) if (!keep.has(k.url.slice(at))) await store.delete(k);
};

/** Once this worker's page is the only one open: the list of the version before is forgotten, the older caches are taken in and the
 *  store cleared of what no version needs. With a page of the version before still on show, nothing is. */
let tidying = 0;
const tidy = async () => {
  tidying++;
  try {
    // (nor once this worker is no longer the one in charge)
    const now = await readMeta('current');
    if (now && now.version !== VERSION) return;
    if ((await pages()).length > 1) return;
    await dropMeta('previous');
    before = null;
    if (await moveIn()) await sweep();
  } finally {
    tidying--;
  }
};

/* ------------------------------------------------------------------ install, take over */

self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    // (said first, so the worker in charge clears nothing this one has fetched)
    await writeMeta('next', listOf());
    await fillWhole((await caches.has(MARK)) ? FILES : SHELL, true).finally(() => tell({ end: true }));
    await writeMeta('next', listOf());
    // (the page of a worker before this kind cannot ask: taken over at once, as that worker's versions always were)
    if ((await legacy()).length) await self.skipWaiting();
  })());
  // (else it waits to be asked by the page, `takeOver`, from the home screen, or for the game to be closed. A page opened again while
  //  the worker in charge is busy and a new one is set to push it aside never opened: the browser retired the old one in the middle of
  //  its answer. Any worker that answers pages from a cache is open to it; one that waits is not: `tools/quick-updates/handover.mjs`)
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    // (lost between the install's end and now: fetched before the first page is answered. Nothing lost, as ever: a look, no more)
    await fillWhole((await caches.has(MARK)) ? FILES : SHELL, false).catch(() => false);
    const was = await readMeta('current');
    // (every version before whose page may still be on show: a page left open through two updates is two versions behind)
    if (was && was.version !== VERSION) await writeMeta('previous', [was, ...((await readMeta('previous')) ?? []).filter((x) => x.version !== was.version)]);
    await writeMeta('current', listOf());
    if ((await readMeta('next'))?.version === VERSION) await dropMeta('next');
    if (!(await pages()).length) await tidy();
    inCharge = true;
    await self.clients.claim();
  })());
});

/** The filling of an installed game, one at a time: asked for again while it runs, it is the same one. */
let filling = null;
const fillAll = () => (filling ??= fill(FILES, false).finally(() => (filling = null)));

self.addEventListener('message', (e) => {
  // (the page asks the worker in charge, which alone knows whether it has work in hand: it lets the waiting one in between two answers,
  //  never in the middle of one, and only after a rest: under a steady run of requests a browser finds no moment for the change, and the
  //  page opened next is the one that never opens. Not now, the page asks again)
  if (e.data?.kind === 'handOver') return void (!answering && Date.now() - askedLast >= REST_MS && !filling && !tidying && self.registration.waiting?.postMessage({ kind: 'takeOver' }));
  if (e.data?.kind === 'takeOver') return void self.skipWaiting();
  if (e.data?.kind !== 'installed') return;
  // (the page's word that it is installed: the mark made, and every file not yet kept fetched; one that fails is left for next time.
  //  The page says it again every minute: a browser stops a worker's work a few minutes after the last word to it)
  e.waitUntil(caches.open(MARK).then(fillAll).catch(() => {}));
});

/* ------------------------------------------------------------------ answering the page */

/** A file of this version: from what the phone holds; missing (a tab that has not used it yet, or the phone cleared it), fetched and
 *  kept if it is the content listed. */
const own = async (request, href, hash) => {
  const hit = await fromStore(href, hash);
  if (hit) return hit;
  try {
    const r = await fetch(request);
    if (r.ok && r.type === 'basic' && !request.headers.has('range')) {
      const copy = r.clone();
      copy.arrayBuffer().then(async (buf) => {
        if ((await hashOf(buf)) !== hash) return;
        await (await caches.open(STORE)).put(keyOf(hash), new Response(buf, { headers: { 'content-type': r.headers.get('content-type') ?? 'application/octet-stream' } }));
        await trim();
      }).catch(() => {});
    }
    return r;
  } catch {
    return (await caches.match(request, { ignoreSearch: true })) ?? Response.error();
  }
};

/** A file this version does not list, asked for by the page of the version before still on show: from that version's list and the
 *  store, or from an older worker's cache. */
let before = null;
let inCharge = false;
/** The page's requests being answered now. */
let answering = 0;
let askedLast = 0;
const answer = (e, res) => { answering++; askedLast = Date.now(); const done = () => { answering--; }; res.then(done, done); e.respondWith(res); };
const fromBefore = async (request) => {
  const href = bare(request.url);
  // (a browser may hand this worker the page's requests before its `activate` has been run to the end, or at all: until then the version
  //  before is still the one written down as `current`, and nothing read is kept for good)
  const lists = before ?? [await readMeta('current'), ...((await readMeta('previous')) ?? [])].filter((was) => was && was.version !== VERSION).map((was) => new Map(was.files.map((f, i) => [hrefOf(f), was.hashes.slice(i * HASH_LEN, (i + 1) * HASH_LEN)])));
  if (inCharge) before = lists;
  for (const list of lists) {
    const hash = list.get(href);
    const hit = hash && (await caches.match(keyOf(hash), { cacheName: STORE }));
    if (hit) return hit;
  }
  return caches.match(request, { ignoreSearch: true });
};

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.location.origin)) return;
  const nav = e.request.mode === 'navigate';
  // (a page opened under this worker: what the versions before left is cleared a few seconds on, if it is the only page)
  // (not held with waitUntil: a browser lets no new worker take over while the one in charge has work under way, and five seconds of it at
  //  every page left a new version installed and waiting. Stopped part of the way, the clearing is begun again at the next page)
  if (nav) void wait(5000).then(tidy).catch(() => {});
  const href = nav ? scope : bare(e.request.url);
  const hash = HASH_AT.get(href);
  if (hash) return void answer(e, own(e.request, href, hash));
  // (anything else: network first, but a connection that hangs, like a plane's, gives up after a few seconds and the saved copy is used)
  const net = fetch(e.request).then((r) => {
    if (r.ok) { const copy = r.clone(); caches.open(EXTRA).then((c) => c.put(e.request, copy)).catch(() => {}); }
    // (a file the server no longer has, a picture of the version before asked for by its page still on show)
    return r.ok ? r : fromBefore(e.request).then((hit) => hit || r);
  });
  const slow = wait(4000).then(() => fromBefore(e.request));
  answer(e, Promise.race([net.catch(() => fromBefore(e.request)), slow.then((r) => r || net)]).then((r) => r || fromBefore(e.request)).then((r) => r || Response.error()));
});
