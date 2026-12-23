// The fighters' sprite sheets (cut by Chronos's tools/compose-sheets.cjs from the Craftpix packs): one row per
// animation, frames `w` x `h`, the figure centred with its feet on the frame's bottom, facing right.

import { dressBattle } from '../duchessDress';
import { SOFT } from './softCanvas';
import { decodeApart } from './decodeApart';
import { whenHanded } from './texReady';
import { idleBoxOf } from './idleBoxRules';
import { CanvasSource, ImageSource, Rectangle, Texture, type TextureSource } from 'pixi.js';
import { loadRulers } from './rulerArt';
import { loadImage } from './loadImage';
import { attackTween, easedFrames, swingCell } from './motionRules';
import { SWINGS, type CellBox, type SwingStrip } from './swingArt';
import { attackInbetweenUrls } from './attackInbetweenArt';
import { FOE_HIRES, FOE_HIRES_DENSITY, hiresCel } from './foeHiresData';
import { FOE_HIRES_URLS } from './foeHiresArt';
import { hiresFoes } from '../memoryRules';
import { memoryLow } from './memory';
import layout from '../art/units/sheets.json';
import { MYTHIC_URLS } from './mythicArt';
import { RESONANCE_URLS } from './resonanceArt';
import { AWAKENED_URLS } from './awakenedArt';
import awakened from '../art/awakened/manifest.json';
import { UNITS } from '../sim/units';
import knight from '../art/units/knight_1.png';
import samurai from '../art/units/samurai.png';
import kunoichi from '../art/units/kunoichi.png';
import archer from '../art/units/samurai_archer.png';
import wizard from '../art/units/fire_wizard.png';
import skeleton from '../art/units/skeleton_warrior.png';
import spearman from '../art/units/skeleton_spearman.png';
import boneArcher from '../art/units/skeleton_archer.png';
import wolfGrey from '../art/units/wolf_grey.png';
import wolfBlack from '../art/units/wolf_black.png';
// (Duchess the goat, when she joins a fight: `sim/duchessFight.ts`, `tools/duchess/compose-duchess.py`)
import duchessGoat from '../art/units/duchess_goat.png';
import duchessGrown from '../art/units/duchess_grown.webp';
import duchessBeast from '../art/units/duchess_beast.webp';
import duchessGrownBig from '../art/duchess/board-grown.webp';
import duchessBeastBig from '../art/duchess/board-beast.webp';
import werewolfBlack from '../art/units/werewolf_black.png';
import werewolfRed from '../art/units/werewolf_red.png';
import werewolfWhite from '../art/units/werewolf_white.png';
import minotaur1 from '../art/units/minotaur_1.png';
import minotaur2 from '../art/units/minotaur_2.png';
import minotaur3 from '../art/units/minotaur_3.png';
import gorgon1 from '../art/units/gorgon_1.png';
import gorgon2 from '../art/units/gorgon_2.png';
import gorgon3 from '../art/units/gorgon_3.png';
import knight2 from '../art/units/knight_2.png';
import knight3 from '../art/units/knight_3.png';
import commander from '../art/units/samurai_commander.png';
import satyr1 from '../art/units/satyr_1.png';
import satyr2 from '../art/units/satyr_2.png';
import satyr3 from '../art/units/satyr_3.png';
import ninjaMonk from '../art/units/ninja_monk.png';
import ninjaPeasant from '../art/units/ninja_peasant.png';
import lightningMage from '../art/units/lightning_mage.png';
import wandererMage from '../art/units/wanderer_mage.png';
import kitsune from '../art/units/kitsune.png';
import karasuTengu from '../art/units/karasu_tengu.png';
import yamabushiTengu from '../art/units/yamabushi_tengu.png';
import orcGrunt from '../art/units/hk_orc_grunt.png';
import orcArcher from '../art/units/hk_orc_archer.png';
import orcBrute from '../art/units/hk_orc_brute.png';
// (RELEASE-ART: the four bosses' own sheets, painted for the game on their soldiers' grids, art-source/release/bosses/)
import orcChieftain from '../art/units/orc_chieftain.png';
import boneCaptain from '../art/units/bone_captain.png';
import minotaurChampion from '../art/units/minotaur_champion.png';
import gorgonQueen from '../art/units/gorgon_queen.png';
import orcWarlord from '../art/units/hk_orc_warlord.png';
import demon from '../art/units/hk_demon.png';
import demonLord from '../art/units/hk_demon_lord.png';
import imp from '../art/units/hk_imp.png';
import ogre from '../art/units/hk_ogre.png';
import hornedOgre from '../art/units/hk_ogre_horned.png';
import forestBoss1 from '../art/units/forest_boss_1.png';
import forestBoss2 from '../art/units/forest_boss_2.png';
import forestBoss3 from '../art/units/forest_boss_3.png';
import boarKing from '../art/units/boar_king.png';
import clsPaladin1 from '../art/units/cls_paladin_1.png';
import clsPaladin2 from '../art/units/cls_paladin_2.png';
import clsPaladin3 from '../art/units/cls_paladin_3.png';
import clsCleric1 from '../art/units/cls_cleric_1.png';
import clsCleric2 from '../art/units/cls_cleric_2.png';
import clsCleric3 from '../art/units/cls_cleric_3.png';
import clsDruid1 from '../art/units/cls_druid_1.png';
import clsDruid2 from '../art/units/cls_druid_2.png';
import clsDruid3 from '../art/units/cls_druid_3.png';
import clsBarbarian1 from '../art/units/cls_barbarian_1.png';
import clsBarbarian2 from '../art/units/cls_barbarian_2.png';
import clsBarbarian3 from '../art/units/cls_barbarian_3.png';
import clsRanger1 from '../art/units/cls_ranger_1.png';
import clsRanger2 from '../art/units/cls_ranger_2.png';
import clsRanger3 from '../art/units/cls_ranger_3.png';
import clsWarlock1 from '../art/units/cls_warlock_1.png';
import clsWarlock2 from '../art/units/cls_warlock_2.png';
import clsWarlock3 from '../art/units/cls_warlock_3.png';
import clsIllusionist1 from '../art/units/cls_illusionist_1.png';
import clsIllusionist2 from '../art/units/cls_illusionist_2.png';
import clsIllusionist3 from '../art/units/cls_illusionist_3.png';
import clsGunslinger1 from '../art/units/cls_gunslinger_1.png';
import clsGunslinger2 from '../art/units/cls_gunslinger_2.png';
import clsGunslinger3 from '../art/units/cls_gunslinger_3.png';
import standKing from '../art/units/stand_king.png';
import clsTreant from '../art/units/cls_treant.png';
import clsTreant2 from '../art/units/cls_treant_2.png';
import clsTreant3 from '../art/units/cls_treant_3.png';
import devilLeader from '../art/units/devil_leader.png';
import shamanKing from '../art/units/shaman_king.png';
import lichKing from '../art/units/lich_king.png';
import oniKing from '../art/units/oni_king.png';
import golemStone from '../art/units/golem_stone.png';
import golemCrystal from '../art/units/golem_crystal.png';
import golemIron from '../art/units/golem_iron.png';
import golemMagma from '../art/units/golem_magma.png';
import golemSapphire from '../art/units/golem_sapphire.png';
import golemForge from '../art/units/golem_forge.png';
import robotDestroyer from '../art/units/robot_destroyer.png';
import robotInfantry from '../art/units/robot_infantry.png';
import robotSwordsman from '../art/units/robot_swordsman.png';
import hkGhost from '../art/units/hk_ghost.png';
// (EIDOLON-TRIAL: Nivra as the boss of her trial, cut from the owner's generated sheet by tools/eidolon-trial/cut_nivra.py)
import eidolonNivra from '../art/units/eidolon_nivra.png';
// (EIDOLON-CHAIN-3: Aurelan's, cut by tools/eidolon-trial/cut_aurelan.py)
import eidolonAurelan from '../art/units/eidolon_aurelan.png';
// (EIDOLON-CHAIN-4: Voltara's, cut by tools/eidolon-trial/cut_voltara.py)
import eidolonVoltara from '../art/units/eidolon_voltara.png';
// (EIDOLON-CHAIN-5 and 6: Gorm's and Vaelkhar's, cut by tools/eidolon-trial/cut_gorm.py and cut_vaelkhar.py)
import eidolonGorm from '../art/units/eidolon_gorm.png';
import eidolonVaelkhar from '../art/units/eidolon_vaelkhar.png';
// (SUMMON-ART: the summons' own sheets, cut by tools/summon-art/cut.py; which summon wears which is in summonArt.ts)
import summonWolf from '../art/units/summon_wolf.png';
import summonWolfWhite from '../art/units/summon_wolf_white.png';
import summonDirewolf from '../art/units/summon_direwolf.png';
import summonWraith from '../art/units/summon_wraith.png';
import summonDecoy from '../art/units/summon_decoy.png';
import summonStandard from '../art/units/summon_standard.png';
import { SUMMON_SHEETS } from './summonArt';
import heroMercenary from '../art/units/hero_mercenary.png';
import heroWolfBard from '../art/units/hero_wolf_bard.png';
import heroBeastmaster from '../art/units/hero_beastmaster.png';
import heroTimeWitch from '../art/units/hero_time_witch.png';
import heroPriestess from '../art/units/hero_priestess.png';
import heroDragoon from '../art/units/hero_dragoon.png';
import heroSage from '../art/units/hero_sage.png';
import heroDemonSwordsman from '../art/units/hero_demon_swordsman.png';
import heroBuccaneer from '../art/units/hero_buccaneer.png';
import heroDreadPirate from '../art/units/hero_dread_pirate.png';
import heroKrakenMate from '../art/units/hero_kraken_mate.png';
import heroLancer from '../art/units/hero_lancer.png';
import heroMummy from '../art/units/hero_mummy.png';
import heroJuggernaut from '../art/units/hero_juggernaut.png';
import heroTyrant from '../art/units/hero_tyrant.png';
import heroShambler from '../art/units/hero_shambler.png';
// The nine heroes that joined from the twenty (docs/notes/heroes-join.md): packed by tools/heroes-20/pack-sheets.py.
import HeroResVampireLord from '../art/units/hero_res_vampire_lord.png';
import HeroResVampireLordBack from '../art/units/hero_res_vampire_lord_back.png';
import HeroResHemomancer from '../art/units/hero_res_hemomancer.png';
import HeroResHemomancerBack from '../art/units/hero_res_hemomancer_back.png';
import HeroResNightstalker from '../art/units/hero_res_nightstalker.png';
import HeroResNightstalkerBack from '../art/units/hero_res_nightstalker_back.png';
import HeroResBloodGargoyle from '../art/units/hero_res_blood_gargoyle.png';
import HeroResBloodGargoyleBack from '../art/units/hero_res_blood_gargoyle_back.png';
import HeroResDhampir from '../art/units/hero_res_dhampir.png';
import HeroResDhampirBack from '../art/units/hero_res_dhampir_back.png';
import HeroResWarDrummer from '../art/units/hero_res_war_drummer.png';
import HeroResWarDrummerBack from '../art/units/hero_res_war_drummer_back.png';
import HeroResBellWarden from '../art/units/hero_res_bell_warden.png';
import HeroResBellWardenBack from '../art/units/hero_res_bell_warden_back.png';
import HeroResFalconer from '../art/units/hero_res_falconer.png';
import HeroResFalconerBack from '../art/units/hero_res_falconer_back.png';
import HeroResGeomancer from '../art/units/hero_res_geomancer.png';
import HeroResGeomancerBack from '../art/units/hero_res_geomancer_back.png';
// The other eleven of the twenty (docs/notes/heroes-join-2.md): packed by tools/heroes-20/pack-sheets.py.
import HeroResBanneret from '../art/units/hero_res_banneret.png';
import HeroResBanneretBack from '../art/units/hero_res_banneret_back.png';
import HeroResAstralSphinx from '../art/units/hero_res_astral_sphinx.png';
import HeroResAstralSphinxBack from '../art/units/hero_res_astral_sphinx_back.png';
import HeroResMirageDancer from '../art/units/hero_res_mirage_dancer.png';
import HeroResMirageDancerBack from '../art/units/hero_res_mirage_dancer_back.png';
import HeroResPlagueDoctor from '../art/units/hero_res_plague_doctor.png';
import HeroResPlagueDoctorBack from '../art/units/hero_res_plague_doctor_back.png';
import HeroResBombardier from '../art/units/hero_res_bombardier.png';
import HeroResBombardierBack from '../art/units/hero_res_bombardier_back.png';
import HeroResAstrologer from '../art/units/hero_res_astrologer.png';
import HeroResAstrologerBack from '../art/units/hero_res_astrologer_back.png';
import HeroResInquisitor from '../art/units/hero_res_inquisitor.png';
import HeroResInquisitorBack from '../art/units/hero_res_inquisitor_back.png';
import HeroResSeraph from '../art/units/hero_res_seraph.png';
import HeroResSeraphBack from '../art/units/hero_res_seraph_back.png';
import HeroResCorsairSurgeon from '../art/units/hero_res_corsair_surgeon.png';
import HeroResCorsairSurgeonBack from '../art/units/hero_res_corsair_surgeon_back.png';
import HeroResHarpooner from '../art/units/hero_res_harpooner.png';
import HeroResHarpoonerBack from '../art/units/hero_res_harpooner_back.png';
import HeroResSeaReaver from '../art/units/hero_res_sea_reaver.png';
import HeroResSeaReaverBack from '../art/units/hero_res_sea_reaver_back.png';
import plAlphaWerewolf from '../art/units/alpha_werewolf.png';
import plNineTails from '../art/units/nine_tails.png';
import plSummonGraveWarrior from '../art/units/summon_grave_warrior.png';
import plSummonGraveSpear from '../art/units/summon_grave_spear.png';
import plSummonGraveArcher from '../art/units/summon_grave_archer.png';
import plEliteGorrak from '../art/units/elite_gorrak.png';
import plEliteYsolde from '../art/units/elite_ysolde.png';
import plEliteCindra from '../art/units/elite_cindra.png';
import plEliteVexor from '../art/units/elite_vexor.png';
import plEliteThrum from '../art/units/elite_thrum.png';
import plEliteNyssa from '../art/units/elite_nyssa.png';
import plEliteKuro from '../art/units/elite_kuro.png';
import plEliteSilenus from '../art/units/elite_silenus.png';
import plYokaiSeer from '../art/units/yokai_seer.png';
import plEliteHollow from '../art/units/elite_hollow.png';
import plEliteBrakka from '../art/units/elite_brakka.png';
import plEliteSethra from '../art/units/elite_sethra.png';
import plEliteWarden from '../art/units/elite_warden.png';
import plYokaiWitch from '../art/units/yokai_witch.png';
// (ROUND4-WIRE: the quest guests' own front and back sheets, art-source/round4/)
import summonSentry from '../art/units/summon_sentry.png';
import guestCarter from '../art/units/guest_carter.png';
import guestCarterBack from '../art/units/guest_carter_back.png';
import guestPilgrim from '../art/units/guest_pilgrim.png';
import guestPilgrimBack from '../art/units/guest_pilgrim_back.png';
import guestBosun from '../art/units/guest_bosun.png';
import guestBosunBack from '../art/units/guest_bosun_back.png';
import guestEnvoy from '../art/units/guest_envoy.png';
import guestEnvoyBack from '../art/units/guest_envoy_back.png';
import guestPrisoner from '../art/units/guest_prisoner.png';
import guestPrisonerBack from '../art/units/guest_prisoner_back.png';
import { IDLE_MS, breath, idleFrameAt } from './calmIdleRules';

