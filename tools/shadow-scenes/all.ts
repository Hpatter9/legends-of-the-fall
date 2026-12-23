// SHADOW-SCENES: every scripted scene of the game, by kind, for the check (tools/shadow-scenes/audit.mjs bundles this).
import { SCENES } from '../../src/sim/sceneScripts';
import { QUEST_BATTLES } from '../../src/sim/questBattleData';
import * as chains from '../../src/sim/eidolonChainData';
import { direct } from '../../src/sim/cineDirector';
import type { Scene } from '../../src/sim/sceneKit';

const party = ['knight', 'peasant', 'samurai', 'cleric', 'wizard'];
const all = new Map<string, Scene>(Object.entries(SCENES));
const seen = new Set<unknown>();
const walk = (v: unknown, name: string, deep: number): void => {
  if (typeof v === 'function') {
    if (!/before|after|prologue|scene/i.test(name)) return;
    try {
      return walk((v as (p: string[]) => unknown)(party), name, deep + 1);
    } catch {
      return;
    }
  }
  if (!v || typeof v !== 'object' || deep > 8 || seen.has(v)) return;
  seen.add(v);
  if (Array.isArray((v as Scene).shots) && (v as Scene).cast) return void (all.has((v as Scene).id) || all.set((v as Scene).id || name, v as Scene));
  for (const [k, x] of Object.entries(v)) walk(x, k, deep + 1);
};
walk({ ...chains }, 'chains', 0);
walk(QUEST_BATTLES, 'battles', 0);
console.log(JSON.stringify([...all].map(([id, s]) => ({ id, play: s, shots: direct(s, { calm: false }).shots }))));
