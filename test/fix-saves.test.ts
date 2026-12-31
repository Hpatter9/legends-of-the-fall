// FIX-SAVES (docs/notes/fix-saves.md): the saving and loading bugs found in the audit, each held by a test here.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { clearShown } from '../src/saveCode';
import { SAVE_KEYS, SHOWN_KEYS, WIPE_KEYS } from '../src/settings';

function store(init: Record<string, string> = {}) {
  const data = new Map<string, string>(Object.entries(init));
  return { data, getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => void data.set(k, v), removeItem: (k: string) => void data.delete(k) };
}

test('Load save code stops the saves before the page loads again, and clears the old keep’s notices and marks', () => {
  const src = readFileSync('src/saveCodeView.ts', 'utf8');
  const fn = src.slice(src.indexOf('function confirmLoad'));
  const at = (s: string) => fn.indexOf(s);
  assert.ok(at('applySave(') > 0 && at('stopSaves()') > at('applySave(') && at('stopSaves()') < at('location.reload()'), 'saves stop after the code is written and before the reload');
  assert.ok(at('clearShown(') > 0 && at('clearShown(') < at('location.reload()'));
  // (the marks cleared are the device's records of the keep, all of them wiped by Start over too; no save key, no unreadable save kept aside)
  for (const k of SHOWN_KEYS) {
    assert.ok(WIPE_KEYS.includes(k), k);
    assert.ok(!SAVE_KEYS.includes(k), k);
    assert.ok(!k.endsWith('.unreadable'), k);
  }
  assert.ok(SHOWN_KEYS.includes('legends.notices'));
  const s = store({ 'legends.notices': '[1]', 'legends.heroStatues': '[]', 'legends.settings': '{}', 'legends.meta.unreadable': 'x' });
  clearShown(s, SHOWN_KEYS);
  assert.deepEqual([...s.data.keys()].sort(), ['legends.meta.unreadable', 'legends.settings']);
  // (a storage that refuses stops nothing)
  clearShown({ removeItem: () => { throw new Error('refused'); } }, SHOWN_KEYS);
});

test('another tab writing a save takes the game over from this one; its settings and marks do not', async () => {
  const { takenOver, TAKEN_KEYS, OTHER_TAB_WORDS } = await import('../src/otherTabRules');
  const { RUN_KEY, SLOT_KEYS } = await import('../src/sim/run');
  const { STONES_KEY } = await import('../src/sim/roadStones');
  // (every save a page holds in memory and writes whole)
  for (const k of ['legends.meta', RUN_KEY, ...Object.values(SLOT_KEYS), STONES_KEY]) {
    assert.ok(takenOver(k), k);
    assert.ok(SAVE_KEYS.includes(k), `${k} is a save key`);
  }
  assert.equal(TAKEN_KEYS.length, 3 + Object.values(SLOT_KEYS).length);
  // (the whole storage cleared)
  assert.ok(takenOver(null));
  for (const k of ['legends.settings', 'legends.sound', 'legends.tips', 'legends.notices', 'legends.diag', 'legends.updatesSeen', 'legends.purchases', 'somebody.else']) assert.ok(!takenOver(k), k);
  assert.ok(OTHER_TAB_WORDS.lines.join(' ').includes('stopped saving'));
  // (the page listens once the keep is read, stops its saves at the first such write, and its card has one way on: the reload)
  const main = readFileSync('src/main.ts', 'utf8');
  assert.ok(main.indexOf('watchOtherTab()') > main.indexOf('this.meta = loadMeta('), 'listening once the keep is read');
  const view = readFileSync('src/otherTab.ts', 'utf8');
  assert.ok(view.indexOf('stopSaves()') > 0 && view.indexOf('stopSaves()') < view.indexOf('tell();\n  });'));
  assert.ok(view.includes('location.reload()') && !view.includes('back:'), 'no way past the card but the reload');
});

