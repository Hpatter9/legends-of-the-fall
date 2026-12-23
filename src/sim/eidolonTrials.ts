// The Eidolons' trials (EIDOLON-TRIAL, `docs/notes/eidolon-chain-2.md`): the owner's call that chains 2 to 6 end with a fight against the
// Eidolon itself before the binding. Once the three pieces are found the Eidolon tests the keep ("You have the pieces. Do you have the
// nerve?"): a quest battle of the chain's own, the Eidolon the boss, drawn large in its own art. Win it and the binding plays at once; lose it
// and the trial waits in the quest log's Eidolons tab, as any quest battle does.
//
// A trial is one piece of data (`TrialDef`): the boss (its fighter, as a foe of `foes.ts`), its kit (a summoning skill and a passive, read
// by `abilities.ts`), its great attacks (`bossAttacks.ts` signatures), the form it takes at half health (`bossPhases.ts`), the arena (the
// land, the waves, its strength, the cast) and the words (the part in the log, the lines before and after). The tables those files keep
// take each trial in from here, so chains 3 to 6 each add one entry to `TRIALS` and nothing else changes. A chain whose `trial` flag is set
// but has no entry here ends at the binding, as before.
//
// Pure data: no Pixi, no DOM, and only types imported (every table reads this file, so it must not read them).

import type { Area } from './board';
import type { Wave } from './armies';
import type { CastSlot } from './questBattles';
import type { Signature } from './bossAttacks';
import type { PhaseKit } from './bossPhases';
import type { Passive } from './abilities';
import type { UnitDef } from './units';

/** The Eidolon's own skill in its trial: it calls fighters of a kind to its side (`n` a cast, at most `most` standing and `limit` a fight). */
export interface TrialSummon {
  name: string;
  text: string;
  kind: string;
  n: number;
  most: number;
  limit: number;
}

/** A chain's last step, whatever kind of trial it is. */
export interface TrialStep {
  /** The trial's quest battle (a chain battle: `chainBattleData.ts` builds it from here). */
  id: string;
  /** The chain it ends (`eidolonChainData.ts`). */
  chain: string;
  /** The part in the log (`title`: "The Trial"), the goal in words, and the Eidolon's words as it begins. */
  part: { title: string; text: string; begin: string };
  /** The Eidolon fought, where it is a fight against one (Duchess's is not). */
  boss?: UnitDef & { title: string };
}

export interface TrialDef extends TrialStep {
  /** The Eidolon as a fighter (a foe, its sheet its own art); `title` is the intro card's line under its name. */
  boss: UnitDef & { title: string };
  /** Its skill (a summoning) and its passive. */
  kit: { skill: TrialSummon; passive: Passive };
  /** Its great attacks (one or two; a boss with two alternates them). */
  signatures: readonly Signature[];
  /** What it becomes when its health first falls to half. */
  phase: PhaseKit;
  /** The arena: its land, its waves (the last the Eidolon's), how strong (`like`, `ease`, and `lift` on the Eidolon alone), the cast. */
  land: Area;
  waves: readonly Wave[];
  like: { army: string; wave: number };
  ease: number;
  lift: { hp: number; atk: number };
  cast: readonly CastSlot[];
  blurb: string;
  /** The story: the place, the Eidolon's challenge, a hero's answer, and the words after the win. */
  lines: { place: string; challenge: string[]; answer: string; after: string; afterHero: string };
}

/* ------------------------------------------------------------------ Nivra, the Rime Wyrm (chain 2) */

