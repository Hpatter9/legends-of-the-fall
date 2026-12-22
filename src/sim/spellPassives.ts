// KING-FIRST 9, the spell passives (docs/design/spell-passives.md; docs/notes/king-first-9.md): every king's spell has three passives of its
// own, each a different way to play it. One (or none) is chosen per spell on its node, free and changed at will out of a fight. They cost no
// points: each opens by the king's level and by casting that spell (`passiveNeed`): the casts are counted as each wave settles
// (`countCasts`), and a save from before is credited the first passive's casts for every spell it already knew (`settleCasts`).
// Built a school at a time: the three starting schools first (Steel, Fire, Sun). What each does in a fight is `spellPassiveFx.ts`.
//
// Pure rules: no Pixi, no DOM, no randomness.

import type { Meta } from './meta';
import { KING_CAP, kingLevel } from './king';
import { KING_ROW, treeOf } from './kingTree';
import { SCHOOLS, SCHOOL_IDS, type SchoolId } from './schools';
import { SPELLS, type SpellId } from './spells';

/** A spell's three passives, in order (I, II, III): each its name and one line. */
export type PassiveLine = readonly [name: string, text: string];
export type PassiveN = 1 | 2 | 3;

export const SPELL_PASSIVES: Readonly<Partial<Record<SpellId, readonly [PassiveLine, PassiveLine, PassiveLine]>>> = {
  // (Steel, the Iron Stag)
  shieldBash: [
    ['Shield Charge', 'No stun; the foe is knocked two tiles back, and the foes beside where it lands are stunned 1s'],
    ['Bash and Hold', 'No stun; a heavier blow, and the foe is taunted to your nearest hero for 3s'],
    ['Ricochet Shield', 'The shield bounces to two more foes nearby, each blow half as heavy, no stun'],
  ],
  shield: [
    ['Shatter Guard', 'When a shield breaks it bursts, striking the foes beside the hero for 60% of what it was worth'],
    ['Shared Shield', "One pool of shield for the 3x3's heroes, worth 40% of each; any of them draws on it"],
    ['Standing Guard', 'The shields are worth 20% but last until broken'],
  ],
  rally: [
    ['Rally to Me', 'Only the hero with the most heroes round it and those within two tiles of it, but 45% harder'],
    ['Last Stand Rally', '10% harder, and 20% more for every hero who has fallen this wave'],
    ['Rolling Rally', '40% harder for 4s on your hardest-hitting hero, passing to whoever lands a killing blow and renewing each time'],
  ],
  spearThrow: [
    ['Piercing Spear', 'Passes through every foe in the column, half as heavy on each'],
    ['Pinning Spear', 'The foe struck is pinned to its tile for 2s (it may still strike)'],
    ['Spear Volley', 'Three spears, down the tapped column and the two beside it, each a third as heavy'],
  ],
  warcry: [
    ['Focused Cry', 'Only the hero whose meter is emptiest, but it is filled'],
    ['Fearsome Cry', 'Half the meter; every foe beside a hero falls back a tile and strikes 35% weaker for 5s'],
    ['Echoing Cry', '15 now and 15 again every 2s, four times in all'],
  ],
  pikeWall: [
    ['Advancing Pikes', 'The wall marches a tile towards the foes each second, striking whatever it reaches'],
    ['Pike Ring', "The pikes ring the tapped tile (its eight neighbours) for 4s"],
    ['Spiked Hedge', 'The wall bars no one; each foe that crosses it is struck and bleeds'],
  ],
  bulwark: [
    ['Iron Formation', "Each hero's shield is 10% of its health for each hero right beside it (four at most)"],
    ['Bulwark Reflex', 'No shield; for 6s each hero blocks the first blow it takes outright and strikes back'],
    ['Rearguard', 'Only your two most wounded heroes, at 75% of their health'],
  ],
  quake: [
    ['Fissure', 'Only the column with the most foes in it, heavier, and the ground stays cracked for 6s, slowing the foes on it'],
    ['Aftershocks', 'A weaker quake now and twice more, 2s apart'],
    ['Upheaval', 'Strikes the foes on high ground instead, throwing each down to the lowest tile beside it, stunned 1s'],
  ],
  ironSkin: [
    ['Iron Statue', 'The hero takes no harm for 3s but cannot move or act, and the foes within two tiles are drawn to it'],
    ['Thorned Iron', 'Half harm, and half of what it takes is dealt back to the striker'],
    ['Flowing Iron', 'Half harm for 6s on whichever hero is most wounded, moving to another each second'],
  ],
  unbroken: [
    ['Shared Burden', 'For 4s every blow on a hero is spread evenly over every hero standing'],
    ['Second Wind', 'For 3s no hero can fall; then each heals by half the harm it took in that time'],
    ['Defiance', 'For 4s no hero can fall, and a hero held at 1 strikes twice as hard until it ends'],
  ],
  // (Fire, the Ash Empress)
  ember: [
    ['Spreading Ember', 'The burn leaps to the nearest other foe after 3s or when its foe falls'],
    ['Searing Ember', 'No burn; a heavier blow, twice as heavy on a foe already burning'],
    ['Kindled Weakness', 'A weaker burn, but the burning foe takes 30% more from your heroes while it burns'],
  ],
  hearthfire: [
    ['Hearth Ring', 'No heal at once; a ring of fire round the 3x3 for 5s burns foes crossing it, heroes inside regain 5% a second'],
    ['Cauterise', "20%, and the healed heroes' blows set their foes burning for 6s"],
    ['Fire Gift', 'Only the most wounded hero in the 3x3, for 70%'],
  ],
  meteor: [
    ['Split Meteor', 'Three smaller meteors on tiles within two of the tapped one, each blasting a 3x3 at about half strength'],
    ['Molten Crater', 'A lighter blast, and the 3x3 burns for 6s'],
    ['Boulder', "The meteor stays where it fell, a boulder barring the 3x3's middle tile for 8s"],
  ],
  cinders: [
    ['Drifting Cinders', 'The sparks drift a tile towards the foes each second for 3s, setting alight what they touch'],
    ['Smoke', 'No burn; foes in the cone are choked by smoke: their blows miss half the time for 3s'],
    ['Scattered Seeds', 'A spark on each of three foes anywhere on the field'],
  ],
  firewall: [
    ['Following Flame', 'The fire rings your hero nearest the tile and goes with it for 6s'],
    ['Firebreak', 'The wall runs down the tapped column, five tiles long'],
    ['Backdraft', 'When the wall dies it bursts, striking each foe once more for every time it crossed'],
  ],
  flameLeap: [
    ['Comet Leap', 'The hero leaps beside the sturdiest foe on the field and strikes it twice'],
    ['Burning Trail', 'Every tile between where the hero was and where it lands burns for 5s'],
    ['Leap Away', 'The hero leaps two tiles back from the tapped tile; the foes it left burn and are slowed'],
  ],
  phoenix: [
    ['Phoenix Bond', 'Cast on a living hero: if it falls within 10s, it rises at once with half its health'],
    ['Phoenix Burst', 'Rises with 20%, bursting in flame that strikes and burns the foes round it'],
    ['Ash Cloud', 'Every fallen hero on the field rises with 15%'],
  ],
  inferno: [
    ['Pillar of Fire', 'At once, on the sturdiest foe in the 5x5 alone, about six times as heavy'],
    ['Spreading Inferno', 'The tile, then its eight neighbours, then the ring beyond, a moment apart, lighter each time'],
    ['Fuel', 'Strikes nothing itself; every burning foe on the field erupts'],
  ],
  heatHaze: [
    ['Mirage Haze', "No less harm; for 5s the foes' blows on these heroes miss half the time"],
    ['Haze Trail', 'The haze goes with the hero nearest the tile for 6s, at a quarter less harm'],
    ['Scorching Haze', 'No less harm; for 5s each foe that strikes these heroes burns'],
  ],
  starfall: [
    ['Focused Fall', 'All five land on the tapped 3x3, one after another'],
    ['Wandering Stars', 'The five fall on the five sturdiest foes, wherever they stand'],
    ['Long Rain', 'Ten meteors, each half as heavy, round the tapped tile over 6s'],
  ],
  // (Sun, the Sun Viper)
  sunspark: [
    ['Prism', 'Splits to three foes in the 3x3, each healing a different hero'],
    ['Kindled Spark', 'No heal; the blow is twice as heavy'],
    ['Spark of Life', 'Heals the hero nearest the tile instead, and adds 15 to its meter'],
  ],
  heal: [
    ['Overflow', 'Healing past full becomes a shield, up to 30%'],
    ['Slow Mend', '60% over 6s instead of 40% at once'],
    ['Lifeline', "20%, and the 3x3's heroes are linked for 5s: the harm any of them takes is shared by all"],
  ],
  venom: [
    ['Spreading Venom', 'When the foe falls, its poison leaps to the two nearest foes'],
    ['Paralytic', 'Poisoned once, and it moves and strikes at half speed for 5s'],
    ['Venom Burst', 'All its poison at once, as one heavy blow'],
  ],
  viperStrike: [
    ['Viper Chain', 'Bites, then two more foes nearby, poisoning each once'],
    ['Open Wound', 'No poison; the foe takes 25% more from your heroes for 4s'],
    ['Shed Skin', 'Bites the weakest foe in the 3x3; if it falls, two mana back instead of one'],
  ],
  lance: [
    ['Bending Lance', 'Turns at the first foe and runs along its row too'],
    ['Focused Lance', 'Only the first foe in the column, three times as heavy'],
    ['Reflected Lance', "Rebounds from the board's far edge and runs back down the next column"],
  ],
  cleanse: [
    ['Purge', 'The ailments taken from your heroes are thrown on the nearest foe'],
    ['Pure Ward', "No heal; the 3x3's heroes can take no ailment for 6s"],
    ['Sweeping Cleanse', 'Every hero on the field, but no heal'],
  ],
  radiance: [
    ['Radiant Nova', 'The light gathers, then bursts at its end: each hero heals 30% at once and the foes beside it take a blow'],
    ['Sun Aura', 'On the hero with the most heroes round it, going with it: heroes within two tiles regain 10% a second for 6s'],
    ['Blinding Radiance', 'Half the healing, and every foe is dazzled: its blows miss a third of the time for 6s'],
  ],
  smite: [
    ['Judgement', 'Strikes the sturdiest foe in the 3x3: lighter on an unhurt foe, far heavier the more health it has lost'],
    ['Smite the Many', 'Every foe in the 3x3 round the tile, a third as heavy'],
    ["Martyr's Light", 'The sturdiest foe in the 3x3 is struck and marked; when it falls, every hero heals 15%'],
  ],
  sunbeam: [
    ['Sweeping Sun', 'Sweeps from the tapped row back towards the foes, a row a second for 3s'],
    ['Shelter', 'Foes in the row take half, and heroes in it regain 20%'],
    ['Long Noon', 'The row stays lit for 5s, burning foes in it each second'],
  ],
  dawn: [
    ['First Light', 'Only the fallen rise, with 60%'],
    ['Morning Star', 'No one rises; every hero heals 40% and can take no ailment for 6s'],
    ['Slow Dawn', 'Over 10s a fallen hero rises every 2s, with 40%'],
  ],
  // (KING-FIRST 10: Ice, the Frost Witch)
  iceShard: [
    ['Splinter', 'Shatters over the 3x3: every foe in it takes a light blow and is chilled'],
    ['Frostbite', 'No chill; a foe already chilled is frozen for 1s'],
    ['Cold Snap', "No chill; the foe's next blow is frozen mid-swing and never lands"],
  ],
  frostArmour: [
    ['Biting Frost', '20%, and the foes that strike it are chilled'],
    ['Ice Shell', 'One hero, 60%, and it cannot move while the shell holds'],
    ['Rime Burst', 'When it breaks, the foes beside the hero freeze for 1.5s'],
  ],
  frost: [
    ['Long Cold', 'No freeze; the slow lasts 10s, and the foes take 20% more meanwhile'],
    ['Frost Pulse', 'Frozen 1s, three times over 4s'],
    ['Frozen Ground', 'The ring round the tile stays frozen for 6s: a foe stepping in is frozen for 1s'],
  ],
  hail: [
    ['Drifting Hail', 'The hail follows the sturdiest foe in the 5x5 for 3s'],
    ['Hailstone', 'One stone on the sturdiest foe, heavy, knocking it a tile back'],
    ['Hail Shield', 'Falls on your heroes instead: no harm, a shield of ice worth 10% each'],
  ],
  shatter: [
    ['Splinters', 'On a frozen foe it bursts, striking the foes round it too'],
    ['Brittle', "No blow; each foe's next blow taken is three times as heavy"],
    ['Shatter Field', 'Every chilled or frozen foe on the field, wherever it stands: a lighter blow, never doubled'],
  ],
  icewall: [
    ['Sliding Wall', 'Rises two rows nearer the foes, pushing them back'],
    ['Mirror Ice', 'A wall of mirrored air: shots that hit it fly back at their shooter'],
    ['Melt', 'Lasts 3s, then melts to icy water that slows foes on it for 6s'],
  ],
  mendingFrost: [
    ['Cryo Sleep', "60%, but the heroes are frozen for 2s (and can't be hurt)"],
    ['Cold Comfort', "15%, and the heroes' blows chill for 6s"],
    ['Ice Bloom', 'Waits under the 3x3 for 8s and heals the first hero there to drop below half, by 30%'],
  ],
  deepfreeze: [
    ['Ice Tomb', 'Frozen 4s and cannot be hurt, then the ice cracks: a heavy blow, half on the foes beside it'],
    ['Cold Core', 'Frozen 2s; when it thaws it bursts, striking and chilling the foes round it'],
    ['Deep Chill', 'No freeze; half speed for 8s and 15% more harm taken'],
  ],
  glacier: [
    ['Ice Slide', 'Foes on the row slide two tiles back towards their side'],
    ['Crevasse', 'The tapped tile and the one either side of it crack: foes on them are held 2s'],
    ['Frozen River', 'The row stays icy for 8s, chilling the foes on it'],
  ],
  absoluteZero: [
    ['Zero Point', 'Only the foe with the most foes round it and those within two tiles of it, frozen 6s'],
    ['Hard Freeze', 'Frozen 1.5s, and the frozen take 50% more for 6s'],
    ["Winter's Toll", 'Frozen 2s; each foe as it thaws takes a blow worth a tenth of its health'],
  ],
  // (KING-FIRST 10: Storm, the Storm Corsair)
  spark: [
    ['Arc', 'Leaps to a second foe'],
    ['Overcharge', 'No shock; a foe already shocked is stunned 1s'],
    ['Static Charge', 'Shocks your hero nearest the tile: its next three blows shock what they strike'],
  ],
  squall: [
    ['Moving Squall', 'The rain goes with the hero nearest the tile'],
    ['Drench', 'Falls on foes: a shocked foe in it is stunned for a moment each second'],
    ['Downpour', '25% at once, putting out burns'],
  ],
  chain: [
    ['Long Chain', 'Leaps to six more, fading more gently, its first strike lighter'],
    ['Forked', 'Strikes two foes at once, each leaping to one more'],
    ['Grounded', 'No leap; the first foe takes it all and is stunned 1s'],
  ],
  staticShock: [
    ['Static Field', 'The cross stays charged for 4s, shocking foes that enter'],
    ['Discharge', 'No shock; foes in the cross already shocked take a blow each'],
    ['Static Ward', 'Charges your heroes in the cross for 6s: foes that strike them are shocked'],
  ],
  thunderclap: [
    ['Thunder Step', 'Only the foes beside the hero with the most foes beside it, stunned 2.5s'],
    ['Rolling Thunder', 'No stun; a blow that grows with every foe beside your heroes'],
    ['Delayed Thunder', '3s later, stunning 1.5s whatever stands beside a hero then'],
  ],
  gale: [
    ['Tailwind', 'Carries your heroes in the cone two tiles towards the foes, hasted'],
    ['Whirlwind', 'The foes in the cone spin in place, unable to act for 1.5s'],
    ['Breaker', 'Strikes each foe and throws it three tiles; one thrown into a wall, an edge or another is stunned 2s'],
  ],
  seaSpray: [
    ['Riptide', 'No shield; hasted 6s'],
    ['Salt Spray', '30%, no haste, and foes beside the heroes are slowed'],
    ['Spray Line', 'Only the heroes on the row that holds the most of them, but 40% and hasted 5s'],
  ],
  ballLightning: [
    ['Bouncing Ball', 'Rebounds from the far edge up the busier column beside it'],
    ['Slow Ball', 'Rolls a tile a second towards the foes, striking everything beside it each second'],
    ['Ball Burst', 'Stops at the first foe and bursts, shocking the 3x3'],
  ],
  haste: [
    ['Overdrive', 'Twice as fast for 4s, then slowed 1.5s'],
    ['Wind at Their Backs', "Hasted heroes' blows throw their foes a tile back"],
    ['Quick March', 'Hasted as ever, and their feet two and a half times as fast for 6s'],
  ],
  eyeOfStorm: [
    ['Eye Centred', 'Only the foe with the most foes round it and those within two tiles of it, each struck twice'],
    ['Storm Cage', 'No harm; the six are shocked and held in place 2s'],
    ['The Eye Follows', 'A storm cloud follows the sturdiest foe for 6s, striking it each second'],
  ],
  // (KING-FIRST 10: Thorns, the Rose Duchess)
  thornDart: [
    ['Barbed Dart', 'No poison; the foe bleeds and is slowed 3s'],
    ['Scatter Darts', 'Three darts at the three nearest foes in the 3x3, each a light poison'],
    ['Silencing Dart', 'No poison; the foe cannot use its skills for 4s'],
  ],
  rosewater: [
    ['Thorned Rose', "20%, and the healed heroes' blows poison for 6s"],
    ['Rose Bloom', 'A rose grows on the tile for 8s: heroes beside it regain 5% a second'],
    ['Petal Drift', 'The three most wounded heroes on the field, wherever they stand, 25%'],
  ],
  hex: [
    ['Folly', "A hexed foe's blow strikes its nearest fellow a third of the time"],
    ['Lingering Hex', 'When a hexed foe falls, the hex passes to the foe nearest it'],
    ['Frailty', 'Foes take 30% more instead of striking weaker'],
  ],
  briarLash: [
    ['Binding Lash', 'Strikes only the foe in the row nearest the tapped tile, and holds it 1.5s'],
    ['Thorn Pull', 'Pulls the foes in the row a tile towards your heroes'],
    ['Bleeding Lash', 'No chill; the foes struck bleed 4s'],
  ],
  poison: [
    ['Drifting Cloud', "A 3x3 cloud that drifts a tile towards the foes' side each second"],
    ['Choking Cloud', 'A smaller cloud, a 3x3, and foes in it cannot use their skills'],
    ['Concentrate', 'One tile, about eight times the poison'],
  ],
  snare: [
    ['Root', 'Only the sturdiest foe, held 5s'],
    ['Hidden Trap', 'Lies hidden on the lance of four tiles for 15s; the first foe to step in springs it, holding every foe on it 3s'],
    ['Constrict', 'Held 3s and squeezed: a blow each second'],
  ],
  thornMantle: [
    ['Venom Mantle', 'No shield; for 6s foes that strike these heroes are poisoned'],
    ['Rose Mantle', 'Whatever is left of the shield when it ends heals the hero'],
    ['Rooted Mantle', '15%, and the heroes can take no ailment while it lasts'],
  ],
  wilt: [
    ['Withering', "Also halves the foes' healing for 8s"],
    ['Stolen Bloom', 'The shields stripped go to your nearest heroes'],
    ['Wilt the Proud', 'Only the sturdiest foe, the blow as heavy as its shield was (at least the usual)'],
  ],
  charm: [
    ['Lasting Charm', '10s, but the charmed foe wilts a little each second'],
    ['Charm the Crowd', 'Every foe in the 3x3, charmed 1.5s'],
    ['Heartbreak', 'When the charm ends, the foe takes a blow worth a quarter of its health'],
  ],
  gardensDue: [
    ['Harvest', 'Every poison and hex ends, and every hero heals 4% for each one ended (up to 40%)'],
    ['Seeded Due', 'No blow; every poisoned foe spreads its poison to the foes beside it'],
    ['Reckoning', 'Only the sturdiest poisoned foe, struck once for each poisoned or hexed foe on the field'],
  ],
  // (KING-FIRST 11: Stars and Death, the last phase)
  moonbeam: [
    ['Crescent', 'The two sturdiest foes in the 3x3, each at 85%'],
    ['Pale Light', 'No harm; the foe is blinded: its blows miss for 1.5s'],
    ['Tidal Beam', 'Its tide holds the foe fast as it strikes: held 2s'],
  ],
  renewal: [
    ['Phases', 'Three pulses instead, two seconds apart: 5%, 15% and 30%'],
    ['Wide Renewal', 'Every hero, wherever it stands, 3% a second for 10s'],
    ['Moon Tithe', 'Half the healing, and a mana for the king every 2s it lasts'],
  ],
  mirage: [
    ['Mirror Image', 'One image of the hero nearest the tile, half its health, striking a quarter as hard, for 8s'],
    ['Bursting Decoys', 'A decoy that falls bursts, holding the foes beside it 1s'],
    ['Misdirection', 'The decoys rise beside your most wounded hero, and the foes near it turn to them for 5s'],
  ],
  fallingStar: [
    ['Star Trail', 'Lands on the tile and two more in a line towards the foes'],
    ['Homing Star', 'Lands on the sturdiest foe in the cross wherever it moves, half again as heavy'],
    ['Stardust', 'Lands on your heroes: no harm, and 15 to the meter of each in the cross'],
  ],
  gravityWell: [
    ['Repulse', 'Strikes the foes and pushes them away from the tile instead'],
    ['Event Horizon', 'Pulls a tile each second for 4s, striking the foes at its middle'],
    ['Collapse', 'Pulls, then strikes every foe pulled, harder the more it caught'],
  ],
  blink: [
    ['Swap', 'Your most wounded hero and the hero nearest the tile trade places'],
    ['Blink Strike', 'The hero nearest the tile blinks beside the sturdiest foe in the 3x3 and strikes it twice as hard'],
    ['Fade', 'Your most wounded hero stays and cannot be targeted for 4s, but cannot act'],
  ],
  foresight: [
    ['Premonition', 'No hiding; the next blow each of these heroes would take within 8s misses'],
    ['Clear Sight', 'No hiding; these heroes strike critical blows for 3s'],
    ['Shared Sight', 'Every hero on the field slips from sight, for 0.8s'],
  ],
  comet: [
    ['Stardust Tail', 'The row it crossed slows the foes on it for 6s'],
    ['Twin Comets', 'The row and the one beyond it, 60% each'],
    ['Comet Fall', 'Down the column instead, throwing each foe struck a tile back, stunned 1s'],
  ],
  timeSlip: [
    ['Rewind', 'No meter; 3s on, every hero regains all the health it lost in those 3s'],
    ['Fast Forward', "No meter; every other spell's cooldown ends now"],
    ['Borrowed Time', "60 to every meter, but the king's other spells wait 3s longer"],
  ],
  eclipse: [
    ['Total Eclipse', 'Darkness round the sturdiest foe for 6s: no foe in it can strike from range'],
    ['Blood Moon', '30% weaker, no slow, and your heroes heal a tenth of the harm they deal for 5s'],
    ['Shadow', 'Only the sturdiest foe, for 10s: it strikes 50% weaker and moves at half speed'],
  ],
  graveBolt: [
    ['Grave Echo', 'No curse; if the foe falls within 3s it rises as your wraith for 4s'],
    ['Rot', 'The curse spreads to the foes beside it'],
    ['Rattle Bones', 'No curse; the foes in the 3x3 cannot step for 1s'],
  ],
  drain: [
    ['Siphon', 'A little from every foe in the 3x3, the heal shared over your heroes'],
    ['Leech Link', 'Links the foe to your most wounded hero for 5s: a third of any harm it takes heals the hero'],
    ['Blood Price', 'Costs your sturdiest hero 15% of its health instead of mana, the blow twice as heavy'],
  ],
  bonewall: [
    ['Bone Cage', 'The bones ring the sturdiest foe in the 3x3, caging it 4s'],
    ['Ossuary', 'When the wall falls its bones rise as two skeletons for you for 6s'],
    ['Grasping Bones', 'Bars no one; a foe that crosses it is held 1s'],
  ],
  boneSpear: [
    ['Splinter Spear', 'Runs down the column as ever, and shatters at the first foe, striking the foes round it'],
    ['Marrow', 'A fifth of a mana back for each foe it strikes'],
    ['Return', 'Runs down the column and back, striking each foe twice at 60%'],
  ],
  wolves: [
    ['Alpha', 'One great wolf, twice as strong, that stays until it falls'],
    ['Pack Hunt', 'Two wolves for 10s that always go for the weakest foe'],
    ['Ghost Wolves', 'Four spectral wolves run down the columns round the tile, striking each foe they pass'],
  ],
  deathMark: [
    ['Marked for Death', 'No blow; the foe takes twice the harm from every hero for 4s'],
    ['Passing Mark', 'When the marked foe falls, the mark passes to the next sturdiest'],
    ['Doom', 'The blow lands 6s later, three times as heavy'],
  ],
  resurrect: [
    ['Undying', 'Rises with 25% and cannot fall for 3s'],
    ['Last Rites', 'Rises as a spirit at full strength for 8s, then falls again'],
    ['Soul Trade', 'A living hero in the 3x3 gives half its health to raise the fallen one with it'],
  ],
  corpseBurst: [
    ['Chain of Corpses', 'Each burst sets off the next fallen foe within two tiles, anywhere'],
    ['Shrapnel', 'The bursts reach two tiles and make the foes bleed'],
    ['Corpse Feast', "No burst; the 3x3's heroes heal 10% for each fallen foe in it"],
  ],
  raisedead: [
    ['Champion', 'The strongest fallen foe rises in its own shape, at three-quarters of its strength, to fight for you 6s'],
    ['Haunting', 'The wraiths last 4s; each that falls curses the foes round it'],
    ['Bone Pillars', 'The dead rise as pillars of bone that bar the way for 4s, striking the foes beside them and holding them 1.5s'],
  ],
  armyOfDead: [
    ['Legion', 'Six wraiths, each half as strong, for 5s'],
    ['Death Knight', 'One mighty knight that lasts 12s'],
    ['March of the Dead', 'The wraiths rise at the far edge behind the foes and march on them'],
  ],
};
/** The schools whose passives are built (a school at a time). */
export const PASSIVE_SCHOOLS: readonly SchoolId[] = SCHOOL_IDS.filter((id) => SCHOOLS[id].spells.every((s) => SPELL_PASSIVES[s]));

