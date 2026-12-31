// KEEP-EVE (docs/notes/the-fall.md, "Their own keep"; the owner, of the first army's film and fight coming straight after the choosing: "i dont want
// that", and their pick of what comes between: "Short talk, then your camp"): the player's ruler and the three just called, on the evening after the other
// keep fell. It says why they stand here and who is below the wall; then the camp, and nothing marches until the player says so. Like the Fall's talk it is
// not in the Scenes list, and it plays whatever the Cinematics setting says. Pure data: no Pixi, no DOM.

import { heroName } from './heroNames';
import { say, shoot, tell, wide, type Scene } from './sceneKit';

/** What each of the nine a new save may call says in the hall: a line of their own. (Karim stood in the other keep's last battle, and was the last up.) */
export const KEEP_EVE_LINES: Readonly<Record<string, string>> = {
  paladin: 'I was at the other gate when it fell. I will be at this one when it holds.',
  minotaur: 'I have had my fill of walls. Let me stand outside yours.',
  knight: 'I kept this gate through one siege. I am not too old for another.',
  mercenary: 'I was sold to a war at twelve. This one I chose.',
  beastmaster: 'The pack would not lie down last night. They could smell the smoke.',
  banneret: 'Give me the standard. People will stand where they can see it.',
  cleric: 'The wounded came in at dawn. I have kept the lantern lit for them.',
  ranger: 'I walked the north road before first light. It was black with tracks.',
  inquisitor: 'I have weighed what was done at that keep. Someone will answer for it.',
};

/** The talk, for the three called (an older pack's hero has no line and only stands there). */
export function keepEve(party: readonly string[]): Scene {
  const three = party.slice(0, 3);
  const at = [250, 200, 150];
  return {
    id: 'keepEve',
    title: 'The Last Keep',
    blurb: 'The evening after the other keep fell, and the first three to answer.',
    moment: { kind: 'theFall' },
    music: 'solemn',
    place: 'lastKeep',
    cast: {
      king: { role: 'unit:standKing', x: 350, facing: 'left', scale: 1.2, hidden: true },
      ...Object.fromEntries(three.map((h, i) => [h, { role: `unit:${h}` as const, x: at[i], facing: 'right' as const, name: heroName(h), hidden: true }])),
    },
    shots: [
      {
        look: 'graveyard',
        place: 'lastKeep',
        cam: wide(300, 195),
        to: wide(300, 220),
        weather: 'none',
        fx: ['fadeIn'],
        ...shoot('wide', undefined, 'pan'),
        title: { over: 'The next evening', name: 'The Last Keep' },
        lines: [tell('The fires in the west have burned out. Now one keep still stands.')],
      },
      {
        place: 'throneHall',
        cam: wide(250, 215),
        weather: 'none',
        ...shoot('wide', undefined, 'still', 'dissolve'),
        acts: [{ who: 'king', enter: 350, from: 430 }, ...three.map((h, i) => ({ who: h, enter: at[i], from: 95 - i * 35 }))],
        lines: [
          say('king', 'They held the night so that we could have this day. We will not waste it.'),
          ...three.filter((h) => KEEP_EVE_LINES[h]).map((h) => say(h, KEEP_EVE_LINES[h])),
          say('king', 'There are orcs camped below our wall. They saw one keep fall, and they want the other.'),
          say('king', 'Rest by the fire. We march when I give the word.'),
        ],
      },
    ],
  };
}
