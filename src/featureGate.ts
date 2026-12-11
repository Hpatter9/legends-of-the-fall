// FIRST-HOUR-2 (docs/notes/first-hour-2.md): the features a Castle building opens: the summoning, the Heroes tab, the king's spells, the
// relics and the Eidolons. The coach's marks and the tips ask here whether their feature is open, so each fires the first time its feature
// is open and on screen, never on a fixed wave. CASTLE-GATES (docs/notes/castle-gates.md): the rule is `sim/castleGates.ts`'s, re-exported
// here so the coach's code reads one place. Pure: no DOM.

import { featureOpen, type GateFeature } from './sim/castleGates';
import type { Meta } from './sim/meta';

export { featureOpen, type GateFeature };
export const GATE_FEATURES: readonly GateFeature[] = ['summoning', 'heroes', 'spells', 'relics', 'eidolons'];

/** The features still shut, for the coach's screen (`CoachScreen.shut`). */
export const shutFeatures = (m: Meta): GateFeature[] => GATE_FEATURES.filter((f) => !featureOpen(m, f));
