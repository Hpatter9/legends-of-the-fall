// SHADOW-SCENES: the six films of the trial, as the page is asked to play them (tools/shadow-scenes/lib.mjs bundles this and prints them).
import { SCENES } from '../../src/sim/sceneScripts';
import { QUEST_BATTLES } from '../../src/sim/questBattleData';
import * as chains from '../../src/sim/eidolonChainData';
import { FALL_EVE } from '../../src/sim/fallScene';
import { direct } from '../../src/sim/cineDirector';
import type { Scene } from '../../src/sim/sceneKit';

const inChains = (id: string): Scene => {
  const seen = (v: unknown, deep: number): Scene | null => {
    if (!v || typeof v !== 'object' || deep > 5) return null;
    if ((v as Scene).id === id && Array.isArray((v as Scene).shots)) return v as Scene;
    for (const x of Object.values(v)) {
      const s = seen(x, deep + 1);
      if (s) return s;
    }
    return null;
  };
  return seen({ ...chains }, 0)!;
};
const party = ['knight', 'peasant', 'samurai', 'cleric', 'wizard'];
const battle = (id: string, when: 'before' | 'after'): Scene => {
  const b = QUEST_BATTLES.find((q) => q.id === id)![when] as unknown;
  return (typeof b === 'function' ? b(party) : b) as Scene;
};
const before = (id: string): Scene => battle(id, 'before');
/** A film's first few shots alone (the opening is a minute long: what is judged is its empty land). */
const first = (s: Scene, n: number): Scene => ({ ...s, shots: s.shots.slice(0, n) });
// The six the director asked for: a quest's opening, a battle's end, two people talking, a letter, a land with nobody in it, a boss; and two more kinds
// from the first asking: an awakening, an army on the march.
const films: Record<string, Scene> = {
  // (FALL-EVE: the talk before a new game's first fight)
  fallEve: FALL_EVE,
  quest: before('bridgeBlades'), end: SCENES['clear:undead'], talk: SCENES['bond:knight|peasant:1'], letter: inChains('eid-vaelkhar-prologue'), land: first(SCENES.opening, 2), boss: SCENES['form:demonLord'],
  nivra: inChains('eid-nivra-prologue'), awakening: SCENES['awaken:knight'], march: SCENES['intro:undead'],
};
// (`play`: as written, which the page directs itself; `shots`: as directed, so the tools know each shot and line)
console.log(JSON.stringify(Object.fromEntries(Object.entries(films).map(([k, s]) => [k, { play: s, shots: direct(s, { calm: false }).shots }]))));
