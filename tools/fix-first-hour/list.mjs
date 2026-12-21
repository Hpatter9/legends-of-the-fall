// FIX-FIRST-HOUR (docs/notes/fix-first-hour.md): the service worker's list held against what the build wrote: every file the page could
// fetch by URL must be in `FILES` (out/web/sw.js), or the game breaks offline the day the page asks for it. Plain Node, no browser:
// `tools/fix-first-hour/offline.mjs` runs it first, and the test `fix-first-hour` runs it whenever out/web is there.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

/** What the build writes beside the game that the page never fetches: the worker itself, the source map, the two policy pages (opened
 *  from the store's listing, not from the game), and the rulers' own cuts of the ending (FILM-WIRE-2: the web build alone, never kept for
 *  offline play; the listed `films/the-ending.mp4` plays in a cut's place). */
export const NOT_KEPT = [/^sw\.js$/, /^game\.js\.map$/, /^privacy\.html$/, /^terms\.html$/, /^films\/ending\/the-ending-[a-z_]+\.mp4$/];

/** FILES as the built worker lists them. */
export function listedFiles(root = 'out/web') {
  const sw = readFileSync(`${root}/sw.js`, 'utf8');
  const m = /const FILES = (\[.*?\]);\n/s.exec(sw);
  if (!m) throw new Error('no FILES list in sw.js');
  return JSON.parse(m[1].replace(/'/g, '"'));
}

/** Every file under the built folder, as the page would ask for it. */
export function builtFiles(root = 'out/web') {
  const out = [];
  const walk = (d) => { for (const f of readdirSync(d)) { const p = join(d, f); if (statSync(p).isDirectory()) walk(p); else out.push(relative(root, p).split('\\').join('/')); } };
  walk(root);
  return out.sort();
}

/** The list's faults: built and not listed (the game would break offline the day the page asks for one), listed and not built (the
 *  worker's install fails whole on a file that is not there: `addAll`), listed twice. */
export function listFaults(root = 'out/web') {
  const listed = listedFiles(root);
  const set = new Set(listed);
  const built = builtFiles(root);
  return {
    listed: listed.length,
    built: built.length,
    unlisted: built.filter((f) => !set.has(f) && !NOT_KEPT.some((re) => re.test(f))),
    missing: listed.filter((f) => f !== '.' && !existsSync(`${root}/${f}`)),
    twice: listed.filter((f, i) => listed.indexOf(f) !== i),
  };
}