export type Anim = 'idle' | 'walk' | 'attack' | 'hurt' | 'dead';

interface Layout {
  w: number;
  h: number;
  perRow: number;
  rows: string[];
  counts: Record<string, number>;
  figure: number;
  /** Drawn facing right unless the sheet says otherwise (the forest and boss sheets face left). */
  facesRight?: boolean;
  rear?: string;
  /** Two named actions may share one physical row (the Knight's shield block). */
  aliases?: Record<string, string>;
}

const URLS: Record<string, string> = {
  summon_sentry: summonSentry,
  guest_carter: guestCarter,
  guest_carter_back: guestCarterBack,
  guest_pilgrim: guestPilgrim,
  guest_pilgrim_back: guestPilgrimBack,
  guest_bosun: guestBosun,
  guest_bosun_back: guestBosunBack,
  guest_envoy: guestEnvoy,
  guest_envoy_back: guestEnvoyBack,
  guest_prisoner: guestPrisoner,
  guest_prisoner_back: guestPrisonerBack,
  yokai_witch: plYokaiWitch,
  elite_warden: plEliteWarden,
  elite_sethra: plEliteSethra,
  elite_brakka: plEliteBrakka,
  elite_hollow: plEliteHollow,
  yokai_seer: plYokaiSeer,
  elite_silenus: plEliteSilenus,
  elite_kuro: plEliteKuro,
  elite_nyssa: plEliteNyssa,
  elite_thrum: plEliteThrum,
  elite_vexor: plEliteVexor,
  elite_cindra: plEliteCindra,
  elite_ysolde: plEliteYsolde,
  elite_gorrak: plEliteGorrak,
  summon_grave_archer: plSummonGraveArcher,
  summon_grave_spear: plSummonGraveSpear,
  summon_grave_warrior: plSummonGraveWarrior,
  nine_tails: plNineTails,
  alpha_werewolf: plAlphaWerewolf,
  ...RESONANCE_URLS,
  ...MYTHIC_URLS,
  ...AWAKENED_URLS,
  knight_1: knight,
  knight_2: knight2,
  knight_3: knight3,
  samurai_commander: commander,
  samurai,
  kunoichi,
  samurai_archer: archer,
  fire_wizard: wizard,
  skeleton_warrior: skeleton,
  skeleton_spearman: spearman,
  skeleton_archer: boneArcher,
  wolf_grey: wolfGrey,
  wolf_black: wolfBlack,
  duchess_goat: duchessGoat,
  duchess_grown: duchessGrown,
  duchess_beast: duchessBeast,
  werewolf_black: werewolfBlack,
  werewolf_red: werewolfRed,
  werewolf_white: werewolfWhite,
  minotaur_1: minotaur1,
  minotaur_2: minotaur2,
  minotaur_3: minotaur3,
  gorgon_1: gorgon1,
  gorgon_2: gorgon2,
  gorgon_3: gorgon3,
  satyr_1: satyr1,
  satyr_2: satyr2,
  satyr_3: satyr3,
  ninja_monk: ninjaMonk,
  ninja_peasant: ninjaPeasant,
  lightning_mage: lightningMage,
  wanderer_mage: wandererMage,
  kitsune: kitsune,
  karasu_tengu: karasuTengu,
  yamabushi_tengu: yamabushiTengu,
  hk_orc_grunt: orcGrunt,
  hk_orc_archer: orcArcher,
  hk_orc_brute: orcBrute,
  orc_chieftain: orcChieftain,
  bone_captain: boneCaptain,
  minotaur_champion: minotaurChampion,
  gorgon_queen: gorgonQueen,
  hk_orc_warlord: orcWarlord,
  hk_demon: demon,
  hk_demon_lord: demonLord,
  hk_imp: imp,
  hk_ogre: ogre,
  hk_ogre_horned: hornedOgre,
  forest_boss_1: forestBoss1,
  forest_boss_2: forestBoss2,
  forest_boss_3: forestBoss3,
  boar_king: boarKing,
  devil_leader: devilLeader,
  shaman_king: shamanKing,
  lich_king: lichKing,
  oni_king: oniKing,
  golem_stone: golemStone,
  golem_crystal: golemCrystal,
  golem_iron: golemIron,
  golem_magma: golemMagma,
  golem_sapphire: golemSapphire,
  golem_forge: golemForge,
  cls_paladin_1: clsPaladin1,
  cls_paladin_2: clsPaladin2,
  cls_paladin_3: clsPaladin3,
  cls_cleric_1: clsCleric1,
  cls_cleric_2: clsCleric2,
  cls_cleric_3: clsCleric3,
  cls_druid_1: clsDruid1,
  cls_druid_2: clsDruid2,
  cls_druid_3: clsDruid3,
  cls_barbarian_1: clsBarbarian1,
  cls_barbarian_2: clsBarbarian2,
  cls_barbarian_3: clsBarbarian3,
  cls_ranger_1: clsRanger1,
  cls_ranger_2: clsRanger2,
  cls_ranger_3: clsRanger3,
  cls_warlock_1: clsWarlock1,
  cls_warlock_2: clsWarlock2,
  cls_warlock_3: clsWarlock3,
  cls_illusionist_1: clsIllusionist1,
  cls_illusionist_2: clsIllusionist2,
  cls_illusionist_3: clsIllusionist3,
  cls_gunslinger_1: clsGunslinger1,
  cls_gunslinger_2: clsGunslinger2,
  cls_gunslinger_3: clsGunslinger3,
  stand_king: standKing,
  cls_treant: clsTreant,
  cls_treant_2: clsTreant2,
  cls_treant_3: clsTreant3,
  robot_destroyer: robotDestroyer,
  robot_infantry: robotInfantry,
  robot_swordsman: robotSwordsman,
  hk_ghost: hkGhost,
  eidolon_nivra: eidolonNivra,
  eidolon_aurelan: eidolonAurelan,
  eidolon_voltara: eidolonVoltara,
  eidolon_gorm: eidolonGorm,
  eidolon_vaelkhar: eidolonVaelkhar,
  summon_wolf: summonWolf,
  summon_wolf_white: summonWolfWhite,
  summon_direwolf: summonDirewolf,
  summon_wraith: summonWraith,
  summon_decoy: summonDecoy,
  summon_standard: summonStandard,
  hero_mercenary: heroMercenary,
  hero_wolf_bard: heroWolfBard,
  hero_beastmaster: heroBeastmaster,
  hero_time_witch: heroTimeWitch,
  hero_priestess: heroPriestess,
  hero_dragoon: heroDragoon,
  hero_sage: heroSage,
  hero_demon_swordsman: heroDemonSwordsman,
  hero_buccaneer: heroBuccaneer,
  hero_dread_pirate: heroDreadPirate,
  hero_kraken_mate: heroKrakenMate,
  hero_lancer: heroLancer,
  hero_mummy: heroMummy,
  hero_juggernaut: heroJuggernaut,
  hero_tyrant: heroTyrant,
  hero_shambler: heroShambler,
  hero_res_vampire_lord: HeroResVampireLord,
  hero_res_vampire_lord_back: HeroResVampireLordBack,
  hero_res_hemomancer: HeroResHemomancer,
  hero_res_hemomancer_back: HeroResHemomancerBack,
  hero_res_nightstalker: HeroResNightstalker,
  hero_res_nightstalker_back: HeroResNightstalkerBack,
  hero_res_blood_gargoyle: HeroResBloodGargoyle,
  hero_res_blood_gargoyle_back: HeroResBloodGargoyleBack,
  hero_res_dhampir: HeroResDhampir,
  hero_res_dhampir_back: HeroResDhampirBack,
  hero_res_war_drummer: HeroResWarDrummer,
  hero_res_war_drummer_back: HeroResWarDrummerBack,
  hero_res_bell_warden: HeroResBellWarden,
  hero_res_bell_warden_back: HeroResBellWardenBack,
  hero_res_falconer: HeroResFalconer,
  hero_res_falconer_back: HeroResFalconerBack,
  hero_res_geomancer: HeroResGeomancer,
  hero_res_geomancer_back: HeroResGeomancerBack,
  hero_res_banneret: HeroResBanneret,
  hero_res_banneret_back: HeroResBanneretBack,
  hero_res_astral_sphinx: HeroResAstralSphinx,
  hero_res_astral_sphinx_back: HeroResAstralSphinxBack,
  hero_res_mirage_dancer: HeroResMirageDancer,
  hero_res_mirage_dancer_back: HeroResMirageDancerBack,
  hero_res_plague_doctor: HeroResPlagueDoctor,
  hero_res_plague_doctor_back: HeroResPlagueDoctorBack,
  hero_res_bombardier: HeroResBombardier,
  hero_res_bombardier_back: HeroResBombardierBack,
  hero_res_astrologer: HeroResAstrologer,
  hero_res_astrologer_back: HeroResAstrologerBack,
  hero_res_inquisitor: HeroResInquisitor,
  hero_res_inquisitor_back: HeroResInquisitorBack,
  hero_res_seraph: HeroResSeraph,
  hero_res_seraph_back: HeroResSeraphBack,
  hero_res_corsair_surgeon: HeroResCorsairSurgeon,
  hero_res_corsair_surgeon_back: HeroResCorsairSurgeonBack,
  hero_res_harpooner: HeroResHarpooner,
  hero_res_harpooner_back: HeroResHarpoonerBack,
  hero_res_sea_reaver: HeroResSeaReaver,
  hero_res_sea_reaver_back: HeroResSeaReaverBack,
};

