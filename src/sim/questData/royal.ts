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
      'By my word: the realm has grown used to hearing that the keep wins on the easy roads.',
      'I would have them hear something harder. Break an army on the Hard road, and I shall hang its banners in the great hall, where the ambassadors can see them while they eat.',
    ],
    going: 'The hall has a space on the wall. I look at it every morning.',
    done: ['The banners are up. The ambassador of the eastern march choked on a grape. By my word, you have earned this.'],
    goal: { kind: 'clearArmy', n: 1, tier: 1 },
    reward: { crowns: 600, chest: 'gold' },
    mood: 'heroic',
  },
  {
    id: 'royalFeast',
    title: 'By My Word: the Feast',
    giver: 'ruler',
    needs: { kind: 'tier', tier: 1 },
    after: 'royalBanners',
    text: 'Win 10 waves on Hard or harder',
    offer: [
      'The banners brought ambassadors, the ambassadors brought appetites, and now I am obliged to hold a feast.',
      'A feast needs a reason. Ten victories on the hard road, and I can raise a cup to each of them, and the ambassadors will go home and tell their masters to think again.',
    ],
    going: 'The cooks ask for a date. I tell them "after the tenth".',
    done: ['Ten cups raised. Eleven, in fact; one of the ambassadors was thirsty. The feast was a triumph and the tomes are from the royal library, which nobody reads.'],
    goal: { kind: 'wavesWon', n: 10, tier: 1 },
    reward: { crowns: 700, tomes: { medium: 2 } },
    mood: 'warm',
  },
  {
    id: 'royalTreasury',
    title: 'By My Word: the Leaky Treasury',
    giver: 'ruler',
    needs: { kind: 'armies', n: 4 },
    text: "The king casts 30 spells, across fights",
    offer: [
      'My treasurer informs me that my spells cost the realm money. Every meteor, a little less in the coffers.',
      'I have decided to prove him wrong by casting thirty and showing him the realm still stands. It is either that or have him thrown in the moat, and the moat is being cleaned.',
    ],
    going: 'He is following me with an abacus. Faster, please.',
    done: ['Thirty! The realm stands. The treasurer has resigned to write a pamphlet against me. It sells very well; I am buying copies. Here is your share of the profit.'],
    goal: { kind: 'spells', n: 30 },
    reward: { crowns: 550, stones: 3 },
    mood: 'petty',
  },
  {
    id: 'royalHeir',
    title: 'By My Word: the Heir',
    giver: 'ruler',
    needs: { kind: 'armies', n: 4 },
    text: 'A Royal hero is the MVP of 3 wins',
    offer: [
      'Those of the blood ride with you. I watch them more than I admit.',
      'One day one of them may sit where I sit. By my word, show me which, three times, the best of the field, and I shall know whom to teach the weight of this chair.',
    ],
    going: 'I am watching. I am trying not to look as if I am watching.',
    done: ['I have seen it. I shall not say which. But the young lancer Bataar asked to ride closer to the keep; I said yes. Here are his shards, and my thanks.'],
    goal: { kind: 'mvp', n: 3, by: { traits: ['royal'] } },
    reward: { crowns: 500, shards: { kind: 'lancer', n: 3 } },
    mood: 'sad',
  },
  {
    id: 'royalLastKeep',
    title: 'By My Word: the Last Keep',
    giver: 'ruler',
    needs: { kind: 'tier', tier: 2 },
    text: 'Win a boss wave on Legendary or harder',
    offer: [
      'When I was crowned, my old tutor said: a keep is not the stone. It is the people who will not let it fall.',
      'By my word: go to the Legendary road, where nobody sane goes, and bring down one of what waits there. Then let anyone say this keep is only stone.',
    ],
    going: 'I have written your names in the margin of the keep\'s chronicle. In pencil, for now.',
    done: ['In ink, now. All of you. The chronicle has a new chapter and the realm has a new song. By my word, the keep stands.'],
    goal: { kind: 'bossDown', n: 1, tier: 3 },
    reward: { crowns: 1200, chest: 'gold', stones: 6, keepsake: "A page of the keep's chronicle, in ink" },
    mood: 'heroic',
  },
];
