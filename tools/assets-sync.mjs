#!/usr/bin/env node
// Copies the shared art and sound this game uses out of the asset library (chronos-assets), at one fixed version.
// The list is assets.config.json at the game's root. The same script is in every game; its master is
// tools/assets-sync.mjs in chronos-assets. Plain Node 18 or later and git, nothing to install.
//
//   node tools/assets-sync.mjs                  copy what the list names, and remove what it no longer names
//   node tools/assets-sync.mjs --find "dragon"  search the library, at this game's version
//   node tools/assets-sync.mjs --check          change nothing: are the committed files what the list asks for?
//   node tools/assets-sync.mjs --force          also replace a copied file somebody has edited
//
// It reads the exact version named in the config, from the checkout beside this one if that has it (whatever branch
// or state it is in: it is only read), and from GitHub through your own git login if not. It only ever replaces or
// deletes files it made itself, which it lists in <dest>/assets-manifest.json.
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, lstatSync, mkdirSync, readFileSync, readdirSync, realpathSync, renameSync, rmSync, rmdirSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, extname, isAbsolute, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const GAME = join(dirname(fileURLToPath(import.meta.url)), '..');
const MANIFEST = 'assets-manifest.json';
const OWN = 'Own work';

const args = process.argv.slice(2);
const has = (f) => args.includes(f);
const find = has('--find') ? (args[args.indexOf('--find') + 1] ?? '') : null;

class Stop extends Error {}
const stop = (message) => { throw new Stop(message); };
const hash = (b) => createHash('sha256').update(b).digest('hex');
/** Does a file on disk hold what was copied in? Git on Windows may have given a text file its own line endings since. */
const holds = (b, sha256, path) => hash(b) === sha256 || (/\.(json|svg|md)$/i.test(path) && hash(Buffer.from(b.toString('latin1').replace(/\r\n/g, '\n'), 'latin1')) === sha256);
const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

// ---- git, reading only

const ENV = { ...process.env };
for (const k of ['GIT_DIR', 'GIT_WORK_TREE', 'GIT_INDEX_FILE', 'GIT_OBJECT_DIRECTORY', 'GIT_COMMON_DIR', 'GIT_PREFIX']) delete ENV[k];
function git(repo, params, { input, optional, login } = {}) {
  const r = spawnSync('git', ['-C', repo, ...params], { env: ENV, input, maxBuffer: 2 ** 30, stdio: ['pipe', 'pipe', login ? 'inherit' : 'pipe'] });
  if (r.error) stop(r.error.code === 'ENOENT' ? 'git is not installed, or not on the PATH.' : `git ${params[0]}: ${r.error.message}`);
  if (r.status === 0) return r.stdout;
  if (optional) return null;
  return stop(`git ${params[0]} failed in ${repo}${r.stderr?.length ? `:\n${r.stderr}` : '.'}`);
}
/** The commit a tag or a full commit id names in a repository, or null. Never a branch: a branch moves. */
function commitOf(repo, version) {
  const name = /^[0-9a-f]{40}$/.test(version) ? version : `refs/tags/${version}`;
  return git(repo, ['rev-parse', '--verify', '--quiet', '--end-of-options', `${name}^{commit}`], { optional: true })?.toString().trim() || null;
}
/** Where to read the library from: { repo, commit, cached }. */
function library(config) {
  const local = config.local ? resolve(GAME, config.local) : null;
  if (local && existsSync(local)) {
    const commit = commitOf(local, config.version);
    if (commit) return { repo: local, commit, cached: false };
    console.log(`${config.local} doesn't have ${config.version}: reading it from GitHub.`);
  }
  const repo = join(homedir(), '.cache', 'game-assets', slug(config.library));
  if (!existsSync(join(repo, 'HEAD'))) {
    mkdirSync(repo, { recursive: true });
    git(repo, ['init', '--quiet', '--bare']);
    git(repo, ['remote', 'add', 'origin', config.library]);
    git(repo, ['config', 'remote.origin.promisor', 'true']);
    git(repo, ['config', 'remote.origin.partialclonefilter', 'blob:none']);
  }
  let commit = commitOf(repo, config.version);
  if (!commit) {
    const what = /^[0-9a-f]{40}$/.test(config.version) ? config.version : `refs/tags/${config.version}:refs/tags/${config.version}`;
    // (the list of files only: the files the game uses are fetched below, not the whole library)
    if (git(repo, ['fetch', '--quiet', '--no-tags', '--depth', '1', '--filter=blob:none', 'origin', what], { optional: true, login: true }) === null) {
      stop(`Couldn't read ${config.version} from ${config.library}. Check the version exists there and that your git login can open the repository.`);
    }
    commit = commitOf(repo, config.version);
  }
  return commit ? { repo, commit, cached: true } : stop(`${config.library} has no version ${config.version}.`);
}
/** The bytes of many files at once, by their object ids, exactly as they are stored. */
function read({ repo, cached }, oids) {
  const out = new Map();
  const want = [...new Set(oids)];
  if (cached && want.length > 1) {
    git(repo, ['-c', 'fetch.negotiationAlgorithm=noop', 'fetch', '--quiet', '--no-tags', '--no-write-fetch-head', '--filter=blob:none', '--stdin', 'origin'], { input: want.join('\n') + '\n', optional: true, login: true });
  }
  for (let i = 0; i < want.length; i += 200) {
    const b = git(repo, ['cat-file', '--batch'], { input: want.slice(i, i + 200).join('\n') + '\n' });
    for (let p = 0; p < b.length; ) {
      const end = b.indexOf(10, p);
      const [oid, kind, size] = b.toString('latin1', p, end).split(' ');
      if (kind !== 'blob') stop(`The library is missing an object it names (${oid}).`);
      out.set(oid, b.subarray(end + 1, end + 1 + Number(size)));
      p = end + 2 + Number(size);
    }
  }
  return out;
}

