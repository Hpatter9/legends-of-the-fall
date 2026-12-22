// FIX-LATE-GAME (docs/notes/fix-late-game-saves.md): the saves a month or a year old and the one with everything done
// (`tools/fix-late-game/saves.ts`), and the rules a late save broke: advice that could not be followed, relic shards past rank V that
// were paid in crowns without a word, spare talent points called "to spend", and a "next army" with nothing left in it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ladder, legal, maxed, TODAY } from '../tools/fix-late-game/saves';
import { ALL_HEROES } from '../src/sim/units';
import { ARMIES, armyStars, totalStars } from '../src/sim/armies';
import { ARMY_STARS } from '../src/sim/tiers';
import { levelOfKind, MAX_LEVEL, xpFor } from '../src/sim/levels';
import { awakenedOf } from '../src/sim/awaken';
import { MAX_AWAKEN, OVERFLOW_CROWNS } from '../src/sim/awakenRules';
import { newMeta, pickStarter, startedMeta, useStones, type Meta } from '../src/sim/meta';
import { kingLevel, KING_CAP } from '../src/sim/king';
import { ACHIEVEMENTS, unclaimed } from '../src/sim/achievements';
import { KEPT, KEPT_IDS } from '../src/sim/keptRelics';
import { relicFull } from '../src/sim/keptCollection';
import { boundOf } from '../src/sim/warHorn';
import { EIDOLON_IDS } from '../src/sim/eidolons';
import { codexWaiting } from '../src/sim/codex';
import { SET_TRAITS, setProgress } from '../src/sim/hall';
import { comebackTips } from '../src/sim/comeback';
import { ravensHelp } from '../src/sim/unlock';
import { openAll, sumLoot } from '../src/sim/armyStars';
import { pointsFree, pointsToSpend, talentSummary, treeFull, TREES, canLearn } from '../src/sim/talents';
import { armyIsNext } from '../src/armyShown';
import { chipNumber } from '../src/topbarRules';

const again = (m: Meta): string => JSON.stringify(legal(m));
const full = maxed();

test('every built save is a legal one: the game loads it, and loading it again changes nothing', () => {
  for (const [name, m] of [['day 30', ladder(30)], ['day 120', ladder(120)], ['maxed', full]] as const) {
    assert.equal(again(m), JSON.stringify(m), `${name} is what the game's own load makes of it`);
    assert.ok(m.crowns >= 0 && Number.isInteger(m.crowns) && Number.isInteger(m.stones ?? 0), `${name}: whole crowns and ravens`);
    assert.ok(m.party.length === 5 && m.party.every((k) => m.unlocked.includes(k)), `${name}: a party of five it owns`);
  }
});

test('the ladder grows with its days', () => {
  const a = ladder(7);
  const b = ladder(60);
  assert.ok(b.unlocked.length > a.unlocked.length && totalStars(b) > totalStars(a) && kingLevel(b) > kingLevel(a));
  assert.ok((b.quests?.done.length ?? 0) > (a.quests?.done.length ?? 0), 'quests handed in');
  assert.ok((b.longRoad?.best ?? 0) > 0 && !a.longRoad, 'the Long Road opens between them');
  assert.equal(Object.keys(b.daily).length, 60, 'a daily a day');
  assert.ok(b.daily[String(TODAY)], 'the last of them today');
});

test('the maxed save has everything done', () => {
  const m = full;
  assert.deepEqual([...m.unlocked].sort(), [...ALL_HEROES].sort(), 'every hero');
  for (const k of m.unlocked) {
    assert.equal(levelOfKind(m, k), MAX_LEVEL, `${k} at the top level`);
    assert.equal(awakenedOf(m, k), MAX_AWAKEN, `${k} twice awakened`);
    if (TREES[k]) assert.ok(treeFull(m, k), `${k}'s talents all taken`);
  }
  assert.equal(totalStars(m), ARMIES.length * ARMY_STARS, 'every army star');
  for (const a of ARMIES) assert.equal(armyStars(m, a).got, ARMY_STARS);
  assert.equal(kingLevel(m), KING_CAP);
  assert.equal(m.achievements.length, ACHIEVEMENTS.length);
  assert.equal(unclaimed(m).length, 0, 'every achievement claimed');
  assert.equal(codexWaiting(m).length, 0, 'every codex reward claimed');
  assert.ok(KEPT_IDS.filter((id) => KEPT[id].rarity !== 'unique').every((id) => relicFull(m, id)), 'every relic at rank V');
  for (const id of KEPT_IDS) assert.ok((m.reliquary!.ranks[id] ?? 0) >= 1, `${id} held`);
  assert.deepEqual([...boundOf(m)].sort(), [...EIDOLON_IDS].sort(), 'every Eidolon bound');
  for (const t of SET_TRAITS()) assert.ok(setProgress(m, t.id).done && m.hallSets!.includes(t.id), `${t.id}'s set claimed`);
  assert.equal(m.quests!.active.length, 0, 'no quest left under way');
  assert.ok(m.quests!.offers.every((o) => /^rep/.test(o.id)), 'only the repeatable papers are left to come');
  assert.ok((m.longRoad!.best ?? 0) > 300 && m.longRoad!.paid === 30, 'three laps of the Long Road and more');
});

test('absurd purses load as they are', () => {
  const m = maxed(999_999_999, 999_999);
  assert.equal(m.crowns, 999_999_999);
  assert.equal(m.stones, 999_999);
  assert.equal(again(m), JSON.stringify(m));
});

