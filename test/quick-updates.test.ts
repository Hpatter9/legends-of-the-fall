// QUICK-UPDATES (docs/notes/quick-updates.md): the service worker itself (`src/serviceWorker.js`, the file the build writes out as sw.js)
// run against a pretend browser: its caches, its network and its pages. An update fetches only the files that changed; an install cut
// off carries on; the version before stays whole until the new one is; what no version needs is cleared once the new page is the only
// one; a tab keeps its limits; the caches of the worker players have today are taken over without a file fetched twice.
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { fetchingLine, heard, QUIET_MS } from '../src/updateProgressRules';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { ASK_EVERY_MS, takeOverDue } from '../src/updateReadyRules';

const SCOPE = 'http://keep.test/game/';
const SOURCE = readFileSync('src/serviceWorker.js', 'utf8');
const hash = (b: Uint8Array) => createHash('sha256').update(b).digest('hex').slice(0, 16);
const bytes = (s: string) => new TextEncoder().encode(s);
const bare = (url: string) => { const u = new URL(url); u.search = ''; u.hash = ''; return u.href; };
const urlOf = (r: unknown): string => (typeof r === 'string' ? new URL(r, SCOPE).href : (r as { url: string }).url);

class FakeCache {
  m = new Map<string, { body: Uint8Array; type: string }>();
  async match(req: unknown, o?: { ignoreSearch?: boolean }) {
    const url = urlOf(req);
    const key = o?.ignoreSearch ? [...this.m.keys()].find((k) => bare(k) === bare(url)) : url;
    const e = key ? this.m.get(key) : undefined;
    return e ? new Response(e.body as BodyInit, { headers: { 'content-type': e.type } }) : undefined;
  }
  async put(req: unknown, res: Response) { this.m.set(urlOf(req), { body: new Uint8Array(await res.arrayBuffer()), type: res.headers.get('content-type') ?? '' }); }
  async delete(req: unknown) { return this.m.delete(urlOf(req)); }
  async keys() { return [...this.m.keys()].map((url) => ({ url })); }
}
class FakeCaches {
  all = new Map<string, FakeCache>();
  async open(name: string) { if (!this.all.has(name)) this.all.set(name, new FakeCache()); return this.all.get(name)!; }
  async has(name: string) { return this.all.has(name); }
  async keys() { return [...this.all.keys()]; }
  async delete(name: string) { return this.all.delete(name); }
  async match(req: unknown, o?: { cacheName?: string; ignoreSearch?: boolean }) {
    if (o?.cacheName) return this.all.get(o.cacheName)?.match(req, o);
    for (const c of this.all.values()) { const r = await c.match(req, o); if (r) return r; }
    return undefined;
  }
}

/** A version: its files by path ('.' is the page), as the server holds them. */
type Files = Record<string, string>;
const version = (n: number, changed: Files = {}): Files => {
  const f: Files = { '.': `page ${n}`, 'index.html': `page ${n}`, 'game.js': `code ${n}`, 'manifest.webmanifest': 'manifest', 'fonts/a.woff2': 'font' };
  for (let i = 0; i < 40; i++) f[`art/pic${i}.webp`] = `picture ${i}`;
  return { ...f, ...changed };
};
const SHELL = ['.', 'index.html', 'game.js', 'manifest.webmanifest', 'fonts/a.woff2'];

/** A phone: its caches, the server it reaches, its open pages, and the workers it has been given. */
class Phone {
  caches = new FakeCaches();
  server: Files = {};
  online = true;
  /** Fetches still allowed before the connection drops (Infinity: it holds). */
  budget = Infinity;
  fetched: string[] = [];
  pages: object[] = [];
  active: Worker | null = null;
  /** A new worker installed and waiting to be let in, as the worker in charge sees it. */
  waiting: { postMessage: (m: unknown) => void } | null = null;
  /** How often a worker has asked to be put in charge at once. */
  skipped = 0;
  /** The new worker, installed and not yet in charge. */
  coming: Worker | null = null;
  /** What happens on the phone between a new worker's install and its taking over. */
  beforeActivate: () => Promise<void> = async () => undefined;

