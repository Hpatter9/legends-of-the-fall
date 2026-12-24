// NEXT-FIGHT (docs/notes/next-fight.md): the fight the camp points at, the one the player is most ready for. The director: after a win the
// camp's "enemy below", the war table's glowing next camp, the battle button's war table and the army page's tier should not simply be the
// next tier of the same army: walk 3 won the Orc Warband's Hard and was then pointed at its Elite (Overmatched; the Orc Warlord's wall)
// three times running, while the Undead Legion's Normal stood open.
// - The fights: each army open to the save, at its first tier open and not yet cleared (the army's next step; a cleared tier is beaten).
// - Rated by the War Room's own estimate (`armyChallenge`: Comfortable, Matched, Stretch, Overmatched); no balance number changes.
// - The pick: an army never beaten that is a fair fight (Matched or better), before any harder tier of a beaten one; else, of those not
//   Overmatched, the fair ones first, the one the party is strongest against (its strength over the fight's target, highest); a tie
//   goes to the army further back in the campaign, then the lower tier.
// - None that is not Overmatched: null, and the camp keeps its old pointer (the first open army not cleared) and FIRST-HOUR-2's warning,
//   which suggests the Daily or levelling up.
// Pure: no DOM.

import { ARMIES, armyCleared, armyUnlocked, recordOf, tierOpen, type Army } from './sim/armies';
import { armyChallenge, type Challenge } from './sim/armyChallenge';
import { newcomer, onlyFirstBeaten } from './sim/firstWin';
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

/** The two words that make a fight a fair one. */
const FAIR: readonly Challenge[] = ['Comfortable', 'Matched'];

/** The fight the camp points at: the open, unbeaten fight the party is most ready for, none Overmatched; null when every one is.
 *  NEW-ARMY-FIRST (the director's call, `docs/notes/second-hour.md`): an army never beaten, once it is a fair fight, comes before any
 *  harder tier of one already beaten. The first seven runs were fought against two armies while the third stood open. While the new army is
 *  only a Stretch and an old one's harder tier is fair, the harder tier comes first. */
export function nextFight(m: Meta, party: readonly string[] = m.party): Fight | null {
  if (!party.length) return null;
  const all = openFights(m, party).filter((f) => f.label !== 'Overmatched');
  const fair = all.filter((f) => FAIR.includes(f.label));
  // (SECOND-ARMY: with the first army alone beaten, the second comes before the first one's Hard even as a Stretch: another land and other
  //  foes, where the same fifteen waves have been won twice)
  const fresh = (onlyFirstBeaten(m) ? all : fair).filter((f) => !armyCleared(m, f.army.id));
  let best: Fight | null = null;
  for (const f of fresh.length ? fresh : fair.length ? fair : all) if (!best || f.ratio > best.ratio + 1e-9) best = f;
  return best;
}

/**
 * FIX-RUNS: the army whose page the war table opens on after a clear: the camp's own next fight (`pointedArmy`), so the page and the camp
 * never name two. The army the clear has just opened has it whenever it is a fair fight. With none pointed to, the army just opened, then
 * `armiesFocusAfterClear`.
 */
export function focusAfterClear(m: Meta, cleared: string, opened: string | undefined, chest: boolean): string | undefined {
  return pointedArmy(m)?.id ?? armiesFocusAfterClear(cleared, opened, chest);
}

/** Where the camp points: the next fight; for a newcomer, to whom every new fight is Overmatched, the first army on Normal again
 *  (FIRST-WIN); null when neither says. Every place that names a next fight asks this or `pointedArmy`. */
export function pointedFight(m: Meta): { army: Army; tier: number } | null {
  return nextFight(m) ?? (newcomer(m) ? { army: ARMIES[0], tier: 0 } : null);
}

/** Its army: whose camp glows, stands below the Overlook and heads the war table (undefined: the first open army not beaten, as before). */
export const pointedArmy = (m: Meta): Army | undefined => pointedFight(m)?.army;