const LAYOUT: Record<string, Layout> = { ...layout, ...awakened.layouts };
const frames = new Map<string, Texture[]>();
const images = new Map<string, HTMLImageElement>();
const attackTweens = new WeakMap<Texture, Texture>();
/** PIXEL-MOTION: the fuller attacks by the row they belong to (the board's drawing only). */
const swings = new WeakMap<Texture[], { strip: SwingStrip; cells: Texture[] }>();
/** A strip's cells as textures of the sheet's own cel: each lies where it was cut (`trim`), so the feet, size and anchor are the cel's. */
function cellsOf(img: HTMLImageElement, box: CellBox, n: number, l: Layout, like: Texture): Texture[] {
  const source = Texture.from(img).source;
  source.scaleMode = like.source.scaleMode;
  return Array.from({ length: n }, (_, i) => new Texture({ source, frame: new Rectangle(i * box.w, 0, box.w, box.h), orig: new Rectangle(0, 0, l.w, l.h), trim: new Rectangle(box.x, box.y, box.w, box.h) }));
}
/** A fighter's sheets for the graphics card, by name: each sheet's own, with its fuller strips, so no first swing waits for its picture. */
export function boardSources(sheets: Iterable<string>): Map<string, TextureSource> {
  const out = new Map<string, TextureSource>();
  for (const sh of sheets) {
    out.set(sh, framesOf(sh, 'idle')[0].source);
    const swing = swings.get(framesOf(sh, 'attack'));
    if (swing) out.set(`${sh}:swing`, swing.cells[0].source);
  }
  return out;
}
const loading = new Map<string, Promise<void>>();

