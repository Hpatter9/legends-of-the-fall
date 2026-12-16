// The parts of a save that make it a settled, long-played one on today's game, for the measuring tools (WAVE-DELAY, FREEZE-FIX,
// EIDOLON-SMOOTH) whose own saves were written before CASTLE-GATES, PAUSE-TIPS' newer cards and FIRST-HOUR: without them a fight is held
// under the gates' one-time note and the tutorial cards (`paused: 'tips'`), and the battle's clock never moves.
// (PAINTED-MAGIC merge, docs/notes/painted-magic-merge.md.) Spread over a tool's save: `{ ...save, ...settled(save) }`.
import { readFileSync } from 'node:fs';

/** Every tutorial's id, read from the game's own list, so a new one never holds a measured fight. */
const TUTORIAL_IDS = (() => {
  const s = readFileSync('src/tutorialRules.ts', 'utf8');
  const at = s.indexOf('export const TUTORIALS');
  return [...s.slice(at, s.indexOf('\n];', at)).matchAll(/^\s*\{?\s*id: '(\w+)'/gm)].map((m) => m[1]);
})();
const FEATURES = ['autoMerge', 'autoRunes', 'autoPlace'];

/** The settled parts, given the tool's own save: its castle with every gate building standing, the gates settled, every tutorial read,
 *  the first hour's coach off, and a king chosen. */
export const settled = (save) => ({
  castle: { ...(save.castle ?? {}), sanctum: 1, heroHall: 1, shrine: 1, armoury: Math.max(1, save.castle?.armoury ?? 0), mageTower: Math.max(1, save.castle?.mageTower ?? 0) },
  gatesSettled: true,
  tutorials: TUTORIAL_IDS,
  featuresTold: FEATURES,
  firstSteps: { done: [], ran: true, off: true },
  // (ART-TIDY: a king chosen: a save with none waits on the king's pick behind the loading card, and the page never opens)
  king: { xp: 0, ...(save.king ?? {}), owned: save.king?.owned?.length ? save.king.owned : ['iron_stag'] },
});
