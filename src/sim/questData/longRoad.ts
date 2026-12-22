// LONG-ROAD 3 (docs/notes/long-road-3.md): the Long Road's papers for the quest board's pool, from the design (`docs/design/long-road.md`,
// "Ties"): reach a waystone; clear a stretch with three heroes its army is weak to; a stretch on its first try; and the road's bosses.
// Each needs the road open, and waits for the daily restock like any other paper. The voices are the old givers'. Pure data
// (`../questData.ts` has the shapes).

import type { QuestDef } from '../questData';

export const LONG_ROAD_QUESTS: readonly QuestDef[] = [
  {
    id: 'roadMilestone',
    title: 'The Next Waystone',
    giver: 'gwen',
    needs: { kind: 'mode', mode: 'road' },
    text: 'Reach a waystone on the Long Road',
    offer: [
      'There is a waystone at every tenth stage of the Long Road, and a lantern on top of each. They used to be lit. My grandmother could see four from the wall, and she said it was like knowing that there were neighbours.',
      'They have been dark since before I was born. Reach one and light it. I will be watching for it.',
    ],
    going: 'I go up on the wall every night, when I have finished. I look out along the road, and I count to four, out of habit.',
    done: ['I saw it. I was not certain at first, and I called the guard over, and he saw it too. One light, a long way out. Neither of us could think of anything to say. Take this for the oil.'],
    goal: { kind: 'roadStretch', n: 1 },
    reward: { crowns: 260 },
    mood: 'warm',
    stars: 2,
    length: 'short',
  },
  {
    id: 'roadKnowTheEnemy',
    title: 'Know Your Foe',
    giver: 'messenger',
    needs: { kind: 'all', of: [{ kind: 'mode', mode: 'road' }, { kind: 'armies', n: 3 }] },
    text: 'Clear a Long Road stretch with 3 heroes of a class its army is weak to fighting',
    offer: [
      'I carry the reports back from the Long Road, and I have read a good many of them. I should not. It is nearly always the same. They were brave, and they had brought the wrong people.',
      'Each army out there is weak to certain classes, and the war table shows which. Clear a stretch with three such heroes in the fight. I should like to carry a different report.',
    ],
    going: 'I have it here with the top line filled in. "The company was well chosen." I am leaving the rest until I hear.',
    done: ['I took it to the Crown myself, and I stood there while it was read. They are going to have it copied out for every captain. "The company was well chosen, and all of them came home." This came back with me for you.'],
    goal: { kind: 'roadStretch', n: 1, weak: 3 },
    reward: { crowns: 420, chest: 'silver' },
    mood: 'grim',
    stars: 3,
    length: 'short',
  },
  {
    id: 'roadFirstTry',
    title: 'Unbroken',
    giver: 'notice',
    needs: { kind: 'mode', mode: 'road' },
    text: 'Clear a Long Road stretch on its first try (the whole party never falling)',
    offer: [
      'TO ANY COMPANY ON THE LONG ROAD. Mine went down on the fourth stage, all of us at once. I was the only one who got up again. I have thought about it since, and I know what it was. We had stopped leaving anybody back.',
      'Clear one stretch, from end to end, and never let the whole party fall. If it can be done, I should like to know that it can. A soldier, once of the Ninth.',
    ],
    going: 'Below it, someone has listed four names, and written nothing else.',
    done: ['From the soldier: So it can be done. I am glad. I thought that I would be angry. I have gone back to the garrison, and asked them to let me teach the young ones about leaving somebody back. This is what we studied from. Theirs are the notes in the margin.'],
    goal: { kind: 'roadStretch', n: 1, noHeart: true },
    reward: { crowns: 480, tomes: { medium: 1 } },
    mood: 'heroic',
    stars: 2,
    length: 'short',
  },
  {
    id: 'roadBigOnes',
    title: 'Lords of the Long Road',
    giver: 'hunter',
    needs: { kind: 'mode', mode: 'road' },
    text: 'Fell 4 bosses on the Long Road (a mid-boss or a stretch’s last boss)',
    offer: [
      'The Long Road has its own lords. Two to a stretch. One in the middle, one at the end. They were road-wardens, I think, in the old days. They looked after travellers.',
      'It has been too long, and nobody relieved them. Four. Let them stop.',
    ],
    going: "I found an old warden's hut out there. There were two chairs, and a kettle. Everything put away tidily.",
    done: ['Four. I went along after you and piled up stones for them. One still had the badge on. It says "Safe passage". I put it on top. Here.'],
    goal: { kind: 'bossDown', n: 4, mode: 'road' },
    reward: { crowns: 380, chest: 'bronze' },
    mood: 'grim',
    stars: 2,
    length: 'long',
  },
];
