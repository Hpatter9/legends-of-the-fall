// The Eidolon chains' own quest battles (EIDOLON-CHAINS, batch 5 of the quests and Eidolons design, `docs/notes/eidolon-chains.md`). They
// run on the quest battles' machinery (`questBattles.ts`: their waves, strength, cast, seed and save slot), but no quest in the log opens
// them: a chain's part does (`eidolonChains.ts` `chainWantsBattle`). Kept apart from the eleven ordinary battles (`questBattleData.ts`) so
// the chains can grow without changing those. The owner's rule: a chain only ever asks for heroes of the two starter packs, so each slot
// lists heroes of both packs (a slot's first owned hero takes the part) and its lines name whoever came (`{a}`).
//
// Askel's chain has The Kennel Fires, Nivra's The Glass Mere (`docs/notes/eidolon-chain-2.md`). EIDOLON-TRIAL: each chain's trial, the
// fight against its Eidolon before the binding, is built here from its data in `eidolonTrials.ts` (`trialBattle`). Pure data: no Pixi, no
// DOM.

import { say, tell, wide, type CastMember, type Scene, type Shot } from './sceneKit';
import type { Area } from './board';
import type { QuestBattle } from './questBattles';
import { heroName } from './heroNames';
import { TRIALS, type TrialDef } from './eidolonTrials';

const hero = (kind: string, x: number, more: Partial<CastMember> = {}): CastMember => ({ role: `unit:${kind}`, x, facing: 'right', name: heroName(kind), ...more });
const foe = (kind: string, x: number, scale = 1.2, more: Partial<CastMember> = {}): CastMember => ({ role: `unit:${kind}`, x, facing: 'left', scale, ...more });

/** A story in the cinematics' own shape (played by the page's scene player before the first deploy, and after a win). */
const story = (id: string, title: string, look: Area, cast: Scene['cast'], shots: Shot[]): Scene => ({
  id: `qb-${id}`,
  title,
  blurb: title,
  moment: { kind: 'questBattle', battle: id },
  music: 'solemn',
  cast,
  shots: shots.map((s, i) => (i === 0 ? { look, fx: ['fadeIn'], ...s } : s)),
});

/** EIDOLON-TRIAL: a trial as a quest battle: its arena, its waves (the Eidolon last, under its own name and title), and its two stories:
 *  the place, the Eidolon rising out of it with its challenge and a hero's answer; after the win, its words and the hero's. */
export function trialBattle(t: TrialDef): QuestBattle {
  const boss = t.boss.id;
  const lead = t.cast[0]?.heroes[0] ?? 'knight';
  return {
    id: t.id,
    title: t.part.title,
    blurb: t.blurb,
    land: t.land,
    like: t.like,
    ease: t.ease,
    bossLift: t.lift,
    cast: t.cast,
    waves: t.waves,
    boss: { name: t.boss.name, title: t.boss.title },
    before: (c) =>
      story(t.id, t.part.title, t.land, { a: hero(c[0] ?? lead, 230), e: foe(boss, 380, 1.5, { name: t.boss.name, hidden: true }) }, [
        { cam: wide(290, 200), fx: ['fadeIn'], caption: t.part.title, lines: [tell(t.lines.place)] },
        { cam: wide(310, 205), acts: [{ who: 'e', enter: 380, from: 460 }], cue: 'boom', fx: ['shake'], lines: t.lines.challenge.map((x) => say('e', x)) },
        { angle: 'wide', move: 'still', cam: wide(300, 205), lines: [say('a', t.lines.answer)] },
      ]),
    after: (c) =>
      story(`${t.id}After`, t.part.title, t.land, { a: hero(c[0] ?? lead, 230), e: foe(boss, 370, 1.5, { name: t.boss.name }) }, [
        { angle: 'wide', move: 'still', cam: wide(300, 205), lines: [say('e', t.lines.after)] },
        { angle: 'wide', move: 'still', cam: wide(300, 205), lines: [tell(t.lines.afterHero)] },
      ]),
  };
}

