// The lost techniques (LOST-TECHNIQUES, docs/notes/lost-techniques.md; the design is in docs/notes/books-shop-gear-design.md, "The lost
// techniques"): four Legendary books that are never sold. Each is the end of a three-part chain on the tavern board, its last part a quest
// battle of its own (`../lostBattleData.ts`), and its hand-in pays the book (`Reward.book`). They are told in the `tale` slot, so the next part
// goes up as soon as the part before is handed in; a chain that needs a hero (or a calling) is only offered once the save owns one who could
// do it, and every part opens at hero level 30, where the ultimates do. Parts whose teller is a hero are told in that hero's own name and face
// (`QuestDef.hero`); the rest by "a lost page", the technique itself.
//
// - **The Ninefold Cut** (Manual; Kenji): fifteen clean waves, the Wildwood's old pilgrim road, and the empty dojo.
// - **The Old Hunger** (Bestiary; a hunter's word): forty beasts felled, five Wildwood waves with a monster hero, and the den (Vuk).
//
// Pure data. The books they pay are in `../bookData.ts`; the skills in `../kits/lost.ts`.

import type { Need, QuestDef } from '../questData';
import { READS } from '../bookData';

/** Every chain opens at hero level 30, where the ultimates do. */
const LV30: Need = { kind: 'level', n: 30 };

