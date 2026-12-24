// SPELL-AIM (docs/notes/spell-aim.md; the owner: "the kings spells locations dont show as well so it's hard to tell where they are hitting.
// it should highlight the ground and the characters it's hitting"). What a king's spell aimed at a tile would strike, for the board to show
// as the player aims and as it lands: the tiles it reaches (`spellTiles`, the sim's own shape from `spellShapes.ts` at the cast's own top
// rank, `spellGrade`), every tile of the board for a spell over the whole field, and the fighters it would touch, each with how
// (harmed, healed or bolstered), picked by the same rules `castSpell` picks by: the foes in the reach, the sturdiest of them, the nearest,
// the column's foe nearest the heroes, the chain's leaps, the low ground's foes, the heroes in the reach, the most wounded hero.
// `test/spell-aim.test.ts` casts every spell and holds the fighters it touched to the ones marked here.
//
// Looks only, and pure: no Pixi, no DOM; nothing here changes the fight.

import { tileAt, type At } from './sim/board';
import { apart, defOf, type Battle, type Unit } from './sim/battle';
import { hasAil } from './sim/ailments';
import { CHAIN_JUMPS, CHAIN_REACH, EYE_COUNT, QUAKE_LOW, RIDER_SPOTS, SHOWER_SPOTS, SPELLS, STRIKES, WELL_REACH, WELL_TOP, spellGrade, type SpellId } from './sim/spells';
import { inReach, reachOf } from './sim/spellShapes';
import { harmsFoes } from './sim/spellAim';
import { spellTiles } from './render/fxPlace';
import { CAST_LOOKS, SCHOOL_COLOUR } from './kingCastRules';

/** How a marked fighter is touched: harmed (a foe, red), healed (green) or bolstered (a shield, a haste, a rally: gold). */
export type AimHow = 'harm' | 'heal' | 'buff';
export interface AimPlan {
  /** The tiles the spell reaches (every tile of the board for a spell over the whole field). */
  tiles: At[];
  /** It goes over the whole field (the tiles are the board's, lit more softly). */
  whole: boolean;
  /** The fighters it would touch, by id, and how. */
  hits: { id: number; how: AimHow }[];
  /** The light's colour: the spell's school's (`kingCastRules.ts`). */
  colour: number;
  /** The spell harms where it lands (its tiles' edge is drawn warmer). */
  harm: boolean;
}

/** The blessings that mend (green); the other blessings bolster (gold). */
const HEALS: ReadonlySet<SpellId> = new Set<SpellId>(['heal', 'hearthfire', 'mendingFrost', 'rosewater', 'squall', 'renewal', 'radiance', 'dawn', 'cleanse', 'resurrect', 'phoenix']);
/** The colours of the marks on the fighters. */
/** FIX-EYES: the mark over each fighter an aimed spell would touch has its own shape as well as its colour, for an eye that does not tell red
 *  from green: a point down at one it harms, a cross over one it heals, a point up over one it raises. Corners round the middle, x then y. */
export const AIM_HOW_SHAPE: Readonly<Record<AimHow, readonly number[]>> = {
  harm: [-10, -9, 10, -9, 0, 4],
  heal: [-3.4, -12, 3.4, -12, 3.4, -5.9, 9.5, -5.9, 9.5, 0.9, 3.4, 0.9, 3.4, 7, -3.4, 7, -3.4, 0.9, -9.5, 0.9, -9.5, -5.9, -3.4, -5.9],
  buff: [-10, 4, 0, -9, 10, 4],
};
export const AIM_HOW_COLOUR: Readonly<Record<AimHow, number>> = { harm: 0xff3b30, heal: 0x5dff8a, buff: 0xffd34a };

const foesOf = (b: Battle) => b.units.filter((x) => x.alive && x.side === 'foe');
const heroesOf = (b: Battle) => b.units.filter((x) => x.alive && x.side === 'hero');
/** The heroes on the board who are not conjured, nor the king (`realHeroes` in `spells.ts`). */
const realHeroes = (b: Battle) => heroesOf(b).filter((x) => x.id !== 0 && !defOf(x).summon);
const in3 = (x: At, u: number, v: number) => Math.abs(x.u - u) <= 1 && Math.abs(x.v - v) <= 1;
const sturdiest = (xs: Unit[]) => [...xs].sort((x, y) => y.hp - x.hp || x.id - y.id);
const nearest = (xs: Unit[], at: At) => [...xs].sort((x, y) => apart(x, at) - apart(y, at) || x.id - y.id);
const mostWounded = (b: Battle) => heroesOf(b).filter((x) => !defOf(x).summon).sort((x, y) => x.hp / x.maxHp - y.hp / y.maxHp || x.id - y.id)[0];

