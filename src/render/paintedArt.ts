// CINE-PAINTED: the paintings the painted films are drawn from (`paintedRules.ts` says which is wanted; docs/notes/cine-painted.md).
// A land's panel is its painted backdrop where one is painted, else a stand-in made from its own parallax layers, blurred and dimmed
// (the land's colours, never its pixels). A figure is its painting: a hero's portrait cutout (or its awakened picture), a herald's
// painting, a quest giver's face, an Eidolon's figure, Duchess's face. A foe or the ruler without a painting yet is a stand-in: a
// dark shape against the light. CINE-WIRE: the 55 paintings of `docs/notes/cine-painted-art-prompts.md` are in (the owner's PR #725,
// `art-source/cine/`, converted to `src/art/cine/*.webp`): every land, every foe the films show, the ten rulers and the Last Keep's
// title panel, so the stand-ins remain only for a figure added later without its painting.

import overlookUrl from '../art/camp/overlook.png';
import land_autumn from '../art/cine/land-autumn.webp';
import land_crystal from '../art/cine/land-crystal.webp';
import land_desert from '../art/cine/land-desert.webp';
import land_dungeon from '../art/cine/land-dungeon.webp';
import land_forest from '../art/cine/land-forest.webp';
import land_forge from '../art/cine/land-forge.webp';
import land_graveyard from '../art/cine/land-graveyard.webp';
import land_oasis from '../art/cine/land-oasis.webp';
import land_plains from '../art/cine/land-plains.webp';
import land_ruins from '../art/cine/land-ruins.webp';
import land_shrine from '../art/cine/land-shrine.webp';
import land_snow from '../art/cine/land-snow.webp';
import land_swamp from '../art/cine/land-swamp.webp';
import land_temple from '../art/cine/land-temple.webp';
import land_volcano from '../art/cine/land-volcano.webp';
import land_warcamp from '../art/cine/land-warcamp.webp';
import foe_alphaWolf from '../art/cine/foe-alphaWolf.webp';
import foe_boarKing from '../art/cine/foe-boarKing.webp';
import foe_boneCaptain from '../art/cine/foe-boneCaptain.webp';
import foe_clanOgre from '../art/cine/foe-clanOgre.webp';
import foe_demonLord from '../art/cine/foe-demonLord.webp';
import foe_devilLeader from '../art/cine/foe-devilLeader.webp';
import foe_eliteGorrak from '../art/cine/foe-eliteGorrak.webp';
import foe_forestBoss1 from '../art/cine/foe-forestBoss1.webp';
import foe_forestBoss3 from '../art/cine/foe-forestBoss3.webp';
import foe_forgeTitan from '../art/cine/foe-forgeTitan.webp';
import foe_gorgonQueen from '../art/cine/foe-gorgonQueen.webp';
import foe_groveSatyr1 from '../art/cine/foe-groveSatyr1.webp';
import foe_hellImp from '../art/cine/foe-hellImp.webp';
import foe_hornedOgre from '../art/cine/foe-hornedOgre.webp';
import foe_lichKing from '../art/cine/foe-lichKing.webp';
import foe_mazeMino1 from '../art/cine/foe-mazeMino1.webp';
import foe_minotaurChampion from '../art/cine/foe-minotaurChampion.webp';
import foe_nineTails from '../art/cine/foe-nineTails.webp';
import foe_oniKing from '../art/cine/foe-oniKing.webp';
import foe_orcChieftain from '../art/cine/foe-orcChieftain.webp';
import foe_orcGrunt from '../art/cine/foe-orcGrunt.webp';
import foe_orcWarlord from '../art/cine/foe-orcWarlord.webp';
import foe_sapphireColossus from '../art/cine/foe-sapphireColossus.webp';
import foe_shamanKing from '../art/cine/foe-shamanKing.webp';
import foe_skeleton from '../art/cine/foe-skeleton.webp';
import foe_stoneGolem from '../art/cine/foe-stoneGolem.webp';
import foe_wolfWhite from '../art/cine/foe-wolfWhite.webp';
import foe_yokaiFox from '../art/cine/foe-yokaiFox.webp';
import ruler_ashEmpress from '../art/cine/ruler-ash_empress.webp';
import ruler_emberSovereign from '../art/cine/ruler-ember_sovereign.webp';
import ruler_frostWitch from '../art/cine/ruler-frost_witch.webp';
import ruler_gildedNecromancer from '../art/cine/ruler-gilded_necromancer.webp';
import ruler_ironStag from '../art/cine/ruler-iron_stag.webp';
import ruler_moonOracle from '../art/cine/ruler-moon_oracle.webp';
import ruler_roseDuchess from '../art/cine/ruler-rose_duchess.webp';
import ruler_starlitEmpress from '../art/cine/ruler-starlit_empress.webp';
import ruler_stormCorsair from '../art/cine/ruler-storm_corsair.webp';
import ruler_sunViper from '../art/cine/ruler-sun_viper.webp';
import lastKeepUrl from '../art/cine/key-last-keep.webp';
import sanctumUrl from '../art/hall/sanctum.png';
import throneHallUrl from '../art/castle-remake/throne-hall.webp';
import type { SceneName } from './ambientScenes';
import { HERALD_ART } from '../heraldArt';
import { FACES } from '../questArt';
import { figureUrl } from '../eidolonCall';
import type { Area } from '../sim/board';
import { backdropFiles } from './backdrop';
import { settings } from '../settings';
import type { FigKey } from './paintedRules';

