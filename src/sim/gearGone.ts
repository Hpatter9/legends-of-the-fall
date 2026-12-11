// KEPT-RELICS 4 (docs/notes/kept-relics-4.md, the owner: "Let's get rid of the hero equipment from the game"): the gear is gone, and a save
// that had any is paid back once on load, as the Assault's was (`assaultGone.ts`), with a card that says what came back:
//
// - every piece at half again its sell price, in full condition (`sellPrice`, as if mended);
// - the glyphs set on a piece, at what each cost (`GLYPH_PRICE` by its place and the piece's grade);
// - the mending each worn piece still needed, at the stall's price (`repairCost`): what keeping it would have cost;
// - the Smithy, a building that only cared for gear: every level built (and a level going up) at what it cost, and its plot freed;
// - for each Legendary or Mythic piece, `TOP_SHARDS` shards of a Legendary relic; for each named Legend, `LEGEND_SHARDS`.
//
// The save's gear fields (`equipment`, `equipped`, `legends`, `cart`...) are kept as they were, untouched: the flag `gearPaid` says the
// pay-back is done, so it is never paid twice. No save version changes. The relics' draws are from a side stream of the save's seed.
// Pure rules: no Pixi, no DOM.

import { ROOM_BUILDINGS, type Castle, type Works } from './castle';
import { sellPrice, type Equipment } from './equipment';
import { GLYPH_GRADE, GLYPH_PRICE } from './enchant';
import { repairCost } from './wear';
import { addShards } from './keptCollection';
import { KEPT, KEPT_IDS, KEPT_RELICS, type KeptId } from './keptRelics';
import { innerOf, outerOf, SIDES, type KeepMap } from './keepMap';
import { mixSeed, Rng } from './rng';
import type { Meta } from './meta';

/** The pay-back's rates. */
export const SELL_SHARE = 1.5;
export const TOP_SHARDS = 4;
export const LEGEND_SHARDS = 8;
/** The salt of the relics' draws. */
export const GEAR_GONE_SALT = 0x6ea29;

/** What a save was paid back, for its card. */
export interface GearGone {
  /** All the crowns, and their parts. */
  crowns: number;
  pieces: number;
  sold: number;
  glyphs: number;
  repairs: number;
  smithy: number;
  /** The relic shards, by relic. */
  shards: { id: KeptId; n: number }[];
  /** Named Legends among the pieces. */
  legends: number;
}

const legendaries = (): KeptId[] => KEPT_IDS.filter((id) => KEPT[id].rarity === 'legendary');

/** The glyphs a piece had set: what each cost, in order. */
export function glyphsPaid(it: Equipment): number {
  let n = 0;
  (it.glyphs ?? []).forEach((_, i) => (n += Math.round(((GLYPH_PRICE[i] ?? 0) * (GLYPH_GRADE[it.rarity] ?? 0)) / 10) * 10));
  return n;
}

/** What a save's gear is worth back, nothing changed (the card's preview, and the settle's sum). */
export function gearRefund(m: Pick<Meta, 'seed' | 'equipment' | 'legends' | 'castle' | 'works'>): GearGone {
  const out: GearGone = { crowns: 0, pieces: 0, sold: 0, glyphs: 0, repairs: 0, smithy: 0, shards: [], legends: 0 };
  const legendIds = new Set(Object.values(m.legends ?? {}));
  const pool = legendaries();
  let draw = 0;
  const give = (n: number): void => {
    if (!KEPT_RELICS.on || !pool.length) return;
    const id = pool[new Rng(mixSeed(m.seed, GEAR_GONE_SALT, ++draw)).int(0, pool.length - 1)];
    const had = out.shards.find((s) => s.id === id);
    if (had) had.n += n;
    else out.shards.push({ id, n });
  };
  for (const it of m.equipment ?? []) {
    out.pieces++;
    out.sold += Math.round(sellPrice({ ...it, wear: 0 }) * SELL_SHARE);
    out.glyphs += glyphsPaid(it);
    out.repairs += it.wear ? repairCost(it, m.castle?.armoury ?? 0) : 0;
    if (legendIds.has(it.id)) {
      out.legends++;
      give(LEGEND_SHARDS);
    } else if (it.rarity >= 4) give(TOP_SHARDS);
  }
  const level = Math.max(0, Math.min(ROOM_BUILDINGS.smithy.costs.length, Math.floor(Number((m.castle as Castle | undefined)?.smithy) || 0)));
  for (let i = 0; i < level; i++) out.smithy += ROOM_BUILDINGS.smithy.costs[i];
  if (m.works?.id === 'smithy') out.smithy += ROOM_BUILDINGS.smithy.costs[(m.works.level ?? 1) - 1] ?? 0;
  out.crowns = out.sold + out.glyphs + out.repairs + out.smithy;
  return out;
}

/** Pay a save back for its gear, once: crowns and shards in, the Smithy taken down and its plot freed. The gear fields are left as they
 *  were. Returns what was paid (for the card), or undefined when it was paid already or there was nothing to pay. */
export function settleGearGone(m: Meta): GearGone | undefined {
  if (m.gearPaid) return undefined;
  m.gearPaid = true;
  const g = gearRefund(m);
  // (the Smithy: down, its level and any level going up; a building behind it on its side moves to the inner plot it stood behind)
  if ((m.castle as Castle).smithy) (m.castle as Castle).smithy = 0;
  if (m.works?.id === 'smithy') delete m.works;
  if (m.keep) freePlot(m.keep, 'smithy');
  if (!g.pieces && !g.crowns) return undefined;
  m.crowns += g.crowns;
  for (const s of g.shards) addShards(m, s.id, s.n);
  return g;
}

/** Take a site off the map, and move a building left on a closed outer plot (its inner one now empty) in to the inner one. */
export function freePlot(k: KeepMap, site: string): void {
  for (const [p, s] of Object.entries(k.plots)) if (s === site) delete k.plots[p as keyof KeepMap['plots']];
  for (const side of SIDES) {
    const inner = innerOf(side);
    const outer = outerOf(side);
    if (!k.plots[inner] && k.plots[outer]) {
      k.plots[inner] = k.plots[outer];
      delete k.plots[outer];
    }
  }
}

/** The card's words, a line each. */
export function gearGoneLines(g: GearGone): string[] {
  const out = [`${g.crowns.toLocaleString('en-GB')} crowns in all`];
  if (g.pieces) out.push(`${g.pieces} piece${g.pieces === 1 ? '' : 's'} of gear: ${g.sold.toLocaleString('en-GB')} crowns, half again what Hester would pay`);
  if (g.glyphs) out.push(`Glyphs set on them: ${g.glyphs.toLocaleString('en-GB')} crowns, what they cost`);
  if (g.repairs) out.push(`Mending they still needed: ${g.repairs.toLocaleString('en-GB')} crowns`);
  if (g.smithy) out.push(`The Smithy: ${g.smithy.toLocaleString('en-GB')} crowns, every level it cost; its plot is free to build on`);
  for (const s of g.shards) out.push(`${s.n} relic shards · ${KEPT[s.id].name}`);
  return out;
}

export type { Works };
