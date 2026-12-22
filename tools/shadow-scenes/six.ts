// SHADOW-SCENES: the six films of the trial, as the page is asked to play them (tools/shadow-scenes/lib.mjs bundles this and prints them).
import { SCENES } from '../../src/sim/sceneScripts';
import { QUEST_BATTLES } from '../../src/sim/questBattleData';
import * as chains from '../../src/sim/eidolonChainData';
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
const party = { party: ['knight', 'peasant', 'samurai', 'cleric', 'wizard'] };
const before = (id: string): Scene => {
  const b = QUEST_BATTLES.find((q) => q.id === id)!.before as unknown;
  return (typeof b === 'function' ? b(party) : b) as Scene;
};
const films: Record<string, Scene> = { bond: SCENES['bond:knight|peasant:1'], awakening: SCENES['awaken:knight'], march: SCENES['intro:undead'], quest: before('bridgeBlades'), eidolon: inChains('eid-nivra-prologue'), form: SCENES['form:demonLord'] };
// (`play`: as written, which the page directs itself; `shots`: as directed, so the tools know each shot and line)
console.log(JSON.stringify(Object.fromEntries(Object.entries(films).map(([k, s]) => [k, { play: s, shots: direct(s, { calm: false }).shots }]))));