/** DUCHESS-EIDOLON, the end of her chain (`climb.ts`): three stretches of the old road up the hill. She walks from the near rows to the far edge and the
 *  heroes keep the dead of every army from stopping her. Any company may go: no one is asked for by name. The words are docs/design/duchess-script.md's. */
export const OLD_ROAD: QuestBattle = {
  id: 'oldRoad',
  title: 'The Old Road',
  blurb: 'Duchess is going up the hill with everything the keep has lost. Walk beside her. She must reach the top.',
  land: 'highlands',
  like: { army: 'yokai', wave: 13 },
  // (the last stretch is nearly always settled by her walk, not by felling them all: `node tools/duchess-eidolon/road.mjs`, 37% of tries won by a bot at the
  //  Night Parade's level with lives, 60% at 0.45, 27% at 0.6)
  ease: 0.55,
  cast: [],
  rules: { protect: { kind: 'guestDuchess' }, climb: { hp: 1.5 }, ashen: true },
  waves: [
    { foes: ['orcGrunt', 'skeleton', 'packBlack', 'hellImp'] },
    { foes: ['spearman', 'orcBrute', 'packBlack', 'hellImp', 'skeleton'] },
    { foes: ['boneCaptain', 'skeleton', 'orcGrunt', 'packBlack', 'hellImp'], boss: 'final' },
  ],
  boss: { name: 'The Unmourned', title: 'Whom No One Carried' },
  before: (c) =>
    story('oldRoad', 'The Old Road', 'highlands', { d: { role: 'duchess', x: 270, facing: 'right' }, a: hero(c[0] ?? 'knight', 330, { facing: 'left' }), b: hero(c[1] ?? 'archer', 370, { facing: 'left' }), u: foe('boneCaptain', 470, 1.3, { name: 'The Unmourned', hidden: true }) }, [
      { cam: wide(280, 205), fx: ['fadeIn'], caption: 'The north gate', lines: [tell('Nobody had called them. They came out of every door in the keep, and each of them was carrying something.'), tell('A cup. A glove. A drawing of a horse. Some had nothing to bring, and laid a hand on her neck.')] },
      { angle: 'wide', move: 'still', cam: wide(280, 205), lines: [tell('“I have never told anyone how many I sent out who did not come home,” said the ruler. “I know the number.”'), tell('The ruler bent, and told the goat. It did not take long. She stood quite still for it.')] },
      { angle: 'wide', move: 'still', cam: wide(290, 205), lines: [say('a', 'She can hardly lift her head. We will walk in front.'), say('b', 'No. Beside her. That is what she did.'), say('d', 'Mehh.')] },
      { cam: wide(400, 205), acts: [{ who: 'u', enter: 470, from: 540 }], lines: [tell('They came out of the trees without a sound. They wore the marks of every army that ever climbed this hill.'), say('u', 'WHO CARRIED US?')] },
    ]),
  after: (c) =>
    story('oldRoadAfter', 'The Old Road', 'highlands', { d: { role: 'duchess', x: 330, facing: 'right' }, a: hero(c[0] ?? 'knight', 220), b: hero(c[1] ?? 'archer', 180), u: foe('boneCaptain', 420, 1.3, { name: 'The Unmourned' }) }, [
      { cam: wide(300, 205), fx: ['fadeIn'], lines: [tell('She went over the top alone. They heard her bell a little way down the other side, and then they did not hear it.')] },
      { angle: 'wide', move: 'still', cam: wide(300, 205), lines: [tell('She came back up with nothing on her at all. She looked like a much younger goat. She walked past the heroes, and on down the road.'), tell('She went to the dead. She stopped in front of the first of them, and put down her head.'), say('u', '...Us?')] },
      { angle: 'wide', move: 'still', cam: wide(300, 205), lines: [say('a', 'How many are there?'), say('b', 'It does not matter. We are not in a hurry.'), tell('It took until noon. They walked beside her every time.')] },
    ]),
};

