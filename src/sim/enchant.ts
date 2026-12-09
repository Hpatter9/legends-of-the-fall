// What the enchanting glyphs cost (SEVEN-SLOT GEAR batch 3, docs/notes/gear-runes-design.md section 5). A piece took up to three glyphs
// (`glyphs.ts`) at the stall's Enchant tab, each dearer than the last and dearer on a better piece. With the gear gone (KEPT-RELICS 4 and
// 5) no glyph is set any more: what is kept is the price, for the pay-back of a save's gear, which pays what each glyph on a piece cost
// (`gearGone.ts`). Pure data: no Pixi, no DOM.

/** The glyphs' prices, the first, second and third, before the grade's step. */
export const GLYPH_PRICE: readonly number[] = [300, 900, 2400];
/** The grade's step on a glyph's price (index 0 unused): Common 0.5 to Mythic 2. */
export const GLYPH_GRADE: readonly number[] = [0, 0.5, 0.8, 1.2, 1.6, 2];