test('a keep whose crowns, seed or list of heroes was written as no value is still that keep, mended, not begun afresh', async () => {
  const { loadMeta, startedMeta, saveMeta } = await import('../src/sim/meta');
  const base = () => {
    const m = startedMeta(31);
    m.crowns = 900;
    m.xp = { knight: 5000, archer: 10 };
    return JSON.parse(JSON.stringify(m)) as Record<string, unknown>;
  };
  const load = (o: unknown) => {
    let damaged = false;
    const m = loadMeta(77, store({ 'legends.meta': JSON.stringify(o) }), () => (damaged = true));
    return { m, damaged };
  };
  // (a sum that was no number is written as null: the crowns read as none, and everything else is kept)
  for (const crowns of [null, undefined, 'x', {}, []]) {
    const r = load({ ...base(), crowns });
    assert.equal(r.damaged, false, `crowns ${JSON.stringify(crowns)}`);
    assert.equal(r.m.crowns, 0);
    assert.equal(r.m.xp.knight, 5000);
    assert.ok(r.m.unlocked.includes('knight'));
  }
  assert.equal(load({ ...base(), crowns: '250' }).m.crowns, 250, 'crowns written as text are read');
  // (no seed: the load's own)
  const noSeed = load({ ...base(), seed: null });
  assert.equal(noSeed.damaged, false);
  assert.equal(noSeed.m.seed, 77);
  assert.equal(noSeed.m.crowns, 900);
  // (no list of heroes: the party's, and those with XP)
  const noHeroes = load({ ...base(), unlocked: null });
  assert.equal(noHeroes.damaged, false);
  for (const k of base().party as string[]) assert.ok(noHeroes.m.unlocked.includes(k), k);
  assert.equal(noHeroes.m.crowns, 900);
  // (the mended keep saves and loads as any other)
  const s = store();
  saveMeta(noHeroes.m, s);
  assert.equal(load(JSON.parse(s.data.get('legends.meta')!)).damaged, false);
  // (what is no keep at all is still refused, and handed over to be kept aside)
  for (const not of [{ crowns: null }, { hello: 1 }, [1, 2], 'text', 5, { party: ['knight'] }, { castle: {} }]) assert.equal(load(not).damaged, true, JSON.stringify(not));
});

test('a run whose gold was written as no value is still that run, with no gold', async () => {
  const { armyRun, loadRun, loadSlot, SLOT_KEYS } = await import('../src/sim/run');
  const { newCastle } = await import('../src/sim/castle');
  const run = JSON.parse(JSON.stringify(armyRun(5, 'orcs', ['knight', 'archer', 'wizard'], newCastle()))) as Record<string, unknown>;
  let damaged = false;
  const r = loadRun(store({ 'legends.run': JSON.stringify({ ...run, gold: null }) }), () => (damaged = true));
  assert.equal(damaged, false);
  assert.equal(r?.gold, 0);
  assert.equal(r?.stage, run.stage);
  // (a mode's slot the same)
  const road = { ...run, gold: null, mode: { kind: 'muster' } };
  assert.doesNotThrow(() => loadSlot('muster', store({ [SLOT_KEYS.muster]: JSON.stringify(road) })));
  // (what is no run is still handed over as damaged)
  damaged = false;
  assert.equal(loadRun(store({ 'legends.run': JSON.stringify({ gold: 5 }) }), () => (damaged = true)), null);
  assert.equal(damaged, true);
});

test('an old keep given its Mage Tower as it loads learns that tower’s spells in the same load, not the next', async () => {
  const { loadMeta, saveMeta } = await import('../src/sim/meta');
  // (a save from before the castle's gates that used its spells: the tower is raised for it as it loads)
  const old = JSON.parse(readFileSync('test/fixtures/save-0613-assault.json', 'utf8')) as Record<string, unknown>;
  const s = store({ 'legends.meta': JSON.stringify(old) });
  const first = loadMeta(1, s);
  assert.ok(first.castle.mageTower >= 1, 'the tower stands');
  const learnt = [...first.spellbook.owned];
  saveMeta(first, s);
  assert.deepEqual(loadMeta(1, s).spellbook.owned, learnt, 'the second load learns nothing the first had not');
});

