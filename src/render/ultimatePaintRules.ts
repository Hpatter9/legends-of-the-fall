// Each hero's moving parts flank the existing painted skill silhouette. The lead determines
// how it travels, the two strips are the preparation and contact, the last colour is its trail.
type Motion = 'eclipse' | 'stars' | 'shelter' | 'roots' | 'rewind' | 'cut' | 'hunt' | 'cross' |
  'rush' | 'fracture' | 'flurry' | 'hook' | 'rain' | 'broadside' | 'storm' | 'volley' |
  'breath' | 'spires' | 'vortex' | 'drain' | 'ascend' | 'wings' | 'spirits' | 'anthem' | 'tide' | 'bloom';

function paint(motion: Motion, gather: string, hit: string, colour: number, width: number) {
  return { motion, gather, hit, colour, width };
}
export type UltimatePaint = ReturnType<typeof paint>;

export const HERO_PAINT: Readonly<Record<string, UltimatePaint>> = {
  vael: paint('eclipse', 'circle-of-death.ground', 'cleave.impact', 0xffac53, 232),
  astrax: paint('stars', 'astral-star.ground', 'astral-star.impact', 0x91dfff, 246),
  ilyra: paint('shelter', 'prayer.ground', 'death-ward.impact', 0xffeb87, 142),
  orrun: paint('roots', 'conjure-treant.cast', 'reincarnate.impact', 0xb2ff61, 138),
  nyxara: paint('rewind', 'time-stop.cast', 'rewind.impact', 0x91ccff, 142),
  kunoichi: paint('cut', 'blink.cast', 'sneak-attack.impact', 0xc08aff, 128),
  wizard: paint('rain', 'orbital-strike.cast', 'meteor-swarm.impact', 0xff9826, 160),
  beastmaster: paint('hunt', 'summon-beast.cast', 'pounce.impact', 0x74f7e1, 146),
  mercenary: paint('cross', 'smoke-bomb.cast', 'cleave.impact', 0xff4236, 136),
  arcBlade: paint('cut', 'thunder-step.cast', 'lightning-storm.impact', 0x70dfff, 146),
  samurai: paint('cross', 'quivering-palm.cast', 'issen.impact', 0xfff0b5, 156),
  lancer: paint('rush', 'cavalry-charge.cast', 'cavalry-charge.impact', 0x80ddff, 198),
  minotaur: paint('rush', 'gore.cast', 'gore.impact', 0xffbb42, 198),
  barbarian: paint('fracture', 'rage.stand', 'berserker-leap.impact', 0xff5929, 213),
  ninjaMonk: paint('flurry', 'quivering-palm.cast', 'flurry.impact', 0xffda60, 135),
  buccaneer: paint('hook', 'loaded-dice.cast', 'grappling-hook.impact', 0x5feadb, 148),
  archer: paint('rain', 'rapid-shot.cast', 'volley.impact', 0xffde80, 208),
  dreadPirate: paint('broadside', 'siege-mode.ground', 'cannonade.impact', 0x5affe2, 243),
  siegeBot: paint('rain', 'orbital-strike.cast', 'orbital-strike.impact', 0xff5c29, 225),
  lightningMage: paint('storm', 'storm-cloud.ground', 'storm-cloud.impact', 0x81bbff, 203),
  gunslinger: paint('volley', 'high-noon.cast', 'high-noon.impact', 0xffb231, 114),
  rifleBot: paint('volley', 'overclock.cast', 'overclock.impact', 0x55e5ff, 160),
  dragoon: paint('breath', 'dragon-dive.cast', 'dragon-breath.impact', 0xff862a, 128),
  ranger: paint('roots', 'entangle.ground', 'entangle.impact', 0xbafa47, 132),
  knight: paint('shelter', 'phalanx.ground', 'phalanx.impact', 0xffca57, 167),
  paladin: paint('wings', 'holy-nova.ground', 'holy-nova.impact', 0xffef8c, 189),
  yamabushi: paint('vortex', 'tempest.ground', 'tempest.impact', 0x6affbe, 165),
  gorgon: paint('spires', 'stone-curse.ground', 'flesh-to-stone.impact', 0xb5fa79, 109),
  juggernaut: paint('fracture', 'fissure.ground', 'fissure.impact', 0xff9739, 219),
  kraken: paint('vortex', 'tentacles.cast', 'maelstrom.impact', 0x59bcff, 185),
  mummy: paint('vortex', 'pharaoh.ground', 'pharaoh.impact', 0xffc952, 171),
  warlock: paint('drain', 'circle-of-death.ground', 'circle-of-death.impact', 0xda84ff, 172),
  tyrant: paint('bloom', 'reign-of-terror.ground', 'reign-of-terror.impact', 0xff474c, 176),
  shambler: paint('spires', 'burrow.cast', 'plague-tide.impact', 0xa6ff43, 184),
  reaper: paint('cut', 'harvest.ground', 'reap.impact', 0x64ffe7, 175),
  druid: paint('roots', 'conjure-treant.cast', 'wall-thorns.rise', 0xf9cc5b, 194),
  illusionist: paint('spires', 'mirror-image.cast', 'hall-of-mirrors.impact', 0xc19bff, 113),
  priestess: paint('ascend', 'resurrection.cast', 'mass-resurrection.impact', 0xffedb7, 149),
  werewolf: paint('eclipse', 'full-moon.cast', 'full-moon.impact', 0xb3ddff, 160),
  demonSwordsman: paint('wings', 'metamorphosis.cast', 'metamorphosis.impact', 0xff5626, 185),
  kitsune: paint('bloom', 'polymorph.cast', 'polymorph.impact', 0xff82bd, 119),
  karasu: paint('rain', 'cloud-of-daggers.ground', 'swoop.impact', 0xf44361, 210),
  timeWitch: paint('rewind', 'time-stop.cast', 'time-stop.stand', 0xec8eff, 130),
  wanderer: paint('ascend', 'panacea.ground', 'panacea.impact', 0xffdb69, 157),
  satyr: paint('anthem', 'pipes.ground', 'bacchanal.impact', 0xd7fc63, 141),
  samuraiCommander: paint('anthem', 'war-banner.ground', 'rallying-cry.impact', 0xff9726, 148),
  sage: paint('stars', 'arcane-surge.ground', 'arcane-surge.impact', 0x93ccff, 142),
  cleric: paint('spirits', 'spirit-guardians.ground', 'spirit-guardians.motes', 0xffdf73, 184),
  peasant: paint('rush', 'call-to-arms.ground', 'call-to-arms.impact', 0xffba58, 148),
  wolfBard: paint('anthem', 'bardic-notes.ground', 'battle-hymn.impact', 0x96eaff, 176),
  vampireLord: paint('eclipse', 'blood-ritual.ground', 'drain-life.impact', 0xff304b, 115),
  hemomancer: paint('drain', 'blood-pact.cast', 'blood-ritual.impact', 0xff2c65, 190),
  nightstalker: paint('hunt', 'blink.cast', 'vampire-bats.impact', 0xb285ff, 178),
  bloodGargoyle: paint('fracture', 'launch.cast', 'seismic-slam.impact', 0xff7e58, 216),
  dhampir: paint('volley', 'rapid-shot.cast', 'piercing-shot.impact', 0xe1beff, 123),
  warDrummer: paint('storm', 'sonic-drum.ground', 'sonic-drum.impact', 0x5fd3ff, 214),
  geomancer: paint('spires', 'wall-stone.rise', 'wall-stone.stand', 0xffb953, 130),
  bellWarden: paint('anthem', 'slow-field.ground', 'thunderwave.impact', 0xb384ff, 192),
  falconer: paint('hunt', 'summon-beast.cast', 'swoop.impact', 0xffde80, 220),
  banneret: paint('shelter', 'plant-standard.cast', 'war-banner.impact', 0xffa22a, 169),
  astralSphinx: paint('stars', 'astral-star.ground', 'hold-person.impact', 0xc991ff, 122),
  mirageDancer: paint('cut', 'mirage-sand.ground', 'mirage-sand.impact', 0xffcf80, 135),
  plagueDoctor: paint('bloom', 'plague-cloud.ground', 'plague-cloud.impact', 0x94ff36, 153),
  bombardier: paint('rain', 'siege-mode.ground', 'bombard.impact', 0xff7b20, 137),
  astrologer: paint('stars', 'astral-star.ground', 'ult-burst-light.impact', 0xffc760, 220),
  inquisitor: paint('ascend', 'judgement.cast', 'judgement.impact', 0xffc328, 133),
  seraph: paint('wings', 'divine-smite.cast', 'divine-smite.impact', 0xffdf7e, 237),
  corsairSurgeon: paint('bloom', 'elixir.cast', 'healing-draught.impact', 0x5dfec7, 139),
  harpooner: paint('hook', 'tentacles.cast', 'harpoon-anchor.impact', 0x53e4fc, 134),
  seaReaver: paint('tide', 'storm-surge.cast', 'tidal-wave.impact', 0x5acaff, 136),
};

export type PaintedStage = 'windup' | 'strike' | 'aftermath';

export function stageWidth(paint: UltimatePaint, stage: PaintedStage, size: number) {
  const w = stage === 'windup' ? Math.min(147, paint.width * 0.86)
    : stage === 'aftermath' ? Math.min(146, paint.width * 0.82) : paint.width;
  return w * size;
}

// Use the same outer box for the camera, lighting and the fighters seen through an effect.
export const paintBounds = (w: number) => ({ side: w * 0.79, top: w * 1.12, bottom: w * 0.34 });
