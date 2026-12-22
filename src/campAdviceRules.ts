// FIRST-HOUR-2 (docs/notes/first-hour-2.md): when the army ahead is Overmatched for the party, the camp and the army's page say so plainly
// and suggest what to do instead: a harder tier of an army already beaten (one that is not Overmatched), the Daily, or levelling the
// heroes. The new-player review walked into the second army straight after the first win, at level 5 against an army meant for level 8,
// and lost ten lives in 51 seconds. No number of the game's changes: the estimate is the War Room's own (`armyChallenge`). Pure: no DOM.

import { ARMIES, armyCleared, tierOpen, type Army } from './sim/armies';
import { armyChallenge, type Challenge } from './sim/armyChallenge';
import { levelOfKind } from './sim/levels';
import type { Meta } from './sim/meta';
import { TIERS } from './sim/tiers';
import { midArmy } from './sim/armies';

/** One thing to do instead. */
export interface AdviceTip {
  kind: 'tier' | 'daily' | 'level';
  text: string;
  /** For a tier: the beaten army and the tier to play. */
  army?: string;
  tier?: number;
}

export interface OvermatchAdvice {
  /** The plain line: the fight is likely lost. */
  warn: string;
  /** What to do instead, best first (one to three). */
  tips: AdviceTip[];
}

/** The party's average level (the heroes in it; none: 1). */
export function partyLevel(m: Meta, party: readonly string[] = m.party): number {
  if (!party.length) return 1;
  return Math.round(party.reduce((n, k) => n + levelOfKind(m, k), 0) / party.length);
}

/** The best tier of an army already beaten to play instead: the hardest open one that is not Overmatched (a stretch or better), any army
 *  but the one ahead. Null when none. */
export function beatenTier(m: Meta, ahead: string): { army: Army; tier: number; label: Challenge } | null {
  let best: { army: Army; tier: number; label: Challenge } | null = null;
  for (const a of ARMIES) {
    if (a.id === ahead || !armyCleared(m, a.id)) continue;
    for (let t = TIERS.length - 1; t >= 0; t--) {
      if (!tierOpen(m, a, t)) continue;
      const { label } = armyChallenge(m, a, t);
      if (label === 'Overmatched') continue;
      if (!best || t > best.tier) best = { army: a, tier: t, label };
      break;
    }
  }
  return best;
}

/** What the camp and the army's page say when the army ahead (at this tier) is Overmatched for the party; null when it is not. */
export function overmatchAdvice(m: Meta, a: Army, tier: number): OvermatchAdvice | null {
  if (!m.party.length) return null;
  const { label } = armyChallenge(m, a, tier);
  if (label !== 'Overmatched') return null;
  const tips: AdviceTip[] = [];
  const other = beatenTier(m, a.id);
  if (other) tips.push({ kind: 'tier', text: `Play ${midArmy(other.army.name)} on ${TIERS[other.tier].name} (${other.label.toLowerCase()}) for XP and crowns`, army: other.army.id, tier: other.tier });
  tips.push({ kind: 'daily', text: 'Try the Daily: ten waves, the same for every player' });
  const lv = partyLevel(m);
  if (tier === 0 && lv < a.level) tips.push({ kind: 'level', text: `Level your heroes: this army is meant for level ${a.level}, and your party averages ${lv}` });
  else tips.push({ kind: 'level', text: 'Level your heroes, or bring stronger ones from the Hero Field' });
  return { warn: `You are likely to lose: ${midArmy(a.name)} is far stronger than your party (Overmatched).`, tips };
}

/** The camp's short line for the army ahead, when it is Overmatched: what to do first. */
export function campWarning(m: Meta, a: Army): string | null {
  const adv = overmatchAdvice(m, a, 0);
  if (!adv) return null;
  const first = adv.tips[0];
  const instead = first.kind === 'tier' ? `play ${midArmy(ARMIES.find((x) => x.id === first.army)!.name)} on ${TIERS[first.tier!].name}` : first.kind === 'daily' ? 'try the Daily' : 'level your heroes';
  return `${a.name}: Overmatched, you are likely to lose. First ${instead}.`;
}
