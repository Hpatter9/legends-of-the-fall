// Presentation shared by the Castle tab's hall and building ledger. Castle rules remain in sim/castle.
import { BUILDING_IDS, ROOM_BUILDING_IDS, bonusGold, buildMs, chapelBuilt, clockText, heroBoost, manaRate, moveRate, newCastle, siteLevel, siteNextCost, siteTop, towerMana, worksLeft, xpRate, type BuildingId, type Castle, type SiteId } from './sim/castle';
import type { Meta } from './sim/meta';
import { count } from './sim/numWords';
export const CASTLE_SITES: readonly SiteId[] = [...BUILDING_IDS, 'chapel', ...ROOM_BUILDING_IDS];
export const HALL_WIDTH = 800;
export const HALL_HEIGHT = 540;
export const HALL_FLOOR_OFFSET = 60;
/** A share over 1 as a whole percentage (1.12 is 12). */
const pct = (rate: number): number => Math.round((rate - 1) * 100);
/** A castle with one building at a level and nothing else, for a line about that level alone. */
const only = (id: BuildingId, level: number): Castle => ({ ...newCastle(), [id]: level });

/** The keep card's bonus pills: what the castle's levels give, each figure read from the rule a fight takes it from (FIX-PAID: they
 *  were written by hand, 10, 5, 6, 12, 4 and 6, beside the rules; `test/fix-paid-castle` holds each to a real run). */
export interface KeepPill {
  icon: 'gold' | 'sword' | 'heart' | 'mana' | 'speed-2' | 'g-star';
  label: string;
  val: string;
  active: boolean;
}
export function keepPills(c: Castle): KeepPill[] {
  const boost = heroBoost(c);
  return [
    { icon: 'gold', label: 'Gold', val: `+${bonusGold(c)}`, active: c.treasury > 0 },
    { icon: 'sword', label: 'Attack', val: `+${pct(boost.atk ?? 1)}%`, active: c.armoury > 0 },
    { icon: 'heart', label: 'Health', val: `+${pct(boost.hp ?? 1)}%`, active: c.barracks > 0 },
    { icon: 'mana', label: 'Mana', val: `+${pct(manaRate(c))}%${towerMana(c) ? ` · +${towerMana(c)}` : ''}`, active: c.mageTower > 0 },
    { icon: 'speed-2', label: 'Speed', val: `+${pct(moveRate(c))}%`, active: c.stable > 0 },
    { icon: 'g-star', label: 'XP', val: `+${pct(xpRate(c))}%`, active: c.library > 0 },
  ];
}

/** FIX-PAID: the Daily is fought with no castle (`dailyRun`: it is the same fight for every save, its foes answering the heroes' own
 *  power), so the cards that said "every run" say so. The Library's XP is paid after the fight, the Daily's too, and the spells the
 *  Mage Tower teaches are the king's own. */
export const DAILY_BARE = 'The Daily is fought without the castle’s bonuses.';
export function dailyNote(id: BuildingId): string {
  return id === 'library' ? 'Its XP counts in the Daily too.' : id === 'mageTower' ? 'The Daily is fought without its mana; the spells it teaches are yours there too.' : 'The Daily is fought without it.';
}

export function siteBenefit(id: SiteId, level: number): string {
  switch (id) {
    case 'treasury': return `+${bonusGold(only(id, level))} starting gold`;
    case 'barracks': return `+${pct(heroBoost(only(id, level)).hp ?? 1)}% hero health`;
    case 'armoury': return `+${pct(heroBoost(only(id, level)).atk ?? 1)}% hero attack`;
    // (KING-FIRST 1: levels 1 to 4 speed the mana, 5 to 7 start each fight with one more)
    case 'mageTower': return `+${pct(manaRate(only(id, level)))}% mana recovery${towerMana(only(id, level)) ? `, +${towerMana(only(id, level))} starting mana` : ''}`;
    case 'stable': return `+${pct(moveRate(only(id, level)))}% movement speed`;
    case 'library': return `+${pct(xpRate(only(id, level)))}% battle XP`;
    // (FIX-RULES: the Mage Tower opens the spells now; the Chapel gives its rooms, the Vigil and Last Rites, from level 2)
    case 'chapel': return level > 1 ? 'Rites for the fallen' : 'Rooms for the fallen, from level 2';
    // (gone from the castle, and never shown: read from a save only to be paid back)
    case 'smithy':
    case 'watchtower': return '';
    case 'hall': return `${level} mentor ${level === 1 ? 'seat' : 'seats'}`;
    // (CASTLE-GATES: the buildings that open a feature)
    case 'sanctum': return level ? 'The ravens fly' : 'Opens the ravens';
    case 'heroHall': return level ? 'The Heroes tab opened' : 'Opens the Heroes tab';
    case 'shrine': return level ? 'The Eidolons opened' : 'Opens the Eidolons';
  }
}
export function sitePresentation(meta: Meta, id: SiteId, now: number) {
  const level = siteLevel(meta.castle, id, chapelBuilt(meta));
  const cost = siteNextCost(meta.castle, id, chapelBuilt(meta));
  const working = meta.works?.id === id;
  const busy = !!meta.works && !working;
  const full = cost === null;
  return {
    level, cost, working, busy, full,
    ready: !working && !busy && !full && meta.crowns >= cost,
    benefit: siteBenefit(id, Math.max(1, level)),
    levelText: level ? `Lv ${level} / ${siteTop(id)}` : 'Unbuilt',
    action: working ? 'Building' : full ? 'Complete' : busy ? 'Builders busy' : level ? 'Upgrade' : 'Build',
    detail: working ? clockText(worksLeft(meta, now)) : full ? 'All levels built' : `${count(cost, 'crown')}`,
  };
}
export function constructionProgress(meta: Meta, now: number): number {
  if (!meta.works) return 0;
  const duration = buildMs(meta.works.id, meta.works.level);
  return Math.max(0, Math.min(1, 1 - worksLeft(meta, now) / duration));
}
