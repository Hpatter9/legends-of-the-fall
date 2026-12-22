// The Eidolon chains' data (EIDOLON-CHAINS, batch 5 of the quests and Eidolons design, `docs/notes/eidolon-chains.md`): the six chains,
// one an Eidolon, easiest first, each with who gives it, what opens it, its parts (a goal, the giver's words as it begins, and the piece
// it gives), the prologue told before it begins and the binding at the end. (Vaelkhar, the sixth Eidolon, had a chain that opened with
// the old Calamity cleared and went with it; VAELKHAR-CHAIN brought it back as the capstone, opened once the other five are bound.) A
// chain with no parts is never offered.
//
// Every story here is plain data in the cinematics' shape (`sceneKit.ts`) or as lines, so the general shot layer can take them over.
// The voice: wry and warm, in British spelling. Pure data: no Pixi, no DOM.

import { say, tell, wide, type CastMember, type Scene } from './sceneKit';
import type { Goal, Need, Reward } from './questData';
import { DUCHESS_CHAIN } from './duchessChain';
import { SEVENTH } from './seventh';

/** A piece of an Eidolon's pact: found by a chain's part, set on the altar at the binding. `art` names a painted gear icon the piece's
 *  sigil borrows until the pieces are painted (`src/art/gear/`). */
export interface PieceDef {
  id: string;
  name: string;
  /** Two lines for its card: what it is, and what it means. */
  lines: readonly [string, string];
  art: string;
}

export interface ChainPart {
  id: string;
  title: string;
  /** The goal in plain words, for the log. */
  text: string;
  goal: Goal;
  /** QUEST-POSSIBLE: a part that cannot be counted until the save meets this (ultimates open at hero level 30), and the lock's words. */
  needs?: Need;
  locked?: string;
  /** The giver's words as the part begins (shown on the chain's card while it is going). */
  begin: string;
  piece: PieceDef;
  /** Paid the moment the part is done (the design: a bronze chest a part). */
  reward: Reward;
}

/** What opens a chain (beside the chain before it bound): a quest need. */
export type ChainOpens = Need;

/** The binding ceremony, beat by beat (ms from its start), as data: the page draws each beat (`eidolonBinding.ts`). */
/** HORN-GIFT: `horn` (the Summoner hands over the War Horn of the first kings, its painting shown) and `hornFull` (the Eidolon fills it)
 *  follow `bound` in the first chain's binding: the horn is the player's from then (`warHorn.ts` `hornHeld`). */
export type BindingBeatKind = 'dark' | 'pieces' | 'circle' | 'rise' | 'name' | 'line' | 'bound' | 'horn' | 'hornFull';
export interface BindingBeat {
  at: number;
  beat: BindingBeatKind;
  /** Who speaks on this beat, if anyone, and the words. */
  who?: 'summoner' | 'eidolon' | 'narrator';
  text?: string;
}

export interface ChainDef {
  id: string;
  /** The Eidolon it binds (`eidolons.ts`). */
  eidolon: string;
  /** Its place: chains open one after another, easiest first. */
  order: number;
  title: string;
  giver: { name: string; title: string };
  opens: ChainOpens;
  /** What opens it, in words, for a card while it sleeps ("the Beast Packs cleared"). */
  opensWords: string;
  /** It ends in a trial, a fight against the Eidolon itself, after its pieces and before the binding (chains 2 to 5, the owner's call).
   *  The trial itself is data in `eidolonTrials.ts`; a chain with the flag and no trial written there ends at the binding. */
  trial: boolean;
  /** The parts in order (none: not written yet, and never offered). */
  parts: readonly ChainPart[];
  /** The story before it begins (the giver's telling), played by the page's scene player. `party` fills the heroes' parts. */
  prologue?: Scene;
  /** The binding's beats, and the line the Eidolon speaks as it is bound. */
  binding?: readonly BindingBeat[];
  /** The Sanctum plaque's words while the chain waits to be heard (missing: the Summoner looks up from the altar). */
  call?: { title: string; line: string };
}

const party = (i: number, x: number, more: Partial<CastMember> = {}): CastMember => ({ role: `party:${i}`, x, facing: 'right', ...more });


/** The Summoner, standing at her altar in the Sanctum (a priestess's figure), and the two heroes who hear her out. One backdrop, the
 *  Sanctum, carries every prologue from its first shot to its last (docs/notes/cine-eidolon.md): the giver walks in rather than the scene
 *  cutting away, and everyone who speaks is on the stage or has a face in the picture. */
const SUMMONER: CastMember = { role: 'unit:priestess', x: 118, facing: 'right', scale: 1.15, name: 'The Summoner' };
const hearers = (): Record<string, CastMember> => ({ summoner: SUMMONER, a: party(0, 250, { facing: 'left' }), b: party(1, 214, { facing: 'left' }) });
/** A still wide shot of the altar, the Summoner and the two heroes all in view, so each line shows who says it. */
const altar = { angle: 'wide', move: 'still', cam: wide(185, 215) } as const;

/** Askel's three pieces. */
export const EMBER_HEART: PieceDef = {
  id: 'emberHeart',
  name: 'The Ember Heart',
  lines: ["In the war-fire, among the bones, a coal that will not go out. It beats, slowly, like something asleep.", 'Warm in the hand, and it does not burn.'],
  art: 'emberAmulet',
};
export const KENNEL_COLLAR: PieceDef = {
  id: 'kennelCollar',
  name: 'The Kennel Collar',
  lines: ["An iron collar the width of a cartwheel, the keep's crest on its buckle.", 'The wolves were keeping it warm for someone.'],
  art: 'ironRing',
};
export const KENNEL_BELL: PieceDef = {
  id: 'kennelBell',
  name: 'The Kennel Bell',
  lines: ["A small silver bell from the Bone Captain's belt: he was the first kings' kennel-master, once.", 'The dead came when he rang it. Something else will come when we do.'],
  art: 'silverBell',
};

/** The prologue of Askel's chain: the Summoner's telling, in the Sanctum, after the Orc Warband falls. The Summoner speaks from the altar
 *  (off the stage: the voice in the scene); the party's first two heroes answer. */
const HEARTH_BELOW: Scene = {
  id: 'eid-askel-prologue',
  title: 'The Hearth Below',
  blurb: "The Summoner tells of the first kings' hound.",
  moment: { kind: 'eidolon', chain: 'askel' },
  place: 'sanctum',
  music: 'solemn',
  cast: hearers(),
  shots: [
    // (establish: the Sanctum, the floor warm underfoot)
    { look: 'temple', cam: wide(185, 215), fx: ['fadeIn', 'glow'], cue: 'earthRumble', caption: 'The Rookery', lines: [tell('The Warlord is down. Under the Rookery floor, something breathes slowly, like a hearth banked for the night.')] },
    // (the characters: the Summoner dry, the heroes unimpressed)
    { ...altar, lines: [say('summoner', 'Did you feel that when the Warlord fell? Heat, under the stones. This keep has not been so warm since the first kings.'), say('a', 'I assumed the braziers.'), say('summoner', 'The braziers do not growl.')] },
    // (the turn: who it is)
    { ...altar, fx: ['glow'], lines: [say('summoner', 'Askel, the Cinderhound. He ran the first kings\' hunts and slept by their hearth. When the pacts broke, he ran into the fire under the hills.'), say('summoner', 'He has been running ever since.')] },
    // (the payoff: why it matters)
    { ...altar, lines: [say('b', 'And he wants to come home.'), say('summoner', 'Every hound does. He needs only to be called the old way.')] },
    // (the handover)
    { ...altar, lines: [say('summoner', 'The ember of his heart, his collar, and the bell that called him to supper. Find them, and I will bind him to the keep.'), say('a', 'Three errands for a dog. Fine.')] },
  ],
};