test('a run that cannot lay its board is known before the page lays it, and the page treats it as a damaged run', async () => {
  const { armyRun, loadRun, runFits, runLays, summon } = await import('../src/sim/run');
  const { newCastle } = await import('../src/sim/castle');
  const run = armyRun(5, 'orcs', ['knight', 'archer', 'wizard'], newCastle());
  summon(run);
  assert.equal(runLays(run), true);
  // (laying the board changes nothing of the run)
  const before = JSON.stringify(run);
  runLays(run);
  assert.equal(JSON.stringify(run), before);
  // (a run whose board throws: not laid, and no throw)
  const broken = { ...JSON.parse(before), mode: { kind: 'road', leg: 1.5 } } as never;
  assert.doesNotThrow(() => runLays(broken));
  assert.equal(runLays(broken), false);
  // (what once threw there is mended as the run loads: a castle that is none, a land the game does not have, relics that are not relics)
  for (const change of [{ castle: null }, { area: 'atlantis' }, { keptRelics: { slots: [null, 'x'], ranks: null } }, { keptRelics: 'x' }]) {
    const r = loadRun(store({ 'legends.run': JSON.stringify({ ...JSON.parse(before), ...change }) }));
    assert.ok(r && runLays(r), JSON.stringify(change));
  }
  // (a road run on a stretch that is no whole number is no run to carry on)
  assert.equal(runFits({ ...JSON.parse(before), mode: { kind: 'road', leg: 1.5 } } as never), false);
  // (the page: the run's board tried before it is laid for real, at the start and wherever a saved run is taken up)
  const main = readFileSync('src/main.ts', 'utf8');
  const start = main.slice(main.indexOf('let savedRun ='), main.indexOf('this.buildBattle();', main.indexOf('let savedRun =')));
  assert.ok(start.includes('!runLays(savedRun)') && start.includes("tellUnreadable(setAside(runRaw, RUN_KEY), 'run')"));
  assert.ok(/if \(r && !r\.over && runLays\(r\)\) this\.run = r;/.test(main), 'Continue');
  for (const kind of ['quest', 'muster', 'road']) assert.ok(main.includes(`this.slotRun('${kind}')`), kind);
});

test('closing the Rookery saves the run only where the storage already holds it, never a run not begun', () => {
  const main = readFileSync('src/main.ts', 'utf8');
  const gacha = main.slice(main.indexOf('this.gacha = new Gacha('), main.indexOf('this.home = new Home('));
  assert.ok(gacha.includes('if (runSavedHere(this.run)) saveRun(this.run);'));
  assert.ok(!/\n\s+saveRun\(this\.run\);/.test(gacha), 'no save of the run without the check');
});