export const CHAIN_BATTLES: readonly QuestBattle[] = [
  {
    // (Askel's chain, part 2: the first kings' kennels, still burning, and the wolf who would be the hound)
    id: 'kennelFires',
    title: 'The Kennel Fires',
    blurb: 'The first kings\' kennels are still burning, and a red pack has made its den round the hound\'s iron collar.',
    land: 'autumn',
    like: { army: 'orcs', wave: 11 },
    ease: 1.6,
    // (Ravi or Natsu, one from each starter pack; if neither is owned, any starter hero takes the part)
    cast: [{ heroes: ['wizard', 'archer'], standIns: ['knight', 'peasant', 'samurai', 'kunoichi', 'shambler', 'mummy', 'plagueDoctor', 'yamabushi', 'gorgon', 'kitsune', 'warDrummer', 'paladin', 'inquisitor', 'cleric', 'beastmaster', 'mercenary', 'ranger', 'minotaur', 'banneret'] }],
    waves: [
      { foes: ['packRed', 'packBlack', 'packRed'] },
      { foes: ['packRed', 'packBlack', 'packRed', 'packBlack'] },
      { foes: ['alphaWolf', 'packRed', 'packRed', 'packBlack'], boss: 'final' },
    ],
    boss: { name: 'The Ash-Mane', title: 'Who Would Be the Kennel King' },
    before: (c) =>
      story('kennelFires', 'The Kennel Fires', 'autumn', { a: hero(c[0] ?? 'wizard', 230), mane: foe('alphaWolf', 380, 1.3, { name: 'The Ash-Mane', hidden: true }) }, [
        { cam: wide(290, 200), fx: ['fadeIn', 'glow'], caption: 'The old kennels', lines: [tell('The first kings\' kennels. Black timbers on a hill, and a fire that has burned for three hundred years with nothing left to feed it.')] },
        { angle: 'wide', move: 'still', cam: wide(300, 205), lines: [say('a', 'There are tracks in the ash. A pack is living here.'), tell('Red wolves, with ash in their fur. They are circling an iron collar, and none of them will step over it.')] },
        { cam: wide(310, 205), acts: [{ who: 'mane', enter: 380, from: 460 }], cue: 'boom', fx: ['shake'], lines: [say('mane', 'THE HOUND RAN. THE FIRE\'S KENNEL IS *MINE*.', 'shout')] },
        { angle: 'wide', move: 'still', cam: wide(300, 205), lines: [say('a', 'He did not run. He is waiting to be called. Stand away from that collar.')] },
      ]),
    after: (c) =>
      story('kennelFiresAfter', 'The Kennel Fires', 'autumn', { a: hero(c[0] ?? 'wizard', 260) }, [
        { angle: 'wide', move: 'still', cam: wide(300, 205), lines: [tell('Where the Ash-Mane fell, the iron collar lies in the embers. The keep\'s crest is on its buckle, and it is warm as a hearthstone.'), say('a', 'Someone put this on him gently, once. The inside is worn smooth.')] },
      ]),
  },
  {
    // (Nivra's chain, part 2: the frozen mere she sleeps under, and the frost-giant of her own cold that would keep her asleep for ever)
    id: 'glassMere',
    title: 'The Glass Mere',
    blurb: 'The mere where the Rime Wyrm sleeps is frozen like glass, and things made of its ice walk on it.',
    land: 'snow',
    like: { army: 'beasts', wave: 11 },
    ease: 1.15,
    // (Ayame or Kenji, one from each starter pack; if neither is owned, any starter hero takes the part)
    cast: [{ heroes: ['kunoichi', 'samurai'], standIns: ['knight', 'peasant', 'archer', 'wizard', 'shambler', 'mummy', 'plagueDoctor', 'yamabushi', 'gorgon', 'kitsune', 'warDrummer', 'paladin', 'inquisitor', 'cleric', 'beastmaster', 'mercenary', 'ranger', 'minotaur', 'banneret'] }],
    waves: [
      { foes: ['packWhite', 'crystalGolem', 'packWhite'] },
      { foes: ['packWhite', 'crystalGolem', 'packWhite', 'crystalGolem'] },
      { foes: ['sapphireColossus', 'crystalGolem', 'packWhite', 'packWhite'], boss: 'final' },
    ],
    boss: { name: 'The Hoarfrost Warden', title: 'Who Keeps the Sleeper Cold' },
    before: (c) =>
      story('glassMere', 'The Glass Mere', 'snow', { a: hero(c[0] ?? 'kunoichi', 230), warden: foe('sapphireColossus', 380, 1.3, { name: 'The Hoarfrost Warden', hidden: true }) }, [
        { cam: wide(290, 200), fx: ['fadeIn'], caption: 'The Glass Mere', lines: [tell('A mere, frozen so clear that the dark water shows beneath. Far down, something long and pale lies coiled, and does not move.')] },
        { angle: 'wide', move: 'still', cam: wide(300, 205), lines: [say('a', 'Keep still. The ice is moving, and it is not the wind.'), tell('Shapes of blue crystal step out of the frost, and white wolves run with them.')] },
        { cam: wide(310, 205), acts: [{ who: 'warden', enter: 380, from: 460 }], cue: 'boom', fx: ['shake'], lines: [say('warden', 'THE WYRM SLEEPS, AND WHILE SHE SLEEPS THE WINTER IS MINE. SHE WILL NOT WAKE.', 'shout')] },
        { angle: 'wide', move: 'still', cam: wide(300, 205), lines: [say('a', 'So you are what has kept her under. Nivra! If you can hear us, hold on!')] },
      ]),
    after: (c) =>
      story('glassMereAfter', 'The Glass Mere', 'snow', { a: hero(c[0] ?? 'kunoichi', 260) }, [
        { angle: 'wide', move: 'still', cam: wide(300, 205), lines: [tell("Where the Warden broke apart, a pearl of black ice lies on the mere. Under the glass, the long pale shape stirs, once."), say('a', 'She heard us. We will come back for you, Nivra. That is a promise.')] },
      ]),
  },
  {
    // (Aurelan's chain, part 2: the shrine the sun never reaches, and the gorgon queen who shuttered it)
    id: 'sunlessShrine',
    title: 'The Sunless Shrine',
    blurb: 'The shrine where the Lion\'s crown was hidden is shuttered against the sun, and gorgons keep its hall.',
    land: 'shrine',
    like: { army: 'wildwood', wave: 11 },
    ease: 0.82, // (Q9: 0.78; about 35% for the probe party, docs/notes/eidolon-chains-hard.md)
    // (Kwame or Minh, one from each starter pack; if neither is owned, any starter hero takes the part)
    cast: [{ heroes: ['knight', 'peasant'], standIns: ['samurai', 'kunoichi', 'archer', 'wizard', 'shambler', 'mummy', 'plagueDoctor', 'yamabushi', 'gorgon', 'kitsune', 'warDrummer', 'paladin', 'inquisitor', 'cleric', 'beastmaster', 'mercenary', 'ranger', 'minotaur', 'banneret'] }],
    waves: [
      { foes: ['mazeGorgon1', 'stoneGolem', 'mazeGorgon2'] },
      { foes: ['mazeGorgon1', 'stoneGolem', 'mazeGorgon2', 'stoneGolem'] },
      { foes: ['gorgonQueen', 'stoneGolem', 'mazeGorgon1', 'mazeGorgon2'], boss: 'final' },
    ],
    boss: { name: 'The Eclipse Queen', title: 'Who Keeps the Sun in Stone' },
    before: (c) =>
      story('sunlessShrine', 'The Sunless Shrine', 'shrine', { a: hero(c[0] ?? 'knight', 230), queen: foe('gorgonQueen', 380, 1.3, { name: 'The Eclipse Queen', hidden: true }) }, [
        { cam: wide(290, 200), fx: ['fadeIn'], caption: 'The Sunless Shrine', lines: [tell('A shrine with its shutters nailed down, and no light in it at noon. Statues stand in the dark. All of them are facing the door.')] },
        { angle: 'wide', move: 'still', cam: wide(300, 205), lines: [say('a', 'They were running. All of them. They nearly reached it.'), tell('At the far end of the hall, one after another, eyes open in the dark.')] },
        { cam: wide(310, 205), acts: [{ who: 'queen', enter: 380, from: 460 }], cue: 'boom', fx: ['shake'], lines: [say('queen', 'THERE IS NO MORNING HERE. I TURNED IT TO STONE. KNEEL, LITTLE TORCHES, AND GO OUT.', 'shout')] },
        { angle: 'wide', move: 'still', cam: wide(300, 205), lines: [say('a', 'Lamps up. Do not look at her. Get to the shutters.')] },
      ]),
    after: (c) =>
      story('sunlessShrineAfter', 'The Sunless Shrine', 'shrine', { a: hero(c[0] ?? 'knight', 260) }, [
        { angle: 'wide', move: 'still', cam: wide(300, 205), lines: [tell('Where the Queen turned to rubble, the shutters burst open, and the first light in three hundred years falls on a plinth. A crown of beaten gold lies on it, spiked like rays.'), say('a', 'It is warm. All this time in the dark, and it never went cold.')] },
      ]),
  },
  {
    // (Voltara's chain, part 2: the copper works where the great clock stopped, and the warden who still guards its face)
    id: 'copperWorks',
    title: 'The Copper Works',
    blurb: 'The great clock stopped in the old copper works, and a golem still guards the last spark in it.',
    land: 'forge',
    like: { army: 'labyrinth', wave: 11 },
    ease: 0.97, // (Q9: 0.76 won two in three; about 30% now)
    // (Kwame or Minh, one from each starter pack; if neither is owned, any starter hero takes the part)
    cast: [{ heroes: ['knight', 'peasant'], standIns: ['samurai', 'kunoichi', 'archer', 'wizard', 'shambler', 'mummy', 'plagueDoctor', 'yamabushi', 'gorgon', 'kitsune', 'warDrummer', 'paladin', 'inquisitor', 'cleric', 'beastmaster', 'mercenary', 'ranger', 'minotaur', 'banneret'] }],
    waves: [
      { foes: ['ironGolem', 'stoneGolem', 'crystalGolem'] },
      { foes: ['ironGolem', 'crystalGolem', 'stoneGolem', 'ironGolem'] },
      { foes: ['sapphireColossus', 'ironGolem', 'crystalGolem', 'stoneGolem'], boss: 'final' },
    ],
    boss: { name: 'The Mint-Warden', title: 'Who Keeps the Last Spark' },
    before: (c) =>
      story('copperWorks', 'The Copper Works', 'forge', { a: hero(c[0] ?? 'knight', 230), warden: foe('sapphireColossus', 380, 1.3, { name: 'The Mint-Warden', hidden: true }) }, [
        { cam: wide(290, 200), fx: ['fadeIn'], caption: 'The Copper Works', lines: [tell('Cold furnaces, and copper gone green. High above the floor a great clock has stopped at the minute the pacts broke. Something huge and blue stands under it, and does not move.')] },
        { angle: 'wide', move: 'still', cam: wide(300, 205), lines: [say('a', 'Three hundred years, and it is still humming. Put your hand on the wall. You can feel it.'), tell('A blue spark runs along a pipe and goes in at the Warden\'s chest.')] },
        { cam: wide(310, 205), acts: [{ who: 'warden', enter: 380, from: 460 }], cue: 'boom', fx: ['shake'], lines: [say('warden', 'ONE SPARK IS LEFT. SHE GAVE IT TO THIS PLACE. IT WILL NOT BE TAKEN WHILE I STAND.', 'shout')] },
        { angle: 'wide', move: 'still', cam: wide(300, 205), lines: [say('a', 'You have kept it well. But she is looking for it, and we mean to bring her home.')] },
      ]),
    after: (c) =>
      story('copperWorksAfter', 'The Copper Works', 'forge', { a: hero(c[0] ?? 'knight', 260) }, [
        { angle: 'wide', move: 'still', cam: wide(300, 205), lines: [tell('The Warden falls in a rain of copper, and above it the great clock ticks once. Its face has come down whole: white enamel, with one copper hand.'), say('a', 'It is still going. The Warden was only waiting for someone to hand it to.')] },
      ]),
  },
  {
    // (Gorm's chain, part 2: the cellar under the keep's first foundation, and the clerk of works who was never told it was over)
    id: 'buriedFoundation',
    title: 'The Buried Foundation',
    blurb: 'Under the keep lies its first foundation, where a stone clerk of works still guards the wall that he was told to finish.',
    land: 'dungeon',
    like: { army: 'infernal', wave: 11 },
    ease: 0.28, // (Q9: 0.24 won over half; about 35% now)
    // (Kwame or Minh, one from each starter pack; if neither is owned, any starter hero takes the part)
    cast: [{ heroes: ['knight', 'peasant'], standIns: ['samurai', 'kunoichi', 'archer', 'wizard', 'shambler', 'mummy', 'plagueDoctor', 'yamabushi', 'gorgon', 'kitsune', 'warDrummer', 'paladin', 'inquisitor', 'cleric', 'beastmaster', 'mercenary', 'ranger', 'minotaur', 'banneret'] }],
    waves: [
      { foes: ['stoneGolem', 'ironGolem', 'stoneGolem'] },
      { foes: ['ironGolem', 'magmaGolem', 'stoneGolem', 'ironGolem'] },
      { foes: ['forgeTitan', 'stoneGolem', 'magmaGolem', 'ironGolem'], boss: 'final' },
    ],
    boss: { name: 'The Clerk of Works', title: 'Who Was Never Told It Was Over' },
    before: (c) =>
      story('buriedFoundation', 'The Buried Foundation', 'dungeon', { a: hero(c[0] ?? 'knight', 230), clerk: foe('forgeTitan', 380, 1.3, { name: 'The Clerk of Works', hidden: true }) }, [
        { cam: wide(290, 200), fx: ['fadeIn'], caption: 'The Buried Foundation', lines: [tell('A cellar of great grey blocks, fitted so close that a knife would not go between them. There are chalk marks on the walls, in a giant\'s hand. In the corner something enormous stands with a slate, and counts.')] },
        { angle: 'wide', move: 'still', cam: wide(300, 205), lines: [say('a', 'This is what we have been standing on, all our lives. And someone is still here.'), tell('A stone chisel scratches one more mark on the slate. There are thousands.')] },
        { cam: wide(310, 205), acts: [{ who: 'clerk', enter: 380, from: 460 }], cue: 'boom', fx: ['shake'], lines: [say('clerk', 'THE MASTER HAS NOT COME BACK. THE WORK IS NOT FINISHED. NO ONE MAY TOUCH THE STONE UNTIL HE COMES.', 'shout')] },
        { angle: 'wide', move: 'still', cam: wide(300, 205), lines: [say('a', 'Three hundred years. He never told you that it was done?'), say('a', 'It is done. It stands. There are children asleep on top of it. You can put down the slate.')] },
      ]),
    after: (c) =>
      story('buriedFoundationAfter', 'The Buried Foundation', 'dungeon', { a: hero(c[0] ?? 'knight', 260) }, [
        { angle: 'wide', move: 'still', cam: wide(300, 205), lines: [tell('The Clerk comes apart in a long slow slide of stone, and his slate falls and does not break. Behind him, on the lowest block of the keep, a mark is cut deep: a great G, and under it, smaller, "built this".'), say('a', 'He signed it where no one would ever see. I wonder if he was ashamed of being proud.')] },
      ]),
  },
  {
    // (Vaelkhar's chain, part 2: the keep's oldest guest wing, and the chamberlain still keeping the Dragon King's things)
    id: 'guestWing',
    title: 'The Guest Wing',
    blurb: 'The keep\'s oldest wing has kept a dragon\'s things for three hundred years, and its dead chamberlain still waits for the guest to return.',
    land: 'graveyard',
    // (VAELKHAR-CHAIN: set by the Yokai Night Parade, the army after the Infernal Host, as Gorm's Buried Foundation is by the Host; the old
    //  battle was set by the Golem Forge. `npm run quest-rate`, docs/notes/vaelkhar-chain.md)
    like: { army: 'yokai', wave: 11 },
    ease: 0.22, // (30% for the rating party at the Night Parade's level, 65, as the Buried Foundation's 29% at the Host's)
    // (Kwame or Minh, one from each starter pack; if neither is owned, any starter hero takes the part)
    cast: [{ heroes: ['knight', 'peasant'], standIns: ['samurai', 'kunoichi', 'archer', 'wizard', 'shambler', 'mummy', 'plagueDoctor', 'yamabushi', 'gorgon', 'kitsune', 'warDrummer', 'paladin', 'inquisitor', 'cleric', 'beastmaster', 'mercenary', 'ranger', 'minotaur', 'banneret'] }],
    waves: [
      { foes: ['skeleton', 'spearman', 'boneVolley', 'skeleton'] },
      { foes: ['spearman', 'boneVolley', 'skeleton', 'spearman', 'boneVolley'] },
      { foes: ['lichKing', 'spearman', 'boneVolley', 'skeleton'], boss: 'final' },
    ],
    boss: { name: 'The Chamberlain', title: "Who Keeps the Guest's Things" },
    before: (c) =>
      story('guestWing', 'The Guest Wing', 'graveyard', { a: hero(c[0] ?? 'knight', 230), chamberlain: foe('lichKing', 380, 1.3, { name: 'The Chamberlain', hidden: true }) }, [
        { cam: wide(290, 200), fx: ['fadeIn'], caption: 'The Guest Wing', lines: [tell('A long corridor of shut doors in the oldest wing of the keep. The dust is thick everywhere but at the last door. A chamberlain in rusted mail stands before it, and the handle beneath his hand is bright.')] },
        { angle: 'wide', move: 'still', cam: wide(300, 205), lines: [say('a', 'He died at his post. No one ever came to relieve him.'), tell('The chamberlain opens a ledger. Every page of it says the same thing: "He has not come back."')] },
        { cam: wide(310, 205), acts: [{ who: 'chamberlain', enter: 380, from: 460 }], cue: 'boom', fx: ['shake'], lines: [say('chamberlain', 'THE KEEP GAVE ITS WORD TO THE GUEST. WHAT IS HIS WILL BE HERE WHEN HE RETURNS. YOU SHALL NOT PASS THIS DOOR.', 'shout')] },
        { angle: 'wide', move: 'still', cam: wide(300, 205), lines: [say('a', 'He is coming back. He has asked for them. We were sent to fetch them.'), say('a', '...He cannot hear us. Do it quickly, then. He has earned that much.')] },
      ]),
    after: (c) =>
      story('guestWingAfter', 'The Guest Wing', 'graveyard', { a: hero(c[0] ?? 'knight', 260) }, [
        { angle: 'wide', move: 'still', cam: wide(300, 205), lines: [tell('The Chamberlain sinks down against the last door, and it swings open. There is not a speck of dust in the room. On a cushion lies a letter, sealed in violet wax, in a great dark hand: "To the keep that was kind to me."'), say('a', 'It was never opened. He wrote to us, and nobody answered him.')] },
      ]),
  },
  // (EIDOLON-TRIAL: the trials, one a chain)
  ...TRIALS.map(trialBattle),
  OLD_ROAD,
];