/** Askel's binding: the pieces on the altar, the bell rung, the circle catching fire, the hound rising behind the altar. */
const ASKEL_BINDING: readonly BindingBeat[] = [
  { at: 0, beat: 'dark' },
  { at: 500, beat: 'pieces', who: 'summoner', text: 'The heart, the collar, the bell. Set them on the altar, and stand well back.' },
  { at: 3000, beat: 'circle', who: 'narrator', text: 'The Summoner rings the kennel bell, once. Every brazier in the Rookery leans towards the altar.' },
  { at: 5400, beat: 'rise' },
  { at: 6600, beat: 'name' },
  { at: 8000, beat: 'line', who: 'eidolon', text: 'A bell I have not heard in three hundred years. I have run a long way, little keep. Blow your horn, and I will run for you.' },
  { at: 12500, beat: 'bound', who: 'narrator', text: 'Bound. The Cinderhound has come home.' },
  // (HORN-GIFT: the horn he asked for is handed over, and he fills it, so the keep can blow it in its very next fight)
  {
    at: 15500,
    beat: 'horn',
    who: 'summoner',
    text: 'He asks for a horn, and the keep has one. The War Horn of the first kings: it called this hound to the hunt for a hundred years, and it has hung silent above this altar since the pacts broke. It is yours now.',
  },
  { at: 22000, beat: 'hornFull', who: 'eidolon', text: 'There. I have breathed my fire into it. Blow it in your next fight, little keep, and I will come running.' },
];

/* ------------------------------------------------------------------ Nivra, the Rime Wyrm (chain 2, `docs/notes/eidolon-chain-2.md`) */

/** Nivra's three pieces. */
export const RIME_SCALE: PieceDef = {
  id: 'rimeScale',
  name: 'The Rime Scale',
  lines: ["Caught in the coarse fur of a pack-lord's back: a scale of blue ice as broad as a shield.", 'It does not melt by the fire. Hold it to your ear and it hums, like a lake freezing.'],
  art: 'relicShard',
};
export const MERE_PEARL: PieceDef = {
  id: 'merePearl',
  name: 'The Mere-Pearl',
  lines: ["In the Warden's chest, where a heart would be: a pearl of black ice the size of a fist.", 'Something turns over inside it, slowly, the way a sleeper turns.'],
  art: 'scryingOrb',
};
export const HELD_BREATH: PieceDef = {
  id: 'heldBreath',
  name: 'The Held Breath',
  lines: ["After the fifth quiet win, frost drew a serpent's eye on the library window, and a grey mist would not leave the glass.", 'Caught in a phial, it frosts the glass from the inside. It is very patient.'],
  art: 'vialOfVigor',
};

/** The hunter, heard over the prologue: their face fills the picture as they speak (the passerby's own portrait, `face:hunter`). */
const HUNTER: CastMember = { role: 'face:hunter', x: 0, facing: 'right', hidden: true, name: 'The hunter' };

/** The prologue of Nivra's chain: the frost-bitten hunter, come down from the north to the Sanctum once the Beast Packs have fallen,
 *  tells why the pack ran south; the Summoner names what sleeps under the ice. The party's first two heroes answer. */
const UNDER_THE_MERE: Scene = {
  id: 'eid-nivra-prologue',
  title: 'Under the Mere',
  blurb: 'A frost-bitten hunter tells why the pack ran south.',
  moment: { kind: 'eidolon', chain: 'nivra' },
  place: 'sanctum',
  music: 'solemn',
  cast: { hunter: HUNTER, ...hearers() },
  shots: [
    // (establish: the Sanctum, with the north's snow blowing in at the door)
    { look: 'temple', cam: wide(185, 215), fx: ['fadeIn'], weather: 'snow', caption: 'The Rookery', lines: [tell('Snow on the Rookery steps, in spring. A hunter has walked down from the north, frost on the hood and two fingers short.')] },
    // (the hunter's face fills the picture as they speak)
    { cam: wide(185, 215), lines: [say('hunter', 'You called the fire-dog home. The whole north heard it. Now call something else.'), say('hunter', 'The pack ran south this winter. Not hunting. Running. From the lake, and what is under the ice.')] },
    { ...altar, lines: [say('a', 'Something bigger than a dog, I take it.'), say('summoner', 'Nivra, the Rime Wyrm. She lay under the northern meres and kept the passes shut, winter after winter, for the first kings.')] },
    { ...altar, fx: ['glow'], lines: [say('summoner', 'When the pacts broke she went down into the cold to sleep it off. Three hundred years is a long nap, even for a wyrm.'), say('b', 'And if she wakes up cross?')] },
    { cam: wide(185, 215), lines: [say('hunter', 'Then be her friend first. Quickly.')] },
    { ...altar, lines: [say('summoner', 'A scale she has shed, the pearl of her cold heart, and the breath she holds. Bring me those, and I will bind her.'), say('b', 'We will take cloaks.')] },
  ],
};

/** Nivra's binding: the pieces on the altar, the breath let out, frost running across the floor in a ring, the wyrm bursting up through
 *  it. The horn is already the keep's (given at Askel's binding), so there are no horn beats. */
const NIVRA_BINDING: readonly BindingBeat[] = [
  { at: 0, beat: 'dark' },
  { at: 500, beat: 'pieces', who: 'summoner', text: 'The scale, the pearl, the breath. Set them on the altar. And put your cloaks on.' },
  { at: 3000, beat: 'circle', who: 'narrator', text: 'The Summoner unstops the phial. Frost runs out across the floor in a ring, and every brazier in the Rookery gutters blue.' },
  { at: 5400, beat: 'rise' },
  { at: 6600, beat: 'name' },
  { at: 8000, beat: 'line', who: 'eidolon', text: 'Three hundred winters under the ice, and I dreamed of your horn in every one. The deep remembers it, little keep. So do I.' },
  { at: 12500, beat: 'bound', who: 'narrator', text: 'Bound. The Rime Wyrm wakes for the keep.' },
];


/* ------------------------------------------------------------------ Aurelan, the Lion of Dawn (chain 3, `docs/notes/eidolon-chain-3.md`) */

/** Aurelan's three pieces. */
export const DAWN_THREAD: PieceDef = {
  id: 'dawnThread',
  name: 'The Dawn-Thread',
  lines: ["Caught on a forest lord's armour: one long hair of living gold, as stiff as wire and warm as a hearth-stone.", 'It lies across your palm like a sunrise on a very small scale.'],
  art: 'phoenixFeather',
};
export const SUN_CROWN: PieceDef = {
  id: 'sunCrown',
  name: 'The Sun-Crown',
  lines: ["In the Eclipse Queen's cold hall, on a plinth of black stone: a crown of beaten gold, spiked like rays.", 'It was cold as a tombstone until you held it. Now it will not stop glowing.'],
  art: 'circlet',
};
export const DAWN_LAMP: PieceDef = {
  id: 'dawnLamp',
  name: 'The Dawn-Lamp',
  lines: ["Gwen's own hearth-lamp, from the tavern door. After the fourth unbroken win it lit itself, and it has not gone out since.", 'It burns without oil. It is, Gwen says, a perfectly good lamp, and she wants it back.'],
  art: 'luckyCharm',
};

/** Gwen Tallow, heard over the prologue: her face fills the picture as she speaks (the quests' own portrait, `face:gwen`). */
const GWEN: CastMember = { role: 'face:gwen', x: 0, facing: 'right', hidden: true, name: 'Gwen Tallow' };

/** The prologue of Aurelan's chain: Gwen Tallow, the tavern-keeper, walks up to the Sanctum once the Wildwood has fallen and the Summoner
 *  names the Lion of Dawn. Her lamps keep going out at dusk, and the dawn has been coming late. The party's first two heroes answer. */