const NIVRA_TRIAL: TrialDef = {
  id: 'nivraTrial',
  chain: 'nivra',
  boss: {
    id: 'nivraWyrm',
    name: 'Nivra',
    title: 'The Rime Wyrm, Who Tests the Keep',
    side: 'foe',
    sheet: 'eidolon_nivra',
    scale: 0.62,
    hp: 1800,
    atk: 50,
    def: 11,
    range: 2,
    moveMs: 900,
    atkMs: 1400,
    jump: 3,
    role: 'Frost breath down a row, ice armour, a pack of frost wolves',
  },
  kit: {
    skill: { name: 'Call of the Mere', text: 'Two frost wolves run out of the snow to her side (four at most, six in a fight)', kind: 'packWhite', n: 2, most: 4, limit: 6 },
    passive: { name: 'Rime Scales', text: 'Blows from the front lose a fifth, and her blows chill', block: 0.2, slow: 1500 },
  },
  signatures: [
    { key: 'rimeBreath', name: 'Rime Breath', rage: 'The Long Winter', el: 'ice', shape: { kind: 'row', w: 1 }, power: 1.7, rider: 'freeze' },
    { key: 'glassTomb', name: 'Glass Tomb', rage: 'The Mere Closes', el: 'ice', shape: { kind: 'ring', r0: 1, r: 2 }, power: 1.4, rider: 'chill' },
  ],
  phase: {
    line: 'THE ICE REMEMBERS EVERY NAME. NOW IT WILL KEEP YOURS!',
    atk: 1.15,
    shield: 0.18,
    adds: { kind: 'packWhite', n: 2 },
    passive: { block: 0.35, thorns: 0.2 },
  },
  land: 'snow',
  waves: [
    { foes: ['packWhite', 'crystalGolem', 'packWhite', 'crystalGolem'] },
    { foes: ['nivraWyrm', 'packWhite', 'packWhite'], boss: 'final' },
  ],
  like: { army: 'beasts', wave: 13 },
  ease: 0.97,
  lift: { hp: 1, atk: 1 },
  // (Ayame or Kenji, as at the Glass Mere; any starter hero stands in)
  cast: [{ heroes: ['kunoichi', 'samurai'], standIns: ['knight', 'peasant', 'archer', 'wizard', 'shambler', 'mummy', 'plagueDoctor', 'yamabushi', 'gorgon', 'kitsune', 'warDrummer', 'paladin', 'inquisitor', 'cleric', 'beastmaster', 'mercenary', 'ranger', 'minotaur', 'banneret'] }],
  blurb: 'Nivra is awake under the broken ice. She will answer no horn until she has met the hands that hold it.',
  part: {
    title: 'The Trial',
    text: 'Win the trial against Nivra herself on the Glass Mere (Ayame or Kenji fights; any starter hero may stand in)',
    begin: 'You carry my scale, my heart and my breath. Come back to the mere, little keep. I will see whether you can bear the rest of me.',
  },
  lines: {
    place: 'The Glass Mere again. The ice has broken open in the middle, and the black water under it is moving.',
    challenge: ['Three hundred winters, and small fires come walking on my roof.', 'Everything that crossed this ice before you is still in it.', 'You have the pieces. Do you have the nerve?'],
    answer: 'We said that we would come back for you. We are here.',
    after: 'The pack ran from me, and you stood. I kept the passes for the first kings. Sound your horn, and I will keep them for you.',
    afterHero: 'She is laughing. It sounds like the ice going out of a river in spring.',
  },
};


/* ------------------------------------------------------------------ Aurelan, the Lion of Dawn (chain 3, `docs/notes/eidolon-chain-3.md`) */

