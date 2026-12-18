// CREDITS-NOW (docs/notes/credits-now.md): which credit covers each asset file the game ships. The rules are data, in
// `credits-map.json` beside CREDITS.md: each names a few path patterns, the words of CREDITS.md that credit those files (a
// section's heading or a phrase of its entry) and the Credits page's entries (`PLAYER_CREDITS` ids in `src/data/credits.ts`).
// The first rule whose pattern matches a file covers it. `audit.mjs` prints the list and the counts; `test/credits-now.test.ts`
// runs the same check, so an asset with no credit fails the suite. Plain Node: no Pixi, no DOM, nothing to install.
import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

/** The kinds of file that are art, sound or type (data such as an atlas's .json is not an asset). */
export const ASSET_EXT = /\.(png|webp|jpe?g|gif|svg|avif|opus|ogg|mp3|wav|m4a|flac|woff2?|ttf|otf|mp4|webm)$/i;

/** The folders whose every asset is listed (the build copies or bundles from them). */
export const ASSET_ROOTS = ['src/art', 'src/sfx', 'src/audio', 'src/films'];

function walk(root, dir, out) {
  for (const e of readdirSync(join(root, dir), { withFileTypes: true })) {
    const rel = `${dir}/${e.name}`;
    if (e.isDirectory()) walk(root, rel, out);
    else if (ASSET_EXT.test(e.name)) out.push(rel);
  }
}

/** The fonts `build.mjs` copies from the @fontsource packages (its `FONTS` list), as the paths they are copied from. */
export function fontFiles(root = '.') {
  const build = readFileSync(join(root, 'build.mjs'), 'utf8');
  return [...build.matchAll(/\['([a-z0-9-]+)', '([^']+\.woff2?)'\]/g)].map((m) => `node_modules/@fontsource/${m[1]}/files/${m[2]}`);
}

/** Every asset file the game can ship: everything under the asset folders, and the fonts. Sorted, with forward slashes. */
export function assetFiles(root = '.') {
  const out = [];
  for (const r of ASSET_ROOTS) if (existsSync(join(root, r))) walk(root, r, out);
  out.push(...fontFiles(root));
  return out.sort();
}

/** A path pattern as a regular expression: `**` any folders, `*` any name part, `?` one character, `{a,b}` either. */
export function globRe(glob) {
  let re = '';
  for (let i = 0; i < glob.length; i++) {
    const c = glob[i];
    if (c === '*' && glob[i + 1] === '*') {
      re += glob[i + 2] === '/' ? '(?:.*/)?' : '.*';
      i += glob[i + 2] === '/' ? 2 : 1;
    } else if (c === '*') re += '[^/]*';
    else if (c === '?') re += '[^/]';
    else if (c === '{') re += '(?:';
    else if (c === '}') re += ')';
    else if (c === ',' && glob.lastIndexOf('{', i) > glob.lastIndexOf('}', i)) re += '|';
    else re += c.replace(/[.+^$()|[\]\\]/g, '\\$&');
  }
  return new RegExp(`^${re}$`);
}

/** The map, read from `credits-map.json`. */
export function readMap(root = '.') {
  return JSON.parse(readFileSync(join(root, 'credits-map.json'), 'utf8'));
}

const flat = (s) => s.replace(/\s+/g, ' ');

/**
 * Checks the files against the rules. `record` is CREDITS.md's text and `pageIds` the Credits page's entry ids.
 * Returns each rule's files, the files no rule covers, the rules that cover nothing (stale: their files are gone), and the rules
 * whose CREDITS.md words or page ids are not there.
 */
export function audit({ files, rules, record, pageIds }) {
  const res = rules.map((r) => ({ ...r, re: [].concat(r.files).map(globRe), hits: [] }));
  const uncovered = [];
  for (const f of files) {
    const r = res.find((x) => x.re.some((re) => re.test(f)));
    if (r) r.hits.push(f);
    else uncovered.push(f);
  }
  const text = flat(record);
  const ids = new Set(pageIds);
  const badRecord = res.filter((r) => !text.includes(flat(r.record)));
  // (a rule with no page entry is allowed only for files the build does not ship, marked `unshipped`: players never see them)
  const badPage = res.filter((r) => (!r.unshipped && ![].concat(r.page).length) || [].concat(r.page).some((p) => !ids.has(p)));
  return { rules: res, uncovered, stale: res.filter((r) => !r.hits.length), badRecord, badPage };
}