/** The fighters a spell cast on (u, v) would touch, as `castSpell` picks them (no passive: a chosen passive plays the spell its own way). */
export function aimHits(b: Battle, id: SpellId, u: number, v: number, top = spellGrade(b, id).top): Unit[] {
  const foes = foesOf(b);
  const reach = reachOf(id);
  const inR = (x: At) => inReach(reach, x, u, v);
  const k = STRIKES[id];
  if (k) {
    if (k.shape === 'area') return foes.filter(inR);
    if (k.shape === 'row') return foes.filter((y) => y.v === v);
    if (k.shape === 'col') return foes.filter((y) => y.u === u);
    if (k.shape === 'near') {
      const first = nearest(foes.filter((y) => in3(y, u, v)), { u, v })[0];
      const more = top && id === 'spark' ? nearest(foes.filter((y) => y !== first && apart(y, { u, v }) <= 3), { u, v }).slice(0, 1) : [];
      return first ? [first, ...more] : [];
    }
    return sturdiest(foes.filter((y) => in3(y, u, v))).slice(0, 1);
  }
  switch (id) {
    // (the foes in the spell's reach: its own shape)
    case 'meteor': case 'poison': case 'frost': case 'hex': case 'shatter': case 'gale': case 'snare': case 'inferno': case 'cinders': case 'fallingStar':
      return foes.filter(inR);
    case 'smite':
      return sturdiest(foes.filter(inR)).slice(0, 1);
    case 'deepfreeze':
      return sturdiest(foes.filter((y) => in3(y, u, v))).slice(0, top ? 2 : 1);
    case 'ember': case 'viperStrike': case 'venom':
      return sturdiest(foes.filter((y) => in3(y, u, v))).slice(0, 1);
    case 'drain': {
      // (the sturdiest foe, and the most wounded hero mended by the harm done; at the top rank the heroes in its 3x3 too)
      const x = sturdiest(foes.filter((y) => in3(y, u, v)))[0];
      const low = x && mostWounded(b);
      return x ? [x, ...(low ? [low] : []), ...(top ? heroesOf(b).filter((h) => h !== low && in3(h, u, v)) : [])] : [];
    }
    case 'charm':
      return sturdiest(foes.filter((y) => in3(y, u, v) && (y.size ?? 1) <= 1)).slice(0, 1);
    case 'shieldBash':
      return nearest(foes.filter((y) => in3(y, u, v)), { u, v }).slice(0, 1);
    case 'sunspark': {
      // (the foe nearest the tile, and the most wounded hero mended by part of the harm)
      const x = nearest(foes.filter((y) => in3(y, u, v)), { u, v })[0];
      const low = x && mostWounded(b);
      return x ? [x, ...(low ? [low] : [])] : [];
    }
    case 'starfall': {
      // (the foes under any of its meteors: five 3x3s in a cross, two more at the top rank)
      const spots = [...SHOWER_SPOTS, ...(top ? RIDER_SPOTS : [])].map(([du, dv]) => ({ u: u + du, v: v + dv })).filter((p) => tileAt(b.board, p.u, p.v));
      return foes.filter((y) => spots.some((p) => in3(y, p.u, p.v)));
    }
    case 'chain': {
      // (the first foe nearest the tile in its 3x3, then each leap to the nearest not yet struck within its reach)
      const out: Unit[] = [];
      let at = nearest(foes.filter((y) => in3(y, u, v)), { u, v })[0];
      const jumps = CHAIN_JUMPS + (top ? 1 : 0);
      for (let n = 0; at && n <= jumps; n++) {
        out.push(at);
        if (n === jumps) break;
        const from: Unit = at;
        at = nearest(foes.filter((x) => !out.includes(x) && apart(x, from) <= CHAIN_REACH), from)[0];
      }
      return out;
    }
    case 'lance': case 'ballLightning': case 'boneSpear':
      return foes.filter((y) => y.u === u);
    case 'spearThrow': {
      const heroes = realHeroes(b);
      const near = (x: Unit) => Math.min(99, ...heroes.map((h) => apart(h, x)));
      return foes.filter((y) => y.u === u).sort((y, z) => near(y) - near(z) || y.id - z.id).slice(0, top ? 2 : 1);
    }
    case 'sunbeam':
      return foes.filter((y) => Math.abs(y.v - v) <= (top ? 1 : 0));
    case 'glacier':
      return foes.filter((y) => y.v === v);
    case 'quake':
      return foes.filter((y) => tileAt(b.board, y.u, y.v)!.h <= QUAKE_LOW + (top ? 1 : 0));
    case 'absoluteZero': case 'eclipse':
      return foes;
    case 'eyeOfStorm':
      return sturdiest(foes).slice(0, top ? 10 : EYE_COUNT);
    case 'gardensDue':
      return foes.filter((y) => hasAil(y, 'poison', b.t) || hasAil(y, 'curse', b.t) || (y.weakUntil !== undefined && y.weakUntil > b.t));
    case 'thunderclap':
      return foes.filter((y) => b.units.some((h) => h.alive && h.side === 'hero' && h.id !== 0 && apart(h, y) <= 1));
    case 'gravityWell':
      return foes.filter((y) => apart(y, { u, v }) <= (top ? WELL_TOP : WELL_REACH) && apart(y, { u, v }) > 0);
    case 'flameLeap': {
      // (the hero nearest the tile leaps onto it, and the foes beside it are struck)
      const leaper = nearest(realHeroes(b), { u, v })[0];
      return [...(leaper ? [leaper] : []), ...foes.filter((y) => apart(y, { u, v }) <= 1)];
    }
    case 'blink': {
      // (the most wounded hero leaps to the tile)
      const x = mostWounded(b);
      return x ? [x] : [];
    }
    case 'pikeWall': {
      const wall = spellTiles(b.board, id, u, v, top ? 3 : 1);
      return foes.filter((y) => wall.some((w) => apart(w, y) <= 1));
    }
    case 'corpseBurst': {
      const dead = b.units.filter((x) => !x.alive && x.side === 'foe' && in3(x, u, v));
      return foes.filter((y) => dead.some((d) => apart(y, d) <= 1));
    }
    // (the blessings on the heroes in the reach)
    case 'heal': case 'haste': case 'shield': case 'hearthfire': case 'heatHaze': case 'frostArmour': case 'thornMantle': case 'mendingFrost':
    case 'rosewater': case 'squall': case 'foresight': case 'cleanse': case 'renewal':
      return heroesOf(b).filter(inR);
    // (the blessings on every hero)
    case 'rally': case 'bulwark': case 'warcry': case 'unbroken': case 'radiance': case 'seaSpray': case 'timeSlip': case 'dawn':
      return heroesOf(b);
    case 'ironSkin': {
      const x = mostWounded(b);
      return x ? [x] : [];
    }
    // (what touches no fighter standing: walls, summons, the fallen raised, a leap)
    default:
      return [];
  }
}

