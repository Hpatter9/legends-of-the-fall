// SAVE-FORMAT (docs/notes/fix-saves.md): the number a keep is written with. An older version leaves a newer one's keep whole; a keep with
// no number reads as it always did; and a new name a keep can hold does not come in without the number being raised.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { formatOf, SAVE_FORMAT, tooNew } from '../src/sim/saveFormat';
import { loadMeta, newMeta, saveMeta, UNREADABLE_KEY } from '../src/sim/meta';
import { asideOffer } from '../src/sim/asideKeep';
import { decodeSave, encodeSave, type SavePack } from '../src/saveCode';
import { getUpdate, GET_UPDATE_WORDS as SAY } from '../src/getUpdate';
import { ALL_HEROES } from '../src/sim/units';
import { BUILDING_IDS, GATE_BUILDING_IDS, ROOM_BUILDING_IDS } from '../src/sim/castle';
import { ARMIES } from '../src/sim/armies';
import { SPELLS } from '../src/sim/spells';
import { KEPT_IDS } from '../src/sim/keptRelics';
import { RELICS } from '../src/sim/relics';
import { EIDOLON_IDS } from '../src/sim/eidolons';
import { REMEDY_IDS } from '../src/sim/remedies';

const memory = (at: Record<string, string> = {}) => {
  const data = new Map(Object.entries(at));
  return { data, getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => void data.set(k, v), removeItem: (k: string) => void data.delete(k) };
};
const keep = (more: object = {}) => JSON.stringify({ ...newMeta(5), unlocked: ['knight', 'cleric'], crowns: 77, ...more });

test('a keep is written with the number; one with none, or with nonsense for one, is an old keep and not a newer', () => {
  const s = memory();
  saveMeta(newMeta(3), s);
  assert.equal(formatOf(JSON.parse(s.getItem('legends.meta')!)), SAVE_FORMAT);
  assert.equal(tooNew(s.getItem('legends.meta')), false);
  assert.equal(tooNew(keep({ format: SAVE_FORMAT + 1 })), true);
  for (const format of [undefined, null, 'soon', -4, {}, [9], true]) assert.equal(tooNew(keep({ format })), false, String(format));
  for (const raw of [null, undefined, '', '{"format":9', 'null', '7']) assert.equal(tooNew(raw), false, String(raw));
});

test('an old save with no number reads exactly as before, and takes the number at its next save', () => {
  const files = readdirSync('test/fixtures/fix-saves').filter((f) => /^\d.*\.json$/.test(f));
  assert.ok(files.length > 20);
  for (const f of files) {
    const file = JSON.parse(readFileSync(`test/fixtures/fix-saves/${f}`, 'utf8')) as Record<string, unknown>;
    const texts = Object.values(file).filter((x) => !!x && typeof x === 'object' && 'unlocked' in x).map((x) => JSON.stringify(x));
    assert.ok(texts.length, `${f} holds a keep`);
    for (const raw of texts) {
      assert.equal(tooNew(raw), false);
      const plain = loadMeta(1, memory({ 'legends.meta': raw }));
      const numbered = loadMeta(1, memory({ 'legends.meta': JSON.stringify({ ...JSON.parse(raw), format: SAVE_FORMAT }) }));
      delete numbered.format;
      assert.deepEqual(plain, numbered);
      const s = memory();
      saveMeta(plain, s);
      assert.equal(formatOf(JSON.parse(s.getItem('legends.meta')!)), SAVE_FORMAT);
    }
  }
});

test('a newer keep in a save code is refused before anything is written, whatever its shape; this version’s own and an old one are read', async () => {
  const code = (meta: string) => encodeSave({ v: 1, keys: { 'legends.meta': meta } } as SavePack);
  assert.deepEqual(await decodeSave(await code(keep({ format: SAVE_FORMAT + 1 }))), { trouble: 'newer' });
  assert.deepEqual(await decodeSave(await code(JSON.stringify({ format: SAVE_FORMAT + 1, purse: {} }))), { trouble: 'newer' }, 'a shape of its own');
  assert.ok('pack' in (await decodeSave(await code(keep({ format: SAVE_FORMAT })))));
  assert.ok('pack' in (await decodeSave(await code(keep()))));
});

test('a newer keep that was set aside is not offered until the game is updated', () => {
  const at = (format: number) => asideOffer(memory({ [UNREADABLE_KEY]: keep({ format }) }), 1);
  assert.equal(at(SAVE_FORMAT + 1), null);
  assert.ok(at(SAVE_FORMAT));
});

