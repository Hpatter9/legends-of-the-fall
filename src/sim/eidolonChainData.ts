// The Eidolon chains' data (EIDOLON-CHAINS, batch 5 of the quests and Eidolons design, `docs/notes/eidolon-chains.md`): the six chains,
// one an Eidolon, easiest first, each with who gives it, what opens it, its parts (a goal, the giver's words as it begins, and the piece
// it gives), the prologue told before it begins and the binding at the end. (Vaelkhar, the sixth Eidolon, had a chain that opened with
// the old Calamity cleared and went with it; VAELKHAR-CHAIN brought it back as the capstone, opened once the other five are bound.) A
// chain with no parts is never offered.
//
// Every story here is plain data in the cinematics' shape (`sceneKit.ts`) or as lines, so the general shot layer can take them over.
// The voice: `docs/design/voice.md`, in British spelling. Pure data: no Pixi, no DOM.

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
  /** DUCHESS-EIDOLON, a part given by no one: the thing found as it opens, whose it was, and what is told as it closes. */
  found?: readonly string[];
  whose?: readonly string[];
  handIn?: readonly string[];
  /** A line under the goal, where the way to it is not plain. */
  hint?: string;
  /** Its count is of different heroes, not of waves: each who fights a wave its goal counts, once (`ChainState.roll`). */
  roll?: true;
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
  /** Who gives it. `told`: a giver who cannot speak (Duchess): the parts' words are told, with no name before them and no speech marks. */
  giver: { name: string; title: string; told?: true };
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
  /** DUCHESS-EIDOLON: no one gives it, and nobody is bound at its end: its cards tell what happened and ask nothing. */
  noGiver?: true;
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
  lines: ["In the Warband's war-fire, among the bones, lies a coal that will not go out. It beats, slowly, like something asleep.", 'It is warm in the hand, and it does not burn. It was never meant for the orcs.'],
  art: 'emberAmulet',
};
export const KENNEL_COLLAR: PieceDef = {
  id: 'kennelCollar',
  name: 'The Kennel Collar',
  lines: ["An iron collar the width of a cartwheel, with the keep's crest on its buckle.", 'The inside is worn smooth. Somebody took care that it should not chafe.'],
  art: 'ironRing',
};
export const KENNEL_BELL: PieceDef = {
  id: 'kennelBell',
  name: 'The Kennel Bell',
  lines: ["A small silver bell from the Bone Captain's belt. Before he was theirs, he was the first kings' kennel-master.", 'He rang it at dusk, and one great shape came home over the hill. It has not been rung since.'],
  art: 'silverBell',
};

/** The prologue of Askel's chain: the Summoner's telling, in the Sanctum, after the Orc Warband falls. The Summoner speaks from the altar
 *  (off the stage: the voice in the scene); the party's first two heroes answer. */
const HEARTH_BELOW: Scene = {
  id: 'eid-askel-prologue',
  title: 'The Hearth Below',
  blurb: "The Summoner tells of the first kings' hound, and of the night that he ran into the fire.",
  moment: { kind: 'eidolon', chain: 'askel' },
  place: 'sanctum',
  music: 'solemn',
  cast: hearers(),
  shots: [
    // (establish: the Sanctum, the floor warm underfoot)
    { look: 'temple', cam: wide(185, 215), fx: ['fadeIn', 'glow'], cue: 'earthRumble', caption: 'The Rookery', lines: [tell('The Warlord is down. Under the Rookery floor something breathes, slowly, like a banked hearth.')] },
    // (the characters: something under the floor has woken)
    { ...altar, lines: [say('summoner', 'Put your hand to the stone. It is warm. It has not been warm for three hundred years.'), say('a', 'I heard something. Under us. It sounded like an animal.'), say('summoner', 'It is one. He heard the Warlord fall, and he has lifted his head.')] },
    // (the turn: who it is)
    { ...altar, fx: ['glow'], lines: [say('summoner', "Askel, the Cinderhound. He slept at the first kings' hearth. The night the pacts broke, the kennels burned."), say('summoner', 'He ran back into the fire for his master. He has been looking for him in there ever since.')] },
    // (the payoff: why it matters)
    { ...altar, lines: [say('b', 'Then nobody has ever told him that he can stop.'), say('summoner', 'No. He will only come to what he knew. He must be called home in the old way.')] },
    // (the handover)
    { ...altar, lines: [say('summoner', 'The ember of his heart, his collar, and the bell. Find them, and I will bind him to the keep.'), say('a', 'He has waited long enough. We will go tonight.')] },
  ],
};

/** Askel's binding: the pieces on the altar, the bell rung, the circle catching fire, the hound rising behind the altar. */
const ASKEL_BINDING: readonly BindingBeat[] = [
  { at: 0, beat: 'dark' },
  { at: 500, beat: 'pieces', who: 'summoner', text: 'The heart. The collar. The bell. Set them on the altar, and stand well back.' },
  { at: 3000, beat: 'circle', who: 'narrator', text: 'The Summoner rings the kennel bell, once. Every brazier in the Rookery leans towards the altar.' },
  { at: 5400, beat: 'rise' },
  { at: 6600, beat: 'name' },
  { at: 8000, beat: 'line', who: 'eidolon', text: 'That bell. I went into the fire to look for him, and I could not find the way out. I heard the bell. Little keep, I will run for you.' },
  { at: 12500, beat: 'bound', who: 'narrator', text: 'Bound. The Cinderhound has come home.' },
  // (HORN-GIFT: the horn he asked for is handed over, and he fills it, so the keep can blow it in its very next fight)
  {
    at: 15500,
    beat: 'horn',
    who: 'summoner',
    text: 'This is the War Horn of the first kings. It called him to the hunt for a hundred years, and it has hung silent above this altar since the pacts broke. It is yours now.',
  },
  { at: 22000, beat: 'hornFull', who: 'eidolon', text: 'I have breathed my fire into it, and it is full. Sound it in your next fight. However far off I am, I will hear.' },
];

/* ------------------------------------------------------------------ Nivra, the Rime Wyrm (chain 2, `docs/notes/eidolon-chain-2.md`) */

