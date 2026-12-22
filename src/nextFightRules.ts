// NEXT-FIGHT (docs/notes/next-fight.md): the fight the camp points at, the one the player is most ready for. The director: after a win the
// camp's "enemy below", the war table's glowing next camp, the battle button's war table and the army page's tier should not simply be the
// next tier of the same army: walk 3 won the Orc Warband's Hard and was then pointed at its Elite (Overmatched; the Orc Warlord's wall)
// three times running, while the Undead Legion's Normal stood open.
// - The fights: each army open to the save, at its first tier open and not yet cleared (the army's next step; a cleared tier is beaten).
// - Rated by the War Room's own estimate (`armyChallenge`: Comfortable, Matched, Stretch, Overmatched); no balance number changes.
// - The pick: of those not Overmatched, the one the party is strongest against (its strength over the fight's target, highest); a tie
//   goes to the army further back in the campaign, then the lower tier.
// - None that is not Overmatched: null, and the camp keeps its old pointer (the first open army not cleared) and FIRST-HOUR-2's warning,
//   which suggests the Daily or levelling up.
// Pure: no DOM.

import { ARMIES, armyUnlocked, recordOf, tierOpen, type Army } from './sim/armies';
import { armyChallenge, type Challenge } from './sim/armyChallenge';
import type { Meta } from './sim/meta';
import { TIERS } from './sim/tiers';
import { armiesFocusAfterClear } from './screenRules';

export interface Fight {
  army: Army;
  tier: number;
  label: Challenge;
  /** The party's strength over the fight's target. */
  ratio: number;
}

/** Whether a tier of an army has been cleared (Normal's clears, or the harder tier's own). */
export function tierCleared(m: Meta, id: string, tier: number): boolean {
  const rec = recordOf(m, id);
  return tier === 0 ? rec.clears > 0 : (rec.hard?.[String(tier)]?.clears ?? 0) > 0;
}

/** Each open army's next step: its first open tier not yet cleared, rated. */
export function openFights(m: Meta, party: readonly string[] = m.party): Fight[] {
  const out: Fight[] = [];
  for (const a of ARMIES) {
    if (!armyUnlocked(m, a.id)) continue;
    const tier = TIERS.findIndex((_, t) => tierOpen(m, a, t) && !tierCleared(m, a.id, t));
    if (tier < 0) continue;
    const { strength, target, label } = armyChallenge(m, a, tier, party);
    out.push({ army: a, tier, label, ratio: target > 0 ? strength / target : 0 });
  }
  return out;
}

/** The fight the camp points at: the open, unbeaten fight the party is most ready for, none Overmatched; null when every one is. */
export function nextFight(m: Meta, party: readonly string[] = m.party): Fight | null {
  if (!party.length) return null;
  let best: Fight | null = null;
  for (const f of openFights(m, party)) {
    if (f.label === 'Overmatched') continue;
    if (!best || f.ratio > best.ratio + 1e-9) best = f;
  }
  return best;
}

/**
 * FIX-RUNS: the army whose page the war table opens on after a clear. The one the clear has just opened comes first: its unlock has just been
 * shown, and the page after it was another army's harder tier. Not after a new save's very first army: its second fight is NEXT-FIGHT's and
 * the first hour's to choose (the army just opened is a wall to a band of three). With none opened, the fight the party is most ready for,
 * then `armiesFocusAfterClear`.
 */
export function focusAfterClear(m: Meta, cleared: string, opened: string | undefined, chest: boolean): string | undefined {
  if (opened && ARMIES.filter((a) => tierCleared(m, a.id, 0)).length > 1) return opened;
  return nextFight(m)?.army.id ?? armiesFocusAfterClear(cleared, opened, chest);
}
