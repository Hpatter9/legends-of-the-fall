// The item icons (DawnLike 16x16 tiles, cut one a file into `src/art/items/`): a relic's by id, a piece of gear's by slot and tier.

import whetstone from '../art/items/whetstone.png';
import banner from '../art/items/banner.png';
import hourglass from '../art/items/hourglass.png';
import war_drum from '../art/items/war_drum.png';
import lucky_coin from '../art/items/lucky_coin.png';
import phoenix from '../art/items/phoenix.png';
import iron_shield from '../art/items/iron_shield.png';
import feather_charm from '../art/items/feather_charm.png';
import hawk_eye from '../art/items/hawk_eye.png';
import swift_boots from '../art/items/swift_boots.png';
import founders_ledger from '../art/items/founders_ledger.png';
import book_of_names from '../art/items/book_of_names.png';
import unfinished_chronicle from '../art/items/unfinished_chronicle.png';
import spyglass from '../art/items/spyglass.png';
import ember_ruby from '../art/items/ember_ruby.png';
// (KEPT-RELICS 5: the two new Burning Boons' tiles, copies of the Ember's and the Gate Boss's, behind their stand-in paintings)
import bellows from '../art/items/bellows.png';
import fire_bucket from '../art/items/fire_bucket.png';
import dragon_scale from '../art/items/dragon_scale.png';
import frost_sapphire from '../art/items/frost_sapphire.png';
import winter_cloak from '../art/items/winter_cloak.png';
import holy_chalice from '../art/items/holy_chalice.png';
import saint_medal from '../art/items/saint_medal.png';
import shadow_cloak from '../art/items/shadow_cloak.png';
import viper_fang from '../art/items/viper_fang.png';
import wolf_fang from '../art/items/wolf_fang.png';
import beast_harness from '../art/items/beast_harness.png';
import sun_crown from '../art/items/sun_crown.png';
import dragon_heart from '../art/items/dragon_heart.png';
import storm_ring from '../art/items/storm_ring.png';
import void_lens from '../art/items/void_lens.png';
import thunder_horn from '../art/items/thunder_horn.png';
import glacier_step from '../art/items/glacier_step.png';
import copper_torc from '../art/items/copper_torc.png';
import tempest_ring from '../art/items/tempest_ring.png';
import granite_heart from '../art/items/granite_heart.png';
import quarry_gauntlet from '../art/items/quarry_gauntlet.png';
import moss_bell from '../art/items/moss_bell.png';
import cinder_collar from '../art/items/cinder_collar.png';
import ember_brand from '../art/items/ember_brand.png';
import ash_tooth from '../art/items/ash_tooth.png';
import dawn_chart from '../art/items/dawn_chart.png';
import wyrm_vial from '../art/items/wyrm_vial.png';
import rime_pearl from '../art/items/rime_pearl.png';
import oath_ring from '../art/items/oath_ring.png';
import coin_hoard from '../art/items/coin_hoard.png';
import gilded_ingot from '../art/items/gilded_ingot.png';
import jewel_crown from '../art/items/jewel_crown.png';
import gold_band from '../art/items/gold_band.png';
import void_shard from '../art/items/void_shard.png';
import dragon_sigil from '../art/items/dragon_sigil.png';
import doom_helm from '../art/items/doom_helm.png';
import mane_thread from '../art/items/mane_thread.png';
import weapon1 from '../art/items/weapon1.png';
import weapon2 from '../art/items/weapon2.png';
import weapon3 from '../art/items/weapon3.png';
import armour1 from '../art/items/armour1.png';
import armour2 from '../art/items/armour2.png';
import armour3 from '../art/items/armour3.png';
import charm1 from '../art/items/charm1.png';
import charm2 from '../art/items/charm2.png';
import charm3 from '../art/items/charm3.png';