// ---- the list

function readConfig() {
  const path = join(GAME, 'assets.config.json');
  if (!existsSync(path)) stop('There is no assets.config.json at the root of this game.');
  let c;
  try { c = JSON.parse(readFileSync(path, 'utf8')); } catch (e) { stop(`assets.config.json is not valid JSON: ${e.message}`); }
  const text = (v) => typeof v === 'string' && v !== '';
  for (const k of ['library', 'version', 'dest']) if (!text(c[k])) stop(`assets.config.json needs "${k}".`);
  if (/^[^/]*:\/\/[^/]*@/.test(c.library)) stop('assets.config.json: "library" must not hold a user name or token.');
  if (!/^[0-9a-f]{40}$|^v\d[\w.-]*$/.test(c.version)) stop(`assets.config.json: "version" must be a tag such as v1.0.0, or a full 40-character commit, not "${c.version}".`);
  for (const k of ['assets', 'folders']) {
    c[k] ??= [];
    if (!Array.isArray(c[k]) || !c[k].every(text)) stop(`assets.config.json: "${k}" must be a list of names.`);
  }
  c.folders = c.folders.map((f) => f.replace(/^games\//, '').replace(/\/+$/, ''));
  return c;
}
/** A path inside `root`, or an error: nothing here may ever write or delete outside its own folder. */
function inside(root, path) {
  const full = resolve(root, path);
  const rel = relative(root, full);
  if (!rel || rel.startsWith('..') || isAbsolute(rel) || isAbsolute(path)) stop(`"${path}" is outside ${root}.`);
  return full;
}
function readManifest(dest) {
  const path = join(dest, MANIFEST);
  if (!existsSync(path)) return null;
  const m = JSON.parse(readFileSync(path, 'utf8'));
  for (const f of Object.keys(m.files)) inside(dest, f);
  return m;
}
const current = (path) => {
  const s = lstatSync(path, { throwIfNoEntry: false });
  if (!s) return null;
  if (!s.isFile()) stop(`${relative(GAME, path)} is in the way: it is not an ordinary file.`);
  return readFileSync(path);
};

// ---- the three jobs

function search(index, words) {
  const want = words.toLowerCase().split(/\s+/).filter(Boolean);
  const hits = index.filter((e) => { const t = `${e.id} ${e.path} ${e.type} ${e.tags.join(' ')} ${e.made ?? ''}`.toLowerCase(); return want.every((w) => t.includes(w)); });
  for (const e of hits.slice(0, 60)) {
    const f = e.frame ? `, ${e.frame.columns}x${e.frame.rows} frames of ${e.frame.w}x${e.frame.h}` : '';
    console.log(`${e.id}\n    ${e.type}${e.size ? `, ${e.size.join('x')}` : ''}${f}   ${e.path}`);
  }
  console.log(`${hits.length} found${hits.length > 60 ? ' (the first 60 shown: add another word)' : ''}`);
}

function check(config, dest) {
  const m = readManifest(dest);
  const wrong = [];
  if (!m) {
    if (config.assets.length || config.folders.length) wrong.push('the list has assets in it, but nothing has been copied in yet');
  } else {
    if (m.version !== config.version) wrong.push(`the files are from ${m.version}, and the list asks for ${config.version}`);
    for (const k of ['assets', 'folders']) if (JSON.stringify([...config[k]].sort()) !== JSON.stringify(m[k])) wrong.push(`the list of ${k} has changed since the last sync`);
    for (const [f, e] of Object.entries(m.files)) {
      const b = current(inside(dest, f));
      if (!b) wrong.push(`missing: ${f}`);
      else if (!holds(b, e.sha256, f)) wrong.push(`edited: ${f}`);
    }
  }
  if (wrong.length) stop(`The shared assets are not in step:\n  ${wrong.join('\n  ')}\nRun: node tools/assets-sync.mjs`);
  console.log(m ? `${Object.keys(m.files).length} shared files, all as ${config.version} has them.` : 'No shared assets are listed yet.');
}

function sync(config, dest) {
  const old = readManifest(dest);
  if (!old && !config.assets.length && !config.folders.length) return console.log('No shared assets are listed yet: nothing to copy.');
  const lib = library(config);
  if (old && old.version === config.version && old.commit !== lib.commit && !has('--force')) {
    stop(`${config.version} is not the commit it was at the last sync (${old.commit.slice(0, 9)}, now ${lib.commit.slice(0, 9)}). A version should never move: find out why, or use --force to accept it.`);
  }
  const index = readIndex(lib);

  // what to copy: from (a path in the library) and to (a path under dest)
  const byId = new Map(index.map((e) => [e.id, e]));
  const byPath = new Map(index.map((e) => [e.path, e]));
  const tree = new Map();
  for (const line of git(lib.repo, ['ls-tree', '-r', '-z', lib.commit, 'games/']).toString('utf8').split('\0')) {
    const m = line.match(/^(\d+) blob ([0-9a-f]+)\t(.*)$/s);
    if (m && m[1] !== '120000') tree.set(m[3], m[2]);
  }
  const plan = new Map();
  const taken = new Map(); // (in small letters: Windows would write A.png over a.png)
  const add = (to, from) => {
    const oid = tree.get(from) ?? stop(`${config.version} lists ${from} but doesn't hold it.`);
    inside(dest, to);
    if ((taken.get(to.toLowerCase()) ?? from) !== from) stop(`Two assets would both be copied to ${to}.`);
    taken.set(to.toLowerCase(), from);
    plan.set(to, { from, oid });
  };
  for (const id of config.assets) {
    const e = byId.get(id);
    if (!e) {
      const near = index.filter((x) => id.split('-').every((w) => x.id.includes(w))).slice(0, 5).map((x) => x.id);
      stop(`${config.version} has no asset called "${id}".${near.length ? ` Did you mean: ${near.join(', ')}?` : ' Search with --find.'}`);
    }
    add(`${id}${extname(e.path).toLowerCase()}`, e.path);
  }
  for (const folder of config.folders) {
    const from = `games/${folder}/`;
    const inIt = [...tree.keys()].filter((p) => p.startsWith(from) && !p.endsWith('/SOURCE.md'));
    if (!inIt.length) stop(`${config.version} has no folder called "${folder}".`);
    for (const p of inIt) add(`${slug(folder)}/${p.slice(from.length)}`, p);
  }

  // look before touching anything
  const bytes = read(lib, [...plan.values()].map((p) => p.oid));
  const files = {};
  const write = [];
  const trouble = [];
  for (const [to, p] of [...plan].sort(([a], [b]) => (a < b ? -1 : 1))) {
    const b = bytes.get(p.oid);
    const e = byPath.get(p.from);
    files[to] = { sha256: hash(b), ...(e ? { id: e.id, type: e.type, size: e.size, frame: e.frame, made: e.made, licence: e.licence } : {}) };
    if (e && e.licence !== OWN) console.log(`WARNING: ${e.id} is not marked as our own work (${e.licence}): check it may be used here.`);
    const now = current(inside(dest, to));
    if (now && old?.files[to] && holds(now, files[to].sha256, to)) continue;
    if (now && !old?.files[to]) trouble.push(`${to} is already there, and this script didn't put it there`);
    else if (now && !holds(now, old.files[to].sha256, to) && !has('--force')) trouble.push(`${to} has been edited since it was copied in`);
    write.push([to, b]);
  }
  const remove = [];
  for (const [f, e] of Object.entries(old?.files ?? {})) {
    if (files[f]) continue;
    const now = current(inside(dest, f));
    if (now && !holds(now, e.sha256, f) && !has('--force')) trouble.push(`${f} has been edited since it was copied in, and would be deleted`);
    remove.push(f);
  }
  if (trouble.length) stop(`Nothing was changed:\n  ${trouble.join('\n  ')}\nMove or rename those files (a changed picture is the game's own art now), or use --force to replace edited copies.`);

  // then do it; the list of what is ours goes down first, so a stopped run can simply be run again
  const save = (m) => { writeFileSync(join(dest, `${MANIFEST}.tmp`), JSON.stringify(m, null, 1) + '\n'); renameSync(join(dest, `${MANIFEST}.tmp`), join(dest, MANIFEST)); };
  const sorted = (l) => [...new Set(l)].sort();
  const manifest = { about: 'Written by tools/assets-sync.mjs: do not edit. These files are copies from the asset library.', library: config.library, version: config.version, commit: lib.commit, assets: sorted(config.assets), folders: sorted(config.folders), files };
  mkdirSync(dest, { recursive: true });
  save({ ...manifest, files: { ...files, ...old?.files } });
  for (const [to, b] of write) {
    const path = inside(dest, to);
    mkdirSync(dirname(path), { recursive: true });
    if (!realpathSync(dirname(path)).startsWith(realpathSync(dest))) stop(`${to} leads outside ${config.dest}.`);
    writeFileSync(`${path}.tmp`, b);
    renameSync(`${path}.tmp`, path);
  }
  for (const f of remove) {
    rmSync(inside(dest, f), { force: true });
    for (let d = dirname(inside(dest, f)); d !== dest && d.startsWith(dest + sep) && existsSync(d) && !readdirSync(d).length; d = dirname(d)) rmdirSync(d);
  }
  if (Object.keys(files).length) save(manifest);
  else rmSync(join(dest, MANIFEST), { force: true });
  console.log(`${Object.keys(files).length} shared files at ${config.version} (${lib.commit.slice(0, 9)}, ${lib.cached ? 'from GitHub' : `from ${config.local}`}): ${write.length} copied, ${remove.length} removed. Commit ${config.dest}.`);
}

function readIndex(lib) {
  const line = git(lib.repo, ['ls-tree', lib.commit, 'index/index.json']).toString();
  const oid = line.match(/blob ([0-9a-f]+)/)?.[1] ?? stop('That version of the library has no index/index.json.');
  return JSON.parse(read(lib, [oid]).get(oid).toString('utf8'));
}

try {
  const config = readConfig();
  const dest = inside(GAME, config.dest);
  if (existsSync(dest) && !realpathSync(dest).startsWith(realpathSync(GAME) + sep)) stop(`${config.dest} leads outside this game.`);
  if (find !== null) search(readIndex(library(config)), find);
  else if (has('--check')) check(config, dest);
  else sync(config, dest);
} catch (e) {
  if (!(e instanceof Stop)) throw e;
  console.error(e.message);
  process.exitCode = 1;
}