const AURELAN_TRIAL: TrialDef = {
  id: 'aurelanTrial',
  chain: 'aurelan',
  boss: {
    id: 'aurelanLion',
    name: 'Aurelan',
    title: 'The Lion of Dawn, Who Tests the Keep',
    side: 'foe',
    sheet: 'eidolon_aurelan',
    scale: 0.6,
    hp: 1800,
    atk: 52,
    def: 9,
    range: 1,
    moveMs: 650,
    atkMs: 1200,
    jump: 4,
    role: 'Lances of light on a column, a roaring that stuns the front rank, a dome of dawn',
  },
  kit: {
    skill: { name: 'The Pride Answers', text: "Two of the grove's satyrs run to the Lion's side, sworn to the dawn (four at most, six in a fight)", kind: 'groveSatyr1', n: 2, most: 4, limit: 6 },
    passive: { name: 'Dome of Dawn', text: 'A radiant dome stands round him: blows from the front lose a quarter', block: 0.25 },
  },
  signatures: [
    { key: 'dawnLances', name: 'Lances of Dawn', rage: 'The Sun Comes Down', el: 'light', shape: { kind: 'rain', n: 3 }, power: 1.5, rider: 'burn' },
    { key: 'dawnRoar', name: 'Dawnbreak Roar', rage: 'Dawnbreak Unending', el: 'light', shape: { kind: 'row', w: 1 }, power: 1.4, rider: 'stun' },
  ],
  phase: {
    line: 'THE NIGHT IS OVER. STAND IN MY LIGHT, IF YOU CAN!',
    atk: 1.2,
    heal: 0.08,
    shield: 0.2,
    haste: 6000,
    adds: { kind: 'groveSatyr1', n: 2 },
    passive: { block: 0.35 },
  },
  land: 'highlands',
  waves: [
    { foes: ['groveSatyr1', 'groveSatyr2', 'groveSatyr3', 'groveSatyr1'] },
    { foes: ['aurelanLion', 'groveSatyr2', 'groveSatyr3'], boss: 'final' },
  ],
  like: { army: 'wildwood', wave: 13 },
  ease: 0.68,
  lift: { hp: 1, atk: 1 },
  // (Kwame or Minh, one from each starter pack; any starter hero stands in)
  cast: [{ heroes: ['knight', 'peasant'], standIns: ['samurai', 'kunoichi', 'archer', 'wizard', 'shambler', 'mummy', 'plagueDoctor', 'yamabushi', 'gorgon', 'kitsune', 'warDrummer', 'paladin', 'inquisitor', 'cleric', 'beastmaster', 'mercenary', 'ranger', 'minotaur', 'banneret'] }],
  blurb: 'Aurelan waits on the hill at the edge of dawn. He walked before kings, and he will not walk before cowards.',
  part: {
    title: 'The Trial',
    text: 'Win the trial against Aurelan himself on the Dawn Hill (Kwame or Minh fights; any starter hero may stand in)',
    begin: 'You kept a lamp alight when mine had failed. Climb the hill before sunrise, and we will learn which of us can bear the light.',
  },
  lines: {
    place: 'The hill above the Rookery, an hour before sunrise. The east is grey, and something vast and golden is waiting in it.',
    challenge: ['I lay down in the dark, and I lost count of the nights. You did not.', 'But a lamp is a small fire. Can you stand before the sun?'],
    answer: 'We have buried friends in the dark. We will not turn from the morning.',
    after: 'You did not cover your eyes. When your horn sounds, I will walk ahead of you, as I walked ahead of the first kings.',
    afterHero: 'The sun comes up behind him, and for the first time that winter it is on time.',
  },
};

/* ------------------------------------------------------------------ Voltara, the Copper Goddess (chain 4, `docs/notes/eidolon-chain-4.md`) */

