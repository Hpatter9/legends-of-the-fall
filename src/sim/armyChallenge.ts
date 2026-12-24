// Campaign advice, not a battle prediction. Normal uses the army's published recommended
// level and a reference company; harder tiers follow their actual peak-wave power ratio.
// Formation, bonds, spells, castle bonuses and player decisions are outside this estimate.
import { ARMIES, armyCleared, tierOpen, waveBoost, waveFoes, type Army } from './armies';
import { tooSoon } from './firstWin';
import { partySlots, type Meta } from './meta';
import { partyPower, powerOf } from './power';
import { gradeBoost } from './run';
import { TIERS } from './tiers';
import { HEROES } from './units';

export type Challenge = 'Comfortable' | 'Matched' | 'Stretch' | 'Overmatched';

/** The share of the target a party needs for a fight to be called Matched: on Normal, and on Hard and above. SECOND-HOUR (the director's
 *  word: "Matched" should mean a fight you will probably win; `docs/notes/second-hour.md`): at 0.9 a Hard called Matched was won 52 times in
 *  120 by a party with the buildings the camp calls for; at 1.1, 32 in 44. The word alone: no fight is touched. */
export const MATCHED_FROM = { normal: 0.9, harder: 1.1 };

export function challengeLabel(strength: number, target: number, tier = 0): Challenge {
  const ratio = target > 0 ? strength / target : 0;
  return ratio >= 1.3 ? 'Comfortable' : ratio >= (tier > 0 ? MATCHED_FROM.harder : MATCHED_FROM.normal) ? 'Matched' : ratio >= 0.7 ? 'Stretch' : 'Overmatched';
}

function peakPower(a: Army, tier: number): number {
  return Math.max(...a.waves.map((_, i) => {
    const boost = waveBoost(a, i + 1, tier);
    return waveFoes(a, i + 1, tier).reduce((sum, kind, j) => sum + powerOf(kind, {
      hp: (boost.foes?.hp ?? 1) * (j === 0 ? boost.boss?.hp ?? 1 : 1),
      atk: (boost.foes?.atk ?? 1) * (j === 0 ? boost.boss?.atk ?? 1 : 1),
    }) * (boost.foes?.speed ?? 1), 0);
  }));
}

/** A full reference company's strength at the army's recommended level, scaled by tier. */
export function armyTarget(a: Army, tier: number, slots = 5): number {
  const normal = HEROES.reduce((sum, k) => sum + powerOf(k, gradeBoost(1, 0, a.level)), 0) / HEROES.length * slots;
  return Math.round(normal * peakPower(a, tier) / Math.max(1, peakPower(a, 0)));
}

/** FIX-FIRST-HOUR: a new save's first army (the first of the war table, on Normal, with no army beaten yet) is never called Overmatched.
 *  The estimate holds a party against a full company of five, and a new save has its starter band of three: two of the three bands read
 *  "Overmatched, you are likely to lose" on a brand-new save's camp, of the one fight the game is built for them to win (the guided run:
 *  a band of three, merged as it goes, takes all fifteen waves). It is a Stretch at worst. */
export const firstArmyAhead = (m: Pick<Meta, 'armies'>, a: Army, tier: number): boolean =>
  tier === 0 && a.id === ARMIES[0].id && !ARMIES.some((x) => armyCleared(m as Meta, x.id));

/** The estimate alone: the party's strength against the fight's target, and its word, with none of the first hour's exceptions. */
export function armyEstimate(m: Meta, a: Army, tier: number, party: readonly string[] = m.party): { strength: number; target: number; label: Challenge } {
  const strength = partyPower(m, party);
  const target = armyTarget(a, tier, partySlots(m));
  return { strength, target, label: challengeLabel(strength, target, tier) };
}

export function armyChallenge(m: Meta, a: Army, tier: number, party: readonly string[] = m.party) {
  const { strength, target, label } = armyEstimate(m, a, tier, party);
  // (a party with no one in it is Overmatched by anything)
  // (FIRST-WIN: to a newcomer any fight but the first army's Normal is lost, whatever the estimate makes of it: measured)
  if (tooSoon(m, a, tier, party)) return { strength, target, label: 'Overmatched' as Challenge };
  return { strength, target, label: label === 'Overmatched' && party.length > 0 && firstArmyAhead(m, a, tier) ? ('Stretch' as Challenge) : label };
}

/** Aim for a stretch among unlocked tiers, favouring an attainable fight over a wall. */
export function suggestedArmyTier(m: Meta, a: Army): number {
  const available = TIERS.flatMap((_, tier) => tierOpen(m, a, tier) ? [{ tier, ...armyChallenge(m, a, tier) }] : []);
  if (!available.length) return 0;
  const viable = available.filter((v) => v.label !== 'Overmatched');
  if (!viable.length) return available[0].tier;
  return viable.reduce((best, v) => Math.abs(v.strength / v.target - 0.8) < Math.abs(best.strength / best.target - 0.8) ? v : best).tier;
}