test('every key the game keeps on the device is either wiped by Start over or kept on purpose', () => {
  const { readdirSync, statSync } = require('node:fs') as typeof import('node:fs');
  const files: string[] = [];
  const walk = (dir: string) => {
    for (const f of readdirSync(dir)) {
      const p = `${dir}/${f}`;
      if (statSync(p).isDirectory()) walk(p);
      else if (p.endsWith('.ts')) files.push(p);
    }
  };
  walk('src');
  const found = new Set<string>();
  for (const f of files) for (const m of readFileSync(f, 'utf8').matchAll(/['"`]((?:legends\.|lotf[-.])[A-Za-z0-9_.-]+)['"`]/g)) found.add(m[1]);
  // (kept through Start over, each for its reason)
  const KEPT: Record<string, string> = {
    'legends.settings': 'the settings stay (the row says so)',
    'legends.sound': 'the sound switch stays',
    'legends.updatesSeen': 'the release notes read: the device’s, not the keep’s',
    'legends.purchases': 'what was bought is the player’s, whatever the keep',
    'legends.fakeStore': 'the test store’s record of purchases',
    'legends.diag': 'the device’s log of stops, for a report',
    'legends.alive': 'the page’s mark while it is in sight, so the next one knows if the phone closed it',
    'legends.faults': 'the device’s list of errors, for a problem report',
    'legends.films': 'how fast the device draws the shadow plays',
    'legends.probe': 'written and removed at once, to see whether the storage holds',
    'legends.ctxReloaded': 'the session’s mark of a reload after a lost graphics context',
    'legends.assault': 'the withdrawn Assault’s database, dropped on load (`assaultGone.ts`)',
    // (file names in comments and credits, not keys)
    'legends.ts': 'a file name',
  };
  const loose = [...found].filter((k) => !WIPE_KEYS.includes(k) && !(k in KEPT)).sort();
  assert.deepEqual(loose, [], 'a key neither wiped by Start over nor kept on purpose');
  for (const k of Object.keys(KEPT)) assert.ok(!WIPE_KEYS.includes(k), `${k} is kept`);
  // (and every save key is one Start over wipes and a save code carries)
  for (const k of SAVE_KEYS) assert.ok(WIPE_KEYS.includes(k), k);
});

test('a hero of a kind the game does not have leaves a loaded run, its squad and its pool; the rest of the run carries on', async () => {
  const { loadRun, runLays } = await import('../src/sim/run');
  const { UNITS } = await import('../src/sim/units');
  // (a run made by 0.25.0's own code with a Rogue hired and in the pool: a name that version let through, and no hero of today's)
  const old = JSON.parse(readFileSync('test/fixtures/fix-saves/0.25.0.json', 'utf8')) as { run: { roster: { id: number; kind: string }[]; squad: number[]; pool: string[]; gold: number } };
  assert.ok(old.run.roster.some((h) => !UNITS[h.kind]), 'the old run holds a kind the game does not have');
  const r = loadRun(store({ 'legends.run': JSON.stringify(old.run) }))!;
  assert.ok(r, 'still a run');
  assert.ok(r.roster.length > 0 && r.roster.every((h) => !!UNITS[h.kind]));
  assert.equal(r.roster.length, old.run.roster.filter((h) => !!UNITS[h.kind]).length, 'only the vanished kind left');
  assert.ok(r.squad.every((id) => r.roster.some((h) => h.id === id)));
  assert.ok((r.pool ?? []).every((k) => !!UNITS[k]));
  assert.equal(r.gold, old.run.gold);
  assert.ok(runLays(r));
  // (the page's own net under it: the start-up's first board is tried, and a saved run that cannot be drawn is kept aside)
  const main = readFileSync('src/main.ts', 'utf8');
  const at = main.indexOf("await this.ready(this.firstSheets(), 'Preparing the keep…');\n    try {\n      this.buildBattle();");
  assert.ok(at > 0, 'the first board is laid inside a try');
  const net = main.slice(at, main.indexOf('// (the game opens on the castle', at));
  assert.ok(net.includes('if (!savedRun) throw err;') && net.includes('setAside(raw, RUN_KEY)') && net.includes("tellUnreadable(kept, 'run')"));
});

test('a life spent mid-fight is not written until the wave ends, and a Boon pick left waiting is raised as the road is taken up', async () => {
  const main = readFileSync('src/main.ts', 'utf8');
  const lives = main.slice(main.indexOf('private onLives('), main.indexOf('private drawLives('));
  assert.ok(lives.includes('settleLives(this.run, b)'));
  assert.ok(!/\n\s+saveRun\(/.test(lives), 'no save of the run in the middle of a fight');
  const road = main.slice(main.indexOf('private setOutOnRoad('), main.indexOf('private setOutOnRoadNow('));
  assert.ok(road.includes('if (this.run.boons) this.offerBoonsWhenClear();'));
  // (the rule the lives now keep: the run is written as the page is put away only at a deploy)
  const { flushPlan } = await import('../src/flushRules');
  assert.deepEqual(flushPlan({ started: true, phase: 'fight', runSaved: true }), { meta: true, run: false });
  // (and the lives a fight spent are still the run's at its end, counted once however often they are settled)
  const { armyRun, settleLives, livesLeft } = await import('../src/sim/run');
  const { newCastle } = await import('../src/sim/castle');
  const run = armyRun(5, 'orcs', ['knight', 'archer', 'wizard'], newCastle());
  const had = livesLeft(run);
  const b = { lives: { spent: 2, falls: 0 } } as never;
  settleLives(run, b);
  settleLives(run, b);
  assert.equal(livesLeft(run), had - 2);
});

test('a game that cannot start offers a way back: try again, the save code, start over', async () => {
  const { START_FAILED_WORDS, faultText } = await import('../src/startFailedRules');
  assert.equal(faultText(new TypeError('x is not a function')), 'TypeError: x is not a function');
  assert.equal(faultText('plain\nsecond line'), 'plain');
  assert.ok(faultText('y'.repeat(500)).length <= 160);
  assert.equal(faultText(''), 'unknown');
  assert.ok(START_FAILED_WORDS.lines[0].includes('still on this phone'));
  const main = readFileSync('src/main.ts', 'utf8');
  const tail = main.slice(main.indexOf('new Game().start().catch('));
  assert.ok(tail.includes('showStartFailed(err)') && tail.includes('Could not start'));
  // (the card needs nothing of the game: the storage, the save code and the wipe)
  const view = readFileSync('src/startFailed.ts', 'utf8');
  for (const need of ['location.reload()', 'showCopyCode(SAVE_KEYS', 'startOver()', 'SURE_MS']) assert.ok(view.includes(need), need);
  assert.ok(!/from '\.\/main'|__game/.test(view));
});

test('a keep kept aside that reads now is offered back, changed over only on the player’s word, and nothing is lost either way', async () => {
  const { asideOffer, ASIDE_LEFT_KEY, leaveAside, restoreAside, RUN_KEYS, sumWords } = await import('../src/sim/asideKeep');
  const { startedMeta, newMeta, saveMeta, loadMeta } = await import('../src/sim/meta');
  const old = startedMeta(41);
  old.crowns = 4321;
  // (set aside by an earlier version for one bad number: its crowns written as no value)
  const oldText = JSON.stringify({ ...old, crowns: null, xp: { knight: 999 } });
  const hereKeep = startedMeta(42);
  hereKeep.crowns = 15;
  const s = store({ 'legends.meta.unreadable': oldText, 'legends.run': '{"run":1}', 'legends.road': '{"road":1}', 'legends.settings': '{}' });
  saveMeta(hereKeep, s);
  const hereText = s.data.get('legends.meta')!;
  const offer = asideOffer(s, 1)!;
  assert.ok(offer, 'offered');
  assert.equal(offer.raw, oldText);
  assert.equal(offer.sum.heroes, old.unlocked.length);
  assert.match(sumWords(offer.sum), /5 heroes, 0 crowns and 0 army waves won/);
  // (looking changes nothing)
  assert.equal(s.data.get('legends.meta'), hereText);
  assert.equal(s.data.get('legends.meta.unreadable'), oldText);
  // (no: marked, not asked again about that copy; a different copy is asked about)
  const no = store(Object.fromEntries(s.data));
  leaveAside(no, oldText);
  assert.equal(asideOffer(no, 1), null);
  assert.equal(no.data.get('legends.meta.unreadable'), oldText, 'the copy stays');
  no.data.set('legends.meta.unreadable', JSON.stringify(startedMeta(43)));
  assert.ok(asideOffer(no, 1));
  // (yes: the two change places, the replaced keep's runs go, the settings stay)
  assert.equal(restoreAside(s, oldText), true);
  assert.equal(s.data.get('legends.meta'), oldText);
  assert.equal(s.data.get('legends.meta.unreadable'), hereText);
  for (const k of RUN_KEYS) assert.equal(s.data.has(k), false, k);
  assert.equal(s.data.get('legends.settings'), '{}');
  assert.equal(loadMeta(1, s).xp.knight, 999, 'the old keep is the keep');
  // (and back the same way)
  const back = asideOffer(s, 1)!;
  assert.equal(back.raw, hereText);
  assert.equal(restoreAside(s, back.raw), true);
  assert.equal(s.data.get('legends.meta'), hereText);
  // (never offered: none aside, text that is still no keep, a game never begun)
  assert.equal(asideOffer(store({}), 1), null);
  for (const bad of ['{"seed":7,"crowns":120,"unlocked":["knight"', 'hello', '{"x":1}', JSON.stringify(newMeta(3))]) assert.equal(asideOffer(store({ 'legends.meta.unreadable': bad }), 1), null, bad.slice(0, 20));
  // (a storage that refuses the change is put back as it was)
  const full = store({ 'legends.meta.unreadable': oldText, 'legends.meta': hereText });
  const set = full.setItem;
  full.setItem = (k: string, v: string) => {
    if (k === 'legends.meta' && v === oldText) throw new Error('full');
    set(k, v);
  };
  assert.equal(restoreAside(full, oldText), false);
  assert.equal(full.data.get('legends.meta'), hereText);
  assert.equal(full.data.get('legends.meta.unreadable'), oldText);
  assert.ok(WIPE_KEYS.includes(ASIDE_LEFT_KEY));
  // (the page asks at the start, only when this load read its keep, and never changes them over itself)
  const main = readFileSync('src/main.ts', 'utf8');
  assert.match(main, /if \(unreadable !== null\) await tellUnreadable\(keepUnreadable\(unreadable\)\);\s+\/\/[^\n]*\n\s+else await offerAsideKeep\(this\.meta\);/);
  const view = readFileSync('src/asideKeepView.ts', 'utf8');
  assert.ok(view.indexOf('restoreAside(') > view.indexOf('primary:'), 'restored only from the button');
  assert.ok(view.indexOf('stopSaves()') < view.indexOf('location.reload()'));
});

test('the heroes’ places are kept with the run, read with care, and never read by the fight', async () => {
  const { armyRun, loadRun, saveSlot, startStage, summon } = await import('../src/sim/run');
  const { newCastle } = await import('../src/sim/castle');
  const run = armyRun(5, 'orcs', ['knight', 'archer', 'wizard'], newCastle());
  summon(run);
  summon(run);
  const [a, b] = run.roster.map((h) => h.id);
  const plain = JSON.stringify(startStage(run).units.map((u) => [u.def, u.u, u.v]));
  run.spots = { [a]: [3, 9], [b]: [4, 10] };
  const s = store();
  saveSlot(run, s);
  const back = loadRun(s)!;
  assert.deepEqual(back.spots, { [a]: [3, 9], [b]: [4, 10] });
  // (the fight's rules do not read them: the same board with or without)
  assert.equal(JSON.stringify(startStage(back).units.map((u) => [u.def, u.u, u.v])), plain);
  // (only what reads as places: a hero of the run, a tile of two whole numbers)
  const odd = { ...JSON.parse(s.data.get('legends.run')!), spots: { [a]: [3, 9], 999: [1, 1], [b]: [1.5, 2], x: 'no' } };
  assert.deepEqual(loadRun(store({ 'legends.run': JSON.stringify(odd) }))!.spots, { [a]: [3, 9] });
  for (const bad of ['x', 5, [], { [a]: 'x' }, null]) assert.equal(loadRun(store({ 'legends.run': JSON.stringify({ ...odd, spots: bad }) }))!.spots, undefined);
  // (the page: every save of the run on the screen carries them, and a run taken up from the storage sets its heroes back on them)
  const main = readFileSync('src/main.ts', 'utf8');
  assert.ok(!main.includes('saveSlot as saveRun'));
  assert.match(main, /function saveRun\(run: Run\): boolean \{[\s\S]*?return saveSlot\(run\);\n\}/);
  assert.ok((main.match(/this\.takeSpots\(\);/g) ?? []).length >= 5, 'the start, Continue and the three slots');
});

test('an old mode’s slot is emptied only once the keep that holds its pay is written, and is never paid twice', async () => {
  const { guardedSave, heldSlots, onceSaved } = await import('../src/sim/saveGuard');
  const { settleStandSlot, OLD_STAND_KEY } = await import('../src/sim/standGone');
  const { startedMeta, saveMeta, loadMeta } = await import('../src/sim/meta');
  const slot = JSON.stringify({ v: 1, seed: 99, wave: 14, best: 14, armies: ['orcs'] });
  // (a storage that is full for now: reads and removals go through, writes are refused)
  const s = store({ [OLD_STAND_KEY]: slot, 'other.key': '1' });
  let full = true;
  const real = { ...s, setItem: (k: string, v: string) => { if (full) throw Object.assign(new Error('full'), { name: 'QuotaExceededError' }); s.setItem(k, v); } };
  const m = startedMeta(4);
  const before = m.crowns;
  const held = heldSlots(real, [OLD_STAND_KEY]);
  const g = settleStandSlot(m, held.store)!;
  assert.ok(g.crowns > 0 && m.crowns === before + g.crowns, 'paid in memory');
  assert.deepEqual(held.held, [OLD_STAND_KEY]);
  assert.equal(s.data.get(OLD_STAND_KEY), slot, 'the slot is still there');
  // (a key that is not an old slot is removed at once; a slot that is not there does not wait)
  held.store.removeItem('other.key');
  assert.equal(s.data.has('other.key'), false);
  onceSaved('legends.meta', held.empty);
  assert.equal(saveMeta(m, real), false, 'the save is refused');
  assert.equal(s.data.get(OLD_STAND_KEY), slot, 'and the slot stays: the pay is not lost if the page closes now');
  // (closed now: the next start reads the slot and pays, once)
  const next = loadMeta(1, { getItem: () => JSON.stringify(startedMeta(4)) });
  assert.equal(settleStandSlot(next, heldSlots(real, [OLD_STAND_KEY]).store)!.crowns, g.crowns);
  // (or the storage frees up this visit: the first save that goes in empties the slot, so it cannot be paid again)
  full = false;
  assert.equal(saveMeta(m, real), true);
  assert.equal(s.data.has(OLD_STAND_KEY), false, 'emptied as the keep with its pay went in');
  assert.equal(JSON.parse(s.data.get('legends.meta')!).crowns, before + g.crowns);
  assert.equal(settleStandSlot(loadMeta(1, s), heldSlots(real, [OLD_STAND_KEY]).store), undefined, 'nothing left to pay');
  // (what waits runs once, after a write of its own key, and a fault in it does not fail the save)
  let n = 0;
  onceSaved('k', () => { n++; throw new Error('x'); });
  assert.equal(guardedSave(s, 'other', '1'), true);
  assert.equal(n, 0);
  assert.equal(guardedSave(s, 'k', '1'), true);
  assert.equal(guardedSave(s, 'k', '2'), true);
  assert.equal(n, 1);
  // (the page settles the old slots through it, and waits on the keep's save)
  const main = readFileSync('src/main.ts', 'utf8');
  for (const call of ['migrateOldClimb(this.meta, oldSlots.store)', 'settleStandSlot(this.meta, oldSlots.store,', 'settleCalamitySlot(this.meta, oldSlots.store,', "onceSaved('legends.meta', oldSlots.empty)"]) assert.ok(main.includes(call), call);
});
