// The fighters: the heroes and the skeleton band they meet. Times are in milliseconds; `range` is in tiles
// (Manhattan). A unit with `shot` fires from afar (its range grows on high ground); the rest strike in melee, and can
// only reach a foe no more than their `jump` above or below them.

import { GREAT, SEVENTH } from './seventh';
import { ELITE_FOES } from './eliteFoes';
import { FOES } from './foes';
import { MYTHIC_KINDS } from './mythicRules';

export type Side = 'hero' | 'foe';
export type Shot = 'arrow' | 'bone' | 'fire' | 'bolt' | 'holy' | 'leaf' | 'curse' | 'bullet';

export interface UnitDef {
  id: string;
  name: string;
  side: Side;
  /** The sprite sheet (`src/art/units/<sheet>.png`). */
  sheet: string;
  /** How big the sheet's frames are drawn on the board. */
  scale: number;
  hp: number;
  atk: number;
  def: number;
  range: number;
  /** Time for one step on level ground (a climb takes longer, by the step's cost). */
  moveMs: number;
  /** Time between blows. */
  atkMs: number;
  /** How many steps up or down it can climb in one tile. */
  jump: number;
  shot?: Shot;
  /** Its blow also lands, at `SPLASH_SHARE`, on the target's foes next to it. */
  splash?: boolean;
  /** Flies: climbs any height and pays no extra time for it. */
  flies?: boolean;
  /** Extra shot reach per step of height above the target (default 0.7). */
  heightReach?: number;
  /** One line for the bench card. */
  role: string;
  /** A hero's sheet at each grade (1 to 3), where the packs have an evolved look; unset grades use `sheet`. */
  forms?: readonly string[];
  /** A fighter a skill calls up (a treant, a decoy): it fights for its side but isn't one of the placed heroes. */
  summon?: boolean;
  /** It stands where it is put and never walks (a planted standard). */
  still?: boolean;
}

/** The sheet a hero is drawn from at a grade (1 to 4; grade 4 keeps the last form the packs have). */
export const formOf = (def: UnitDef, grade = 1): string => def.forms?.[Math.min(grade, def.forms.length) - 1] ?? def.sheet;

/** The share of a splash blow that lands on each tile beside the target. */
export const SPLASH_SHARE = 0.5;

