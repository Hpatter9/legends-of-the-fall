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
    title: 'A Matter of Geometry',
    blurb: 'The party\'s maiden defeat prompts an exceptionally polite inquest regarding fault.',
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
        lines: [tell('Every legendary host has a first clumsy afternoon. This was theirs. They bore it with bandages.')],
      },
      {
        cam: wide(215, 215),
        ...shoot('wide', undefined, 'still'),
        acts: [{ who: 'front', pose: 'hurt' }, { who: 'back', face: 'left' }],
        lines: [
          say('front', 'I trust nobody is vulgar enough to blame my position.'),
          say('mid', 'Thirty percent the position, darling.'),
          say('back', 'I asked for thirty paces back. I was given a hedge.'),
        ],
      },
      {
        cam: wide(180, 215),
        ...shoot('wide', undefined, 'still'),
        acts: [{ who: 'king', enter: 135, from: 40 }, { who: 'duchess', enter: 105, from: 30, line: 2 }, { who: 'back', face: 'right' }],
        lines: [
          say('king', 'The line broke on the left. That is on me.'),
          say('mid', 'Gracious, majesty. We shall try the eastern flank tomorrow.'),
          say('duchess', 'Baaaah.'),
          say('king', 'Her Grace says the hedge was her idea.'),
        ],
      },
      {
        cam: wide(210, 215),
        to: wide(210, 200),
        ...shoot('high', undefined, 'pullOut', 'dissolve'),
        fx: ['fadeOut'],
        lines: [{ ...tell('Tomorrow, they resolved, would be more dignified. Duchess, chewing the hedge, was sceptical.'), beat: 0.3 }],
      },
    ],
  },

  // ---------------------------------------------------------------- the firsts
  {
    id: 'dailyBoss',
    title: 'The Daily Bulletin',
    blurb: 'The morning\'s champion is presented like a regional weather forecast with a mace.',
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
        lines: [tell('Good morning. Today\'s calamity is brought to you by an exceptionally portly boar.'), tell('Scattered squalls of violence are expected later, with heavy tusks in the west.')],
      },
      {
        cam: close(['hero', 'boss'], 1),
        acts: [{ who: 'boss', enter: 405, from: 550 }],
        cue: 'boom',
        lines: [say('boss', 'IS THIS THE CORRECT DAY?!', 'shout'), say('hero', 'It is today, yes. Approximately half past nine.'), say('boss', 'MY DISPATCH OFFICER CONFIRMED A THURSDAY ENGAGEMENT!', 'shout')],
      },
      {
        cam: close(['boss', 'duchess'], 1),
        acts: [{ who: 'duchess', enter: 170, from: 60 }],
        lines: [tell('He attends every morning with commendable punctuality, and his own commemorative tankard.'), say('duchess', 'Mehh.')],
      },
      {
        cam: close('boss', 1.5),
        ...shoot('low', 'boss', 'snapZoom'),
        acts: [{ who: 'boss', pose: 'strike' }],
        fx: ['flash'],
        cue: 'slam',
        lines: [say('boss', 'PARDON ME, BUT I HAVE AN APPOINTMENT. COMMENCE THE CHARGE!', 'shout')],
      },
    ],
  },
  {
    id: 'mythicOpens',
    title: 'A Very Grand Helmet',
    blurb: 'An army unlocks on Mythic difficulty, and its chieftain brings out the Sunday armour.',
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
        lines: [tell('There are strata of violence far above Legendary. They are felt chiefly in the teeth.')],
      },
      {
        cam: close(['hero', 'warlord'], 1),
        acts: [{ who: 'warlord', enter: 410, from: 550 }],
        cue: 'boom',
        lines: [say('warlord', 'I HAVE CONSULTED NUMEROUS TACTICAL TREATISES!', 'shout'), say('hero', 'The effort is plainly discernible.'), say('warlord', 'I PRACTISED MY ROAR IN FRONT OF A LOOKING GLASS!', 'shout')],
      },
      {
        cam: wide(420, 205),
        ...shoot('wide', undefined, 'still'),
        acts: [{ who: 'grunt', enter: 485, from: 575 }],
        lines: [
          say('grunt', 'He rehearsed in the cellar so the chickens would not lose their nerve.'),
          say('warlord', 'AND OBSERVE MY SECONDARY CEREMONIAL PLUME!', 'shout'),
          say('grunt', 'He means his spare visor. We find it best not to contradict him.'),
        ],
      },
      {
        cam: close('warlord', 1.5),
        ...shoot('low', 'warlord', 'snapZoom'),
        acts: [{ who: 'warlord', pose: 'strike' }],
        fx: ['flash', 'shake'],
        cue: 'slam',
        lines: [say('warlord', 'TREMBLE BEFORE THE FINEST WARBAND EVER ASSEMBLED!', 'shout')],
      },
    ],
  },
  {
    // (the id was `duchessInFight`, seen on her first visit to a fight's edge; it is new so that every save sees it once, when she first really fights)
    id: 'duchessJoins',
    title: 'An Unregistered Entry',
    blurb: 'Duchess wanders directly between the battle lines, and etiquette prevents interruption.',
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
        caption: 'Mid-skirmish',
        ...shoot('wide', undefined, 'pan'),
        acts: [{ who: 'hero', enter: 265, from: 190 }, { who: 'foe', enter: 400, from: 500 }],
        lines: [tell('Right in the middle of a delicate flanking manoeuvre, a white shape intervened.')],
      },
      {
        cam: wide(330, 205),
        ...shoot('wide', undefined, 'still'),
        acts: [{ who: 'duchess', enter: 330, from: 250 }],
        lines: [
          say('foe', 'I say, is that an unescorted goat wandering the battlefield?'),
          say('hero', 'That is Her Grace the Duchess. Mind your tone.'),
          say('foe', 'Does she fight for your side, or does she seek union with our cause?'),
          say('duchess', 'Mehh.'),
        ],
      },
      {
        cam: wide(360, 205),
        ...shoot('wide', undefined, 'still'),
        acts: [{ who: 'foe', pose: 'hurt' }],
        fx: ['shake'],
        cue: 'slam',
        lines: [tell('She fights for herself alone. Today her interests happened to line up with the winners\'.')],
      },
    ],
  },
];
