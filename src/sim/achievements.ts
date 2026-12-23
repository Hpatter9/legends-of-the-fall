// Achievements: things a player can do, each with crowns and summoning stones for the first time it is earned. A check reads what the game
// has just settled (a finished fight, the run, the meta), so it is pure: no Pixi, no DOM. The unlocked ids are kept in
// `Meta.achievements`; `checkAchievements` returns what was new, for the toast. The crowns and stones wait until the player taps Claim on
// the achievements page (`claimAchievement`); the ones already paid are kept in `Meta.claimed`.

import { SEVENTH } from './seventh';
import { RUN_EVENTS } from './events';
import { LONG_ROAD, ROAD_BOONS } from './roadSave';
import type { Battle } from './battle';
import { BOSS_IDS } from './foes';
import type { Meta } from './meta';
import { levelOfKind } from './levels';
import type { Run } from './run';
import { ALL_HEROES, UNITS } from './units';
import { traitsOf } from './traits';

export interface AchievementCtx {
  /** The finished fight, when the check follows one (absent for a check on the run alone). */
  battle?: Battle;
  /** Whether that fight was won, and the stage it was. */
  won: boolean;
  stage: number;
  /** The stars the fight earned. */
  stars: number;
  run: Run;
  meta: Meta;
}

export interface Achievement {
  id: string;
  name: string;
  /** What to do, in plain words. */
  text: string;
  /** Crowns paid the first time it is earned. */
  crowns: number;
  /** Summoning stones paid with them, where not `ACHIEVEMENT_STONES` (the big milestones pay a little more). */
  stones?: number;
  earned(c: AchievementCtx): boolean;
  /** How far on it is, for the page (only for ones that count up). */
  meter?(m: Meta): { now: number; need: number };
}

/** The heroes that fought in a finished fight: every hero placed (alive or fallen). */
const heroesIn = (b: Battle | undefined) => (b?.units ?? []).filter((u) => u.side === 'hero' && !UNITS[u.def].summon);
const sumStars = (m: Meta) => Object.values(m.stars).reduce((n, s) => n + s, 0);
const dailiesCleared = (m: Meta) => Object.values(m.daily).filter((e) => e.cleared).length;
/** The highest lasting level of any hero. */
const bestLevel = (m: Meta) => Math.max(1, ...ALL_HEROES.map((k) => levelOfKind(m, k)));

/** The summoning stones an achievement pays beside its crowns (the owner's ask: "a stone or two"). A save that claimed one before is not paid again. */
export const ACHIEVEMENT_STONES = 2;
/** The stones the big milestones pay instead: level 50, every boss, every hero; and level 100, the longest of all. */
export const BIG_STONES = 3;
export const CENTURION_STONES = 5;
export const stonesOfAchievement = (a: Achievement): number => a.stones ?? ACHIEVEMENT_STONES;

/** LONG-ROAD 3: the Long Road's achievements: the stage, its name, its crowns and (for the far ones) its stones. */
export const ROAD_MARKS: readonly (readonly [number, string, number, number?])[] = [
  [20, 'On the Road', 15],
  [30, 'Milestones', 20],
  [50, 'Far from Home', 30],
  [100, 'The Long Haul', 50, BIG_STONES],
  [200, 'Road Without End', 60, CENTURION_STONES],
];
/** The furthest road stage a check can see: the save's best, or the road fight just won (its stretch's stages before it, and its wave). */
const roadBest = (c: AchievementCtx): number => {
  const mode = c.run.mode;
  const here = c.won && mode?.kind === 'road' ? (mode.leg - 1) * 10 + c.stage : 0;
  return Math.max(c.meta.longRoad?.best ?? 0, here);
};