/** Where a spell stands in its school's ten (its row), or -1. */
export function placeOfSpell(spell: SpellId): number {
  for (const id of SCHOOL_IDS) {
    const i = SCHOOLS[id].spells.indexOf(spell);
    if (i >= 0) return i;
  }
  return -1;
}

/** The king levels over the spell's learn level each passive asks for. */
export const PASSIVE_LEVEL_STEP: readonly number[] = [3, 6, 10];
/** The casts of the spell each passive asks for: a basic (free, five seconds), a core spell, the school's tenth (its grand spell). */
export const PASSIVE_CASTS = { basic: [40, 120, 240], core: [25, 75, 150], grand: [8, 24, 48] } as const;

/** What a spell's passive asks for: the king's level and the casts of that spell. */
export function passiveNeed(spell: SpellId, n: PassiveN): { level: number; casts: number } {
  const place = Math.max(0, placeOfSpell(spell));
  const kind = SPELLS[spell].basic ? 'basic' : place === 9 ? 'grand' : 'core';
  return { level: Math.min(KING_CAP, KING_ROW[place] + PASSIVE_LEVEL_STEP[n - 1]), casts: PASSIVE_CASTS[kind][n - 1] };
}

/** The casts of a spell this save has made (counted as waves settle). */
export const castsOf = (m: Pick<Meta, 'king'>, spell: SpellId): number => m.king?.casts?.[spell] ?? 0;

