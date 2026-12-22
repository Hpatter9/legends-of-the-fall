// The hero quests' own battles (SECRET-HEROES, `docs/notes/secret-heroes.md`): one each, the last part of a tale told in the tavern
// (`questData/tales.ts`), at whose end a secret hero joins. They run on the quest battles' machinery (`questBattles.ts`: strength, cast,
// seed, save slot, Try again, practice replays) and are opened by their quest as any battle quest is. Kept apart from the eleven
// ordinary battles (`questBattleData.ts`) and the Eidolon chains' (`chainBattleData.ts`).
//
// The cast rule is the chains': the one slot takes a hero of either starter pack, with every other starter hero standing in, so any
// save can field it. The hero the tale is about is in each story only as a stranger: a dark figure, never named, never in a close-up
// (a close-up would show the hero's painted portrait), so the story keeps the secret the hand-in then reveals.
//
// Pure data: no Pixi, no DOM.

import { say, shoot, tell, wide, type CastMember, type Scene, type Shot } from './sceneKit';
import type { Area } from './board';
import type { QuestBattle } from './questBattles';
import { heroName } from './heroNames';

const hero = (kind: string, x: number, more: Partial<CastMember> = {}): CastMember => ({ role: `unit:${kind}`, x, facing: 'right', name: heroName(kind), ...more });
const foe = (kind: string, x: number, scale = 1.2, more: Partial<CastMember> = {}): CastMember => ({ role: `unit:${kind}`, x, facing: 'left', scale, ...more });
/** The tale's hero, unrevealed: a black figure called only "The stranger" (`shade`), so neither the name nor the look is given away. */
const stranger = (kind: string, x: number, facing: 'left' | 'right' = 'left'): CastMember => ({ role: `unit:${kind}`, x, facing, shade: true, name: 'The stranger' });
/** A quest giver, heard over the opening: their face fills the picture as they speak (`face:<giver>`). */
const giver = (key: string, name: string): CastMember => ({ role: `face:${key}`, x: 0, facing: 'right', hidden: true, name });
const card = (name: string, title: string): Shot['title'] => ({ over: title, name });

const story = (id: string, title: string, look: Area, cast: Scene['cast'], shots: Shot[]): Scene => ({
  id: `qb-${id}`,
  title,
  blurb: title,
  moment: { kind: 'questBattle', battle: id },
  music: 'solemn',
  out: id.endsWith('After') ? 'fade' : 'smash',
  cast,
  shots: shots.map((s, i) => (i === 0 ? { look, fx: ['fadeIn'], ...s } : s)),
});

/** The one slot: a hero from either starter pack (the first owned), any other starter hero standing in. */
const STARTER_SLOT = (first: readonly string[]) => ({ heroes: first, standIns: ['knight', 'samurai', 'archer', 'peasant', 'kunoichi', 'wizard'].filter((k) => !first.includes(k)) });

