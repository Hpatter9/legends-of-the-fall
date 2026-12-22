// FIX-SPEED (docs/notes/fix-speed.md): `fightSheets` names every sheet a run can put on the board. Each army's whole run is played here by
// the greedy player, and every unit that was ever in a fight (the heroes hired, the foes of each wave, whatever was raised or called in)
// must be drawn from a sheet the rule named before the run's first fight.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ARMIES, armyFoes } from '../src/sim/armies';
import { autoDeploy, autoRound } from '../src/sim/autoplay';
import { fight, stepBattle, type Battle } from '../src/sim/battle';
import { newCastle } from '../src/sim/castle';
import { startDuel } from '../src/sim/duel';
import { startedMeta, type Meta } from '../src/sim/meta';
import { startDaily } from '../src/sim/modes';
import { NEMESIS, type NemSnap } from '../src/sim/nemesis';
import { castOf, CHAIN_BATTLES, KING_BATTLES, LOST_BATTLES, NEW_BATTLES, QUEST_BATTLES, TALE_BATTLES } from '../src/sim/questBattles';
import { MYTHIC_BATTLES } from '../src/sim/mythicQuests';
import { lapLength, lapOf, startRoad, walkOn } from '../src/sim/road';
import { armyRun, finish, noteFight, recruit, runTheme, startStage, type Run } from '../src/sim/run';
import { ALL_HEROES, UNITS } from '../src/sim/units';
import { CALLED_BY, fightSheets, foeKinds, heroSheets, unitSheet } from '../src/render/fightSheetRules';
import { heroLook, rearView } from '../src/render/heroFacing';
import { summonLook } from '../src/render/summonArt';
import layout from '../src/art/units/sheets.json';
import awakened from '../src/art/awakened/manifest.json';

const KNOWN = new Set([...Object.keys(layout), ...Object.keys(awakened.layouts)]);

type Seen = Map<string, string>;
/** Play one wave to its end, keeping every sheet the board would draw a unit from: a look it borrows (a form, a guise) as `UnitSprite` picks
 *  it, and its own, which it goes back to. */
function playSeen(b: Battle, seen: Seen, ticks = 4000): void {
  const note = (): void => {
    for (const u of b.units) {
      const hero = u.side === 'hero';
      const who = `${u.def} (grade ${u.grade ?? 1}, ${u.side})`;
      seen.set(unitSheet(u.def, u.grade ?? 1, hero && u.tag !== undefined && u.owner === undefined), who);
      if (u.look && !(hero && summonLook(u.def))) seen.set(heroLook(u.def, u.look), `${who} looking like ${u.look}`);
    }
  };
  note();
  for (let i = 0; i < ticks && b.phase === 'fight'; i++) {
    stepBattle(b);
    if (i % 5 === 0) note();
  }
  note();
}
/** Every sheet seen, and its view from behind, was named. */
function allNamed(named: ReadonlySet<string>, seen: Seen, where: string): void {
  for (const [sheet, who] of seen) for (const s of [sheet, rearView(sheet)]) assert.ok(named.has(s), `${where}: ${who} is drawn from ${s}, which the rule did not name`);
}
/** Play a run's waves from where it stands to its end (each counted won), hiring as it goes. */
function playRun(run: Run, meta: Meta, seen: Seen): void {
  for (let wave = 0; wave < 40 && !run.over && !run.cleared; wave++) {
    autoRound(run, meta);
    const b = startStage(run);
    autoDeploy(b, run, meta);
    fight(b);
    playSeen(b, seen);
    noteFight(run, b);
    finish(run, true, 3);
  }
}
/** A save that owns everyone, with this party. */
function metaWith(party: readonly string[], seed = 11): Meta {
  const meta = startedMeta(seed);
  meta.unlocked = [...ALL_HEROES];
  meta.party = [...party];
  return meta;
}
const TRICKY = ['kitsune', 'druid', 'werewolf', 'beastmaster', 'illusionist'];

test('every unit of every army\'s run is drawn from a sheet the rule named before the run began', () => {
  ARMIES.forEach((army, n) => {
    // (a party that calls things up: the Beastmaster's wolves, the Druid's treant, the Reaper's wraith, the Illusionist's decoys)
    const party = ['beastmaster', 'druid', 'reaper', 'illusionist', 'samuraiCommander', 'knight', 'cleric'].filter((k) => ALL_HEROES.includes(k));
    const run: Run = armyRun(100 + n, army.id, party.slice(0, 5));
    const named = new Set(fightSheets(run));
    const seen: Seen = new Map();
    playRun(run, metaWith(party.slice(0, 5), 11 + n), seen);
    assert.ok(seen.size > 8, `${army.id}: a run was played`);
    allNamed(named, seen, army.id);
  });
});

test('the rule names what bosses call in, a hero\'s forms and awakened looks, and only sheets the game has', () => {
  for (const army of ARMIES) {
    const run = armyRun(5, army.id, ['knight', 'kitsune', 'werewolf', 'druid', 'wizard'].filter((k) => ALL_HEROES.includes(k)));
    const foes = foeKinds(run);
    for (const [boss, called] of Object.entries(CALLED_BY)) if (foes.includes(boss)) assert.ok(foes.includes(called), `${boss} calls ${called}`);
    for (const s of fightSheets(run, () => 2)) assert.ok(KNOWN.has(s), `${army.id}: ${s} is a sheet the game has`);
    // (a run's set is a small part of the game's sheets: the point of loading it first)
    assert.ok(fightSheets(run).length < KNOWN.size / 3, `${army.id}: ${fightSheets(run).length} of ${KNOWN.size}`);
  }
  // (a merge to the third grade changes the Werewolf's shape; an awakened hero keeps its plain sheet for a mirror image)
  if (UNITS.werewolf) assert.ok(heroSheets('werewolf', 0).includes('hero_res_werewolf_brute'));
  const plain = heroSheets('knight', 0);
  const woken = heroSheets('knight', 2);
  for (const s of plain) assert.ok(woken.includes(s), `the awakened Knight still has ${s}`);
  assert.ok(woken.length > plain.length, 'and its awakened sheet beside it');
});

