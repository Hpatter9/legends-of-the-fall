// The owner's painted gear pieces that are not equipment (SEVEN-SLOT GEAR batch 7, `tools/gear/import-gear-ui.py`, docs/notes/gear-build.md):
// the rune stones, the five rune frames (one a rune level), the merge spark's six-frame strip and the five remedies (the set emblems and
// glyph stones went with the gear, KEPT-RELICS 5). Bundled as data URLs, so they play offline.

import type { RuneKind } from './sim/runes';
import type { RemedyId } from './sim/remedies';
import runeEmber from './art/gear/ui/runes/ember.webp';
import runeBulwark from './art/gear/ui/runes/bulwark.webp';
import runeArcana from './art/gear/ui/runes/arcana.webp';
import runeGale from './art/gear/ui/runes/gale.webp';
import runeHawk from './art/gear/ui/runes/hawk.webp';
import runeWellspring from './art/gear/ui/runes/wellspring.webp';
import runeFrame1 from './art/gear/ui/runes/frame-1.webp';
import runeFrame2 from './art/gear/ui/runes/frame-2.webp';
import runeFrame3 from './art/gear/ui/runes/frame-3.webp';
import runeFrame4 from './art/gear/ui/runes/frame-4.webp';
import runeFrame5 from './art/gear/ui/runes/frame-5.webp';
import mergeSpark from './art/gear/ui/runes/merge-spark.webp';
import remedyBandageRoll from './art/gear/ui/remedies/bandageRoll.webp';
import remedyHealingDraught from './art/gear/ui/remedies/healingDraught.webp';
import remedyCampStew from './art/gear/ui/remedies/campStew.webp';
import remedyPhoenixAsh from './art/gear/ui/remedies/phoenixAsh.webp';
import remedyElixirOfTheKeep from './art/gear/ui/remedies/elixirOfTheKeep.webp';

export const RUNE_ICON: Readonly<Record<RuneKind, string>> = { ember: runeEmber, bulwark: runeBulwark, arcana: runeArcana, gale: runeGale, hawk: runeHawk, wellspring: runeWellspring };
/** A rune's frame by its level (index 0 unused): copper, silver, gold, gold with sapphires, gold with amethysts. */
export const RUNE_FRAME: readonly string[] = ['', runeFrame1, runeFrame2, runeFrame3, runeFrame4, runeFrame5];
/** The merge spark: six frames side by side, played once over a rune just made. */
export const MERGE_SPARK = mergeSpark;
export const REMEDY_ICON: Readonly<Record<RemedyId, string>> = { bandage: remedyBandageRoll, draught: remedyHealingDraught, stew: remedyCampStew, phoenix: remedyPhoenixAsh, elixir: remedyElixirOfTheKeep };
