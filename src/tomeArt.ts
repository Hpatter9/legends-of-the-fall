// The three XP tomes' pictures (ART-SWEEP: the owner's painted tomes, cut by tools/art-sweep/cut.py, in place of the DawnLike books): a
// plain brown book, a blue-bound tome with silver corners, and the crimson grimoire with its gold rune. Shared by the chest reveals and the
// hero page's "Use tome".

import type { TomeSize } from './sim/tomes';
import { warmIcon } from './menuArt';
import { sweepUrl } from './sweepIconRules';

export const TOME_ICON: Readonly<Record<TomeSize, string>> = { small: sweepUrl('tome-small'), medium: sweepUrl('tome-medium'), large: sweepUrl('tome-large') };
for (const u of Object.values(TOME_ICON)) warmIcon(u);
