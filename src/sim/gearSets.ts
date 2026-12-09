// Gear sets: the permanent equipment's bases grouped into themed sets (SEVEN-SLOT GEAR, docs/notes/gear-runes-design.md section 2).
// The gear is gone (KEPT-RELICS 4 and 5): what is kept is which bases made each set, for a save from before seven slots moved over once as
// it loads (`gearMigrate.ts`: a hero wearing a whole old set was given a piece of it) before its gear is paid back (`gearGone.ts`).
// Pure data: no Pixi, no DOM, no randomness.

export interface GearSet {
  id: string;
  name: string;
  /** The bases in it (five to seven, one a slot). */
  pieces: readonly string[];
}

export const GEAR_SETS: readonly GearSet[] = [
  { id: 'frost', name: 'Winter Court', pieces: ['frostCirclet', 'silkenRobe', 'frostbrand', 'frostMirror', 'frostBoots', 'frostSash', 'sapphireRing'] },
  { id: 'storm', name: 'Stormcaller', pieces: ['stormHood', 'mageRobe', 'stormStaff', 'scryingOrb', 'stormBoots', 'stormGirdle', 'stormRing'] },
  { id: 'vanguard', name: 'Vanguard', pieces: ['vanguardHelm', 'plateCuirass', 'spikedMace', 'stoneIdol', 'vanguardGreaves', 'vanguardBelt', 'vanguardSignet'] },
  { id: 'radiant', name: 'Radiant Order', pieces: ['radiantHalo', 'sunforgedAegis', 'runedBlade', 'healerLyre', 'radiantSandals', 'radiantCord', 'radiantAmulet'] },
  { id: 'wyrm', name: 'Wyrmblood', pieces: ['wyrmHelm', 'dragonscaleMail', 'ashenSpear', 'wyrmShield', 'wyrmTalons', 'wyrmBelt', 'phoenixFeather'] },
  { id: 'shadow', name: 'Nightblade', pieces: ['nightCowl', 'shadowcloak', 'vampireFang', 'nightDirk', 'nightTabi', 'relicShard'] },
  { id: 'samurai', name: 'Shogun', pieces: ['shogunKabuto', 'lamellar', 'katana', 'warDrum', 'shogunObi', 'shogunSeal'] },
  { id: 'grave', name: 'Gravewalker', pieces: ['boneArmour', 'reapersScythe', 'graveTotem', 'graveBoots', 'graveChain', 'rubyRing'] },
  { id: 'arcane', name: 'Scholar of Ash', pieces: ['ashMitre', 'sageVestments', 'grimoire', 'ashSlippers', 'scholarScroll', 'ashQuill'] },
  { id: 'ember', name: 'Emberforged', pieces: ['emberRobe', 'dragonboneAxe', 'emberCenser', 'emberGirdle', 'emberAmulet'] },
  { id: 'hunter', name: "Hunter's Kit", pieces: ['seerSpectacles', 'rangerCloak', 'huntersBow', 'huntersQuiver', 'stalkerBoots'] },
  { id: 'wind', name: 'Windrunner', pieces: ['windCap', 'leatherJerkin', 'bootsOfHaste', 'windSash', 'windFeather'] },
  { id: 'tide', name: 'Tidecaller', pieces: ['tideCrown', 'tideTrident', 'shellBuckler', 'tideBoots', 'tideSash'] },
  { id: 'peak', name: 'Peakwarden', pieces: ['peakHood', 'peakAxe', 'peakCrampons', 'peakRope', 'peakCharm'] },
];

/** The set a base belongs to, if any (a base is in at most one set). */
export const SET_OF_BASE: Readonly<Record<string, GearSet>> = Object.fromEntries(GEAR_SETS.flatMap((s) => s.pieces.map((p) => [p, s] as const)));

/** How many pieces of each set these bases make (only sets with at least one). */
export function setCounts(bases: readonly string[]): Map<GearSet, number> {
  const out = new Map<GearSet, number>();
  for (const b of new Set(bases)) {
    const s = SET_OF_BASE[b];
    if (s) out.set(s, (out.get(s) ?? 0) + 1);
  }
  return out;
}