/** Nivra's three pieces. */
export const RIME_SCALE: PieceDef = {
  id: 'rimeScale',
  name: 'The Rime Scale',
  lines: ["Caught in the coarse fur of a pack-lord's back: a scale of blue ice, as broad as a shield.", 'It does not melt by the fire. Hold it to your ear and it hums, like a lake freezing.'],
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
  lines: ["After the fifth quiet win, frost drew a serpent's eye on the library window, and a grey mist gathered on the glass and stayed.", 'It is one breath, drawn three hundred years ago. She has been holding it all this time.'],
  art: 'vialOfVigor',
};

/** The hunter, heard over the prologue: their face fills the picture as they speak (the passerby's own portrait, `face:hunter`). */
const HUNTER: CastMember = { role: 'face:hunter', x: 0, facing: 'right', hidden: true, name: 'The hunter' };

/** The prologue of Nivra's chain: the frost-bitten hunter, come down from the north to the Sanctum once the Beast Packs have fallen,
 *  tells why the pack ran south; the Summoner names what sleeps under the ice. The party's first two heroes answer. */
const UNDER_THE_MERE: Scene = {
  id: 'eid-nivra-prologue',
  title: 'Under the Mere',
  blurb: 'A frost-bitten hunter tells why the pack ran south, and what lies under the ice.',
  moment: { kind: 'eidolon', chain: 'nivra' },
  place: 'sanctum',
  music: 'solemn',
  cast: { hunter: HUNTER, ...hearers() },
  shots: [
    // (establish: the Sanctum, with the north's snow blowing in at the door)
    { look: 'temple', cam: wide(185, 215), fx: ['fadeIn'], weather: 'snow', caption: 'The Rookery', lines: [tell('Snow on the Rookery steps, in spring. A hunter has walked down from the north, two fingers short.')] },
    // (the hunter's face fills the picture as they speak)
    { cam: wide(185, 215), lines: [say('hunter', 'You called the hound home. We heard him, up there. Something else heard him too.'), say('hunter', 'The pack ran south this winter. Not hunting. Running. From the lake, and what is under the ice.')] },
    { ...altar, lines: [say('a', 'What is under the ice?'), say('summoner', 'Nivra, the Rime Wyrm. She held the northern passes for the first kings, every winter, alone.')] },
    { ...altar, fx: ['glow'], lines: [say('summoner', 'When the pacts broke, nobody came to tell her. She went down into the mere, and it closed over her.'), say('b', 'Three hundred years. She may not be glad to see us.')] },
    { cam: wide(185, 215), lines: [say('hunter', 'I would not be. Go anyway. I have heard her, at night. She is crying.')] },
    { ...altar, lines: [say('summoner', 'A scale she has shed, the pearl of her cold heart, and the breath she holds. Then I can bind her.'), say('b', 'Then somebody will go back for her. It should have been done long ago.')] },
  ],
};

/** Nivra's binding: the pieces on the altar, the breath let out, frost running across the floor in a ring, the wyrm bursting up through
 *  it. The horn is already the keep's (given at Askel's binding), so there are no horn beats. */
const NIVRA_BINDING: readonly BindingBeat[] = [
  { at: 0, beat: 'dark' },
  { at: 500, beat: 'pieces', who: 'summoner', text: 'The scale. The pearl. The breath. Set them on the altar, and draw your cloaks close.' },
  { at: 3000, beat: 'circle', who: 'narrator', text: 'The Summoner unstops the phial. Frost runs out across the floor in a ring, and every brazier in the Rookery gutters blue.' },
  { at: 5400, beat: 'rise' },
  { at: 6600, beat: 'name' },
  { at: 8000, beat: 'line', who: 'eidolon', text: 'I lay under the ice and I told myself that someone would come. The ice remembers every one who promised. You came, little keep. Now let the winter try you.' },
  { at: 12500, beat: 'bound', who: 'narrator', text: 'Bound. The Rime Wyrm wakes for the keep.' },
];


/* ------------------------------------------------------------------ Aurelan, the Lion of Dawn (chain 3, `docs/notes/eidolon-chain-3.md`) */

/** Aurelan's three pieces. */
export const DAWN_THREAD: PieceDef = {
  id: 'dawnThread',
  name: 'The Dawn-Thread',
  lines: ["Caught on a forest lord's armour: one long hair of living gold, as stiff as wire and warm as a hearth-stone.", 'Hold it up in a dark room, and you can see every face in it.'],
  art: 'phoenixFeather',
};
export const SUN_CROWN: PieceDef = {
  id: 'sunCrown',
  name: 'The Sun-Crown',
  lines: ["It lay in the Eclipse Queen's cold hall, on a plinth of black stone: a crown of beaten gold, spiked like rays.", 'Three hundred years in the dark, and it never went cold. It has begun to glow.'],
  art: 'circlet',
};
export const DAWN_LAMP: PieceDef = {
  id: 'dawnLamp',
  name: 'The Dawn-Lamp',
  lines: ["Gwen's own lamp, from the end window. After the fourth unbroken win it lit itself, and it has not gone out since.", 'It burns without oil. She has had it for forty years, and set it in that window every night for somebody.'],
  art: 'luckyCharm',
};

/** Gwen Tallow, heard over the prologue: her face fills the picture as she speaks (the quests' own portrait, `face:gwen`). */
const GWEN: CastMember = { role: 'face:gwen', x: 0, facing: 'right', hidden: true, name: 'Gwen Tallow' };

/** The prologue of Aurelan's chain: Gwen Tallow, the tavern-keeper, walks up to the Sanctum once the Wildwood has fallen and the Summoner
 *  names the Lion of Dawn. Her lamps keep going out at dusk, and the dawn has been coming late. The party's first two heroes answer. */