const THE_LATE_DAWN: Scene = {
  id: 'eid-aurelan-prologue',
  title: 'The Late Dawn',
  blurb: 'Gwen Tallow brings word that the dawn is coming late.',
  moment: { kind: 'eidolon', chain: 'aurelan' },
  place: 'sanctum',
  music: 'solemn',
  cast: { gwen: GWEN, ...hearers() },
  shots: [
    { look: 'temple', cam: wide(185, 215), fx: ['fadeIn'], weather: 'motes', caption: 'The Rookery, before sunrise', lines: [tell('Grey light in the Rookery windows. The tavern-keeper has left her bar, her dog and her slate, and walked up the hill in the dark.')] },
    { cam: wide(185, 215), lines: [say('gwen', 'I do not leave the taproom. Ask anyone. Forty years.'), say('gwen', 'But the lamps go out at dusk, every one, lit and trimmed and filled. And the dawn comes late. A little later each day. The cockerel has given up.')] },
    { ...altar, lines: [say('b', 'Then something is wrong.'), say('summoner', 'The Wildwood is quiet, and the quiet lets you hear it. Aurelan, the Lion of Dawn.')] },
    { ...altar, fx: ['glow'], lines: [say('summoner', 'He walked ahead of the sun for the first kings and roared it up over the hill each morning. When the pacts broke he lay down in the dark to wait.'), say('summoner', 'A lion can lose count of nights.')] },
    { ...altar, lines: [say('a', 'And if we wake him?')] },
    { cam: wide(185, 215), lines: [say('gwen', 'Then I shall have lamps again, and I shall stop explaining myself to the cockerel.')] },
    { ...altar, lines: [say('summoner', 'A thread of his mane, the crown he laid down, and a light that has not been put out. Bring me those, and I will bind him.'), say('b', 'We will be back by breakfast. Whenever that is.')] },
  ],
};

/** Aurelan's binding, in gold and rose: the pieces on the altar, the lamp lit, the circle catching like a sunrise, the Lion walking out of it.
 *  The horn is already the keep's, so there are no horn beats. */
const AURELAN_BINDING: readonly BindingBeat[] = [
  { at: 0, beat: 'dark' },
  { at: 500, beat: 'pieces', who: 'summoner', text: 'The thread, the crown, the lamp. Set them on the altar. And shade your eyes.' },
  { at: 3000, beat: 'circle', who: 'narrator', text: 'The lamp flares. Gold and rose run out across the floor in a ring, and every brazier in the Rookery stands up straight, like a sentry.' },
  { at: 5400, beat: 'rise' },
  { at: 6600, beat: 'name' },
  { at: 8000, beat: 'line', who: 'eidolon', text: 'Night is long, little keep, and you lit a lamp in it. I saw it from the far side of the dark. I am coming.' },
  { at: 12500, beat: 'bound', who: 'narrator', text: 'Bound. The Lion of Dawn comes home.' },
];

/* ------------------------------------------------------------------ Voltara, the Copper Goddess (chain 4, `docs/notes/eidolon-chain-4.md`) */

/** Voltara's three pieces. */
export const COPPER_COIL: PieceDef = {
  id: 'copperCoil',
  name: 'The Copper Coil',
  lines: ['Wound round a maze-lord\'s horn like a wedding band: a coil of bright copper wire, warm, and humming on one thin note.', 'Hold it to your ear and it sounds like a storm a very long way off, practising.'],
  art: 'circlet',
};
export const CLOCK_FACE: PieceDef = {
  id: 'clockFace',
  name: 'The Stopped Clock-Face',
  lines: ['From the Copper Works, where the great clock stopped at the very minute the pacts broke: a round face of white enamel and one copper hand.', 'It is still ticking, in a small, sulky way, against your palm.'],
  art: 'luckyCharm',
};
export const STORM_GLASS: PieceDef = {
  id: 'stormGlass',
  name: 'The Storm-Glass',
  lines: ['A bottle of blown glass the Crown\'s own glassmaker sent up. It was empty. After the sixth great strike it was not.', 'A small blue storm turns over and over inside, looking for the cork.'],
  art: 'vialOfVigor',
};

/** The Crown's herald, heard over the prologue: the ruler's own portrait (`face:ruler`), the royal quests' voice. */
const CROWN: CastMember = { role: 'face:ruler', x: 0, facing: 'right', hidden: true, name: 'The Crown' };

/** The prologue of Voltara's chain: a royal courier walks up to the Sanctum with the Crown's charge once the Labyrinth has fallen. The
 *  weathercocks of the keep have been spinning for a week and no rain has come; the Summoner names the Copper Goddess. */
const THE_DRY_STORM: Scene = {
  id: 'eid-voltara-prologue',
  title: 'The Dry Storm',
  blurb: 'A royal courier brings word that the storm will not break.',
  moment: { kind: 'eidolon', chain: 'voltara' },
  place: 'sanctum',
  music: 'solemn',
  cast: { crown: CROWN, ...hearers() },
  shots: [
    { look: 'temple', cam: wide(185, 215), fx: ['fadeIn', 'darken'], weather: 'dust', caption: 'The Rookery, under a bruised sky', lines: [tell('Every weathercock on the keep has spun for a week. The air smells of struck flint, and not a drop of rain has fallen. A royal courier has come up the hill with a sealed charge and a singed moustache.')] },
    { cam: wide(185, 215), lines: [say('crown', 'By the Crown\'s seal, and the Crown\'s patience, which is thin: lightning has struck the same tower seven nights running, and never once the rod.'), say('crown', 'The astronomers say it is looking for something. They have gone to lie down.')] },
    { ...altar, lines: [say('b', 'Seven? Then it is not weather.'), say('summoner', 'No. It is looking for a house. Voltara, the Copper Goddess.')] },
    { ...altar, fx: ['glow'], lines: [say('summoner', 'She married the storm, and the storm kept the house, and she has wandered the sky ever since, looking for the door. The Labyrinth held her wires down for three hundred years. Now the sky is crowded with her.'), say('a', 'And if we give her a door?')] },
    { cam: wide(185, 215), lines: [say('crown', 'Then the Crown shall have a ceiling, and the courier a moustache.')] },
    { ...altar, lines: [say('summoner', 'A coil of her own wire, the face of the clock that stopped, and a storm kept in glass. Bring me those, and I will bind her.'), say('b', 'Gloves, then.')] },
  ],
};

/** Voltara's binding, in copper and electric blue: the pieces laid on the altar, the storm-glass uncorked, the circle crackling, the Goddess stepping down on a bolt. */
const VOLTARA_BINDING: readonly BindingBeat[] = [
  { at: 0, beat: 'dark' },
  { at: 500, beat: 'pieces', who: 'summoner', text: 'The coil, the clock, the glass. Set them on the altar, and stand on something that does not conduct.' },
  { at: 3000, beat: 'circle', who: 'narrator', text: 'The glass is uncorked. Copper and blue run across the floor in a ring, and every brazier in the Rookery stands on end like hair.' },
  { at: 5400, beat: 'rise' },
  { at: 6600, beat: 'name' },
  { at: 8000, beat: 'line', who: 'eidolon', text: 'A door. Oh, a door, and it has a roof on it. I have been so very far above you, little keep. Let me come in out of the weather.' },
  { at: 12500, beat: 'bound', who: 'narrator', text: 'Bound. The Copper Goddess comes in out of the storm.' },
];

/* ------------------------------------------------------------------ Gorm, the Quarry Titan (chain 5, `docs/notes/eidolon-chain-5.md`) */

