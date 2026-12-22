// FIX-SAVES (docs/notes/fix-saves.md): a keep that reads as a keep (crowns, heroes, a seed) is never taken for a damaged one, whatever
// else in it is missing, extra or of the wrong type: a throw anywhere in `loadMeta` or the page's settling after it would begin the
// Keep afresh over a good save. Every field of several saves is swapped for each kind of wrong value in turn, and the save loaded as
// the page loads it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newMeta, pickStarter, startedMeta, type Meta } from '../src/sim/meta';
import { loadAsPage } from './fixSavesLib';
import { readFileSync } from 'node:fs';
import { playArmy, playDaily, savedAt, WAR_BOT } from '../tools/autoplay';

/** A keep some way in, every field the loader settles filled in by a first load and a save. */
function bases(): Record<string, unknown>[] {
  const fresh = newMeta(5);
  pickStarter(fresh, 0);
  const started = startedMeta(6);
  started.crowns = 1234;
  started.stones = 9;
  started.xp = { knight: 4000, archer: 900 };
  started.shards = { knight: 12, archer: 3 };
  started.armies = { orcs: { waves: 15, best: 15, won: 15, clears: 2, stars: { 0: 3 } } } as unknown as Meta['armies'];
  // (and one played by the bot through the real rules: two armies and a daily, so the War, the armies' records, the stash and the rest
  // hold what play leaves in them)
  const played = savedAt(40, ['knight', 'archer', 'wizard', 'cleric', 'samurai'], 8);
  WAR_BOT.settle = true;
  playArmy(played, 'orcs', 11, played.party);
  playArmy(played, 'undead', 12, played.party);
  playDaily(played, 20261221);
  WAR_BOT.settle = false;
  const out: Record<string, unknown>[] = [];
  for (const b of [fresh, started, played]) {
    const once = loadAsPage(JSON.stringify(b));
    assert.equal(once.unreadable, false);
    out.push(JSON.parse(once.s.data.get('legends.meta')!) as Record<string, unknown>);
  }
  return out;
}

/** Every field of `Meta`, read from its declaration. */
const META_FIELDS = (() => {
  const src = readFileSync('src/sim/meta.ts', 'utf8');
  const at = src.indexOf('export interface Meta');
  return [...src.slice(at, src.indexOf('\n}\n', at)).matchAll(/^  (\w+)\??:/gm)].map((m) => m[1]);
})();

const WRONG: unknown[] = [null, 0, -1, 1.5, 1e308, 'x', '', true, false, [], [null], ['x', 3, {}], {}, { x: 'y' }, { a: null, b: [], c: -5 }];
const DEEP_WRONG: unknown[] = [null, -1, 1e308, 'x', true, [], [null], {}, { x: 'y' }];
// (FIX-SAVES: the crowns, the seed and the list of heroes too: `mendKeep`)
const KEEP: string[] = [];

test('a keep with any one field missing or of the wrong type still loads as that keep, never as a damaged save', () => {
  let tried = 0;
  const bad: string[] = [];
  for (const base of bases()) {
    const tryOne = (label: string, change: (o: Record<string, unknown>) => void) => {
      const o = JSON.parse(JSON.stringify(base)) as Record<string, unknown>;
      change(o);
      tried++;
      try {
        const r = loadAsPage(JSON.stringify(o));
        if (r.unreadable) return void bad.push(`${label}: taken for a damaged save`);
        if (r.m.crowns !== base.crowns && !label.startsWith('crowns')) bad.push(`${label}: the crowns changed from ${String(base.crowns)} to ${r.m.crowns}`);
        // (and what was written loads again)
        const again = loadAsPage(r.s.data.get('legends.meta')!);
        if (again.unreadable) bad.push(`${label}: its own save taken for a damaged one on the second load`);
      } catch (e) {
        bad.push(`${label}: ${(e as Error).message.split('\n')[0]}`);
      }
    };
    for (const key of Object.keys(base)) {
      if (!KEEP.includes(key)) tryOne(`${key} missing`, (o) => delete o[key]);
      if (!KEEP.includes(key)) for (const w of WRONG) tryOne(`${key} = ${JSON.stringify(w)}`, (o) => (o[key] = w));
      // (one level down: each field of an object, each wrong value)
      const v = base[key];
      if (v && typeof v === 'object' && !Array.isArray(v) && !KEEP.includes(key))
        for (const sub of Object.keys(v as object)) {
          tryOne(`${key}.${sub} missing`, (o) => delete (o[key] as Record<string, unknown>)[sub]);
          for (const w of WRONG) tryOne(`${key}.${sub} = ${JSON.stringify(w)}`, (o) => ((o[key] as Record<string, unknown>)[sub] = w));
        }
    }
    // (deeper: every place in the save, at any depth, each wrong value)
    const paths: (string | number)[][] = [];
    const walk = (v: unknown, at: (string | number)[]) => {
      if (at.length >= 2) paths.push(at);
      if (Array.isArray(v)) v.slice(0, 2).forEach((x, i) => walk(x, [...at, i]));
      else if (v && typeof v === 'object') for (const k of Object.keys(v)) walk((v as Record<string, unknown>)[k], [...at, k]);
    };
    for (const key of Object.keys(base)) if (!KEEP.includes(key)) walk(base[key], [key]);
    for (const path of paths)
      for (const w of DEEP_WRONG)
        tryOne(`${path.join('.')} = ${JSON.stringify(w)}`, (o) => {
          let at = o as Record<string | number, unknown>;
          for (const k of path.slice(0, -1)) at = at[k] as Record<string | number, unknown>;
          at[path[path.length - 1]] = w;
        });
    // (every field the keep can hold, as `Meta` names them, that this save lacks: each wrong value there too)
    for (const key of META_FIELDS) if (!(key in base)) for (const w of WRONG) tryOne(`${key} (not in the save) = ${JSON.stringify(w)}`, (o) => (o[key] = w));
    // (fields the game does not know)
    tryOne('an unknown field', (o) => (o.somethingNew = { a: [1, 2, 3] }));
  }
  console.log(`${tried} saves tried`);
  assert.ok(META_FIELDS.length > 100 && tried > 6000, `${tried} tried`);
  assert.deepEqual(bad.slice(0, 40), [], `${bad.length} of ${tried} saves`);
});
