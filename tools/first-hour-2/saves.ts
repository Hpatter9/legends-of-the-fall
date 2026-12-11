// Saves for FIRST-HOUR-2's screenshots (`tools/first-hour-2/shots.mjs`, docs/samples/first-hour-2/): a young save with the Holy band at a
// low level that has beaten the Orc Warband (so the Undead Legion ahead is Overmatched), every tutorial seen; and the same save on a run
// with its first rune in the bag and the rune card not yet seen.
import { startedMeta } from '../../src/sim/meta';
import { ARMIES } from '../../src/sim/armies';
import { armyRun, recruit } from '../../src/sim/run';
import { xpFor } from '../../src/sim/levels';
import { TUTORIALS } from '../../src/tutorialRules';
import { RUN_ORDER } from '../../src/firstStepsRules';
import { chooseKing } from '../../src/sim/kingsOwned';
import { newRunes } from '../../src/sim/runes';

const BAND = ['paladin', 'inquisitor', 'cleric'];

export function meta(runeCard = false, campCards = false, warbandCard = false) {
  const m = startedMeta(7);
  chooseKing(m, 'iron_stag');
  m.unlocked = [...BAND, 'ranger'];
  m.party = [...BAND, 'ranger'];
  m.heroesSeen = [...m.unlocked];
  for (const k of m.unlocked) m.xp[k] = xpFor(4);
  m.crowns = 120;
  m.bestStage = 10;
  const orcs = ARMIES[0];
  m.armies[orcs.id] = { waves: orcs.waves.length, best: orcs.waves.length, won: orcs.waves.length, clears: 1, stars: {}, met: { '0': 7 }, first: 1 };
  m.armySeen = ARMIES.slice(0, 2).map((a) => a.id);
  m.featuresTold = ['autoMerge', 'autoPlace', 'autoRunes'];
  m.firstSteps = { done: [...RUN_ORDER], ran: true, off: true };
  m.runsBegun = 1;
  m.tutorials = TUTORIALS.map((t) => t.id).filter((id) => (!runeCard || id !== 'runeFirst') && (!campCards || (id !== 'pause' && id !== 'daily')) && (!warbandCard || id !== 'warband'));
  return m;
}

/** An Undead Legion run on its second wave, one rune in the bag. */
export function run() {
  const r = armyRun(5, ARMIES[1].id, BAND);
  r.stage = 2;
  for (const k of BAND) recruit(r, k);
  r.gold = 20;
  const runes = (r.runes ??= newRunes());
  runes.bag.push({ id: runes.next++, kind: 'ember', lv: 1 });
  return r;
}
