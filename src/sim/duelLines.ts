// The Nemesis War, phase 4: what a nemesis says as it challenges (`docs/notes/nemesis-4.md`). A challenge's cut-in plays the taunt cut-in
// (`tauntCut.ts`) with one of these lines, in its army's voice (`nemesisLines.ts`): `named` when it calls a hero out by name, `open` when a
// Vain one calls out any champion. `{name}` is its own name, `{hero}` the hero it names. The hero answers with its personal reply
// (`REPLIES`). Two lines a voice for now, in the taunts' style; more can follow for the owner to read. Pure data.

import type { Voice } from './nemesisLines';

export const DUEL_LINES: Readonly<Record<'named' | 'open', Readonly<Record<Voice, readonly string[]>>>> = {
  named: {
    orcs: ['{hero}! You and me. No one else. Into the ring!', '{hero}! Step out where they can all watch you fall.'],
    undead: ['{hero}. Come into the circle. Let us end this, you and I.', 'The others may watch, {hero}. This grave is dug for one.'],
    beasts: ['{hero}. The pack stays back. You are mine alone.', 'I smell you, {hero}. Into the ring, and run if you can.'],
    wildwood: ['Step inside the stones with me, {hero}. The wood will watch.', 'Only you, {hero}. The thorns will keep the others out.'],
    labyrinth: ['{hero}, I name you. Single combat, by the old law of these halls.', 'The arena awaits, {hero}. Let the crowd of your friends see it.'],
    ogres: ['{hero}. You. No others. I want to know which of us is the stronger.', 'Come into the circle, {hero}. I will not chase you.'],
    infernal: ['{hero}. I grant you the honour of dying where all can see it.', 'Into the circle, {hero}. One of us will not walk out of it.'],
    yokai: ['A riddle for {hero} alone: who leaves the ring alive?', '{hero}, step into my circle. The answer is waiting inside.'],
    golems: ['{hero}. Stand where I can reach you. The rest may live a little longer.', 'There is a ring of stone here, {hero}. Stone will judge it.'],
  },
  open: {
    orcs: ['Who is the biggest of you? Send them out. I will make them small.', 'One of you! Any one! Come and bleed in the ring!'],
    undead: ['Send me your champion, living ones. I will add them to my count.', 'One of you will step into the circle. Choose well.'],
    beasts: ['Your strongest. Send your strongest. I hunger.', 'One of you. Into the ring. The rest may watch.'],
    wildwood: ['Which of you will come inside my ring? The roots are waiting.', 'A champion. Send me one with a strong heart. The wood is hungry for it.'],
    labyrinth: ['Name your champion. The halls demand a duel.', 'Let your best come into the arena, and be seen to fall.'],
    ogres: ['Who is the strongest of you? Send that one. Then the rest will know.', 'One of you. In the circle. I will wait, but not for long.'],
    infernal: ['Bring me your finest, and let the rest see what becomes of them.', 'Send me a champion. I want the others to watch.'],
    yokai: ['A riddle: which of you is brave? Send them, and we shall see.', 'Who will answer me in the ring? Only one may try.'],
    golems: ['Send one. If that one stands, I will have been wrong about you.', 'Choose your strongest. I have never met one who was strong enough.'],
  },
};
