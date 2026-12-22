// Cinematics made on the spot (CINE-001): a boss's arrival as its fight begins (the movie villain's entrance, in place of the old
// slam-down card when cinematics are on). It is short,
// written in the shot language (`sceneKit.ts`) and cut by the director like every other scene. Neither is kept in the Scenes list:
// the boss's arrival plays once a save (the boss card's own rule, `cardDue`), an act card each time a room is reached. Pure data.

import type { Area } from './board';
import { say, shoot, wide, type Scene, type Shot } from './sceneKit';

/** What each boss says as it arrives (by its fighter's id); one with no line of its own growls the plain one. */
export const ARRIVAL_LINES: Readonly<Record<string, string>> = {
  orcWarlord: 'KNEEL, OR WATCH YOUR TOWER *BURN*.',
  demonLord: 'EVERY SOUL BEHIND THAT WALL IS *ALREADY* MINE.',
  hornedOgre: 'THE MOUNTAIN COMES DOWN. STAND *UNDER* IT.',
  forestBoss1: 'The bramble remembers every one who cut it. *Every* one.',
  forestBoss2: 'You walked through my wood. Now my wood walks through *you*.',
  forestBoss3: 'The grove was old before your king had a name. It will *bury* him.',
  boarKing: 'THE HERD DOES NOT GO ROUND. THE HERD GOES *THROUGH*.',
  devilLeader: 'Light the fires. All of them. *Now*.',
  shamanKing: 'Your dead are standing behind me. They are *asking* for you.',
  orcChieftain: 'SHIELDS UP. I *LIKE* IT WHEN THEY CRACK.',
  boneCaptain: 'Fall in, my drowned. There are *living* on the shore.',
  alphaWolf: 'The moon is up. The pack is *hungry*.',
  gorgonQueen: 'Lift your eyes, little soldier. Everyone does, in the *end*.',
  lichKing: 'I HAVE OUTLIVED KINGS. I SHALL *OUTLIVE* YOU.',
  minotaurChampion: 'NO ONE LEAVES THE MAZE. *NO ONE*.',
  nineTails: 'Nine lanterns to lead you out into the dark. *Follow* one.',
  oniKing: 'BEAT THE DRUM. THE PARADE IS *HERE*.',
  sapphireColossus: 'THE BLUE VEIN WAKES. THE STONE *REMEMBERS*.',
  forgeTitan: 'THE FORGE IS LIT. IT WANTS *IRON*. IT WANTS BONE.',
};
const PLAIN_LINE = 'So. *You* are what stands in the way.';

/** A boss arrives (CINE-001): through black, the ground trembles; its figure comes on, seen from below, its name and title on a card;
 *  it speaks, tilted and too close; a smash cut into the fight. About six seconds. `name` and `title` are the card's (a quest boss's
 *  own, a named elite's, else the fighter's). */
export function arrivalScene(boss: string, name: string, title: string, area: Area): Scene {
  const line = ARRIVAL_LINES[boss] ?? PLAIN_LINE;
  const loud = line === line.toUpperCase();
  const shots: Shot[] = [
    { look: area, cam: wide(400, 205), ...shoot('wide', undefined, 'drift', 'smash'), acts: [{ who: 'boss', enter: 400, from: 560 }], fx: ['rumble', 'darken'], cue: 'earthRumble', hold: 1.1 },
    { cam: wide(400, 205), ...shoot('low', 'boss', 'pushIn', 'smash'), fx: ['shake'], cue: 'boom', title: { over: title, name }, hold: 1.9 },
    { cam: wide(400, 205), ...shoot('dutch', 'boss', 'snapZoom'), fx: ['darken'], lines: [{ ...say('boss', line, loud ? 'shout' : undefined), secs: 2.4 }] },
  ];
  return {
    id: `arrive:${boss}`,
    title: name,
    blurb: title,
    moment: { kind: 'elite' },
    short: true,
    out: 'smash',
    cast: { boss: { role: `unit:${boss}`, x: 400, facing: 'left', hidden: true, scale: 1.4, name } },
    shots,
  };
}
