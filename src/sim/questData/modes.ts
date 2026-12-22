// Quests for the game's modes (QUESTS-3, `docs/notes/quests-design.md` section 6): the daily (four). The voices are the old givers': the
// pedlar, the messenger and the notice board. Pure data (`../questData.ts` has the shapes).

import type { QuestDef } from '../questData';

const DAILY: readonly QuestDef[] = [
  {
    id: 'freshBreadAgain',
    title: 'Two Loaves',
    giver: 'pedlar',
    needs: { kind: 'any' },
    text: 'Clear the daily challenge on 2 days running',
    offer: [
      'There are two sisters with an oven, out past the daily road. The last oven for ten miles. They bake at night for the refugees, but they cannot take the bread down unless somebody clears the way. One loaf in each hand, they carry it, eighty loaves.',
      'Two days running, if you can. They tell me that the bread for the second day is for the ones who could not get to the front of the line on the first.',
    ],
    going: 'They are baking tonight. You can smell it from the bend in the road. I saw people standing there just to breathe.',
    done: ['Two days, and nobody went without. I helped to carry the last of it down. A boy asked me whether there would be more tomorrow, and I told him yes, before I had thought. So I am going to go and learn how to bake.'],
    goal: { kind: 'clearDaily', n: 1 }, // (FIX-RULES: a streak's goal is the amount a day, one daily; the days running are `streak`)
    streak: 2,
    reward: { crowns: 100 },
    mood: 'warm',
    stars: 1,
    length: 'long',
  },
  {
    id: 'bakersWeek',
    title: "Five Days' Bread",
    giver: 'gwen',
    needs: { kind: 'any' },
    text: 'Clear the daily challenge on 5 days',
    offer: ["Brigid the baker has flour for a week, and there are more to feed than she has ever fed. She can manage it if the wood gets in for the ovens. That comes by the daily road. She needs five days. She has burnt the shop's own shelves for the other two."],
    going: 'She has a tally chalked on the oven door, one stroke for each day that the wood came. She pats it as she goes by.',
    done: ['Five, and nobody in this keep has gone to bed hungry this week. I had not been able to say that since the spring. She fell asleep with her head on the kneading board, and I left her there. She wanted you to have this.'],
    goal: { kind: 'clearDaily', n: 5 },
    reward: { crowns: 220, tomes: { small: 1 } },
    mood: 'warm',
    stars: 2,
    length: 'long',
  },
  {
    id: 'threeStarsEveryTime',
    title: 'The Swift Road',
    giver: 'messenger',
    needs: { kind: 'armies', n: 3 },
    text: 'Clear 3 dailies, with the whole party never falling and every wave won in 90 seconds or less',
    offer: [
      'I run medicine on the daily road. It keeps for one day. If a fight holds me up for more than ninety seconds, somebody on my list will not get theirs. I know all of them by now.',
      'Three clear days, please, and somebody always on their feet, or there is no road at all.',
    ],
    going: 'I am right behind you with the bag. It is packed in snow. When it begins to drip, I will not say anything. I will just run.',
    done: ['Three days, every name. The last was a girl on the hill farm. She was sitting up when I came back past, and she waved at me. I have never been able to tick off the whole of that list before. The Crown sends its thanks. So do I. Mine are worth more, I think.'],
    goal: { kind: 'wavesWon', n: 30, mode: 'daily', noHeart: true, quick: 90 },
    goals: [{ kind: 'clearDaily', n: 3 }],
    steps: ['Win 30 daily waves, none over 90 seconds, the whole party never falling', 'Clear 3 dailies'],
    reward: { crowns: 600, chest: 'silver' },
    mood: 'heroic',
    stars: 4,
    length: 'long',
  },
  {
    id: 'hardBread',
    title: 'Ten Without a Fall',
    giver: 'notice',
    needs: { kind: 'tier', tier: 1 },
    text: 'Win all 10 waves of one daily with no hero falling',
    offer: [
      "ASKED OF ANYONE WHO CAN. Our children go up on the wall next week. They have been told that nobody comes through a whole day's fighting without losing someone.",
      'We should like them to see one that did. We will bring them to watch. The families of Stonebridge.',
    ],
    going: 'The notice has been signed by thirty people. Some of the ink has run.',
    done: ['From the families of Stonebridge: They watched it all, and they did not say anything on the way home. Then our youngest said, "They kept looking out for each other." They have been practising that, in the yard, looking out for each other. Thank you. It was what we wanted them to learn.'],
    goal: { kind: 'wavesWon', n: 10, mode: 'daily', flawless: true, noHeart: true },
    goals: [{ kind: 'clearDaily', n: 1 }],
    steps: ['Win 10 daily waves, no hero falling', 'Clear the daily'],
    oneRun: true,
    reward: { crowns: 520, tomes: { medium: 1 } },
    mood: 'solemn',
    stars: 4,
    length: 'short',
  },
];

export const MODES_QUESTS: readonly QuestDef[] = [...DAILY];