/** Gorm's three pieces. */
export const EMBER_CRACK: PieceDef = {
  id: 'emberCrack',
  name: 'The Ember-Crack',
  lines: ['Prised out of a pit-lord\'s horn: a flake of grey quarry stone with one crack of orange running through it, still warm.', 'It is the colour of a forge a long way down, and it pulses once a minute, as if it were counting.'],
  art: 'relicShard',
};
export const MASONS_MARK: PieceDef = {
  id: 'masonsMark',
  name: "The Mason's Mark",
  lines: ['A dressed block from the foundations of the keep, with a mark cut deep in one face: a very large G, and under it, smaller, "built this".', 'It was face down in the dark for three hundred years, and nobody thought to turn it over.'],
  art: 'stoneIdol',
};
export const KNOCKING_STONE: PieceDef = {
  id: 'knockingStone',
  name: 'The Knocking-Stone',
  lines: ['Duchess\'s own: the round grey stone she has been butting at dawn for a month, because it knocked back.', 'Once the party had taken a proper beating it started to hum, low, like a very large door being thought about.'],
  art: 'ironRing',
};


/** The prologue of Gorm's chain: Duchess the goat leads the party out to the keep's own foundation stone once the Infernal Host has fallen.
 *  She has headbutted one stone at every dawn for a month, and it has started to answer; the Summoner names the Quarry Titan. */
const A_GOAT_OF_CONSEQUENCE: Scene = {
  id: 'eid-gorm-prologue',
  title: 'A Goat of Consequence',
  blurb: 'Duchess shows the keep a stone that knocks back.',
  moment: { kind: 'eidolon', chain: 'gorm' },
  place: 'sanctum',
  music: 'solemn',
  cast: { duchess: { role: 'duchess', x: 190, facing: 'left', hidden: true, name: 'Duchess' }, ...hearers() },
  shots: [
    { look: 'temple', cam: wide(185, 215), fx: ['fadeIn'], caption: 'The Rookery, at the foot of the keep', acts: [{ who: 'duchess', enter: 190, from: 330 }], lines: [tell('A goat has walked up the Rookery steps with great purpose. She does not appear to have been invited. She does not appear to need to be.')] },
    { ...altar, lines: [say('duchess', 'Mehh.'), say('a', 'She says she has been butting one stone at the corner of the keep. Every dawn for a month.'), say('b', 'That is not unusual, for her.')] },
    { ...altar, lines: [say('duchess', 'MEHH.'), say('a', 'She would like it noted that it knocked back.')] },
    { ...altar, fx: ['glow'], lines: [say('summoner', 'It is not a stone. Or it is, but only the part of him that shows. Gorm, the Quarry Titan.'), say('summoner', 'He cut the hill for the first kings and raised this keep out of it, block by block, and then forgot to mention it. The hill under your walls is him.')] },
    { ...altar, lines: [say('a', 'We have been living on a person.'), say('b', 'A very patient person.')] },
    { ...altar, lines: [say('summoner', 'A flake of his fire, the mark he cut in his first block, and the stone that knocked. Bring me those, and I will bind him.'), say('duchess', 'Meh.'), say('a', 'She wants a cabbage. For services.')] },
  ],
};

/** Gorm's binding, in stone grey, moss green and ember orange: the pieces on the altar, the foundation-stone cracking along its seams, the circle rising like a hill. */
const GORM_BINDING: readonly BindingBeat[] = [
  { at: 0, beat: 'dark' },
  { at: 500, beat: 'pieces', who: 'summoner', text: 'The flake, the mark, the stone. Set them on the altar, and mind your feet: the altar is about to be very slightly higher.' },
  { at: 3000, beat: 'circle', who: 'narrator', text: 'The floor of the Rookery lifts, quite slowly, the way a hill does. Orange runs along the seams of the flagstones in a ring, and every brazier is nudged half a pace to the left.' },
  { at: 5400, beat: 'rise' },
  { at: 6600, beat: 'name' },
  { at: 8000, beat: 'line', who: 'eidolon', text: 'I built a keep. I meant to tell somebody. It has been three hundred years and the grass is very comfortable. I will get up now.' },
  { at: 12500, beat: 'bound', who: 'narrator', text: 'Bound. The Quarry Titan gets up off the hill.' },
];

/* ------------------------------------------------------------------ Vaelkhar, the Dragon King (chain 6, VAELKHAR-CHAIN, `docs/notes/vaelkhar-chain.md`) */

// (His chain first opened with the old Calamity cleared, and went with it (CALAMITY-GONE). It is back as the capstone: it opens once the
//  other five are bound, the Summoner gives it, and its parts are run on the Yokai Night Parade, the army after Gorm's Infernal Host. The
//  ids of its pieces, prologue, parts, battle and trial are the old ones, so a film made for it later finds them where they were.)

/** Vaelkhar's five pieces. */
export const BLACK_SCALE: PieceDef = {
  id: 'blackScale',
  name: 'The Black Scale',
  lines: ['Carried at the head of the night parade as a lantern: one black scale as broad as a shield, with violet showing through the cracks.', 'It is cold on the outside and humming on the inside, like a very large cat that has decided to put up with you.'],
  art: 'relicShard',
};
export const UNANSWERED_LETTER: PieceDef = {
  id: 'unansweredLetter',
  name: 'The Unanswered Letter',
  lines: ['From the keep\'s oldest guest wing: a letter sealed in violet wax, addressed in a very large hand "To the Keep. Re: my things."', 'It has been delivered, and not answered, for three hundred years. The seal is still warm. The tone, on opening, is polite.'],
  art: 'scholarScroll',
};
export const CROWN_TINE: PieceDef = {
  id: 'crownTine',
  name: 'The Crown-Tine',
  lines: ['One golden spike of a dragon\'s crown, sent to the keep as a deposit and spent, at some point, on something. It came back when the keep had earned a ransom\'s worth of damage.', 'It is warm to hold, and very slightly smug about it.'],
  art: 'moonPendant',
};
export const VIOLET_SEAL: PieceDef = {
  id: 'violetSeal',
  name: 'The Violet Seal',
  lines: ['A disc of violet wax the size of a coaster, with a crack through the crest. It sealed his travelling-case, which the Oni King had been using as a footstool, and came away when the parade was cleared properly.', 'It is polite. It is also, now, evidence.'],
  art: 'moonPendant',
};
export const OPEN_LEDGER: PieceDef = {
  id: 'openLedger',
  name: 'The Open Ledger',
  lines: ['A page torn from the guest wing\'s ledger, the one that never closed. The armies\' lords had passed it from hand to hand for three hundred years.', 'The last line says, in a very large hand: "paid in full, in kind".'],
  art: 'scholarScroll',
};

/** The prologue of Vaelkhar's chain: with five pacts on the altar, the sixth alcove of the Pact Gallery, empty since the pacts broke, cracks
 *  with violet light, and the Summoner names the guest who left his things in the keep. The party's first two heroes answer. */
const THE_GUESTS_THINGS: Scene = {
  id: 'eid-vaelkhar-prologue',
  title: "The Guest's Things",
  blurb: 'The sixth alcove cracks, and the Summoner tells of a very large guest.',
  moment: { kind: 'eidolon', chain: 'vaelkhar' },
  place: 'sanctum',
  music: 'solemn',
  cast: hearers(),
  shots: [
    // (establish: five pacts burning, and the empty sixth seat cracking with violet light)
    { look: 'temple', cam: wide(185, 215), fx: ['fadeIn', 'darken'], weather: 'embers', caption: 'The Rookery', lines: [tell('Five pacts burn on the altar now. Behind them the sixth alcove, empty since the pacts broke, has cracked down the middle, and violet light is coming through it, very politely.')] },
    { ...altar, lines: [say('a', 'Five bound, and the horn still will not sit quiet.'), say('summoner', 'It is not the horn. It is the five. Look: every one of them is facing east.')] },
    // (the turn: who it is)
    { ...altar, fx: ['glow'], lines: [say('summoner', 'Vaelkhar, the Dragon King. He flew over the first kings\' walls as an invited guest, for one night, and fell asleep in the east wing as the pacts broke.'), say('a', 'Is he angry?')] },
    { ...altar, lines: [say('summoner', 'He is a king. It comes out the same. He left his things here, and he has wondered for three hundred years whether it is rude to ask for them back.'), say('summoner', 'Now his old friends answer our horn, he has asked.')] },
    { ...altar, lines: [say('b', 'The others were guardians. What is he?'), say('summoner', 'The one they answered to.')] },
    // (the handover)
    { ...altar, lines: [say('summoner', 'His scale, his letter, a tine of his crown, the seal of his travelling-case and the last page of his ledger. Bring me those, and he will test you, and then I will bind him.'), say('b', 'We will write back. Politely.')] },
  ],
};

