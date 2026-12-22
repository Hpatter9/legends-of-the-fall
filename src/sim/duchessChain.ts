// DUCHESS-EIDOLON: "What the Goat Carries", the seventh chain (docs/design/duchess-eidolon.md; its words are docs/design/duchess-script.md, laid in here as
// written there). A secret until the six are bound, and given by no one: each part begins with a thing found in her hay, each older than the last. Data only, in
// the chains' own shape (`eidolonChainData.ts`), and in the game only while `SEVENTH` is on.

import type { BindingBeat, ChainDef, PieceDef } from './eidolonChainData';
import { say, tell, wide, type Scene } from './sceneKit';

const piece = (id: string, name: string, one: string, two: string, art: string): PieceDef => ({ id, name, lines: [one, two], art });
// (`art`: gear icons that stand in until the five things are painted: docs/notes/duchess-eidolon-art-prompts.md, `pieces.png`)
export const THE_RING = piece('goatRing', 'The Ring', 'A thin gold ring on grey thread. It weighs almost nothing.', 'Hold it for long, and you find that you are thinking of someone.', 'ironRing');
export const THE_SHOE = piece('goatShoe', 'The Shoe', 'A small brown shoe, scuffed at the toe. He dragged that foot when he was tired.', 'The lace is tied now.', 'bootsOfHaste');
export const THE_LETTER = piece('goatLetter', 'The Letter', 'Folded small, rained on, and never opened.', 'He is only late.', 'scholarScroll');
export const THE_SWORD = piece('goatSword', 'The Sword', "A plain soldier's hilt, and a strip of cloth from someone else's cloak.", 'It is very heavy, for so little steel.', 'relicShard');
export const THE_CROWN = piece('goatCrown', 'The Crown', 'Iron, five points, one of them bent. It was a cooking pot first.', 'The thyme in it is still green.', 'circlet');

/** The prologue as a scene, for the scene player; the page shows its card, or its film once there is one. */
const LIGHT_IN_THE_STABLE: Scene = {
  id: 'eid-duchess-prologue',
  title: 'What the Goat Carries',
  blurb: 'A light in the stable, that nobody has lit.',
  moment: { kind: 'eidolon', chain: 'duchess' },
  music: 'solemn',
  cast: { d: { role: 'duchess', x: 230, facing: 'left' } },
  shots: [
    { look: 'highlands', cam: wide(210, 200), fx: ['fadeIn'], caption: 'A light in the stable', lines: [tell('Before the keep, there was a hill. They carried their dead up it. A goat walked beside them.')] },
    { angle: 'wide', move: 'still', cam: wide(210, 200), lines: [tell('What they could not carry, they gave to her. She took it over the hill.'), tell('Then came the walls, and they forgot. A child gave her a name.')] },
    { angle: 'wide', move: 'still', cam: wide(210, 200), lines: [say('d', 'Mehh.')] },
  ],
};

/** The ceremony that is not one. The Summoner begins it, and it is not needed. */
const NOBODY_BOUND_HER: readonly BindingBeat[] = [
  { at: 0, beat: 'dark' },
  { at: 500, beat: 'pieces', who: 'summoner', text: 'The ring, the shoe, the letter, the sword, the crown.' },
  { at: 3000, beat: 'circle', who: 'summoner', text: 'There are words for this. I have said them six times.' },
  { at: 8000, beat: 'rise', who: 'summoner', text: 'I do not know what I would ask her for.' },
  { at: 14000, beat: 'line', who: 'eidolon', text: 'Mehh.' },
  { at: 17000, beat: 'name' },
  { at: 19000, beat: 'bound', who: 'narrator', text: 'Nobody bound her. She had been here all along.' },
];