const THE_LATE_DAWN: Scene = {
  id: 'eid-aurelan-prologue',
  title: 'The Late Dawn',
  blurb: 'Gwen Tallow brings word that the lamps will not stay lit, and the dawn is coming late.',
  moment: { kind: 'eidolon', chain: 'aurelan' },
  place: 'sanctum',
  music: 'solemn',
  cast: { gwen: GWEN, ...hearers() },
  shots: [
    { look: 'temple', cam: wide(185, 215), fx: ['fadeIn'], weather: 'motes', caption: 'The Rookery, before sunrise', lines: [tell('Grey light in the Rookery windows. Gwen Tallow has walked up the hill in the dark, without a lamp.')] },
    { cam: wide(185, 215), lines: [say('gwen', 'I had a lamp when I set out. It was full, and it was trimmed. They will not stay lit. None of them.'), say('gwen', 'And the dawn comes late. A little later every day. There are people here who have begun to count.')] },
    { ...altar, lines: [say('b', 'Something is holding it back.'), say('summoner', 'No. Something has stopped leading it. Aurelan, the Lion of Dawn.')] },
    { ...altar, fx: ['glow'], lines: [say('summoner', 'He walked ahead of the sun for the first kings. When the pacts broke, he laid down his crown and waited.'), say('summoner', 'He waits for one light to be left burning for him. Everyone was too afraid of being seen.')] },
    { ...altar, lines: [say('a', 'And if we find him?')] },
    { cam: wide(185, 215), lines: [say('gwen', 'Then tell him that there is a window here where somebody kept a light, for forty years.')] },
    { ...altar, lines: [say('summoner', 'A thread of his mane, the crown he laid down, and a light that has not gone out. Then I can bind him.'), say('b', 'We will be back by morning. We will bring it with us.')] },
  ],
};

/** Aurelan's binding, in gold and rose: the pieces on the altar, the lamp lit, the circle catching like a sunrise, the Lion walking out of it.
 *  The horn is already the keep's, so there are no horn beats. */
const AURELAN_BINDING: readonly BindingBeat[] = [
  { at: 0, beat: 'dark' },
  { at: 500, beat: 'pieces', who: 'summoner', text: 'The thread. The crown. The lamp. Set them on the altar, and shade your eyes.' },
  { at: 3000, beat: 'circle', who: 'narrator', text: 'The lamp flares. Gold and rose run out across the floor in a ring, and every brazier in the Rookery burns tall and straight.' },
  { at: 5400, beat: 'rise' },
  { at: 6600, beat: 'name' },
  { at: 8000, beat: 'line', who: 'eidolon', text: 'The night was long, and I could see no light in all of it. Then there was one, in a window, and it did not go out. I have come to stand by it.' },
  { at: 12500, beat: 'bound', who: 'narrator', text: 'Bound. The Lion of Dawn has come home.' },
];

/* ------------------------------------------------------------------ Voltara, the Copper Goddess (chain 4, `docs/notes/eidolon-chain-4.md`) */

/** Voltara's three pieces. */
export const COPPER_COIL: PieceDef = {
  id: 'copperCoil',
  name: 'The Copper Coil',
  lines: ["Wound round a maze-lord's horn like a trophy: a coil of bright copper wire, warm, and humming on one thin note.", 'Hold it to your ear and you hear a storm, a very long way off, calling a name.'],
  art: 'circlet',
};
export const CLOCK_FACE: PieceDef = {
  id: 'clockFace',
  name: 'The Stopped Clock-Face',
  lines: ['From the Copper Works, where the great clock stopped at the minute the pacts broke: a face of white enamel, with one copper hand.', 'It has begun to tick again, faintly, against your palm.'],
  art: 'luckyCharm',
};
export const STORM_GLASS: PieceDef = {
  id: 'stormGlass',
  name: 'The Storm-Glass',
  lines: ["A bottle of blown glass, sent up by the Crown's own glassmaker. It was empty. After the sixth great strike it was not.", 'A small blue storm turns over and over inside it, and quietens when it is held.'],
  art: 'vialOfVigor',
};

/** The Crown's herald, heard over the prologue: the ruler's own portrait (`face:ruler`), the royal quests' voice. */
const CROWN: CastMember = { role: 'face:ruler', x: 0, facing: 'right', hidden: true, name: 'The Crown' };

/** The prologue of Voltara's chain: a royal courier walks up to the Sanctum with the Crown's charge once the Labyrinth has fallen. The
 *  weathercocks of the keep have been spinning for a week and no rain has come; the Summoner names the Copper Goddess. */
const THE_DRY_STORM: Scene = {
  id: 'eid-voltara-prologue',
  title: 'The Dry Storm',
  blurb: 'A royal courier brings word that the storm over the keep will not break.',
  moment: { kind: 'eidolon', chain: 'voltara' },
  place: 'sanctum',
  music: 'solemn',
  cast: { crown: CROWN, ...hearers() },
  shots: [
    { look: 'temple', cam: wide(185, 215), fx: ['fadeIn', 'darken'], weather: 'dust', caption: 'The Rookery, under a bruised sky', lines: [tell('Every weathercock on the keep has spun for a week. A courier stands at the door, his coat scorched.')] },
    { cam: wide(185, 215), lines: [say('crown', 'Lightning has struck one tower for seven nights. The same window, each time. There is a child asleep behind it.'), say('crown', 'The child is not hurt. She says that there is a lady outside, and that she is asking to come in.')] },
    { ...altar, lines: [say('b', 'Then it is not weather.'), say('summoner', 'No. It is somebody looking for a way in. Voltara, the Copper Goddess.')] },
    { ...altar, fx: ['glow'], lines: [say('summoner', 'She lit this keep once. She gave her last spark to the copper works, and the storm took her up.'), say('a', 'What does she want from us?')] },
    { cam: wide(185, 215), lines: [say('crown', 'A door, I think. By my word, she shall have one. Bring her in.')] },
    { ...altar, lines: [say('summoner', 'A coil of her own wire, the face of the clock that stopped, and a storm kept in glass. Then I can bind her.'), say('b', 'Tell the child to leave the window on the latch.')] },
  ],
};

/** Voltara's binding, in copper and electric blue: the pieces laid on the altar, the storm-glass uncorked, the circle crackling, the Goddess stepping down on a bolt. */
const VOLTARA_BINDING: readonly BindingBeat[] = [
  { at: 0, beat: 'dark' },
  { at: 500, beat: 'pieces', who: 'summoner', text: 'The coil. The clock. The glass. Set them on the altar, and touch nothing that is made of metal.' },
  { at: 3000, beat: 'circle', who: 'narrator', text: 'The glass is uncorked. Copper and blue run across the floor in a ring, and every brazier in the Rookery burns white.' },
  { at: 5400, beat: 'rise' },
  { at: 6600, beat: 'name' },
  { at: 8000, beat: 'line', who: 'eidolon', text: 'A door. You left it open. For three hundred years I have gone from roof to roof, and I have knocked on all of them. Let me come in, little keep. I will keep the storm outside.' },
  { at: 12500, beat: 'bound', who: 'narrator', text: 'Bound. The Copper Goddess comes in out of the storm.' },
];