export const ACHIEVEMENTS: readonly Achievement[] = [
  { id: 'firstWin', name: 'First Blood', text: 'Win a wave.', crowns: 5, earned: (c) => c.won },
  {
    id: 'flawless',
    name: 'Not a Scratch',
    text: 'Win a wave with no hero lost.',
    crowns: 10,
    earned: (c) => c.won && heroesIn(c.battle).length > 0 && heroesIn(c.battle).every((u) => u.alive && !u.lifeRises),
    // (FIX-RUNS: a hero a life raised was lost, as the "No one fell" star and the quests read it)
  },
  { id: 'perfect', name: 'Three Stars', text: 'Win a wave with three stars.', crowns: 15, earned: (c) => c.won && c.stars === 3 },
  { id: 'stage10', name: 'Ten Waves', text: 'Win wave 10.', crowns: 10, earned: (c) => c.won && c.stage >= 10 },
  {
    id: 'yokaiOnly',
    name: 'Yokai Only',
    text: 'Win a wave with only Yokai heroes.',
    crowns: 20,
    earned: (c) => {
      const heroes = heroesIn(c.battle);
      return c.won && heroes.length > 0 && heroes.every((u) => traitsOf(u.def).includes('yokai'));
    },
  },
  { id: 'threeStar', name: 'Three-Star Hero', text: 'Merge a hero to grade three.', crowns: 15, earned: (c) => c.run.roster.some((h) => h.grade >= 3) },
  { id: 'relics5', name: 'Boon Hoarder', text: 'Collect five Boons in one run.', crowns: 15, earned: (c) => (c.run.relics?.length ?? 0) >= 5 },
  { id: 'level10', name: 'Veteran', text: 'Bring a hero to level 10.', crowns: 20, earned: (c) => ALL_HEROES.some((k) => levelOfKind(c.meta, k) >= 10) },
  // (the deep levels: the best level of any hero, with a meter towards the goal)
  ...([[30, 'level30', 'Hardened Champion', 30, ACHIEVEMENT_STONES], [50, 'level50', 'Legend in the Making', 60, BIG_STONES], [100, 'level100', 'Centurion', 200, CENTURION_STONES]] as const).map(
    ([need, id, name, crowns, stones]): Achievement => ({
      id,
      name,
      text: `Bring a hero to level ${need}.`,
      crowns,
      stones,
      earned: (c) => bestLevel(c.meta) >= need,
      meter: (m) => ({ now: Math.min(need, bestLevel(m)), need }),
    }),
  ),
  {
    id: 'allHeroes',
    name: 'Full Roster',
    text: 'Unlock every hero.',
    crowns: 30,
    stones: BIG_STONES,
    earned: (c) => ALL_HEROES.every((k) => c.meta.unlocked.includes(k)),
    meter: (m) => ({ now: ALL_HEROES.filter((k) => m.unlocked.includes(k)).length, need: ALL_HEROES.length }),
  },
  {
    id: 'bosses',
    name: 'Boss Slayer',
    text: 'Beat every boss.',
    crowns: 50,
    stones: BIG_STONES,
    earned: (c) => BOSS_IDS.every((b) => c.meta.bosses.includes(b)),
    meter: (m) => ({ now: BOSS_IDS.filter((b) => m.bosses.includes(b)).length, need: BOSS_IDS.length }),
  },
  {
    id: 'stars50',
    name: 'Star Collector',
    text: 'Earn 50 stars in all.',
    crowns: 25,
    earned: (c) => sumStars(c.meta) >= 50,
    meter: (m) => ({ now: Math.min(50, sumStars(m)), need: 50 }),
  },
  {
    id: 'daily1000',
    name: 'Daily Champion',
    text: 'Clear 5 daily challenges.',
    crowns: 25,
    earned: (c) => dailiesCleared(c.meta) >= 5,
    meter: (m) => ({ now: Math.min(5, dailiesCleared(m)), need: 5 }),
  },
  {
    id: 'daily',
    name: 'Daily Devotee',
    text: 'Clear a daily challenge.',
    crowns: 10,
    earned: (c) => dailiesCleared(c.meta) >= 1,
  },
  {
    id: 'recruiter',
    name: 'Recruiter',
    text: 'Send 10 ravens from the Rookery.',
    crowns: 10,
    earned: (c) => c.meta.pulls >= 10,
    meter: (m) => ({ now: Math.min(10, m.pulls), need: 10 }),
  },
  // (Duchess the goat joins one fight in a thousand: `duchessFight.ts`)
  { id: 'duchessFavour', name: 'She Came to Us', text: 'Win a fight with Duchess on the field.', crowns: 20, earned: (c) => c.won && !!c.battle?.units.some((u) => u.def === 'duchess') },
  {
    id: 'duchessCrown',
    get name() { return SEVENTH.on ? 'A Garland of Thyme' : 'A Crown of Tin'; },
    get text() { return SEVENTH.on ? 'Tap Duchess 5 times, and the children hang a garland on her.' : 'Tap Duchess 5 times to crown her with the Tiny Tin Crown.'; },
    crowns: 10,
    earned: (c) => (c.meta.duchessTaps ?? 0) >= 5,
    meter: (m) => ({ now: Math.min(5, m.duchessTaps ?? 0), need: 5 }),
  },
  {
    id: 'duchessTactician',
    get name() { return SEVENTH.on ? 'To the Worst Hurt' : 'The Lucky Bleat'; },
    get text() { return SEVENTH.on ? 'Tap Duchess in a fight, and she goes to the hero worst hurt. It unlocks the Mourning Ribbon.' : 'Trigger Duchess’s Lucky Bleat in battle to unlock the Wizard Hat.'; },
    crowns: 10,
    earned: (c) => !!c.meta.duchessLucky,
  },
  {
    id: 'duchessHaystack',
    name: 'Under the Hay',
    get text() { return SEVENTH.on ? 'Find what is in Duchess’s hay to unlock the Iron Bell.' : 'Uncover Duchess’s daily haystack treat to unlock the Archery Quiver.'; },
    crowns: 10,
    earned: (c) => !!c.meta.duchessHay,
  },
  // (LONG-ROAD 3: the Long Road's stages reached, its best kept in `Meta.longRoad`; the fight just won counted too, before it is noted)
  ...ROAD_MARKS.map(([n, name, crowns, stones]) => ({
    id: `road${n}`,
    name,
    text: `Reach stage ${n} of the Long Road.`,
    crowns,
    ...(stones ? { stones } : {}),
    earned: (c: AchievementCtx) => roadBest(c) >= n,
    meter: (m: Meta) => ({ now: Math.min(n, m.longRoad?.best ?? 0), need: n }),
  })),
];

