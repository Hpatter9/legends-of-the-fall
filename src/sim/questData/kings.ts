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
    names: ['The Promise in the Graveyard', 'The Counter of Bones', 'Paid in Full'],
    offers: [
      ['The dead took me on the night my own keep fell. You broke the Undead Legion, and so I may speak to you. Six hundred men died to raise your walls. They were promised rest in blessed ground. They were put in a ditch.', 'They have got up to ask for what they were promised. I gave my own word for it, long ago, and I have worn this gold ever since as a reminder. Meet them at the old graveyard.'],
      ['There is one in your vaults who counts the bones of the six hundred, over and over. He keeps them from lying down until his count is right. It will never be right. I took one of them out myself, for burial.', 'Break him. It is dark down there. I will hold the lamp.'],
      ['One is left: the captain who gave the order for the ditch. He has made himself lord of the men he cheated, and he will not let them go, because then he would have to follow them.', 'Come at midnight. After two hundred years, I should like to be able to look at them.'],
    ],
    going: ['They are standing among the stones, waiting to be answered. I know many of them by name.', 'I can hear him through the floor. He has reached five hundred and ninety-nine. He always stops there.', 'The ground is dug and blessed, and it is wide enough. There is only him to deal with.'],
    done: [
      ['They have gone back for tonight. You did not laugh at them, and you did not run. It is more than anybody has given them since they died.'],
      ['He has stopped. I put the last of them beside the others, and I told them: six hundred. All of you. I felt the whole vault let go.'],
      ['It is done. They are in the ground that they were promised. The gold has begun to come off my hands. I have no debts left, and I find that I would like to have something to live for. My banner is yours.'],
    ],
    pay: [300, 450],
    instead: 900,
  }),
  ...kingQuest({
    king: 'frost_witch',
    giver: 'kWitch',
    army: 'wildwood',
    title: 'The Book of Winter',
    ids: ['kqWitch1', 'kqWitch2', 'kqWitch3'],
    battles: ['kbWitchMargins', 'kbWitchFootnote', 'kbWitchWinter'],
    names: ['The Names of the Wood', 'The Spirit in the Swamp', 'The Last Page'],
    offers: [
      ['A winter is coming that will not end, and I have spent my life learning how to hold it. It can be bound, but only with the true names of the oldest things that live. I have written them in a book.', 'The Wildwood has found out. It wants its names back, and I need three nights more. Stand between us.'],
      ['I took one name without asking. It was a small spirit, alone in a swamp, and I told myself that it would not matter. Now it cannot remember who it is, and it is killing whatever comes near.', 'I must give it back, and it will not let me come close. Hold it still for me. Please.'],
      ['The oldest of them is coming, whose name is on the last page. If it takes the book, winter has us all. If I keep the book, the wood will die of it.', 'I have thought of a third way. I will need time to write it down, and it will not give me any.'],
    ],
    going: ['The trees have moved in the night. They are all leaning this way.', 'I hear it calling out down there. It is trying one name after another, and none of them fit.', 'My ink is freezing. I am warming it in my hands. Be quick, if you can.'],
    done: [
      ['Three nights. I wrote until I could not feel the pen. Thank you. There is a thing I must tell you, about one of the names.'],
      ['I read it its name, and it stopped, and it looked down at its own hands. I shall not take another. There has to be a different way to do this.'],
      ['I wrote my own name on the last page. It is a long one, and it held. The rest are theirs again. Winter is bound to me now, and I must live where I can be of use. My banner is yours. May I have a room that faces north?'],
    ],
    pay: [500, 700],
    instead: 1300,
  }),
  ...kingQuest({
    king: 'rose_duchess',
    giver: 'kRose',
    army: 'labyrinth',
    title: 'The Rose in the Labyrinth',
    ids: ['kqRose1', 'kqRose2', 'kqRose3'],
    battles: ['kbRoseInvitation', 'kbRoseThorns', 'kbRoseCentre'],
    names: ['A Letter in Red', 'The Stone Garden', 'The Heart of the Maze'],
    offers: [
      ['A letter, sealed in red wax. "The Labyrinth took my whole court, forty people, to make me come for them. So I came. I walked in with a rose for every one of them, and I have left one at each turning."', '"I have been here a year, and I think that you may be the first who could follow them. Do not trust me too quickly. I have lied to better people than you. I am not lying now."'],
      ['"You have come as far as the garden. Those are not roses. She turns them to stone, and she sets them out in beds, by height. They are my people. She has let me walk among them each evening, to see what I would do."', '"I have smiled at her for a year. I should very much like to stop."'],
      ['"They are waking, and he knows it. He keeps the centre, and he has kept me there, at his table, in a chair with my name on it. He wants one guest who will never leave."', '"I have told him that you are coming. I wanted to see his face. Hurry, please. I may have gone too far."'],
    ],
    going: ['"I can hear you, two walls away. You turned left. It was right. Look for the rose."', '"She is cutting back the ivy tonight. She does that when she is about to add someone."', '"He has moved my chair nearer to his. I still have one of the thorns."'],
    done: [
      ['"You found the first of them. I had stopped believing that anybody would. There are thirty-nine more, and then there is me."'],
      ['"One of them has turned red. That is Lisette. She is eleven. She has taken my hand, and she will not let go of it, and I am writing this with the other."'],
      ['"Forty, and I have counted them twice. I used to collect people, because it was useful to have them. You came for people you had never met. I would like to learn how that is done. My banner is yours, and it is an honest offer. It is my first."'],
    ],
    pay: [650, 900],
    instead: 1600,
  }),
  ...kingQuest({
    king: 'storm_corsair',
    giver: 'kCorsair',
    army: 'ogres',
    title: 'The Captain and the Clans',
    ids: ['kqCorsair1', 'kqCorsair2', 'kqCorsair3'],
    battles: ['kbCorsairToss', 'kbCorsairDouble', 'kbCorsairCoin'],
    names: ['The Pens on the Moor', "The Shaman's Price", 'The Lucky Coin'],
    offers: [
      ['The Ogre Clans have my crew. Thirty-one of them. We were wrecked on this coast in the spring, and I was the only one who washed up on the right side of the headland. That is all the luck there was in it.', 'You have beaten the clans once. Half of my people are in pens up on the moor. I will be in front. I only need somebody behind me.'],
      ['Fifteen are out. Their shaman has moved the rest up into the snow, and he has sent me a price: one of my crew for each day that I stay away, or all of them if I come.', 'So I am coming. He thinks that I will come alone. I generally do.'],
      ['Six left, and their chief has them. He says that he will stake them against my ship: one fight, his whole clan, tonight. The ship is a wreck on a sandbank. He does not know that.', 'My mate gave me a coin on the night we struck. She said, "You can give it back to me." I mean to.'],
    ],
    going: ['I can see the fires from here, and I can see people moving in front of them. I have counted fifteen. I keep counting.', 'It has not stopped snowing up there. They had no coats, when we were wrecked. It was a warm night.', 'The storm is coming in off the sea. Good. They never could stand thunder, and I was born in it.'],
    done: [
      ['Fifteen. They are on your walls already, asking what needs doing. I told them to sit down. They will not sit down.'],
      ['Ten more, and not one dead. My carpenter will lose some toes. He thanked me for coming, and I had to go and stand outside for a minute.'],
      ['Thirty-one. I gave her back the coin, and she looked at it, and threw it to me again. "In case," she said. I have no ship, and a crew that will not leave, and I have never been so well off. My banner is yours. Tell us where to stand.'],
    ],
    pay: [800, 1100],
    instead: 2000,
  }),
  ...kingQuest({
    king: 'moon_oracle',
    giver: 'kOracle',
    army: 'yokai',
    title: 'The Unwritten Night',
    ids: ['kqOracle1', 'kqOracle2', 'kqOracle3'],
    battles: ['kbOracleForetold', 'kbOracleTails', 'kbOracleStars'],
    names: ['Foretold', 'The Other Reader', 'Written in the Stars'],
    offers: [
      ['Since I was a child I have dreamed one dream, and in it your keep burns. Every night, for thirty years. I know which window goes first. I came to tell you, and to be with you when it did.', 'But first there is a fight at a shrine, and you are in it. I have seen that too. In the dream, you lose. I have come early this time, to stand where I never stood.'],
      ['You won. I have never once been wrong before. I sat on the shrine step until it was light, and I could not stop shaking.', 'There is another who reads the stars, a fox, and she has been sending me that dream. She feeds upon the ones who give up. She is in the foxfire wood. I would like to ask her why.'],
      ['The dream is gone. I closed my eyes last night, and there was nothing there. Then something moved in it. It walks at the head of the Night Parade, and no star has ever shown it, and it is coming for your keep.', 'I cannot tell you how this ends. I have never had to say that to anybody. I am sorry. I am so frightened, and I will be there.'],
    ],
    going: ['It is a clear night. In the dream there was cloud. I am holding on to that.', 'I can see her lights between the trees. She is showing me the window again. I am not looking.', 'There are no stars over the shrine. I am standing in the dark, like everybody else. How do you all bear it?'],
    done: [
      ['You were standing just where I had seen you fall, and you did not fall. I do not know what that means. I should like to find out.'],
      ['She told me that they had all believed her, every reader before me. They lay down and waited for it. I am the first who came to argue. I said that I had been brought.'],
      ['There is a new star over your keep. I did not foresee it. I slept last night, and I dreamed about bread. I would like to stay here, if I may, and see what happens. My banner is yours.'],
    ],
    pay: [1100, 1500],
    instead: 2600,
  }),
];
