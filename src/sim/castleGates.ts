// CASTLE-GATES (docs/design/castle-gates.md, docs/notes/castle-gates.md): each of the game's big features opens only once its building
// stands on the Castle map (the owner: "all of them open after the right building is built"). One rule, asked by every screen, tutorial
// and coach card: `featureOpen(meta, feature)`. The order a new save meets them (`GATE_ORDER`), the stars each is offered at, and the
// settle that raises an old save's buildings for what it already used (`settleGates`). Pure rules: no Pixi, no DOM.

import { totalStars } from './armies';
import { MODE_NEED, modeOpen } from './modeUnlock';
import { siteLevel, type Castle, type SiteId, type Works } from './castle';
import type { Meta } from './meta';

/** The features a building opens. */
export type GateFeature = 'summoning' | 'heroes' | 'spells' | 'relics' | 'eidolons';

/** Each feature's building, what it opens (for the shut card), and the stars it is offered at. */
export interface Gate {
  feature: GateFeature;
  site: SiteId;
  name: string;
  /** What the building opens, in one line ("Summon new heroes with stones."). */
  opens: string;
  /** The stars won over the armies at which the building can be raised (0: once the guided first run is over). */
  stars: number;
}

/** The order a new save raises them (the owner's): the Sanctum first, free, after the first run; then the Hall of Heroes, the Mage
 *  Tower, the Reliquary and the Eidolon Shrine, each offered by the stars and bought with crowns. */
export const GATES: readonly Gate[] = [
  { feature: 'summoning', site: 'sanctum', name: 'Rookery', opens: 'Send ravens to call new heroes to the keep.', stars: 0 },
  { feature: 'heroes', site: 'heroHall', name: 'Hall of Heroes', opens: 'Your heroes between battles: their ranks, skills and the Hall’s strength.', stars: 3 },
  { feature: 'spells', site: 'mageTower', name: 'Mage Tower', opens: 'The king’s spells: learn them, and cast them in battle.', stars: 3 },
  { feature: 'relics', site: 'armoury', name: 'Reliquary', opens: 'Relics: treasures the king carries into every battle.', stars: 6 },
  { feature: 'eidolons', site: 'shrine', name: 'Eidolon Shrine', opens: 'The Eidolons, and the War Horn that calls them.', stars: 9 },
];
export const GATE_ORDER: readonly GateFeature[] = GATES.map((g) => g.feature);
export const gateOf = (f: GateFeature): Gate => GATES.find((g) => g.feature === f)!;
/** The gate a building is (none for a building that opens no feature). */
export const gateOfSite = (site: SiteId): Gate | undefined => GATES.find((g) => g.site === site);

/** The slice of the save the gates read. */
export interface GateMeta {
  castle: Castle;
  /** For the tools and the tests' started save only: every feature open without a building raised, so no building's own bonus (the Mage
   *  Tower's mana and spells, the Reliquary's attack) moves a measured table. A save in play never has it. */
  gatesOpen?: boolean;
  works?: Works;
  firstSteps?: Meta['firstSteps'];
  armies: Meta['armies'];
  stars?: Meta['stars'];
  opened?: string[];
}

/** THE RULE: a feature is open while its building stands (level 1 or more). */
export const featureOpen = (m: Pick<GateMeta, 'castle' | 'gatesOpen'>, f: GateFeature): boolean => !!m.gatesOpen || siteLevel(m.castle, gateOf(f).site) > 0;

/** Whether the guided first run is over (or the save never had one): the Castle opens then, and the Sanctum with it. */
export const firstRunOver = (m: Pick<GateMeta, 'firstSteps' | 'armies'>): boolean =>
  m.firstSteps ? !!m.firstSteps.ran || !!m.firstSteps.off : Object.keys(m.armies ?? {}).length > 0;

/** CASTLE-GATES: the Castle is open once the guided first run is over (its first building, the Sanctum, waits there), not at 6 stars. */
export const castleUp = (m: GateMeta): boolean => firstRunOver(m) || modeOpen(m as Meta, 'castle');

/** Whether a gate building can be raised now: the first run over and its stars won. */
export const gateOffered = (m: GateMeta, f: GateFeature): boolean => firstRunOver(m) && totalStars(m as Meta) >= gateOf(f).stars;

/** The stars still to win before a gate building is offered (0 when it is). */
export const gateStarsToGo = (m: GateMeta, f: GateFeature): number => Math.max(0, gateOf(f).stars - totalStars(m as Meta));

/** The next gate a save has to raise: the first in the order not standing (none once all five stand). */
export const nextGate = (m: GateMeta): Gate | undefined => GATES.find((g) => !featureOpen(m, g.feature));

