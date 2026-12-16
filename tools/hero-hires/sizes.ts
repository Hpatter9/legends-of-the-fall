// HERO-HIRES: each hero's battle sheet (plain and awakened): its frame, the figure's height in it, the unit's scale.
import { ALL_HEROES, UNITS } from '../../src/sim/units';
import { battleSheet } from '../../src/render/awakenLook';
import layout from '../../src/art/units/sheets.json';
import awakened from '../../src/art/awakened/manifest.json';
const L: Record<string, { w: number; h: number; figure: number }> = { ...(layout as unknown as object), ...(awakened.layouts as unknown as object) } as never;
const rows = ALL_HEROES.map((k) => {
  const s0 = battleSheet(k, 0, 1);
  const s1 = battleSheet(k, 1, 1);
  const l = L[s0];
  const a = L[s1];
  return { kind: k, sheet: s0, w: l?.w, h: l?.h, figure: l?.figure, scale: UNITS[k].scale, awSheet: s1, awFigure: a?.figure };
});
console.log(JSON.stringify(rows));