const VOLTARA_TRIAL: TrialDef = {
  id: 'voltaraTrial',
  chain: 'voltara',
  boss: {
    id: 'voltaraGoddess',
    name: 'Voltara',
    title: 'The Copper Goddess, Who Tests the Keep',
    side: 'foe',
    sheet: 'eidolon_voltara',
    scale: 0.6,
    hp: 1700,
    atk: 50,
    def: 8,
    range: 4,
    moveMs: 750,
    atkMs: 1150,
    jump: 4,
    shot: 'bolt',
    role: 'A chain of lightning that leaps hero to hero, a storm that strikes where it has marked, a ring of copper that turns shots aside',
  },
  kit: {
    skill: { name: 'Copper Sentries', text: "Two crystal golems, wired to her coil, step out of the storm to her side (three at most, five in a fight)", kind: 'crystalGolem', n: 2, most: 3, limit: 5 },
    passive: { name: 'Copper Ring', text: 'A ring of copper turns shots aside (they lose 40%), and her blows may arc to a second hero beside the first', scales: 0.4, arc: 0.5 },
  },
  signatures: [
    { key: 'chainArc', name: 'Chain Lightning', rage: 'The Arc Unbroken', el: 'lightning', shape: { kind: 'line', len: 8, w: 1 }, power: 1.45, rider: 'stun' },
    { key: 'stormMark', name: 'Marked Storm', rage: 'The Sky Falls In', el: 'lightning', shape: { kind: 'rain', n: 4 }, power: 1.3, rider: 'burn' },
  ],
  phase: {
    line: 'LET THE WHOLE SKY IN! LET IT ALL COME DOWN!',
    atk: 1.25,
    heal: 0.06,
    shield: 0.2,
    haste: 7000,
    adds: { kind: 'crystalGolem', n: 1 },
    passive: { scales: 0.55, arc: 0.8 },
  },
  land: 'crystal',
  waves: [
    { foes: ['mazeGorgon1', 'mazeMino1', 'mazeGorgon2', 'mazeMino2'] },
    { foes: ['voltaraGoddess', 'mazeGorgon3', 'mazeMino3'], boss: 'final' },
  ],
  like: { army: 'labyrinth', wave: 13 },
  ease: 0.65, // (Q9: 0.6 won three in four; about 15 to 20% now)
  // (the joint rebalance: Voltara herself eased, so the level-40 party of the chain's test wins about 6 trials in 10 again, as before the D&D
  // scores; 2 in 10 after them, docs/notes/stats-2.md and docs/notes/joint-rebalance.md)
  lift: { hp: 0.88, atk: 0.88 },
  // (Kwame or Minh, one from each starter pack; any starter hero stands in)
  cast: [{ heroes: ['knight', 'peasant'], standIns: ['samurai', 'kunoichi', 'archer', 'wizard', 'shambler', 'mummy', 'plagueDoctor', 'yamabushi', 'gorgon', 'kitsune', 'warDrummer', 'paladin', 'inquisitor', 'cleric', 'beastmaster', 'mercenary', 'ranger', 'minotaur', 'banneret'] }],
  blurb: 'Voltara hangs over the Lightning Heights with the storm in her hands. Every roof she ever came to has burned.',
  part: {
    title: 'The Trial',
    text: 'Win the trial against Voltara herself on the Lightning Heights (Kwame or Minh fights; any starter hero may stand in)',
    begin: 'You have my wire, my hour and my storm in a glass. Stand under the open sky, and show me a house that can bear to have me in it.',
  },
  lines: {
    place: 'The Lightning Heights above the keep, where the crystals hum and the sky is black at noon. Something bright hangs in the middle of the storm, turning slowly.',
    challenge: ['I have come to so many doors. I touched them, and they burned.', 'Yours is a small one. Tell me it will hold. Then hold it.'],
    answer: 'Strike, then. No one here will shut the door on you.',
    after: 'It held. Three hundred years of doors, and one has held. Call me with your horn, and I will come home to it.',
    afterHero: 'She comes down out of the storm, and the clouds break behind her. For the first time in weeks, rain falls on the keep.',
  },
};

/* ------------------------------------------------------------------ Gorm, the Quarry Titan (chain 5, `docs/notes/eidolon-chain-5.md`) */