/** Vaelkhar's binding, in void purple and black: the pieces laid on the altar, the windows going dark one pane at a time, a ring of violet fire,
 *  the Dragon King under a crown of night. The horn is already the keep's, so there are no horn beats. */
const VAELKHAR_BINDING: readonly BindingBeat[] = [
  { at: 0, beat: 'dark' },
  { at: 500, beat: 'pieces', who: 'summoner', text: 'The scale, the letter, the tine, the seal, the ledger. Set them on the altar. All his things but one: the heart, the keep may keep, and he has asked for a receipt.' },
  { at: 3000, beat: 'circle', who: 'narrator', text: 'The windows go dark, one pane at a time. A ring of violet fire stands up on the Rookery floor, and for a moment the whole keep is under a crown.' },
  { at: 5400, beat: 'rise' },
  { at: 6600, beat: 'name' },
  { at: 8000, beat: 'line', who: 'eidolon', text: 'I came as a guest, and I left my things, and you kept them dusted. That is more than a king may ask of a keep. Kneel, little king. No. Do not kneel. Stand, and watch.' },
  { at: 12500, beat: 'bound', who: 'narrator', text: 'Bound. The Dragon King comes for his things, and stays for the company. The sixth alcove is full.' },
];

/* ------------------------------------------------------------------ the harder chains' extra pieces (Q9, `docs/notes/eidolon-chains-hard.md`) */

/** Each chain gained two parts after its old three (the old ones keep their places, so a chain in progress keeps its part); each part
 *  gives a piece of its own, borrowing a painted gear icon like the rest. */
export const HUNT_WHISTLE: PieceDef = {
  id: 'huntWhistle',
  name: "The Huntsman's Whistle",
  lines: ['A whistle of bone, cut for a hound\'s ear and no one else\'s. It was found in the ashes of a war-camp that burned and did not stay burned.', 'You cannot hear it. Every dog in the keep can.'],
  art: 'warDrum',
};
export const HEARTH_BRAND: PieceDef = {
  id: 'hearthBrand',
  name: 'The Hearth-Brand',
  lines: ['A log from the first kings\' hearth, black outside and red in the grain. It was waiting at the end of the hardest run.', 'Put it on the fire and the fire sits up.'],
  art: 'emberWand',
};
export const FROZEN_TEAR: PieceDef = {
  id: 'frozenTear',
  name: 'The Frozen Tear',
  lines: ['One drop of the mere, caught before it fell and frozen as it hung. It was left for whoever came through the pack without once falling whole.', 'It is not sad. It is only very cold, and very exact.'],
  art: 'sapphireRing',
};
export const WYRM_LULLABY: PieceDef = {
  id: 'wyrmLullaby',
  name: "The Wyrm's Lullaby",
  lines: ['A scrap of old music, written on thin ice and folded up. It is the tune the first kings hummed so that she would sleep through the thaw.', 'You are meant to hum it quietly. Quietly.'],
  art: 'healerLyre',
};
export const MORNING_RING: PieceDef = {
  id: 'morningRing',
  name: 'The Morning Ring',
  lines: ['A ring of gold that was left on a stump at the grove\'s end. It has not been there overnight, because it has never been night where it lies.', 'It is warm. It is also, a little, smug.'],
  art: 'rubyRing',
};
export const COCKS_SPUR: PieceDef = {
  id: 'cocksSpur',
  name: "The First Cock's Spur",
  lines: ['A silver spur from the bird that crowed the first dawn, and every dawn after, until the pacts broke and it lost its nerve.', 'It would like to be asked back.'],
  art: 'bootsOfHaste',
};
export const STORM_ROD: PieceDef = {
  id: 'stormRod',
  name: 'The Storm-Rod',
  lines: ['A copper rod, struck once and left standing in the middle of the maze. The whole Labyrinth had grown crooked round it.', 'It hums when a party comes through with its purse unspent.'],
  art: 'stormStaff',
};
export const LAST_SPARK: PieceDef = {
  id: 'lastSpark',
  name: 'The Last Spark',
  lines: ['A bead of lightning, bottled by a glassmaker who refused to say how. It waits until two of the Labyrinth\'s lords have gone down in front of it.', 'It will not be rushed. It will, however, be delivered.'],
  art: 'swiftElixir',
};
export const QUARRY_BELL: PieceDef = {
  id: 'quarryBell',
  name: "The Goat's Bell",
  lines: ['A cracked bell on a leather strap, with a chew-mark in the leather. The pit-lords had it for a trophy. She wants it back, and says so, loudly.', 'It rings in a different key every time you pick it up.'],
  art: 'silverBell',
};
export const PLUMB_LINE: PieceDef = {
  id: 'plumbLine',
  name: "The Mason's Plumb-Line",
  lines: ['A lead weight on a waxed cord, dropped at the Host\'s last gate and found hanging dead straight in a hall where nothing else is.', 'It points down. It always has. It would like you to do the same.'],
  art: 'emeraldBand',
};