export const UNITS: Record<string, UnitDef> = {
  ...FOES,
  vael: { id: 'vael', name: 'Eclipse Sovereign', side: 'hero', sheet: 'mythic_vael', scale: 0.625, hp: 370, atk: 37, def: 11, range: 1, moveMs: 670, atkMs: 1150, jump: 2, role: 'Mythic commander: builds an eclipse, sunders armour and shields the squad' },
  astrax: { id: 'astrax', name: 'Last Star', side: 'hero', sheet: 'mythic_astrax', scale: 0.535714, hp: 340, atk: 43, def: 7, range: 4, moveMs: 850, atkMs: 1900, jump: 9, flies: true, shot: 'fire', splash: true, role: 'Mythic dragon: consumes shields and burns clustered foes with starfire' },
  ilyra: { id: 'ilyra', name: 'Unburied Saint', side: 'hero', sheet: 'mythic_ilyra', scale: 0.625, hp: 330, atk: 31, def: 9, range: 2, moveMs: 640, atkMs: 1100, jump: 2, role: 'Mythic healer: earns mercy through combat and denies death once a battle' },
  orrun: { id: 'orrun', name: 'Worldroot', side: 'hero', sheet: 'mythic_orrun', scale: 0.535714, hp: 530, atk: 26, def: 14, range: 1, moveMs: 1100, atkMs: 1600, jump: 2, role: 'Mythic guardian: roots a sanctuary, stores wounds and shelters the squad' },
  nyxara: { id: 'nyxara', name: 'Fateweaver', side: 'hero', sheet: 'mythic_nyxara', scale: 0.625, hp: 250, atk: 29, def: 5, range: 4, moveMs: 660, atkMs: 1500, jump: 3, shot: 'curse', role: 'Mythic tactician: steals tomorrow and rewrites allies’ health and positions' },
  ...ELITE_FOES,
  // (MAP-SENSE: the Knight's health 300 to 291, 3%, as the ground gathered into bodies suited him on the highlands, docs/notes/map-sense.md)
  knight: { id: 'knight', name: 'Knight', side: 'hero', sheet: 'hero_soldier', scale: 0.521, hp: 291, atk: 11, def: 10, range: 1, moveMs: 760, atkMs: 1100, jump: 2, role: 'A wall of a man: draws the foes and bashes them back' },
  samurai: { id: 'samurai', name: 'Samurai', side: 'hero', sheet: 'hero_res_samurai', scale: 0.520833, hp: 210, atk: 28, def: 6, range: 1, moveMs: 600, atkMs: 1000, jump: 2, role: 'A duellist: dashes through a line, parries and answers', forms: ['hero_res_samurai', 'hero_res_samurai', 'hero_res_samurai'] },
  kunoichi: { id: 'kunoichi', name: 'Kunoichi', side: 'hero', sheet: 'hero_res_kunoichi', scale: 0.4375, hp: 184, atk: 19, def: 5, range: 1, moveMs: 420, atkMs: 550, jump: 4, role: 'Blinks behind the weak, vanishes in smoke' },
  archer: { id: 'archer', name: 'Archer', side: 'hero', sheet: 'hero_samurai_archer', scale: 0.58, hp: 180, atk: 29, def: 3, range: 4, moveMs: 650, atkMs: 1300, jump: 2, shot: 'arrow', heightReach: 1.4, role: 'A sniper: volleys from the heights, pins the far ones' },
  wizard: { id: 'wizard', name: 'Fire Wizard', side: 'hero', sheet: 'hero_res_wizard', scale: 0.520833, hp: 149, atk: 35, def: 2, range: 3, moveMs: 700, atkMs: 1700, jump: 2, shot: 'fire', splash: true, role: 'A pyromancer: fire that runs from foe to foe' },

  ninjaMonk: { id: 'ninjaMonk', name: 'Ninja Monk', side: 'hero', sheet: 'hero_res_ninja_monk', scale: 0.4375, hp: 250, atk: 16, def: 6, range: 1, moveMs: 480, atkMs: 650, jump: 4, role: 'A combo striker: builds his flow on one foe, then spends it' },
  peasant: { id: 'peasant', name: 'Peasant', side: 'hero', sheet: 'hero_res_peasant', scale: 0.4375, hp: 321, atk: 17, def: 6, range: 2, moveMs: 650, atkMs: 1100, jump: 2, role: 'Formation militia: closes ranks and braces pikes' },
  lightningMage: { id: 'lightningMage', name: 'Lightning Mage', side: 'hero', sheet: 'hero_res_lightning_mage', scale: 0.4375, hp: 166, atk: 37, def: 2, range: 3, moveMs: 700, atkMs: 1500, jump: 2, shot: 'bolt', role: 'A storm marker: lightning that marks, then sets the marks off' },
  wanderer: { id: 'wanderer', name: 'Wanderer', side: 'hero', sheet: 'hero_res_wanderer', scale: 0.4375, hp: 141, atk: 15, def: 3, range: 3, moveMs: 700, atkMs: 1500, jump: 2, shot: 'fire', role: 'An alchemist: draughts for friends, firebrew for foes' },
  kitsune: { id: 'kitsune', name: 'Kitsune', side: 'hero', sheet: 'hero_res_kitsune', scale: 0.4375, hp: 182, atk: 20, def: 5, range: 1, moveMs: 480, atkMs: 800, jump: 3, role: 'A shapeshifter: charms a foe, or wears its shape' },
  karasu: { id: 'karasu', name: 'Karasu Tengu', side: 'hero', sheet: 'hero_res_karasu', scale: 0.4375, hp: 194, atk: 30, def: 4, range: 1, moveMs: 420, atkMs: 900, jump: 9, flies: true, role: 'A thief: dives on the back line and robs it' },
  yamabushi: { id: 'yamabushi', name: 'Yamabushi Tengu', side: 'hero', sheet: 'hero_res_yamabushi', scale: 0.625, hp: 275, atk: 17, def: 9, range: 1, moveMs: 760, atkMs: 1200, jump: 2, role: 'A reflector: wind that shoves foes and turns arrows' },
  werewolf: { id: 'werewolf', name: 'Werewolf', side: 'hero', sheet: 'hero_res_werewolf', scale: 0.625, hp: 210, atk: 24, def: 5, range: 1, moveMs: 340, atkMs: 800, jump: 3, role: 'A shapeshifter: a hunting wolf and a great brute', forms: ['hero_res_werewolf', 'hero_res_werewolf', 'hero_res_werewolf_brute'] },
  minotaur: { id: 'minotaur', name: 'Minotaur', side: 'hero', sheet: 'hero_res_minotaur', scale: 0.625, hp: 300, atk: 22, def: 9, range: 1, moveMs: 800, atkMs: 1300, jump: 2, role: 'A bulldozer: slams foes into walls and each other', forms: ['hero_res_minotaur', 'hero_res_minotaur', 'hero_res_minotaur'] },
  satyr: { id: 'satyr', name: 'Satyr', side: 'hero', sheet: 'hero_res_satyr', scale: 0.520833, hp: 254, atk: 24, def: 5, range: 1, moveMs: 560, atkMs: 1000, jump: 3, role: 'A lure: pipes that hasten friends and gather foes', forms: ['hero_res_satyr', 'hero_res_satyr', 'hero_res_satyr'] },
  gorgon: { id: 'gorgon', name: 'Gorgon', side: 'hero', sheet: 'hero_res_gorgon', scale: 0.520833, hp: 226, atk: 27, def: 4, range: 4, moveMs: 700, atkMs: 1500, jump: 2, shot: 'bolt', role: 'A petrifier: stone foes that stay as statues', forms: ['hero_res_gorgon', 'hero_res_gorgon', 'hero_res_gorgon'] },
  samuraiCommander: { id: 'samuraiCommander', name: 'Samurai Commander', side: 'hero', sheet: 'hero_res_samurai_commander', scale: 0.625, hp: 240, atk: 24, def: 8, range: 1, moveMs: 640, atkMs: 1050, jump: 2, role: 'A banner-bearer: plants a standard that must be knocked down' },

  paladin: { id: 'paladin', name: 'Paladin', side: 'hero', sheet: 'hero_res_paladin', scale: 0.520833, hp: 273, atk: 13, def: 8, range: 1, moveMs: 760, atkMs: 1100, jump: 2, role: 'A martyr: takes his friends\' wounds on himself', forms: ['hero_res_paladin', 'hero_res_paladin', 'hero_res_paladin'] },
  cleric: { id: 'cleric', name: 'Cleric', side: 'hero', sheet: 'hero_res_cleric', scale: 0.520833, hp: 220, atk: 13, def: 4, range: 2, moveMs: 700, atkMs: 1200, jump: 2, role: 'A battle priest: her bolts heal', forms: ['hero_res_cleric', 'hero_res_cleric', 'hero_res_cleric'] },
  druid: { id: 'druid', name: 'Druid', side: 'hero', sheet: 'hero_res_druid', scale: 0.520833, hp: 214, atk: 19, def: 3, range: 3, moveMs: 700, atkMs: 1500, jump: 2, shot: 'leaf', role: 'A shapeshifter: calls a treant, or becomes one', forms: ['hero_res_druid', 'hero_res_druid', 'hero_res_druid'] },
  barbarian: { id: 'barbarian', name: 'Barbarian', side: 'hero', sheet: 'hero_res_barbarian', scale: 0.625, hp: 240, atk: 21, def: 3, range: 1, moveMs: 600, atkMs: 1000, jump: 2, role: 'A berserker: stronger the more he bleeds', forms: ['hero_res_barbarian', 'hero_res_barbarian', 'hero_res_barbarian'] },
  ranger: { id: 'ranger', name: 'Ranger', side: 'hero', sheet: 'hero_res_ranger', scale: 0.520833, hp: 165, atk: 27, def: 3, range: 5, moveMs: 650, atkMs: 1400, jump: 2, shot: 'arrow', role: 'A trapper: snares and fields of caltrops', forms: ['hero_res_ranger', 'hero_res_ranger', 'hero_res_ranger'] },
  warlock: { id: 'warlock', name: 'Warlock', side: 'hero', sheet: 'hero_res_warlock', scale: 0.520833, hp: 172, atk: 27, def: 2, range: 3, moveMs: 700, atkMs: 1500, jump: 2, shot: 'curse', role: 'A leech: drinks his foes and feeds his friends', forms: ['hero_res_warlock', 'hero_res_warlock', 'hero_res_warlock'] },
  illusionist: { id: 'illusionist', name: 'Illusionist', side: 'hero', sheet: 'hero_res_illusionist', scale: 0.520833, hp: 172, atk: 18, def: 4, range: 1, moveMs: 480, atkMs: 750, jump: 3, role: 'A trickster: decoys, and friends swapped out of danger', forms: ['hero_res_illusionist', 'hero_res_illusionist', 'hero_res_illusionist'] },
  gunslinger: { id: 'gunslinger', name: 'Gunslinger', side: 'hero', sheet: 'hero_res_gunslinger', scale: 0.520833, hp: 135, atk: 40, def: 2, range: 6, moveMs: 700, atkMs: 2400, jump: 2, shot: 'bullet', heightReach: 0.7, role: 'A quick-draw: slugs through a line, or three fast shots', forms: ['hero_res_gunslinger', 'hero_res_gunslinger', 'hero_res_gunslinger'] },

  // the second wave of heroes (docs/notes/more-heroes.md)
  shambler: { id: 'shambler', name: 'Shambler', side: 'hero', sheet: 'hero_res_shambler', scale: 0.520833, hp: 310, atk: 16, def: 4, range: 1, moveMs: 900, atkMs: 1100, jump: 2, role: 'A corpse-eater: rots his foes and eats the fallen' },
  rifleBot: { id: 'rifleBot', name: 'Rifle Bot', side: 'hero', sheet: 'hero_res_rifle_bot', scale: 0.520833, hp: 154, atk: 27, def: 3, range: 4, moveMs: 700, atkMs: 1300, jump: 2, shot: 'bullet', role: 'A suppressor: bursts, and a lane of fire' },
  mercenary: { id: 'mercenary', name: 'Mercenary', side: 'hero', sheet: 'hero_res_mercenary', scale: 0.520833, hp: 206, atk: 23, def: 5, range: 1, moveMs: 520, atkMs: 800, jump: 3, role: 'A bounty hunter: marks the strongest and is paid for it' },
  mummy: { id: 'mummy', name: 'Mummy', side: 'hero', sheet: 'hero_res_mummy', scale: 0.520833, hp: 315, atk: 19, def: 7, range: 1, moveMs: 800, atkMs: 1200, jump: 2, role: 'A puppeteer: binds a foe and walks it into its friends', },
  buccaneer: { id: 'buccaneer', name: 'Buccaneer', side: 'hero', sheet: 'hero_res_buccaneer', scale: 0.520833, hp: 207, atk: 24, def: 5, range: 1, moveMs: 560, atkMs: 850, jump: 3, role: 'A gambler: hooks, and the dice' },

  wolfBard: { id: 'wolfBard', name: 'Wolf Bard', side: 'hero', sheet: 'hero_res_wolf_bard', scale: 0.520833, hp: 247, atk: 22, def: 3, range: 3, moveMs: 700, atkMs: 1500, jump: 2, shot: 'holy', role: 'A songweaver: a standing song he switches' },
  beastmaster: { id: 'beastmaster', name: 'Beastmaster', side: 'hero', sheet: 'hero_res_beastmaster', scale: 0.520833, hp: 182, atk: 16, def: 4, range: 1, moveMs: 620, atkMs: 900, jump: 2, role: 'A summoner: calls the pack and sets it on a foe' },
  kraken: { id: 'kraken', name: 'Kraken Mate', side: 'hero', sheet: 'hero_res_kraken', scale: 0.625, hp: 297, atk: 19, def: 6, range: 1, moveMs: 700, atkMs: 1100, jump: 2, role: 'A tide-caller: drags foes in and breaks a wave over them' },
  lancer: { id: 'lancer', name: 'Lancer', side: 'hero', sheet: 'hero_res_lancer', scale: 0.625, hp: 209, atk: 22, def: 5, range: 1, moveMs: 380, atkMs: 900, jump: 3, role: 'Momentum cavalry: hits harder the further he rides' }, // (STATS batch 4, the owner's answer: attack 24 to 22; in plate and sure of hand from level 1 he stood above the roster's band, and his kit's knobs did not reach it)
  reaper: { id: 'reaper', name: 'Reaper', side: 'hero', sheet: 'hero_res_reaper', scale: 0.520833, hp: 168, atk: 26, def: 3, range: 1, moveMs: 420, atkMs: 800, jump: 9, flies: true, role: 'A soul harvester: the foes he reaps rise for him' },

  timeWitch: { id: 'timeWitch', name: 'Time Witch', side: 'hero', sheet: 'hero_res_time_witch', scale: 0.520833, hp: 188, atk: 28, def: 2, range: 3, moveMs: 700, atkMs: 1500, jump: 2, shot: 'bolt', role: 'A time-bender: hastes, slows, and turns a friend\'s clock back' },
  arcBlade: { id: 'arcBlade', name: 'Arc Blade', side: 'hero', sheet: 'hero_res_arc_blade', scale: 0.520833, hp: 205, atk: 24, def: 4, range: 1, moveMs: 400, atkMs: 750, jump: 3, role: 'A capacitor: stores the blows he takes and lets them go' },
  dreadPirate: { id: 'dreadPirate', name: 'Dread Pirate', side: 'hero', sheet: 'hero_res_dread_pirate', scale: 0.520833, hp: 263, atk: 21, def: 7, range: 1, moveMs: 780, atkMs: 1200, jump: 2, role: 'A bomber: kegs that set off the field\'s powder barrels' },
  siegeBot: { id: 'siegeBot', name: 'Siege Bot', side: 'hero', sheet: 'hero_res_siege_bot', scale: 0.625, hp: 200, atk: 33, def: 6, range: 5, moveMs: 900, atkMs: 2200, jump: 2, shot: 'bullet', heightReach: 0.7, role: 'A stance turret: anchors into siege mode' },

  priestess: { id: 'priestess', name: 'High Priestess', side: 'hero', sheet: 'hero_res_priestess', scale: 0.520833, hp: 209, atk: 17, def: 5, range: 3, moveMs: 700, atkMs: 1400, jump: 2, shot: 'holy', role: 'A resurrector: mends the worst hurt and watches the dying' },
  dragoon: { id: 'dragoon', name: 'Queen Dragoon', side: 'hero', sheet: 'hero_res_dragoon', scale: 0.625, hp: 220, atk: 24, def: 6, range: 1, moveMs: 420, atkMs: 900, jump: 9, flies: true, role: 'A dragoon: breathes fire and jumps' },
  juggernaut: { id: 'juggernaut', name: 'Juggernaut', side: 'hero', sheet: 'hero_res_juggernaut', scale: 0.625, hp: 350, atk: 19, def: 9, range: 1, moveMs: 950, atkMs: 1500, jump: 1, role: 'A terrain shaper: quakes, and walls out of the ground' },

  sage: { id: 'sage', name: 'Great Sage', side: 'hero', sheet: 'hero_res_sage', scale: 0.520833, hp: 204, atk: 29, def: 3, range: 4, moveMs: 700, atkMs: 1600, jump: 2, shot: 'fire', role: 'A mana battery: stars, and his friends\' pools filled' },
  demonSwordsman: { id: 'demonSwordsman', name: 'Demon Swordsman', side: 'hero', sheet: 'hero_res_demon_swordsman', scale: 0.520833, hp: 220, atk: 22, def: 7, range: 1, moveMs: 560, atkMs: 950, jump: 3, role: 'A blood pact: pays health for power' },
  tyrant: { id: 'tyrant', name: 'Tyrant', side: 'hero', sheet: 'hero_res_tyrant', scale: 0.625, hp: 248, atk: 20, def: 6, range: 2, moveMs: 800, atkMs: 1250, jump: 2, role: 'A condemner: names a foe for the whole party', },
  // The Vampires (docs/notes/twenty-heroes.md): their kits are in, but they wait for their battle sheets before they join `ALL_HEROES`
  // (each of the twenty's numbers sits inside its class's roster spread, docs/notes/twenty-heroes-review.md: health, attack, defence, walk,
  // blow time and damage a second; the Strigoi and the Astral Sphinx keep their wings, a hunter of the night sky and a star-lioness)
  vampireLord: { id: 'vampireLord', name: 'Vampire Lord', side: 'hero', sheet: 'hero_res_vampire_lord', scale: 0.520833, hp: 236, atk: 26, def: 6, range: 1, moveMs: 520, atkMs: 950, jump: 3, role: 'A blood-duellist: lunges through lines, impales and drinks' },
  hemomancer: { id: 'hemomancer', name: 'Hemomancer', side: 'hero', sheet: 'hero_res_hemomancer', scale: 0.520833, hp: 178, atk: 28, def: 3, range: 3, moveMs: 700, atkMs: 1450, jump: 2, shot: 'curse', role: 'A blood weaver: tethers foes together and glides in mist' },
  // (the Strigoi's key is still `nightstalker`, as the saves and the art have it)
  nightstalker: { id: 'nightstalker', name: 'Strigoi', side: 'hero', sheet: 'hero_res_nightstalker', scale: 0.520833, hp: 188, atk: 25, def: 4, range: 1, moveMs: 420, atkMs: 800, jump: 9, flies: true, role: 'A winged night-hunter: swoops from the dark and carries his prey off' },
  bloodGargoyle: { id: 'bloodGargoyle', name: 'Blood Gargoyle', side: 'hero', sheet: 'hero_res_blood_gargoyle', scale: 0.625, hp: 325, atk: 19, def: 9, range: 1, moveMs: 720, atkMs: 1250, jump: 2, role: 'A stone sentinel: crashes down from the eaves and turns to granite' },
  dhampir: { id: 'dhampir', name: 'Dhampir', side: 'hero', sheet: 'hero_res_dhampir', scale: 0.520833, hp: 168, atk: 28, def: 3, range: 5, moveMs: 700, atkMs: 1350, jump: 3, shot: 'arrow', role: 'A silver-bolt hunter: vaults clear and pins foes to stone' },
  // The twenty heroes' second batch (docs/notes/twenty-heroes.md), waiting as the Vampires do
  warDrummer: { id: 'warDrummer', name: 'War Drummer', side: 'hero', sheet: 'hero_res_war_drummer', scale: 0.520833, hp: 247, atk: 19, def: 5, range: 2, moveMs: 620, atkMs: 1100, jump: 2, role: 'A taiko master: thunder-beats that shove foes and drive his friends forward' },
  banneret: { id: 'banneret', name: 'Banneret', side: 'hero', sheet: 'hero_res_banneret', scale: 0.520833, hp: 282, atk: 18, def: 7, range: 2, moveMs: 700, atkMs: 1150, jump: 2, role: 'A rampart warden: charges with the standard and sweeps the line' },
  geomancer: { id: 'geomancer', name: 'Geomancer', side: 'hero', sheet: 'hero_res_geomancer', scale: 0.520833, hp: 297, atk: 19, def: 8, range: 1, moveMs: 760, atkMs: 1350, jump: 2, role: 'A crag-shaper: holds the line, raises stone pillars and draws foes in with lodestone' },
  bellWarden: { id: 'bellWarden', name: 'Bell Warden', side: 'hero', sheet: 'hero_res_bell_warden', scale: 0.625, hp: 332, atk: 19, def: 9, range: 1, moveMs: 820, atkMs: 1350, jump: 2, role: 'A bronze keeper: slams his temple bell, tolls shockwaves and vaults to guard his friends' },
  falconer: { id: 'falconer', name: 'Falconer', side: 'hero', sheet: 'hero_res_falconer', scale: 0.520833, hp: 168, atk: 29, def: 3, range: 5, moveMs: 700, atkMs: 1300, jump: 3, shot: 'arrow', heightReach: 1.2, role: 'A highland hawker: stoops her falcon on foes, gale-vaults to perches and pins her prey' },
  // The twenty heroes' third batch, waiting as the others do
  astralSphinx: { id: 'astralSphinx', name: 'Astral Sphinx', side: 'hero', sheet: 'hero_res_astral_sphinx', scale: 0.625, hp: 238, atk: 25, def: 6, range: 2, moveMs: 540, atkMs: 1050, jump: 9, flies: true, shot: 'holy', role: 'A star-lioness: pounces across rifts and confounds her foes with riddles' },
  mirageDancer: { id: 'mirageDancer', name: 'Mirage Dancer', side: 'hero', sheet: 'hero_res_mirage_dancer', scale: 0.520833, hp: 186, atk: 22, def: 4, range: 1, moveMs: 440, atkMs: 700, jump: 4, role: 'A dune-dancer: spins in the melee and trades places with her mirages' },
  plagueDoctor: { id: 'plagueDoctor', name: 'Plague Doctor', side: 'hero', sheet: 'hero_res_plague_doctor', scale: 0.520833, hp: 192, atk: 28, def: 3, range: 3, moveMs: 700, atkMs: 1500, jump: 2, shot: 'curse', role: 'An ash-apothecary: swings his censer, steps as crows to mend friends and raises thorn quarantines' },
  bombardier: { id: 'bombardier', name: 'Bombardier', side: 'hero', sheet: 'hero_res_bombardier', scale: 0.520833, hp: 176, atk: 31, def: 4, range: 5, moveMs: 700, atkMs: 1650, jump: 3, shot: 'bullet', splash: true, role: 'An iron alchemist: rocket-jumps over the fray, lobs concussion shells and lays firebombs' },
  astrologer: { id: 'astrologer', name: 'Astrologer', side: 'hero', sheet: 'hero_res_astrologer', scale: 0.520833, hp: 188, atk: 28, def: 3, range: 4, moveMs: 700, atkMs: 1500, jump: 2, shot: 'fire', role: 'A star-keeper: pulls foes into gravity wells and glides along orbits' },
  // The twenty heroes' fourth batch, waiting as the others do
  inquisitor: { id: 'inquisitor', name: 'Inquisitor', side: 'hero', sheet: 'hero_res_inquisitor', scale: 0.520833, hp: 202, atk: 28, def: 3, range: 3, moveMs: 700, atkMs: 1500, jump: 2, shot: 'holy', role: 'A sun-judge: chains the wicked, brands them for judgement and tips the scales' },
  seraph: { id: 'seraph', name: 'Seraph', side: 'hero', sheet: 'hero_res_seraph', scale: 0.625, hp: 288, atk: 15, def: 8, range: 1, moveMs: 700, atkMs: 1100, jump: 2, role: 'A winged guardian: dives on the wicked and holds the line with her wings' },
  corsairSurgeon: { id: 'corsairSurgeon', name: 'Corsair Surgeon', side: 'hero', sheet: 'hero_res_corsair_surgeon', scale: 0.520833, hp: 218, atk: 18, def: 5, range: 2, moveMs: 620, atkMs: 1150, jump: 3, shot: 'bullet', role: 'A reef sawbones: swings in by rope to mend friends, stitches wounds and hooks his friends clear' },
  harpooner: { id: 'harpooner', name: 'Harpooner', side: 'hero', sheet: 'hero_res_harpooner', scale: 0.520833, hp: 196, atk: 29, def: 4, range: 4, moveMs: 700, atkMs: 1400, jump: 2, shot: 'arrow', role: 'A floe whaler: reels distant prey in on a barbed line and slams his catch' },
  seaReaver: { id: 'seaReaver', name: 'Sea Reaver', side: 'hero', sheet: 'hero_res_sea_reaver', scale: 0.625, hp: 246, atk: 24, def: 6, range: 1, moveMs: 500, atkMs: 900, jump: 3, role: 'A hull-breaker: bursts a breaker round him, slams his anchor and hooks foes in' },

  // called up by Beastmaster
  wolf: { id: 'wolf', name: 'Wolf', side: 'hero', sheet: 'wolf_grey', scale: 0.55, hp: 120, atk: 14, def: 2, range: 1, moveMs: 360, atkMs: 700, jump: 3, summon: true, role: 'A wolf called by the Beastmaster', forms: ['wolf_grey', 'wolf_grey', 'wolf_black'] },
  direWolf: { id: 'direWolf', name: 'Dire Wolf', side: 'hero', sheet: 'wolf_black', scale: 0.85, hp: 190, atk: 18, def: 3, range: 1, moveMs: 380, atkMs: 760, jump: 3, summon: true, role: 'A great black wolf, called by a tier 3 Beastmaster' },

  // called up by skills (not heroes to place)
  treant: { id: 'treant', name: 'Treant', side: 'hero', sheet: 'hero_res_treant', scale: 0.5, hp: 330, atk: 16, def: 8, range: 1, moveMs: 900, atkMs: 1300, jump: 1, summon: true, role: 'A tree called by the Druid (it grows with her grade)', forms: ['hero_res_treant', 'hero_res_treant2', 'hero_res_treant3'] },
  // called up by the hero kits (COMBAT-002): a fallen foe risen for the Reaper (drawn in the foe's own sheet, ghostly), and the Samurai Commander's standard
  wraith: { id: 'wraith', name: 'Wraith', side: 'hero', sheet: 'hk_ghost', scale: 0.61, hp: 100, atk: 10, def: 2, range: 1, moveMs: 480, atkMs: 900, jump: 9, flies: true, summon: true, role: 'A fallen foe, risen to fight for the Reaper a while' },
  standard: { id: 'standard', name: 'Standard', side: 'hero', sheet: 'samurai_commander', scale: 0.67, hp: 60, atk: 0, def: 6, range: 1, moveMs: 1000, atkMs: 1500, jump: 1, summon: true, still: true, role: 'The Samurai Commander\'s standard: friends near it fight harder' },
  decoy: { id: 'decoy', name: 'Decoy', side: 'hero', sheet: 'hero_res_illusionist', scale: 0.4375, hp: 80, atk: 5, def: 0, range: 1, moveMs: 700, atkMs: 1200, jump: 2, summon: true, role: 'A mirage that draws blows' },
  // TRAIT-PERKS (`traitPerks.ts`, docs/notes/trait-perks.md): what a trait's perk raises for the party, sized from the party's own might and
  // health as the fight begins (these stats are only the base the sizing multiplies). None is the party, so none ever costs a life.
  graveWarrior: { id: 'graveWarrior', name: 'Risen Skeleton', side: 'hero', sheet: 'summon_grave_warrior', scale: 0.79, hp: 100, atk: 10, def: 5, range: 1, moveMs: 650, atkMs: 1100, jump: 2, summon: true, role: 'Risen from the grave by four of the Undead' },
  graveSpear: { id: 'graveSpear', name: 'Risen Spearman', side: 'hero', sheet: 'summon_grave_spear', scale: 0.67, hp: 100, atk: 10, def: 4, range: 2, moveMs: 650, atkMs: 1250, jump: 2, summon: true, role: 'Risen from the grave by four of the Undead' },
  graveArcher: { id: 'graveArcher', name: 'Risen Archer', side: 'hero', sheet: 'summon_grave_archer', scale: 0.79, hp: 100, atk: 10, def: 2, range: 4, moveMs: 700, atkMs: 1400, jump: 2, shot: 'bone', summon: true, role: 'Risen from the grave by four of the Undead' },
  sentry: { id: 'sentry', name: 'Sentry Turret', side: 'hero', sheet: 'summon_sentry', scale: 0.36, hp: 100, atk: 10, def: 6, range: 4, moveMs: 1000, atkMs: 1300, jump: 1, shot: 'bullet', summon: true, still: true, role: 'Unfolded by four Machines: it stands and shoots' },
  thrall: { id: 'thrall', name: 'Blood Thrall', side: 'hero', sheet: 'hk_ghost', scale: 0.61, hp: 100, atk: 10, def: 3, range: 1, moveMs: 600, atkMs: 1000, jump: 2, summon: true, role: 'A slain foe risen by four Vampires to fight for them until the wave ends' },
  mirror: { id: 'mirror', name: 'Mirror Image', side: 'hero', sheet: 'hero_res_illusionist', scale: 0.4375, hp: 100, atk: 10, def: 1, range: 1, moveMs: 600, atkMs: 1000, jump: 2, summon: true, role: 'A mirror image of a Trickster or a Yokai: it draws blows' },

  skeleton: { id: 'skeleton', name: 'Skeleton', side: 'foe', sheet: 'skeleton_warrior', scale: 0.79, hp: 320, atk: 26, def: 7, range: 1, moveMs: 650, atkMs: 1100, jump: 2, role: 'Shield up, guards the archers' },
  spearman: { id: 'spearman', name: 'Skeleton Spearman', side: 'foe', sheet: 'skeleton_spearman', scale: 0.67, hp: 270, atk: 28, def: 5, range: 2, moveMs: 650, atkMs: 1250, jump: 2, role: 'Long spear, keeps its distance' },
  // Duchess the court's goat, in the rare fight she joins (`duchessFight.ts`): her base before her level-100 gains
  duchess: { id: 'duchess', name: 'Duchess', side: 'hero', get sheet() { return !SEVENTH.on ? 'duchess_goat' : GREAT.shown ? 'duchess_beast' : 'duchess_grown'; }, get scale() { return !SEVENTH.on ? 0.66 : GREAT.shown ? 0.78 : 0.5; }, hp: 220, atk: 20, def: 6, range: 1, moveMs: 520, atkMs: 900, jump: 4, summon: true, role: 'The goat of the keep: she has come out to stand with you' },
  // (DUCHESS-EIDOLON: Duchess on the Old Road, carrying everything: she walks and never fights, `climb.ts`; her health is set by the heroes')
  guestDuchess: { id: 'guestDuchess', name: 'Duchess', side: 'hero', get sheet() { return SEVENTH.on ? 'duchess_grown' : 'duchess_goat'; }, scale: 0.5, hp: 400, atk: 0, def: 6, range: 1, moveMs: 1400, atkMs: 3000, jump: 9, summon: true, role: 'She is going up the hill with everything the keep has lost: walk beside her' },
  // (QUESTS-3, Q5: the guests of a quest battle's protect rule, `questRules.ts`: they fight on the heroes' side under the AI, and the fight is lost if one falls. Their looks are their own since ROUND4-WIRE: a front and a back sheet each, drawn about as tall on the board as the peasant hero)
  guestCarter: { id: 'guestCarter', name: 'The Carter', side: 'hero', sheet: 'guest_carter', scale: 0.4, hp: 260, atk: 6, def: 3, range: 1, moveMs: 800, atkMs: 1400, jump: 2, summon: true, role: 'A carter caught on the road: keep him alive' },
  guestPilgrim: { id: 'guestPilgrim', name: 'The Pilgrim', side: 'hero', sheet: 'guest_pilgrim', scale: 0.4, hp: 220, atk: 6, def: 2, range: 1, moveMs: 800, atkMs: 1400, jump: 2, summon: true, role: 'A pilgrim on the shrine road: keep them alive' },
  guestBosun: { id: 'guestBosun', name: 'The Bosun', side: 'hero', sheet: 'guest_bosun', scale: 0.4, hp: 280, atk: 8, def: 3, range: 1, moveMs: 700, atkMs: 1200, jump: 2, summon: true, role: 'The bosun of a drowned crew: keep him alive' },
  guestEnvoy: { id: 'guestEnvoy', name: 'The Envoy', side: 'hero', sheet: 'guest_envoy', scale: 0.4, hp: 240, atk: 4, def: 3, range: 1, moveMs: 800, atkMs: 1400, jump: 2, summon: true, role: 'An envoy of the Crown: keep them alive' },
  guestPrisoner: { id: 'guestPrisoner', name: 'The Prisoner', side: 'hero', sheet: 'guest_prisoner', scale: 0.4, hp: 200, atk: 4, def: 2, range: 1, moveMs: 800, atkMs: 1400, jump: 2, summon: true, role: 'A prisoner set free: keep them alive' },
  // The ruler, who fights in melee beside the heroes in the story's scenes.
  standKing: { id: 'standKing', name: 'The King', side: 'hero', sheet: 'stand_king', scale: 0.8, hp: 1000, atk: 24, def: 4, range: 1, moveMs: 1000, atkMs: 1500, jump: 1, summon: true, role: 'The ruler, defending the central dais' },
  boneArcher: { id: 'boneArcher', name: 'Skeleton Archer', side: 'foe', sheet: 'skeleton_archer', scale: 0.79, hp: 195, atk: 23, def: 3, range: 4, moveMs: 700, atkMs: 1400, jump: 2, shot: 'bone', role: 'Bone arrows, backs off' },
};

