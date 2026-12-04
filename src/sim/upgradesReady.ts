// What each hero can rise by right now, for the "upgrade ready" marks (TAVERN-RANKUP; HERO-FIELD 2: the quick Upgrades list, with its
// "Upgrade all", is gone). A hero rises two ways, both the player's tap: a rank its shards have earned (`rankUp.ts`) or, at the top rank,
// an awakening step paid in shards and its class's rift ores (`awaken.ts`). This only reads those rules; it adds no rule of its own. Pure:
// no Pixi, no DOM, no randomness.

import type { Meta } from './meta';
import { awakenPlan } from './awaken';
import { nextRank } from './rankUp';
import { canLearn, pointsFree, TREES } from './talents';

export interface Upgrade {
  kind: string;
  /** `rank`: a shard rank waiting; `awaken`: the next awakening step. */
  what: 'rank' | 'awaken';
  /** The rank (or awakened step) the tap takes the hero to. */
  to: number;
  /** Whether it can be taken now: a rank always can; an awakening may still be short of its ores. */
  can: boolean;
  /** A rank: the shards that earned it (none are used up). An awakening: the shards it uses up. */
  shards: number;
  /** An awakening's ore (a class trait, '' for a rank), how many it asks for and how many are held. */
  ore: string;
  oreCost: number;
  oreHave: number;
}

/** The next step a hero kind can rise by, or null when nothing is near: no rank waiting, and no awakening whose shards are
 *  ready (an awakening only short of ores is returned, with `can` false, so the list can say what is missing). */
export function upgradeOf(m: Meta, kind: string): Upgrade | null {
  if (!m.unlocked.includes(kind)) return null;
  const to = nextRank(m, kind);
  if (to !== null) return { kind, what: 'rank', to, can: true, shards: m.shards[kind] ?? 0, ore: '', oreCost: 0, oreHave: 0 };
  const p = awakenPlan(m, kind);
  if (!p.step || !p.shardsReady) return null;
  return { kind, what: 'awaken', to: p.step, can: p.can, shards: p.cost, ore: p.ore, oreCost: p.oreCost, oreHave: p.oreHave };
}

/** Whether a hero kind has a step it can take right now (the tavern's gold chevron). */
export const upgradeReady = (m: Meta, kind: string): boolean => upgradeOf(m, kind)?.can === true;

/** TALENT-ARROWS (`docs/notes/guest-hero.md`): the talent points a hero has to spend now: its free points, when they can learn a node
 *  of its tree (a point that buys nothing yet, say one short of the next row's cost, is not marked); else 0. Talents are choices: the
 *  mark leads to the hero's tree. */
export function talentPointsReady(m: Meta, kind: string): number {
  if (!m.unlocked.includes(kind) || !TREES[kind]) return 0;
  const free = pointsFree(m, kind);
  return free > 0 && TREES[kind].nodes.some((n) => canLearn(m, kind, n.id)) ? free : 0;
}

/** Whether a hero wears the gold chevron: a rank or an awakening it can take now, or talent points to spend. */
export const markReady = (m: Meta, kind: string): boolean => upgradeReady(m, kind) || talentPointsReady(m, kind) > 0;

/** The next hero after `current` (in the order of `kinds`, round from the end to the start) with a step ready or talent points to spend
 *  (`markReady`); null when no other hero has one. The hero sheet's "Next upgrade" hop. */
export function nextUpgradeKind(m: Meta, kinds: readonly string[], current: string): string | null {
  const at = kinds.indexOf(current);
  for (let i = 1; i <= kinds.length; i++) {
    const k = kinds[(at + i + kinds.length) % kinds.length];
    if (k !== current && markReady(m, k)) return k;
  }
  return null;
}