/** Decode a sheet only when needed; repeated requests share one load. */
function loadSheet(id: string): Promise<void> {
  if (images.has(id)) return Promise.resolve();
  const pending = loading.get(id);
  if (pending) return pending;
  const task = (async () => {
    const transitionUrls = attackInbetweenUrls[id];
    // (PIXEL-MOTION: a fuller attack that will not load leaves the fighter drawn as before)
    const swing = SWINGS[id];
    const swingImg = swing ? loadImage(swing.url).catch(() => undefined) : undefined;
    const primary = transitionUrls?.attack ? loadImage(transitionUrls.attack) : undefined;
    const alternate = transitionUrls?.attack2 === transitionUrls?.attack ? primary
      : transitionUrls?.attack2 ? loadImage(transitionUrls.attack2) : undefined;
    // (FOE-HIRES-WIRE: a foe whose sheet was painted again at twice the pixel density draws its frames on the board from that picture, at a
    // resolution of two, so every frame, size and box keeps the old sheet's units and the foe stands as large as before, sharper. The page's
    // own picture (`images`: the codex, the cards, the party line) stays the old sheet. A painting that will not load leaves the old sheet)
    const cells = FOE_HIRES[id];
    const hires = cells ? FOE_HIRES_URLS[id] : DUCHESS_BIG[id];
    // (IPHONE-MEMORY: not on a device short of memory: the 1x sheet, a quarter of the memory)
    const hiresUrl = hires && hiresFoes(memoryLow()) ? hires : undefined;
    const [img, basicDrawing, alternateDrawing, big] = await Promise.all([loadImage(URLS[id]), primary, alternate, hiresUrl ? loadImage(hiresUrl).catch(() => undefined) : undefined]);
    // (COSMETICS: Duchess's battle sheet in the costume she wears, `redressDuchess` when it changes)
    const base = big ? new Texture({ source: new ImageSource({ resource: big, resolution: FOE_HIRES_DENSITY }) }) : Texture.from(id === DUCHESS_SHEET ? await dressBattle(img) : img);
    const l = LAYOUT[id];
    l.rows.forEach((row, r) => {
      const list: Texture[] = [];
      for (let i = 0; i < l.counts[row]; i++) {
        const [cx, cy] = big && cells ? hiresCel(cells, row, i) : [i % l.perRow, r + Math.floor(i / l.perRow)];
        list.push(new Texture({ source: base.source, frame: new Rectangle(cx * l.w, cy * l.h, l.w, l.h) }));
      }
      frames.set(`${id}:${row}`, list);
    });
    for (const [alias, row] of Object.entries(l.aliases ?? {})) frames.set(`${id}:${alias}`, frames.get(`${id}:${row}`)!);
    for (const [row, drawing] of [['attack', basicDrawing], ['attack2', alternateDrawing]] as const) {
      if (!drawing) continue;
      const keys = frames.get(`${id}:${row}`)!;
      const source = Texture.from(drawing).source;
      source.scaleMode = base.source.scaleMode;
      // The strip holds the wind-up and follow-through transitions, in playback order.
      for (const [cell, frame] of [0, keys.length - 2].entries()) {
        const texture = new Texture({ source, frame: new Rectangle(cell * l.w, 0, l.w, l.h) });
        attackTweens.set(keys[frame], texture);
      }
    }
    const swingDrawing = await swingImg;
    const attack = frames.get(`${id}:attack`)!;
    if (swing && swingDrawing) swings.set(attack, { strip: swing, cells: cellsOf(swingDrawing, swing, swing.before + swing.after + (swing.key < 0 ? 1 : 0), l, attack[0]) });
    images.set(id, img);
    tellLanded();
  })();
  loading.set(id, task);
  void task.finally(() => loading.delete(id)).catch(() => {});
  return task;
}