test('the page looks for a newer keep before it makes or reads anything, and stops its saves', () => {
  const main = readFileSync('src/main.ts', 'utf8');
  const start = main.slice(main.indexOf('async start(): Promise<void> {'));
  assert.ok(start.indexOf('stopForNewerSave(') > 0 && start.indexOf('stopForNewerSave(') < start.indexOf('this.app.init('));
  assert.match(readFileSync('src/newerSave.ts', 'utf8'), /if \(!tooNew\(raw\)\) return false;\n\s*stopSaves\(\);/);
});

/** A pretend browser with a worker in charge; `then` plays what the browser does as the page waits. */
function browser(o: { update?: () => void; then?: (turn: number, reg: Record<string, unknown>, change: () => void) => void; controller?: boolean }) {
  const heard: (() => void)[] = [];
  const said: string[] = [];
  const posted: unknown[] = [];
  let loads = 0;
  let turn = 0;
  const reg: Record<string, unknown> = { active: { postMessage: (m: unknown) => posted.push(m) }, update: async () => o.update?.() };
  const sw = { controller: o.controller === false ? null : {}, getRegistration: async () => reg, addEventListener: (_: string, f: () => void) => void heard.push(f) };
  const door = { sw: sw as never, reload: () => void loads++, wait: async () => o.then?.(++turn, reg, () => heard.forEach((f) => f())) };
  return { reg, said, posted, run: () => getUpdate(door, (w) => said.push(w)), loads: () => loads };
}

test('Update: the new version fetched whole, let in, and the page loaded once; else a line that says why not', async () => {
  const good = browser({ then: (turn, reg, change) => {
    if (turn === 2) (reg.installing = null), (reg.waiting = {});
    if (turn === 4) (reg.waiting = null), change(), change();
  } });
  good.reg.installing = {};
  await good.run();
  assert.equal(good.loads(), 1);
  assert.deepEqual([...new Set(good.said)], [SAY.looking, SAY.fetching, SAY.opening]);
  assert.deepEqual(good.posted[0], { kind: 'handOver' });
  const none = browser({});
  await none.run();
  assert.equal(none.loads(), 0);
  assert.equal(none.said.at(-1), SAY.none);
  const off = browser({ update: () => { throw new TypeError('offline'); } });
  await off.run();
  assert.equal(off.said.at(-1), SAY.offline);
  const cut = browser({ then: (_, reg) => void (reg.installing = null) });
  cut.reg.installing = {};
  await cut.run();
  assert.equal(cut.said.at(-1), SAY.offline);
  const bare = browser({ controller: false });
  await bare.run();
  assert.equal(bare.loads(), 1);
});

test('a new name a keep can hold comes with the number raised (UPDATE_SAVE_FORMAT=1 npm test -- save-format writes the list again)', () => {
  const AT = 'test/fixtures/save-format.json';
  const names: Record<string, string[]> = {
    heroes: [...ALL_HEROES], buildings: [...BUILDING_IDS, ...ROOM_BUILDING_IDS, ...GATE_BUILDING_IDS], armies: ARMIES.map((a) => a.id), spells: Object.keys(SPELLS),
    keptRelics: [...KEPT_IDS], boons: Object.keys(RELICS), eidolons: [...EIDOLON_IDS], remedies: [...REMEDY_IDS],
  };
  let kept: { format: number; names: Record<string, string[]> } | null = null;
  try {
    kept = JSON.parse(readFileSync(AT, 'utf8'));
  } catch {
    /* (the first time) */
  }
  const fresh = Object.entries(names).flatMap(([what, ids]) => ids.filter((id) => !kept?.names[what]?.includes(id)).map((id) => `${what}: ${id}`));
  if (process.env.UPDATE_SAVE_FORMAT && (!kept || !fresh.length || SAVE_FORMAT > kept.format)) {
    writeFileSync(AT, `${JSON.stringify({ format: SAVE_FORMAT, names }, null, 1)}\n`);
    return;
  }
  assert.deepEqual(fresh, [], 'a version before this one would drop these from a keep: raise SAVE_FORMAT in src/sim/saveFormat.ts by one, then write the list again');
  assert.equal(kept?.format, SAVE_FORMAT, 'the list is of another form: write it again');
});
