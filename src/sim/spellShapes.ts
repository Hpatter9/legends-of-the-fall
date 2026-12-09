// OWNER-LIST C (docs/notes/owner-list-c.md): the owner's "The spells should have different areas of effect. They all seem to be 3x3". Each of
// the king's spells cast on a tile reaches the tiles of its own shape round the tile it is cast on: a 3x3 still for most of the blessings
// and the sturdiest-foe strikes (the 3x3 is where they look), and for the rest a shape that fits the spell: a diamond for a meteor's blast,
// a 5x5 for a cloud, a storm of hail or an eruption, a ring round a hero for a nova, a cone breathed up the board, a cross, a bar of five
// across the board, a lance four tiles up a column, the one tile, a whole column or row. A spell reaching more tiles than a 3x3 hits each
// softer, one reaching fewer harder (`REACH[id].scale`, by the square root of the tiles: nine against its own count), so a cast is worth
// about what it was. The cast (`spells.ts`), its passives (`spellPassiveFx.ts`), the aim's snap (`spellAim.ts`), the preview and the
// effects (`render/fxPlace.ts` `spellTiles`) and the spell's card (`spellStats.ts`) all read this one table.
//
// Pure rules: no Pixi, no DOM, no randomness.

import type { SpellId } from './spells';

/** The shapes. Up the board is towards the foes' side (lower v): the heroes stand on its near rows. */
export type Reach =
  /** The 3x3 round the tile. */
  | 'square3'
  /** The 5x5 round it. */
  | 'square5'
  /** The tile alone. */
  | 'tile'
  /** The tile and the four beside it (five). */
  | 'cross'
  /** The tile and two either way along its row and its column (nine). */
  | 'bigCross'
  /** Every tile within two steps (thirteen). */
  | 'diamond'
  /** The eight round the tile, not the tile itself. */
  | 'ring'
  /** The tile, then three and five tiles wider each row up the board (nine). */
  | 'cone'
  /** The tile and two either side along its row (five). */
  | 'bar'
  /** The tile and the three beyond it up its column (four). */
  | 'lance'
  /** The whole column, the whole row (the Lance's, the Sunbeam's). */
  | 'column'
  | 'row';

/** The tiles each shape covers, for its count (the whole column and row count as a board's depth and width, eleven and eight). */
export const REACH_TILES: Readonly<Record<Reach, number>> = { square3: 9, square5: 25, tile: 1, cross: 5, bigCross: 9, diamond: 13, ring: 8, cone: 9, bar: 5, lance: 4, column: 11, row: 8 };

/** The words a card says for each shape. */
export const REACH_WORDS: Readonly<Record<Reach, string>> = {
  square3: 'a 3x3',
  square5: 'a 5x5',
  tile: 'one tile',
  cross: 'a cross of five tiles',
  bigCross: 'a cross five tiles each way',
  diamond: 'a diamond five tiles across',
  ring: 'the ring of eight tiles round the tapped one',
  cone: 'a cone of nine tiles opening up the board',
  bar: 'a bar five tiles across',
  lance: 'a lance four tiles up the board',
  column: 'the whole column',
  row: 'the whole row',
};

/** A spell's reach: its shape, how much harder (over 1) or softer (under 1) it strikes, heals or holds than at its old 3x3, and why. */
export interface SpellReach {
  reach: Reach;
  scale: number;
  why: string;
}

/** The fairness rule: nine tiles against the shape's own, square-rooted (a 5x5 strikes 0.6 as hard, a cross of five 1.34). */
export const fairScale = (r: Reach): number => Math.round(Math.sqrt(9 / REACH_TILES[r]) * 100) / 100;
const by = (reach: Reach, why: string, scale = fairScale(reach)): SpellReach => ({ reach, scale, why });

/** The spells whose reach is not the 3x3 (the table in the note). A spell not listed reaches the 3x3 round its tile, as ever (and a spell
 *  that goes everywhere, a wall or one that lands exactly where it is put keeps its own rule: `spells.ts`). */
