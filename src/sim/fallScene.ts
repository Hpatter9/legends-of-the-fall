// FALL-EVE (docs/notes/the-fall.md, "The night before it"; the owner: "there should be a little more preamble ... a short dialogue between the king
// and his elite troop"): the talk in the hall that a new game's first fight opens on, so that a player knows who these people are, what is at the
// gate and why they stand. It is part of the Fall and not one of the Scenes list's: it plays before its first wave each time the Fall does, whatever
// the Cinematics setting says (as a quest battle's story does). Its king and its four are the Fall's own, whoever the player
// rules as or has in the party. Pure data: no Pixi, no DOM.

import { say, shoot, tell, wide, type Scene } from './sceneKit';
import { FALL_KING, FALL_PARTY } from './theFall';

export const FALL_EVE: Scene = {
  id: 'fallEve',
  title: 'The Other Keep',
  blurb: 'A king and the last four of his guard, on the night the dead reach their gate.',
  moment: { kind: 'theFall' },
  music: 'solemn',
  place: 'throneHall',
  out: 'smash',
  cast: {
    king: { role: 'unit:standKing', x: 350, facing: 'left', scale: 1.2, ruler: FALL_KING, name: 'The king', hidden: true },
    karim: { role: `unit:${FALL_PARTY[0]}`, x: 268, facing: 'right', name: 'Karim', hidden: true },
    kenji: { role: `unit:${FALL_PARTY[1]}`, x: 226, facing: 'right', name: 'Kenji', hidden: true },
    malia: { role: `unit:${FALL_PARTY[2]}`, x: 184, facing: 'right', name: 'Malia', hidden: true },
    gabriela: { role: `unit:${FALL_PARTY[3]}`, x: 142, facing: 'right', name: 'Gabriela', hidden: true },
  },
  shots: [
    {
      look: 'graveyard',
      place: 'lastKeep',
      cam: wide(300, 195),
      to: wide(300, 220),
      fx: ['fadeIn', 'darken'],
      weather: 'rain',
      ...shoot('wide', undefined, 'pan'),
      title: { over: 'Before the siege', name: 'The Other Keep' },
      lines: [tell('Nine armies had taken the realm. Only two keeps still stood.'), { ...tell('The dead reached this one first.'), beat: 0.6 }],
    },
    {
      cam: wide(250, 215),
      // (under a roof: the graveyard's rain stays outside)
      weather: 'none',
      ...shoot('wide', undefined, 'still', 'dissolve'),
      acts: [
        { who: 'king', enter: 350, from: 430 },
        { who: 'karim', enter: 268, from: 130 },
        { who: 'kenji', enter: 226, from: 95 },
        { who: 'malia', enter: 184, from: 60 },
        { who: 'gabriela', enter: 142, from: 25 },
      ],
      lines: [
        say('king', 'I have sent everyone away but you four. The gate will not last the night.'),
        say('karim', 'Then we will be standing behind it, my king.'),
        say('king', 'I buried those men out there. They should lie still for me. Something has called them up.'),
        say('malia', 'Show me where it stands. I will bring the sky down on it.'),
        say('kenji', 'I came too late for one lord. I am here in time for this one.'),
      ],
    },
    {
      cam: { on: 'gabriela' },
      weather: 'none',
      ...shoot('close', 'gabriela', 'pushIn'),
      fx: ['rumble'],
      cue: 'earthRumble',
      lines: [say('gabriela', 'They are at the gate.', undefined, 0.6)],
    },
    {
      cam: wide(250, 215),
      weather: 'none',
      ...shoot('wide', undefined, 'still'),
      fx: ['rumble'],
      lines: [
        say('king', 'One more keep stands behind us. Every hour we hold, it has an hour to make ready.'),
        say('king', 'Take your places.', 'shout', 0.4),
      ],
    },
  ],
};
