// Quests for the game's modes (QUESTS-3, `docs/notes/quests-design.md` section 6): the daily (four). The voices are the old givers': the
// pedlar, the messenger and the notice board. Pure data (`../questData.ts` has the shapes).

import type { QuestDef } from '../questData';

const DAILY: readonly QuestDef[] = [
  {
    id: 'freshBreadAgain',
    title: 'Fresh Bread Again',
    giver: 'pedlar',
    needs: { kind: 'any' },
    text: 'Clear the daily challenge on 2 days running',
    offer: ["Bread! Fresh bread! And this time it's actually fresh. Two days running, the road cleared for the day's loaf, and I'll prove it.", 'I bake nothing myself, of course. I have a cousin. She has an oven and a grudge.'],
    going: 'Day one is baked. Day two is rising. Do not miss the second, it falls flat.',
    done: ['Two days running, two loaves out of the oven, two fewer complaints from the cousin. The bread was fresh. I am as shocked as you.'],
    goal: { kind: 'clearDaily', n: 1 }, // (FIX-RULES: a streak's goal is the amount a day, one daily; the days running are `streak`)
    streak: 2,
    reward: { crowns: 100 },
    mood: 'funny',
    stars: 1,
    length: 'long',
  },
  {
    id: 'bakersWeek',
    title: "The Baker's Week",
    giver: 'gwen',
    needs: { kind: 'any' },
    text: 'Clear the daily challenge on 5 days',
    offer: ["The baker down the lane keeps a week-chart for her regulars: five days out of seven and the loaf's on the house. I told her you'd take the week.", 'You may skip two days. She is not a monster. She is only particular about crumb.'],
    going: 'The baker has ticked the chart for every day you came. Five of seven, remember.',
    done: ['Five of seven! The baker has pinned your name to the chart. In ink. She has never inked anyone.', 'Your loaf, and a purse. Do not tell the others about the ink.'],
    goal: { kind: 'clearDaily', n: 5 },
    reward: { crowns: 220, tomes: { small: 1 } },
    mood: 'warm',
    stars: 2,
    length: 'long',
  },
  {
    id: 'threeStarsEveryTime',
    title: 'Three Stars Every Time',
    giver: 'messenger',
    needs: { kind: 'armies', n: 3 },
    text: 'Clear 3 dailies, with the whole party never falling and every wave won in 90 seconds or less',
    offer: [
      'The Crown has a rating for its daily bread now: three stars if you are quick, three if you are clean, three if you are both. It is a very particular Crown.',
      'Three dailies, the party never all down, every wave inside ninety seconds. The messenger service will carry your name to the palace on a velvet cushion. Possibly a small one.',
    ],
    going: 'No falling in a heap and no dawdling. Three dailies. I am timing you with a very large watch.',
    done: ['Three dailies, all of them quick and all of them clean! The palace has run out of velvet. They are using a tea-towel.', 'Your fee. The Crown sends its compliments, and a request for you to do it all again. I will tell them you have a schedule.'],
    goal: { kind: 'wavesWon', n: 30, mode: 'daily', noHeart: true, quick: 90 },
    goals: [{ kind: 'clearDaily', n: 3 }],
    steps: ['Win 30 daily waves, none over 90 seconds, the whole party never falling', 'Clear 3 dailies'],
    reward: { crowns: 600, chest: 'silver' },
    mood: 'petty',
    stars: 4,
    length: 'long',
  },
  {
    id: 'hardBread',
    title: 'The Hard Bread',
    giver: 'notice',
    needs: { kind: 'tier', tier: 1 },
    text: 'Win all 10 waves of one daily with no hero falling',
    offer: ['HARD BREAD, ten loaves a day. Baked in one sitting, by the one baker, with none dropped and none burnt. Test of skill, patience and crust. Apply at the oven.'],
    going: 'Ten loaves, none dropped, none burnt. The oven is hot. The notice is not forgiving.',
    done: ['Ten loaves and nothing dropped. The oven has been turned off for the first time in a fortnight. The notice has been signed, in flour.'],
    goal: { kind: 'wavesWon', n: 10, mode: 'daily', flawless: true, noHeart: true },
    goals: [{ kind: 'clearDaily', n: 1 }],
    steps: ['Win 10 daily waves, no hero falling', 'Clear the daily'],
    oneRun: true,
    reward: { crowns: 520, tomes: { medium: 1 } },
    mood: 'petty',
    stars: 4,
    length: 'short',
  },
];

export const MODES_QUESTS: readonly QuestDef[] = [...DAILY];
