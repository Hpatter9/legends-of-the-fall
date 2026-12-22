// The quest battles of the new road quests (QUESTS-3, `docs/notes/quests-design.md` section 6): the pilgrim's escort (a guest to
// protect), the cart in the river (hold out until the clock runs down) and the flood on the causeway (a race). Their rules are in `../questRules.ts`; the shapes, the helpers and
// the voice are `../questBattleData.ts`'s. Pure data.

import { close, say, shoot, tell, wide } from '../sceneKit';
import type { QuestBattle } from '../questBattles';
import { card, foe, giver, hero, story } from '../questBattleData';

export const ROADNEW_BATTLES: readonly QuestBattle[] = [
  {
    id: 'pilgrimEscort',
    title: "The Pilgrim's Escort",
    blurb: 'Kwame (or Minh) walks the last of nine pilgrims down the shrine road, through three waves of the Wildwood.',
    land: 'forest',
    like: { army: 'wildwood', wave: 10 },
    ease: 0.7,
    cast: [{ heroes: ['knight', 'peasant'] }],
    rules: { protect: { kind: 'guestPilgrim', hp: 1.5 } },
    waves: [
      { foes: ['groveSatyr1', 'groveSatyr2', 'groveSatyr1'] },
      { foes: ['groveSatyr2', 'groveSatyr3', 'groveSatyr1', 'groveSatyr2'] },
      { foes: ['forestBoss1', 'groveSatyr1', 'groveSatyr2', 'groveSatyr3'], boss: 'final' },
    ],
    boss: { name: 'The Hollow Warden', title: 'Who Closed the Shrine Road' },
    before: (c) =>
      story('pilgrimEscort', "The Pilgrim's Escort", 'forest', { pilgrim: giver('pilgrim', 'The pilgrim'), walker: hero('wanderer', 200, { name: 'The Pilgrim' }), a: hero(c[0] ?? 'knight', 236), warden: foe('forestBoss1', 420, 1.3, { name: 'The Hollow Warden', hidden: true }) }, [
        { cam: wide(300, 205), ...shoot('wide', undefined, 'pan'), rays: true, caption: 'The shrine road, through the Wildwood', lines: [say('pilgrim', 'This is where it closed on us. There were nine of us. I have all their prayers here.')] },
        { cam: close('walker'), ...shoot('close', 'walker', 'pushIn'), lines: [say('walker', 'I am ready. I will keep close, and I will not stop walking.')] },
        { cam: close('a'), ...shoot('ots', 'a'), lines: [say('a', 'Then keep your hand on my back. If you feel me move, move with me.')] },
        { cam: wide(420, 205), ...shoot('low', 'warden', 'pushIn', 'smash'), acts: [{ who: 'warden', enter: 420, from: 'right' }], cue: 'earthRumble', fx: ['rumble'], title: card('The Hollow Warden', 'Who Closed the Shrine Road'), lines: [say('warden', 'Nine came in. I have *eight*. The road is not finished with you.', 'shout')] },
      ]),
    after: (c) =>
      story('pilgrimEscortAfter', "The Pilgrim's Escort", 'forest', { walker: hero('wanderer', 200, { name: 'The Pilgrim' }), a: hero(c[0] ?? 'knight', 250) }, [
        { cam: close('walker'), ...shoot('close', 'walker', 'pushIn'), lines: [say('walker', 'That is the second grove behind us. I never thought that I would see the other side of it.')] },
        { cam: wide(300, 205), ...shoot('wide', undefined, 'pullOut', 'dissolve'), rays: true, hold: 1.3, lines: [tell('The pilgrim walks on towards the shrine, reading the first of the nine prayers aloud.')] },
      ]),
  },
  {
    id: 'cartInRiver',
    title: 'A Cart in the River',
    blurb: "Hold the old ford for ninety seconds while the soldiers' last letters are hauled out of the river.",
    land: 'swamp',
    like: { army: 'labyrinth', wave: 9 },
    ease: 1.91,
    cast: [{ heroes: ['samurai', 'kunoichi'] }],
    rules: { survive: 90 },
    waves: [{ foes: ['mazeMino1', 'mazeGorgon1', 'mazeMino2', 'mazeGorgon2', 'mazeMino1', 'mazeMino3'] }],
    before: (c) =>
      story('cartInRiver', 'A Cart in the River', 'swamp', { messenger: giver('messenger', 'The messenger'), a: hero(c[0] ?? 'samurai', 236), mino: foe('mazeMino3', 420, 1.2, { hidden: true }) }, [
        { cam: wide(300, 205), ...shoot('wide', undefined, 'pan'), weather: 'rain', caption: 'The old ford', lines: [say('messenger', 'Eleven sacks of letters from the front. Give us ninety seconds, and we will save them all.')] },
        { cam: close('a'), ...shoot('close', 'a', 'pushIn'), weather: 'rain', lines: [say('a', 'Then you have ninety seconds. Do not look round, whatever you hear. Pull.')] },
        { cam: wide(420, 205), ...shoot('low', 'mino', 'pushIn', 'smash'), weather: 'rain', acts: [{ who: 'mino', enter: 420, from: 'right' }], cue: 'steps', lines: [say('messenger', 'They are coming down the far bank. Heave! Again! She is moving!')] },
      ]),
    after: (c) =>
      story('cartInRiverAfter', 'A Cart in the River', 'swamp', { messenger: giver('messenger', 'The messenger'), a: hero(c[0] ?? 'samurai', 250) }, [
        { cam: close('a'), ...shoot('close', 'a', 'pushIn'), lines: [say('a', 'The cart is out. How many of the sacks?')] },
        { cam: wide(280, 205), ...shoot('high', undefined, 'pullOut', 'dissolve'), hold: 1.3, lines: [say('messenger', 'All of them. All eleven. Somebody light a fire.')] },
      ]),
  },
  {
    id: 'longWayFlood',
    title: 'The Flood on the Causeway',
    blurb: 'The river is rising over the old causeway. Break every wave before the water takes the road.',
    land: 'swamp',
    like: { army: 'undead', wave: 11 },
    ease: 4.29,
    cast: [{ heroes: ['archer', 'wizard'] }],
    rules: { race: 25 },
    waves: [
      { foes: ['skeleton', 'spearman', 'boneVolley', 'skeleton'] },
      { foes: ['boneCaptain', 'skeleton', 'spearman', 'boneVolley'], boss: 'final' },
    ],
    boss: { name: 'The Drowned Toll-Keeper', title: 'Who Holds Travellers Under' },
    before: (c) =>
      story('longWayFlood', 'The Flood on the Causeway', 'swamp', { pilgrim: giver('pilgrim', 'The pilgrim'), a: hero(c[0] ?? 'archer', 236), keeper: foe('boneCaptain', 420, 1.3, { name: 'The Drowned Toll-Keeper', hidden: true }) }, [
        { cam: wide(300, 205), ...shoot('wide', undefined, 'pan'), weather: 'rain', caption: 'The old causeway', lines: [say('pilgrim', 'It was at the first stone when we came. It is over the third now. The shrine is just there.')] },
        { cam: close('a'), ...shoot('close', 'a', 'pushIn'), weather: 'rain', lines: [say('a', 'Then stay close behind me, and do not stop for anything.')] },
        { cam: wide(420, 205), ...shoot('low', 'keeper', 'pushIn', 'smash'), weather: 'rain', acts: [{ who: 'keeper', enter: 420, from: 'right' }], cue: 'boom', title: card('The Drowned Toll-Keeper', 'Who Holds Travellers Under'), lines: [say('keeper', 'Stay. It is quiet down here. *Everyone* stays.', 'shout')] },
      ]),
    after: (c) =>
      story('longWayFloodAfter', 'The Flood on the Causeway', 'swamp', { pilgrim: giver('pilgrim', 'The pilgrim'), a: hero(c[0] ?? 'archer', 250) }, [
        { cam: close('a'), ...shoot('close', 'a', 'pushIn'), lines: [say('a', 'The way is clear. Run, all of you. Do not look at the water.')] },
        { cam: wide(300, 205), ...shoot('wide', undefined, 'pullOut', 'dissolve'), hold: 1.3, lines: [tell('Behind them the causeway slides under, stone by stone, and then there is only river.')] },
      ]),
  },
];