const RELIC_ICONS: Record<string, string> = {
  whetstone: whetstone,
  banner: banner,
  hourglass: hourglass,
  warDrum: war_drum,
  luckyCoin: lucky_coin,
  phoenix: phoenix,
  ironShield: iron_shield,
  featherCharm: feather_charm,
  hawkEye: hawk_eye,
  swiftBoots: swift_boots,
  // (RELICS-2: placeholders cut by tools/relics/relic-icons-2.py until the painted icons come)
  scholarScroll: founders_ledger,
  bookOfNames: book_of_names,
  unfinishedChronicle: unfinished_chronicle,
  spyglass: spyglass,
  emberRuby: ember_ruby,
  dragonScale: dragon_scale,
  frostSapphire: frost_sapphire,
  winterCloak: winter_cloak,
  holyChalice: holy_chalice,
  saintMedal: saint_medal,
  shadowCloak: shadow_cloak,
  viperFang: viper_fang,
  wolfFang: wolf_fang,
  beastHarness: beast_harness,
  sunCrown: sun_crown,
  dragonHeart: dragon_heart,
  stormRing: storm_ring,
  voidLens: void_lens,
  // (RELICS-3: the Eidolons' relics wear the old relic-set tiles until the painted icons come; the two merged pieces' tiles are retired)
  cinderCollar: cinder_collar,
  ashTooth: ash_tooth,
  emberBrand: ember_brand,
  rimePearl: rime_pearl,
  wyrmVial: wyrm_vial,
  glacierStep: glacier_step,
  maneThread: mane_thread,
  dawnChart: dawn_chart,
  oathRing: oath_ring,
  thunderHorn: thunder_horn,
  copperTorc: copper_torc,
  tempestRing: tempest_ring,
  graniteHeart: granite_heart,
  quarryGauntlet: quarry_gauntlet,
  mossBell: moss_bell,
  voidShard: void_shard,
  dragonSigil: dragon_sigil,
  doomHelm: doom_helm,
  coinHoard: coin_hoard,
  gildedIngot: gilded_ingot,
  jewelCrown: jewel_crown,
  goldBand: gold_band,
  bellows,
  fireBucket: fire_bucket,
};
const GEAR_ICONS: Record<string, readonly string[]> = {
  weapon: [weapon1, weapon2, weapon3],
  armour: [armour1, armour2, armour3],
  charm: [charm1, charm2, charm3],
};

// (INT-341: the painted relic icons, src/art/relics/<id>.webp cut by tools/relics/import-relic-icons.py, loaded by URL and kept for offline play by
// build.mjs; a relic without a painting keeps its old tile above)
// (KEPT-RELICS 5: the Bellows and the Bucket are stand-ins, recoloured from the Hourglass and the Cup, until their paintings come:
// docs/notes/kept-relics-5-art-prompts.md)
const PAINTED_RELICS = new Set<string>(['ashTooth', 'banner', 'beastHarness', 'bellows', 'fireBucket', 'bookOfNames', 'cinderCollar', 'copperTorc', 'dawnChart', 'doomHelm', 'dragonHeart', 'dragonScale', 'dragonSigil', 'emberBrand', 'emberRuby', 'featherCharm', 'frostSapphire', 'gildedIngot', 'glacierStep', 'graniteHeart', 'hawkEye', 'holyChalice', 'hourglass', 'ironShield', 'jewelCrown', 'luckyCoin', 'maneThread', 'mossBell', 'oathRing', 'phoenix', 'quarryGauntlet', 'rimePearl', 'saintMedal', 'scholarScroll', 'shadowCloak', 'spyglass', 'stormRing', 'sunCrown', 'swiftBoots', 'tempestRing', 'thunderHorn', 'unfinishedChronicle', 'viperFang', 'voidLens', 'voidShard', 'warDrum', 'whetstone', 'winterCloak', 'wolfFang', 'wyrmVial']);
const PAINTED_PREFIX = 'relics/';

export const relicIcon = (id: string): string => (PAINTED_RELICS.has(id) ? `${PAINTED_PREFIX}${id}.webp` : RELIC_ICONS[id] ?? '');
/** Whether an icon's source is a painting (drawn smooth) and not one of the 16 x 16 tiles (drawn crisp). */
export const isPainted = (src: string): boolean => src.startsWith(PAINTED_PREFIX);
export const gearIcon = (slot: string, tier: number): string => GEAR_ICONS[slot]?.[Math.max(1, Math.min(3, tier)) - 1] ?? '';

/** A pixel-art icon as an <img> (drawn crisp, enlarged by the page's CSS). */
export function iconImg(src: string, label: string): HTMLImageElement {
  const img = document.createElement('img');
  img.src = src;
  img.alt = label;
  img.className = isPainted(src) ? 'icon painted' : 'icon';
  img.draggable = false;
  return img;
}