export const DUCHESS_CHAIN: ChainDef = {
  id: 'duchess',
  eidolon: 'duchess',
  order: 7,
  title: 'What the Goat Carries',
  giver: { name: 'No one', title: 'A light in the stable', told: true },
  noGiver: true,
  opens: { kind: 'bound', eidolons: ['askel', 'nivra', 'aurelan', 'voltara', 'gorm', 'vaelkhar'] },
  opensWords: 'the other six Eidolons bound',
  trial: true,
  prologue: LIGHT_IN_THE_STABLE,
  binding: NOBODY_BOUND_HER,
  call: { title: 'A light in the stable', line: 'Nobody has lit it · tap to go and see' },
  parts: [
    {
      id: 'duchess1',
      title: 'The Ring',
      text: 'Win 5 army waves with a hero on the field who has already fallen in that run',
      goal: { kind: 'wavesWon', n: 5, mode: 'army', risen: true },
      found: ['Duchess has got up from her place in the straw, and she will not lie down in it again. In the hollow where she slept there is a ring, on a knot of grey thread. It is a plain one, and worn thin.'],
      whose: [
        'It belongs to the woman who trims the gate lamps. Her husband was on the east wall this autumn. She came to sit in the stable every night after that, and one night she tied the ring in the goat’s coat, and could not have told you why.',
        '“I slept,” she says. “It was the first time. I thought I had lost it, and I was too ashamed to say.”',
      ],
      begin: 'She has gone back to her lamps. She does the ones on the east wall first.',
      handIn: ['You held the ring out to her. She looked at it for some time, and then she closed your hand over it.', '“Let her keep it,” she said. “I know where it is now.”'],
      piece: THE_RING,
      reward: { chest: 'bronze' },
    },
    {
      id: 'duchess2',
      title: 'The Shoe',
      text: 'Clear an army with 5 lives or fewer left',
      hint: 'It is not won by the strong. Go out with fewer than five heroes, and come home.',
      goal: { kind: 'clearArmy', n: 1, livesMost: 5 },
      found: ['There is something else in the straw. It is a child’s shoe, for the left foot, with the lace undone. The leather has gone as hard as wood. No child in the keep has lost one.'],
      whose: [
        'The oldest woman in the keep asked to hold it. She was six in the fever winter, and her brother was four. Their father could not bury the shoes. He took them out to the stable one night, and when he came in again he was able to light the fire.',
        '“It was sixty years ago,” she says. “It was the same goat. I have told people that. They say that goats do not live so long.”',
      ],
      begin: 'That winter there were eleven people left who could stand. They carried water to the rest. She remembers the sound of the buckets.',
      handIn: ['She had it in her lap all the while that you were gone. She had tied the lace.', '“He never learned to do it,” she said. “I was going to show him.” Then she got up, by herself, and took it back across the yard to the goat.'],
      piece: THE_SHOE,
      reward: { chest: 'bronze' },
    },
    {
      id: 'duchess3',
      title: 'The Letter',
      text: 'Clear an army with the same hero on the field in every wave, and standing when its last boss falls',
      goal: { kind: 'clearArmy', n: 1, together: true },
      found: ['A letter, folded small and stained by rain. The wax has never been broken. It was deep in the hay, and the hay above it was dry and fresh, and had not been moved.'],
      whose: [
        'Nobody living knows the hand. But when you took it into the yard Duchess walked in front of you, out to the old well, and lay down beside the step there. The stone is worn in the middle. Someone sat on it for years.',
        'The keep’s book has one line. “A letter came for Annis Vane from the southern war. She would not open it. She said that until she did, he was only late.” It is a hundred and twenty years old.',
      ],
      begin: 'The snow has come early. There is none on the step by the well, or on the ground beside it, where a goat might lie.',
      handIn: ['You could have opened it. You had your thumb under the wax.', 'You put it back in the hay as you had found it. Duchess had been watching you. She laid her head down on her knees, and slept.'],
      piece: THE_LETTER,
      reward: { chest: 'bronze' },
    },
    {
      id: 'duchess4',
      title: 'The Sword',
      text: 'Win 3 army waves with only one hero of yours left standing',
      goal: { kind: 'wavesWon', n: 3, mode: 'army', lastOne: true },
      found: ['There is a sword-hilt in the straw tonight, with a hand’s length of blade. A strip of cloth is tied round the grip. It was not broken in a fight. The steel has been laid across a stone and stamped on.'],
      whose: [
        'The mark is the gate guard’s, and the oldest roll has him. “Captain Hale. On the night the pacts broke the great ones went from us, and the enemy came up the hill. He shut the gate. Forty of his own were still outside it.”',
        'If he had waited for them there would be no keep. Everyone told him so. He kept that gate for thirty years after, and he never carried a sword again.',
      ],
      begin: 'At night Duchess stands inside the north gate with her face to the wood. She stays there until someone comes and opens it.',
      handIn: [
        'They have found the place, under the turf outside the gate. There were forty. Someone had been laying a stone there for each of them, and had been doing it for a long time; the last few were set crooked, by an old man’s hands.',
        'The gate stood open until the morning. Nothing came in.',
      ],
      piece: THE_SWORD,
      reward: { chest: 'bronze' },
    },
    {
      id: 'duchess5',
      title: 'The Crown',
      text: 'Win army waves with 15 different heroes',
      goal: { kind: 'wavesWon', n: 15, mode: 'army' },
      roll: true,
      found: ['You had thought that there could be nothing left. The straw has been turned over so many times. But she has scraped down to the stone tonight, and under the oldest of it there is a crown. It is iron. Somebody beat it out of a cooking pot. There is a sprig of thyme in it, and it is green.'],
      whose: [
        'The Summoner has been through every book. It is older than all of them. She has set it down on the altar and sat back, and it is the hill that answers.',
        'Gorm: “I know that. I felt it put down.”',
        'Gorm: “I was only the hill. There was nothing on me. They used to carry their dead up, and a goat walked with them. When they could not go any further, they gave it to her.”',
        'Gorm: “Their grief. Whatever it was. She took it over the top. She came back without it.”',
        'The Summoner: “And the crown?”',
        'Gorm: “There was one who brought the living up. Two hundred, running. They made her that because they had to follow someone. She laid the first stone on me. She was so afraid.”',
        'Gorm: “She was not afraid to die. She was afraid that one day there would be no one to look after them. She could not carry that. So she took it off, and she put it on the goat.”',
        'Nobody looks round. Duchess is standing in the door.',
        'Gorm: “The rest of them forgot, when there were walls. She was asked, and she stayed.”',
        'The Summoner: “All this time. What is she?”',
        'Gorm: “I do not know. She was here when I came.”',
      ],
      begin: 'They are all asking to go out: the old ones, the new ones, the ones who never ask for anything. No one has told them why. They have seen her walking, and they have seen how slowly she goes.',
      handIn: [
        'She is at the north gate. The old road starts there, the one that goes up behind the keep, and no one has used it since the walls were built.',
        'She has carried it for six hundred years, and she has never been able to take it over. There was always somebody left to look after.',
        'The lamp woman was the first to come out and stand beside her.',
      ],
      piece: THE_CROWN,
      reward: { chest: 'bronze' },
    },
  ],
};