/** The shut card's words (the statue card's way: what it is, what it opens, and the way there). */
export function gateWords(m: GateMeta, f: GateFeature): { eyebrow: string; title: string; line: string; how: string } {
  const g = gateOf(f);
  const building = m.works?.id === g.site;
  const go = gateStarsToGo(m, f);
  const how = building
    ? `The ${g.name} is being built in the Castle.`
    : !firstRunOver(m)
      ? 'The Castle opens after your first battle.'
      : go > 0
        ? `The ${g.name} can be built at ${g.stars} star${g.stars === 1 ? '' : 's'} · ${g.stars - go}/${g.stars} stars`
        : `Build the ${g.name} in the Castle.`;
  return { eyebrow: 'Not yet built', title: g.name, line: g.opens, how };
}

// ---- old saves

/** What an old save has used of each feature (so its building is raised for it on load, and nothing it had is taken away). */
export function usedFeatures(m: Meta): GateFeature[] {
  const out: GateFeature[] = [];
  if ((m.pulls ?? 0) > 0 || (m.unlocked?.length ?? 0) > 6 || Object.keys(m.shards ?? {}).length > 0) out.push('summoning');
  // (the Hall of Heroes stood in every castle before the gates: any save past its first battle had it)
  if ((m.unlocked?.length ?? 0) > 0 && (!m.firstSteps || firstRunOver(m) || totalStars(m) > 0)) out.push('heroes');
  const trees = m.king?.trees ?? {};
  // (the king's spells were every save's from its first battle: one with any king XP, or a spell learnt, had them)
  if (Object.values(trees).some((t) => t && Object.keys(t.nodes ?? {}).length > 0) || (m.king?.bonus ?? 0) > 0 || ((!m.firstSteps || firstRunOver(m)) && (m.king?.xp ?? 0) > 0)) out.push('spells');
  if (m.reliquary) out.push('relics');
  if ((m.eidolons?.bound?.length ?? 0) > 0 || Object.keys(m.quests?.chains ?? {}).length > 0) out.push('eidolons');
  return out;
}

/**
 * CASTLE-GATES' settle for a save from before the gates: every feature it has used gets its building standing at level 1 (the map's own
 * settle, `settleKeep`, then lays it on a plot), and the buildings raised are returned for a one-time note. A save already settled
 * (`Meta.gatesSettled`) is left alone, so a building it later loses (none can be) is never given again. Returns the features raised.
 */
export function settleGates(m: Meta): GateFeature[] {
  if (m.gatesSettled) return [];
  m.gatesSettled = true;
  const raised: GateFeature[] = [];
  for (const f of usedFeatures(m)) {
    const site = gateOf(f).site;
    if (siteLevel(m.castle, site) > 0) continue;
    (m.castle as Record<string, number>)[site] = 1;
    raised.push(f);
  }
  return raised;
}

/** The one-time note's words for the buildings an old save was given. */
export const settleNote = (raised: readonly GateFeature[]): string =>
  `Your castle has grown: ${raised.map((f) => `the ${gateOf(f).name}`).join(', ').replace(/, ([^,]*)$/, ' and $1')} ${raised.length === 1 ? 'stands' : 'stand'} ready, so all you had is as it was. Each feature now lives in its building.`;

/** CASTLE-GATES: why a building cannot be raised yet (null when it can be): a gate building by its stars (and the first run), any other by
 *  the castle's old stars (`MODE_NEED.castle`), so the first hours offer the five gates alone. */
export function siteOffer(m: GateMeta, id: SiteId): string | null {
  if (!firstRunOver(m)) return 'After your first battle';
  const g = gateOfSite(id);
  const have = totalStars(m as Meta);
  if (g) return gateOffered(m, g.feature) ? null : `Opens at ${g.stars} stars · ${Math.min(have, g.stars)}/${g.stars}`;
  return modeOpen(m as Meta, 'castle') ? null : `Opens at ${MODE_NEED.castle} stars · ${Math.min(have, MODE_NEED.castle)}/${MODE_NEED.castle}`;
}

/** For the tools and the tests' started save (`startedMeta`, a save as every table was measured): every feature open, as it was before the
 *  gates, with no building raised (`gatesOpen`), so nothing a building gives moves. A save in play never calls it. */
export function openAllGates(m: Pick<GateMeta, 'castle' | 'gatesOpen'>): void {
  m.gatesOpen = true;
}

/** CASTLE-GATES: the camp's pointer: the next gate building that can be raised now (offered, not standing, not going up), and its line;
 *  none while the builders are busy or every gate stands. */
export function campGate(m: GateMeta): { feature: GateFeature; line: string } | null {
  const g = nextGate(m);
  if (!g || m.works || !gateOffered(m, g.feature)) return null;
  return { feature: g.feature, line: `Raise the ${g.name} in the Castle` };
}