export const TALE_BATTLES: readonly QuestBattle[] = [
  {
    // (The Thing at the Fold, part 2: the moonlit pack comes for Maud's fold, and for the stranger hiding in it)
    id: 'moonFold',
    title: 'The Moonlit Fold',
    blurb: "Old Maud's fold under a full moon. A white-eyed pack is coming for the one who guards her sheep.",
    land: 'plains',
    like: { army: 'beasts', wave: 12 },
    ease: 1,
    cast: [STARTER_SLOT(['knight', 'peasant'])],
    waves: [
      { foes: ['packBlack', 'packBlack', 'packRed'] },
      { foes: ['packRed', 'packBlack', 'packWhite', 'packRed'] },
      { foes: ['alphaWolf', 'packWhite', 'packRed', 'packBlack'], boss: 'final' },
    ],
    boss: { name: 'The Grey Widow', title: 'Mother of the Moonlit Pack' },
    before: (c) =>
      story('moonFold', 'The Moonlit Fold', 'plains', { maud: giver('shepherd', 'Old Maud'), a: hero(c[0] ?? 'knight', 220), who: stranger('werewolf', 330), widow: foe('alphaWolf', 450, 1.3, { name: 'The Grey Widow', hidden: true }) }, [
        { cam: wide(300, 200), ...shoot('wide', undefined, 'pan'), caption: 'The high fold, at the full moon', lines: [say('maud', 'The sheep are in, and the gate is shut. He is at the back, where the light does not reach.')] },
        { cam: wide(330, 205), ...shoot('medium', 'who', 'pushIn'), lines: [tell('The sheep are pressed close against something at the back of the fold. They are not afraid of it.')] },
        { cam: wide(300, 205), ...shoot('two', 'a'), lines: [say('a', 'You could have run. Why did you stay?'), say('who', 'She knows my scent now. If I run, she comes here anyway, and the old woman is alone.', 'whisper')] },
        { cam: wide(450, 205), ...shoot('low', 'widow', 'pushIn', 'smash'), acts: [{ who: 'widow', enter: 450, from: 'right' }], cue: 'boom', fx: ['shake'], title: card('The Grey Widow', 'Mother of the Moonlit Pack'), lines: [say('widow', 'I made him. He is *mine*. Give him to me, and the woman may live.', 'shout')] },
        { cam: wide(260, 205), ...shoot('medium', 'a', 'snapZoom'), acts: [{ who: 'a', pose: 'strike' }], lines: [say('a', 'He says otherwise. Stay behind me, Maud.')] },
      ]),
    after: (c) =>
      story('moonFoldAfter', 'The Moonlit Fold', 'plains', { a: hero(c[0] ?? 'knight', 240), who: stranger('werewolf', 340) }, [
        { cam: wide(290, 205), ...shoot('wide', undefined, 'pullOut'), lines: [tell('The pack is gone over the hill. A cloud covers the moon, and a man gets up slowly out of the straw.')] },
        { cam: wide(300, 205), ...shoot('two', 'a', 'still', 'dissolve'), hold: 1.2, lines: [say('who', 'I was afraid that I would wake and find I had done it. Tell her that I will come in to the fire now.', 'whisper')] },
      ]),
  },
  {
    // (A Captain in Chains, part 3: the tide brings the stranger's second crew up the moat, to take their captain home)
    id: 'chainsTide',
    title: 'The Tide in the Moat',
    blurb: "A drowned crew wades up the keep's moat at the spring tide, to take their captain back down with them.",
    land: 'swamp',
    like: { army: 'wildwood', wave: 11 },
    ease: 1.2,
    cast: [STARTER_SLOT(['samurai', 'kunoichi'])],
    waves: [
      { foes: ['skeleton', 'boneVolley', 'skeleton'] },
      { foes: ['spearman', 'skeleton', 'boneVolley', 'skeleton'] },
      { foes: ['boneCaptain', 'spearman', 'boneVolley', 'skeleton'], boss: 'final' },
    ],
    boss: { name: 'Mistress Marrow', title: 'First Mate of the Lost Crew' },
    before: (c) =>
      story('chainsTide', 'The Tide in the Moat', 'swamp', { brannock: giver('gaoler', 'Brannock'), a: hero(c[0] ?? 'samurai', 220), who: stranger('dreadPirate', 320), marrow: foe('boneCaptain', 450, 1.3, { name: 'Mistress Marrow', hidden: true }) }, [
        { cam: wide(300, 200), ...shoot('wide', undefined, 'pan'), weather: 'rain', caption: "The keep's moat, at the spring tide", lines: [say('brannock', 'The moat is up to the grates. He told me to go home and leave the key. Here is the key.')] },
        { cam: wide(320, 205), ...shoot('medium', 'who'), weather: 'rain', lines: [tell('The prisoner stands at the edge of the water in his chains, listening to something under it.'), say('who', 'That is my crew. They went down twice for me. They cannot see why I came back without them.')] },
        { cam: wide(290, 205), ...shoot('two', 'a'), weather: 'rain', lines: [say('a', 'Do you want to go with them?'), say('who', 'Some nights. Not this one. I would like to see one crew come through.')] },
        { cam: wide(450, 205), ...shoot('low', 'marrow', 'pushIn', 'smash'), weather: 'rain', acts: [{ who: 'marrow', enter: 450, from: 'right' }], cue: 'slam', title: card('Mistress Marrow', 'First Mate of the Lost Crew'), lines: [say('marrow', 'Captain. The watch is set. We have kept your place *so* long.', 'shout')] },
        { cam: wide(260, 205), ...shoot('medium', 'a', 'snapZoom'), weather: 'rain', lines: [say('a', 'He is not going. You will have to come through us.')] },
      ]),
    after: (c) =>
      story('chainsTideAfter', 'The Tide in the Moat', 'swamp', { a: hero(c[0] ?? 'samurai', 240), who: stranger('dreadPirate', 330) }, [
        { cam: wide(290, 205), ...shoot('wide', undefined, 'pullOut'), lines: [tell('The tide goes out, and takes the bones with it. The man in chains is saying their names.')] },
        { cam: wide(300, 205), ...shoot('two', 'a', 'still', 'dissolve'), hold: 1.2, lines: [say('who', 'They heard me. They have never heard me before. Bring the key, friend. I am staying.')] },
      ]),
  },
  {
    // (The Iron Pilgrim, part 2: the Forge's foreman sends its golems to fetch back the walker that left)
    id: 'ironMarch',
    title: 'The Long March',
    blurb: 'A stone of a fallen fortress has walked out of the Golem Forge, and the Forge wants it back.',
    land: 'forge',
    like: { army: 'golems', wave: 12 },
    ease: 0.33,
    cast: [STARTER_SLOT(['knight', 'wizard'])],
    waves: [
      { foes: ['stoneGolem', 'ironGolem', 'stoneGolem'] },
      { foes: ['crystalGolem', 'magmaGolem', 'stoneGolem', 'ironGolem'] },
      { foes: ['forgeTitan', 'ironGolem', 'magmaGolem', 'stoneGolem'], boss: 'final' },
    ],
    boss: { name: 'The Foreman', title: 'Who Counts Every Stone' },
    before: (c) =>
      story('ironMarch', 'The Long March', 'forge', { edda: giver('smith', 'Edda Coalbrook'), a: hero(c[0] ?? 'knight', 220), who: stranger('juggernaut', 330, 'right'), foreman: foe('forgeTitan', 460, 1.3, { name: 'The Foreman', hidden: true }) }, [
        { cam: wide(300, 200), ...shoot('wide', undefined, 'pan'), caption: 'The road down from the Forge', lines: [say('edda', 'There. It has walked all night, and it has not once looked back. Do you see what it is carrying?')] },
        { cam: wide(330, 205), ...shoot('medium', 'who', 'track'), acts: [{ who: 'who', walk: 360 }], lines: [tell('A shape the size of a gatehouse comes down the road, with a great door strapped to its back.')] },
        { cam: wide(300, 205), ...shoot('two', 'a'), lines: [say('a', 'Where will you go?'), say('who', 'Somewhere with people behind the wall. I will do it better this time.')] },
        { cam: wide(460, 205), ...shoot('low', 'foreman', 'pushIn', 'smash'), acts: [{ who: 'foreman', enter: 460, from: 'right' }], cue: 'earthRumble', fx: ['rumble'], title: card('The Foreman', 'Who Counts Every Stone'), lines: [say('foreman', 'ONE STONE IS MISSING. ONE STONE WILL RETURN. THE COUNT IS NEVER WRONG.', 'shout')] },
        { cam: wide(260, 205), ...shoot('medium', 'a', 'snapZoom'), lines: [say('a', 'It is not a stone. It is with us.')] },
      ]),
    after: (c) =>
      story('ironMarchAfter', 'The Long March', 'forge', { a: hero(c[0] ?? 'knight', 240), who: stranger('juggernaut', 340) }, [
        { cam: wide(290, 205), ...shoot('wide', undefined, 'pullOut'), lines: [tell('The Foreman breaks, and the counting stops. The walker sets down its door in the road, very gently.')] },
        { cam: wide(300, 205), ...shoot('two', 'a', 'still', 'dissolve'), hold: 1.2, lines: [say('who', 'No one has stood in front of me before. Tell the smith that I am coming to her fire.')] },
      ]),
  },

  /* ------------------------------------------------------------ HERO-TALES-2: the other seven tales' battles */
  {
    // (The Ledger of the Unburied, part 3: the Legion comes to the chapel yard for the sexton's ledger, and the visitor stands at the gate)
    id: 'thirteenthBell',
    title: 'The Thirteenth Bell',
    blurb: "The chapel bell rings thirteen, and the Undead Legion climbs the yard wall for Sexton Pell's ledger of names.",
    land: 'graveyard',
    like: { army: 'labyrinth', wave: 12 },
    ease: 0.95,
    cast: [STARTER_SLOT(['archer', 'wizard'])],
    waves: [
      { foes: ['skeleton', 'spearman', 'boneVolley', 'skeleton'] },
      { foes: ['boneCaptain', 'spearman', 'boneVolley', 'skeleton'], boss: 'mid' },
      { foes: ['lichKing', 'spearman', 'boneVolley', 'skeleton', 'skeleton'], boss: 'final' },
    ],
    boss: { name: 'The Roll-Caller', title: 'Who Reads the Names of the Dead' },
    before: (c) =>
      story('thirteenthBell', 'The Thirteenth Bell', 'graveyard', { pell: giver('sexton', 'Sexton Pell'), a: hero(c[0] ?? 'archer', 220), who: stranger('reaper', 330), caller: foe('lichKing', 460, 1.3, { name: 'The Roll-Caller', hidden: true }) }, [
        { cam: wide(300, 200), ...shoot('wide', undefined, 'pan'), weather: 'motes', caption: 'The chapel yard, at the thirteenth bell', lines: [say('pell', 'That is twelve. And that is thirteen. I will be in the chapel. I will keep on reading.')] },
        { cam: wide(330, 205), ...shoot('medium', 'who', 'pushIn'), weather: 'motes', lines: [tell('At the gate of the yard a thin figure waits, with a ledger under one arm and a scythe in his hand.')] },
        { cam: wide(300, 205), ...shoot('two', 'a'), lines: [say('a', 'The sexton sent us. He says that you are not to do this alone.'), say('who', 'I do not know how that is done. Will you show me?', 'whisper')] },
        { cam: wide(460, 205), ...shoot('low', 'caller', 'pushIn', 'smash'), acts: [{ who: 'caller', enter: 460, from: 'right' }], cue: 'boom', fx: ['shake'], title: card('The Roll-Caller', 'Who Reads the Names of the Dead'), lines: [say('caller', 'Those names are *mine*. They have been mine since the day they were buried.', 'shout')] },
        { cam: wide(260, 205), ...shoot('medium', 'a', 'snapZoom'), acts: [{ who: 'a', pose: 'strike' }], lines: [say('a', 'Then come and take them from us.')] },
      ]),
    after: (c) =>
      story('thirteenthBellAfter', 'The Thirteenth Bell', 'graveyard', { a: hero(c[0] ?? 'archer', 240), who: stranger('reaper', 340) }, [
        { cam: wide(290, 205), ...shoot('wide', undefined, 'pullOut'), lines: [tell('The bell stops. The Legion lies down where it stood, and this time it does not get up.')] },
        { cam: wide(300, 205), ...shoot('two', 'a', 'still', 'dissolve'), hold: 1.2, lines: [say('who', 'I have written them all in. There is a light on in the chapel. I would like to go in to him.', 'whisper')] },
      ]),
  },
  {
    // (The Pawned Blade, part 2: the Infernal Host's collectors come up Lantern Row for the sword and the man who owns it)
    id: 'debtCollectors',
    title: 'The Host on Lantern Row',
    blurb: 'The Infernal Host comes up Lantern Row with fire, to take back a black sword and the man who carries it.',
    land: 'desert',
    like: { army: 'golems', wave: 9 },
    ease: 0.48,
    cast: [STARTER_SLOT(['samurai', 'peasant'])],
    waves: [
      { foes: ['hellImp', 'hellImp', 'hellDemon'] },
      { foes: ['hellDemon', 'hellImp', 'hellDemon', 'hellImp'] },
      { foes: ['devilLeader', 'hellImp', 'hellDemon', 'hellImp'], boss: 'final' },
    ],
    boss: { name: 'Grisk the Reclaimer', title: 'Who Forged the Black Blade' },
    before: (c) =>
      story('debtCollectors', 'The Host on Lantern Row', 'desert', { ottilie: giver('pawnbroker', 'Ottilie Marsh'), a: hero(c[0] ?? 'samurai', 220), who: stranger('demonSwordsman', 330), grisk: foe('devilLeader', 460, 1.2, { name: 'Grisk the Reclaimer', hidden: true }) }, [
        { cam: wide(300, 200), ...shoot('wide', undefined, 'pan'), weather: 'embers', caption: 'Lantern Row, where the town meets the ash road', lines: [say('ottilie', 'There are eleven families behind these shutters. You will not get past my door. Do you hear me?')] },
        { cam: wide(330, 205), ...shoot('medium', 'who', 'pushIn'), weather: 'embers', lines: [tell('A man stands in the middle of the street with a black sword. His hands are shaking.')] },
        { cam: wide(300, 205), ...shoot('two', 'a'), lines: [say('a', 'Can you hold it? Tell me the truth.'), say('who', 'If I have something to hold it for. I believe that I do, tonight.')] },
        { cam: wide(460, 205), ...shoot('low', 'grisk', 'pushIn', 'smash'), acts: [{ who: 'grisk', enter: 460, from: 'right' }], cue: 'slam', fx: ['shake'], title: card('Grisk the Reclaimer', 'Who Forged the Black Blade'), lines: [say('grisk', 'We made that blade, and it has made *you*. Come home, or watch them burn.', 'shout')] },
        { cam: wide(260, 205), ...shoot('medium', 'a', 'snapZoom'), acts: [{ who: 'a', pose: 'strike' }], lines: [say('a', 'He has a home. You are standing in front of it.')] },
      ]),
    after: (c) =>
      story('debtCollectorsAfter', 'The Host on Lantern Row', 'desert', { a: hero(c[0] ?? 'samurai', 240), who: stranger('demonSwordsman', 340) }, [
        { cam: wide(290, 205), ...shoot('wide', undefined, 'pullOut'), lines: [tell('The fires go out along the road. One by one, all down the row, the shutters open.')] },
        { cam: wide(300, 205), ...shoot('two', 'a', 'still', 'dissolve'), hold: 1.2, lines: [say('who', 'It was quiet, at the end. It has never been quiet before. Tell her that I shall keep the ticket.')] },
      ]),
  },
  {
    // (The Banner in the Mist, part 3: the Night Parade comes up the shrine road to put out a hundred lanterns, and the soldier holds it)
    id: 'hundredLanterns',
    title: 'A Hundred Lanterns',
    blurb: 'A hundred lanterns burn up the shrine road to a banner in the mist, and the whole Night Parade comes for them.',
    land: 'shrine',
    like: { army: 'golems', wave: 13 },
    ease: 0.47,
    cast: [STARTER_SLOT(['kunoichi', 'knight'])],
    waves: [
      { foes: ['yokaiFox', 'yokaiCrow', 'yokaiMonk', 'yokaiCrow'] },
      { foes: ['yokaiWitch', 'yokaiSeer', 'yokaiMonk', 'yokaiFox'] },
      { foes: ['nineTails', 'yokaiCrow', 'yokaiWitch', 'yokaiSeer', 'yokaiMonk'], boss: 'final' },
    ],
    boss: { name: 'Kagari of the Nine Tails', title: 'Who Leads the Parade Astray' },
    before: (c) =>
      story('hundredLanterns', 'A Hundred Lanterns', 'shrine', { kiku: giver('lantern', 'Kiku'), a: hero(c[0] ?? 'kunoichi', 220), who: stranger('samuraiCommander', 330), kagari: foe('nineTails', 460, 1.2, { name: 'Kagari of the Nine Tails', hidden: true }) }, [
        { cam: wide(300, 200), ...shoot('wide', undefined, 'pan'), weather: 'motes', caption: 'The shrine road, under a hundred lanterns', lines: [say('kiku', 'Ninety-eight. Ninety-nine. One hundred. There. Now he can see them all.')] },
        { cam: wide(330, 205), ...shoot('medium', 'who', 'pushIn'), weather: 'motes', lines: [tell('Under a banner gone grey with mist, a soldier in old armour stands where he has stood every night.')] },
        { cam: wide(300, 205), ...shoot('two', 'a'), lines: [say('a', 'How long have you held this road?'), say('who', 'I have not counted. Stand at my left, if you would. It has been empty for a long time.')] },
        { cam: wide(460, 205), ...shoot('low', 'kagari', 'pushIn', 'smash'), acts: [{ who: 'kagari', enter: 460, from: 'right' }], cue: 'eliteSting', fx: ['glow'], title: card('Kagari of the Nine Tails', 'Who Leads the Parade Astray'), lines: [say('kagari', 'A hundred little flames, soldier. You could not keep the first hundred. Shall I put these out *too*?', 'shout')] },
        { cam: wide(260, 205), ...shoot('medium', 'a', 'snapZoom'), acts: [{ who: 'a', pose: 'strike' }], lines: [say('a', 'He is not alone on the road tonight.')] },
      ]),
    after: (c) =>
      story('hundredLanternsAfter', 'A Hundred Lanterns', 'shrine', { a: hero(c[0] ?? 'kunoichi', 240), who: stranger('samuraiCommander', 340) }, [
        { cam: wide(290, 205), ...shoot('wide', undefined, 'pullOut'), lines: [tell('Dawn comes up the shrine road. The Parade is gone, and a hundred lanterns are still burning.')] },
        { cam: wide(300, 205), ...shoot('two', 'a', 'still', 'dissolve'), hold: 1.2, lines: [say('who', 'All of them. Look. All of them are still lit. I think that I may go now.')] },
      ]),
  },
  {
    // (The Second Throne, part 3: everyone the second throne sentenced comes back at once to pull him down)
    id: 'theAppeal',
    title: 'The Appeal',
    blurb: 'Those whom an old judge condemned come for him through the breach, all together, with an army behind them.',
    land: 'dungeon',
    like: { army: 'golems', wave: 15 },
    ease: 0.45,
    cast: [STARTER_SLOT(['knight', 'kunoichi'])],
    waves: [
      { foes: ['orcBrute', 'clanOgre', 'orcArcher', 'orcGrunt'] },
      { foes: ['shamanKing', 'clanBrute', 'mazeMino2', 'orcArcher'], boss: 'mid' },
      { foes: ['orcWarlord', 'clanOgre', 'mazeGorgon2', 'orcArcher', 'orcBrute'], boss: 'final' },
    ],
    boss: { name: 'Varg the Condemned', title: 'Who Was Sentenced Unheard' },
    before: (c) =>
      ({ ...story('theAppeal', 'The Appeal', 'dungeon', { fenwick: giver('herald', 'Master Fenwick'), a: hero(c[0] ?? 'knight', 220), who: stranger('tyrant', 340), gorm: foe('orcWarlord', 460, 1.2, { name: 'Varg the Condemned', hidden: true }) }, [
        { cam: wide(300, 200), ...shoot('wide', undefined, 'pan'), weather: 'dust', caption: 'The throne room, before midnight', lines: [say('fenwick', 'They are at the breach, my lord. I will not announce you to an empty chair.')] },
        { cam: wide(340, 205), ...shoot('medium', 'who', 'pushIn'), lines: [tell('On a burnt throne sits a man in a heavy crown, quite still, waiting for them to come and take him.')] },
        { cam: wide(300, 205), ...shoot('two', 'a'), lines: [say('a', 'You owe them more than your death.'), say('who', 'I have nothing else left to pay with. Tell me what else there is.')] },
        { cam: wide(460, 205), ...shoot('low', 'gorm', 'pushIn', 'smash'), acts: [{ who: 'gorm', enter: 460, from: 'right' }], cue: 'boom', fx: ['shake'], title: card('Varg the Condemned', 'Who Was Sentenced Unheard'), lines: [say('gorm', 'You never even *asked* what I had done! Get up, old man! Get up and look at me!', 'shout')] },
        { cam: wide(260, 205), ...shoot('medium', 'a', 'snapZoom'), acts: [{ who: 'a', pose: 'strike' }], lines: [say('a', 'He will answer you standing. But you will not have the people of this house.')] },
      ]), place: 'throneHall' }),
    after: (c) =>
      ({ ...story('theAppealAfter', 'The Appeal', 'dungeon', { a: hero(c[0] ?? 'knight', 240), who: stranger('tyrant', 340) }, [
        { cam: wide(290, 205), ...shoot('wide', undefined, 'pullOut'), lines: [tell('The hall is still. On the burnt throne, slowly, the man in the crown gets to his feet.')] },
        { cam: wide(300, 205), ...shoot('two', 'a', 'still', 'dissolve'), hold: 1.2, lines: [say('who', 'I should have asked. I will ask, from now on. Herald, begin with their names.')] },
      ]), place: 'throneHall' }),
  },

  {
    // (Yesterday's Visitor, part 2: the thing that eats hours comes to the clockmaker's shop at a quarter past three, with foes of every age)
    id: 'hourOutOfPlace',
    title: 'The Hour Out of Place',
    blurb: "At a quarter past three the Hour-Eater comes to Hesper Tock's shop, with foes from every age behind it.",
    land: 'desert',
    like: { army: 'golems', wave: 12 },
    ease: 0.39,
    cast: [STARTER_SLOT(['wizard', 'archer'])],
    waves: [
      { foes: ['orcGrunt', 'skeleton', 'groveSatyr1', 'orcArcher'] },
      { foes: ['mazeMino1', 'clanBrute', 'hellImp', 'boneVolley'] },
      { foes: ['demonLord', 'yokaiFox', 'ironGolem', 'spearman', 'mazeGorgon1'], boss: 'final' },
    ],
    boss: { name: 'The Hour-Eater', title: "Who Swallowed a City's Last Hour" },
    before: (c) =>
      story('hourOutOfPlace', 'The Hour Out of Place', 'desert', { tock: giver('clock', 'Hesper Tock'), a: hero(c[0] ?? 'wizard', 220), who: stranger('timeWitch', 330), never: foe('demonLord', 460, 1.2, { name: 'The Hour-Eater', hidden: true }) }, [
        { cam: wide(300, 200), ...shoot('wide', undefined, 'pan'), weather: 'dust', caption: 'Outside the clockmaker’s shop, at a quarter past three', lines: [say('tock', 'A quarter past three. Nobody on this street has gone to bed. We are waiting up with her.')] },
        { cam: wide(330, 205), ...shoot('medium', 'who', 'pushIn'), weather: 'dust', lines: [tell('A woman stands in the doorway with an hourglass in her hands. The sand in it is running upwards.')] },
        { cam: wide(300, 205), ...shoot('two', 'a'), lines: [say('a', 'Have we met?'), say('who', 'Four hundred times. You have never been here before. I do not know what comes next.')] },
        { cam: wide(460, 205), ...shoot('low', 'never', 'pushIn', 'smash'), acts: [{ who: 'never', enter: 460, from: 'right' }], cue: 'eliteSting', fx: ['flash'], title: card('The Hour-Eater', "Who Swallowed a City's Last Hour"), lines: [say('never', 'Four hundred nights you have fed me, little witch. This street will make *one more*.', 'shout')] },
        { cam: wide(260, 205), ...shoot('medium', 'a', 'snapZoom'), acts: [{ who: 'a', pose: 'strike' }], lines: [say('a', 'Not this street. Not this time.')] },
      ]),
    after: (c) =>
      story('hourOutOfPlaceAfter', 'The Hour Out of Place', 'desert', { a: hero(c[0] ?? 'wizard', 240), who: stranger('timeWitch', 340) }, [
        { cam: wide(290, 205), ...shoot('wide', undefined, 'pullOut'), lines: [tell('Inside the shop, every clock strikes four.')] },
        { cam: wide(300, 205), ...shoot('two', 'a', 'still', 'dissolve'), hold: 1.2, lines: [say('who', 'Four. That is what it sounds like. I had always wondered.')] },
      ]),
  },
  {
    // (The Scorched Eyrie, part 3: the Ogre Clans' net-men climb the crags for the nest, and the rider and her beast hold it)
    id: 'scorchedEyrie',
    title: 'The Scorched Eyrie',
    blurb: 'The chief of the net-men leads the Ogre Clans up the high crags, for a nest of two eggs and its guard.',
    land: 'snow',
    like: { army: 'golems', wave: 14 },
    ease: 0.43,
    cast: [STARTER_SLOT(['archer', 'kunoichi'])],
    waves: [
      { foes: ['clanOgre', 'clanBrute', 'orcArcher', 'orcArcher'] },
      { foes: ['shamanKing', 'clanOgre', 'clanBrute', 'orcArcher'], boss: 'mid' },
      { foes: ['hornedOgre', 'clanOgre', 'clanBrute', 'orcArcher', 'clanOgre'], boss: 'final' },
    ],
    boss: { name: 'Hrask the Wing-Breaker', title: 'Chief of the Net-Men' },
    before: (c) =>
      story('scorchedEyrie', 'The Scorched Eyrie', 'snow', { wren: giver('falconer', 'Wren Halloway'), a: hero(c[0] ?? 'archer', 220), who: stranger('dragoon', 330), hrask: foe('hornedOgre', 460, 1.2, { name: 'Hrask the Wing-Breaker', hidden: true }) }, [
        { cam: wide(300, 200), ...shoot('wide', undefined, 'pan'), weather: 'snow', caption: 'The high crags above the keep', lines: [say('wren', 'That is her. She has not slept in four days. Go on up. I will bring the bandages.')] },
        { cam: wide(330, 205), ...shoot('medium', 'who', 'pushIn'), weather: 'snow', lines: [tell('By a scorched nest stands a rider with a lance. Behind her a great beast is curled round two eggs.')] },
        { cam: wide(300, 205), ...shoot('two', 'a'), weather: 'snow', lines: [say('a', 'We came to help.'), say('who', 'No one ever comes up here to help. Stand on the right of her. Her left wing is broken.')] },
        { cam: wide(460, 205), ...shoot('low', 'hrask', 'pushIn', 'smash'), weather: 'snow', acts: [{ who: 'hrask', enter: 460, from: 'right' }], cue: 'boom', fx: ['shake'], title: card('Hrask the Wing-Breaker', 'Chief of the Net-Men'), lines: [say('hrask', "Cut the wings first! Leave the eggs for me! And bring the girl's *crown*!", 'shout')] },
        { cam: wide(260, 205), ...shoot('medium', 'a', 'snapZoom'), weather: 'snow', acts: [{ who: 'a', pose: 'strike' }], lines: [say('a', 'You will not lay a hand on any of them.')] },
      ]),
    after: (c) =>
      story('scorchedEyrieAfter', 'The Scorched Eyrie', 'snow', { a: hero(c[0] ?? 'archer', 240), who: stranger('dragoon', 340) }, [
        { cam: wide(290, 205), ...shoot('wide', undefined, 'pullOut'), weather: 'snow', lines: [tell('The net-men are gone from the mountain. Snow falls on the nest, and it melts there.')] },
        { cam: wide(300, 205), ...shoot('two', 'a', 'still', 'dissolve'), hold: 1.2, lines: [say('who', 'One of them is moving. Come here, all of you, close in. She will let you. She has never let anyone.')] },
      ]),
  },
  {
    // (The Fallen Star, part 3: the colossus the crystal golems built round a fallen star begins to climb, and the star-counter goes for its heart)
    id: 'starHearted',
    title: 'The Star-Hearted',
    blurb: 'In the crystal caves stands a colossus of sapphire with a fallen star for a heart, and it means to climb home.',
    land: 'crystal',
    like: { army: 'infernal', wave: 12 },
    ease: 0.48,
    cast: [STARTER_SLOT(['peasant', 'samurai'])],
    waves: [
      { foes: ['crystalGolem', 'stoneGolem', 'crystalGolem'] },
      { foes: ['crystalGolem', 'ironGolem', 'magmaGolem', 'crystalGolem'] },
      { foes: ['sapphireColossus', 'crystalGolem', 'crystalGolem', 'ironGolem'], boss: 'final' },
    ],
    boss: { name: 'The Star-Hearted', title: 'Who Calls to the Sky' },
    before: (c) =>
      story('starHearted', 'The Star-Hearted', 'crystal', { ivy: giver('archivist', 'Ivy Penhallow'), a: hero(c[0] ?? 'peasant', 220), who: stranger('sage', 330), star: foe('sapphireColossus', 460, 1.2, { name: 'The Star-Hearted', hidden: true }) }, [
        { cam: wide(300, 200), ...shoot('wide', undefined, 'pan'), weather: 'motes', rays: true, caption: 'The crystal caves, lit from within', lines: [say('ivy', 'He is seventy years old, and he will not wait for you. Go with him. Please bring him back.')] },
        { cam: wide(330, 205), ...shoot('medium', 'who', 'pushIn'), weather: 'motes', lines: [tell('An old man stands looking up at a giant of sapphire. He is speaking to it in a low voice.')] },
        { cam: wide(300, 205), ...shoot('two', 'a'), lines: [say('a', 'Can it hear you?'), say('who', 'It hears. It is too frightened to listen. You will have to break what they have built round it.')] },
        { cam: wide(460, 205), ...shoot('low', 'star', 'pushIn', 'smash'), acts: [{ who: 'star', enter: 460, from: 'right' }], cue: 'earthRumble', fx: ['rumble', 'glow'], title: card('The Star-Hearted', 'Who Calls to the Sky'), lines: [say('star', 'UP. I WANT TO GO UP. LET ME OUT. LET ME *OUT*.', 'shout')] },
        { cam: wide(260, 205), ...shoot('medium', 'a', 'snapZoom'), acts: [{ who: 'a', pose: 'strike' }], lines: [say('a', 'We are coming for you. Hold on.')] },
      ]),
    after: (c) =>
      story('starHeartedAfter', 'The Star-Hearted', 'crystal', { a: hero(c[0] ?? 'peasant', 240), who: stranger('sage', 340) }, [
        { cam: wide(290, 205), ...shoot('wide', undefined, 'pullOut'), weather: 'motes', lines: [tell('The colossus breaks apart, and a light goes up through the roof of the cave, very slowly.')] },
        { cam: wide(300, 205), ...shoot('two', 'a', 'still', 'dissolve'), hold: 1.2, lines: [say('who', 'There. Do you see? There is no gap now. Tell Miss Penhallow that I shall come for my charts myself.')] },
      ]),
  },
];