test('with every hero owned and full, a raven brings crowns alone, and the defeat card no longer sends the player to the Rookery', () => {
  const m = structuredClone(full);
  assert.equal(ravensHelp(m), false);
  const crowns = m.crowns;
  const pulls = useStones(m, 10)!;
  assert.ok(pulls.every((p) => !p.isNew && p.shards === 0 && (p.crowns ?? 0) >= OVERFLOW_CROWNS), 'every raven of ten paid crowns in tribute');
  assert.equal(m.crowns - crowns, pulls.reduce((n, p) => n + (p.crowns ?? 0), 0));
  const tips = comebackTips(m, { army: 'golems', tier: 4, party: m.party });
  assert.ok(!tips.some((t) => t.id === 'summon'), 'no "ravens are sitting in the Rookery"');
  assert.ok(tips.length >= 2, 'still two pointers at least');
  // (and with no ravens but a full purse: no "a chest of ravens might find a hero")
  m.stones = 0;
  m.crowns = 999_999_999;
  assert.ok(!comebackTips(m, { army: 'golems', tier: 4, party: m.party }).some((t) => t.id === 'summon'));
});

test('while a raven can still bring a hero something, the defeat card says so as before', () => {
  const m = ladder(30);
  assert.equal(ravensHelp(m), true);
  m.stones = 3;
  m.stash = [];
  const tip = comebackTips(m, { party: m.party }, 9).find((t) => t.id === 'summon');
  assert.match(tip!.text, /3 ravens are sitting in the Rookery/);
  // (one hero short of its last oath is enough)
  const near = structuredClone(full);
  near.shards[near.party[0]]--;
  assert.equal(ravensHelp(near), true);
});

test('a party at the top level is not told its losses are XP', () => {
  const tips = comebackTips(full, { army: 'golems', tier: 4, party: full.party }, 9);
  const last = tips.find((t) => t.id === 'again')!;
  assert.doesNotMatch(last.text, /XP|leaves them stronger/);
  assert.match(last.text, /who marches, where they stand, and when the king casts/);
  const young = startedMeta(7);
  for (const k of young.party) young.xp[k] = xpFor(40);
  assert.match(comebackTips(young, { party: young.party }, 9).find((t) => t.id === 'again')!.text, /Even a lost battle leaves them stronger/);
  // (one hero under the top level still earns)
  const mixed = structuredClone(full);
  mixed.xp[mixed.party[0]] = xpFor(99);
  assert.match(comebackTips(mixed, { party: mixed.party }, 9).find((t) => t.id === 'again')!.text, /Even a lost battle leaves them stronger/);
});

test('Open all on a full Reliquary: the crowns tile holds every crown the purse got, the full relics\' shards among them', () => {
  const m = maxed();
  m.stash = ARMIES.slice(0, 6).map((a, i) => ({ army: a.id, at: 11, tier: 4, seed: 40 + i }));
  const before = m.crowns;
  const loots = openAll(m);
  const over = loots.flatMap((l) => l.items).reduce((n, it) => n + (it.over ?? 0), 0);
  assert.ok(over > 0, 'some shards were past the highest rank');
  assert.equal(sumLoot(loots).crowns, m.crowns - before);
});

test('a full talent tree has no points "to spend", though a top-level hero earns more than the tree takes', () => {
  const m = full;
  const k = m.party[0];
  assert.ok(pointsFree(m, k) > 0, 'spare points are left over');
  assert.ok(!TREES[k].nodes.some((n) => canLearn(m, k, n.id)), 'with nothing to buy');
  assert.equal(pointsToSpend(m, k), 0);
  assert.match(talentSummary(m, k), /^Every row taken · 10 learned · 38 of 38 points used$/);
  const young = ladder(30);
  const y = young.unlocked.find((h) => TREES[h] && !treeFull(young, h))!;
  assert.equal(pointsToSpend(young, y), pointsFree(young, y));
  assert.match(talentSummary(young, y), /^\d+ points? to spend · \d+ learned · \d+ of 38 points used$/);
  const fresh = newMeta(3);
  pickStarter(fresh, 0);
  assert.match(talentSummary(fresh, fresh.party[0]), /^0 points to spend · 0 learned · 0 of 38 points used$/);
});

test('an army with every star won is not a "next army"', () => {
  assert.equal(armyIsNext(armyStars(full, ARMIES[ARMIES.length - 1])), false);
  const m = ladder(30);
  const open = ARMIES.find((a) => armyStars(m, a).got < ARMY_STARS)!;
  assert.equal(armyIsNext(armyStars(m, open)), true);
});

test('the top bar\'s count never grows past four characters, however absurd the purse', () => {
  assert.equal(chipNumber(999_999_999), '999M');
  assert.equal(chipNumber(1_000_000_000), '1B', 'not "1000M"');
  assert.equal(chipNumber(1_000_006_489), '1B');
  assert.equal(chipNumber(2_147_483_647), '2.1B');
  assert.equal(chipNumber(87_000_000_000), '87B');
  assert.equal(chipNumber(1_500_000_000_000), '1.5T');
  for (const n of [1e9, 9.99e9, 1e10, 9.99e11, 1e12, 4.2e13, Number.MAX_SAFE_INTEGER]) assert.ok(chipNumber(n).length <= 5, `${n}: ${chipNumber(n)}`);
  // (and below a thousand million it reads as it did)
  assert.equal(chipNumber(1_234_567), '1.2M');
  assert.equal(chipNumber(250_000), '250k');
});