/** The six chains, easiest first. */
export const CHAINS: readonly ChainDef[] = [
  {
    id: 'askel',
    eidolon: 'askel',
    order: 1,
    title: 'The Hound Comes Home',
    giver: { name: 'The Summoner', title: 'Keeper of the old pacts' },
    opens: { kind: 'army', army: 'orcs' },
    opensWords: 'the Orc Warband cleared',
    trial: false,
    prologue: HEARTH_BELOW,
    binding: ASKEL_BINDING,
    parts: [
      {
        id: 'askel1',
        title: 'Embers of the Warband',
        text: 'Beat the Orc Warlord (wave 15) on Hard, with no hero falling',
        goal: { kind: 'bossDown', n: 1, army: 'orcs', boss: ['orcWarlord'], tier: 1, flawless: true },
        begin: 'The heat rose when the Warlord fell. Whatever the orcs carry, they keep it by their war-fire. Make him fall again, on Hard this time, and bring everyone home. The ashes are particular.',
        piece: EMBER_HEART,
        reward: { chest: 'bronze' },
      },
      {
        id: 'askel2',
        title: 'The Kennel Fires',
        text: 'Win the quest battle The Kennel Fires (Ravi or Natsu fights; any starter hero may stand in)',
        goal: { kind: 'battle', n: 1, battle: 'kennelFires' },
        begin: "The first kings' kennels stood on the hill to the south. They burned when the old pacts broke, and they are burning still. Something has made its den there.",
        piece: KENNEL_COLLAR,
        reward: { chest: 'bronze' },
      },
      {
        id: 'askel3',
        title: "The Kennel-Master's Bell",
        text: "Fell the Bone Captain (the Undead Legion's eighth wave) on Hard, with no sellsword hired at the cart in the run",
        goal: { kind: 'bossDown', n: 1, army: 'undead', boss: ['boneCaptain'], tier: 1, noHires: true },
        begin: 'One thing more: the bell that called him to supper. The kennel-master was buried with it, and the Legion does not leave the buried alone. On Hard, and with the party you came with, no sellsword off the cart: he was never one for hired hands.',
        piece: KENNEL_BELL,
        reward: { chest: 'bronze' },
      },
      {
        id: 'askel4',
        title: "The Long Run",
        text: "Clear the Orc Warband whole on Hard with the whole party never falling",
        goal: { kind: 'clearArmy', n: 1, army: 'orcs', tier: 1, noHeart: true },
        begin: "The bell is not the end of it. A hound does not come for a keep that gives up a wave at the first bite. Run the Warband from its first gate to its last, on Hard, and do not let the whole party fall on the way. He is counting.",
        piece: HUNT_WHISTLE,
        reward: { chest: 'bronze' },
      },
      {
        id: 'askel5',
        title: "Run With the Hound",
        text: "Win 6 army waves on Hard without firing an ultimate",
        goal: { kind: 'wavesWon', n: 6, mode: 'army', tier: 1, noUlts: true },
        begin: "Last, and I will be plain: he wants to see you run. Six fights on Hard, and no great strikes: just heroes, feet and teeth. A hound respects a pack that can hunt without a horn.",
        piece: HEARTH_BRAND,
        reward: { chest: 'bronze' },
      },
    ],
  },
  // (the rails: what opens each, who gives it, and its trial; their parts, pieces and stories come with their batches)
  {
    id: 'nivra',
    eidolon: 'nivra',
    order: 2,
    title: 'What Sleeps Under the Mere',
    giver: { name: 'A frost-bitten hunter', title: 'Passing the camp' },
    opens: { kind: 'army', army: 'beasts' },
    opensWords: 'the Beast Packs cleared',
    // (EIDOLON-TRIAL: after the three pieces, the trial against Nivra herself on the Glass Mere, `eidolonTrials.ts`; then the binding)
    trial: true,
    prologue: UNDER_THE_MERE,
    binding: NIVRA_BINDING,
    call: { title: 'A frost-bitten hunter waits by the altar', line: 'Down from the north, with snow on the boots · tap to listen' },
    parts: [
      {
        id: 'nivra1',
        title: 'The Pack That Ran',
        text: 'Beat a Beast Packs boss on Hard, with no hero falling: the Alpha Werewolf (wave 8) or the Boar King (wave 15)',
        goal: { kind: 'bossDown', n: 1, army: 'beasts', boss: ['alphaWolf', 'boarKing'], tier: 1, flawless: true },
        begin: 'The big ones ran first. Ran from something. Beat one again, on Hard, and bring your own home. Then look in its fur. Whatever it rolled in, it rolled in up north.',
        piece: RIME_SCALE,
        reward: { chest: 'bronze' },
      },
      {
        id: 'nivra2',
        title: 'The Glass Mere',
        text: 'Win the quest battle The Glass Mere (Ayame or Kenji fights; any starter hero may stand in)',
        goal: { kind: 'battle', n: 1, battle: 'glassMere' },
        begin: 'The mere where she sleeps. Frozen like glass, a mile across. Things walk on it now. Things made of the ice. They do not like visitors.',
        piece: MERE_PEARL,
        reward: { chest: 'bronze' },
      },
      {
        id: 'nivra3',
        title: 'Hold Your Breath',
        text: "Win 5 army waves without casting a king's spell or firing an ultimate",
        goal: { kind: 'wavesWon', n: 5, mode: 'army', noSpells: true, noUlts: true },
        begin: "Last thing. She does not come to noise. My grandmother said: win quiet. No king's thunder, no king's fire. Five fights, no great strikes either. Then breathe on a window.",
        piece: HELD_BREATH,
        reward: { chest: 'bronze' },
      },
      {
        id: 'nivra4',
        title: "Through the Pack",
        text: "Clear the Beast Packs whole on Hard with the whole party never falling",
        goal: { kind: 'clearArmy', n: 1, army: 'beasts', tier: 1, noHeart: true },
        begin: "One tear, they say, and she lets it fall for a keep that crosses her whole country without once turning back. All of the Packs, then, on Hard. Do not let the whole party fall. She will know.",
        piece: FROZEN_TEAR,
        reward: { chest: 'bronze' },
      },
      {
        id: 'nivra5',
        title: "The Quiet Bosses",
        text: "Beat 2 Beast Packs bosses on Hard without casting a king's spell",
        goal: { kind: 'bossDown', n: 2, army: 'beasts', tier: 1, noSpells: true },
        begin: "The last of it is a lullaby, and it goes to whoever can drop two of the Packs' lords without a word of thunder. Hard, mind. She sleeps lightly, but not as lightly as that.",
        piece: WYRM_LULLABY,
        reward: { chest: 'bronze' },
      },
    ],
  },
  {
    id: 'aurelan',
    eidolon: 'aurelan',
    order: 3,
    title: 'The Late Dawn',
    giver: { name: 'Gwen Tallow', title: 'Keeper of the keep’s hall' },
    opens: { kind: 'army', army: 'wildwood' },
    opensWords: 'the Wildwood cleared',
    // (EIDOLON-TRIAL: after the three pieces, the trial against Aurelan himself on the Dawn Hill, `eidolonTrials.ts`; then the binding)
    trial: true,
    prologue: THE_LATE_DAWN,
    binding: AURELAN_BINDING,
    call: { title: 'Gwen Tallow waits by the altar', line: 'Come up the hill in the dark, with her slate under her arm · tap to listen' },
    parts: [
      {
        id: 'aurelan1',
        title: 'Gold in the Grove',
        text: 'Beat a Wildwood boss on Hard, with no hero falling: the Thorn Warden (wave 5), the Wood Raider (wave 10) or the Grove Spearlord (wave 15)',
        goal: { kind: 'bossDown', n: 1, army: 'wildwood', boss: ['forestBoss1', 'forestBoss2', 'forestBoss3'], tier: 1, flawless: true },
        begin: "The forest lords have been up before dawn for three hundred years, and they have not slept since. Beat one again, on Hard, and lose no one doing it. Look in its armour. Whatever it keeps, it keeps the way a magpie does.",
        piece: DAWN_THREAD,
        reward: { chest: 'bronze' },
      },
      {
        id: 'aurelan2',
        title: 'The Sunless Shrine',
        text: 'Win the quest battle The Sunless Shrine (Kwame or Minh fights; any starter hero may stand in)',
        goal: { kind: 'battle', n: 1, battle: 'sunlessShrine' },
        begin: "There is a shrine out east where the sun never rises: shuttered, they say, by someone who prefers it. The Lion's crown was put away there. Mind the gorgons. They like it dark.",
        piece: SUN_CROWN,
        reward: { chest: 'bronze' },
      },
      {
        id: 'aurelan3',
        title: 'Not One on the Floor',
        text: 'Win 4 army waves on Hard with no hero falling',
        goal: { kind: 'wavesWon', n: 4, flawless: true, tier: 1, mode: 'army' },
        begin: "Last thing, and it is my lamp. Take it round with you. It only burns for a party that brings everyone home, and it has opinions. Four fights on Hard, and not one of yours on the floor.",
        piece: DAWN_LAMP,
        reward: { chest: 'bronze' },
      },
      {
        id: 'aurelan4',
        title: "The Whole Wood",
        text: "Clear the Wildwood whole on Hard with the whole party never falling",
        goal: { kind: 'clearArmy', n: 1, army: 'wildwood', tier: 1, noHeart: true },
        begin: "The lamp wants to see a whole night through, and a night in that wood is fifteen fights long. Take the Wildwood from end to end, on Hard, and do not let the whole party fall. If you do, the lamp goes out, and I will have to say I told you so.",
        piece: MORNING_RING,
        reward: { chest: 'bronze' },
      },
      {
        id: 'aurelan5',
        title: "Before the Cock Crows",
        text: "Beat 2 Wildwood bosses on Hard with no sellsword hired at the cart in the run",
        goal: { kind: 'bossDown', n: 2, army: 'wildwood', tier: 1, noHires: true },
        begin: "He will not come till the first cock has been sent for, and the first cock has been sulking in the grove ever since. Bring two of the wood's lords down on Hard, with your own party and no sellsword off the cart, and he may feel flattered enough to crow.",
        piece: COCKS_SPUR,
        reward: { chest: 'bronze' },
      },
    ],
  },
  {
    id: 'voltara',
    eidolon: 'voltara',
    order: 4,
    title: 'The Dry Storm',
    giver: { name: 'The Crown', title: 'A Royal charge' },
    opens: { kind: 'army', army: 'labyrinth' },
    opensWords: 'the Labyrinth cleared',
    // (EIDOLON-TRIAL: after the three pieces, the trial against Voltara herself on the Lightning Heights, `eidolonTrials.ts`; then the binding)
    trial: true,
    prologue: THE_DRY_STORM,
    binding: VOLTARA_BINDING,
    call: { title: 'A royal courier waits by the altar', line: 'Come up the hill with a singed moustache and a sealed charge · tap to listen' },
    parts: [
      {
        id: 'voltara1',
        title: 'Wire in the Maze',
        text: 'Beat a Labyrinth boss on Hard, with no hero falling: the Gorgon Queen (wave 8) or the Minotaur Champion (wave 15)',
        goal: { kind: 'bossDown', n: 1, army: 'labyrinth', boss: ['gorgonQueen', 'minotaurChampion'], tier: 1, flawless: true },
        begin: "The Labyrinth's lords kept her copper wire down there for three hundred years, and wore it like jewellery. Beat one again, on Hard, with everyone upright, and look in its horns, its hair, its hems.",
        piece: COPPER_COIL,
        reward: { chest: 'bronze' },
      },
      {
        id: 'voltara2',
        title: 'The Copper Works',
        text: 'Win the quest battle The Copper Works (Kwame or Minh fights; any starter hero may stand in)',
        goal: { kind: 'battle', n: 1, battle: 'copperWorks' },
        begin: "East of the keep stand the old Copper Works, where the great clock stopped on the minute the pacts broke. Its warden has stood guard over the face ever since. He will not have noticed the pacts are over.",
        piece: CLOCK_FACE,
        reward: { chest: 'bronze' },
      },
      {
        id: 'voltara3',
        title: 'Thunder on Demand',
        text: "Fire 6 ultimates in army fights where no king's spell is cast",
        goal: { kind: 'ults', n: 6, mode: 'army', noSpells: true },
        // (QUEST-POSSIBLE: ultimates open at hero level 30, `ULT_LEVEL` (a test holds them equal); the Labyrinth that opens the chain is set for level 16)
        needs: { kind: 'level', n: 30 },
        locked: 'Opens with a hero at level 30, when ultimates can be fired',
        begin: "Last, a vessel. The Crown's glassmaker has blown a flask, and it wants to be filled with something that has been shouted. Six great strikes, and no borrowed thunder from the king: the glass is particular about its sources.",
        piece: STORM_GLASS,
        reward: { chest: 'bronze' },
      },
      {
        id: 'voltara4',
        title: "The Straight Road",
        text: "Clear the Labyrinth whole on Hard with the whole party never falling",
        goal: { kind: 'clearArmy', n: 1, army: 'labyrinth', tier: 1, noHeart: true },
        begin: "The rod only hums for a party that walks the Labyrinth straight through: every turn, every gate, no falling in a heap. It is on Hard now, I am told. Even the walls are in a mood.",
        piece: STORM_ROD,
        reward: { chest: 'bronze' },
      },
      {
        id: 'voltara5',
        title: "Both Lords, One Storm",
        text: "Beat 2 Labyrinth bosses on Hard with no hero falling and no sellsword hired at the cart in the run",
        goal: { kind: 'bossDown', n: 2, army: 'labyrinth', tier: 1, flawless: true, noHires: true },
        begin: "One spark more, and it comes out of the maze's lords. Two of them, on Hard, and your party your own: no one fallen, no sellsword off the cart. The glassmaker says the spark can tell.",
        piece: LAST_SPARK,
        reward: { chest: 'bronze' },
      },
    ],
  },
  {
    id: 'gorm',
    eidolon: 'gorm',
    order: 5,
    title: 'A Goat of Consequence',
    giver: { name: 'Duchess', title: 'A goat of consequence' },
    opens: { kind: 'army', army: 'infernal' },
    opensWords: 'the Infernal Host cleared',
    // (EIDOLON-TRIAL: after the three pieces, the trial against Gorm himself in the Old Quarry, `eidolonTrials.ts`; then the binding)
    trial: true,
    prologue: A_GOAT_OF_CONSEQUENCE,
    binding: GORM_BINDING,
    call: { title: 'A goat stands on the altar', line: 'Come out to the foundation stone, where something is knocking back · tap to listen' },
    parts: [
      {
        id: 'gorm1',
        title: 'Fire in the Stone',
        text: 'Beat an Infernal Host boss on Hard, with no hero falling: the Devil Leader (wave 8) or the Demon Lord (wave 15)',
        goal: { kind: 'bossDown', n: 1, army: 'infernal', boss: ['devilLeader', 'demonLord'], tier: 1, flawless: true },
        begin: "The pit-lords dug their hall under his quarry and wore a piece of him home. Mehh. (She means the horns. Beat one again, on Hard, and bring everyone home. Then look in them.)",
        piece: EMBER_CRACK,
        reward: { chest: 'bronze' },
      },
      {
        id: 'gorm2',
        title: 'The Buried Foundation',
        text: 'Win the quest battle The Buried Foundation (Kwame or Minh fights; any starter hero may stand in)',
        goal: { kind: 'battle', n: 1, battle: 'buriedFoundation' },
        begin: "Under the keep there is a cellar nobody has opened, and in the cellar a clerk of works who was never told it was over. Mehh. (He has a clipboard. It is stone. She does not like him.)",
        piece: MASONS_MARK,
        reward: { chest: 'bronze' },
      },
      {
        id: 'gorm3',
        title: 'Stand Your Ground',
        text: 'Take 25,000 damage across Hard army fights that you win with no hero falling',
        goal: { kind: 'tally', n: 25000, stat: 'taken', tier: 1, flawless: true },
        begin: "Last, the stone that knocked. It will only hum for a party that has been properly hit and has not moved house. Mehh. (Twenty-five thousand knocks, on Hard, and not one of you down. She will be supervising from the trough.)",
        piece: KNOCKING_STONE,
        reward: { chest: 'bronze' },
      },
      {
        id: 'gorm4',
        title: "The Pit, End to End",
        text: "Clear the Infernal Host whole on Hard with the whole party never falling",
        goal: { kind: 'clearArmy', n: 1, army: 'infernal', tier: 1, noHeart: true },
        begin: "Mehh. (Her bell is in the Host's hall, at the very back. She wants the whole of it cleared in one go, on Hard, and the party never all down: a goat does not get up twice.)",
        piece: QUARRY_BELL,
        reward: { chest: 'bronze' },
      },
      {
        id: 'gorm5',
        title: "Plumb and True",
        text: "Win 5 army waves on Hard with no hero falling and no sellsword hired at the cart in the run",
        goal: { kind: 'wavesWon', n: 5, mode: 'army', tier: 1, flawless: true, noHires: true },
        begin: "Mehh. (The last piece is a plumb-line. She says the quarry only trusts a party that stands straight: five fights on Hard, nobody fallen, no sellsword off the cart. She will check it with her horns.)",
        piece: PLUMB_LINE,
        reward: { chest: 'bronze' },
      },
    ],
  },  {
    id: 'vaelkhar',
    eidolon: 'vaelkhar',
    order: 6,
    title: "The Guest's Things",
    giver: { name: 'The Summoner', title: 'Before the sixth alcove' },
    // (VAELKHAR-CHAIN: the capstone, once the other five are bound; the chains go one at a time, so Gorm's binding is what opens it)
    opens: { kind: 'bound', eidolons: ['askel', 'nivra', 'aurelan', 'voltara', 'gorm'] },
    opensWords: 'the other five Eidolons bound',
    // (EIDOLON-TRIAL: after the pieces, the trial against Vaelkhar himself on the Black Summit, `eidolonTrials.ts`; then the binding)
    trial: true,
    prologue: THE_GUESTS_THINGS,
    binding: VAELKHAR_BINDING,
    call: { title: 'The sixth alcove has cracked', line: 'Violet light, and five Eidolons facing east · tap to listen' },
    parts: [
      {
        id: 'vaelkhar1',
        title: 'The Parade\'s Lantern',
        text: 'Beat a Yokai Night Parade boss with no hero falling: the Nine-Tailed Fox (wave 8) or the Oni King (wave 15)',
        // (VAELKHAR-CHAIN: on Normal, not Hard as Gorm's are on the Host: the Night Parade on Hard is out of reach for a party that has
        //  just bound Gorm (no clear in 25 tries at levels 55 to 65; `npm run balance -- --deep`, docs/notes/vaelkhar-chain.md))
        goal: { kind: 'bossDown', n: 1, army: 'yokai', boss: ['nineTails', 'oniKing'], flawless: true },
        begin: "He shed a scale over every land he flew across on his way in, and the night parade has carried one at its head ever since, for a lantern. Beat one of its lords, with everyone upright, and take the lantern down.",
        piece: BLACK_SCALE,
        reward: { chest: 'bronze' },
      },
      {
        id: 'vaelkhar2',
        title: 'The Guest Wing',
        text: 'Win the quest battle The Guest Wing (Kwame or Minh fights; any starter hero may stand in)',
        goal: { kind: 'battle', n: 1, battle: 'guestWing' },
        begin: "The oldest wing of the keep has a door at the end of it, and a chamberlain who was told to keep the guest's things until he came back for them. Nobody has told him the guest checked out. Be gentle. No. Do not be gentle.",
        piece: UNANSWERED_LETTER,
        reward: { chest: 'bronze' },
      },
      {
        id: 'vaelkhar3',
        title: "A King's Ransom",
        text: "Deal 200,000 damage across Hard army fights, casting no king's spell in them",
        goal: { kind: 'tally', n: 200000, stat: 'dealt', mode: 'army', tier: 1, noSpells: true },
        begin: "Then a tine of his crown. It was sent to the keep as a deposit and spent, at some point, on something. It comes back for a king's ransom of damage: two hundred thousand, on Hard, and no spell of the king's. He wants it paid in your own coin.",
        piece: CROWN_TINE,
        reward: { chest: 'bronze' },
      },
      {
        id: 'vaelkhar4',
        title: 'The Parade, Properly',
        text: 'Clear the Yokai Night Parade whole with the whole party never falling',
        goal: { kind: 'clearArmy', n: 1, army: 'yokai', noHeart: true },
        begin: "His travelling-case is in the night parade, at the very back, under the Oni King's feet. The seal on it only comes away for a parade cleared properly: every wave, and the party never all down.",
        piece: VIOLET_SEAL,
        reward: { chest: 'bronze' },
      },
      {
        id: 'vaelkhar5',
        title: 'Paid in Kind',
        text: 'Beat 3 army bosses on Hard with no hero falling and no ultimate fired',
        goal: { kind: 'bossDown', n: 3, mode: 'army', tier: 1, flawless: true, noUlts: true },
        begin: "Last, the ledger. Its final page asks for three of the armies' lords, on Hard, nobody fallen and no great strikes: a guest's account is settled quietly, he says. I think he means it kindly.",
        piece: OPEN_LEDGER,
        reward: { chest: 'bronze' },
      },
    ],
  },
];