export const LOST_QUESTS: readonly QuestDef[] = [
  /* ------------------------------------------------------------ The Ninefold Cut (Manual) */
  {
    id: 'lostNineScroll',
    title: 'The Ninefold Cut, I: The Torn Scroll',
    giver: 'lost',
    hero: 'samurai',
    needs: { kind: 'all', of: [LV30, { kind: 'army', army: 'wildwood' }] },
    text: 'Win 15 waves with Kenji on the field and no hero falling',
    offer: [
      "I found half a scroll in a dead man's sleeve. He had come a long way to bring it to somebody, and he had nearly arrived. It shows a single cut, drawn nine times, and each drawing is a little different.",
      'My lord told me of it once. He said that it can be learned only by someone who has stopped losing people. I lost him. So I shall begin with that. Fifteen waves, and nobody falls.',
    ],
    going: 'I look at it before I sleep. I had thought that it was nine cuts. I think now that it is one, and that it takes nine people to stand behind it.',
    done: ['Everyone came home, every time. I held the scroll to the lamp, and on the back of it, very faint, was a road. The dead man had drawn it with his own blood. I would like to finish his journey for him.'],
    goal: { kind: 'wavesWon', n: 15, with: { heroes: ['samurai'] }, flawless: true },
    reward: { crowns: 600, stones: 3 },
    mood: 'mysterious',
  },
  {
    id: 'lostNineRoad',
    title: 'The Ninefold Cut, II: The Pilgrim Road',
    giver: 'lost',
    hero: 'samurai',
    needs: { kind: 'all', of: [LV30, { kind: 'army', army: 'wildwood' }] },
    after: 'lostNineScroll',
    text: 'Win 5 waves of the Wildwood with Kenji on the field',
    offer: [
      'The mark on the scroll belongs to the Bridge School. It has taught one cut for nine hundred years. Its hall stands at the end of the old pilgrim road, and the Wildwood has closed over that.',
      "The messenger wore the school's grey. He was sent out to find someone. I do not think that he was meant to bring a pupil. I think he was sent for help.",
    ],
    going: 'There are stones along this road, under the roots. Each is worn in the middle. Nine hundred years of people walking up here to learn how to be still.',
    done: ['I am at the gate. All of the doors are open. There is snow on the floor, and it has footprints in it, going back and forth, back and forth. Somebody is practising in there. They have not stopped since I came.'],
    goal: { kind: 'wavesWon', n: 5, army: 'wildwood', with: { heroes: ['samurai'] } },
    reward: { crowns: 700, stones: 3 },
    mood: 'eerie',
  },
  {
    id: 'lostNineDojo',
    title: 'The Ninefold Cut, III: The Empty Dojo',
    giver: 'lost',
    hero: 'samurai',
    needs: { kind: 'all', of: [LV30, { kind: 'army', army: 'wildwood' }] },
    after: 'lostNineRoad',
    text: 'Win the quest battle The Empty Dojo (Kenji must fight)',
    offer: [
      'They are dead. They died at their practice, all in one winter, and the master would not let the art die with them, and so none of them has been able to stop. That was why he sent the messenger. It was the last kind thing in him.',
      'Somebody must take the cut from his hand. Then he can put down the sword. I will not say that I am worthy of it. I am the one who came.',
    ],
    going: 'I have sat with them all night. They bow when they pass me. I have bowed each time.',
    done: ['He saw the cut before it landed, and he smiled. "There," he said. "That is all it ever was." They laid down their swords in a row, by height, the smallest first. I stayed to sweep the floor. The book was in his sleeve. I shall learn to deserve it.'],
    goal: { kind: 'battle', n: 1, battle: 'emptyDojo' },
    reward: { crowns: 1200, book: 'ninefoldCut', keepsake: 'A wooden practice sword, worn thin at the grip' },
    mood: 'solemn',
  },

  /* ------------------------------------------------------------ The Old Hunger (Bestiary) */
  {
    id: 'lostHungerPacks',
    title: 'The Old Hunger, I: A Hide, Scratched',
    giver: 'lost',
    needs: { kind: 'all', of: [LV30, { kind: 'army', army: 'beasts' }] },
    text: 'Fell 40 beasts of the Beast Packs',
    offer: [
      'A rolled hide has been left at the gate. No one saw who brought it. It is scored all over with the marks of claws, in rows, as neat as writing. It is writing, and an old hunter at the wall can read a little of it.',
      '"It is from the oldest one," he says at last. "She wants to know if there is anybody left who can hunt a pack and stop." Forty of the Beast Packs. Then stop.',
    ],
    going: 'The hide is on the table. Whenever a wolf howls, out there, the marks upon it look a little deeper.',
    done: ['You stopped. She will have seen that. In the morning the hide had unrolled by the width of a hand. There is a map on it, cut in claw strokes, and it goes north, to a place that the old hunter says he has heard of only in stories.'],
    goal: { kind: 'kills', n: 40, ofArmy: 'beasts' },
    reward: { crowns: 700, stones: 3 },
    mood: 'eerie',
  },
  {
    id: 'lostHungerWood',
    title: 'The Old Hunger, II: Under the Wildwood',
    giver: 'lost',
    needs: { kind: 'all', of: [LV30, { kind: 'army', army: 'beasts' }] },
    after: 'lostHungerPacks',
    text: 'Win 5 Wildwood waves with a monster hero on the field',
    offer: [
      'Beside the map there is a second line. The old hunter reads it aloud, slowly: "Do not come to me with people who are ashamed of you."',
      'The way north goes under the Wildwood. Walk it with one of the monsters of your company at your side, in front, where everyone can see them. She will be watching from somewhere.',
    ],
    going: 'There are tracks beside yours at dawn, very large, and quite unhurried. They keep pace with you, and they come no closer.',
    done: ['On the last night she was there, across the fire: a shape, and two old eyes. She looked at the one beside you, and at your hand on their shoulder. Then she got up and went on ahead, and she left the trail plain in the snow.'],
    goal: { kind: 'wavesWon', n: 5, army: 'wildwood', with: { heroes: READS.bestiary } },
    reward: { crowns: 800, stones: 3 },
    mood: 'mysterious',
  },
  {
    id: 'lostHungerDen',
    title: 'The Old Hunger, III: The Den in the Snow',
    giver: 'lost',
    hero: 'werewolf',
    needs: { kind: 'all', of: [LV30, { kind: 'army', army: 'beasts' }] },
    after: 'lostHungerWood',
    text: 'Win the quest battle The Den in the Snow (Vuk must fight)',
    offer: [
      'I locked myself in a barn, the first time. The second time I broke the door. I have thought ever since that the hunger was mine. It is hers. She was the first of us, and all of us have been dreaming her dream.',
      'She is dying under the snow, and she cannot, until somebody takes it from her who will not run. I have run from it for years. Come with me. I do not want to be alone when I stop.',
    ],
    going: 'I can smell her from here. Snow, and milk, and very old fur. I had thought that I would be afraid. I feel as if I were late home.',
    done: ['She put her head on my knees. She was so light. She showed me what it is for: it was never for killing, she was only trying to feed them all through one long winter. Then she slept. I am not hungry. I do not know what to say. I am not hungry.'],
    goal: { kind: 'battle', n: 1, battle: 'snowDen' },
    reward: { crowns: 1400, book: 'oldHunger', keepsake: 'A tuft of white fur that never melts' },
    mood: 'sad',
  },
];