const DUCHESS_SHEET = 'duchess_goat';
/** DUCHESS-EIDOLON: her paintings on the board at twice its density, laid out as their small sheets are (`tools/duchess-eidolon/pack.py`). */
const DUCHESS_BIG: Readonly<Record<string, string>> = { duchess_grown: duchessGrownBig, duchess_beast: duchessBeastBig };
/** COSMETICS: Duchess's costume changed: her battle sheet is made again (a fight already on the board keeps hers until the next). */
export function redressDuchess(): void {
  if (!images.has(DUCHESS_SHEET) || loading.has(DUCHESS_SHEET)) return;
  images.delete(DUCHESS_SHEET);
  void loadSheet(DUCHESS_SHEET);
}

/** Newly awakened equipment is decoded for owned awakened heroes and previews,
 * not the whole extra roster at startup. The service worker caches their files. */
export async function loadAwakenedSheets(kinds: readonly string[]): Promise<void> {
  const extra: Record<string, string[]> = { druid: ['hero_res_treant', 'hero_res_treant2', 'hero_res_treant3'] };
  const forms = awakened.forms as Record<string, string>;
  const ids = new Set<string>();
  for (const kind of kinds) {
    const def = UNITS[kind];
    if (!def) continue;
    for (const base of [def.sheet, ...(def.forms ?? []), ...(extra[kind] ?? [])]) {
      const id = forms[base];
      if (!id) continue;
      ids.add(id);
      if (LAYOUT[id]?.rear) ids.add(LAYOUT[id].rear!);
    }
  }
  await Promise.all([...ids].map(loadSheet));
}

/* ------------------------------------------------------------ FIX-SPEED 2: only what is needed first (docs/notes/fix-speed.md) */

/** Every sheet the game can draw a fighter from at its start (the units', their forms' and views from behind, the summons'): what
 *  `loadSheets` used to wait for whole before the first screen. Now `needSheets` waits for a screen's or a run's own, and the rest
 *  come behind (`loadBehind`). */
export function allSheets(): string[] {
  const required = new Set([...Object.values(UNITS).flatMap(def => [def.sheet, ...(def.forms ?? [])]), ...SUMMON_SHEETS]);
  for (const id of [...required]) if (LAYOUT[id]?.rear) required.add(LAYOUT[id].rear!);
  return [...required].filter(known);
}

const known = (id: string): boolean => !!URLS[id] && !!LAYOUT[id];
/** Every sheet and every ruler, waited for whole: the art labs' pages (each `lab.ts` under tools), which draw anything at once. */
export async function loadSheets(): Promise<void> {
  await Promise.all([loadRulers(), needSheets(allSheets())]);
}
/** The sheets named, with each one's view from behind, that the game has. */
const withRears = (ids: Iterable<string>): string[] => {
  const out = new Set<string>();
  for (const id of ids) {
    if (!known(id)) continue;
    out.add(id);
    const rear = LAYOUT[id].rear;
    if (rear && known(rear)) out.add(rear);
  }
  return [...out];
};

/** Whether every one of these sheets (and its view from behind) is in. */
export const sheetsIn = (ids: Iterable<string>): boolean => withRears(ids).every((id) => images.has(id));

/** Those of these sheets (with their views from behind) still to come. */
export const sheetsMissing = (ids: Iterable<string>): string[] => withRears(ids).filter((id) => !images.has(id));

const pause = (ms: number): Promise<void> => new Promise((ok) => setTimeout(ok, ms));

/** Load these sheets (and their views from behind) and settle when all are in. A sheet that fails is asked for again, `tries` times in
 *  all with a growing wait; if one still will not come the promise fails, and the caller says so (a run's card offers Try again).
 *  `progress`: how many of those that were missing have landed. */
export async function needSheets(ids: Iterable<string>, o: { tries?: number; progress?: (done: number, of: number) => void } = {}): Promise<void> {
  const todo = sheetsMissing(ids);
  let done = 0;
  o.progress?.(0, todo.length);
  await Promise.all(
    todo.map(async (id) => {
      for (let t = 0; ; t++) {
        try {
          await loadSheet(id);
          break;
        } catch (err) {
          if (t + 1 >= (o.tries ?? 3)) throw err;
          await pause(500 * 2 ** t);
        }
      }
      o.progress?.(++done, todo.length);
    }),
  );
}

/** The sheets coming behind the game, in the order asked, a few at a time; one that fails goes to the back and the queue waits a
 *  growing while (a line that dropped), so it is never given up and never hammers. */
