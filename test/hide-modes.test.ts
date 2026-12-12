// The Calamity is hidden for now (docs/notes/hide-modes.md): it cannot be reached from the page's tap targets or rules while the flag
// is on. The mode's own sim code and tests stay.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { modesHidden, HIDDEN_MODE_ACHIEVEMENTS, modeShown, questNeedsHiddenMode, questShown } from '../src/sim/hiddenModes';
import { QUESTS } from '../src/sim/questData';
import { canOffer, objectivesOf, refreshOffers } from '../src/sim/quests';
import { ACHIEVEMENTS, shownAchievements, BOON_ACHIEVEMENTS } from '../src/sim/achievements';
import { startedMeta } from '../src/sim/meta';
import { dueScene } from '../src/sim/sceneRules';
import { setModesHidden } from '../src/sim/hiddenModes';
import { CONTENT_HEROES } from '../src/sim/contentHeroes';
import { questById } from '../src/sim/questData';
import { questBattleById } from '../src/sim/questBattles';
import { ALL_HEROES } from '../src/sim/units';

const open = (): ReturnType<typeof startedMeta> => {
  const m = startedMeta(7);
  m.opened = ['castle', 'tower', 'calamity'];
  m.tower = 30;
  m.calamity = { best: 3, clears: 1 } as never;
  return m;
};

test('the flag hides the Calamity', () => {
  assert.equal(modesHidden(), true);
  assert.equal(modeShown('calamity'), false);
});

test('no quest that needs the Calamity is ever offered, even on a save that has them open', () => {
  const m = open();
  const hidden = QUESTS.filter(questNeedsHiddenMode);
  assert.ok(hidden.length > 20, `${hidden.length} hidden-mode quests`);
  for (const q of hidden) assert.equal(canOffer(m, q), false, q.id);
  for (let d = 20260101; d < 20260130; d++) refreshOffers(m, d);
  for (const o of m.quests!.offers) assert.ok(questShown(QUESTS.find((q) => q.id === o.id)!), o.id);
});

test('every quest still offered has no mode goal, so none can strand a player', () => {
  for (const q of QUESTS.filter(questShown)) {
    for (const g of objectivesOf(q)) assert.ok(!['calGuardian', 'calClear'].includes(g.kind), q.id);
  }
});

test('no achievement is the Calamity\'s alone: with it hidden every achievement is shown but the Boon ones', () => {
  const m = open();
  assert.deepEqual(HIDDEN_MODE_ACHIEVEMENTS, []);
  // (LOOSE-ENDS: with the events off, the Boon achievements, which no run can earn: `BOON_ACHIEVEMENTS`)
  assert.equal(shownAchievements(m).length, ACHIEVEMENTS.length - BOON_ACHIEVEMENTS.length);
});

test('the Calamity reveal scene is not due while hidden', () => {
  assert.equal(dueScene(open(), { kind: 'calOpen' }), null);
});

test('the camp builds no place for the Calamity, and the page has no other way in', () => {
  const home = readFileSync('src/home.ts', 'utf8');
  assert.match(home, /const showCal = modeShown\('calamity'\)/);
  assert.match(home, /enterCalamity\(\): void \{\s*if \(!modeShown\('calamity'\)\) return;/);
  assert.match(home, /modeShown\('calamity'\) && \(modeOpen/);
  const main = readFileSync('src/main.ts', 'utf8');
  assert.match(main, /if \(!modeShown\(kind\)\) return;/);
  assert.match(main, /modeShown\('calamity'\) && modeOpen\(this\.meta, 'calamity'\)/);
});

/** The quests of a chain, the last one first (each `after` the one before). */
const chainOf = (last: string): string[] => {
  const out: string[] = [];
  for (let q = questById(last); q; q = q.after ? questById(q.after) : undefined) out.push(q.id);
  return out;
};

test('every hero, tale hero and Mythic has a reachable earning path while the Calamity is hidden', () => {
  assert.equal(modesHidden(), true);
  const content = new Map(CONTENT_HEROES.map((c) => [c.kind, c]));
  for (const kind of ALL_HEROES) {
    const c = content.get(kind);
    // (a hero not earned by a quest is collected by shards from summoning stones, which no mode gates)
    if (!c) continue;
    // the hero's last quest is the one whose reward makes it join
    const lastQuest = QUESTS.find((q) => (q.reward as { hero?: { kind: string } }).hero?.kind === kind);
    assert.ok(lastQuest, `${kind} has a hero quest`);
    for (const id of chainOf(lastQuest!.id)) {
      const q = questById(id)!;
      assert.ok(questShown(q), `${kind}: ${id} is offered while hidden`);
      for (const g of objectivesOf(q)) {
        assert.ok(!['calGuardian', 'calClear'].includes(g.kind), `${kind}: ${id} goal ${g.kind}`);
        if (g.kind === 'battle') assert.ok(questBattleById(g.battle), `${kind}: ${id} battle exists`);
      }
    }
  }
});

test('the four re-pointed hero chains keep their original goals when the Calamity returns; the two old endless-mode tales keep army goals', () => {
  const repointed = ['taleClockStopped', 'taleEyrieAsh', 'mythic-astrax-trace', 'mythic-nyxara-trace'];
  // (STAND-GONE: the Chains and Throne tales' goals are army goals of their own now, whether the Calamity is hidden or shown)
  const baked = (): string[] => ['taleChainsWorth', 'taleThroneSummons'].map((id) => questById(id)!.goal.kind);
  const taken = repointed.map((id) => questById(id)!.goal.kind);
  assert.ok(!taken.some((k) => ['calGuardian', 'calClear'].includes(k)));
  assert.deepEqual(baked(), ['wavesWon', 'bossDown']);
  setModesHidden(false);
  try {
    assert.deepEqual(repointed.map((id) => questById(id)!.goal.kind), ['calGuardian', 'calClear', 'calGuardian', 'calGuardian']);
    assert.deepEqual(baked(), ['wavesWon', 'bossDown']);
  } finally {
    setModesHidden(true);
  }
});

test('the re-pointed Mythic chains stay endgame: Legendary or Mythic tier army goals', () => {
  for (const id of ['mythic-astrax-trace', 'mythic-astrax-rite', 'mythic-nyxara-trace', 'mythic-nyxara-rite']) {
    const g = questById(id)!.goal as { tier?: number };
    assert.ok((g.tier ?? 0) >= 3, id);
  }
});
