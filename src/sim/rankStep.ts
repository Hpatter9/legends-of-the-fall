// What a rank or an awakening step does to a hero, for the Rank up card (docs/notes/rankup-scores.md). Health and attack are the fight's own
// (`addUnit`: the level and rank boost, then the scores' shares from `statMults`); the scores, modifiers and what they mean come from
// `derivedOf` and `statLines.ts`, the same the hero sheet's Stats panel reads. Nothing here copies a formula.
// Pure rules: no Pixi, no DOM, no randomness.

import { gradeBoost } from './run';
import { statMults } from './statPower';
import { ABILITIES, ABILITY_SHORT, derivedOf, profileOf, type Ability, type Scores } from './stats';
import { scoreEffects, signed, type HeroAt } from './statLines';
import { UNITS } from './units';
import type { Meta } from './meta';
import { heroFigures } from './power';
import { nextRank } from './rankUp';

/** A hero's health and attack as a fight gives them at a level and whole rank (as `heroRank` counts it), grade 1: the level's and rank's
 *  boost, with the six scores' shares on top, and the score points its talents and gear add (`extra`). The hero sheet shows the same. */
export function fightFigures(kind: string, level: number, rank: number, extra?: Partial<Scores>): { hp: number; atk: number } {
  const def = UNITS[kind];
  const boost = { ...gradeBoost(1, rank, level), ...(extra ? { equip: { scores: extra } } : {}) };
  const st = statMults(kind, boost);
  return { hp: Math.round(def.hp * boost.hp! * st.hp), atk: Math.round(def.atk * boost.atk! * st.blow) };
}

/** One score a step raises. */
export interface ScoreStep {
  ability: Ability;
  short: string;
  from: number;
  to: number;
  /** The modifier before and after, written "+3 → +4", when it moved; else undefined. */
  mod?: string;
  /** What the new modifier does ("blows +5%", "health +5%"). */
  effects: string[];
}

export interface StepPlan {
  hp: [number, number];
  atk: [number, number];
  scores: ScoreStep[];
  /** AC, to hit, skill DC and saves, only those the step changes: "AC 15 → 16". */
  figures: string[];
  /** The same figures as numbers, for a card that sets each on a row of its own (RANKUP-LAYOUT). */
  figureSteps: FigureStep[];
}

/** One figure a step moves: its label, the value before and after, and whether it is written with its sign ("+5"). */
export interface FigureStep {
  label: string;
  from: number;
  to: number;
  signed: boolean;
}

/** The numbers for a hero going from whole rank `from` to rank `to` (the next rank, or the next awakened step) at `level`. */
export function stepPlan(kind: string, level: number, from: number, to: number, extra?: Partial<Scores>): StepPlan | undefined {
  const p = profileOf(kind);
  if (!p) return undefined;
  const at = (rank: number): HeroAt => ({ level, rank, grade: 1, extra });
  const a = derivedOf(p, at(from));
  const b = derivedOf(p, at(to));
  const scores: ScoreStep[] = [];
  for (const k of ABILITIES) {
    if (a.scores[k] === b.scores[k]) continue;
    const moved = a.mods[k] !== b.mods[k];
    scores.push({
      ability: k, short: ABILITY_SHORT[k], from: a.scores[k], to: b.scores[k],
      ...(moved ? { mod: `${signed(a.mods[k])} → ${signed(b.mods[k])}` } : {}),
      effects: moved ? scoreEffects(p, a, b, k, false) : [],
    });
  }
  const figures: string[] = [];
  const figureSteps: FigureStep[] = [];
  const diff = (label: string, x: number, y: number, sign = false) => {
    if (x === y) return;
    figures.push(`${label} ${sign ? signed(x) : x} → ${sign ? signed(y) : y}`);
    figureSteps.push({ label, from: x, to: y, signed: sign });
  };
  diff('AC', a.ac, b.ac);
  diff('To hit', a.toHit, b.toHit, true);
  diff('Skill DC', a.dc, b.dc);
  for (const k of ABILITIES) diff(`${ABILITY_SHORT[k]} save`, a.saves[k], b.saves[k], true);
  const x = fightFigures(kind, level, from, extra);
  const y = fightFigures(kind, level, to, extra);
  return { hp: [x.hp, y.hp], atk: [x.atk, y.atk], scores, figures, figureSteps };
}

/** FIX-PAID: a save's hero's health and attack before and after the step a tap would take (its next earned rank, else its next awakened
 *  step), as the hero sheet and the fight have them: with the shares its talents and the Hall of Heroes add, which `fightFigures` leaves
 *  out, and the Hall's own lift from the step (the card read up to 9% under the sheet beside it). The save is not touched. */
export function saveFigures(m: Meta, kind: string): { hp: [number, number]; atk: [number, number] } {
  const after = JSON.parse(JSON.stringify(m)) as Meta;
  const to = nextRank(m, kind);
  if (to !== null) (after.ranked ??= {})[kind] = to;
  else (after.awakened ??= {})[kind] = (after.awakened?.[kind] ?? 0) + 1;
  const a = heroFigures(m, kind);
  const b = heroFigures(after, kind);
  return { hp: [a.hp, b.hp], atk: [a.atk, b.atk] };
}