  fetch = async (req: unknown): Promise<Response> => {
    const path = decodeURIComponent(bare(urlOf(req)).slice(SCOPE.length)) || '.';
    if (!this.online || this.budget <= 0) throw new TypeError('Failed to fetch');
    this.budget--;
    const body = this.server[path];
    if (body === undefined) return new Response('', { status: 404 });
    this.fetched.push(path);
    // (a file of the page's own site: `basic`, as a browser marks it)
    const res = new Response(bytes(body) as BodyInit, { headers: { 'content-type': path.endsWith('.webp') ? 'image/webp' : 'text/plain' } });
    const basic = (r: Response): Response => { Object.defineProperty(r, 'type', { value: 'basic' }); const clone = r.clone.bind(r); r.clone = () => basic(clone()); return r; };
    return basic(res);
  };

  /** The worker of a version, as the build writes it, loaded but not yet installed. */
  boot(name: string, files: Files, source = SOURCE): Worker {
    const paths = Object.keys(files);
    const code = source
      .replace("'__VERSION__'", JSON.stringify(name))
      .replace('__FILES__', JSON.stringify(paths))
      .replace("'__HASHES__'", `'${paths.map((p) => hash(bytes(files[p]))).join('')}'`)
      .replace("'__SIZES__'", `'${paths.map((p) => Math.ceil(bytes(files[p]).length / 1024).toString(36)).join(',')}'`)
      .replace('__SHELL__', JSON.stringify(SHELL));
    const on: Record<string, (e: unknown) => void> = {};
    const self = {
      registration: Object.defineProperty({ scope: SCOPE }, 'waiting', { get: () => this.waiting }),
      location: { origin: new URL(SCOPE).origin },
      navigator: { onLine: true },
      addEventListener: (type: string, fn: (e: unknown) => void) => (on[type] = fn),
      skipWaiting: async () => void this.skipped++,
      clients: { matchAll: async () => this.pages, claim: async () => undefined },
    };
    // (the worker's waits, its retries' and the few seconds before it clears, pass at once)
    // (a limit of half a minute or more, which only a dead connection comes to, passes in a moment)
    const soon = (fn: () => void, ms = 0) => setTimeout(fn, ms >= 30000 ? 30 : 0);
    new Function('self', 'caches', 'fetch', 'setTimeout', code)(self, this.caches, this.fetch, soon);
    return { name, on };
  }

  /** One event to a worker, waited to its end. Throws if what it waited on failed. */
  private async send(w: Worker, type: string, e: Record<string, unknown> = {}): Promise<Response | undefined> {
    const waits: Promise<unknown>[] = [];
    let answer: Promise<Response> | undefined;
    w.on[type]?.({ ...e, waitUntil: (p: Promise<unknown>) => waits.push(p), respondWith: (p: Promise<Response>) => (answer = Promise.resolve(p)) });
    const res = answer ? await answer : undefined;
    await Promise.all(waits);
    return res;
  }

  /** A new version found: installed, and, only if its install ends well, put in charge. True when it took over. */
  async update(name: string, files: Files, source = SOURCE): Promise<boolean> {
    this.server = files;
    const w = this.boot(name, files, source);
    try {
      await this.send(w, 'install');
    } catch {
      return false;
    }
    this.coming = w;
    await this.beforeActivate();
    await this.send(w, 'activate');
    this.active = w;
    return true;
  }
  /** The browser stops the worker in charge and starts it again (a `fetch` changed since is the one it sees). */
  reboot(name: string, files: Files): void { this.active = this.boot(name, files); }
  /** The page says it is installed (opened from the Home Screen). */
  said = () => this.send(this.active!, 'message', { data: { kind: 'installed' } });
  /** The page asks for a file. */
  async get(path: string): Promise<{ ok: boolean; text: string }> {
    const r = await this.send(this.active!, 'fetch', { request: new Request(new URL(path, SCOPE).href) });
    if (!r || r.type === 'error') return { ok: false, text: '' };
    return { ok: r.ok, text: r.ok ? await r.text() : '' };
  }
  /** A page is opened (the only one, unless `beside`), and the few seconds after it pass. */
  async open(beside = false): Promise<string> {
    this.pages = beside ? [...this.pages, {}] : [{}];
    const r = await this.send(this.active!, 'fetch', { request: { method: 'GET', url: SCOPE, mode: 'navigate', headers: new Headers() } });
    const text = r ? await r.text() : '';
    // (the clearing a few seconds on is not held by the worker: given its time here)
    await new Promise((ok) => setTimeout(ok, 40));
    return text;
  }
  stored = (name = 'legends-store') => this.caches.all.get(name)?.m.size ?? 0;
  /** Every file of a version, asked for with no connection: those it could not give. */
  async missingOffline(files: Files): Promise<string[]> {
    const was = this.online;
    this.online = false;
    const out: string[] = [];
    for (const p of Object.keys(files)) { const r = await this.get(p); if (!r.ok || r.text !== files[p]) out.push(p); }
    this.online = was;
    return out;
  }
}
interface Worker { name: string; on: Record<string, (e: unknown) => void> }