/* ------------------------------------------------------------------ Gorm, the Quarry Titan (chain 5, `docs/notes/eidolon-chain-5.md`) */

/** Gorm's three pieces. */
export const EMBER_CRACK: PieceDef = {
  id: 'emberCrack',
  name: 'The Ember-Crack',
  lines: ["Prised out of a pit-lord's horn: a flake of grey quarry stone, with one crack of orange running through it, still warm.", 'It pulses once a minute, like the heart of something very large and very far down.'],
  art: 'relicShard',
};
export const MASONS_MARK: PieceDef = {
  id: 'masonsMark',
  name: "The Mason's Mark",
  lines: ['A dressed block from the foundations of the keep, with a mark cut deep in one face: a great G, and under it, smaller, "built this".', 'It lay face down in the dark for three hundred years. He wanted somebody to know, and he would not say so.'],
  art: 'stoneIdol',
};
export const KNOCKING_STONE: PieceDef = {
  id: 'knockingStone',
  name: 'The Knocking-Stone',
  lines: ['A round grey stone from the corner of the keep. Duchess has struck it with her horns at each dawn for a month, and it has answered.', 'When the party had stood its ground, it began to hum, very low, like a great door about to be opened.'],
  art: 'ironRing',
};


/** The prologue of Gorm's chain: Duchess the goat leads the party out to the keep's own foundation stone once the Infernal Host has fallen.
 *  She has headbutted one stone at every dawn for a month, and it has started to answer; the Summoner names the Quarry Titan. */
const THE_STONE_THAT_ANSWERED: Scene = {
  id: 'eid-gorm-prologue',
  title: 'The Stone That Answered',
  blurb: 'Duchess leads the keep to a stone in its own wall, and something behind it knocks back.',
  moment: { kind: 'eidolon', chain: 'gorm' },
  place: 'sanctum',
  music: 'solemn',
  cast: { duchess: { role: 'duchess', x: 190, facing: 'left', hidden: true, name: 'Duchess' }, ...hearers() },
  shots: [
    { look: 'temple', cam: wide(185, 215), fx: ['fadeIn'], caption: 'The Rookery, at the foot of the keep', acts: [{ who: 'duchess', enter: 190, from: 330 }], lines: [tell('It is barely light. Duchess has climbed the Rookery steps, and she stands waiting to be followed.')] },
    { ...altar, lines: [say('duchess', 'Mehh.'), say('a', 'She has gone to the same corner of the wall at each dawn for a month, and struck one stone with her horns.'), say('b', 'I went down with her today. I put my ear to it.')] },
    { ...altar, lines: [say('duchess', 'Mehh.'), say('a', 'It knocked back. She knocked three times, and it knocked three times.')] },
    { ...altar, fx: ['glow'], lines: [say('summoner', 'That is no stone. It is the only part of him that shows. Gorm, the Quarry Titan.'), say('summoner', 'He cut the hill for the first kings, and raised this keep. Then he lay down under it, and held it up.')] },
    { ...altar, lines: [say('a', 'All this time. We never knew that there was anybody there.'), say('b', 'Nobody ever thanked him.')] },
    { ...altar, lines: [say('summoner', 'A flake of his fire, the mark he cut in his first block, and that stone. Then I can bind him.'), say('duchess', 'Mehh.'), say('a', 'We are coming, Duchess. Show us.')] },
  ],
};

/** Gorm's binding, in stone grey, moss green and ember orange: the pieces on the altar, the foundation-stone cracking along its seams, the circle rising like a hill. */
const GORM_BINDING: readonly BindingBeat[] = [
  { at: 0, beat: 'dark' },
  { at: 500, beat: 'pieces', who: 'summoner', text: 'The flake. The mark. The stone. Set them on the altar, and take hold of something. The floor is his.' },
  { at: 3000, beat: 'circle', who: 'narrator', text: 'The floor of the Rookery lifts, slowly, the way a hill does. Orange runs along the seams of the flagstones in a ring, and the walls hold.' },
  { at: 5400, beat: 'rise' },
  { at: 6600, beat: 'name' },
  { at: 8000, beat: 'line', who: 'eidolon', text: 'I built it well. I thought that I would lie here until somebody noticed. Three hundred winters. Then something small knocked. I am getting up now.' },
  { at: 12500, beat: 'bound', who: 'narrator', text: 'Bound. The Quarry Titan rises from under the hill.' },
];

/* ------------------------------------------------------------------ Vaelkhar, the Dragon King (chain 6, VAELKHAR-CHAIN, `docs/notes/vaelkhar-chain.md`) */

// (His chain first opened with the old Calamity cleared, and went with it (CALAMITY-GONE). It is back as the capstone: it opens once the
//  other five are bound, the Summoner gives it, and its parts are run on the Yokai Night Parade, the army after Gorm's Infernal Host. The
//  ids of its pieces, prologue, parts, battle and trial are the old ones, so a film made for it later finds them where they were.)

/** Vaelkhar's five pieces. */
export const BLACK_SCALE: PieceDef = {
  id: 'blackScale',
  name: 'The Black Scale',
  lines: ['Carried at the head of the Night Parade as a lantern: one black scale, as broad as a shield, with violet light in its cracks.', 'It is cold to the hand. Hold it to your ear, and you hear wings, a long way up.'],
  art: 'relicShard',
};
export const UNANSWERED_LETTER: PieceDef = {
  id: 'unansweredLetter',
  name: 'The Unanswered Letter',
  lines: ['A letter from the oldest wing of the keep, sealed in violet wax, in a great dark hand: "To the keep that was kind to me."', 'It was written the night that the pacts broke. He asks if anyone was hurt. Nobody ever answered it.'],
  art: 'scholarScroll',
};
export const CROWN_TINE: PieceDef = {
  id: 'crownTine',
  name: 'The Crown-Tine',
  lines: ["One golden spike from a dragon's crown. He broke it off himself and gave it to the keep, as a pledge that he would come back.", "The keep fell on hard years, and it was sold. It has come home now for the price of a king's ransom in blows."],
  art: 'moonPendant',
};
export const VIOLET_SEAL: PieceDef = {
  id: 'violetSeal',
  name: 'The Violet Seal',
  lines: ["A disc of violet wax as broad as a hand, cracked through the crest. It sealed the chest that he left in the keep's care.", 'The Oni King broke the chest open and found nothing that he wanted. There were only gifts in it, with names on.'],
  art: 'moonPendant',
};
export const OPEN_LEDGER: PieceDef = {
  id: 'openLedger',
  name: 'The Open Ledger',
  lines: ["A page from the guest wing's book. The lords of the armies had torn it out and passed it among themselves, so that the debt could not be proved.", 'The last line is in a great dark hand: "They owed me nothing. They gave me a bed, and asked me about the stars."'],
  art: 'scholarScroll',
};