test('the Daily, whatever its day and theme', () => {
  const themes = new Set<string>();
  for (let d = 1; d <= 12; d++) {
    const run = startDaily(metaWith(TRICKY, d), 20270100 + d);
    themes.add(runTheme(run)?.id ?? 'none');
    const named = new Set(fightSheets(run));
    const seen: Seen = new Map();
    playRun(run, metaWith(TRICKY, d), seen);
    assert.ok(seen.size > 5, 'a daily was played');
    allNamed(named, seen, `the daily of day ${d}`);
  }
  assert.ok(themes.size > 1, 'more than one theme was played');
});

test('the Long Road: stretch after stretch with one warband, and the second lap', () => {
  const leg = (): number => (run.mode?.kind === 'road' ? run.mode.leg : 0);
  let run = startRoad(TRICKY, newCastle(), 44);
  const meta = metaWith(TRICKY);
  // (the rule is asked again as each stretch is walked on to, as the page's gate asks it for each board)
  for (const from of [0, lapLength() - 1]) {
    run = startRoad(TRICKY, newCastle(), 44 + from, from);
    for (let n = 0; n < 3; n++) {
      const named = new Set(fightSheets(run));
      const seen: Seen = new Map();
      playRun(run, meta, seen);
      assert.ok(seen.size > 5, `stretch ${leg()} was played`);
      allNamed(named, seen, `the road's stretch ${leg()} (lap ${lapOf(leg())})`);
      assert.ok(run.cleared, `stretch ${leg()} was cleared`);
      walkOn(run);
    }
  }
  assert.ok(lapOf(leg()) >= 2, 'the second lap was walked');
});

test('every quest battle, its guests and its cast', () => {
  const meta = metaWith(TRICKY);
  const guests = new Set<string>();
  for (const qb of [...QUEST_BATTLES, ...CHAIN_BATTLES, ...TALE_BATTLES, ...LOST_BATTLES, ...NEW_BATTLES, ...MYTHIC_BATTLES, ...KING_BATTLES]) {
    const cast = castOf(meta, qb) ?? [];
    const run = armyRun(9, ARMIES[0].id, [...new Set([...cast, ...TRICKY])]);
    run.mode = { kind: 'quest', quest: qb.id, cast };
    const named = new Set(fightSheets(run));
    const seen: Seen = new Map();
    playRun(run, meta, seen);
    assert.ok(seen.size > 3, `${qb.id} was played`);
    if (qb.rules?.protect) {
      guests.add(qb.rules.protect.kind);
      assert.ok([...seen.values()].some((w) => w.startsWith(qb.rules!.protect!.kind)), `${qb.id}: its guest stood in the fight`);
    }
    allNamed(named, seen, qb.id);
  }
  assert.ok(guests.size > 1, 'battles with guests were among them');
});

test('a duel: the champion and a nemesis of any base, its army\'s or not', () => {
  const was = NEMESIS.on;
  NEMESIS.on = true;
  try {
    for (const base of ['skeleton', 'orcGrunt', 'stoneGolem'].filter((k) => UNITS[k])) {
      const run = armyRun(11, 'undead', ['kitsune', 'knight']);
      const h = recruit(run, 'kitsune');
      run.squad.push(h.id);
      run.stage = 3;
      run.nemesis = { members: [{ id: 1, base, name: 'Rattle', epithet: 'the Bony', rank: 'lieutenant', might: 3, scars: 0, traits: [], weak: [] } as unknown as NemSnap], waves: { '3': [1] } };
      const named = new Set(fightSheets(run));
      const b = startDuel(run, { id: 1 }, h.id);
      assert.equal(b.units.find((u) => u.side === 'foe')?.def, base, 'the nemesis stands in the ring');
      fight(b);
      const seen: Seen = new Map();
      playSeen(b, seen);
      allNamed(named, seen, `a duel with a ${base}`);
    }
  } finally {
    NEMESIS.on = was;
  }
});

test('a shape carried from the last fight: the Kitsune still dressed as a foe of another army', () => {
  const run = armyRun(5, 'golems', ['kitsune', 'knight']);
  const h = recruit(run, 'kitsune');
  run.squad.push(h.id);
  const foe = armyFoes(ARMIES[0]).find((k) => !foeKinds(run).includes(k))!;
  const sheet = UNITS[foe].sheet;
  assert.ok(!fightSheets(run).includes(sheet), `${foe} is no foe of this army`);
  h.form = [{ key: 'guise', left: 5000, full: 8000, def: foe, look: sheet }];
  assert.ok(fightSheets(run).includes(sheet), 'its guise is named');
  // (and it is what the fight draws her from)
  const b = startStage(run);
  autoDeploy(b, run, metaWith(['kitsune', 'knight']));
  fight(b);
  const seen: Seen = new Map();
  playSeen(b, seen, 60);
  assert.ok(seen.has(sheet), 'she fights on in it');
  allNamed(new Set(fightSheets(run)), seen, 'the guise');
});
