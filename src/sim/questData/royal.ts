// The ruler's Royal charges (one a week): bigger, slower quests in the ruler's own voice ("By my word: ..."), from the throne the
// player chose (the page puts in the chosen ruler's name and face, and turns "the king" into "the queen" where it should). Two run on
// one from the other (the Banners, then the Feast). Pure data (`../questData.ts` has the shapes).

import type { QuestDef } from '../questData';

export const ROYAL_QUESTS: readonly QuestDef[] = [
  {
    id: 'royalBanners',
    title: 'By My Word: the Banners',
    giver: 'ruler',
    needs: { kind: 'armies', n: 3 },
    text: 'Clear any army on Hard or harder',
    offer: [
      'By my word, I will not have it said that we win only where it is easy. The great armies send their second sons down the low roads, and laugh at us when we celebrate.',
      'Break two whole armies on the Hard road. I want their own banners in my hall, so that every soul who eats there knows it can be done.',
    ],
    going: 'There are two bare hooks on the wall of the hall. The garrison look at them, and then they look at me.',
    done: ['They are hung. An old man came in and stood under the second one all through supper. It was the banner that burned his town. He asked me if he might touch it, and I held the ladder.'],
    goal: { kind: 'clearArmy', n: 1, tier: 1 },
    reward: { crowns: 600, chest: 'gold' },
    mood: 'solemn',
  },
  {
    id: 'royalFeast',
    title: 'By My Word: the Feast',
    giver: 'ruler',
    needs: { kind: 'tier', tier: 1 },
    after: 'royalBanners',
    text: 'Win 10 waves on Hard or harder',
    offer: [
      'I have asked these people for everything, for years, and given them thin soup and a wall to stand on. I want to give them one night.',
      'But I will not light the hall while the Elite armies can see our windows. Win me thirty waves out there and drive them back past the ridge. Then I will open the cellars.',
    ],
    going: 'The cooks have carried out every table in the keep, and set them end to end. I carried one myself.',
    done: ['Six hundred people, and nobody on the wall for one hour. I have never heard this hall so loud. There was a place laid for each of the dead, and people sat down beside them and talked. These books are from my own shelf.'],
    goal: { kind: 'wavesWon', n: 10, tier: 1 },
    reward: { crowns: 700, tomes: { medium: 2 } },
    mood: 'warm',
  },
  {
    id: 'royalTreasury',
    title: 'By My Word: the Price of a Spell',
    giver: 'ruler',
    needs: { kind: 'armies', n: 4 },
    text: "The king casts 30 spells, across fights",
    offer: [
      'My physician has told my captains that each spell I cast takes something out of me. It is true. Now they have begun to fight on without calling for it, and last week two men died to spare me.',
      'I will not have it. By my word, call on me. A hundred times, on the Hard roads, where it is needed. I will decide what I can bear.',
    ],
    going: 'I felt that last one in my teeth. Good. Call again.',
    done: ['A hundred. I am tired, and I have some grey hair that I did not have, and there are people walking about my yard who would be under it. My physician has nothing further to say. Here is what I had put aside for my tomb.'],
    goal: { kind: 'spells', n: 30 },
    reward: { crowns: 550, stones: 3 },
    mood: 'grim',
  },
  {
    id: 'royalHeir',
    title: 'By My Word: the Heir',
    giver: 'ruler',
    needs: { kind: 'armies', n: 4 },
    text: 'A Royal hero is the MVP of 3 wins',
    offer: [
      'If I fall on that wall, somebody must take this chair before my body is cold, or the keep falls with me. I have told no one that I think of it. I am telling you.',
      'Some of those who ride with you are of royal blood. Show me what they are on the Hard road: the best of the field eight times over, and two great enemies brought down with one of them in the line.',
    ],
    going: 'I watch from the tower, where they cannot see me. I do not want them to fight for my sake.',
    done: ['I have written a name and sealed it. I pray that nobody will need to open it for forty years. The young lancer Bataar asked me if he might ride nearer to the keep. I think that he had guessed. I told him yes.'],
    goal: { kind: 'mvp', n: 3, by: { traits: ['royal'] } },
    reward: { crowns: 500, shards: { kind: 'lancer', n: 3 } },
    mood: 'solemn',
  },
  {
    id: 'royalLastKeep',
    title: 'By My Word: the Last Keep',
    giver: 'ruler',
    needs: { kind: 'tier', tier: 2 },
    text: 'Win a boss wave on Legendary or harder',
    offer: [
      'The scholars tell me there were nineteen keeps when this war began. I have the names on a sheet of paper. Eighteen of them are crossed out.',
      'By my word, ours will not be. Go up the Legendary road and fell two of those who crossed them out. Bring everyone home. A keep is not its stones, and I have nothing to spare but stones.',
    ],
    going: 'I took out the sheet of paper tonight. I have put my pen away in another room.',
    done: ['I wrote beside our name tonight, instead of through it. I wrote yours, all of you, down the whole margin, in ink. It will be the first thing that anyone reads.'],
    goal: { kind: 'bossDown', n: 1, tier: 3 },
    reward: { crowns: 1200, chest: 'gold', stones: 6, keepsake: "A page of the keep's chronicle, with every hero's name on it" },
    mood: 'heroic',
  },
];
