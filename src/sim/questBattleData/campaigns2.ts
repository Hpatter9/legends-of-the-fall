// The quest battles of the second half of the long campaigns (QUESTS-3, `../questData/campaigns2.ts`): six fights, each opened by one part of
// a campaign. Four carry a rule of their own (a guest to keep alive, a clock to hold out, a clock to beat, no healing, hasted foes, `../questRules.ts`).
// A hold-out fight keeps a boss on its last wave too, so it can also be won the old way, by felling every foe. The voice: wry and warm, in British
// spelling. Pure data (the shapes are in `../questBattles.ts`; the helpers are the first quest battles').

import { close, say, shoot, tell, wide } from '../sceneKit';
import type { QuestBattle } from '../questBattles';
import { card, foe, giver, hero, story } from '../questBattleData';

export const CAMPAIGNS2_BATTLES: readonly QuestBattle[] = [
  {
    id: 'weddingUninvited',
    title: 'The Uninvited Guest',
    blurb: 'The ogre who branded the groom has come to take him back. The priest will not leave the hill.',
    land: 'autumn',
    like: { army: 'ogres', wave: 10 },
    ease: 0.35,
    cast: [{ heroes: ['knight', 'peasant'] }],
    rules: { protect: { kind: 'guestPilgrim', hp: 1.5 } },
    waves: [
      { foes: ['clanOgre', 'clanBrute', 'clanOgre'] },
      { foes: ['clanBrute', 'clanOgre', 'clanBrute', 'clanOgre'] },
      { foes: ['hornedOgre', 'clanOgre', 'clanBrute'], boss: 'final' },
    ],
    boss: { name: 'The Uninvited Guest', title: 'Who Branded the Groom' },
    before: (c) =>
      story('weddingUninvited', 'The Uninvited Guest', 'autumn', { gwen: giver('gwen', 'Gwen'), a: hero(c[0] ?? 'knight', 236), priest: hero('guestPilgrim', 196, { name: 'The Priest' }), cousin: foe('hornedOgre', 430, 1.3, { name: 'The Uninvited Guest', hidden: true }) }, [
        { cam: wide(300, 205), ...shoot('wide', undefined, 'pan'), caption: 'The hill behind the keep', lines: [say('gwen', 'He is on the ridge, and not alone. Dilly is safe in the cellar. The priest will not come in.')] },
        { cam: close('priest'), ...shoot('close', 'priest', 'pushIn'), lines: [say('priest', 'I have promised two people that I will marry them on this hill. I will be here.')] },
        { cam: close('a'), ...shoot('close', 'a', 'pushIn'), lines: [say('a', 'Then you will have a shield in front of you. Say your prayers, Father. I will see to the rest.')] },
        { cam: wide(430, 205), ...shoot('low', 'cousin', 'pushIn', 'smash'), acts: [{ who: 'cousin', enter: 430, from: 'right' }], cue: 'earthRumble', fx: ['rumble'], title: card('The Uninvited Guest', 'Who Branded the Groom'), lines: [say('cousin', 'That one is MINE. I put my mark on him.', 'shout')] },
        { cam: close('priest'), ...shoot('extreme', 'priest', 'still'), lines: [say('priest', 'No one is yours. You may turn round and go home. I hope that you will.', 'whisper')] },
      ]),
    after: (c) =>
      story('weddingUninvitedAfter', 'The Uninvited Guest', 'autumn', { a: hero(c[0] ?? 'knight', 250), priest: hero('guestPilgrim', 210, { name: 'The Priest' }) }, [
        { cam: close('priest'), ...shoot('close', 'priest', 'pushIn'), lines: [say('priest', 'Is it finished? Then help me up. I would like to say a prayer for him too.')] },
        { cam: wide(280, 205), ...shoot('high', undefined, 'pullOut', 'dissolve'), lines: [tell('The mark is only a scar now. Below, in the cellar, somebody unlocks a door.')] },
      ]),
  },
  {
    id: 'marketLastStall',
    title: 'The Last Stall',
    blurb: "Ayame holds the last stall of the Night Market until the cocks crow, against the Parade's swiftest foxes.",
    land: 'shrine',
    like: { army: 'yokai', wave: 12 },
    ease: 0.9,
    cast: [{ heroes: ['kunoichi'] }],
    rules: { survive: 80, hasten: 0.15 },
    waves: [
      { foes: ['yokaiFox', 'yokaiCrow', 'yokaiFox'] },
      { foes: ['yokaiCrow', 'yokaiMonk', 'yokaiFox', 'yokaiWitch'] },
      { foes: ['oniKing', 'yokaiFox', 'yokaiCrow', 'yokaiWitch'], boss: 'final' },
    ],
    boss: { name: 'The Night Warden', title: 'Who Shuts the Market' },
    before: () =>
      story('marketLastStall', 'The Last Stall', 'shrine', { kiku: giver('lantern', 'Kiku'), ayame: hero('kunoichi', 232), warden: foe('oniKing', 430, 1.3, { name: 'The Night Warden', hidden: true }) }, [
        { cam: wide(300, 205), ...shoot('wide', undefined, 'pan'), fx: ['fadeIn', 'glow'], caption: 'The shrine road, near dawn', lines: [say('kiku', 'One stall left, and one lantern lit. If it goes out before dawn, none of them will find their way.')] },
        { cam: close('ayame'), ...shoot('close', 'ayame', 'pushIn'), fx: ['glow'], lines: [say('ayame', 'Then it stays lit. Go and sit with your daughter. I will be here.')] },
        { cam: wide(430, 205), ...shoot('low', 'warden', 'pushIn', 'smash'), acts: [{ who: 'warden', enter: 430, from: 'right' }], cue: 'boom', fx: ['shake'], title: card('The Night Warden', 'Who Shuts the Market'), lines: [say('warden', 'PUT OUT THE LIGHT.', 'shout')] },
        { cam: close('ayame'), ...shoot('extreme', 'ayame', 'still'), lines: [say('ayame', 'Not while they are still talking.', 'whisper', 0.5)] },
      ]),
    after: () =>
      story('marketLastStallAfter', 'The Last Stall', 'shrine', { ayame: hero('kunoichi', 256) }, [
        { cam: close('ayame'), ...shoot('close', 'ayame', 'pushIn'), lines: [say('ayame', 'There. The cocks. They had their whole night.')] },
        { cam: wide(300, 205), ...shoot('high', undefined, 'pullOut', 'dissolve'), rays: true, lines: [tell('The Warden looks at the lantern for a long time. Then he bows to it, and walks back up the road.')] },
      ]),
  },
  {
    id: 'winterCourt',
    title: "The Pale Court",
    blurb: 'A hall of ice at the head of the long valley, where the winter is held. No wound will close in it.',
    land: 'snow',
    like: { army: 'beasts', wave: 14 },
    ease: 5.64,
    cast: [{ heroes: ['archer', 'ranger'] }],
    rules: { survive: 290, noHeal: true },
    waves: [
      { foes: ['packWhite', 'packBlack', 'packWhite'] },
      { foes: ['packWhite', 'packRed', 'packBlack', 'packWhite'] },
      { foes: ['alphaWolf', 'packWhite', 'packRed', 'packBlack'], boss: 'final' },
    ],
    boss: { name: 'The Pale Huntsman', title: 'Lord of the Long Winter' },
    before: (c) =>
      story('winterCourt', "The Pale Court", 'snow', { hunter: giver('hunter', 'The hunter'), a: hero(c[0] ?? 'archer', 232), lord: foe('alphaWolf', 430, 1.35, { name: 'The Pale Huntsman', hidden: true }) }, [
        { cam: wide(300, 200), ...shoot('wide', undefined, 'pan'), caption: 'The head of the long valley', lines: [say('hunter', 'That is the hall. Everything he ever caught is in there, standing. I can go no further.')] },
        { cam: close('a'), ...shoot('close', 'a', 'pushIn'), lines: [say('a', 'No wound will close in there. We cannot afford to be touched. Stay low, and keep moving.')] },
        { cam: wide(430, 205), ...shoot('low', 'lord', 'pushIn', 'smash'), acts: [{ who: 'lord', enter: 430, from: 'right' }], cue: 'eliteSting', title: card('The Pale Huntsman', 'Lord of the Long Winter'), lines: [say('lord', 'Something warm. It has been so long since anything warm came to me.', 'whisper')] },
        { cam: close('a'), ...shoot('extreme', 'a', 'still'), lines: [say('a', 'Come and take it, then.', 'whisper')] },
      ]),
    after: (c) =>
      story('winterCourtAfter', "The Pale Court", 'snow', { a: hero(c[0] ?? 'archer', 256), hunter: giver('hunter', 'The hunter') }, [
        { cam: wide(260, 205), ...shoot('wide', undefined, 'drift'), lines: [tell('The hall of ice sags. Somewhere, very faintly, water begins to run.')] },
        { cam: close('a'), ...shoot('close', 'a', 'pushIn'), lines: [say('hunter', 'That is the river. I know that sound. That is the river.')] },
      ]),
  },
  {
    id: 'ninthVigil',
    title: 'The Vigil Under the Keep',
    blurb: "Kenji keeps the stair of the nine thrones against the Ninth's heralds. No wound will close down there.",
    land: 'dungeon',
    like: { army: 'golems', wave: 12 },
    ease: 1.1,
    cast: [{ heroes: ['samurai'] }],
    rules: { survive: 90, noHeal: true },
    waves: [
      { foes: ['skeleton', 'spearman', 'skeleton', 'boneVolley'] },
      { foes: ['spearman', 'boneVolley', 'skeleton', 'spearman', 'boneVolley'] },
      { foes: ['boneCaptain', 'skeleton', 'spearman', 'boneVolley'], boss: 'final' },
    ],
    boss: { name: "The Ninth's Herald", title: 'Who Carries the Dark Up the Stair' },
    before: () =>
      story('ninthVigil', 'The Vigil Under the Keep', 'dungeon', { crown: giver('ruler', 'The Crown'), kenji: hero('samurai', 232), herald: foe('boneCaptain', 430, 1.3, { name: "The Ninth's Herald", hidden: true }) }, [
        { cam: wide(300, 205), ...shoot('wide', undefined, 'pan'), fx: ['fadeIn', 'darken'], caption: 'Nine thrones, eight kings', lines: [say('crown', 'Eight kings in their bones, and one empty chair. Put your hand on it. It is warm.')] },
        { cam: close('kenji'), ...shoot('close', 'kenji', 'pushIn'), fx: ['darken'], lines: [say('kenji', 'I kept a bridge once. I know how this is done. Close the door behind me.')] },
        { cam: wide(430, 205), ...shoot('low', 'herald', 'pushIn', 'smash'), acts: [{ who: 'herald', enter: 430, from: 'right' }], cue: 'boom', fx: ['darken', 'shake'], title: card("The Ninth's Herald", 'Who Carries the Dark Up the Stair'), lines: [say('herald', 'We have knocked since before there was a first king. Stand aside.', 'shout')] },
        { cam: close('kenji'), ...shoot('close', 'kenji', 'snapZoom'), fx: ['darken'], lines: [say('kenji', 'I am sorry. I cannot.', 'whisper')] },
      ]),
    after: () =>
      story('ninthVigilAfter', 'The Vigil Under the Keep', 'dungeon', { kenji: hero('samurai', 256) }, [
        { cam: close('kenji'), ...shoot('close', 'kenji', 'pushIn'), lines: [say('kenji', 'The stair is quiet. They bowed to me before the end. I returned it.')] },
        { cam: wide(300, 205), ...shoot('high', undefined, 'pullOut', 'dissolve'), fx: ['darken'], lines: [tell('Eight kings sit in their bones. Below them all, someone draws a breath.')] },
      ]),
  },
  {
    id: 'ninthKing',
    title: 'The Ninth King',
    blurb: 'Kwame and Ravi go down to the last throne, to end what was buried there before the first king.',
    land: 'crystal',
    like: { army: 'golems', wave: 15 },
    ease: 1.38,
    cast: [{ heroes: ['knight'] }, { heroes: ['wizard'] }],
    rules: { race: 260, hasten: 0.1 },
    waves: [
      { foes: ['skeleton', 'spearman', 'boneVolley', 'skeleton'] },
      { foes: ['boneCaptain', 'skeleton', 'spearman', 'boneVolley'], boss: 'mid' },
      { foes: ['lichKing', 'skeleton', 'spearman', 'boneVolley', 'boneVolley'], boss: 'final' },
    ],
    boss: { name: 'The Ninth King', title: 'Before the First King' },
    before: () =>
      story('ninthKing', 'The Ninth King', 'crystal', { crown: giver('ruler', 'The Crown'), kwame: hero('knight', 236), ravi: hero('wizard', 196), king: foe('lichKing', 440, 1.4, { name: 'The Ninth King', hidden: true }) }, [
        { cam: wide(300, 205), ...shoot('wide', undefined, 'pan'), fx: ['fadeIn', 'darken'], caption: 'The last throne', lines: [say('crown', 'He was the first of us, and we walled him in. Be quick. Do not let him suffer more than he has.')] },
        { cam: close('kwame'), ...shoot('close', 'kwame', 'pushIn'), fx: ['darken'], lines: [say('kwame', 'It will be quick. You have my word.')] },
        { cam: close(['kwame', 'ravi']), ...shoot('ots', 'ravi'), fx: ['darken'], lines: [say('ravi', 'There is so little light down here. I will bring him some.')] },
        { cam: wide(440, 205), ...shoot('low', 'king', 'pushIn', 'smash'), acts: [{ who: 'king', enter: 440, from: 'right' }], cue: 'boom', fx: ['darken', 'shake'], title: card('The Ninth King', 'Before the First King'), lines: [say('king', 'I was FIRST.', 'shout')] },
        { cam: close('kwame'), ...shoot('extreme', 'kwame', 'still'), fx: ['darken'], lines: [say('kwame', 'I know. We were told. That is why we came ourselves.', 'whisper', 0.5)] },
      ]),
    after: () =>
      story('ninthKingAfter', 'The Ninth King', 'crystal', { crown: giver('ruler', 'The Crown'), kwame: hero('knight', 250), ravi: hero('wizard', 210) }, [
        { cam: close('kwame'), ...shoot('close', 'kwame', 'pushIn'), lines: [say('kwame', 'He asked if the hill was still green. I told him that it was. Then he let go.')] },
        { cam: close('ravi'), ...shoot('close', 'ravi'), lines: [say('ravi', 'I left a fire burning by the chair. It seemed wrong to leave him in the dark.')] },
        { cam: wide(300, 205), ...shoot('high', undefined, 'pullOut', 'dissolve'), lines: [tell('The ninth chair is only stone now. There is a small flame beside it.')] },
      ]),
  },
];