const GORM_TRIAL: TrialDef = {
  id: 'gormTrial',
  chain: 'gorm',
  boss: {
    id: 'gormTitan',
    name: 'Gorm',
    title: 'The Quarry Titan, Who Tests the Keep',
    side: 'foe',
    sheet: 'eidolon_gorm',
    scale: 0.66,
    hp: 2600,
    atk: 55,
    def: 16,
    range: 1,
    moveMs: 1000,
    atkMs: 1500,
    jump: 2,
    role: 'A landslide that clears the ground round him, pillars that rise where he has marked, a hide of granite that cannot be shoved',
  },
  kit: {
    skill: { name: 'Stone Raises Stone', text: 'Two stone golems peel off the quarry wall to his side (four at most, six in a fight)', kind: 'stoneGolem', n: 2, most: 4, limit: 6 },
    passive: { name: 'Granite Hide', text: 'Blows from the front lose a third, he cannot be shoved, and what strikes him in melee takes a tenth back', block: 0.33, steady: true, thorns: 0.1 },
  },
  signatures: [
    { key: 'landslide', name: 'Landslide', rage: 'The Hill Comes Down', el: 'earth', shape: { kind: 'ring', r0: 1, r: 3 }, power: 1.45, rider: 'shove' },
    { key: 'risingPillars', name: 'Rising Pillars', rage: 'The Whole Quarry', el: 'earth', shape: { kind: 'rain', n: 4 }, power: 1.35, rider: 'stun' },
  ],
  phase: {
    line: 'I WAS THE HILL. I AM STILL THE HILL. NOW IT MOVES!',
    atk: 1.2,
    heal: 0.05,
    shield: 0.25,
    adds: { kind: 'stoneGolem', n: 2 },
    passive: { block: 0.45, thorns: 0.2 },
  },
  land: 'ruins',
  waves: [
    { foes: ['stoneGolem', 'ironGolem', 'magmaGolem', 'stoneGolem'] },
    { foes: ['gormTitan', 'stoneGolem', 'ironGolem'], boss: 'final' },
  ],
  like: { army: 'infernal', wave: 13 },
  ease: 0.285, // (Q9: 0.27; about a quarter)
  lift: { hp: 1, atk: 1 },
  // (Kwame or Minh, one from each starter pack; any starter hero stands in)
  cast: [{ heroes: ['knight', 'peasant'], standIns: ['samurai', 'kunoichi', 'archer', 'wizard', 'shambler', 'mummy', 'plagueDoctor', 'yamabushi', 'gorgon', 'kitsune', 'warDrummer', 'paladin', 'inquisitor', 'cleric', 'beastmaster', 'mercenary', 'ranger', 'minotaur', 'banneret'] }],
  blurb: 'Gorm lies in the Old Quarry, half hill and half titan. He raised the walls of the keep. He means to learn who stands behind them.',
  part: {
    title: 'The Trial',
    text: 'Win the trial against Gorm himself in the Old Quarry (Kwame or Minh fights; any starter hero may stand in)',
    begin: 'You have the flake, the mark and the stone. Come down to the quarry. I built the walls. I have not yet weighed the people.',
  },
  lines: {
    place: 'The Old Quarry, a mile below the keep: grey walls cut in great steps, moss on every ledge. A part of the hillside stands up and turns round.',
    challenge: ['Someone has been down to my foundations, and read what I wrote there.', 'Stone I can trust. Now I will lean on you.'],
    answer: 'We have been safe on your stones for three hundred years. We came to say so.',
    after: 'I built it well, and no one had ever told me. When the horn sounds, the hill will stand up with you.',
    afterHero: 'He lays one hand flat on the ground, very carefully, and far off, in the keep, every wall is warm to the touch.',
  },
};


/* ------------------------------------------------------------------ Vaelkhar, the Dragon King (chain 6, VAELKHAR-CHAIN, `docs/notes/vaelkhar-chain.md`) */