/** LOOSE-ENDS: the achievements only a run's Boons can earn. Boons are found in the events between waves; while the events are off
 *  (`RUN_EVENTS`) none can be found, so these are not shown or checked (one already earned stays). */
export const BOON_ACHIEVEMENTS: readonly string[] = ['relics5'];
/** Whether a run can find Boons just now (ROAD-BOONS: the Long Road's mid-bosses offer them again). */
export const boonsFound = (): boolean => RUN_EVENTS.on || (ROAD_BOONS.on && LONG_ROAD.on);
/** Whether an achievement shows (and can be earned) for a save that holds `earned`: the Boons' rule (LOOSE-ENDS). */
const shown = (id: string, earned: readonly string[]): boolean => boonsFound() || !BOON_ACHIEVEMENTS.includes(id) || earned.includes(id);

export const achievementById = (id: string): Achievement | undefined => ACHIEVEMENTS.find((a) => a.id === id);

/** Check every achievement not yet unlocked. Each one earned is kept in the meta, its crowns waiting to be claimed; returns those, for the toast. */
export function checkAchievements(c: AchievementCtx): Achievement[] {
  const got: Achievement[] = [];
  for (const a of ACHIEVEMENTS) {
    if (c.meta.achievements.includes(a.id) || !shown(a.id, c.meta.achievements) || !a.earned(c)) continue;
    c.meta.achievements.push(a.id);
    got.push(a);
  }
  return got;
}

/** Whether an achievement is earned and its crowns not yet taken. */
export const claimable = (m: Meta, id: string): boolean => m.achievements.includes(id) && !(m.claimed ?? []).includes(id);
/** The achievements earned whose crowns are still waiting. */
export const unclaimed = (m: Meta): Achievement[] => ACHIEVEMENTS.filter((a) => claimable(m, a.id));
/** The achievements the page lists: every one but those only a hidden mode can earn (unless already earned). */
export const shownAchievements = (m: Meta): readonly Achievement[] => ACHIEVEMENTS.filter((a) => shown(a.id, m.achievements));

/** Take an earned achievement's crowns and stones. Returns the crowns paid (0 when it isn't earned, or was claimed already). */
export function claimAchievement(m: Meta, id: string): number {
  const a = achievementById(id);
  if (!a || !claimable(m, id)) return 0;
  (m.claimed ??= []).push(id);
  m.crowns += a.crowns;
  m.stones = (m.stones ?? 0) + stonesOfAchievement(a);
  return a.crowns;
}
