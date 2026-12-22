// FIX-PAID 2 (docs/notes/fix-paid-moves.md): a hero's walk on the tick, and every thing that quickens a hero's step with what it promises.
// Pure: `moves.ts` prints the count from it and `test/fix-paid-moves.test.ts` holds the rule to it.
import { ARMIES } from '../../src/sim/armies';
import { deployTiles } from '../../src/sim/autoplay';
import { canPlace, place, stepTo, TICK_MS, type Battle, type Unit } from '../../src/sim/battle';
import { tileAt } from '../../src/sim/board';
import { newCastle, type Castle } from '../../src/sim/castle';
import { emptyStats } from '../../src/sim/equipment';
import { FORM } from '../../src/sim/formations';
import { KIT } from '../../src/sim/kits/effects';
import { armyRun, startStage } from '../../src/sim/run';
import { RUNE_STATS } from '../../src/sim/runes';
import { HASTE_MULT } from '../../src/sim/spells';
import { CHARGE } from '../../src/sim/tactics';
import { PERK } from '../../src/sim/traitPerks';
import { HEROES } from '../../src/sim/units';

/** How a source is laid on the fight before the walk. */
export type Lay = (b: Battle, me: Unit) => void;
export const stat = (v: number): Lay => (_b, me) => void (me.eq = { ...emptyStats(), ...(me.eq ?? {}), moveSpeed: (me.eq?.moveSpeed ?? 0) + v });
export const haste: Lay = (_b, me) => void (me.hasteUntil = Number.MAX_SAFE_INTEGER);
export const trait = (k: number): Lay => (b) => void (b.traits = { ...(b.traits ?? {}), speed: k } as Battle['traits']);
export const pace = (k: number): Lay => (b) => void (b.twist = { ...(b.twist ?? {}), pace: k } as Battle['twist']);

/** The time a hero takes to walk `steps` tiles back and forth between two plain, level tiles, acting on the tick. */
export function walkMs(kind: string, lay: Lay | null, castle: Castle = newCastle(), steps = 300): number {
  const b = startStage(armyRun(7, ARMIES[0].id, [...HEROES], castle));
  const plain = (u: number, v: number): boolean => {
    const t = tileAt(b.board, u, v);
    return !!t && !t.ground && !t.trap && canPlace(b, kind, u, v, 1);
  };
  const spot = deployTiles(b.board).find(([u, v]) => plain(u, v) && plain(u + 1, v) && tileAt(b.board, u, v)!.h === tileAt(b.board, u + 1, v)!.h);
  if (!spot) throw new Error('no two plain tiles side by side');
  const [u0, v0] = spot;
  place(b, kind, u0, v0, 1);
  const me = b.units.find((x) => x.tag === 1)!;
  // (the walk's own pace alone: no kit state of the hero's, no perk of the party's)
  delete me.kx;
  delete b.perk;
  lay?.(b, me);
  for (let n = 0; n < steps; n++) {
    stepTo(b, me, v0 * b.board.w + (me.u === u0 ? u0 + 1 : u0), []);
    b.t = Math.ceil(me.busyUntil / TICK_MS) * TICK_MS;
  }
  return b.t;
}

/** Every source that quickens a hero's step, with what it promises (x1.06 is "+6% move speed"). Those the fight holds as a number in
 *  the step's own product and that this tool cannot raise by a field alone (a formation, a tactic, a perk's moment, a passive's march,
 *  the werewolf's shape) are laid as that number on the same product, which is all `stepTo` reads of them. */
export const SOURCES: readonly { name: string; k: number; lay: Lay }[] = [
  { name: 'kit stat +2% (a Boon or kit piece)', k: 1.02, lay: stat(0.02) },
  { name: 'kit stat +3%', k: 1.03, lay: stat(0.03) },
  { name: 'glyph Swiftfoot +4%', k: 1.04, lay: stat(0.04) },
  { name: 'kit stat +5%', k: 1.05, lay: stat(0.05) },
  { name: 'talent node +6% (Footwork and its like)', k: 1.06, lay: stat(0.06) },
  { name: 'kit stat +8%', k: 1.08, lay: stat(0.08) },
  { name: `rune Gale I +${Math.round((RUNE_STATS.gale.moveSpeed ?? 0) * 100)}%`, k: 1 + (RUNE_STATS.gale.moveSpeed ?? 0), lay: stat(RUNE_STATS.gale.moveSpeed ?? 0) },
  { name: 'talent Fleet Hooves +12%', k: 1.12, lay: stat(0.12) },
  { name: 'talent +6% with a Gale I rune (+16%)', k: 1.16, lay: stat(0.16) },
  { name: 'kit stat +20%', k: 1.2, lay: stat(0.2) },
  { name: 'trait speed x1.03 (old tiers)', k: 1.03, lay: trait(1.03) },
  { name: `perk Trailblazers x${PERK.TRAIL_SPEED}`, k: PERK.TRAIL_SPEED, lay: trait(PERK.TRAIL_SPEED) },
  { name: `perk Frenzy, one stack x${1 + PERK.FRENZY_PER}`, k: 1 + PERK.FRENZY_PER, lay: trait(1 + PERK.FRENZY_PER) },
  { name: 'trait speed x1.05 (old tiers)', k: 1.05, lay: trait(1.05) },
  { name: 'trait speed x1.08 (old tiers)', k: 1.08, lay: trait(1.08) },
  { name: `perk Spearhead x${PERK.SPEARHEAD}`, k: PERK.SPEARHEAD, lay: trait(PERK.SPEARHEAD) },
  { name: 'twist Haste x1.15 (everyone)', k: 1.15, lay: pace(1.15) },
  { name: `tactic Charge x${CHARGE.MOVE}`, k: CHARGE.MOVE, lay: trait(CHARGE.MOVE) },
  { name: `kit: the hunter's shape x${KIT.HUNTER_QUICK}`, k: KIT.HUNTER_QUICK, lay: trait(KIT.HUNTER_QUICK) },
  { name: 'Boon: the Huntmaster\'s Harness x1.25', k: 1.25, lay: trait(1.25) },
  { name: `formation Spearhead x${FORM.SPEAR_MOVE}`, k: FORM.SPEAR_MOVE, lay: trait(FORM.SPEAR_MOVE) },
  { name: `perk Apex x${PERK.APEX_SPEED}`, k: PERK.APEX_SPEED, lay: trait(PERK.APEX_SPEED) },
  { name: `haste x${HASTE_MULT}`, k: HASTE_MULT, lay: haste },
  { name: 'haste overdriven x2', k: 2, lay: trait(2) },
  { name: 'spell passive: the march x2.5', k: 2.5, lay: trait(2.5) },
];