export const REACH: Readonly<Partial<Record<SpellId, SpellReach>>> = {
  // (the ones reworked by OWNER-LIST C)
  meteor: by('diamond', 'a rock from the sky blasts a round crater, wider than a square and softer at its edge'),
  poison: by('square5', 'a cloud drifts wide and thin: more foes breathe it, each bite lighter'),
  frost: by('ring', 'a nova bursts outward from where it is cast: tap a hero, and the foes round it freeze', 1),
  hex: by('cone', 'a curse spoken up the board spreads as it goes, as a voice does'),
  shatter: by('cross', 'a heavy blow at one point, cracking out along the four ways from it'),
  gale: by('bar', 'a gust is a front of wind across the board: a line of fewer foes, thrown further (its share lengthens the throw)'),
  snare: by('lance', 'thorns run along the ground up one column: fewer foes, held half as long again'),
  inferno: by('square5', 'the whole ground round the tile erupts: wide, and lighter on each foe (0.7, over the rule\'s 0.6: the foes stand bunched, so the wider ground strikes fewer more than the rule expects; measured)', 0.7),
  cinders: by('cone', 'sparks blown up the board from the tapped tile, spreading as they fly'),
  hail: by('square5', 'a hailstorm falls wide over the field: light stones on many foes'),
  staticShock: by('bigCross', 'static runs along the lines of the ground, two tiles each way', 1),
  wilt: by('diamond', 'a blight spreads round the tile, thinning as it goes'),
  fallingStar: by('cross', 'a small star lands hard on a point and splashes to the four tiles beside it'),
  squall: by('square5', 'rain falls wide: more heroes under it, each mended more gently'),
  smite: by('tile', 'a bolt from above strikes the one tile it is aimed at: no longer the sturdiest foe of a 3x3, so it lands a little harder', 1.15),
  // (the spells that always reached their own line: their shape named here, so the preview and the cards say it)
  lance: by('column', 'a beam of light down a whole column', 1),
  spearThrow: by('column', 'a spear thrown down a column at the foe nearest your heroes', 1),
  ballLightning: by('column', 'a ball of lightning rolling down a column', 1),
  boneSpear: by('column', 'a spear of bone through every foe in a column', 1),
  sunbeam: by('row', 'a beam of sun along a whole row', 1),
  briarLash: by('row', 'a lash of briars along a whole row', 1),
  comet: by('row', 'a comet crossing a whole row', 1),
  glacier: by('row', 'a row turned to ice', 1),
};

/** A spell's reach (the 3x3 for a spell not in the table). */
export const reachOf = (id: SpellId): Reach => REACH[id]?.reach ?? 'square3';
/** How hard a spell strikes, heals or holds against its old 3x3 (1 for a spell not in the table). */
export const reachScale = (id: SpellId): number => REACH[id]?.scale ?? 1;

/** Whether a fighter (or tile) at `x` lies in shape `r` cast on (u, v). */
export function inReach(r: Reach, x: { u: number; v: number }, u: number, v: number): boolean {
  const du = x.u - u;
  const dv = x.v - v;
  const a = Math.abs(du);
  const d = Math.abs(dv);
  switch (r) {
    case 'square3': return a <= 1 && d <= 1;
    case 'square5': return a <= 2 && d <= 2;
    case 'tile': return a === 0 && d === 0;
    case 'cross': return a + d <= 1;
    case 'bigCross': return (du === 0 && d <= 2) || (dv === 0 && a <= 2);
    case 'diamond': return a + d <= 2;
    case 'ring': return a <= 1 && d <= 1 && a + d > 0;
    // (up the board is lower v: the row cast on is the cone's point, each row further up one tile wider either side)
    case 'cone': return dv <= 0 && dv >= -2 && a <= -dv;
    case 'bar': return dv === 0 && a <= 2;
    case 'lance': return du === 0 && dv <= 0 && dv >= -3;
    case 'column': return du === 0;
    case 'row': return dv === 0;
  }
}

/** The tiles of shape `r` cast on (u, v) that lie on a board `w` by `d` (in no special order). */
export function reachTilesOn(r: Reach, u: number, v: number, w: number, d: number): { u: number; v: number }[] {
  const out: { u: number; v: number }[] = [];
  const [u0, u1, v0, v1] = r === 'column' ? [u, u, 0, d - 1] : r === 'row' ? [0, w - 1, v, v] : [u - 2, u + 2, v - 3, v + 2];
  for (let y = Math.max(0, v0); y <= Math.min(d - 1, v1); y++)
    for (let x = Math.max(0, u0); x <= Math.min(w - 1, u1); x++) if (inReach(r, { u: x, v: y }, u, v)) out.push({ u: x, v: y });
  return out;
}

/** A spell's reach in a card's words ("a 5x5", "a cone of nine tiles opening up the board"). */
export const reachWords = (id: SpellId): string => REACH_WORDS[reachOf(id)];