/** The prologue of Vaelkhar's chain: with five pacts on the altar, the sixth alcove of the Pact Gallery, empty since the pacts broke, cracks
 *  with violet light, and the Summoner names the guest who left his things in the keep. The party's first two heroes answer. */
const THE_GUESTS_THINGS: Scene = {
  id: 'eid-vaelkhar-prologue',
  title: "The Guest's Things",
  blurb: 'The sixth alcove cracks, and the Summoner tells of a guest who wrote to the keep and was never answered.',
  moment: { kind: 'eidolon', chain: 'vaelkhar' },
  place: 'sanctum',
  music: 'solemn',
  cast: hearers(),
  shots: [
    // (establish: five pacts burning, and the empty sixth seat cracking with violet light)
    { look: 'temple', cam: wide(185, 215), fx: ['fadeIn', 'darken'], weather: 'embers', caption: 'The Rookery', lines: [tell('Five pacts burn on the altar. Behind them, the sixth alcove has cracked, and violet light comes through.')] },
    { ...altar, lines: [say('a', 'Five are bound, and the horn will not be still. It shakes on its hook.'), say('summoner', 'It is not the horn. Look at the five. They are all of them facing east, and none of them will lie down.')] },
    // (the turn: who it is)
    { ...altar, fx: ['glow'], lines: [say('summoner', 'Vaelkhar, the Dragon King. He came to the first kings as a guest, on the last night of the pacts.'), say('a', 'And they turned on him?')] },
    { ...altar, lines: [say('summoner', 'They fled. He woke in a burning house with nobody in it. He wrote to ask if we had lived.'), say('summoner', 'No one ever wrote back. Now he has heard his old friends answer our horn, and not one word for him.')] },
    { ...altar, lines: [say('b', 'The others were our guardians. What was he?'), say('summoner', 'He was the one they answered to. And he was the only one who ever came as a friend.')] },
    // (the handover)
    { ...altar, lines: [say('summoner', 'His scale, his letter, a tine of his crown, the seal of his chest, and a page of the book. He will test you.'), say('b', 'Then we will bring him his answer. We will say it to his face.')] },
  ],
};

/** Vaelkhar's binding, in void purple and black: the pieces laid on the altar, the windows going dark one pane at a time, a ring of violet fire,
 *  the Dragon King under a crown of night. The horn is already the keep's, so there are no horn beats. */
const VAELKHAR_BINDING: readonly BindingBeat[] = [
  { at: 0, beat: 'dark' },
  { at: 500, beat: 'pieces', who: 'summoner', text: 'The scale. The letter. The tine. The seal. The ledger. Set them on the altar. These are his. We are giving them back.' },
  { at: 3000, beat: 'circle', who: 'narrator', text: 'The windows go dark, one pane at a time. A ring of violet fire stands up on the Rookery floor, and for a moment the whole keep is under a crown.' },
  { at: 5400, beat: 'rise' },
  { at: 6600, beat: 'name' },
  { at: 8000, beat: 'line', who: 'eidolon', text: 'I wrote to you, and I waited. I was a long time angry. Now you have come, with my letter in your hand. Kneel, little king. No. Do not kneel. Stand, and watch.' },
  { at: 12500, beat: 'bound', who: 'narrator', text: 'Bound. The Dragon King has his answer, and the sixth alcove is full.' },
];

/* ------------------------------------------------------------------ the harder chains' extra pieces (Q9, `docs/notes/eidolon-chains-hard.md`) */

/** Each chain gained two parts after its old three (the old ones keep their places, so a chain in progress keeps its part); each part
 *  gives a piece of its own, borrowing a painted gear icon like the rest. */
