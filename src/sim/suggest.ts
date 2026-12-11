import { mythicFits, oneMythic } from './mythicRules';
// Party suggestion: from the heroes a player owns, pick a party that wakes good trait tiers and has a sensible mix of
// roles (a front-liner, a striker, a back-liner, support). A greedy climb from each possible first hero, scored by the
// traits woken and the roles covered; ties go to the stronger hero, then by name, so the answer is always the same.
//
// Pure rules: no Pixi, no DOM, no randomness.

import { UNITS } from './units';
import { countTraits, traitsOf } from './traits';
import { ARMY_WEAKNESS, matchScore } from './armyWeakness';

export type PartyRole = 'front' | 'striker' | 'back' | 'support';

export const ROLE_NAMES: Record<PartyRole, string> = { front: 'Front-liner', striker: 'Striker', back: 'Back-liner', support: 'Support' };

/** The job a hero does in a party: supports by trait, shooters and casters at the back, the sturdy at the front, the rest strike. */
export function roleOf(kind: string): PartyRole {
  const def = UNITS[kind];
  const ts = traitsOf(kind);
  if (ts.includes('support') || ts.includes('holy') || /\bheal|cleanse|hasten/i.test(def.role)) return 'support';
  if (def.range >= 3) return 'back';
  if (ts.includes('guardian') || ts.includes('warden') || ts.includes('bulwark') || def.hp >= 250 || def.def >= 8) return 'front';
  return 'striker';
}



/** ARMY-WEAKNESS: what a hero on the army's weakness adds to a party's score (and one it resists takes off): less than a role covered, about
 *  a trait's first tier, so a party built for the army still holds its roles. */
export const ARMY_SCORE = 8;

/** How good a party is: each active tier is worth more the higher it is, and each role covered is worth more than a trait. Against an army
 *  (`army`), each hero on its weakness adds `ARMY_SCORE` and each it resists takes it off. */
export function partyScore(kinds: readonly string[], army?: string): number {
  let score = 0;
  for (const c of countTraits(kinds)) {
    if (c.active) score += 10 * (c.tier + 1) + c.trait.tiers[c.tier].need;
    else score += c.count; // (a half-built trait is a little better than none)
  }
  const roles = new Set(kinds.map(roleOf));
  score += 14 * roles.size;
  if (army && ARMY_WEAKNESS.on) for (const k of kinds) score += ARMY_SCORE * matchScore(army, k);
  return score;
}

/**
 * The best party of up to `size` heroes from `owned` (ties are broken by `power` of a kind, when
 * given, in favour of the stronger, then by name). Fewer owned than `size`: all of them.
 */
export function suggestParty(owned: readonly string[], size = 5, power: (kind: string) => number = () => 0, army?: string): string[] {
  const pool = [...new Set(owned)].filter((k) => UNITS[k]).sort();
  if (pool.length <= size) return oneMythic(pool, k => k);
  let best: string[] = [];
  let bestScore = -1;
  let bestPower = -1;
  for (const first of pool) {
    const party = [first];
    while (party.length < size) {
      let pick = '';
      let pickScore = -1;
      let pickPower = -1;
      for (const k of pool) {
        if (party.includes(k) || !mythicFits(party, k)) continue;
        const s = partyScore([...party, k], army);
        const p = power(k);
        if (s > pickScore || (s === pickScore && p > pickPower)) {
          pick = k;
          pickScore = s;
          pickPower = p;
        }
      }
      if (!pick) break;
      party.push(pick);
    }
    const s = partyScore(party, army);
    const p = party.reduce((n, k) => n + power(k), 0);
    if (s > bestScore || (s === bestScore && p > bestPower)) {
      best = party;
      bestScore = s;
      bestPower = p;
    }
  }
  // (in name order, so the party reads the same however it was reached)
  return pool.filter((k) => best.includes(k));
}



/** FIRST-HOUR-2: Auto-pick fills every open slot it can. Whatever the suggestion left open (a hero the army resists, one that broke a
 *  trait's count) is filled from the rest owned, the strongest first (then by name), so March is never left shut with "1 more hero
 *  needed" while a hero who could go sits by. */
export function fillParty(picked: readonly string[], owned: readonly string[], size: number, power: (kind: string) => number = () => 0): string[] {
  const out = [...new Set(picked)].slice(0, size);
  const rest = [...new Set(owned)].filter((k) => UNITS[k] && !out.includes(k)).sort((a, b) => power(b) - power(a) || a.localeCompare(b));
  for (const k of rest) {
    if (out.length >= size) break;
    if (!mythicFits(out, k)) continue;
    out.push(k);
  }
  return out;
}
