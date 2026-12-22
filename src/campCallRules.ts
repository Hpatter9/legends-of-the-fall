// SECOND-HOUR (docs/notes/second-hour.md): the camp's one call, over the battle button. The next building that opens a feature comes first
// (`campGate`, CASTLE-GATES); with none to raise, chests waiting to be opened; then the cheapest building level the crowns can pay for,
// while the builders are free. A new save ended its second hour with 3,362 crowns and a pile of chests, and the camp had said nothing of
// either. Never more than one call at a time. Pure: no DOM.

import { BUILDING_IDS, nextCost, siteLevel, siteName, type SiteId } from './sim/castle';
import { campGate, castleUp, siteOffer, type GateFeature } from './sim/castleGates';
import type { Meta } from './sim/meta';
import { count } from './sim/numWords';
import { powerText } from './sim/power';

export type CampCall = { kind: 'gate'; feature: GateFeature; line: string } | { kind: 'chests'; line: string } | { kind: 'build'; site: SiteId; line: string };

export function campCall(m: Meta): CampCall | null {
  const gate = campGate(m);
  if (gate) return { kind: 'gate', ...gate };
  if (m.stash.length) return { kind: 'chests', line: m.stash.length === 1 ? 'A chest waits. Open it' : `${count(m.stash.length, 'chest')} wait. Open them` };
  if (m.works || !castleUp(m)) return null;
  const cheapest = BUILDING_IDS.flatMap((id) => {
    const cost = nextCost(m.castle, id);
    return cost !== null && cost <= m.crowns && siteOffer(m, id) === null ? [{ id, cost }] : [];
  }).sort((a, b) => a.cost - b.cost)[0];
  if (!cheapest) return null;
  const level = siteLevel(m.castle, cheapest.id);
  return { kind: 'build', site: cheapest.id, line: `${level ? `Raise the ${siteName(cheapest.id)} to level ${level + 1}` : `Raise the ${siteName(cheapest.id)}`} · ${powerText(cheapest.cost)} crowns` };
}