const behind: string[] = [];
let behindRunning = 0;
let behindFails = 0;
let behindAtOnce = 3;
function pumpBehind(): void {
  while (behindRunning < behindAtOnce && behind.length) {
    const id = behind.shift()!;
    if (images.has(id)) continue;
    behindRunning++;
    loadSheet(id).then(
      () => (behindFails = 0),
      () => {
        behind.push(id);
        behindFails++;
      },
    ).finally(() => {
      behindRunning--;
      setTimeout(pumpBehind, behindFails ? Math.min(30000, 1000 * 2 ** Math.min(behindFails, 5)) : 0);
    });
  }
}
/** Queue these sheets to load behind the game (those not in or queued yet), after what is already queued, or with `first` before it. */
export function loadBehind(ids: Iterable<string>, first = false): void {
  const fresh = withRears(ids).filter((id) => !images.has(id) && (first || !behind.includes(id)));
  if (first) {
    for (const id of fresh) { const i = behind.indexOf(id); if (i >= 0) behind.splice(i, 1); }
    behind.unshift(...fresh);
  } else behind.push(...fresh);
  pumpBehind();
}
/** How many sheets load behind at once: three while the player is in the menus, none while a fight or a draw is under way (a sheet landing
 *  mid-fight cost it a frame or two; the run's own set is in before its fight, and what a screen asks for by itself still comes). */
export function behindPace(busy: boolean): void {
  behindAtOnce = busy ? 0 : 3;
  pumpBehind();
}
/** How many sheets are still to come behind. */
export const behindLeft = (): number => behind.length + behindRunning;

/** A sheet has landed: the screens that drew a place for it fill it in. One call a frame however many landed in it. */
const landers = new Set<() => void>();
let landing = false;
function tellLanded(): void {
  if (landing || !landers.size) return;
  landing = true;
  setTimeout(() => {
    landing = false;
    for (const f of [...landers]) {
      try {
        f();
      } catch {
        /* one screen's redraw must not stop the others' */
      }
    }
  }, 60);
}
/** Be told when sheets land (a screen that draws heroes or foes not all in yet); returns the way to stop being told. */
export function onSheets(f: () => void): () => void {
  landers.add(f);
  return () => void landers.delete(f);
}

/** A canvas waiting on its sheet: asked for now (ahead of the queue), and painted when it is in. */
function fillWhenIn(sheet: string, paint: () => void): void {
  if (!known(sheet)) return;
  loadBehind([sheet], true);
  void loadSheet(sheet).then(paint, () => undefined);
}

/** Load only these sheets (the Assault's bench page, `assaultBench.ts`, which draws a handful of kinds). */
export async function loadSomeSheets(ids: readonly string[]): Promise<void> {
  await Promise.all(ids.filter((id) => URLS[id] && LAYOUT[id]).map(loadSheet));
}

/** An animation's frames (idle when the sheet has no such row). */
// (FIX-SPEED 2: a sheet not in yet gives one empty frame and is asked for, ahead of the queue; the sprite reads its frames afresh each
//  frame, so it shows the moment the sheet lands. A fight is never built before its set is in (`Game.newBattle`): this is the belt that
//  keeps a fault out of the board's loop should one ever be.)
const NONE: Texture[] = [Texture.EMPTY];
/** How often a sheet's frames were asked for before it was in, and the last such sheet. */
export const sheetMisses = { n: 0, last: '' };
export const framesOf = (sheet: string, anim: Anim): Texture[] => {
  const got = frames.get(`${sheet}:${anim}`) ?? frames.get(`${sheet}:idle`);
  if (got) return got;
  if (known(sheet)) loadBehind([sheet], true);
  // (counted, for the soak: a fight that asked for a sheet not in is a fault of the gate, `tools/fix-speed/soak.mjs`)
  sheetMisses.n++;
  sheetMisses.last = sheet;
  return NONE;
};
/** Estimate the upper figure's horizontal centre without the outer weapon tips. */
function attackCentre(g: CanvasRenderingContext2D, width: number, height: number): number {
  const margin = Math.floor(width / 8);
  const top = Math.floor(height / 5);
  const columns = width - 2 * margin;
  const pixels = g.getImageData(margin, top, columns, Math.max(1, Math.floor(height * 0.55))).data;
  let total = 0;
  let weighted = 0;
  for (let i = 3; i < pixels.length; i += 4) {
    const alpha = pixels[i];
    total += alpha;
    weighted += ((i - 3) / 4 % columns + margin) * alpha;
  }
  return total ? weighted / total : width / 2;
}

/** Prefer drawn in-betweens. Other sheets ease the outgoing silhouette toward
 * the next pose with the feet held at the bottom. */
export function attackTexture(row: Texture[], progress: number, reduced: boolean, ms = 650): Texture {
  const frame = Math.max(0, Math.min(row.length - 1, Math.floor(progress * row.length)));
  const pose = row[frame];
  // (PIXEL-MOTION: a fuller attack plays its own cells round the strike key, `ms` the swing's whole length)
  const full = reduced ? undefined : swings.get(row);
  if (full) {
    const cell = swingCell(progress, ms, row.length, full.strip);
    if (cell >= 0) return full.cells[cell];
    return full.strip.key < 0 ? full.cells[full.cells.length - 1] : row[full.strip.key];
  }
  if (reduced || attackTween(progress, row.length) < 0) return pose;
  return attackTweens.get(pose) ?? easedPose(row, frame);
}

/** The eased frame between a pose and the next, made and kept (`attackTexture`). Drawing from the sheet decodes its whole picture there and
 *  then if the browser has let it go: some 60 ms of a slow phone, so it is made ahead (`easeNext`). */
function easedPose(row: Texture[], frame: number, pic?: ImageBitmap): Texture {
  const pose = row[frame];
  // (FOE-HIRES-WIRE: a frame's place is in the sheet's units; its picture may hold `res` pixels to each, as a foe painted again does)
  const res = pose.source.resolution || 1;
  const width = Math.round(pose.frame.width * res);
  const height = Math.round(pose.frame.height * res);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const g = canvas.getContext('2d', SOFT);
  if (!g) return pose;
  const draw = (texture: Texture) => {
    const { x, y } = texture.frame;
    g.drawImage(pic ?? texture.source.resource, x * res, y * res, width, height, 0, 0, width, height);
  };
  draw(pose);
  const from = attackCentre(g, width, height);
  g.clearRect(0, 0, width, height);
  draw(row[frame + 1]);
  const to = attackCentre(g, width, height);
  g.clearRect(0, 0, width, height);

  // A slight shear closes part of the gap to the next pose. Drawing only the
  // outgoing cel keeps narrow weapons and limbs from appearing twice.
  const lean = Math.max(-0.06, Math.min(0.06, (to - from) / height));
  g.imageSmoothingEnabled = false;
  g.setTransform(1, 0, -lean, 1, lean * height, 0);
  draw(pose);
  const tween = res === 1 ? Texture.from(canvas, true) : new Texture({ source: new CanvasSource({ resource: canvas, resolution: res }) });
  tween.source.scaleMode = pose.source.scaleMode;
  attackTweens.set(pose, tween);
  return tween;
}