/** A phone with a version installed as an app: the whole game kept. */
async function installed(files: Files, name = 'v1'): Promise<Phone> {
  const p = new Phone();
  assert.equal(await p.update(name, files), true);
  await p.open();
  await p.said();
  p.fetched = [];
  return p;
}
const unique = (files: Files) => new Set(Object.values(files)).size;

describe('QUICK-UPDATES: the first visit', () => {
  it('a browser tab keeps the shell, then what the game asks for', async () => {
    const v1 = version(1);
    const p = new Phone();
    assert.equal(await p.update('v1', v1), true);
    assert.deepEqual([...new Set(p.fetched)].sort(), ['.', 'game.js', 'fonts/a.woff2', 'manifest.webmanifest'].sort(), 'the shell, the page fetched once for its two names');
    await p.open();
    const before = p.stored();
    assert.equal((await p.get('art/pic3.webp')).text, 'picture 3');
    // (the copy is put away behind the answer: waited for, not timed, or a busy machine reads the store too soon)
    for (let i = 0; i < 400 && p.stored() === before; i++) await new Promise((ok) => setTimeout(ok, 5));
    assert.equal(p.stored(), before + 1, 'the picture asked for is put in the store');
    p.online = false;
    assert.equal((await p.get('art/pic3.webp')).text, 'picture 3', 'kept as it was used');
    assert.equal((await p.get('art/pic4.webp')).ok, false, 'one never used is not there offline: a tab keeps only what it has shown');
    assert.equal(await p.open(), 'page 1', 'the page opens with no connection');
    assert.equal((await p.get('./?seed=7')).text, 'page 1', 'and so does the page asked for with a seed');
  });
  it('an installed game keeps every file, each once', async () => {
    const v1 = version(1);
    const p = await installed(v1);
    assert.equal(p.stored(), unique(v1));
    assert.deepEqual(await p.missingOffline(v1), []);
    assert.equal(await p.caches.has('legends-installed'), true);
  });
  it('a file the page asked for while the rest were being fetched is not fetched a second time', async () => {
    const v1 = version(1);
    const p = new Phone();
    await p.update('v1', v1);
    await p.open();
    p.fetched = [];
    const real = p.fetch;
    let asked: Promise<unknown> | null = null;
    // (the filling is under way, its list made: the page loads the last picture, and the worker keeps it)
    p.fetch = async (req) => {
      if (asked && !urlOf(req).endsWith('pic39.webp')) await asked;
      else if (!asked) {
        asked = (async () => {
          await p.get('art/pic39.webp');
          for (let i = 0; i < 400 && !(await (await p.caches.open('legends-store')).match(`${SCOPE}__f/${hash(bytes('picture 39'))}`)); i++) await new Promise((ok) => setTimeout(ok, 1));
        })();
        await asked;
      }
      return real(req);
    };
    p.reboot('v1', v1);
    await p.said();
    assert.equal(p.fetched.filter((f) => f === 'art/pic39.webp').length, 1, 'sent once: the store is looked in again before each fetch');
    assert.equal(p.stored(), unique(v1), 'and the whole game is kept');
    assert.deepEqual(await p.missingOffline(v1), []);
  });
  it('an install cut off half way carries on from where it stopped', async () => {
    const v1 = version(1);
    const p = new Phone();
    await p.update('v1', v1);
    await p.open();
    p.fetched = [];
    p.budget = 20;
    await p.said();
    const first = p.fetched.length;
    assert.ok(first > 0 && first < 40, `${first} files before the connection dropped`);
    assert.ok(p.stored() < unique(v1));
    p.budget = Infinity;
    p.fetched = [];
    await p.said();
    assert.equal(p.fetched.length, 40 - first, 'only the rest are fetched');
    assert.equal(new Set(p.fetched).size, p.fetched.length, 'none twice');
    assert.deepEqual(await p.missingOffline(v1), []);
  });
});