/** What opens a chain, in full, to follow "opens with": the chain's own words, and the Eidolon before it where those words don't already
 *  say so (Vaelkhar's name all five). */
export const opensWith = (c: ChainDef): string => `${c.opensWords}${c.order > 1 && c.opens.kind !== 'bound' ? ' and the Eidolon before it bound' : ''}`;

const SEVEN: readonly ChainDef[] = [...CHAINS, DUCHESS_CHAIN];
/** DUCHESS-EIDOLON: the chains the game has now: the six, and Duchess's while her switch is on. */
export const chains = (): readonly ChainDef[] => (SEVENTH.on ? SEVEN : CHAINS);
/** Whether a chain is still a secret of the six being bound: Duchess's, until then. */
export const hiddenChain = (c: ChainDef, sixDone: boolean): boolean => c === DUCHESS_CHAIN && !sixDone;
export const chainById = (id: string): ChainDef | undefined => chains().find((c) => c.id === id);
/** The chain that binds an Eidolon. */
export const chainOfEidolon = (eidolon: string): ChainDef | undefined => chains().find((c) => c.eidolon === eidolon);
/** Every piece of every chain written, by id. */
export const PIECES: ReadonlyMap<string, PieceDef> = new Map(SEVEN.flatMap((c) => c.parts.map((p) => [p.piece.id, p.piece] as const)));

