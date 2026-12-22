// Duchess the goat's quests (once she has been met): she only bleats, and what has
// happened is told plainly beside her (voices: `docs/design/voice.md`). Her broken horn and the red horns run one into the other. Pure data (`../questData.ts` has the shapes).

import type { QuestDef } from '../questData';

export const DUCHESS_QUESTS: readonly QuestDef[] = [
  {
    id: 'duchessHatEmergency',
    title: 'The Broken Horn',
    giver: 'duchess',
    needs: { kind: 'duchess' },
    text: 'Beat the Orc Warlord',
    offer: [
      "The Orc Warlord's raiders came over the stable wall by night, for the horses. Duchess stood in the doorway in front of the stable boy until the guard came. It cost her the tip of one horn.",
      'The Warlord has sworn that he will have the boy, the horses and the goat. He has come back twice. Beat him three times, and his own chiefs will stop following him here.',
    ],
    going: 'The boy has rubbed oil into the broken horn. Duchess still sleeps across the stable door.',
    done: [
      'The third time, his chiefs left him on the field. The stable boy hung the helmet over the door, and Duchess lay down in the straw behind it. She had not slept properly for a week.',
    ],
    goal: { kind: 'bossDown', n: 1, boss: ['orcWarlord'] },
    reward: { crowns: 150, stones: 2, keepsake: "The Orc Warlord's helmet, from over the stable door" },
    mood: 'heroic',
  },
  {
    id: 'duchessSecondHat',
    title: 'The Red Horns',
    giver: 'duchess',
    needs: { kind: 'duchess' },
    after: 'duchessHatEmergency',
    text: 'Beat the Oni King',
    offer: [
      'On nights when the Night Parade passes, the Oni King blows through his own red horns, and every beast that hears it gets up and walks towards him. The herds have started to go. Duchess stands in the gate and turns them back.',
      'She cannot do it for ever. Fell him twice, since he rises again with the next moon. Bring everyone home: he gives the drums to those who fall.',
    ],
    going: 'They were moving again last night. Duchess held the gate until sunrise, and there was blood on her forehead.',
    done: [
      'The night is quiet, and the herds are lying down. The horns hang in the stable, with wool packed into them so that no wind can sound them. The shepherds took up a collection. They say that it is from the flock.',
    ],
    goal: { kind: 'bossDown', n: 1, boss: ['oniKing'] },
    reward: { crowns: 500, chest: 'gold', keepsake: "The Oni King's horns, packed with wool" },
    mood: 'eerie',
  },
  {
    id: 'duchessMenu',
    title: "Four Days' Fodder",
    giver: 'duchess',
    needs: { kind: 'duchess' },
    text: 'Clear 2 daily challenges',
    offer: [
      'The infirmary has nine children in it and no cow. They live on what Duchess gives, and she has had nothing but old straw since the road was cut.',
      'Fresh hay comes in by the daily road, when someone clears it. Four days running would bring her back to strength.',
    ],
    going: 'A cart came through this morning. Duchess ate, and then she went straight up to the infirmary door.',
    done: [
      'Four carts in four days. The children have had milk each morning, and two of them are out in the yard. They have put a wreath of clover on Duchess. She has not eaten it.',
    ],
    goal: { kind: 'clearDaily', n: 2 },
    reward: { crowns: 120, stones: 3 },
    mood: 'warm',
  },
  {
    id: 'duchessFriend',
    title: 'The Wolves at the Gate',
    giver: 'duchess',
    needs: { kind: 'all', of: [{ kind: 'duchess' }, { kind: 'spell', id: 'wolves' }] },
    text: 'The king casts Call the Wolves 3 times',
    offer: [
      'Nobody has ever seen another goat like Duchess. The old shepherds say that there was a herd once, and that the wolves had it. When the king calls the pack, she walks out alone and stands between it and the kids.',
      'Call the Wolves often, says the old shepherd, fifteen times or so. Let her see what it is that they go after, and what they let alone. Then she might rest.',
    ],
    going: 'The pack passed within a yard of Duchess today. She did not run. She has never run.',
    done: [
      'This morning a grey wolf was asleep against the stable wall, and Duchess was lying on the other side of it, back to back, with only the boards between them. She had left the door open.',
    ],
    goal: { kind: 'spells', n: 3, spells: ['wolves'] },
    reward: { crowns: 200, ores: [{ trait: 'beast', n: 2 }], keepsake: "A tuft of grey fur, from Duchess's straw" },
    mood: 'warm',
  },
];