const MYTHIC_ASPECTS: Record<string, string> = { vael: 'Crown Without Dawn', astrax: 'Heart of the Fallen Sky', ilyra: 'Unfinished Farewell', orrun: 'Heart Beneath the Roots', nyxara: 'Unwritten Presence' };
for (const kind of MYTHIC_KINDS) UNITS[`trial_${kind}`] = { ...UNITS[kind], id: `trial_${kind}`, name: MYTHIC_ASPECTS[kind], side: 'foe' };

/** The heroes whose kits are in but who wait for their battle sheets before they join `ALL_HEROES` (a fight can field them; the roster,
 *  the page and the unlocks cannot). Each moves into `ALL_HEROES` with its sheets (docs/notes/twenty-heroes.md). */
export const COMING_HEROES: readonly string[] = [];

/** The twenty new heroes (docs/notes/twenty-heroes.md), all of them in `ALL_HEROES` now (the nine joined in 0.387.0, the other eleven after, docs/notes/heroes-join-2.md). */
export const TWENTY_HEROES: readonly string[] = ['vampireLord', 'hemomancer', 'nightstalker', 'bloodGargoyle', 'dhampir', 'warDrummer', 'banneret', 'geomancer', 'bellWarden', 'falconer', 'astralSphinx', 'mirageDancer', 'plagueDoctor', 'bombardier', 'astrologer', 'inquisitor', 'seraph', 'corsairSurgeon', 'harpooner', 'seaReaver'];

