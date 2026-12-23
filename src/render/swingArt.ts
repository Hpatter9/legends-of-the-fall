// PIXEL-MOTION: written by `python3 tools/pixel-motion/pack.py`, never by hand (docs/notes/pixel-motion.md).
import WolfGrey from '../art/swings/wolf_grey.png';
import WolfGreyIdle from '../art/swings/wolf_grey_idle.png';
import HkGhost from '../art/swings/hk_ghost.png';
import HkGhostIdle from '../art/swings/hk_ghost_idle.png';
import WolfBlack from '../art/swings/wolf_black.png';
import HeroResBarbarian from '../art/swings/hero_res_barbarian.png';
import HeroResBarbarianBack from '../art/swings/hero_res_barbarian_back.png';
import HeroResPaladin from '../art/swings/hero_res_paladin.png';
import HeroResPaladinBack from '../art/swings/hero_res_paladin_back.png';
import HeroResInquisitor from '../art/swings/hero_res_inquisitor.png';
import HeroResInquisitorBack from '../art/swings/hero_res_inquisitor_back.png';
import HeroResCleric from '../art/swings/hero_res_cleric.png';
import HeroResClericBack from '../art/swings/hero_res_cleric_back.png';
import HeroResBeastmaster from '../art/swings/hero_res_beastmaster.png';
import HeroResBeastmasterBack from '../art/swings/hero_res_beastmaster_back.png';
import HeroResMercenary from '../art/swings/hero_res_mercenary.png';
import HeroResMercenaryBack from '../art/swings/hero_res_mercenary_back.png';
import HeroResRanger from '../art/swings/hero_res_ranger.png';
import HeroResRangerBack from '../art/swings/hero_res_ranger_back.png';
import HeroSoldier from '../art/swings/hero_soldier.png';
import HeroSoldierBack from '../art/swings/hero_soldier_back.png';
import HeroResMinotaur from '../art/swings/hero_res_minotaur.png';
import HeroResMinotaurBack from '../art/swings/hero_res_minotaur_back.png';
import HeroResBanneret from '../art/swings/hero_res_banneret.png';
import HeroResBanneretBack from '../art/swings/hero_res_banneret_back.png';

/** A box in the sheet's cel: where the strip's cells lie on it (they may reach past its edges, as a high axe does). */
export interface CellBox { url: string; x: number; y: number; w: number; h: number }
/** A sheet's fuller attack: the cells before its strike key (`strike`, the sheet's own cel) and after it. */
export interface SwingStrip extends CellBox { strike: number; before: number; after: number }
export const SWINGS: Record<string, SwingStrip | undefined> = {
  wolf_grey: { url: WolfGrey, strike: 2, before: 8, after: 5, x: 3, y: 0, w: 100, h: 96 },
  hk_ghost: { url: HkGhost, strike: 1, before: 9, after: 4, x: 1, y: -2, w: 112, h: 96 },
  wolf_black: { url: WolfBlack, strike: 2, before: 7, after: 5, x: 2, y: 26, w: 97, h: 70 },
  hero_res_barbarian: { url: HeroResBarbarian, strike: 2, before: 10, after: 5, x: 21, y: 0, w: 119, h: 133 },
  hero_res_barbarian_back: { url: HeroResBarbarianBack, strike: 3, before: 6, after: 3, x: 24, y: -13, w: 107, h: 146 },
  hero_res_paladin: { url: HeroResPaladin, strike: 2, before: 6, after: 5, x: 8, y: -7, w: 118, h: 134 },
  hero_res_paladin_back: { url: HeroResPaladinBack, strike: 2, before: 6, after: 5, x: 2, y: -11, w: 133, h: 138 },
  hero_res_inquisitor: { url: HeroResInquisitor, strike: 2, before: 4, after: 3, x: 28, y: 2, w: 107, h: 107 },
  hero_res_inquisitor_back: { url: HeroResInquisitorBack, strike: 2, before: 4, after: 3, x: 24, y: 10, w: 112, h: 99 },
  hero_res_cleric: { url: HeroResCleric, strike: 2, before: 5, after: 3, x: 33, y: 20, w: 99, h: 98 },
  hero_res_cleric_back: { url: HeroResClericBack, strike: 2, before: 4, after: 5, x: 24, y: -3, w: 109, h: 121 },
  hero_res_beastmaster: { url: HeroResBeastmaster, strike: 2, before: 8, after: 5, x: 4, y: -8, w: 160, h: 124 },
  hero_res_beastmaster_back: { url: HeroResBeastmasterBack, strike: 2, before: 8, after: 5, x: 10, y: -9, w: 144, h: 125 },
  hero_res_mercenary: { url: HeroResMercenary, strike: 2, before: 7, after: 5, x: 22, y: -8, w: 145, h: 115 },
  hero_res_mercenary_back: { url: HeroResMercenaryBack, strike: 2, before: 7, after: 2, x: 38, y: -10, w: 134, h: 117 },
  hero_res_ranger: { url: HeroResRanger, strike: 2, before: 4, after: 5, x: 37, y: -3, w: 90, h: 121 },
  hero_res_ranger_back: { url: HeroResRangerBack, strike: 2, before: 4, after: 5, x: 34, y: -6, w: 100, h: 124 },
  hero_soldier: { url: HeroSoldier, strike: 3, before: 7, after: 3, x: 2, y: -12, w: 139, h: 128 },
  hero_soldier_back: { url: HeroSoldierBack, strike: 3, before: 7, after: 3, x: 14, y: -3, w: 127, h: 119 },
  hero_res_minotaur: { url: HeroResMinotaur, strike: 2, before: 7, after: 5, x: 4, y: -12, w: 143, h: 127 },
  hero_res_minotaur_back: { url: HeroResMinotaurBack, strike: 2, before: 5, after: 5, x: 3, y: -13, w: 131, h: 128 },
  hero_res_banneret: { url: HeroResBanneret, strike: 2, before: 5, after: 5, x: 17, y: -8, w: 131, h: 116 },
  hero_res_banneret_back: { url: HeroResBanneretBack, strike: 2, before: 5, after: 5, x: 31, y: -9, w: 121, h: 118 },
};
/** A fuller standing loop. */
export const IDLE_LOOPS: Record<string, (CellBox & { cells: number }) | undefined> = {
  wolf_grey: { url: WolfGreyIdle, cells: 8, x: -1, y: 37, w: 102, h: 59 },
  hk_ghost: { url: HkGhostIdle, cells: 4, x: 43, y: 10, w: 31, h: 84 },
};