/** Whether a passive is open to this save, and if not why ("King level 14 · 38/75 casts"). */
export function passiveBlock(m: Pick<Meta, 'king'>, spell: SpellId, n: PassiveN): string | null {
  if (!SPELL_PASSIVES[spell]) return 'Not yet written';
  const need = passiveNeed(spell, n);
  const lv = kingLevel(m);
  const c = castsOf(m, spell);
  if (lv >= need.level && c >= need.casts) return null;
  return `King level ${need.level} · ${Math.min(c, need.casts)}/${need.casts} casts`;
}

/** The passive chosen for a spell in a school's tree (0 for none). */
export const chosenPassive = (m: Pick<Meta, 'king'>, school: string, spell: SpellId): 0 | PassiveN => treeOf(m, school).nodes[spell]?.p ?? 0;

/** Choose a spell's passive (or none, `n` 0): the spell must be learnt and the passive open. False and nothing changed otherwise. Free. */
export function choosePassive(m: Pick<Meta, 'king'>, school: string, spell: SpellId, n: 0 | PassiveN): boolean {
  const node = treeOf(m, school).nodes[spell];
  if (!node) return false;
  if (n === 0) {
    delete node.p;
    return true;
  }
  if (passiveBlock(m, spell, n)) return false;
  node.p = n;
  return true;
}