/** The heroes on the bench, in order. */
export const HEROES = ['knight', 'samurai', 'kunoichi', 'archer', 'wizard'] as const;
/** Every hero there is (the old starting five first; a new save unlocks a starter pack of three, and more come from recruiting). */
export const ALL_HEROES: readonly string[] = [...HEROES, 'peasant', 'ninjaMonk', 'wanderer', 'lightningMage', 'kitsune', 'karasu', 'yamabushi', 'werewolf', 'minotaur', 'satyr', 'gorgon', 'samuraiCommander', 'paladin', 'cleric', 'druid', 'barbarian', 'ranger', 'warlock', 'illusionist', 'gunslinger', 'shambler', 'rifleBot', 'mercenary', 'mummy', 'buccaneer', 'wolfBard', 'beastmaster', 'kraken', 'lancer', 'reaper', 'timeWitch', 'arcBlade', 'dreadPirate', 'siegeBot', 'priestess', 'dragoon', 'juggernaut', 'sage', 'demonSwordsman', 'tyrant', 'vampireLord', 'hemomancer', 'nightstalker', 'bloodGargoyle', 'dhampir', 'warDrummer', 'geomancer', 'bellWarden', 'falconer', 'banneret', 'astralSphinx', 'mirageDancer', 'plagueDoctor', 'bombardier', 'astrologer', 'inquisitor', 'seraph', 'corsairSurgeon', 'harpooner', 'seaReaver', ...MYTHIC_KINDS];
