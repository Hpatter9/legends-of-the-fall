// KING-FIRST 7 (docs/design/king-first.md section 8; docs/notes/king-first-7.md): the five kings won by a short quest each, told by the king
// in their own painted face. Each opens when its army falls for the first time (the design: about day 4, 13, 19, 26 and 43) and goes up on
// the board at once, as a tale does (`slot` 'tale', `offerTales`); its three parts follow one another (`after`), each a quest battle of the
// army's own troops (`../questBattleData/kings.ts`), and the last pays the king (`Reward.king`; a save that has the king already, an old save
// that won it at the clear, is paid the crowns instead). `kingsOwned.ts` `KING_QUESTS` names the parts. Pure data.

import type { QuestDef } from '../questData';

/** One king's quest: three parts, the last of which wins the king. */
function kingQuest(o: {
  king: string;
  giver: QuestDef['giver'];
  army: string;
  title: string;
  ids: [string, string, string];
  battles: [string, string, string];
  names: [string, string, string];
  offers: [readonly string[], readonly string[], readonly string[]];
  going: [string, string, string];
  done: [readonly string[], readonly string[], readonly string[]];
  pay: [number, number];
  instead: number;
}): QuestDef[] {
  return o.ids.map((id, i) => ({
    id,
    title: `${o.title}, ${['I', 'II', 'III'][i]}: ${o.names[i]}`,
    giver: o.giver,
    needs: { kind: 'army', army: o.army },
    ...(i ? { after: o.ids[i - 1] } : {}),
    text: `Win the quest battle ${o.names[i]}`,
    offer: o.offers[i],
    going: o.going[i],
    done: o.done[i],
    goal: { kind: 'battle', n: 1, battle: o.battles[i] },
    reward: i < 2 ? { crowns: o.pay[i] } : { king: { id: o.king, instead: { crowns: o.instead, chest: 'gold' } } },
    mood: i === 2 ? 'heroic' : 'mysterious',
    stars: 2 + i,
    length: 'chain',
  }));
}