/** A wave's casts, counted for the passives: each spell cast by hand in the fight's log (an echo or a Decree is not a cast). Changes `m`. */
export function countCasts(m: Pick<Meta, 'king'>, log: readonly { kind: string; id?: string }[] | undefined): void {
  if (!log?.length) return;
  const k = (m.king ??= { xp: 0 });
  for (const e of log) {
    if (e.kind !== 'spell' || !e.id || !(e.id in SPELLS)) continue;
    const c = (k.casts ??= {});
    c[e.id as SpellId] = Math.min(99999, (c[e.id as SpellId] ?? 0) + 1);
  }
}

/** Once a save: a save that had played before the passives (its king has XP) is credited the first passive's casts for every spell it knows
 *  in any king's tree; a new save starts from none. Marked `KingRecord.pcasts`. Changes `m`. */
export function settleCasts(m: Pick<Meta, 'king'>): void {
  const k = (m.king ??= { xp: 0 });
  if (k.pcasts) return;
  k.pcasts = true;
  if (!(k.xp > 0)) return;
  for (const t of Object.values(k.trees ?? {})) {
    for (const id of Object.keys(t?.nodes ?? {}) as SpellId[]) {
      const need = passiveNeed(id, 1).casts;
      const c = (k.casts ??= {});
      c[id] = Math.max(c[id] ?? 0, need);
    }
  }
}

/** The passives a fight carries: each learnt spell's chosen one (a passive no longer open is not carried). */
export function passivesOf(m: Pick<Meta, 'king'>, school: string): Partial<Record<SpellId, PassiveN>> {
  const out: Partial<Record<SpellId, PassiveN>> = {};
  for (const [id, node] of Object.entries(treeOf(m, school).nodes) as [SpellId, { p?: PassiveN }][]) {
    if (node?.p && !passiveBlock(m, id, node.p)) out[id] = node.p;
  }
  return out;
}