/** SWING-READY (docs/notes/swing-ready.md): the eased frames a sheet's attacks will ask for and has not got: [row, frame]. */
function easesOwed(sheet: string): [Texture[], number][] {
  const out: [Texture[], number][] = [];
  for (const name of ['attack', 'attack2'] as const) {
    const row = frames.get(`${sheet}:${name}`);
    if (!row || swings.get(row)) continue;
    for (const f of easedFrames(row.length)) if (!attackTweens.has(row[f])) out.push([row, f]);
  }
  return out;
}
const easing = new Map<string, ImageBitmap | null | 'decoding'>();
// (a fighter's sheet handed to the graphics card has its picture in hand, decoded: its eased frames are made from it there and then)
whenHanded((sheet) => {
  for (const [row, f] of easesOwed(sheet)) easedPose(row, f);
});
/** Make the eased frames of the next of these sheets that is owed any, ahead of the fight's first swings: for a sheet on the graphics card
 *  before it was asked for its frames. Its picture is decoded apart first; one sheet at a time, so no more than one is held for it. Called on
 *  frames nobody watches closely (a still deploy, under a call's film). Answers whether anything is still owed. */
export function easeNext(sheets: readonly string[]): boolean {
  // (a picture decoded for a fighter no longer on the board is given back: the fight ended first)
  for (const [id, pic] of easing) {
    if (sheets.includes(id) || pic === 'decoding') continue;
    pic?.close();
    easing.delete(id);
  }
  for (const sheet of sheets) {
    const owed = easesOwed(sheet);
    if (!owed.length) continue;
    const pic = easing.get(sheet);
    if (pic === 'decoding') return true;
    if (pic !== undefined) {
      for (const [row, f] of owed) easedPose(row, f, pic ?? undefined);
      pic?.close();
      easing.delete(sheet);
      return true;
    }
    const own = owed[0][0][0].source.resource;
    if (!(own instanceof HTMLImageElement)) {
      for (const [row, f] of owed) easedPose(row, f);
      return true;
    }
    easing.set(sheet, 'decoding');
    void decodeApart(own).then((p) => easing.set(sheet, p));
    // (its own turn may come only after its fighter has gone: swept on the next call, or as the board is left, with no sheets named)
    return true;
  }
  return false;
}
/** For the tools: how many eased frames these sheets are still owed. */
export const easesLeft = (sheets: Iterable<string>): number => [...sheets].reduce((n, s) => n + easesOwed(s).length, 0);

/** Whether a sheet's figures face right as drawn (so a mirror is needed to face left). */
export const facesRightOf = (sheet: string) => LAYOUT[sheet].facesRight !== false;
/** How tall the figure stands in the frame, in the sheet's pixels. */
export const figureOf = (sheet: string) => LAYOUT[sheet].figure;
/** Whether a sheet is known (and so can be drawn): a kit's borrowed look is checked before it is used. */
export const hasSheet = (sheet: string): boolean => !!LAYOUT[sheet] && images.has(sheet);

/** A sheet's picture and layout, for the menus that draw frames straight onto a canvas (null until the sheets are loaded). */
export function sheetInfo(sheet: string): { img: HTMLImageElement; w: number; h: number; perRow: number; rows: string[]; counts: Record<string, number>; figure: number; facesRight: boolean } | null {
  const img = images.get(sheet);
  const l = LAYOUT[sheet];
  return img && l ? { img, w: l.w, h: l.h, perRow: l.perRow, rows: l.rows, counts: l.counts, figure: l.figure, facesRight: l.facesRight !== false } : null;
}

/** The figure's height as a share of its sheet's cell (the rest is the room over its head), for laying effects round a `sprite`. */
export const figureShare = (sheet: string): number => (LAYOUT[sheet] ? LAYOUT[sheet].figure / LAYOUT[sheet].h : 0.8);

/** A small portrait of a fighter for the bench: its first idle frame, cropped to the figure, on a canvas. */
export function portrait(sheet: string, size: number, grade = 1): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  paintPortrait(c, sheet, size, grade);
  // (FIX-SPEED 2: a sheet not in yet: the canvas keeps its size, empty, and is painted when the sheet lands)
  if (!images.has(sheet)) fillWhenIn(sheet, () => paintPortrait(c, sheet, size, grade));
  return c;
}
function paintPortrait(c: HTMLCanvasElement, sheet: string, size: number, grade: number): void {
  const img = images.get(sheet);
  const l = LAYOUT[sheet];
  if (!img) return;
  const g = c.getContext('2d', SOFT)!;
  g.imageSmoothingEnabled = false;
  const idle = l.rows.indexOf('idle');
  // (the top of the figure down to its feet, a square around the middle)
  let side = Math.min(l.figure + 6, l.h);
  let mid = l.w / 2;
  // (a long, low figure, a Werewolf say, is wider than it is tall, and would be cut at the sides: the square grows to take
  //  it in and centres on it. A wide weapon's sweep is not the figure: past a third wider than tall it is left cropped)
  const box = idleBounds(sheet);
  if (box && box.w + 2 > side && box.w + 2 <= Math.min(l.h, side * 1.3)) {
    side = box.w + 2;
    mid = box.x + box.w / 2;
  }
  const sx = Math.min(Math.max(0, mid - side / 2), l.w - side);
  // (a higher grade is richer in colour, and tinted gold at the top; rank 4 violet)
  if (grade > 1 && 'filter' in g) g.filter = grade > 3 ? 'saturate(1.6) contrast(1.1) hue-rotate(-8deg)' : grade > 2 ? 'saturate(1.5) contrast(1.08) sepia(0.25)' : 'saturate(1.3) contrast(1.04)';
  g.drawImage(img, sx, idle * l.h + l.h - side, side, side, 0, 0, size, size);
  g.filter = 'none';
  if (grade > 1) {
    g.globalCompositeOperation = 'source-atop';
    g.fillStyle = grade > 3 ? 'rgba(176, 106, 255, 0.2)' : grade > 2 ? 'rgba(255, 200, 70, 0.16)' : 'rgba(210, 225, 255, 0.1)';
    g.fillRect(0, 0, size, size);
  }
  g.globalCompositeOperation = 'source-over';
}

/** SUMMON-SMOOTH: resolves once a sheet's picture is decoded, off the page's own thread, so the first drawing from it does not stop
 *  the page to decode it there (a ten-stone draw built ten card faces from ten sheets never drawn before: about a second and a half of
 *  a slow phone's main thread in one frame). Resolves at once for a sheet that is not loaded or a browser that cannot be asked, and
 *  after `most` ms whatever happens, so nothing ever waits on it for long. */
export function sheetDecoded(sheet: string, most = 1200): Promise<void> {
  // (FIX-SPEED 2: a sheet not in yet is fetched first, ahead of the queue; `loadSheet` decodes it)
  if (!images.has(sheet) && known(sheet)) {
    loadBehind([sheet], true);
    return Promise.race([loadSheet(sheet).then(() => undefined, () => undefined), new Promise<void>((r) => setTimeout(r, Math.max(most, 8000)))]);
  }
  const img = images.get(sheet);
  if (!img || typeof img.decode !== 'function') return Promise.resolve();
  return Promise.race([img.decode().then(() => undefined, () => undefined), new Promise<void>((r) => setTimeout(r, most))]);
}