export const KING_QUEST_DEFS: readonly QuestDef[] = [
  ...kingQuest({
    king: 'gilded_necromancer',
    giver: 'kNecro',
    army: 'undead',
    title: 'The Gilded Debt',
    ids: ['kqNecro1', 'kqNecro2', 'kqNecro3'],
    battles: ['kbNecroCollectors', 'kbNecroAudit', 'kbNecroPaid'],
    names: ['The Debt Collectors', 'The Audit Below', 'Paid in Full'],
    offers: [
      ['You broke the Undead Legion. Admirable. But the dead you broke were owed something, and I hold the notes.', 'Meet the collectors at the old graveyard. Show me how your keep settles its accounts.'],
      ['An Auditor has come up through the vaults, and he is going through your books with a very fine comb.', 'Close his books for him. I shall watch, and take notes. I always take notes.'],
      ['One note left, and its holder is the oldest thing in the graveyard. Pay it, and the debt is done.', 'Pay it well, and you will find you have a creditor who is also a friend.'],
    ],
    going: ['The collectors are patient. I am more patient. Do not keep either of us waiting.', 'The Auditor is on page four hundred. He has found the second helpings.', 'The last note is in his hand. The ink is still wet, after three hundred years.'],
    done: [
      ['Settled, for tonight. You pay like someone who means it. That is rarer than gold.'],
      ['His books are closed. Mine are open, and you are in them, on the side of the ledger I like.'],
      ['Paid in full. My banner is yours. Every coin I have ever gilded, I shall gild for your keep.'],
    ],
    pay: [300, 450],
    instead: 900,
  }),
  ...kingQuest({
    king: 'frost_witch',
    giver: 'kWitch',
    army: 'wildwood',
    title: 'The Annotated Winter',
    ids: ['kqWitch1', 'kqWitch2', 'kqWitch3'],
    battles: ['kbWitchMargins', 'kbWitchFootnote', 'kbWitchWinter'],
    names: ['Notes in the Margin', 'The Footnote', 'The Annotated Winter'],
    offers: [
      ['You have been through the Wildwood. So have I, with a pencil. I made a few corrections. The wood objects.', 'Stand between me and its rebuttal, would you? I have a chapter to finish.'],
      ['A grove spirit I cited without asking has come to the swamp to object. Loudly. In the third person.', 'Persuade it, in whatever way your keep persuades things.'],
      ['The oldest reader in the wood has finished my book and means to close it. With me inside.', 'Help me write a different ending, and I shall write you into it.'],
    ],
    going: ['The wood is drafting its reply. I can hear the bark creaking.', 'The Footnote is waiting at the bottom of the swamp, as footnotes do.', 'The Last Reader has turned to the final page. Do hurry.'],
    done: [
      ['A spirited rebuttal, soundly answered. I have noted your name. In ink, this time.'],
      ['Withdrawn, with apologies. You argue very well with a sword. Better than my examiners did.'],
      ['A new chapter, then: a keep that would not fall. I shall study it from the inside. My banner is yours.'],
    ],
    pay: [500, 700],
    instead: 1300,
  }),
  ...kingQuest({
    king: 'rose_duchess',
    giver: 'kRose',
    army: 'labyrinth',
    title: 'A Rose by Any Other Name',
    ids: ['kqRose1', 'kqRose2', 'kqRose3'],
    battles: ['kbRoseInvitation', 'kbRoseThorns', 'kbRoseCentre'],
    names: ['An Invitation', 'The Thorned Hall', 'A Rose by Any Other Name'],
    offers: [
      ['A letter, sealed in red wax, smelling faintly of roses: "I am at the centre of the Labyrinth, taking tea. Do fetch me."', '"You have been through it once. You know the way. Mostly."'],
      ['"The gardener of the stone roses is cross with me. I may have looked at her roses. They may have looked back."', '"Do not look her in the eye. I always do. It is my one flaw."'],
      ['"My host will not let me leave. He is terribly attentive. He is also a very large bull."', '"Come to the centre. Bring the sharp thing. The tea has gone cold."'],
    ],
    going: ['"The first door is the hardest. After that it is only doors."', '"The gardener is pruning. I would rather she did not prune you."', '"He has offered me a fifth cup. I am running out of ways to say no."'],
    done: [
      ['"The first door is open. Leave a rose at the turning. I left one there myself, a long time ago."'],
      ['"One of the stone roses has turned red again. I think it likes you. I think I do too."'],
      ['"Rescued, and so charmingly. A keep that comes for its guests is a keep worth staying in. My banner is yours."'],
    ],
    pay: [650, 900],
    instead: 1600,
  }),
  ...kingQuest({
    king: 'storm_corsair',
    giver: 'kCorsair',
    army: 'ogres',
    title: 'The Lucky Coin',
    ids: ['kqCorsair1', 'kqCorsair2', 'kqCorsair3'],
    battles: ['kbCorsairToss', 'kbCorsairDouble', 'kbCorsairCoin'],
    names: ['Heads, You Fight', 'Double or Nothing', 'The Lucky Coin'],
    offers: [
      ['You beat the Ogre Clans. I bet a clan they could not be beaten again. I have a lucky coin. It agrees with me.', 'Heads, you fight. It is always heads.'],
      ['Their shaman has called the bet, double or nothing, in the snow. He takes his cut in pieces.', 'I said yes before he had finished. You will not mind.'],
      ['Their chief has bet the whole clan on one last fight. I have bet my ship on you.', 'If you lose, I swim. I am a very poor swimmer.'],
    ],
    going: ['The ogres are rolling up their sleeves. They have a great many sleeves.', 'The Bookmaker is counting his money. Some of it is mine.', 'The storm is back. So is the High Roller, and he has brought dice the size of barrels.'],
    done: [
      ['Paid out at long odds. I have never been so pleased to be right.'],
      ['The house lost. I have framed the Bookmaker\'s face. The look on it, I mean.'],
      ['A clan, a ship and a fortune, and I am bored of all three. Your keep is the best bet I have seen in years. My banner is yours.'],
    ],
    pay: [800, 1100],
    instead: 2000,
  }),
  ...kingQuest({
    king: 'moon_oracle',
    giver: 'kOracle',
    army: 'yokai',
    title: 'Written in the Stars',
    ids: ['kqOracle1', 'kqOracle2', 'kqOracle3'],
    battles: ['kbOracleForetold', 'kbOracleTails', 'kbOracleStars'],
    names: ['Foretold', 'The Nine Tails', 'Written in the Stars'],
    offers: [
      ['You have walked through the Night Parade. I knew you would. I know a great many things, which is tiresome.', 'I have seen a fight at the shrine. You are in it. Do not keep me waiting; I have seen that too.'],
      ['Another reader of the stars has seen this end differently. One of us is wrong, and I should so like it to be her.', 'She waits in the foxfire wood. Prove her reading wrong.'],
      ['Something has walked out of the stars that was never foretold. I cannot see past it.', 'Go and meet it. For once, I do not know how this ends. I find I am curious.'],
    ],
    going: ['I have seen you set off. I have seen you arrive. The middle part is up to you.', 'Her tails are counting. There are nine, and she is counting slowly.', 'The sky is dark. Even I cannot read a dark sky.'],
    done: [
      ['Exactly as foretold. You stood a little to the left. It was very well done.'],
      ['Her reading had a mistake on page nine. I have sent her a note, and some flowers. I am not a monster.'],
      ['A new star above your keep, and I did not foresee it. Nothing has surprised me in years. I should like to stay where surprises happen. My banner is yours.'],
    ],
    pay: [1100, 1500],
    instead: 2600,
  }),
];
