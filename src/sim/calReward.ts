// What clearing a whole Calamity pays, on top of the maps' crowns and the gold chests (the owner's ask: something big for finishing):
// a heap of crowns, summoning stones, a Legendary or Mythic piece of gear, a Rift Cache (`awakenMats.ts`), and a title for the
// ascension cleared (the badge shows on the victory screen and in the Calamity's menu). More at every ascension level.
// Pure rules: no Pixi, no DOM; the draws come from side streams of the run's seed.

import { ascCrowns, ASC_MAX } from './ascension';
import { GEAR, itemName, grantEquipment, rollEquipment, type Rarity } from './equipment';
import { addShards } from './keptCollection';
import { KEPT, KEPT_IDS, type KeptId } from './keptRelics';
import { mixSeed, Rng } from './rng';
import type { Meta } from './meta';
import { CAL_STONES_PER_DRAW } from './unlockRules';

/** Crowns a clear pays at ascension 0 (the maps' own bonus, 1,700, comes besides); each ascension level adds a fifth, as every calamity pay does. */
export const CLEAR_CROWNS = 2400;
export const clearCrowns = (level: number): number => Math.round(CLEAR_CROWNS * ascCrowns(level));
/** Stone draws a clear pays: two, and one more for every two levels; each draw is a prize chest's worth of stones. */
export const clearDraws = (level: number): number => 2 + Math.floor(Math.max(0, Math.min(ASC_MAX, level)) / 2);
export const STONES_PER_DRAW = CAL_STONES_PER_DRAW;
/** The summoning stones a clear pays. */
export const clearStones = (level: number): number => clearDraws(level) * STONES_PER_DRAW;

/** Rift Caches a clear pays (`awakenMats.ts`). */
export const CLEAR_CACHES = 1;

/** The title for clearing the Calamity at an ascension level (index 0 is the plain clear). */
export const CLEAR_TITLES: readonly string[] = [
  'Calamity Breaker', 'Dawn Bringer', 'Rift Warden', 'Stormbound', 'Ashen Crown', 'Voidwalker', 'Star Forger', 'Doom Sunderer', 'Eternal Champion', 'World Shaper', 'Lord of the Fall',
];
export const titleOf = (level: number): string => CLEAR_TITLES[Math.max(0, Math.min(ASC_MAX, Math.floor(level)))];
/** The best title a save has earned (by the highest ascension cleared), or none. */
export const bestTitle = (m: Pick<Meta, 'calTitles'>): string | undefined => (m.calTitles?.length ? titleOf(Math.max(...m.calTitles)) : undefined);

/** What a clear paid, for the victory screen. */
export interface ClearReward {
  crowns: number;
  /** Summoning stones given. */
  stones: number;
  /** The gear piece's name and rarity name (with the gear on). */
  gear?: { name: string; rarity: number; base: string; level: number };
  /** KEPT-RELICS 4: with the gear off, a Legendary relic's shards in the piece's place. */
  relic?: { id: KeptId; n: number; rank: number };
  title: string;
  /** The title is new to this save. */
  newTitle: boolean;
  level: number;
  /** Rift Caches given (one: opened on any hero's awakening panel for that hero's class's ores). Missing on a summary from before them. */
  cache?: number;
}

/** KEPT-RELICS 4: a clear's Legendary relic shards (twice as many from the sixth level, where the piece was Mythic). */
export const CLEAR_RELIC_SHARDS = 4;

/** Pay the finishing reward into the meta, once. `seed` is the run's. */
export function payClear(m: Meta, seed: number, level: number, armyIdx = 0): ClearReward {
  const crowns = clearCrowns(level);
  m.crowns += crowns;
  const stones = clearStones(level);
  m.stones = (m.stones ?? 0) + stones;
  // (the gear: Legendary, or Mythic from the sixth level, at the level of a milestone chest; from its own stream)
  const grng = new Rng(mixSeed(seed, 0xca1e, level));
  const rarity: Rarity = level >= 6 ? 5 : 4;
  // (KEPT-RELICS 4: with the gear off, a Legendary relic's shards in the piece's place, from the same stream)
  let item: ReturnType<typeof grantEquipment> | undefined;
  let relic: ClearReward['relic'];
  if (GEAR.on) item = grantEquipment(m, { ...rollEquipment(grng, { quality: 'gold', armyIndex: armyIdx, milestone: 2 }), rarity });
  else {
    const pool = KEPT_IDS.filter((id) => KEPT[id].rarity === 'legendary');
    const id = pool[grng.int(0, pool.length - 1)];
    const n = level >= 6 ? CLEAR_RELIC_SHARDS * 2 : CLEAR_RELIC_SHARDS;
    relic = { id, n, rank: addShards(m, id, n).to };
  }
  const title = titleOf(level);
  const had = m.calTitles?.includes(level) ?? false;
  if (!had) (m.calTitles ??= []).push(level);
  // (a Rift Cache, opened later on a hero's awakening panel: the player chooses the class)
  m.caches = (m.caches ?? 0) + CLEAR_CACHES;
  return { cache: CLEAR_CACHES, crowns, stones, ...(item ? { gear: { name: itemName(item), rarity, base: item.base, level: item.level } } : {}), ...(relic ? { relic } : {}), title, newTitle: !had, level };
}
