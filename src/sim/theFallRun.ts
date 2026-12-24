// THE FALL (docs/notes/the-fall.md): the run and the borrowed save a new player's first fight is played on, and whether a save is due it. The fight's
// script is `theFall.ts`. Pure rules: no Pixi, no DOM.

import { newCastle, type Castle } from './castle';
import { xpFor } from './levels';
import { newMeta, type Meta } from './meta';
import { newRun, recruit, type Run } from './run';
import { FALL_EIDOLON, FALL_FIVE, FALL_GRADE, FALL_LAND, FALL_LEVEL, FALL_SEED, FALL_TWIN, FALL_WAVES } from './theFall';

/** The save the Fall is played on, in place of the player's own: five heroes of renown, a keep that stands whole, nothing to teach or tell. Never written. */
export function fallMeta(): Meta {
  const m = newMeta(FALL_SEED);
  m.unlocked = [...FALL_FIVE];
  m.party = [...FALL_FIVE];
  m.xp = Object.fromEntries(FALL_FIVE.map((k) => [k, xpFor(FALL_LEVEL)]));
  m.castle = { ...m.castle, sanctum: 1, heroHall: 1, shrine: 1, armoury: 1, mageTower: 1 } as Castle;
  m.gatesSettled = true;
  m.king = { xp: 0, owned: ['iron_stag'] };
  delete m.starter;
  m.firstSteps = { done: [], ran: true, off: true };
  m.ultAuto = false;
  // (the dead army's film is its own army's to tell, later)
  m.films = ['undead-warlord'];
  // (the horn: silent till the third wave, `fallHorn`)
  return m;
}
/** The War Horn, full, for the third wave. */
export function fallHorn(m: Meta): void {
  m.eidolons = { horn: 1000, bound: [FALL_EIDOLON], chosen: FALL_EIDOLON, confirmed: true };
}

/** The run, at a wave: the five, and from the second wave the one's twin. */
export function fallRun(wave = 1): Run {
  const run = newRun(FALL_SEED, [...FALL_FIVE], newCastle(), 0, 0);
  run.mode = { kind: 'fall' };
  run.area = FALL_LAND;
  delete run.runes;
  for (const k of FALL_FIVE) recruit(run, k, 0).grade = FALL_GRADE;
  run.stage = Math.max(1, Math.min(FALL_WAVES, Math.floor(wave)));
  if (run.stage > 1) run.squad = run.roster.map((h) => h.id);
  if (run.stage === 2) fallTwin(run);
  // (opened again at the last wave: the two are one already)
  if (run.stage === 3) run.roster.find((h) => h.kind === FALL_TWIN)!.grade = FALL_GRADE + 1;
  return run;
}
/** The second copy comes to the bench (once). */
export function fallTwin(run: Run): void {
  const of = run.roster.filter((h) => h.kind === FALL_TWIN);
  if (of.length === 1 && of[0].grade === FALL_GRADE) recruit(run, FALL_TWIN, 0).grade = FALL_GRADE;
}

/* ------------------------------------------------------------------ the save */

/** Whether a new game opens with the Fall. Off until the owner has said yes to its story; Settings, Gameplay plays it either way. */
export const FALL_OPENS = { on: false };
/** Whether a save is to be shown the Fall as it starts: a new one that has chosen no king and not yet seen it through. */
export const fallDue = (m: Pick<Meta, 'king' | 'fall'>): boolean => !!m.king && Array.isArray(m.king.owned) && m.king.owned.length === 0 && !m.fall?.done;
/** What the Fall can teach that the first run's tour also would (the tour's own steps: `firstStepsRules.ts`). */
export const FALL_TEACHES = ['place', 'fight', 'merge', 'spell'] as const;
export type FallLesson = (typeof FALL_TEACHES)[number];
/** The player did one of them with their own hand (what the page does for a still hand teaches nothing). */
export function fallDid(m: Pick<Meta, 'fall'>, what: FallLesson): void {
  const f = (m.fall ??= {});
  if (!f.did?.includes(what)) f.did = [...(f.did ?? []), what];
}
/** The Fall is over, seen through or skipped: it is not shown again, and the tour leaves out what it taught. */
export function fallOver(m: Pick<Meta, 'fall' | 'firstSteps'>): void {
  const did = m.fall?.did ?? [];
  m.fall = { done: true };
  if (m.firstSteps) m.firstSteps.done = [...new Set([...m.firstSteps.done, ...did])];
}
/** The wave it opens at. */
export const fallWave = (m: Pick<Meta, 'fall'>): number => Math.max(1, Math.min(FALL_WAVES, m.fall?.wave ?? 1));