/** The whole plan for the board: the tiles, the fighters and their marks, the colour. */
export function aimPlan(b: Battle, id: SpellId, u: number, v: number): AimPlan {
  const top = spellGrade(b, id).top;
  const whole = SPELLS[id].target === 'all';
  const tiles: At[] = [];
  if (whole) {
    for (let y = 0; y < b.board.d; y++) for (let x = 0; x < b.board.w; x++) if (tileAt(b.board, x, y)) tiles.push({ u: x, v: y });
  } else tiles.push(...spellTiles(b.board, id, u, v, top ? 3 : 1));
  const harm = harmsFoes(id) || (whole && foeSpell(id));
  const how: AimHow = HEALS.has(id) ? 'heal' : 'buff';
  const hits = aimHits(b, id, u, v, top).map((x) => ({ id: x.id, how: x.side === 'foe' ? ('harm' as const) : how }));
  // (ORACLE-STILL: the first Renewal of a fight freezes every foe, wherever it is cast)
  if (id === 'renewal' && !b.spells.renewalStill) hits.push(...foesOf(b).map((x) => ({ id: x.id, how: 'harm' as const })));
  return { tiles, whole, hits, colour: SCHOOL_COLOUR[CAST_LOOKS[id].school], harm };
}
/** A spell over the whole field that falls on the foes. */
const foeSpell = (id: SpellId) => ['quake', 'absoluteZero', 'eclipse', 'eyeOfStorm', 'gardensDue', 'thunderclap'].includes(id);

/** The tiles of a plan as keys, to light and to compare. */
export const tileKeys = (tiles: readonly At[]): string[] => tiles.map((t) => `${t.u},${t.v}`).sort();

/** FIX-FIRST-HOUR: the side a spell is aimed at, from the fighters it would touch (`aimHits` on a foe's tile): the foes when it touches
 *  any foe (a strike, even one that also mends a hero), else the heroes. The tutorial's ring frames that side. */
export const aimSide = (touched: readonly string[]): 'foe' | 'hero' => (touched.includes('foe') ? 'foe' : 'hero');
