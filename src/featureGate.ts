// FIRST-HOUR-2 (docs/notes/first-hour-2.md): the features a Castle building opens (CASTLE-GATES, docs/design/castle-gates.md, on its own
// branch): the summoning, the Heroes tab, the king's spells, the relics and the Eidolons. The coach's marks and the tips ask here whether
// their feature is open, so each fires the first time its feature is open and on screen, never on a fixed wave.
// Until CASTLE-GATES lands every feature is open; then `featureOpen` here becomes theirs (`sim/castleGates.ts`), and nothing else changes.
// Pure: no DOM.

import type { Meta } from './sim/meta';

export type GateFeature = 'summoning' | 'heroes' | 'spells' | 'relics' | 'eidolons';
export const GATE_FEATURES: readonly GateFeature[] = ['summoning', 'heroes', 'spells', 'relics', 'eidolons'];

/** Whether a feature is open to the save. (A stand-in: every feature open, as the game is before CASTLE-GATES.) */
export const featureOpen = (_m: Meta, _f: GateFeature): boolean => true;

/** The features still shut, for the coach's screen (`CoachScreen.shut`). */
export const shutFeatures = (m: Meta): GateFeature[] => GATE_FEATURES.filter((f) => !featureOpen(m, f));