/* ------------------------------------------------------------------ the page's words, outside the chain's cards */

/** The six bows: after each binding, once: what the great one did when the goat walked in. Nobody says why. */
export const BOWS: Readonly<Record<string, string>> = {
  askel: 'He had not been still since he came. He lay down in front of the goat, and put his head on his paws.',
  nivra: 'The Wyrm laid her chin on the stones. She held her breath until the goat had gone by.',
  aurelan: 'Nobody could look at him. The goat did. The Lion closed his eyes, and bowed his head.',
  voltara: 'She had never once stood on the ground. She came down, and she knelt, and not a spark fell.',
  gorm: 'It took him a long time to bend so far. The goat waited for him.',
  vaelkhar: 'The Dragon King kneels to no one. He looked at the goat for a long while. Then he knelt.',
};
/** After the last of them. */
export const STABLE_LIGHT = 'That night there was a light in the stable, and nobody had lit it.';

/** The seventh place's heading and words, by how many of the six are bound, the things found (of five, once the chain is begun) and whether she has come. */
export function placeWords(bound: number, found: number | undefined, come: boolean): { head: string; words: string } {
  if (come) return { head: 'Duchess, the Burden-Bearer', words: 'She was here before the hill had a name. She has only come in to sit by the fire.' };
  if (found !== undefined) return { head: 'What the goat carries', words: found >= 5 ? 'She is standing at the north gate. She has been there since dusk.' : `${found} of 5 things found in the hay.` };
  if (bound >= 6) return { head: 'A seventh place', words: 'It smells of wild thyme here. None has grown on this hill since the walls were built.' };
  if (bound >= 4) return { head: 'A seventh place', words: 'Someone has left hay by the wall. The stones on that side are warm, as if an animal had been lying there.' };
  if (bound >= 2) return { head: 'A seventh place', words: 'The dust has been swept, and the hoof prints are back. They stop at the arch, as they did before.' };
  return { head: 'A seventh place', words: 'There are six in the old songs. There are seven places here. This one is bare, and there are hoof prints in the dust.' };
}
/** The Summoner, asked about it before the chain. */
export const SUMMONER_ON_IT = 'The books give six. I have counted the arches many times. I used to think that the masons had made a mistake.';

