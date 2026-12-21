// FIX-SAVES (docs/notes/fix-saves.md): a saved run with a field missing or of the wrong type either loads and lays its board, or is not
// carried on; it never throws. The page loads the run and lays its board as it starts, so a run that threw there stopped the game at
// its loading screen on every visit, with the keep safe in the storage but out of reach.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { armyRun, loadRun, loadSlot, saveSlot, SLOT_KEYS, startStage, summon, type Run } from '../src/sim/run';
import { startDaily } from '../src/sim/modes';
import { startRoad } from '../src/sim/road';
import { startedMeta } from '../src/sim/meta';
import { newCastle } from '../src/sim/castle';
import { loadStone, STONES_KEY } from '../src/sim/roadStones';
import { store } from './fixSavesLib';

const PARTY = ['knight', 'archer', 'wizard', 'cleric', 'samurai'];
const WRONG: unknown[] = [null, 0, -1, 1.5, 1e308, 'x', '', true, [], [null], ['x', 3, {}], {}, { x: 'y' }];

/** Runs as the game saves them: an army's with a few heroes hired, a daily's and a road's. */
function bases(): Run[] {
  const army = armyRun(21, 'orcs', PARTY, newCastle());
  for (let i = 0; i < 4; i++) summon(army);
  const meta = startedMeta(3);
  const daily = startDaily(meta, 20261221);
  summon(daily);
  const road = startRoad(PARTY, newCastle(), 44);
  summon(road);
  return [army, daily, road].map((r) => {
    const s = store();
    saveSlot(r, s);
    return JSON.parse([...s.data.values()][0]) as Run;
  });
}

/** Load a run's text as the page does (its own slot for a road run), and lay its board if it loads. */
function loadAndLay(o: Record<string, unknown>): void {
  const kind = (o.mode as { kind?: string } | undefined)?.kind;
  const text = JSON.stringify(o);
  const viaRun = loadRun(store({ 'legends.run': text }), () => {});
  if (viaRun) startStage(viaRun);
  for (const k of ['quest', 'muster', 'road'] as const) {
    const r = loadSlot(k, store({ [SLOT_KEYS[k]]: text }));
    if (r) startStage(r);
  }
  // (and as a waystone's snapshot)
  if (kind === 'road') for (const n of [1, 2]) loadStone(n, store({ [STONES_KEY]: JSON.stringify({ [n]: o }) }));
}

test('a saved run with any one field missing or of the wrong type never throws as it is loaded and its board laid', () => {
  const bad: string[] = [];
  let tried = 0;
  for (const base of bases()) {
    const mode = base.mode?.kind;
    const tryOne = (label: string, change: (o: Record<string, unknown>) => void) => {
      const o = JSON.parse(JSON.stringify(base)) as Record<string, unknown>;
      change(o);
      tried++;
      try {
        loadAndLay(o);
      } catch (e) {
        bad.push(`${mode} run, ${label}: ${(e as Error).message.split('\n')[0]}`);
      }
    };
    tryOne('as saved', () => {});
    const paths: (string | number)[][] = [];
    const walk = (v: unknown, at: (string | number)[]) => {
      if (at.length) paths.push(at);
      if (Array.isArray(v)) v.slice(0, 2).forEach((x, i) => walk(x, [...at, i]));
      else if (v && typeof v === 'object') for (const k of Object.keys(v)) walk((v as Record<string, unknown>)[k], [...at, k]);
    };
    walk(base, []);
    for (const path of paths) {
      const set = (o: Record<string, unknown>, w: unknown, drop = false) => {
        let at = o as Record<string | number, unknown>;
        for (const k of path.slice(0, -1)) at = at[k] as Record<string | number, unknown>;
        if (drop) delete at[path[path.length - 1]];
        else at[path[path.length - 1]] = w;
      };
      tryOne(`${path.join('.')} missing`, (o) => set(o, undefined, true));
      for (const w of WRONG) tryOne(`${path.join('.')} = ${JSON.stringify(w)}`, (o) => set(o, w));
    }
  }
  console.log(`${tried} runs tried, ${bad.length} threw`);
  assert.deepEqual(bad.slice(0, 60), [], `${bad.length} of ${tried} runs`);
});

test('the runs older versions saved at wave 1 load and lay their boards, or are not carried on', () => {
  const dir = 'test/fixtures/fix-saves';
  for (const f of readdirSync(dir).filter((x) => x.endsWith('.json'))) {
    const old = JSON.parse(readFileSync(`${dir}/${f}`, 'utf8')) as { version: string; run?: Record<string, unknown> };
    if (old.run) assert.doesNotThrow(() => loadAndLay(old.run!), old.version);
  }
});