/** Where a sheet's idle figure really lies in its frame (the box round every pixel of every idle frame), found once. */
const bounds = new Map<string, { x: number; y: number; w: number; h: number }>();
function idleBounds(sheet: string): { x: number; y: number; w: number; h: number } | null {
  const l = LAYOUT[sheet];
  const img = images.get(sheet);
  if (!img || !l) return null;
  const known = bounds.get(sheet);
  if (known) return known;
  // (SUMMON-SMOOTH: the box is the art's own, found when the game is built (`idleBoxData.ts`), where the sheet is the one it was found
  // from. Reading every sheet's pixels back here was most of the time a ten-stone draw's cards took to come up on a slow phone.)
  const made = idleBoxOf(sheet, img.naturalWidth, img.naturalHeight, l.w, l.h);
  if (made) {
    bounds.set(sheet, made);
    return made;
  }
  const row = Math.max(0, l.rows.indexOf('idle'));
  const count = l.counts.idle ?? 1;
  const c = document.createElement('canvas');
  c.width = l.w * count;
  c.height = l.h;
  const g = c.getContext('2d', { willReadFrequently: true })!;
  g.drawImage(img, 0, row * l.h, l.w * count, l.h, 0, 0, l.w * count, l.h);
  const px = g.getImageData(0, 0, c.width, c.height).data;
  let x0 = l.w, y0 = l.h, x1 = -1, y1 = -1;
  for (let y = 0; y < l.h; y++)
    for (let x = 0; x < c.width; x++)
      if (px[(y * c.width + x) * 4 + 3] > 8) {
        const fx = x % l.w;
        x0 = Math.min(x0, fx);
        x1 = Math.max(x1, fx);
        y0 = Math.min(y0, y);
        y1 = Math.max(y1, y);
      }
  const box = x1 < 0 ? { x: 0, y: 0, w: l.w, h: l.h } : { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
  bounds.set(sheet, box);
  return box;
}

/** MENU-GLITCH: find each loaded sheet's idle box a few at a time while the page is idle, so a screen of portraits (the codex, the
 *  party) does not stop to read every figure's pixels as it opens (that held the codex's first opening for most of a second). */
export function warmPortraits(): void {
  const todo = [...images.keys()].filter((k) => LAYOUT[k] && !bounds.has(k));
  const later = (f: (d?: IdleDeadline) => void) => ('requestIdleCallback' in window ? requestIdleCallback(f, { timeout: 2000 }) : setTimeout(f, 50));
  const step = (d?: IdleDeadline): void => {
    // (RELEASE-FIXES-2: a hidden page reads no pixels: the browser still runs idle work in a hidden tab, and these reads kept a phone in
    // its pocket busy; it goes on once the page is seen again)
    if (document.hidden) {
      document.addEventListener('visibilitychange', () => later(step), { once: true });
      return;
    }
    let n = 0;
    while (todo.length && (d ? d.timeRemaining() > 4 : n++ < 3)) idleBounds(todo.pop()!);
    if (todo.length) later(step);
  };
  later(step);
}

/** HERO-FIELD 2: where a sheet's idle figure lies in its frame (the box round every pixel of every idle frame), for a page that cuts the
 *  idle frames into a strip of its own (null until the sheet is loaded). */
export const idleBox = (sheet: string): { x: number; y: number; w: number; h: number } | null => idleBounds(sheet);

/** The whole figure (weapons, wings and all, nothing cut off) of a sheet's first idle frame, at the largest whole-number
 * scale that fits `maxW` x `maxH` CSS pixels (at least once over), mirrored with `mirror`. For the boss card. */
export function wholeFigure(sheet: string, maxW: number, maxH: number, mirror = false): HTMLCanvasElement {
  const c = document.createElement('canvas');
  paintWhole(c, sheet, maxW, maxH, mirror);
  // (FIX-SPEED 2: a sheet not in yet: painted when it lands)
  if (!images.has(sheet)) fillWhenIn(sheet, () => paintWhole(c, sheet, maxW, maxH, mirror));
  return c;
}
function paintWhole(c: HTMLCanvasElement, sheet: string, maxW: number, maxH: number, mirror: boolean): void {
  const l = LAYOUT[sheet];
  const img = images.get(sheet);
  const box = idleBounds(sheet);
  if (!img || !l || !box) return;
  // (a pixel of room on each side, so the drop shadow's edge is not cut either)
  c.width = box.w + 2;
  c.height = box.h + 2;
  const g = c.getContext('2d', SOFT)!;
  g.imageSmoothingEnabled = false;
  if (mirror) g.setTransform(-1, 0, 0, 1, c.width, 0);
  g.drawImage(img, box.x, Math.max(0, l.rows.indexOf('idle')) * l.h + box.y, box.w, box.h, 1, 1, box.w, box.h);
  const n = Math.max(1, Math.min(Math.floor(maxW / c.width), Math.floor(maxH / c.height)));
  c.style.width = `${c.width * n}px`;
  c.style.height = `${c.height * n}px`;
}

/** A live sprite on a plain canvas for the menus: the idle frames of a sheet, shown one at a time by `tick`. With `whole` the sheet is drawn at that whole-number scale (crisp), else so the figure is `figurePx` tall. */
export function sprite(sheet: string, figurePx: number, whole?: number): { canvas: HTMLCanvasElement; tick(n: number): void; faceRight: boolean } {
  const c = document.createElement('canvas');
  const l = LAYOUT[sheet];
  c.width = l.w;
  c.height = l.h;
  // (scaled so the figure itself is `figurePx` tall)
  const k = whole ?? figurePx / l.figure;
  c.style.width = `${Math.round(l.w * k)}px`;
  c.style.height = `${Math.round(l.h * k)}px`;
  const g = c.getContext('2d', SOFT)!;
  g.imageSmoothingEnabled = false;
  const row = l.rows.indexOf('idle');
  const count = l.counts.idle ?? 1;
  // (CALM-IDLES: the n-th step of the idle, at the cast's one tempo: a restless idle on its steady frames, breathing about its feet)
  const tick = (n: number) => {
    // (FIX-SPEED 2: read afresh each step, so a sheet that lands after the sprite was made is drawn from then on)
    const img = images.get(sheet);
    if (!img) return;
    const ms = n * IDLE_MS;
    const f = idleFrameAt(sheet, count, ms, sheet, false);
    const br = breath(sheet, ms, sheet, false);
    g.clearRect(0, 0, l.w, l.h);
    g.setTransform(br.sx, 0, 0, br.sy, ((1 - br.sx) * l.w) / 2, (1 - br.sy) * l.h);
    g.drawImage(img, f * l.w, row * l.h, l.w, l.h, 0, 0, l.w, l.h);
    g.setTransform(1, 0, 0, 1, 0, 0);
  };
  tick(0);
  if (!images.has(sheet)) fillWhenIn(sheet, () => tick(0));
  return { canvas: c, tick, faceRight: l.facesRight !== false };
}
