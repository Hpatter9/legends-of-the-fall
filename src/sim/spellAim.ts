// The soft snap for aiming the king's spells (KING-SPELLS batch 1, `docs/notes/king-spells-b1.md`). A thumb on an isometric grid of moving
// fighters lands a tile or so off, so when the player taps or drops a spell on a tile, its reach (a 3x3, or its own shape: `spellShapes.ts`) slides by at most one tile to where it catches
// the most: foes for a harm spell, the hurt for a heal, heroes for a buff, a fallen hero for Resurrect, the fullest column for Light Lance. It
// moves only when the slid spot catches strictly more than the tile itself; between equals it keeps the nearest, then the board's order.
// Blink, the wolves, the decoys and the walls of ice and bone land exactly where they are put (KING-SPELLS batch 4 added the schools' new spells). The page calls `snapSpell` for the preview and again for the cast, so what the player
// sees is what is cast; the cast still goes through `castSpell` on the snapped tile (and so into the fight's log), so a replay is the same.
//
// Pure rules: no Pixi, no DOM, no randomness.

import { tileAt } from './board';
import { defOf, type Battle, type Unit } from './battle';
import { fallenFoesIn, fallenIn, SPELLS, type SpellId } from './spells';
import { inReach, reachOf } from './spellShapes';

/** The spells whose reach is on foes. */
const HARM: ReadonlySet<SpellId> = new Set(['meteor', 'smite', 'chain', 'poison', 'frost', 'hex', 'deepfreeze', 'starfall', 'firewall', 'shatter', 'gale', 'snare', 'charm', 'venom', 'drain',
  // (KING-FIRST 1)
  'shieldBash', 'ember', 'cinders', 'inferno', 'sunspark', 'viperStrike',
  // (KING-FIRST 5)
  'iceShard', 'hail', 'spark', 'staticShock', 'thornDart', 'wilt', 'moonbeam', 'fallingStar', 'graveBolt', 'deathMark', 'gravityWell']);
/** Whether a spell harms foes where it lands (its preview shows red): those whose reach is on foes, and the lines and walls that strike. */
export const harmsFoes = (id: SpellId): boolean => HARM.has(id) || ['lance', 'spearThrow', 'ballLightning', 'boneSpear', 'sunbeam', 'briarLash', 'comet', 'glacier', 'firewall', 'pikeWall', 'flameLeap', 'corpseBurst', 'shieldBash', 'spark', 'sunspark'].includes(id);
/** The spells that land exactly where they are put. */
const EXACT: ReadonlySet<SpellId> = new Set(['blink', 'wolves', 'mirage', 'icewall', 'bonewall', 'pikeWall', 'flameLeap', 'armyOfDead', 'corpseBurst']);

/** In the spell's own reach round (u, v) (OWNER-LIST C, `spellShapes.ts`: a 3x3 for most). */
const inIt = (id: SpellId, x: { u: number; v: number }, u: number, v: number) => inReach(reachOf(id), x, u, v);

/** What a spell centred on (u, v) would catch, as a score (0 for nothing). */
export function aimScore(b: Battle, id: SpellId, u: number, v: number): number {
  const alive = (side: Unit['side']) => b.units.filter((x) => x.alive && x.side === side && !x.under);
  if (id === 'lance' || id === 'spearThrow' || id === 'ballLightning' || id === 'boneSpear') return alive('foe').filter((x) => x.u === u).length;
  if (id === 'sunbeam' || id === 'briarLash' || id === 'comet' || id === 'glacier') return alive('foe').filter((x) => x.v === v).length;
  if (id === 'raisedead') return fallenFoesIn(b, u, v).length;
  if (HARM.has(id)) return alive('foe').filter((x) => inIt(id, x, u, v)).length;
  if (id === 'resurrect' || id === 'phoenix') return fallenIn(b, u, v) ? 1 : 0;
  const heroes = alive('hero').filter((x) => inIt(id, x, u, v) && !defOf(x).summon);
  // (a heal is worth what it gives back: the health missing, in shares of each hero; a buff or a shield counts the heroes)
  if (id === 'heal' || id === 'renewal' || id === 'hearthfire' || id === 'mendingFrost' || id === 'rosewater' || id === 'squall') return heroes.reduce((n, x) => n + (1 - x.hp / x.maxHp), 0);
  return heroes.length;
}

/** The tile a spell put on (u, v) is cast on: that tile, or a neighbour that catches strictly more. */
export function snapSpell(b: Battle, id: SpellId, u: number, v: number): [number, number] {
  if (SPELLS[id].target === 'all' || EXACT.has(id) || !tileAt(b.board, u, v)) return [u, v];
  let top: [number, number] = [u, v];
  let best = aimScore(b, id, u, v);
  let far = 0;
  for (let dv = -1; dv <= 1; dv++)
    for (let du = -1; du <= 1; du++) {
      // (Light Lance's line is a column: only sideways steps change what it hits)
      if ((du === 0 && dv === 0) || (['lance', 'spearThrow', 'ballLightning', 'boneSpear'].includes(id) && dv !== 0) || (['sunbeam', 'briarLash', 'comet', 'glacier'].includes(id) && du !== 0) || !tileAt(b.board, u + du, v + dv)) continue;
      const s = aimScore(b, id, u + du, v + dv);
      // (among equals a straight step beats a diagonal one)
      const d = Math.abs(du) + Math.abs(dv);
      if (s > best + 1e-9 || (s > aimScore(b, id, u, v) + 1e-9 && Math.abs(s - best) <= 1e-9 && d < far)) {
        best = s;
        far = d;
        top = [u + du, v + dv];
      }
    }
  return top;
}