/* ------------------------------------------------------------------ the save */

/** Every chain had three parts before the harder chains (Q9) appended two. */
const LEGACY_PARTS = 3;

/** A chain's lasting state (`Meta.quests.chains[id]`): there once begun. `part` is the part going (the parts' count: every piece found,
 *  ready to bind, or to face its trial first), `progress` its count, `trialWon` once its trial is won, `bound` once the binding is done. */
export interface ChainState {
  part: number;
  progress: number;
  /** EIDOLON-TRIAL: the trial against the Eidolon won (only once every piece is in). */
  trialWon?: boolean;
  bound?: boolean;
}

/** The chains' state read from a save, safely: chains no longer in the game dropped, parts and counts kept in range, pieces only those
 *  known. Empty fields left out (an older save has none). */
export function readChainState(raw: { chains?: unknown; pieces?: unknown }): { chains?: Record<string, ChainState>; pieces?: string[] } {
  const out: { chains?: Record<string, ChainState>; pieces?: string[] } = {};
  if (raw.chains && typeof raw.chains === 'object') {
    const chains: Record<string, ChainState> = {};
    for (const [id, v] of Object.entries(raw.chains as Record<string, unknown>)) {
      const c = chainById(id);
      if (!c || !c.parts.length || !v || typeof v !== 'object') continue;
      const r = v as Partial<ChainState>;
      // (Q9: each chain gained two parts after its old three. A save that had already finished the old three (a trial won, or bound)
      //  counts as finished; one that had only found the three pieces carries on at the first new part)
      const was = Math.floor(Number(r.part) || 0);
      const part = Math.max(0, Math.min(c.parts.length, (r.trialWon === true || r.bound) && was >= LEGACY_PARTS ? c.parts.length : was));
      const need = c.parts[part]?.goal.n ?? 0;
      const all = part >= c.parts.length;
      chains[id] = { part, progress: Math.max(0, Math.min(need, Math.floor(Number(r.progress) || 0))), ...(r.trialWon === true && all ? { trialWon: true } : {}), ...(r.bound && all ? { bound: true } : {}) };
    }
    if (Object.keys(chains).length) out.chains = chains;
  }
  if (Array.isArray(raw.pieces)) {
    const pieces = [...new Set(raw.pieces.filter((p): p is string => typeof p === 'string' && PIECES.has(p)))];
    if (pieces.length) out.pieces = pieces;
  }
  return out;
}