/** Each land's painted panel (an upright painting, 1024 x 1536); the highlands are the Battle Overlook. */
const LANDS: Partial<Record<Area, string>> = {
  highlands: overlookUrl,
  autumn: land_autumn,
  crystal: land_crystal,
  desert: land_desert,
  dungeon: land_dungeon,
  forest: land_forest,
  forge: land_forge,
  graveyard: land_graveyard,
  oasis: land_oasis,
  plains: land_plains,
  ruins: land_ruins,
  shrine: land_shrine,
  snow: land_snow,
  swamp: land_swamp,
  temple: land_temple,
  volcano: land_volcano,
  warcamp: land_warcamp,
};

/** The painted foes (an upright cutout on a clear ground, 1024 x 1536), by fighter id: each army's warlord, first boss and escort, and
 *  the elite Gorrak. */
const FOES: Readonly<Record<string, string>> = {
  alphaWolf: foe_alphaWolf,
  boarKing: foe_boarKing,
  boneCaptain: foe_boneCaptain,
  clanOgre: foe_clanOgre,
  demonLord: foe_demonLord,
  devilLeader: foe_devilLeader,
  eliteGorrak: foe_eliteGorrak,
  forestBoss1: foe_forestBoss1,
  forestBoss3: foe_forestBoss3,
  forgeTitan: foe_forgeTitan,
  gorgonQueen: foe_gorgonQueen,
  groveSatyr1: foe_groveSatyr1,
  hellImp: foe_hellImp,
  hornedOgre: foe_hornedOgre,
  lichKing: foe_lichKing,
  mazeMino1: foe_mazeMino1,
  minotaurChampion: foe_minotaurChampion,
  nineTails: foe_nineTails,
  oniKing: foe_oniKing,
  orcChieftain: foe_orcChieftain,
  orcGrunt: foe_orcGrunt,
  orcWarlord: foe_orcWarlord,
  sapphireColossus: foe_sapphireColossus,
  shamanKing: foe_shamanKing,
  skeleton: foe_skeleton,
  stoneGolem: foe_stoneGolem,
  wolfWhite: foe_wolfWhite,
  yokaiFox: foe_yokaiFox,
};

/** The rulers' painted figures (an upright cutout on a clear ground, 1024 x 1536), by ruler id. */
const RULERS: Readonly<Record<string, string>> = {
  ash_empress: ruler_ashEmpress,
  ember_sovereign: ruler_emberSovereign,
  frost_witch: ruler_frostWitch,
  gilded_necromancer: ruler_gildedNecromancer,
  iron_stag: ruler_ironStag,
  moon_oracle: ruler_moonOracle,
  rose_duchess: ruler_roseDuchess,
  starlit_empress: ruler_starlitEmpress,
  storm_corsair: ruler_stormCorsair,
  sun_viper: ruler_sunViper,
};

/** CINE-BACKDROPS: the painted places a film can be set in (`paintedRules.ts` `PAINTED_PLACES`), each with its own life (ALIVE). */
const PLACES: Readonly<Record<string, { url: string; life?: SceneName }>> = {
  sanctum: { url: sanctumUrl, life: 'sanctum' },
  throneHall: { url: throneHallUrl, life: 'throneHall' },
  lastKeep: { url: lastKeepUrl },
};

/** For tools only (`__game.scenes.standIns = true`): every land shown as its stand-in, so the fallback can be seen and checked now that
 *  every land is painted. */
let landStandIns = false;
export const showLandStandIns = (on: boolean): void => {
  landStandIns = on;
};

/** A panel's ground: its painting (and the painting's life, where it has one), or a land's stand-in layers (back to front). */
export function landArt(land: string): { url: string; life?: SceneName } | { layers: string[] } {
  if (land.startsWith('place:')) {
    const p = PLACES[land.slice(6)];
    if (p) return p;
  }
  if (land === 'highlands' && !landStandIns) return { url: overlookUrl, life: 'overlook' };
  const url = landStandIns ? undefined : LANDS[land as Area];
  if (url) return { url };
  try {
    return { layers: backdropFiles(land as Area) };
  } catch {
    return { layers: [] };
  }
}

/** How a figure's painting is cut: `cutout` (a figure on a clear ground, stood on the panel), `square` (a painted bust with its own
 *  ground, faded out at its edges), `face` (a head and shoulders, for the dialogue box). */
export type FigFit = 'cutout' | 'square';

/** A figure's painting, or null for a stand-in. */
export function figArt(key: FigKey): { url: string; fit: FigFit } | null {
  const [kind, id = ''] = key.split(':');
  switch (kind) {
    case 'hero':
      return { url: `heroes/${id}-portrait.webp`, fit: 'cutout' };
    case 'awake':
      return { url: `heroes/awakened-${id}.webp`, fit: 'cutout' };
    case 'herald':
      return HERALD_ART[id] ? { url: HERALD_ART[id], fit: 'square' } : null;
    case 'giver':
      return (FACES as Record<string, string>)[id] ? { url: (FACES as Record<string, string>)[id], fit: 'cutout' } : null;
    case 'duchess':
      return { url: FACES.duchess, fit: 'cutout' };
    case 'eidolon':
      return { url: figureUrl(id), fit: 'cutout' };
    case 'foe':
      return FOES[id] ? { url: FOES[id], fit: 'cutout' } : null;
    case 'king': {
      const url = RULERS[settings().ruler];
      return url ? { url, fit: 'cutout' } : null;
    }
    default:
      return null;
  }
}

/** Whether a figure has its painting (no stand-in): what decides whether a film plays painted (`paintedRules.ts` `playsPainted`). */
export const hasPainting = (key: FigKey): boolean => figArt(key) !== null;
