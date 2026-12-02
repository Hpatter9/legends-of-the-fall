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
    title: 'The Debt Collectors',
    blurb: 'The dead have come to collect on a debt the keep never knew it owed.',
    land: 'graveyard',
    like: { army: 'undead', wave: 6 },
    ease: 0.9,
    cast: [],
    waves: [{ foes: ['skeleton', 'skeleton', 'boneVolley', 'spearman'] }, { foes: ['skeleton', 'spearman', 'boneVolley', 'spearman', 'skeleton'] }],
    before: () =>
      story('kbNecroCollectors', 'The Debt Collectors', 'graveyard', { necro: NECRO(), lead: lead(236) }, [
        { cam: wide(300, 200), ...shoot('wide', undefined, 'pan'), caption: 'The old graveyard, at dusk', lines: [say('necro', 'Every stone here is a promissory note. Your keep was built on credit, and the creditors have woken up.')] },
        { cam: close('lead'), ...shoot('close', 'lead', 'pushIn'), lines: [say('lead', 'We owe the dead nothing.')] },
        { cam: wide(330, 205), ...shoot('low', undefined, 'pushIn', 'smash'), cue: 'boom', lines: [say('necro', 'Then show them the door. Politely. With weapons.')] },
      ]),
    after: () =>
      story('kbNecroCollectorsAfter', 'The Debt Collectors', 'graveyard', { necro: NECRO(), lead: lead(260) }, [
        { cam: close('lead'), ...shoot('close', 'lead', 'pushIn'), lines: [say('necro', 'Settled, for tonight. But a debt is a patient thing, and so am I.')] },
        { cam: wide(300, 205), ...shoot('high', undefined, 'pullOut', 'dissolve'), hold: 1.2, lines: [tell('Somewhere in the dark, a ledger turns a page.')] },
      ]),
  },
  {
    id: 'kbNecroAudit',
    title: 'The Audit Below',
    blurb: 'Down in the vaults, an Auditor of bones goes through the keep\'s accounts.',
    land: 'dungeon',
    like: { army: 'undead', wave: 10 },
    boss: { name: 'The Auditor', title: 'Who Counts the Bones' },
    ease: 0.72,
    cast: [],
    waves: [
      { foes: ['skeleton', 'spearman', 'boneVolley', 'skeleton', 'spearman'] },
      { foes: ['boneCaptain', 'skeleton', 'spearman', 'boneVolley'], boss: 'final' },
    ],
    before: () =>
      story('kbNecroAudit', 'The Audit Below', 'dungeon', { necro: NECRO(), lead: lead(236), auditor: foe('boneCaptain', 420, 1.3, { name: 'The Auditor', hidden: true }) }, [
        { cam: wide(300, 200), ...shoot('wide', undefined, 'pan'), caption: 'The vaults under the keep', lines: [say('necro', 'Someone is going through your books. Every coin, every candle, every second helping at supper.')] },
        { cam: wide(420, 205), ...shoot('low', 'auditor', 'pushIn', 'smash'), acts: [{ who: 'auditor', enter: 420, from: 'right' }], cue: 'slam', title: card('The Auditor', 'Who Counts the Bones'), lines: [say('auditor', 'The figures do not add up. They never do. That is what I am for.', 'shout')] },
      ]),
    after: () =>
      story('kbNecroAuditAfter', 'The Audit Below', 'dungeon', { necro: NECRO(), lead: lead(260) }, [
        { cam: close('lead'), ...shoot('close', 'lead', 'pushIn'), lines: [say('necro', 'You closed his books for him. He will be furious. He keeps excellent books.')] },
        { cam: wide(300, 205), ...shoot('high', undefined, 'pullOut', 'dissolve'), hold: 1.2, lines: [tell('The vault is quiet. The keep\'s accounts are, for once, in order.')] },
      ]),
  },
  {
    id: 'kbNecroPaid',
    title: 'Paid in Full',
    blurb: 'The debt\'s last holder rises, and the Gilded Necromancer watches who pays it.',
    land: 'graveyard',
    like: { army: 'undead', wave: 14 },
    boss: { name: 'The Lich of Arrears', title: 'Holder of the Last Note' },
    ease: 0.46,
    cast: [],
    waves: [
      { foes: ['skeleton', 'spearman', 'boneVolley', 'spearman', 'skeleton', 'boneVolley'] },
      { foes: ['lichKing', 'skeleton', 'spearman', 'boneVolley', 'spearman'], boss: 'final' },
    ],
    before: () =>
      story('kbNecroPaid', 'Paid in Full', 'graveyard', { necro: NECRO(), lead: lead(236), lich: foe('lichKing', 420, 1.3, { name: 'The Lich of Arrears', hidden: true }) }, [
        { cam: wide(300, 200), ...shoot('wide', undefined, 'pan'), caption: 'The graveyard, at midnight', lines: [say('necro', 'One note left. Its holder has been waiting a very long time, and he charges interest on the waiting.')] },
        { cam: wide(420, 205), ...shoot('low', 'lich', 'pushIn', 'smash'), acts: [{ who: 'lich', enter: 420, from: 'right' }], cue: 'eliteSting', title: card('The Lich of Arrears', 'Holder of the Last Note'), lines: [say('lich', 'Pay, or be the payment.', 'shout')] },
      ]),
    after: () =>
      story('kbNecroPaidAfter', 'The Gilded Necromancer', 'graveyard', { necro: NECRO(), lead: lead(260) }, [
        { cam: close('lead'), ...shoot('close', 'lead', 'pushIn'), lines: [say('necro', 'Paid in full. I have held a great many debts, and I have never once seen one paid in courage.')] },
        { cam: close('lead'), ...shoot('close', 'lead', 'pushIn'), lines: [say('necro', 'I find I like the company of people who pay. My banner is yours, and my gold, and the dead who owe me.')] },
        { cam: wide(300, 205), ...shoot('high', undefined, 'pullOut', 'dissolve'), cue: 'eliteSting', hold: 1.4, lines: [tell('The Gilded Necromancer joins your banner.')] },
      ]),
  },

  /* ------------------------------------------------------------ The Annotated Winter: the Frost Witch */
  {
    id: 'kbWitchMargins',
    title: 'Notes in the Margin',
    blurb: 'The Frost Witch has annotated the Wildwood, and the wood has taken offence.',
    land: 'forest',
    like: { army: 'wildwood', wave: 6 },
    ease: 0.9,
    cast: [],
    waves: [{ foes: ['groveSatyr1', 'groveSatyr2', 'groveSatyr1', 'groveSatyr3'] }, { foes: ['groveSatyr2', 'groveSatyr3', 'groveSatyr1', 'groveSatyr2', 'groveSatyr3'] }],
    before: () =>
      story('kbWitchMargins', 'Notes in the Margin', 'forest', { witch: WITCH(), lead: lead(236) }, [
        { cam: wide(300, 200), ...shoot('wide', undefined, 'pan'), caption: 'The Wildwood, under a thin frost', lines: [say('witch', 'I wrote a few corrections in the margin of the wood. The wood has read them. It disagrees.')] },
        { cam: close('lead'), ...shoot('close', 'lead', 'pushIn'), lines: [say('lead', 'You wrote on a forest?')] },
        { cam: wide(330, 205), ...shoot('low', undefined, 'pushIn', 'smash'), cue: 'boom', lines: [say('witch', 'In pencil. I am not a barbarian. Now, please, stand between me and its reply.')] },
      ]),
    after: () =>
      story('kbWitchMarginsAfter', 'Notes in the Margin', 'forest', { witch: WITCH(), lead: lead(260) }, [
        { cam: close('lead'), ...shoot('close', 'lead', 'pushIn'), lines: [say('witch', 'A spirited rebuttal. I have noted it. In the margin.')] },
        { cam: wide(300, 205), ...shoot('high', undefined, 'pullOut', 'dissolve'), hold: 1.2, lines: [tell('Frost creeps along the bark, in very neat handwriting.')] },
      ]),
  },
  {
    id: 'kbWitchFootnote',
    title: 'The Footnote',
    blurb: 'A grove spirit, cited without permission, comes to the swamp to object.',
    land: 'swamp',
    like: { army: 'wildwood', wave: 10 },
    boss: { name: 'The Footnote', title: 'Cited Without Permission' },
    ease: 0.65,
    cast: [],
    waves: [
      { foes: ['groveSatyr1', 'groveSatyr2', 'groveSatyr3', 'groveSatyr1', 'groveSatyr2'] },
      { foes: ['forestBoss2', 'groveSatyr3', 'groveSatyr1', 'groveSatyr2'], boss: 'final' },
    ],
    before: () =>
      story('kbWitchFootnote', 'The Footnote', 'swamp', { witch: WITCH(), lead: lead(236), note: foe('forestBoss2', 420, 1.3, { name: 'The Footnote', hidden: true }) }, [
        { cam: wide(300, 200), ...shoot('wide', undefined, 'pan'), caption: 'The low swamp, where the wood keeps its records', lines: [say('witch', 'I cited a grove spirit in my third chapter. I neglected to ask. Academics have died for less.')] },
        { cam: wide(420, 205), ...shoot('low', 'note', 'pushIn', 'smash'), acts: [{ who: 'note', enter: 420, from: 'right' }], cue: 'slam', title: card('The Footnote', 'Cited Without Permission'), lines: [say('note', 'Page forty! Out of context!', 'shout')] },
      ]),
    after: () =>
      story('kbWitchFootnoteAfter', 'The Footnote', 'swamp', { witch: WITCH(), lead: lead(260) }, [
        { cam: close('lead'), ...shoot('close', 'lead', 'pushIn'), lines: [say('witch', 'Withdrawn, with apologies. I shall ask next time. Probably.')] },
        { cam: wide(300, 205), ...shoot('high', undefined, 'pullOut', 'dissolve'), hold: 1.2, lines: [tell('The swamp freezes over, from one end to the other, in a straight and orderly line.')] },
      ]),
  },
  {
    id: 'kbWitchWinter',
    title: 'The Annotated Winter',
    blurb: 'The wood\'s oldest spirit comes to close the Frost Witch\'s book for good.',
    land: 'forest',
    like: { army: 'wildwood', wave: 14 },
    boss: { name: 'The Last Reader', title: 'Who Closes Every Book' },
    ease: 0.58,
    cast: [],
    waves: [
      { foes: ['groveSatyr1', 'groveSatyr2', 'groveSatyr3', 'groveSatyr1', 'groveSatyr2', 'groveSatyr3'] },
      { foes: ['forestBoss3', 'groveSatyr1', 'groveSatyr2', 'groveSatyr3', 'groveSatyr1'], boss: 'final' },
    ],
    before: () =>
      story('kbWitchWinter', 'The Annotated Winter', 'forest', { witch: WITCH(), lead: lead(236), reader: foe('forestBoss3', 420, 1.3, { name: 'The Last Reader', hidden: true }) }, [
        { cam: wide(300, 200), ...shoot('wide', undefined, 'pan'), caption: 'The heart of the Wildwood', lines: [say('witch', 'The oldest spirit in the wood has read everything I ever wrote. It has come to close the book.')] },
        { cam: wide(420, 205), ...shoot('low', 'reader', 'pushIn', 'smash'), acts: [{ who: 'reader', enter: 420, from: 'right' }], cue: 'eliteSting', title: card('The Last Reader', 'Who Closes Every Book'), lines: [say('reader', 'The end. Turn the page.', 'shout')] },
      ]),
    after: () =>
      story('kbWitchWinterAfter', 'The Frost Witch', 'forest', { witch: WITCH(), lead: lead(260) }, [
        { cam: close('lead'), ...shoot('close', 'lead', 'pushIn'), lines: [say('witch', 'Not the end, then. A new chapter. I have always wanted to write one about a keep that would not fall.')] },
        { cam: close('lead'), ...shoot('close', 'lead', 'pushIn'), lines: [say('witch', 'I shall need to study it closely. From the inside. Find me a desk and a very cold room.')] },
        { cam: wide(300, 205), ...shoot('high', undefined, 'pullOut', 'dissolve'), cue: 'eliteSting', hold: 1.4, lines: [tell('The Frost Witch joins your banner.')] },
      ]),
  },

  /* ------------------------------------------------------------ A Rose by Any Other Name: the Rose Duchess */
  {
    id: 'kbRoseInvitation',
    title: 'An Invitation',
    blurb: 'The Rose Duchess asks to be fetched from the Labyrinth. The Labyrinth would rather she stayed.',
    land: 'temple',
    like: { army: 'labyrinth', wave: 6 },
    ease: 1.3,
    cast: [],
    waves: [{ foes: ['mazeMino1', 'mazeMino2'] }, { foes: ['mazeMino1', 'mazeGorgon1', 'mazeMino2'] }],
    before: () =>
      story('kbRoseInvitation', 'An Invitation', 'temple', { rose: ROSE(), lead: lead(236) }, [
        { cam: wide(300, 200), ...shoot('wide', undefined, 'pan'), caption: 'The temple at the Labyrinth\'s mouth', lines: [say('rose', 'I am at the centre of the Labyrinth, taking tea. Do come and fetch me. Bring something sharp.')] },
        { cam: close('lead'), ...shoot('close', 'lead', 'pushIn'), lines: [say('lead', 'How did you get to the centre?')] },
        { cam: wide(330, 205), ...shoot('low', undefined, 'pushIn', 'smash'), cue: 'boom', lines: [say('rose', 'I was invited. The way out was not mentioned.')] },
      ]),
    after: () =>
      story('kbRoseInvitationAfter', 'An Invitation', 'temple', { rose: ROSE(), lead: lead(260) }, [
        { cam: close('lead'), ...shoot('close', 'lead', 'pushIn'), lines: [say('rose', 'The first door is open. Leave a rose at each turning, so you know you have been there.')] },
        { cam: wide(300, 205), ...shoot('high', undefined, 'pullOut', 'dissolve'), hold: 1.2, lines: [tell('There are already roses at every turning. Some of them are very old.')] },
      ]),
  },
  {
    id: 'kbRoseThorns',
    title: 'The Thorned Hall',
    blurb: 'A gorgon who keeps the Duchess\'s rose garden would like a word about the thorns.',
    land: 'ruins',
    like: { army: 'labyrinth', wave: 10 },
    boss: { name: 'The Gardener', title: 'Of the Stone Roses' },
    ease: 0.8,
    cast: [],
    waves: [
      { foes: ['mazeMino1', 'mazeGorgon1', 'mazeMino3'] },
      { foes: ['gorgonQueen', 'mazeMino1', 'mazeMino2', 'mazeGorgon2'], boss: 'final' },
    ],
    before: () =>
      story('kbRoseThorns', 'The Thorned Hall', 'ruins', { rose: ROSE(), lead: lead(236), gardener: foe('gorgonQueen', 420, 1.3, { name: 'The Gardener', hidden: true }) }, [
        { cam: wide(300, 200), ...shoot('wide', undefined, 'pan'), caption: 'A ruined hall, overgrown with roses of stone', lines: [say('rose', 'My roses turned to stone the day I arrived. The gardener blames me. I blame the gardener.')] },
        { cam: wide(420, 205), ...shoot('low', 'gardener', 'pushIn', 'smash'), acts: [{ who: 'gardener', enter: 420, from: 'right' }], cue: 'slam', title: card('The Gardener', 'Of the Stone Roses'), lines: [say('gardener', 'Look at what she did to my roses. Look at them. Look me in the eye and look.', 'shout')] },
      ]),
    after: () =>
      story('kbRoseThornsAfter', 'The Thorned Hall', 'ruins', { rose: ROSE(), lead: lead(260) }, [
        { cam: close('lead'), ...shoot('close', 'lead', 'pushIn'), lines: [say('rose', 'You did not look her in the eye. Clever. I always look. It is why I need rescuing.')] },
        { cam: wide(300, 205), ...shoot('high', undefined, 'pullOut', 'dissolve'), hold: 1.2, lines: [tell('One stone rose, in the corner of the hall, has quietly turned red again.')] },
      ]),
  },
  {
    id: 'kbRoseCentre',
    title: 'A Rose by Any Other Name',
    blurb: 'At the Labyrinth\'s heart, its champion keeps the Rose Duchess, and the tea has gone cold.',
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
      story('kbRoseCentre', 'A Rose by Any Other Name', 'temple', { rose: ROSE(), lead: lead(236), host: foe('minotaurChampion', 420, 1.3, { name: 'The Host', hidden: true }) }, [
        { cam: wide(300, 200), ...shoot('wide', undefined, 'pan'), caption: 'The centre of the Labyrinth', lines: [say('rose', 'You came. How lovely. My host has been ever so attentive, and he will not let me leave.')] },
        { cam: wide(420, 205), ...shoot('low', 'host', 'pushIn', 'smash'), acts: [{ who: 'host', enter: 420, from: 'right' }], cue: 'eliteSting', title: card('The Host', 'Who Never Lets a Guest Leave'), lines: [say('host', 'More tea?', 'shout')] },
      ]),
    after: () =>
      story('kbRoseCentreAfter', 'The Rose Duchess', 'temple', { rose: ROSE(), lead: lead(260) }, [
        { cam: close('lead'), ...shoot('close', 'lead', 'pushIn'), lines: [say('rose', 'Rescued. I shall have to be very charming about it, or people will talk.')] },
        { cam: close('lead'), ...shoot('close', 'lead', 'pushIn'), lines: [say('rose', 'A keep that sends its best into a labyrinth for a guest is a keep worth a guest. I shall stay. Indefinitely.')] },
        { cam: wide(300, 205), ...shoot('high', undefined, 'pullOut', 'dissolve'), cue: 'eliteSting', hold: 1.4, lines: [tell('The Rose Duchess joins your banner.')] },
      ]),
  },

  /* ------------------------------------------------------------ The Lucky Coin: the Storm Corsair */
  {
    id: 'kbCorsairToss',
    title: 'Heads, You Fight',
    blurb: 'The Storm Corsair has wagered a coin with the ogre clans, and lost the toss on purpose.',
    land: 'highlands',
    like: { army: 'ogres', wave: 6 },
    ease: 0.72,
    cast: [],
    waves: [{ foes: ['clanOgre', 'clanBrute', 'clanOgre'] }, { foes: ['clanBrute', 'clanOgre', 'clanBrute', 'clanOgre'] }],
    before: () =>
      story('kbCorsairToss', 'Heads, You Fight', 'highlands', { corsair: CORSAIR(), lead: lead(236) }, [
        { cam: wide(300, 200), ...shoot('wide', undefined, 'pan'), caption: 'The high moors, after a storm', lines: [say('corsair', 'I bet the ogres a coin that your keep could beat them. Heads, you fight. It came up heads.')] },
        { cam: close('lead'), ...shoot('close', 'lead', 'pushIn'), lines: [say('lead', 'And tails?')] },
        { cam: wide(330, 205), ...shoot('low', undefined, 'pushIn', 'smash'), cue: 'boom', lines: [say('corsair', 'It is a lucky coin. It does not have a tails.')] },
      ]),
    after: () =>
      story('kbCorsairTossAfter', 'Heads, You Fight', 'highlands', { corsair: CORSAIR(), lead: lead(260) }, [
        { cam: close('lead'), ...shoot('close', 'lead', 'pushIn'), lines: [say('corsair', 'Double or nothing, they said. I said yes before they had finished.')] },
        { cam: wide(300, 205), ...shoot('high', undefined, 'pullOut', 'dissolve'), hold: 1.2, lines: [tell('Thunder rolls over the moor, as if it had money on it too.')] },
      ]),
  },
  {
    id: 'kbCorsairDouble',
    title: 'Double or Nothing',
    blurb: 'The clans\' shaman calls the bet, in the snow, with interest.',
    land: 'snow',
    like: { army: 'ogres', wave: 10 },
    boss: { name: 'The Bookmaker', title: 'Who Always Takes His Cut' },
    ease: 0.46,
    cast: [],
    waves: [
      { foes: ['clanOgre', 'clanBrute', 'clanOgre', 'clanBrute'] },
      { foes: ['shamanKing', 'clanBrute', 'clanOgre', 'clanBrute'], boss: 'final' },
    ],
    before: () =>
      story('kbCorsairDouble', 'Double or Nothing', 'snow', { corsair: CORSAIR(), lead: lead(236), shaman: foe('shamanKing', 420, 1.3, { name: 'The Bookmaker', hidden: true }) }, [
        { cam: wide(300, 200), ...shoot('wide', undefined, 'pan'), caption: 'A snowfield, under a sky the colour of slate', lines: [say('corsair', 'The clans have sent their bookmaker. He takes his cut out of the loser. In pieces.')] },
        { cam: wide(420, 205), ...shoot('low', 'shaman', 'pushIn', 'smash'), acts: [{ who: 'shaman', enter: 420, from: 'right' }], cue: 'slam', title: card('The Bookmaker', 'Who Always Takes His Cut'), lines: [say('shaman', 'The house always wins!', 'shout')] },
      ]),
    after: () =>
      story('kbCorsairDoubleAfter', 'Double or Nothing', 'snow', { corsair: CORSAIR(), lead: lead(260) }, [
        { cam: close('lead'), ...shoot('close', 'lead', 'pushIn'), lines: [say('corsair', 'The house did not win. I have never seen a bookmaker so surprised. I am framing his face.')] },
        { cam: wide(300, 205), ...shoot('high', undefined, 'pullOut', 'dissolve'), hold: 1.2, lines: [tell('The storm clears. The coin, flipped once more, lands heads.')] },
      ]),
  },
  {
    id: 'kbCorsairCoin',
    title: 'The Lucky Coin',
    blurb: 'The clans\' great chief bets everything on one last fight, and the Storm Corsair bets on you.',
    land: 'highlands',
    like: { army: 'ogres', wave: 14 },
    boss: { name: 'The High Roller', title: 'Who Bets the Whole Clan' },
    ease: 0.46,
    cast: [],
    waves: [
      { foes: ['clanOgre', 'clanBrute', 'clanOgre', 'clanBrute', 'clanOgre'] },
      { foes: ['hornedOgre', 'clanOgre', 'clanBrute', 'clanOgre', 'clanBrute'], boss: 'final' },
    ],
    before: () =>
      story('kbCorsairCoin', 'The Lucky Coin', 'highlands', { corsair: CORSAIR(), lead: lead(236), chief: foe('hornedOgre', 420, 1.3, { name: 'The High Roller', hidden: true }) }, [
        { cam: wide(300, 200), ...shoot('wide', undefined, 'pan'), caption: 'The high moors, the storm coming back', lines: [say('corsair', 'Their chief has bet the whole clan. I have bet my ship. If you lose, I shall have to swim.')] },
        { cam: wide(420, 205), ...shoot('low', 'chief', 'pushIn', 'smash'), acts: [{ who: 'chief', enter: 420, from: 'right' }], cue: 'eliteSting', title: card('The High Roller', 'Who Bets the Whole Clan'), lines: [say('chief', 'All in!', 'shout')] },
      ]),
    after: () =>
      story('kbCorsairCoinAfter', 'The Storm Corsair', 'highlands', { corsair: CORSAIR(), lead: lead(260) }, [
        { cam: close('lead'), ...shoot('close', 'lead', 'pushIn'), lines: [say('corsair', 'I have won a clan, a ship, and a great deal of money. I have never been so rich, and I am bored of it already.')] },
        { cam: close('lead'), ...shoot('close', 'lead', 'pushIn'), lines: [say('corsair', 'A keep like yours is the best bet I have seen in years. Keep the coin. I am staying to see how it lands.')] },
        { cam: wide(300, 205), ...shoot('high', undefined, 'pullOut', 'dissolve'), cue: 'eliteSting', hold: 1.4, lines: [tell('The Storm Corsair joins your banner.')] },
      ]),
  },

  /* ------------------------------------------------------------ Written in the Stars: the Moon Oracle */
  {
    id: 'kbOracleForetold',
    title: 'Foretold',
    blurb: 'The Moon Oracle has foreseen a fight at the shrine. She has also foreseen who wins.',
    land: 'shrine',
    like: { army: 'yokai', wave: 6 },
    ease: 0.65,
    cast: [],
    waves: [{ foes: ['yokaiFox', 'yokaiCrow', 'yokaiMonk'] }, { foes: ['yokaiWitch', 'yokaiSeer', 'yokaiFox', 'yokaiCrow'] }],
    before: () =>
      story('kbOracleForetold', 'Foretold', 'shrine', { oracle: ORACLE(), lead: lead(236) }, [
        { cam: wide(300, 200), ...shoot('wide', undefined, 'pan'), caption: 'A shrine under a full moon', lines: [say('oracle', 'I have seen this fight. You are standing exactly there. A little to the left.')] },
        { cam: close('lead'), ...shoot('close', 'lead', 'pushIn'), lines: [say('lead', 'Do we win?')] },
        { cam: wide(330, 205), ...shoot('low', undefined, 'pushIn', 'smash'), cue: 'boom', lines: [say('oracle', 'I would tell you, but then you would stop trying.')] },
      ]),
    after: () =>
      story('kbOracleForetoldAfter', 'Foretold', 'shrine', { oracle: ORACLE(), lead: lead(260) }, [
        { cam: close('lead'), ...shoot('close', 'lead', 'pushIn'), lines: [say('oracle', 'Just as I saw it. You were a little to the left. Well done.')] },
        { cam: wide(300, 205), ...shoot('high', undefined, 'pullOut', 'dissolve'), hold: 1.2, lines: [tell('The moon goes behind a cloud, as if it had seen enough.')] },
      ]),
  },
  {
    id: 'kbOracleTails',
    title: 'The Nine Tails',
    blurb: 'A fox who reads the stars too has foreseen a different ending.',
    land: 'forest',
    like: { army: 'yokai', wave: 10 },
    boss: { name: 'The Other Reader', title: 'Who Saw It Otherwise' },
    ease: 0.3,
    cast: [],
    waves: [
      { foes: ['yokaiFox', 'yokaiMonk', 'yokaiWitch', 'yokaiCrow'] },
      { foes: ['nineTails', 'yokaiFox', 'yokaiWitch', 'yokaiCrow'], boss: 'final' },
    ],
    before: () =>
      story('kbOracleTails', 'The Nine Tails', 'forest', { oracle: ORACLE(), lead: lead(236), fox: foe('nineTails', 420, 1.3, { name: 'The Other Reader', hidden: true }) }, [
        { cam: wide(300, 200), ...shoot('wide', undefined, 'pan'), caption: 'A dark wood, full of foxfire', lines: [say('oracle', 'There is another reader of the stars, and she has seen it end differently. One of us is wrong.')] },
        { cam: wide(420, 205), ...shoot('low', 'fox', 'pushIn', 'smash'), acts: [{ who: 'fox', enter: 420, from: 'right' }], cue: 'slam', title: card('The Other Reader', 'Who Saw It Otherwise'), lines: [say('fox', 'In my telling, you lose.', 'shout')] },
      ]),
    after: () =>
      story('kbOracleTailsAfter', 'The Nine Tails', 'forest', { oracle: ORACLE(), lead: lead(260) }, [
        { cam: close('lead'), ...shoot('close', 'lead', 'pushIn'), lines: [say('oracle', 'Her telling had a mistake on page nine. I shall send her a note.')] },
        { cam: wide(300, 205), ...shoot('high', undefined, 'pullOut', 'dissolve'), hold: 1.2, lines: [tell('Nine tails of foxfire flicker out, one after another, like candles at the end of a story.')] },
      ]),
  },
  {
    id: 'kbOracleStars',
    title: 'Written in the Stars',
    blurb: 'The night parade\'s king comes to unwrite what the Moon Oracle has written.',
    land: 'shrine',
    like: { army: 'yokai', wave: 14 },
    boss: { name: 'The Unwritten', title: 'Who Was Never Foretold' },
    ease: 0.2,
    cast: [],
    waves: [
      { foes: ['yokaiFox', 'yokaiCrow', 'yokaiMonk', 'yokaiWitch', 'yokaiSeer'] },
      { foes: ['oniKing', 'yokaiMonk', 'yokaiWitch', 'yokaiSeer', 'yokaiFox'], boss: 'final' },
    ],
    before: () =>
      story('kbOracleStars', 'Written in the Stars', 'shrine', { oracle: ORACLE(), lead: lead(236), oni: foe('oniKing', 420, 1.3, { name: 'The Unwritten', hidden: true }) }, [
        { cam: wide(300, 200), ...shoot('wide', undefined, 'pan'), caption: 'The shrine, under a sky with no stars', lines: [say('oracle', 'Something has walked out of the stars. It was never foretold. I find I do not care for it at all.')] },
        { cam: wide(420, 205), ...shoot('low', 'oni', 'pushIn', 'smash'), acts: [{ who: 'oni', enter: 420, from: 'right' }], cue: 'eliteSting', title: card('The Unwritten', 'Who Was Never Foretold'), lines: [say('oni', 'No prophecy holds me!', 'shout')] },
      ]),
    after: () =>
      story('kbOracleStarsAfter', 'The Moon Oracle', 'shrine', { oracle: ORACLE(), lead: lead(260) }, [
        { cam: close('lead'), ...shoot('close', 'lead', 'pushIn'), lines: [say('oracle', 'The stars are back. And there is a new one among them, just above your keep. I did not foresee that.')] },
        { cam: close('lead'), ...shoot('close', 'lead', 'pushIn'), lines: [say('oracle', 'It has been a long time since anything surprised me. I should like to stay where surprises happen.')] },
        { cam: wide(300, 205), ...shoot('high', undefined, 'pullOut', 'dissolve'), cue: 'eliteSting', hold: 1.4, lines: [tell('The Moon Oracle joins your banner.')] },
      ]),
  },
];
