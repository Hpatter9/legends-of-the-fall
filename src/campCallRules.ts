// SECOND-HOUR (docs/notes/second-hour.md): the camp's one call, over the battle button. The next building that opens a feature comes first
// (`campGate`, CASTLE-GATES); with none to raise, achievements to claim, then chests waiting to be opened; then the cheapest building not yet raised that the
// crowns can pay for, while the builders are free (its first level only, the director's call: a line that is always there stops being read). A new save ended its second hour with 3,362 crowns and a pile of chests, and the camp had said nothing of
// either. Never more than one call at a time. Pure: no DOM.

import { BUILDING_IDS, nextCost, siteLevel, siteName, type SiteId } from './sim/castle';
import { campGate, castleUp, siteOffer, type GateFeature } from './sim/castleGates';
import type { Meta } from './sim/meta';
import { count } from './sim/numWords';
import { unclaimed } from './sim/achievements';
import { powerText } from './sim/power';

export type CampCall = { kind: 'gate'; feature: GateFeature; line: string } | { kind: 'deeds'; line: string } | { kind: 'chests'; line: string } | { kind: 'build'; site: SiteId; line: string };

export function campCall(m: Meta): CampCall | null {
  const gate = campGate(m);
  if (gate) return { kind: 'gate', ...gate };
  // (FIRST-HOUR-4: achievements to claim: their ravens are the first the new Rookery sends. A tour's mark over the camp said it, and a toast
  //  each as they were earned)
  const deeds = unclaimed(m).length;
  if (deeds) return { kind: 'deeds', line: deeds === 1 ? 'An achievement waits. Claim it' : `${count(deeds, 'achievement')} wait. Claim them` };
  if (m.stash.length) return { kind: 'chests', line: m.stash.length === 1 ? 'A chest waits. Open it' : `${count(m.stash.length, 'chest')} wait. Open them` };
  if (m.works || !castleUp(m)) return null;
  const cheapest = BUILDING_IDS.flatMap((id) => {
    const cost = siteLevel(m.castle, id) ? null : nextCost(m.castle, id);
    return cost !== null && cost <= m.crowns && siteOffer(m, id) === null ? [{ id, cost }] : [];
  }).sort((a, b) => a.cost - b.cost)[0];
  return cheapest ? { kind: 'build', site: cheapest.id, line: `Raise the ${siteName(cheapest.id)} · ${powerText(cheapest.cost)} crowns` } : null;
}