export const HUNT_WHISTLE: PieceDef = {
  id: 'huntWhistle',
  name: "The Huntsman's Whistle",
  lines: ["A whistle of bone, found in the ashes of a war-camp. It is cut for a hound's ear, and no one else can hear it.", 'Blow it, and every dog in the keep gets up and looks towards the hill.'],
  art: 'warDrum',
};
export const HEARTH_BRAND: PieceDef = {
  id: 'hearthBrand',
  name: 'The Hearth-Brand',
  lines: ["A log from the first kings' hearth, black outside and red in the grain. It was burning when they fled.", 'Lay it on any fire, and there is room in front of that fire for something large to lie down.'],
  art: 'emberWand',
};
export const FROZEN_TEAR: PieceDef = {
  id: 'frozenTear',
  name: 'The Frozen Tear',
  lines: ['One drop from the mere, frozen as it fell. It was left for the first who came all the way through the pack to reach her.', 'She wept it on the night when she understood that nobody was coming.'],
  art: 'sapphireRing',
};
export const WYRM_LULLABY: PieceDef = {
  id: 'wyrmLullaby',
  name: "The Wyrm's Lullaby",
  lines: ['A scrap of old music, scratched on a sheet of ice that does not melt. The first kings hummed it, so that she could sleep through the thaw.', 'The last line is missing. She has never been able to sleep without it.'],
  art: 'healerLyre',
};
export const MORNING_RING: PieceDef = {
  id: 'morningRing',
  name: 'The Morning Ring',
  lines: ['A ring of gold, left on a stump at the end of the grove. The grass is green in a circle round it, and wet with dew, at any hour.', 'It is warm, as though somebody had only just taken it off.'],
  art: 'rubyRing',
};
export const COCKS_SPUR: PieceDef = {
  id: 'cocksSpur',
  name: "The First Cock's Spur",
  lines: ['A silver spur from the bird that crowed in the first dawn, and in each one after, until the pacts broke and the wood went dark.', 'On the morning that it was found, a cock crowed in the grove. Nobody could find the bird.'],
  art: 'bootsOfHaste',
};
export const STORM_ROD: PieceDef = {
  id: 'stormRod',
  name: 'The Storm-Rod',
  lines: ['A copper rod, struck once, and left standing in the heart of the maze. The walls had grown crooked round it.', 'It drew the lightning down there for three hundred years, so that it would not strike the people who were lost.'],
  art: 'stormStaff',
};
export const LAST_SPARK: PieceDef = {
  id: 'lastSpark',
  name: 'The Last Spark',
  lines: ["A bead of lightning, no bigger than a tear. It came out of the dark when the maze's two lords had fallen in front of it.", 'It is the very last of what she gave. It does not burn whoever holds it.'],
  art: 'swiftElixir',
};
export const QUARRY_BELL: PieceDef = {
  id: 'quarryBell',
  name: "The Goat's Bell",
  lines: ["A cracked bell on a worn leather strap. It lay among the pit-lords' trophies, and nobody knows how old it is.", 'Duchess stood over it until it was picked up, and she walked beside it all the way home.'],
  art: 'silverBell',
};
export const PLUMB_LINE: PieceDef = {
  id: 'plumbLine',
  name: "The Mason's Plumb-Line",
  lines: ["A lead weight on a waxed cord, found at the Host's last gate, hanging perfectly straight in a hall where nothing else does.", "A giant's thumb has worn a hollow in the lead. He held it every day that he was building us."],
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
        begin: 'The orcs keep something in their war-fire that they are afraid of. The Warlord feeds it before he feeds his men. Bring him down on Hard, and lose nobody: that ember knows the smell of a burned friend, and it would go out.',
        piece: EMBER_HEART,
        reward: { chest: 'bronze' },
      },
      {
        id: 'askel2',
        title: 'The Kennel Fires',
        text: 'Win the quest battle The Kennel Fires (Ravi or Natsu fights; any starter hero may stand in)',
        goal: { kind: 'battle', n: 1, battle: 'kennelFires' },
        begin: "The first kings' kennels stood on the hill to the south. They burned on the night that the pacts broke, and they are burning still. A red pack has made its den there, round the collar he left behind.",
        piece: KENNEL_COLLAR,
        reward: { chest: 'bronze' },
      },
      {
        id: 'askel3',
        title: "The Kennel-Master's Bell",
        text: "Fell the Bone Captain (the Undead Legion's eighth wave) on Hard, with no sellsword hired at the cart in the run",
        goal: { kind: 'bossDown', n: 1, army: 'undead', boss: ['boneCaptain'], tier: 1, noHires: true },
        begin: 'There was a bell that called him in at dusk. The kennel-master was buried with it, and the Legion has dug him up. Go on Hard, with no sellsword off the cart. The old man fed that hound by hand. He should be laid to rest by people who chose to come.',
        piece: KENNEL_BELL,
        reward: { chest: 'bronze' },
      },
      {
        id: 'askel4',
        title: "The Long Run",
        text: "Clear the Orc Warband whole on Hard with the whole party never falling",
        goal: { kind: 'clearArmy', n: 1, army: 'orcs', tier: 1, noHeart: true },
        begin: 'He can hear you now. But he ran into a fire for his master, and he will not follow anyone who turns back. Run the Warband from its first gate to its last, on Hard, and never let the whole party go down.',
        piece: HUNT_WHISTLE,
        reward: { chest: 'bronze' },
      },
      {
        id: 'askel5',
        title: "Run With the Hound",
        text: "Win 6 army waves on Hard without firing an ultimate",
        goal: { kind: 'wavesWon', n: 6, mode: 'army', tier: 1, noUlts: true },
        begin: 'He is very near. He wants to see what sort of pack he is coming home to. Six fights on Hard, without one great strike: only heroes, side by side, in the way that he remembers.',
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
        begin: 'The big ones ran first. I have never seen them run. Beat one again, on Hard, and bring all of yours home. Then look in its fur. It lay down on something, up there, before it ran.',
        piece: RIME_SCALE,
        reward: { chest: 'bronze' },
      },
      {
        id: 'nivra2',
        title: 'The Glass Mere',
        text: 'Win the quest battle The Glass Mere (Ayame or Kenji fights; any starter hero may stand in)',
        goal: { kind: 'battle', n: 1, battle: 'glassMere' },
        begin: 'That is where she is. The ice is a mile across, and clear as glass. There are things made of it that walk on top, and they have one task. They keep her under.',
        piece: MERE_PEARL,
        reward: { chest: 'bronze' },
      },
      {
        id: 'nivra3',
        title: 'Hold Your Breath',
        text: "Win 5 army waves without casting a king's spell or firing an ultimate",
        goal: { kind: 'wavesWon', n: 5, mode: 'army', noSpells: true, noUlts: true },
        begin: 'She will not come to noise. She has heard three hundred years of ice cracking. No spells, no great strikes. Five fights won quietly. Then go and breathe on a window, and wait.',
        piece: HELD_BREATH,
        reward: { chest: 'bronze' },
      },
      {
        id: 'nivra4',
        title: "Through the Pack",
        text: "Clear the Beast Packs whole on Hard with the whole party never falling",
        goal: { kind: 'clearArmy', n: 1, army: 'beasts', tier: 1, noHeart: true },
        begin: 'She thinks that whoever comes will turn back. They always did. So go through all of the Packs, on Hard, from end to end, and never let the whole party fall. Let her hear you getting nearer.',
        piece: FROZEN_TEAR,
        reward: { chest: 'bronze' },
      },
      {
        id: 'nivra5',
        title: "The Quiet Bosses",
        text: "Beat 2 Beast Packs bosses on Hard without casting a king's spell",
        goal: { kind: 'bossDown', n: 2, army: 'beasts', tier: 1, noSpells: true },
        begin: "There was a tune that the kings used to hum to her. Two of the Packs' lords carry the pieces of it. Bring them down on Hard, and cast no spell. If there is thunder she will not hear the end of the song.",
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
    call: { title: 'Gwen Tallow waits by the altar', line: 'Come up the hill in the dark, with her lamp gone out · tap to listen' },
    parts: [
      {
        id: 'aurelan1',
        title: 'Gold in the Grove',
        text: 'Beat a Wildwood boss on Hard, with no hero falling: the Thorn Warden (wave 5), the Wood Raider (wave 10) or the Grove Spearlord (wave 15)',
        goal: { kind: 'bossDown', n: 1, army: 'wildwood', boss: ['forestBoss1', 'forestBoss2', 'forestBoss3'], tier: 1, flawless: true },
        begin: 'He went by the forest road when he laid down his crown, and the lords of the wood were there. One of them took hold of his mane. Beat one again, on Hard, and lose nobody. I would not like to bring him bad news with it.',
        piece: DAWN_THREAD,
        reward: { chest: 'bronze' },
      },
      {
        id: 'aurelan2',
        title: 'The Sunless Shrine',
        text: 'Win the quest battle The Sunless Shrine (Kwame or Minh fights; any starter hero may stand in)',
        goal: { kind: 'battle', n: 1, battle: 'sunlessShrine' },
        begin: 'There is a shrine in the east with its shutters nailed down. His crown was hidden there, by somebody who would like the night to last. People have gone in to look for it. I used to know some of them.',
        piece: SUN_CROWN,
        reward: { chest: 'bronze' },
      },
      {
        id: 'aurelan3',
        title: 'Everyone Home',
        text: 'Win 4 army waves on Hard with no hero falling',
        goal: { kind: 'wavesWon', n: 4, flawless: true, tier: 1, mode: 'army' },
        begin: 'Take my lamp with you. It has only ever burned for people who came home. Four fights, on Hard, with nobody lost, and let us see if it remembers how.',
        piece: DAWN_LAMP,
        reward: { chest: 'bronze' },
      },
      {
        id: 'aurelan4',
        title: "The Whole Wood",
        text: "Clear the Wildwood whole on Hard with the whole party never falling",
        goal: { kind: 'clearArmy', n: 1, army: 'wildwood', tier: 1, noHeart: true },
        begin: 'One night in that wood, from dusk until the dawn, and the lamp burning all the way through. That is the whole of the Wildwood, on Hard, and somebody always on their feet to carry it. If the light goes down, he will think that we have given up as well.',
        piece: MORNING_RING,
        reward: { chest: 'bronze' },
      },
      {
        id: 'aurelan5',
        title: "Before the Cock Crows",
        text: "Beat 2 Wildwood bosses on Hard with no sellsword hired at the cart in the run",
        goal: { kind: 'bossDown', n: 2, army: 'wildwood', tier: 1, noHires: true },
        begin: "There was a cock that crowed for him each day, and it fell silent when he did. Two of the wood's lords have made sure that it stays so. Bring them down on Hard, with your own people, and no sellsword from the cart. He should be woken by neighbours.",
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
    call: { title: 'A royal courier waits by the altar', line: 'Come up the hill with a scorched coat and a sealed charge · tap to listen' },
    parts: [
      {
        id: 'voltara1',
        title: 'Wire in the Maze',
        text: 'Beat a Labyrinth boss on Hard, with no hero falling: the Gorgon Queen (wave 8) or the Minotaur Champion (wave 15)',
        goal: { kind: 'bossDown', n: 1, army: 'labyrinth', boss: ['gorgonQueen', 'minotaurChampion'], tier: 1, flawless: true },
        begin: "She strung her wires through the whole hill once, and there was a lamp in every house. The Labyrinth's lords tore them out, and they wear them. Beat one again, on Hard, with nobody lost, and bring back whatever it has round its horns or its throat.",
        piece: COPPER_COIL,
        reward: { chest: 'bronze' },
      },
      {
        id: 'voltara2',
        title: 'The Copper Works',
        text: 'Win the quest battle The Copper Works (Kwame or Minh fights; any starter hero may stand in)',
        goal: { kind: 'battle', n: 1, battle: 'copperWorks' },
        begin: 'East of the keep are the old copper works. Her clock stopped there at the minute the pacts broke, and its warden has not left it since. He has her last spark in his chest. He believes that he is keeping it safe for her.',
        piece: CLOCK_FACE,
        reward: { chest: 'bronze' },
      },
      {
        id: 'voltara3',
        title: 'The Shape of Thunder',
        text: "Fire 6 ultimates in army fights where no king's spell is cast",
        goal: { kind: 'ults', n: 6, mode: 'army', noSpells: true },
        // (QUEST-POSSIBLE: ultimates open at hero level 30, `ULT_LEVEL` (a test holds them equal); the Labyrinth that opens the chain is set for level 16)
        needs: { kind: 'level', n: 30 },
        locked: 'Opens with a hero at level 30, when ultimates can be fired',
        begin: 'My glassmaker has blown a flask to hold her voice. It must be filled with great strikes: six of them, in fights where I cast nothing. She has mistaken my spells for her own name too many times. Let her hear something that is only yours.',
        piece: STORM_GLASS,
        reward: { chest: 'bronze' },
      },
      {
        id: 'voltara4',
        title: "The Straight Road",
        text: "Clear the Labyrinth whole on Hard with the whole party never falling",
        goal: { kind: 'clearArmy', n: 1, army: 'labyrinth', tier: 1, noHeart: true },
        begin: 'There is a rod in the heart of the maze that she set there for the lost. Walk to it, through the whole of the Labyrinth, on Hard, and do not let the whole party fall. Every turn that you take is one she lit for somebody.',
        piece: STORM_ROD,
        reward: { chest: 'bronze' },
      },
      {
        id: 'voltara5',
        title: "Both Lords, One Storm",
        text: "Beat 2 Labyrinth bosses on Hard with no hero falling and no sellsword hired at the cart in the run",
        goal: { kind: 'bossDown', n: 2, army: 'labyrinth', tier: 1, flawless: true, noHires: true },
        begin: "The last of her light was divided between the maze's two lords. Take it from them both, on Hard, with nobody lost and no sellsword beside you. She gave it away to help people. It should not come back to her with blood on it.",
        piece: LAST_SPARK,
        reward: { chest: 'bronze' },
      },
    ],
  },
  {
    id: 'gorm',
    eidolon: 'gorm',
    order: 5,
    title: 'The Stone That Answered',
    giver: { name: 'Duchess', title: "The keep's own goat", told: true },
    opens: { kind: 'army', army: 'infernal' },
    opensWords: 'the Infernal Host cleared',
    // (EIDOLON-TRIAL: after the three pieces, the trial against Gorm himself in the Old Quarry, `eidolonTrials.ts`; then the binding)
    trial: true,
    prologue: THE_STONE_THAT_ANSWERED,
    binding: GORM_BINDING,
    call: { title: "The keep's goat stands by the altar", line: 'She has come to fetch somebody, and she will not go away · tap to listen' },
    parts: [
      {
        id: 'gorm1',
        title: 'Fire in the Stone',
        text: 'Beat an Infernal Host boss on Hard, with no hero falling: the Devil Leader (wave 8) or the Demon Lord (wave 15)',
        goal: { kind: 'bossDown', n: 1, army: 'infernal', boss: ['devilLeader', 'demonLord'], tier: 1, flawless: true },
        begin: 'The pit-lords dug their hall beneath his quarry, and they broke off a piece of him to wear. Beat one again, on Hard, with nobody lost. Duchess went as far as the edge of the pit this morning, and stood there looking down.',
        piece: EMBER_CRACK,
        reward: { chest: 'bronze' },
      },
      {
        id: 'gorm2',
        title: 'The Buried Foundation',
        text: 'Win the quest battle The Buried Foundation (Kwame or Minh fights; any starter hero may stand in)',
        goal: { kind: 'battle', n: 1, battle: 'buriedFoundation' },
        begin: 'There is a cellar under the keep that nobody has ever opened. Duchess stopped at the door of it and would not be led away. Something is moving about inside. It sounds like chalk on a slate.',
        piece: MASONS_MARK,
        reward: { chest: 'bronze' },
      },
      {
        id: 'gorm3',
        title: 'Stand Your Ground',
        text: 'Take 25,000 damage across Hard army fights that you win with no hero falling',
        goal: { kind: 'tally', n: 25000, stat: 'taken', tier: 1, flawless: true },
        begin: 'He has held these walls up for three hundred years without once letting go. The stone will answer only to those who know what that is. Take twenty-five thousand in blows, on Hard, and win, and let nobody fall.',
        piece: KNOCKING_STONE,
        reward: { chest: 'bronze' },
      },
      {
        id: 'gorm4',
        title: "The Pit, End to End",
        text: "Clear the Infernal Host whole on Hard with the whole party never falling",
        goal: { kind: 'clearArmy', n: 1, army: 'infernal', tier: 1, noHeart: true },
        begin: 'Duchess has gone down to the gate of the pit, and she stands there with her head low. There is something at the far end of it that she wants brought out. Clear the whole of the Infernal Host, on Hard, and let there always be somebody standing.',
        piece: QUARRY_BELL,
        reward: { chest: 'bronze' },
      },
      {
        id: 'gorm5',
        title: "Plumb and True",
        text: "Win 5 army waves on Hard with no hero falling and no sellsword hired at the cart in the run",
        goal: { kind: 'wavesWon', n: 5, mode: 'army', tier: 1, flawless: true, noHires: true },
        begin: 'Duchess has lain down beside the stone. It has almost stopped knocking. He wants to be sure, before he gets up, that what he built is still straight. Five fights on Hard, with nobody fallen, and no sellsword beside you.',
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
        begin: 'He let one scale fall over each land that he crossed, so that he could find his way back to us. The Night Parade took the last of them, and carries it for a lantern. Beat one of its lords, with nobody lost, and take it down.',
        piece: BLACK_SCALE,
        reward: { chest: 'bronze' },
      },
      {
        id: 'vaelkhar2',
        title: 'The Guest Wing',
        text: 'Win the quest battle The Guest Wing (Kwame or Minh fights; any starter hero may stand in)',
        goal: { kind: 'battle', n: 1, battle: 'guestWing' },
        begin: "There is a door at the end of the oldest wing. A chamberlain was told to keep the guest's things until he came back, and he died there, and he has gone on doing it. What he is guarding was meant for us.",
        piece: UNANSWERED_LETTER,
        reward: { chest: 'bronze' },
      },
      {
        id: 'vaelkhar3',
        title: "A King's Ransom",
        text: "Deal 200,000 damage across Hard army fights, casting no king's spell in them",
        goal: { kind: 'tally', n: 200000, stat: 'dealt', mode: 'army', tier: 1, noSpells: true },
        begin: "He broke a tine from his crown and left it with us, as his word that he would return. We sold it. It can be bought back only as it was given, by your own hand: two hundred thousand in blows, on Hard, and none of the king's spells in it.",
        piece: CROWN_TINE,
        reward: { chest: 'bronze' },
      },
      {
        id: 'vaelkhar4',
        title: 'The Broken Chest',
        text: 'Clear the Yokai Night Parade whole with the whole party never falling',
        goal: { kind: 'clearArmy', n: 1, army: 'yokai', noHeart: true },
        begin: 'He left a chest here. He had filled it with gifts for us. The Oni King carried it off, and it is at the very back of the Night Parade. Clear every wave of it, and never let the whole party fall. I would like to know what he meant to give us.',
        piece: VIOLET_SEAL,
        reward: { chest: 'bronze' },
      },
      {
        id: 'vaelkhar5',
        title: 'The Torn Page',
        text: 'Beat 3 army bosses on Hard with no hero falling and no ultimate fired',
        goal: { kind: 'bossDown', n: 3, mode: 'army', tier: 1, flawless: true, noUlts: true },
        begin: 'There was a book in the guest wing with an account of that night. Three lords of the armies tore out the last page. Bring them down on Hard, quietly, with no great strike and nobody lost. Whatever it says, he should hear it from us.',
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
export const PIECES: ReadonlyMap<string, PieceDef> = new Map(CHAINS.flatMap((c) => c.parts.map((p) => [p.piece.id, p.piece] as const)));
/** Every piece a save may hold: Duchess's five too, whether or not her switch is on (a save never loses one). */
const HELD: ReadonlySet<string> = new Set(SEVEN.flatMap((c) => c.parts.map((p) => p.piece.id)));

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
  /** The heroes counted so far by a part that counts heroes (`ChainPart.roll`). */
  roll?: string[];
  /** DUCHESS-EIDOLON: how many times its last step has been lost (the Old Road's words are others after the first). */
  lost?: number;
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
      const roll = c.parts[part]?.roll && Array.isArray(r.roll) ? [...new Set(r.roll.filter((k): k is string => typeof k === 'string'))] : [];
      const lost = Math.floor(Number(r.lost) || 0);
      if (lost > 0 && all) chains[id].lost = lost;
      if (roll.length) Object.assign(chains[id], { roll, progress: Math.min(need, roll.length) });
    }
    if (Object.keys(chains).length) out.chains = chains;
  }
  if (Array.isArray(raw.pieces)) {
    const pieces = [...new Set(raw.pieces.filter((p): p is string => typeof p === 'string' && HELD.has(p)))];
    if (pieces.length) out.pieces = pieces;
  }
  return out;
}
