// FIRST-HOUR-2 (docs/notes/first-hour-2.md): when the army ahead is Overmatched for the party, the camp and the army's page say so plainly
// and suggest what to do instead: a harder tier of an army already beaten (one that is not Overmatched), the Daily, or levelling the
// heroes. The new-player review walked into the second army straight after the first win, at level 5 against an army meant for level 8,
// and lost ten lives in 51 seconds. No number of the game's changes: the estimate is the War Room's own (`armyChallenge`). Pure: no DOM.

import { ARMIES, armyCleared, tierOpen, type Army, recordOf } from './sim/armies';
import { armyEstimate, armyChallenge, type Challenge } from './sim/armyChallenge';
import { firstWinStep, grownAt, GROWN_TOWER, newcomer, READY_WINS } from './sim/firstWin';
import { dailyBossName } from './sim/daily';
import { featureOpen } from './sim/castleGates';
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
export function overmatchAdvice(m: Meta, a: Army, tier: number, date?: number): OvermatchAdvice | null {
  if (!m.party.length) return null;
  const { label } = armyChallenge(m, a, tier);
  if (label !== 'Overmatched') return null;
  const tips: AdviceTip[] = [];
  const other = beatenTier(m, a.id);
  if (other) tips.push({ kind: 'tier', text: `Play ${midArmy(other.army.name)} on ${TIERS[other.tier].name} (${other.label.toLowerCase()}) for XP and crowns`, army: other.army.id, tier: other.tier });
  // (FIRST-WIN: a newcomer is sent to the Daily only on a day its band can win it, and then first; and is told the level that will do)
  const daily: AdviceTip = { kind: 'daily', text: 'Try the Daily: ten waves, the same for every player' };
  const young = newcomer(m);
  if (!young || date === undefined) tips.push(daily);
  else if (firstWinStep(m, date) === 'daily') tips.unshift(daily);
  const lv = partyLevel(m);
  const meant = young ? Math.max(grownAt(m), a.level) : a.level;
  if (tier === 0 && lv < meant) tips.push({ kind: 'level', text: `Level your heroes: this army is ${young ? 'a fair fight from about' : 'meant for'} level ${meant}, and your party averages ${lv}` });
  else tips.push({ kind: 'level', text: 'Level your heroes, or bring stronger ones from the Hero Field' });
  return { warn: `You are likely to lose: ${midArmy(a.name)} is far stronger than your party (Overmatched).`, tips };
}

/** The camp's short line for the army ahead, when it is Overmatched: what to do first. */
export function campWarning(m: Meta, a: Army, tier = 0): string | null {
  const adv = overmatchAdvice(m, a, tier);
  if (!adv) return null;
  const first = adv.tips[0];
  const instead = first.kind === 'tier' ? `play ${midArmy(ARMIES.find((x) => x.id === first.army)!.name)} on ${TIERS[first.tier!].name}` : first.kind === 'daily' ? 'try the Daily' : 'level your heroes';
  return `${a.name}${tier ? ` on ${TIERS[tier].name}` : ''}: Overmatched, you are likely to lose. First ${instead}.`;
}

/** FIRST-WIN: a newcomer's line on the camp, in place of the next army's banner: the fight they can win, and one way to grow first. Null
 *  for any other save. `called`: the camp's call to raise a building stands under it already, and is the way to grow. */
export function firstWinLine(m: Meta, date: number, called: boolean): string | null {
  const step = firstWinStep(m, date);
  if (!step) return null;
  // (the Daily is fought by the day's own five, who take its XP: it pays crowns and a chest, and the player's own heroes grow elsewhere)
  if (step === 'daily') return `Next: the Daily, against the ${dailyBossName(date)}: you can win it with the day's five. Your own heroes grow on ${midArmy(ARMIES[0].name)}.`;
  const next = `Next: ${midArmy(ARMIES[0].name)} again: you can win it, and your heroes grow.`;
  const grow = (m.stones ?? 0) > 0 && featureOpen(m, 'summoning') ? ' First, send your ravens.' : called ? '' : ` The ${ARMIES[1].name.replace(/^The /, '')} ${recordOf(m, ARMIES[0].id).clears < READY_WINS || armyEstimate(m, ARMIES[1], 0).label !== 'Overmatched' ? 'comes after' : `waits ${featureOpen(m, 'spells') ? 'until' : 'for the Mage Tower and'} about level ${GROWN_TOWER}`}.`;
  return next + grow;
}
