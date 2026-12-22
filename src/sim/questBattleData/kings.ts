// KING-FIRST 7 (docs/design/king-first.md section 8; docs/notes/king-first-7.md): the quest battles of the five kings won by a quest, three
// each, opened by the parts of their quests in `../questData/kings.ts`. A king's quest opens when its army falls for the first time, and its
// battles are that army's own troops on its own lands, a little stronger each time (`like`: the army's Normal at waves 6, 10 and 14); the
// last ends on the king's arrival. No required cast: the party is the player's own, and its first hero answers (`party:0`). The king speaks in
// their own painting (`face:<giver>`). Each battle's `ease` is `npm run quest-rate -- 20 0 --search --prefix=kb`'s: the largest a party at the
// army's level (no castle, no gear, no spells) wins half the time or more; the Moon Oracle's three at fifteen levels over the Yokai's own
// (`-- 20 15`), since the Yokai are a wall at their level and the quest opens only once they have fallen. Pure data (`../questBattles.ts`
// has the shape).

import { close, say, shoot, tell, wide } from '../sceneKit';
import type { QuestBattle } from '../questBattles';
import { card, foe, giver, story } from '../questBattleData';
import type { CastMember } from '../sceneKit';

/** The party's first hero, who answers the king. */
const lead = (x: number): CastMember => ({ role: 'party:0', x, facing: 'right' });
const NECRO = () => giver('kNecro', 'The Gilded Necromancer');
const WITCH = () => giver('kWitch', 'The Frost Witch');
const ROSE = () => giver('kRose', 'The Rose Duchess');
const CORSAIR = () => giver('kCorsair', 'The Storm Corsair');
const ORACLE = () => giver('kOracle', 'The Moon Oracle');