/** On the Old Road: the line over the board as each thing first happens. */
export const ROAD_WORDS = {
  out: 'She is walking. Stay with her.',
  struck: 'They are pulling it from her. Drive them back.',
  stopped: 'She has stopped. Stand round her.',
  on: 'She is up. Slowly, now.',
  half: 'You can still hear the bell. That is halfway.',
  boss: 'He is on the road above her. She has not turned aside.',
  top: 'There is thyme under your feet. This is the top.',
} as const;
/** The goal of the Old Road. */
export const OLD_ROAD_WORDS = 'Bring Duchess to the top of the hill';
/** If she falls: never her death. */
export const ROAD_LOST: readonly string[] = [
  'Her knees went, a little below the top. They carried her home, all of them together. It was the first time that anyone had carried her.',
  'In the morning she was at the gate again.',
];
/** And every time after the first. */
export const ROAD_LOST_AGAIN = 'They carried her home again. In the morning she was at the gate, waiting.';
/** What the loss card says of it, by how many times it has been lost, this one counted; and the line at the camp after, where the card has not said it. */
export const roadLost = (times: number): { card: string; camp?: string } => (times > 1 ? { card: ROAD_LOST_AGAIN } : { card: ROAD_LOST[0], camp: ROAD_LOST[1] });
/** The evening before, and the top: the trial's stories, told on the cards while the chains' films are off. */
export const EVENING_BEFORE: readonly string[] = [
  'Nobody had called them. They came out of every door in the keep, and each of them was carrying something.',
  'A cup. A glove. A drawing of a horse. Some had nothing to bring, and laid a hand on her neck.',
  '“I have never told anyone how many I sent out who did not come home,” said the ruler. “I know the number.”',
  'The ruler bent, and told the goat. It did not take long. She stood quite still for it.',
  '“She can hardly lift her head. We will walk in front.”',
  '“No. Beside her. That is what she did.”',
];
export const AT_THE_TOP: readonly string[] = [
  'She went over the top alone. They heard her bell a little way down the other side, and then they did not hear it.',
  'The bell.',
  'She came back up with nothing on her at all. She looked like a much younger goat. She walked past the heroes, and on down the road.',
  'She went to the dead. She stopped in front of the first of them, and put down her head.',
  '“...Us?”',
  '“How many are there?”',
  '“It does not matter. We are not in a hurry.”',
  'It took until noon. They walked beside her every time.',
];
