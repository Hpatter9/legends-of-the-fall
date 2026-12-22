// The cinematics for moments that come once, each its own: the first loss, and the "firsts" (a Mythic, the daily's boss, Duchess in a
// fight). Pure data: the kit and the rules for it are in `sceneKit.ts` and docs/notes/cinematics.md. Rewritten in the
// opening's style (docs/notes/cine-story.md): one backdrop to a scene, a voice for each speaker, the story told in the world (no
// tutorial or fourth-wall lines), a beat structure (set the place, the arrival, the clash, the button), foes drawn in full, and the
// chosen ruler (`unit:standKing`, whoever the player picked) wherever the ruler stands.

import { close, say, shoot, tell, wide, type Scene } from './sceneKit';

export const EVENT_SCENES: Scene[] = [
  // ---------------------------------------------------------------- the first loss
  {
    id: 'firstLoss',
    title: 'The First Loss',
    blurb: 'The party is beaten for the first time, and comes home.',
    moment: { kind: 'firstLoss' },
    cast: {
      front: { role: 'party:0', x: 255, facing: 'right', hidden: true },
      mid: { role: 'party:1', x: 215, facing: 'right', hidden: true },
      back: { role: 'party:2', x: 175, facing: 'right', hidden: true },
      king: { role: 'unit:standKing', x: 130, facing: 'right', hidden: true, scale: 1.2 },
      duchess: { role: 'duchess', x: 120, facing: 'right', hidden: true },
    },
    shots: [
      {
        look: 'highlands',
        cam: wide(240, 215),
        fx: ['fadeIn', 'darken'],
        caption: 'Back at the keep',
        ...shoot('wide', undefined, 'pan'),
        acts: [{ who: 'front', enter: 255, from: 130 }, { who: 'mid', enter: 215, from: 100 }, { who: 'back', enter: 175, from: 70 }],
        lines: [tell('They came home after dark. No one at the gate asked how it had gone.')],
      },
      {
        cam: wide(215, 215),
        ...shoot('wide', undefined, 'still'),
        acts: [{ who: 'front', pose: 'hurt' }, { who: 'back', face: 'left' }],
        lines: [
          say('front', 'I saw the gap open. I was too slow to fill it.'),
          say('mid', 'I was looking the other way. I should have called to you.'),
          say('back', 'They came round the side, and I had nowhere to go.'),
        ],
      },
      {
        cam: wide(180, 215),
        ...shoot('wide', undefined, 'still'),
        acts: [{ who: 'king', enter: 135, from: 40 }, { who: 'duchess', enter: 105, from: 30, line: 2 }, { who: 'back', face: 'right' }],
        lines: [
          say('king', 'The line broke where I set it. That is mine to carry, and not yours.'),
          say('mid', 'Then we learn from it, majesty. Where do we stand tomorrow?'),
          say('duchess', 'Baaaah.'),
          say('king', 'Closer together. Now sit by the fire. You are alive.'),
        ],
      },
      {
        cam: wide(210, 215),
        to: wide(210, 200),
        ...shoot('high', undefined, 'pullOut', 'dissolve'),
        fx: ['fadeOut'],
        lines: [{ ...tell('In the morning they went out again. They stood closer, and they knew the road better.'), beat: 0.3 }],
      },
    ],
  },

  // ---------------------------------------------------------------- the firsts
  {
    id: 'dailyBoss',
    title: 'The Day\'s Rival',
    blurb: 'Every dawn a new band comes out of the hills, with a new master at its head.',
    moment: { kind: 'dailyBoss' },
    cast: {
      hero: { role: 'hero', x: 270, facing: 'right', hidden: true },
      boss: { role: 'unit:boarKing', x: 405, facing: 'left', hidden: true, scale: 1.6 },
      duchess: { role: 'duchess', x: 170, facing: 'right', hidden: true },
    },
    shots: [
      {
        look: 'highlands',
        cam: wide(335, 205),
        fx: ['fadeIn', 'darken'],
        caption: 'The daily rival',
        ...shoot('wide', undefined, 'pan'),
        acts: [{ who: 'hero', enter: 270, from: 170 }],
        lines: [tell('Every dawn a new band comes out of the hills, and every dawn it has a new master.'), tell('This morning the ground is shaking.')],
      },
      {
        cam: close(['hero', 'boss'], 1),
        acts: [{ who: 'boss', enter: 405, from: 550 }],
        cue: 'boom',
        lines: [say('boss', 'IS THIS ALL THAT STANDS BEFORE YOUR GATE?', 'shout'), say('hero', 'It is enough. It was enough yesterday.'), say('boss', 'YESTERDAY YOU DID NOT FACE ME!', 'shout')],
      },
      {
        cam: close(['boss', 'duchess'], 1),
        acts: [{ who: 'duchess', enter: 170, from: 60 }],
        lines: [tell('By tomorrow he will be gone, whoever wins, and another will be climbing the road.'), say('duchess', 'Mehh.')],
      },
      {
        cam: close('boss', 1.5),
        ...shoot('low', 'boss', 'snapZoom'),
        acts: [{ who: 'boss', pose: 'strike' }],
        fx: ['flash'],
        cue: 'slam',
        lines: [say('boss', 'THEN STAND THERE, AND BE TRAMPLED!', 'shout')],
      },
    ],
  },
  {
    id: 'mythicOpens',
    title: 'The Last of Their Strength',
    blurb: 'An army takes the field on Mythic, with everything it had been holding back.',
    moment: { kind: 'mythic' },
    cast: {
      hero: { role: 'hero', x: 270, facing: 'right', hidden: true },
      warlord: { role: 'unit:orcWarlord', x: 410, facing: 'left', hidden: true, scale: 1.6, look: 2 },
      grunt: { role: 'unit:orcGrunt', x: 485, facing: 'left', hidden: true },
    },
    shots: [
      {
        look: 'volcano',
        cam: wide(335, 205),
        fx: ['fadeIn', 'darken', 'glow', 'rumble'],
        cue: 'earthRumble',
        caption: 'Mythic Tier',
        ...shoot('wide', undefined, 'pan'),
        acts: [{ who: 'hero', enter: 270, from: 170 }],
        lines: [tell('The armies had been holding something back. The ground shook with it before it came in sight.')],
      },
      {
        cam: close(['hero', 'warlord'], 1),
        acts: [{ who: 'warlord', enter: 410, from: 550 }],
        cue: 'boom',
        lines: [say('warlord', 'YOU HAVE BEATEN MY CAPTAINS! YOU HAVE BEATEN MY SONS!', 'shout'), say('hero', 'We have. Who is left to send?'), say('warlord', 'I AM! AND EVERY BLADE THAT FEARS ME!', 'shout')],
      },
      {
        cam: wide(420, 205),
        ...shoot('wide', undefined, 'still'),
        acts: [{ who: 'grunt', enter: 485, from: 575 }],
        lines: [
          say('grunt', 'He swore it over the dead. None of us goes home while your keep is standing.'),
          say('warlord', 'RAISE THE OLD BANNER!', 'shout'),
          say('grunt', 'It has been raised three times. There was no wall left after any of them.'),
        ],
      },
      {
        cam: close('warlord', 1.5),
        ...shoot('low', 'warlord', 'snapZoom'),
        acts: [{ who: 'warlord', pose: 'strike' }],
        fx: ['flash', 'shake'],
        cue: 'slam',
        lines: [say('warlord', 'NOW YOU WILL SEE WHAT WE KEPT FROM YOU!', 'shout')],
      },
    ],
  },
  {
    // (the id was `duchessInFight`, seen on her first visit to a fight's edge; it is new so that every save sees it once, when she first really fights)
    id: 'duchessJoins',
    title: 'Duchess Joins the Line',
    blurb: 'Duchess leaves the keep, and stands beside those who guard it.',
    moment: { kind: 'duchessJoins' },
    cast: {
      hero: { role: 'hero', x: 265, facing: 'right', hidden: true },
      foe: { role: 'unit:orcGrunt', x: 400, facing: 'left', hidden: true },
      duchess: { role: 'duchess', x: 330, facing: 'right', hidden: true },
    },
    shots: [
      {
        look: 'highlands',
        cam: wide(330, 205),
        fx: ['fadeIn'],
        caption: 'On the field',
        ...shoot('wide', undefined, 'pan'),
        acts: [{ who: 'hero', enter: 265, from: 190 }, { who: 'foe', enter: 400, from: 500 }],
        lines: [tell('The gate was shut behind them. No one saw the goat slip through before it closed.')],
      },
      {
        cam: wide(330, 205),
        ...shoot('wide', undefined, 'still'),
        acts: [{ who: 'duchess', enter: 330, from: 250 }],
        lines: [
          say('foe', 'A goat. Is that all you have left to send?'),
          say('hero', 'No one sent her. She is ours. Keep away from her.'),
          say('foe', 'Then she can die beside you.'),
          say('duchess', 'Mehh.'),
        ],
      },
      {
        cam: wide(360, 205),
        ...shoot('wide', undefined, 'still'),
        acts: [{ who: 'foe', pose: 'hurt' }],
        fx: ['shake'],
        cue: 'slam',
        lines: [tell('She did not run. She put her head down beside them, and the orc was the first to give ground.')],
      },
    ],
  },
];