export const KING_BATTLES: readonly QuestBattle[] = [
  /* ------------------------------------------------------------ The Gilded Debt: the Gilded Necromancer */
  {
    id: 'kbNecroCollectors',
    title: 'The Promise in the Graveyard',
    blurb: "The men who died to raise the keep's walls have got up to ask for the rest they were promised.",
    land: 'graveyard',
    like: { army: 'undead', wave: 6 },
    ease: 0.9,
    cast: [],
    waves: [{ foes: ['skeleton', 'skeleton', 'boneVolley', 'spearman'] }, { foes: ['skeleton', 'spearman', 'boneVolley', 'spearman', 'skeleton'] }],
    before: () =>
      story('kbNecroCollectors', 'The Promise in the Graveyard', 'graveyard', { necro: NECRO(), lead: lead(236) }, [
        { cam: wide(300, 200), ...shoot('wide', undefined, 'pan'), caption: 'The old graveyard, at dusk', lines: [say('necro', 'Six hundred men died building your walls, and they were put in a ditch. They have come to ask why.')] },
        { cam: close('lead'), ...shoot('close', 'lead', 'pushIn'), lines: [say('lead', 'What do they want from us?')] },
        { cam: wide(330, 205), ...shoot('low', undefined, 'pushIn', 'smash'), cue: 'boom', lines: [say('necro', 'To be answered. They will not hear you until they are tired. Stand fast, and do not mock them.')] },
      ]),
    after: () =>
      story('kbNecroCollectorsAfter', 'The Debt Collectors', 'graveyard', { necro: NECRO(), lead: lead(260) }, [
        { cam: close('lead'), ...shoot('close', 'lead', 'pushIn'), lines: [say('necro', 'They have gone back for tonight. They looked at you, before they went. Did you see?')] },
        { cam: wide(300, 205), ...shoot('high', undefined, 'pullOut', 'dissolve'), hold: 1.2, lines: [tell('Among the stones, a man with golden hands goes from grave to grave, and says a name at each.')] },
      ]),
  },
  {
    id: 'kbNecroAudit',
    title: 'The Counter of Bones',
    blurb: 'In the vaults under the keep, a thing of bone counts six hundred dead men and will not let them rest.',
    land: 'dungeon',
    like: { army: 'undead', wave: 10 },
    boss: { name: 'The Counter', title: 'Who Is Always One Short' },
    ease: 0.72,
    cast: [],
    waves: [
      { foes: ['skeleton', 'spearman', 'boneVolley', 'skeleton', 'spearman'] },
      { foes: ['boneCaptain', 'skeleton', 'spearman', 'boneVolley'], boss: 'final' },
    ],
    before: () =>
      story('kbNecroAudit', 'The Counter of Bones', 'dungeon', { necro: NECRO(), lead: lead(236), auditor: foe('boneCaptain', 420, 1.3, { name: 'The Counter', hidden: true }) }, [
        { cam: wide(300, 200), ...shoot('wide', undefined, 'pan'), caption: 'The vaults under the keep', lines: [say('necro', 'Listen. He has reached five hundred. He will come to the end, and be one short, and begin again.')] },
        { cam: wide(420, 205), ...shoot('low', 'auditor', 'pushIn', 'smash'), acts: [{ who: 'auditor', enter: 420, from: 'right' }], cue: 'slam', title: card('The Counter', 'Who Is Always One Short'), lines: [say('auditor', 'Five hundred and ninety-nine. One is *missing*. You will do.', 'shout')] },
      ]),
    after: () =>
      story('kbNecroAuditAfter', 'The Counter of Bones', 'dungeon', { necro: NECRO(), lead: lead(260) }, [
        { cam: close('lead'), ...shoot('close', 'lead', 'pushIn'), lines: [say('necro', 'Six hundred. There. All of you are here. You may lie down now.')] },
        { cam: wide(300, 205), ...shoot('high', undefined, 'pullOut', 'dissolve'), hold: 1.2, lines: [tell('The vault is quiet. Along the walls, six hundred lamps go out, one after another.')] },
      ]),
  },
  {
    id: 'kbNecroPaid',
    title: 'Paid in Full',
    blurb: 'The captain who cheated the six hundred has made himself their lord. He will not let them go.',
    land: 'graveyard',
    like: { army: 'undead', wave: 14 },
    boss: { name: 'The Captain of the Ditch', title: 'Who Broke the Promise' },
    ease: 0.46,
    cast: [],
    waves: [
      { foes: ['skeleton', 'spearman', 'boneVolley', 'spearman', 'skeleton', 'boneVolley'] },
      { foes: ['lichKing', 'skeleton', 'spearman', 'boneVolley', 'spearman'], boss: 'final' },
    ],
    before: () =>
      story('kbNecroPaid', 'Paid in Full', 'graveyard', { necro: NECRO(), lead: lead(236), lich: foe('lichKing', 420, 1.3, { name: 'The Captain of the Ditch', hidden: true }) }, [
        { cam: wide(300, 200), ...shoot('wide', undefined, 'pan'), caption: 'The graveyard, at midnight', lines: [say('necro', 'That is the man who gave the order. I swore to them that he would keep his word. He knows me.')] },
        { cam: wide(420, 205), ...shoot('low', 'lich', 'pushIn', 'smash'), acts: [{ who: 'lich', enter: 420, from: 'right' }], cue: 'eliteSting', title: card('The Captain of the Ditch', 'Who Broke the Promise'), lines: [say('lich', 'They are *mine*. They built my walls, and they will march in my army.', 'shout')] },
      ]),
    after: () =>
      story('kbNecroPaidAfter', 'The Gilded Necromancer', 'graveyard', { necro: NECRO(), lead: lead(260) }, [
        { cam: close('lead'), ...shoot('close', 'lead', 'pushIn'), lines: [say('necro', 'Three hundred years I have worn this gold. Look. It is coming off. There is a hand under it.')] },
        { cam: close('lead'), ...shoot('close', 'lead', 'pushIn'), lines: [say('necro', 'I have no debts now. I should like to do some good with what is left. My banner is yours.')] },
        { cam: wide(300, 205), ...shoot('high', undefined, 'pullOut', 'dissolve'), cue: 'eliteSting', hold: 1.4, lines: [tell('The Gilded Necromancer joins your banner.')] },
      ]),
  },

  /* ------------------------------------------------------------ The Annotated Winter: the Frost Witch */
  {
    id: 'kbWitchMargins',
    title: 'The Names of the Wood',
    blurb: "The Frost Witch has written the Wildwood's true names in her book, and the wood has come to take them back.",
    land: 'forest',
    like: { army: 'wildwood', wave: 6 },
    ease: 0.9,
    cast: [],
    waves: [{ foes: ['groveSatyr1', 'groveSatyr2', 'groveSatyr1', 'groveSatyr3'] }, { foes: ['groveSatyr2', 'groveSatyr3', 'groveSatyr1', 'groveSatyr2', 'groveSatyr3'] }],
    before: () =>
      story('kbWitchMargins', 'The Names of the Wood', 'forest', { witch: WITCH(), lead: lead(236) }, [
        { cam: wide(300, 200), ...shoot('wide', undefined, 'pan'), caption: 'The Wildwood, under a thin frost', lines: [say('witch', 'I can hold back the winter, but only with their true names. I need three nights more. They are here.')] },
        { cam: close('lead'), ...shoot('close', 'lead', 'pushIn'), lines: [say('lead', 'You took their names?')] },
        { cam: wide(330, 205), ...shoot('low', undefined, 'pushIn', 'smash'), cue: 'boom', lines: [say('witch', 'I did. I thought that the end of the world excused it. Stand in front of me, and I will write.')] },
      ]),
    after: () =>
      story('kbWitchMarginsAfter', 'The Names of the Wood', 'forest', { witch: WITCH(), lead: lead(260) }, [
        { cam: close('lead'), ...shoot('close', 'lead', 'pushIn'), lines: [say('witch', 'That is the third night. I can feel the winter lean on the page, and stop. Your hands are frozen.')] },
        { cam: wide(300, 205), ...shoot('high', undefined, 'pullOut', 'dissolve'), hold: 1.2, lines: [tell('Frost creeps along the bark in small, exact handwriting, as far as the eye can see.')] },
      ]),
  },
  {
    id: 'kbWitchFootnote',
    title: 'The Spirit in the Swamp',
    blurb: 'A small spirit of the swamp has lost its name to the Frost Witch, and it does not know itself any more.',
    land: 'swamp',
    like: { army: 'wildwood', wave: 10 },
    boss: { name: 'The Nameless One', title: 'Whose Name Was Taken' },
    ease: 0.65,
    cast: [],
    waves: [
      { foes: ['groveSatyr1', 'groveSatyr2', 'groveSatyr3', 'groveSatyr1', 'groveSatyr2'] },
      { foes: ['forestBoss2', 'groveSatyr3', 'groveSatyr1', 'groveSatyr2'], boss: 'final' },
    ],
    before: () =>
      story('kbWitchFootnote', 'The Spirit in the Swamp', 'swamp', { witch: WITCH(), lead: lead(236), note: foe('forestBoss2', 420, 1.3, { name: 'The Nameless One', hidden: true }) }, [
        { cam: wide(300, 200), ...shoot('wide', undefined, 'pan'), caption: 'The low swamp, where the wood keeps its records', lines: [say('witch', 'It used to look after the frogs here. I took its name, and now it does not know what it is.')] },
        { cam: wide(420, 205), ...shoot('low', 'note', 'pushIn', 'smash'), acts: [{ who: 'note', enter: 420, from: 'right' }], cue: 'slam', title: card('The Nameless One', 'Whose Name Was Taken'), lines: [say('note', 'WHO AM I? You have it! You *have* it! Give it back!', 'shout')] },
      ]),
    after: () =>
      story('kbWitchFootnoteAfter', 'The Spirit in the Swamp', 'swamp', { witch: WITCH(), lead: lead(260) }, [
        { cam: close('lead'), ...shoot('close', 'lead', 'pushIn'), lines: [say('witch', 'There. That is yours. I am sorry. I should have asked you, and you might have said yes.')] },
        { cam: wide(300, 205), ...shoot('high', undefined, 'pullOut', 'dissolve'), hold: 1.2, lines: [tell('The spirit says one word aloud, very softly, and all over the swamp the frogs begin to sing.')] },
      ]),
  },
  {
    id: 'kbWitchWinter',
    title: 'The Last Page',
    blurb: "The wood's oldest spirit comes for the Frost Witch's book, and she must finish the last page before it does.",
    land: 'forest',
    like: { army: 'wildwood', wave: 14 },
    boss: { name: 'The First Tree', title: 'Whose Name Is on the Last Page' },
    ease: 0.58,
    cast: [],
    waves: [
      { foes: ['groveSatyr1', 'groveSatyr2', 'groveSatyr3', 'groveSatyr1', 'groveSatyr2', 'groveSatyr3'] },
      { foes: ['forestBoss3', 'groveSatyr1', 'groveSatyr2', 'groveSatyr3', 'groveSatyr1'], boss: 'final' },
    ],
    before: () =>
      story('kbWitchWinter', 'The Last Page', 'forest', { witch: WITCH(), lead: lead(236), reader: foe('forestBoss3', 420, 1.3, { name: 'The First Tree', hidden: true }) }, [
        { cam: wide(300, 200), ...shoot('wide', undefined, 'pan'), caption: 'The heart of the Wildwood', lines: [say('witch', 'If it takes the book, the winter has us. If I keep the book, the wood dies. Buy me one page.')] },
        { cam: wide(420, 205), ...shoot('low', 'reader', 'pushIn', 'smash'), acts: [{ who: 'reader', enter: 420, from: 'right' }], cue: 'eliteSting', title: card('The First Tree', 'Whose Name Is on the Last Page'), lines: [say('reader', 'Little thief. We were old when winter was young. Give us our *names*.', 'shout')] },
      ]),
    after: () =>
      story('kbWitchWinterAfter', 'The Frost Witch', 'forest', { witch: WITCH(), lead: lead(260) }, [
        { cam: close('lead'), ...shoot('close', 'lead', 'pushIn'), lines: [say('witch', 'They have them back. I wrote my own on the last page instead. Look, it is holding. It is holding.')] },
        { cam: close('lead'), ...shoot('close', 'lead', 'pushIn'), lines: [say('witch', 'I am bound to it now, for as long as I live. I should like to spend that here. My banner is yours.')] },
        { cam: wide(300, 205), ...shoot('high', undefined, 'pullOut', 'dissolve'), cue: 'eliteSting', hold: 1.4, lines: [tell('The Frost Witch joins your banner.')] },
      ]),
  },

  /* ------------------------------------------------------------ A Rose by Any Other Name: the Rose Duchess */
  {
    id: 'kbRoseInvitation',
    title: 'A Letter in Red',
    blurb: 'The Rose Duchess went into the Labyrinth after her stolen court, and left a rose at every turning.',
    land: 'temple',
    like: { army: 'labyrinth', wave: 6 },
    ease: 1.3,
    cast: [],
    waves: [{ foes: ['mazeMino1', 'mazeMino2'] }, { foes: ['mazeMino1', 'mazeGorgon1', 'mazeMino2'] }],
    before: () =>
      story('kbRoseInvitation', 'A Letter in Red', 'temple', { rose: ROSE(), lead: lead(236) }, [
        { cam: wide(300, 200), ...shoot('wide', undefined, 'pan'), caption: 'The temple at the Labyrinth\'s mouth', lines: [say('rose', 'If you are at the gate, look down. There is a rose. There is one at every turning. Follow them.')] },
        { cam: close('lead'), ...shoot('close', 'lead', 'pushIn'), lines: [say('lead', 'How long have you been in there?')] },
        { cam: wide(330, 205), ...shoot('low', undefined, 'pushIn', 'smash'), cue: 'boom', lines: [say('rose', 'A year. There are forty of us, and I came in for all of them. Be quick. I am tired of being brave.')] },
      ]),
    after: () =>
      story('kbRoseInvitationAfter', 'A Letter in Red', 'temple', { rose: ROSE(), lead: lead(260) }, [
        { cam: close('lead'), ...shoot('close', 'lead', 'pushIn'), lines: [say('rose', 'That is the first door. I heard it open. I had forgotten what a door sounds like.')] },
        { cam: wide(300, 205), ...shoot('high', undefined, 'pullOut', 'dissolve'), hold: 1.2, lines: [tell('There is a rose at the next turning, dry and brown. Somebody has tied a scrap of red silk round it.')] },
      ]),
  },
  {
    id: 'kbRoseThorns',
    title: 'The Stone Garden',
    blurb: "A gorgon has turned the Rose Duchess's court to stone, and planted them in her garden like roses.",
    land: 'ruins',
    like: { army: 'labyrinth', wave: 10 },
    boss: { name: 'The Gardener', title: 'Who Plants the Living' },
    ease: 0.8,
    cast: [],
    waves: [
      { foes: ['mazeMino1', 'mazeGorgon1', 'mazeMino3'] },
      { foes: ['gorgonQueen', 'mazeMino1', 'mazeMino2', 'mazeGorgon2'], boss: 'final' },
    ],
    before: () =>
      story('kbRoseThorns', 'The Stone Garden', 'ruins', { rose: ROSE(), lead: lead(236), gardener: foe('gorgonQueen', 420, 1.3, { name: 'The Gardener', hidden: true }) }, [
        { cam: wide(300, 200), ...shoot('wide', undefined, 'pan'), caption: 'A ruined hall, laid out in beds, with people of stone standing in them', lines: [say('rose', "That is my cook. That is my chaplain. The small one is Lisette. Do not look at her keeper's eyes.")] },
        { cam: wide(420, 205), ...shoot('low', 'gardener', 'pushIn', 'smash'), acts: [{ who: 'gardener', enter: 420, from: 'right' }], cue: 'slam', title: card('The Gardener', 'Who Plants the Living'), lines: [say('gardener', 'They were so *noisy*. They are lovely now. Stand still, and I will find a place for you.', 'shout')] },
      ]),
    after: () =>
      story('kbRoseThornsAfter', 'The Stone Garden', 'ruins', { rose: ROSE(), lead: lead(260) }, [
        { cam: close('lead'), ...shoot('close', 'lead', 'pushIn'), lines: [say('rose', 'Lisette? Look at me, darling. You have been asleep. No, do not look at the others yet.')] },
        { cam: wide(300, 205), ...shoot('high', undefined, 'pullOut', 'dissolve'), hold: 1.2, lines: [tell('All down the hall, one after another, the grey roses are turning red.')] },
      ]),
  },
  {
    id: 'kbRoseCentre',
    title: 'The Heart of the Maze',
    blurb: "At the Labyrinth's heart its champion keeps the Rose Duchess at his table, and he will not let a guest leave.",
    land: 'temple',
    like: { army: 'labyrinth', wave: 14 },
    boss: { name: 'The Host', title: 'Who Never Lets a Guest Leave' },
    ease: 0.8,
    cast: [],
    waves: [
      { foes: ['mazeMino1', 'mazeGorgon1', 'mazeMino2', 'mazeGorgon2'] },
      { foes: ['minotaurChampion', 'mazeMino1', 'mazeGorgon1', 'mazeMino2'], boss: 'final' },
    ],
    before: () =>
      story('kbRoseCentre', 'The Heart of the Maze', 'temple', { rose: ROSE(), lead: lead(236), host: foe('minotaurChampion', 420, 1.3, { name: 'The Host', hidden: true }) }, [
        { cam: wide(300, 200), ...shoot('wide', undefined, 'pan'), caption: 'The centre of the Labyrinth', lines: [say('rose', 'There you are. I have been telling him all evening what you would do. Do not make me a liar.')] },
        { cam: wide(420, 205), ...shoot('low', 'host', 'pushIn', 'smash'), acts: [{ who: 'host', enter: 420, from: 'right' }], cue: 'eliteSting', title: card('The Host', 'Who Never Lets a Guest Leave'), lines: [say('host', 'She has a chair here. She will have it *for ever*. Sit down. There is room.', 'shout')] },
      ]),
    after: () =>
      story('kbRoseCentreAfter', 'The Rose Duchess', 'temple', { rose: ROSE(), lead: lead(260) }, [
        { cam: close('lead'), ...shoot('close', 'lead', 'pushIn'), lines: [say('rose', 'Forty, and all of them on their feet. Would somebody take my arm? I cannot quite stand.')] },
        { cam: close('lead'), ...shoot('close', 'lead', 'pushIn'), lines: [say('rose', 'You came into the dark for strangers. I have never done a thing for nothing. I would like to begin.')] },
        { cam: wide(300, 205), ...shoot('high', undefined, 'pullOut', 'dissolve'), cue: 'eliteSting', hold: 1.4, lines: [tell('The Rose Duchess joins your banner.')] },
      ]),
  },

  /* ------------------------------------------------------------ The Lucky Coin: the Storm Corsair */
  {
    id: 'kbCorsairToss',
    title: 'The Pens on the Moor',
    blurb: "The Ogre Clans hold the Storm Corsair's shipwrecked crew in pens on the high moor. He is going in to fetch them.",
    land: 'highlands',
    like: { army: 'ogres', wave: 6 },
    ease: 0.72,
    cast: [],
    waves: [{ foes: ['clanOgre', 'clanBrute', 'clanOgre'] }, { foes: ['clanBrute', 'clanOgre', 'clanBrute', 'clanOgre'] }],
    before: () =>
      story('kbCorsairToss', 'The Pens on the Moor', 'highlands', { corsair: CORSAIR(), lead: lead(236) }, [
        { cam: wide(300, 200), ...shoot('wide', undefined, 'pan'), caption: 'The high moors, after a storm', lines: [say('corsair', 'There are fifteen of mine in those pens. I can see my cook. He is standing in front of the boys.')] },
        { cam: close('lead'), ...shoot('close', 'lead', 'pushIn'), lines: [say('lead', 'Is there a plan?')] },
        { cam: wide(330, 205), ...shoot('low', undefined, 'pushIn', 'smash'), cue: 'boom', lines: [say('corsair', 'I go in first, and shout. You go in where they are not looking. It has worked twice.')] },
      ]),
    after: () =>
      story('kbCorsairTossAfter', 'The Pens on the Moor', 'highlands', { corsair: CORSAIR(), lead: lead(260) }, [
        { cam: close('lead'), ...shoot('close', 'lead', 'pushIn'), lines: [say('corsair', 'Fifteen! Up, all of you. Can you walk? Then walk that way, and do not stop until there is a wall.')] },
        { cam: wide(300, 205), ...shoot('high', undefined, 'pullOut', 'dissolve'), hold: 1.2, lines: [tell('Thunder rolls in over the moor. Down the hill goes a line of people, holding on to one another.')] },
      ]),
  },
  {
    id: 'kbCorsairDouble',
    title: "The Shaman's Price",
    blurb: "The clans' shaman has taken the rest of the crew up into the snow, and named his price for them.",
    land: 'snow',
    like: { army: 'ogres', wave: 10 },
    boss: { name: 'The Snow Shaman', title: 'Who Trades in the Living' },
    ease: 0.46,
    cast: [],
    waves: [
      { foes: ['clanOgre', 'clanBrute', 'clanOgre', 'clanBrute'] },
      { foes: ['shamanKing', 'clanBrute', 'clanOgre', 'clanBrute'], boss: 'final' },
    ],
    before: () =>
      story('kbCorsairDouble', "The Shaman's Price", 'snow', { corsair: CORSAIR(), lead: lead(236), shaman: foe('shamanKing', 420, 1.3, { name: 'The Snow Shaman', hidden: true }) }, [
        { cam: wide(300, 200), ...shoot('wide', undefined, 'pan'), caption: 'A snowfield, under a sky the colour of slate', lines: [say('corsair', 'Ten of them are up there, without a coat between them. He takes one for every day that I am late.')] },
        { cam: wide(420, 205), ...shoot('low', 'shaman', 'pushIn', 'smash'), acts: [{ who: 'shaman', enter: 420, from: 'right' }], cue: 'slam', title: card('The Snow Shaman', 'Who Trades in the Living'), lines: [say('shaman', 'The captain comes! Then the price is paid. I will have him *and* the ten!', 'shout')] },
      ]),
    after: () =>
      story('kbCorsairDoubleAfter', "The Shaman's Price", 'snow', { corsair: CORSAIR(), lead: lead(260) }, [
        { cam: close('lead'), ...shoot('close', 'lead', 'pushIn'), lines: [say('corsair', 'Give them your cloaks. All of you. Mine too. Lads, look at me. Nobody is going to sleep yet.')] },
        { cam: wide(300, 205), ...shoot('high', undefined, 'pullOut', 'dissolve'), hold: 1.2, lines: [tell('The snow stops. Ten men and women come down off the mountain in borrowed cloaks.')] },
      ]),
  },
  {
    id: 'kbCorsairCoin',
    title: 'The Lucky Coin',
    blurb: "The clans' great chief stakes six prisoners on one last fight, and the Storm Corsair stakes all he has.",
    land: 'highlands',
    like: { army: 'ogres', wave: 14 },
    boss: { name: 'The Great Chief', title: 'Who Staked Six Lives' },
    ease: 0.46,
    cast: [],
    waves: [
      { foes: ['clanOgre', 'clanBrute', 'clanOgre', 'clanBrute', 'clanOgre'] },
      { foes: ['hornedOgre', 'clanOgre', 'clanBrute', 'clanOgre', 'clanBrute'], boss: 'final' },
    ],
    before: () =>
      story('kbCorsairCoin', 'The Lucky Coin', 'highlands', { corsair: CORSAIR(), lead: lead(236), chief: foe('hornedOgre', 420, 1.3, { name: 'The Great Chief', hidden: true }) }, [
        { cam: wide(300, 200), ...shoot('wide', undefined, 'pan'), caption: 'The high moors, the storm coming back', lines: [say('corsair', 'Six left, and my mate is one of them. I have her coin. I am going to give it back to her.')] },
        { cam: wide(420, 205), ...shoot('low', 'chief', 'pushIn', 'smash'), acts: [{ who: 'chief', enter: 420, from: 'right' }], cue: 'eliteSting', title: card('The Great Chief', 'Who Staked Six Lives'), lines: [say('chief', 'Six little lives against a ship! *Come*, then, captain! Come and win them!', 'shout')] },
      ]),
    after: () =>
      story('kbCorsairCoinAfter', 'The Storm Corsair', 'highlands', { corsair: CORSAIR(), lead: lead(260) }, [
        { cam: close('lead'), ...shoot('close', 'lead', 'pushIn'), lines: [say('corsair', 'Thirty-one. All of them. Here, this is yours. I told you that I would look after it.')] },
        { cam: close('lead'), ...shoot('close', 'lead', 'pushIn'), lines: [say('corsair', 'I had a ship, and I lost it, and I have never been so rich. We are staying. My banner is yours.')] },
        { cam: wide(300, 205), ...shoot('high', undefined, 'pullOut', 'dissolve'), cue: 'eliteSting', hold: 1.4, lines: [tell('The Storm Corsair joins your banner.')] },
      ]),
  },

  /* ------------------------------------------------------------ Written in the Stars: the Moon Oracle */
  {
    id: 'kbOracleForetold',
    title: 'Foretold',
    blurb: "The Moon Oracle has dreamed of a fight at the shrine. In the dream, the keep's heroes lose it.",
    land: 'shrine',
    like: { army: 'yokai', wave: 6 },
    ease: 0.65,
    cast: [],
    waves: [{ foes: ['yokaiFox', 'yokaiCrow', 'yokaiMonk'] }, { foes: ['yokaiWitch', 'yokaiSeer', 'yokaiFox', 'yokaiCrow'] }],
    before: () =>
      story('kbOracleForetold', 'Foretold', 'shrine', { oracle: ORACLE(), lead: lead(236) }, [
        { cam: wide(300, 200), ...shoot('wide', undefined, 'pan'), caption: 'A shrine under a full moon', lines: [say('oracle', 'I have seen this. You stand there, and you there. In the dream you fall. This time I am here too.')] },
        { cam: close('lead'), ...shoot('close', 'lead', 'pushIn'), lines: [say('lead', 'Then what do you see now?')] },
        { cam: wide(330, 205), ...shoot('low', undefined, 'pushIn', 'smash'), cue: 'boom', lines: [say('oracle', 'I do not know. I was never in it before.')] },
      ]),
    after: () =>
      story('kbOracleForetoldAfter', 'Foretold', 'shrine', { oracle: ORACLE(), lead: lead(260) }, [
        { cam: close('lead'), ...shoot('close', 'lead', 'pushIn'), lines: [say('oracle', 'You were standing just where I had seen you fall. You are still standing there.')] },
        { cam: wide(300, 205), ...shoot('high', undefined, 'pullOut', 'dissolve'), hold: 1.2, lines: [tell('The moon comes out from the cloud. In the dream, it never did.')] },
      ]),
  },
  {
    id: 'kbOracleTails',
    title: 'The Other Reader',
    blurb: "A fox who reads the stars has been sending the Moon Oracle her dream of the keep's fall. She lives on despair.",
    land: 'forest',
    like: { army: 'yokai', wave: 10 },
    boss: { name: 'The Dream-Eater', title: 'Who Sends the Same Dream' },
    ease: 0.3,
    cast: [],
    waves: [
      { foes: ['yokaiFox', 'yokaiMonk', 'yokaiWitch', 'yokaiCrow'] },
      { foes: ['nineTails', 'yokaiFox', 'yokaiWitch', 'yokaiCrow'], boss: 'final' },
    ],
    before: () =>
      story('kbOracleTails', 'The Other Reader', 'forest', { oracle: ORACLE(), lead: lead(236), fox: foe('nineTails', 420, 1.3, { name: 'The Dream-Eater', hidden: true }) }, [
        { cam: wide(300, 200), ...shoot('wide', undefined, 'pan'), caption: 'A dark wood, full of foxfire', lines: [say('oracle', 'Thirty years I have dreamed it. She has been there every night, at the edge of it, watching me cry.')] },
        { cam: wide(420, 205), ...shoot('low', 'fox', 'pushIn', 'smash'), acts: [{ who: 'fox', enter: 420, from: 'right' }], cue: 'slam', title: card('The Dream-Eater', 'Who Sends the Same Dream'), lines: [say('fox', 'They *all* lay down, in the end. It was kinder. Lie down, little oracle. You know how it finishes.', 'shout')] },
      ]),
    after: () =>
      story('kbOracleTailsAfter', 'The Other Reader', 'forest', { oracle: ORACLE(), lead: lead(260) }, [
        { cam: close('lead'), ...shoot('close', 'lead', 'pushIn'), lines: [say('oracle', 'I do not know how it finishes. Neither did she. She only wanted me to think so.')] },
        { cam: wide(300, 205), ...shoot('high', undefined, 'pullOut', 'dissolve'), hold: 1.2, lines: [tell('Nine tails of foxfire go out, one after another, and an ordinary darkness comes back to the wood.')] },
      ]),
  },
  {
    id: 'kbOracleStars',
    title: 'Written in the Stars',
    blurb: "The night parade's king walks out of a sky with no stars. The Moon Oracle has never seen him in any dream.",
    land: 'shrine',
    like: { army: 'yokai', wave: 14 },
    boss: { name: 'The Starless King', title: 'Whom No Dream Had Shown' },
    ease: 0.2,
    cast: [],
    waves: [
      { foes: ['yokaiFox', 'yokaiCrow', 'yokaiMonk', 'yokaiWitch', 'yokaiSeer'] },
      { foes: ['oniKing', 'yokaiMonk', 'yokaiWitch', 'yokaiSeer', 'yokaiFox'], boss: 'final' },
    ],
    before: () =>
      story('kbOracleStars', 'Written in the Stars', 'shrine', { oracle: ORACLE(), lead: lead(236), oni: foe('oniKing', 420, 1.3, { name: 'The Starless King', hidden: true }) }, [
        { cam: wide(300, 200), ...shoot('wide', undefined, 'pan'), caption: 'The shrine, under a sky with no stars', lines: [say('oracle', 'I have nothing to tell you. I cannot see it. Is this what it is always like, for you?')] },
        { cam: wide(420, 205), ...shoot('low', 'oni', 'pushIn', 'smash'), acts: [{ who: 'oni', enter: 420, from: 'right' }], cue: 'eliteSting', title: card('The Starless King', 'Whom No Dream Had Shown'), lines: [say('oni', 'There is no star for me. There will be none for *you*!', 'shout')] },
      ]),
    after: () =>
      story('kbOracleStarsAfter', 'The Moon Oracle', 'shrine', { oracle: ORACLE(), lead: lead(260) }, [
        { cam: close('lead'), ...shoot('close', 'lead', 'pushIn'), lines: [say('oracle', 'The stars are back. That one is new. There, over your roof. I do not know its name.')] },
        { cam: close('lead'), ...shoot('close', 'lead', 'pushIn'), lines: [say('oracle', 'I slept, and I did not dream of fire. I should like to see what comes. My banner is yours.')] },
        { cam: wide(300, 205), ...shoot('high', undefined, 'pullOut', 'dissolve'), cue: 'eliteSting', hold: 1.4, lines: [tell('The Moon Oracle joins your banner.')] },
      ]),
  },
];