const VAELKHAR_TRIAL: TrialDef = {
  id: 'vaelkharTrial',
  chain: 'vaelkhar',
  boss: {
    id: 'vaelkharKing',
    name: 'Vaelkhar',
    title: 'The Dragon King, Who Tests the Keep',
    side: 'foe',
    sheet: 'eidolon_vaelkhar',
    scale: 0.7,
    hp: 3000,
    atk: 60,
    def: 14,
    range: 3,
    moveMs: 700,
    atkMs: 1150,
    jump: 5,
    shot: 'curse',
    role: 'A torrent of black fire down a whole line, a void that drags heroes in, scales that turn shots aside and drink what they stop',
  },
  kit: {
    skill: { name: 'The Court of Night', text: 'Two demons of his court step out of the dark to his side (three at most, five in a fight)', kind: 'hellDemon', n: 2, most: 3, limit: 5 },
    passive: { name: 'Doom Scales', text: 'Blows from the front lose a quarter, shots lose a third, and he heals a fifth of the damage he deals', block: 0.25, scales: 0.33, leech: 0.2 },
  },
  signatures: [
    { key: 'voidfire', name: 'Voidfire', rage: 'Torrent of Night', el: 'dark', shape: { kind: 'line', len: 9, w: 2 }, power: 1.6, rider: 'curse' },
    { key: 'voidCollapse', name: 'The Void Collapses', rage: 'Crown of Night', el: 'dark', shape: { kind: 'pull', reach: 6, drag: 2, r: 2 }, power: 1.5, rider: 'stun' },
  ],
  phase: {
    line: 'KNEEL, LITTLE KING. THEN STAND, AND WATCH!',
    atk: 1.3,
    heal: 0.08,
    shield: 0.25,
    haste: 8000,
    adds: { kind: 'hellDemon', n: 2 },
    passive: { block: 0.35, scales: 0.5, leech: 0.35 },
  },
  land: 'volcano',
  waves: [
    { foes: ['hellImp', 'hellDemon', 'hellImp', 'hellDemon'] },
    { foes: ['vaelkharKing', 'hellDemon', 'hellImp', 'hellDemon'], boss: 'final' },
  ],
  // (VAELKHAR-CHAIN: the capstone after Gorm's, set by the Yokai Night Parade, the army after the Infernal Host his chain is run on (the old
  //  trial was set by the Golem Forge, for a Calamity that had no level); `npm run quest-rate`, docs/notes/vaelkhar-chain.md)
  like: { army: 'yokai', wave: 13 },
  ease: 0.195, // (30% for the rating party at the Night Parade's level, 65, as Gorm's trial's 29% at the Host's)
  lift: { hp: 1, atk: 1 },
  // (Kwame or Minh, one from each starter pack; any starter hero stands in)
  cast: [{ heroes: ['knight', 'peasant'], standIns: ['samurai', 'kunoichi', 'archer', 'wizard', 'shambler', 'mummy', 'plagueDoctor', 'yamabushi', 'gorgon', 'kitsune', 'warDrummer', 'paladin', 'inquisitor', 'cleric', 'beastmaster', 'mercenary', 'ranger', 'minotaur', 'banneret'] }],
  blurb: 'Vaelkhar hangs above the Black Summit, east of the keep, and the sun has gone out behind him. He will see who keeps the door before he passes through it.',
  part: {
    title: 'The Trial',
    text: 'Win the trial against Vaelkhar himself on the Black Summit (Kwame or Minh fights; any starter hero may stand in)',
    begin: 'You have the scale, the letter, the tine, the seal and the ledger. Bring them up to the Black Summit, and bring whoever thinks to hold my horn.',
  },
  lines: {
    place: "The Black Summit, a day's ride east of the keep, where the sun has been put out like a candle. A halo of violet fire hangs in the dark, and under it something immense unfolds its wings.",
    challenge: ['Five who once answered to me now answer to you.', 'A king may take back what is his. Show me why I should leave it in your hands.'],
    answer: 'They were not taken. Each of them chose us. Try us, and choose.',
    after: 'I was your guest once, and today I was your enemy. I will not be that again. Sound the horn, and night itself will answer.',
    afterHero: 'He folds his wings, one and then the other, and behind him the sun comes back. There is frost on the ground, and it begins to shine.',
  },
};

/** Every trial written, one a chain. */
export const TRIALS: readonly TrialDef[] = [NIVRA_TRIAL, AURELAN_TRIAL, VOLTARA_TRIAL, GORM_TRIAL, VAELKHAR_TRIAL];

/** DUCHESS-EIDOLON: hers is not a fight against her: the walk up the Old Road (`climb.ts`; its battle is `OLD_ROAD` in `chainBattleData.ts`). */
export const OLD_ROAD_TRIAL: TrialStep = {
  id: 'oldRoad',
  chain: 'duchess',
  part: {
    title: 'The Old Road',
    text: 'Bring Duchess to the top of the hill',
    begin: 'Duchess is going up the hill with everything the keep has lost. Walk beside her. She must reach the top.',
  },
};
const STEPS: readonly TrialStep[] = [...TRIALS, OLD_ROAD_TRIAL];

const BY_CHAIN = new Map(TRIALS.map((t) => [t.chain, t]));
/** A chain's trial, if one is written. */
export const trialOfChainId = (chain: string): TrialDef | undefined => BY_CHAIN.get(chain);
/** The trial a battle is, if it is one. */
export const trialOfBattle = (battle: string): TrialDef | undefined => TRIALS.find((t) => t.id === battle);
/** A chain's last step, a fight against its Eidolon or not; and the one a battle is, if it is one. */
export const stepOfChainId = (chain: string): TrialStep | undefined => STEPS.find((t) => t.chain === chain);
export const stepOfBattle = (battle: string): TrialStep | undefined => STEPS.find((t) => t.id === battle);