describe('QUICK-UPDATES: an update', () => {
  const changed: Files = { '.': 'page 2', 'index.html': 'page 2', 'game.js': 'code 2' };
  for (let i = 0; i < 8; i++) changed[`art/pic${i}.webp`] = `picture ${i}, painted again`;

  it('fetches only the files whose content is new', async () => {
    const v1 = version(1);
    const v2 = version(2, changed);
    const p = await installed(v1);
    assert.equal(await p.update('v2', v2), true);
    assert.deepEqual([...p.fetched].sort(), ['.', 'game.js', ...Array.from({ length: 8 }, (_, i) => `art/pic${i}.webp`)].sort(), 'ten files, of forty-five');
    await p.open();
    assert.deepEqual(await p.missingOffline(v2), []);
    assert.equal(p.stored(), unique(v2), 'and what only the version before needed is cleared');
  });
  it('a file that moved to another name with the same content is not fetched again', async () => {
    const v1 = version(1);
    const v2 = version(1);
    delete v2['art/pic0.webp'];
    v2['art/renamed.webp'] = 'picture 0';
    const p = await installed(v1);
    await p.update('v2', v2);
    assert.deepEqual(p.fetched, []);
    assert.equal((await p.get('art/renamed.webp')).text, 'picture 0');
  });
  it('cut off half way, the version before still plays, whole, with no connection; the next try fetches only the rest', async () => {
    const v1 = version(1);
    const v2 = version(2, changed);
    const p = await installed(v1);
    p.budget = 5;
    assert.equal(await p.update('v2', v2), false, 'the new version does not take over');
    const got = p.fetched.length;
    assert.ok(got > 0 && got < 10);
    assert.equal(p.active!.name, 'v1');
    assert.deepEqual(await p.missingOffline(v1), [], 'every file of the version before is still there');
    assert.equal(await p.open(), 'page 1');
    assert.deepEqual(await p.missingOffline(v1), [], 'and still after its page is opened again: what the new one has fetched is kept, what the old one needs is too');
    p.budget = Infinity;
    p.fetched = [];
    assert.equal(await p.update('v2', v2), true);
    assert.equal(p.fetched.length, 10 - got, 'only the files not yet fetched');
    await p.open();
    assert.deepEqual(await p.missingOffline(v2), []);
    assert.equal(p.stored(), unique(v2));
  });
  it('a server that never answers, or stops half way through a file, holds nothing for good: the install ends, and the next carries on', async () => {
    const v1 = version(1);
    const v2 = version(2, changed);
    for (const how of ['no answer', 'half a file']) {
      const p = await installed(v1);
      const real = p.fetch;
      let dead = true;
      p.fetch = async (req) => {
        if (!dead || !urlOf(req).endsWith('art/pic6.webp')) return real(req);
        const signal = (req as Request).signal;
        const stopped = new Promise<never>((_, no) => signal.addEventListener('abort', () => no(new TypeError('aborted'))));
        if (how === 'no answer') return stopped;
        return new Response(new ReadableStream({ start: (c) => { c.enqueue(bytes('pic')); stopped.catch((e) => c.error(e)); } }));
      };
      assert.equal(await p.update('v2', v2), false, `${how}: it ends`);
      assert.deepEqual(await p.missingOffline(v1), [], 'the version before is whole');
      dead = false;
      assert.equal(await p.update('v2', v2), true);
      assert.deepEqual(await p.missingOffline(v2), []);
    }
  });
  it('one file that fails is tried again, not the whole install', async () => {
    const v1 = version(1);
    const v2 = version(2, changed);
    const p = await installed(v1);
    let dropped = 0;
    const real = p.fetch;
    p.fetch = async (req) => { if (urlOf(req).endsWith('art/pic3.webp') && dropped++ < 2) throw new TypeError('Failed to fetch'); return real(req); };
    assert.equal(await p.update('v2', v2), true);
    assert.equal(dropped, 3, 'two failures, then it came');
    assert.equal(p.fetched.length, 10);
  });
  it('a file of another version on the server (a release half way out) is never kept under this version\'s name', async () => {
    const v1 = version(1);
    const v2 = version(2, changed);
    const p = await installed(v1);
    const half = { ...v2, 'game.js': 'code 3' };
    p.server = half;
    const w = p.boot('v2', v2);
    await assert.rejects(async () => { const waits: Promise<unknown>[] = []; w.on.install({ waitUntil: (x: Promise<unknown>) => waits.push(x) }); await Promise.all(waits); });
    assert.equal(p.active!.name, 'v1');
    assert.deepEqual(await p.missingOffline(v1), []);
    assert.ok(![...p.caches.all.get('legends-store')!.m.values()].some((e) => new TextDecoder().decode(e.body) === 'code 3'));
  });
  it('a page of the version before, still on show, gets its own files until a new page is the only one', async () => {
    const v1 = version(1, { 'art/old-ABCDEFGH.webp': 'an old painting' });
    const v2 = version(2, { ...changed, 'art/new-HGFEDCBA.webp': 'a new painting' });
    const p = await installed(v1);
    assert.equal(await p.update('v2', v2), true);
    // (the old page is still the one on show: nothing is cleared, and the server no longer has its picture)
    assert.equal((await p.get('art/old-ABCDEFGH.webp')).text, 'an old painting');
    p.online = false;
    assert.equal((await p.get('art/old-ABCDEFGH.webp')).text, 'an old painting', 'with no connection too');
    p.online = true;
    // (a second page beside it: still nothing cleared)
    await p.open(true);
    assert.equal((await p.get('art/old-ABCDEFGH.webp')).text, 'an old painting');
    // (the new page alone: cleared)
    await p.open();
    assert.equal((await p.get('art/old-ABCDEFGH.webp')).ok, false);
    assert.equal(p.stored(), unique(v2));
  });
  it('asked by the old page before its takeover has been run, the new worker still finds the old page\'s files', async () => {
    const v1 = version(1, { 'art/old-ABCDEFGH.webp': 'an old painting' });
    const p = await installed(v1);
    // (a browser does this: requests are handed to the new worker while its `activate` is still to come)
    p.beforeActivate = async () => {
      const was = p.active;
      p.active = p.coming;
      assert.equal((await p.get('art/old-ABCDEFGH.webp')).text, 'an old painting');
      p.active = was;
    };
    assert.equal(await p.update('v2', version(2, changed)), true);
    assert.equal((await p.get('art/old-ABCDEFGH.webp')).text, 'an old painting', 'and after it');
  });
  it('the old worker\'s clearing, come late, as the new version is already in charge, takes nothing of the new one\'s', async () => {
    const v2 = version(2, changed);
    const p = await installed(version(1));
    const was = p.active;
    assert.equal(await p.update('v2', v2), true);
    const now = p.active;
    p.active = was;
    await p.open();
    p.active = now;
    assert.deepEqual(await p.missingOffline(v2), []);
  });
  it('a page left open through two updates still gets its own files', async () => {
    const v1 = version(1, { 'art/first-AAAAAAAA.webp': 'the first painting' });
    const v2 = version(2, { ...changed, 'art/second-BBBBBBBB.webp': 'the second painting' });
    const v3 = version(3, { ...changed, 'art/third-CCCCCCCC.webp': 'the third painting' });
    const p = await installed(v1);
    assert.equal(await p.update('v2', v2), true);
    assert.equal(await p.update('v3', v3), true);
    p.online = false;
    assert.equal((await p.get('art/first-AAAAAAAA.webp')).text, 'the first painting');
    assert.equal((await p.get('art/second-BBBBBBBB.webp')).text, 'the second painting');
    p.online = true;
    await p.open();
    assert.equal(p.stored(), unique(v3), 'and all of it is cleared once the new page is the only one');
  });
  it('the version in charge clears nothing a newer one has fetched so far', async () => {
    const v1 = version(1);
    const v2 = version(2, changed);
    const p = await installed(v1);
    p.budget = 6;
    assert.equal(await p.update('v2', v2), false);
    const kept = p.stored();
    await p.open();
    assert.equal(p.stored(), kept, 'the page opened under the old worker: the new one\'s files so far are left');
    p.budget = Infinity;
    p.fetched = [];
    await p.update('v2', v2);
    assert.equal(p.fetched.length, 10 - 6);
  });
  it('a browser tab keeps what it had of the files that did not change, and its limit', async () => {
    const v1 = version(1);
    const v2 = version(2, changed);
    const p = new Phone();
    await p.update('v1', v1);
    await p.open();
    const before = p.stored();
    for (const f of ['art/pic2.webp', 'art/pic20.webp', 'art/pic21.webp']) await p.get(f);
    for (let i = 0; i < 400 && p.stored() < before + 3; i++) await new Promise((ok) => setTimeout(ok, 5));
    p.fetched = [];
    assert.equal(await p.update('v2', v2), true);
    assert.deepEqual([...p.fetched].sort(), ['.', 'game.js'], 'the shell\'s changed files, nothing more: a tab is not sent the whole game');
    await p.open();
    p.online = false;
    assert.equal((await p.get('art/pic20.webp')).text, 'picture 20', 'a picture that did not change is still kept');
    assert.equal((await p.get('art/pic2.webp')).ok, false, 'one painted again is fetched when next used');
    assert.equal(await p.caches.has('legends-installed'), false);
    assert.match(SOURCE, /const RUNTIME_CAP = 1500;/);
    assert.match(SOURCE, /if \(\+\+puts % 50 \|\| \(await caches\.has\(MARK\)\)\) return;/, 'an installed game is never trimmed');
    assert.match(SOURCE, /keys\.filter\(\(k\) => !SHELL_HASHES\.has\(/, 'the shell is never given up');
  });
});

describe('QUICK-UPDATES: the upgrade from the worker players have today', () => {
  /** A phone as today's worker leaves it: one cache a version, each file under its own address, and the installed mark. */
  const today = async (files: Files, share = 1): Promise<Phone> => {
    const p = new Phone();
    const c = await p.caches.open('legends-0.793.0 · old');
    const paths = Object.keys(files);
    for (const f of paths.slice(0, Math.ceil(paths.length * share))) await c.put(new URL(f, SCOPE).href, new Response(bytes(files[f]) as BodyInit, { headers: { 'content-type': 'text/plain' } }));
    await p.caches.open('legends-installed');
    p.pages = [{}];
    return p;
  };
  const v2 = version(2, { 'art/pic5.webp': 'picture 5, painted again' });

  it('fetches only what changed, and plays whole with no connection at once', async () => {
    const p = await today(version(1));
    assert.equal(await p.update('v2', v2), true);
    assert.deepEqual([...p.fetched].sort(), ['.', 'art/pic5.webp', 'game.js'], 'three files of forty-five: the rest are read from the old cache where they lie');
    assert.equal(p.stored('legends-0.793.0 · old'), Object.keys(version(1)).length, 'nothing of the old cache is touched while its page is on show');
    assert.deepEqual(await p.missingOffline(v2), []);
  });
  it('once the new page is the only one, the old cache is taken in a file at a time and dropped: never two whole games', async () => {
    const p = await today(version(1));
    await p.update('v2', v2);
    let most = 0;
    const store = await p.caches.open('legends-store');
    const put = store.put.bind(store);
    store.put = async (req, res) => { await put(req, res); most = Math.max(most, p.stored() + p.stored('legends-0.793.0 · old')); };
    await p.open();
    assert.equal(await p.caches.has('legends-0.793.0 · old'), false, 'the old cache is gone');
    assert.equal(p.stored(), unique(v2));
    assert.ok(most <= Object.keys(version(1)).length + 4, `at most ${most} files held at once`);
    assert.deepEqual(await p.missingOffline(v2), []);
    assert.equal(await p.caches.has('legends-installed'), true, 'the mark outlives the upgrade');
  });
  it('an old cache that holds only part of the game (the phone cleared some) is used for what it has', async () => {
    const p = await today(version(1), 0.5);
    assert.equal(await p.update('v2', v2), true);
    assert.ok(p.fetched.length > 3 && p.fetched.length < 30, `${p.fetched.length} fetched`);
    await p.open();
    assert.deepEqual(await p.missingOffline(v2), []);
  });
  it('a file of the old cache whose content is not the one listed is fetched, not trusted', async () => {
    const p = await today({ ...version(1), 'art/pic9.webp': 'something else under the same name' });
    await p.update('v2', v2);
    assert.ok(p.fetched.includes('art/pic9.webp'));
    assert.equal((await p.get('art/pic9.webp')).text, 'picture 9');
  });
});

describe('QUICK-UPDATES: the worker in charge clears caches it does not know (0.795 to 0.797)', () => {
  // (that worker, a few seconds after a page opens, deletes every cache but its own and the mark: the shared store and the records too,
  //  should they be there from an install begun before)
  const wipe = async (p: Phone) => { for (const k of await p.caches.keys()) if (k !== 'legends-0.797.0 · old' && k !== 'legends-installed') await p.caches.delete(k); };
  const phone = async (files: Files): Promise<Phone> => {
    const p = new Phone();
    const c = await p.caches.open('legends-0.797.0 · old');
    for (const f of Object.keys(files)) await c.put(new URL(f, SCOPE).href, new Response(bytes(files[f]) as BodyInit));
    await p.caches.open('legends-installed');
    p.pages = [{}];
    return p;
  };
  const changed: Files = {};
  for (let i = 0; i < 20; i++) changed[`art/pic${i}.webp`] = `picture ${i}, painted again`;
  for (const at of [1, 9, 20]) it(`the store wiped as file ${at} is fetched: the new version still takes over only when whole`, async () => {
    const v2 = version(2, changed);
    const p = await phone(version(1));
    const real = p.fetch;
    let n = 0;
    p.fetch = async (req) => { const r = await real(req); if (++n === at) await wipe(p); return r; };
    assert.equal(await p.update('v2', v2), true);
    assert.deepEqual(await p.missingOffline(v2), [], 'every file is there with no connection the moment it takes over');
    await p.open();
    assert.deepEqual(await p.missingOffline(v2), []);
    assert.equal(p.stored(), unique(v2));
  });
  it('wiped after the install has ended, before the new worker is in charge: what was lost is fetched as it takes over', async () => {
    const v2 = version(2, changed);
    const p = await phone(version(1));
    p.beforeActivate = () => wipe(p);
    assert.equal(await p.update('v2', v2), true);
    assert.deepEqual(await p.missingOffline(v2), []);
  });
});

describe('QUICK-UPDATES: the handover', () => {
  it('a new version pushes in only over the worker of before; else it waits until the page asks', async () => {
    const skips = async (p: Phone, name: string, files: Files) => { p.server = files; const w = p.boot(name, files); const waits: Promise<unknown>[] = []; w.on.install({ waitUntil: (x: Promise<unknown>) => waits.push(x) }); await Promise.all(waits); const at = p.skipped; w.on.message({ data: { kind: 'takeOver' }, waitUntil: () => undefined }); return [at, p.skipped]; };
    const p = await installed(version(1));
    p.skipped = 0;
    assert.deepEqual(await skips(p, 'v2', version(2)), [0, 1], 'it waits, and takes over when asked');
    const q = new Phone();
    await (await q.caches.open('legends-0.797.0 · old')).put(SCOPE, new Response('page 1'));
    assert.equal((await skips(q, 'v2', version(2)))[0], 1, 'the old page cannot ask');
  });
  it('the worker in charge lets the new one in only with nothing in hand', async () => {
    const p = await installed(version(1));
    const told: unknown[] = [];
    p.waiting = { postMessage: (m) => told.push(m) };
    const ask = () => p.active!.on.message({ data: { kind: 'handOver' }, waitUntil: () => undefined });
    let answered: Promise<unknown> = Promise.resolve();
    p.active!.on.fetch({ request: new Request(new URL('art/pic1.webp', SCOPE).href), respondWith: (r: Promise<unknown>) => (answered = r), waitUntil: () => undefined });
    ask();
    assert.deepEqual(told, [], 'an answer under way: not now');
    await answered;
    await new Promise((ok) => setTimeout(ok, 5));
    ask();
    assert.deepEqual(told, [], 'nor straight after one');
    const now = Date.now;
    Date.now = () => now() + 2500;
    try { ask(); } finally { Date.now = now; }
    assert.deepEqual(told, [{ kind: 'takeOver' }], 'after a rest, yes');
  });
  it('the page asks from the home screen alone, never in a fight, and not over and over', () => {
    assert.equal(takeOverDue({ home: true, fighting: false, sinceAsked: ASK_EVERY_MS }), true);
    assert.equal(takeOverDue({ home: false, fighting: false, sinceAsked: 1e9 }), false);
    assert.equal(takeOverDue({ home: true, fighting: true, sinceAsked: 1e9 }), false);
    assert.equal(takeOverDue({ home: true, fighting: false, sinceAsked: 500 }), false);
    assert.match(readFileSync('src/updateReady.ts', 'utf8'), /export function offerUpdate\(\): void \{\n  askTakeOver\(\);/);
  });
});

describe('UPDATE-PROGRESS: how far a new version has come', () => {
  const MB = 1048576;
  it('the line says how many of how many megabytes; nothing on the first visit, once it has ended, or when no word comes for a minute', () => {
    const f = heard(null, { kind: 'fetching', done: 4.4 * MB, of: 10.2 * MB }, 1000, true);
    assert.equal(fetchingLine(f, 1500), 'Fetching the new version, 4 of 10 MB');
    assert.equal(fetchingLine(heard(f, { kind: 'fetching', done: 11 * MB, of: 10.2 * MB }, 1000, true), 1500), 'Fetching the new version, 10 of 10 MB');
    assert.equal(fetchingLine(heard(f, { kind: 'fetching', done: 5, of: 9000 }, 1000, true), 1500), 'Fetching the new version');
    assert.equal(fetchingLine(f, 1000 + QUIET_MS + 1), null, 'cut off');
    assert.equal(heard(f, { kind: 'fetching', end: true }, 2000, true), null);
    assert.equal(heard(null, { kind: 'fetching', done: 1, of: 10 * MB }, 1000, false), null, 'the first visit fetches the game itself');
    assert.equal(heard(f, { kind: 'other' }, 2000, true), f);
    assert.equal(fetchingLine(null, 0), null);
  });
  it('the new version\'s worker tells the open pages what an update comes to, and its end; a failed one ends too; no update, no word', async () => {
    const v1 = version(1);
    const big = 'x'.repeat(300 * 1024);
    const p = await installed(v1);
    const said: { kind: string; done?: number; of?: number; end?: boolean }[] = [];
    p.pages = [{ postMessage: (m: never) => said.push(m) }];
    const flushed = () => new Promise((ok) => setTimeout(ok, 20));
    assert.equal(await p.update('v2', version(2, { 'art/pic7.webp': big })), true);
    await flushed();
    assert.ok(said.length >= 2 && said.every((m) => m.kind === 'fetching'));
    assert.equal(said[0].done, 0);
    assert.ok(said[0].of! >= 300 * 1024 && said[0].of! < 310 * 1024, `the changed files alone: ${said[0].of}`);
    assert.equal(said.at(-1)!.end, true);
    said.length = 0;
    p.budget = 0;
    assert.equal(await p.update('v3', version(3, { 'art/pic7.webp': big })), false);
    await flushed();
    assert.equal(said.at(-1)!.end, true, 'cut off: the line goes');
  });
});

describe('QUICK-UPDATES: the build', () => {
  const build = readFileSync('build.mjs', 'utf8');
  it('writes this worker with each file\'s hash, sixteen characters a file', () => {
    assert.match(build, /readFileSync\('src\/serviceWorker\.js', 'utf8'\)/);
    assert.match(build, /createHash\('sha256'\)\.update\(readFileSync\(.*\)\)\.digest\('hex'\)\.slice\(0, 16\)/);
    assert.match(SOURCE, /const HASH_LEN = 16;/);
    for (const hole of ["'__VERSION__'", '__FILES__', "'__HASHES__'", "'__SIZES__'", '__SHELL__']) assert.ok(SOURCE.includes(hole) && build.includes(hole), hole);
  });
  it('the shell is the page, the code, the manifest, the icons and the fonts', () => {
    assert.match(build, /const SHELL = eval\(`\['\.', 'index\.html', 'game\.js', \$\{EARLY\.map[^\n]*?, 'manifest\.webmanifest', 'icon-192\.png', 'icon-512\.png', 'icon-maskable-512\.png', \$\{FONTS/);
  });
  it('a few files at a time, each tried again', () => {
    assert.match(SOURCE, /const AT_ONCE = 6;/);
    assert.match(SOURCE, /const TRIES = 4;/);
  });
});
