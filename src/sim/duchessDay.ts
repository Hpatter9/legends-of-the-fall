// DUCHESS-EIDOLON, day to day (docs/design/duchess-eidolon.md; docs/notes/duchess-eidolon.md, stage 4): how she has grown by the Eidolons bound, the line said of each new look, the
// hero she goes to when she is tapped in a fight, and the one she stands beside. All of it behind `SEVENTH`. Pure rules: no Pixi, no DOM.

import type { Battle, Unit } from './battle';
import { tiredHeal } from './foesTire';
import { fallenHeroes, reviveIn } from './lives';
import type { Meta } from './meta';
import { SEVENTH } from './seventh';
import { boundOf } from './warHorn';

/** Her four looks: a kid, then more of what she is at two, four and six Eidolons bound (her own binding is not counted). */
export type DuchessLook = 1 | 2 | 3 | 4;
export function duchessLook(m: Meta | null | undefined): DuchessLook {
  if (!SEVENTH.on || !m) return 1;
  const n = boundOf(m).filter((id) => id !== 'duchess').length;
  return n >= 6 ? 4 : n >= 4 ? 3 : n >= 2 ? 2 : 1;
}

/** What is said at the camp the first time each look is seen (docs/design/duchess-script.md, 8). */
export const LOOK_LINES: Partial<Record<DuchessLook, string>> = {
  2: 'Duchess’s coat has come in thick this year, and it is only autumn.',
  3: 'Her horns have grown. The stable boy has measured them twice against the door.',
  4: 'There are lights in her coat, like dew. They do not go out when she comes in by the fire.',
};
/** The line due now, if her look is one not yet told of. One passed over (a save that had six bound already) is not told of late. */
export function lookLineDue(m: Meta): string | undefined {
  const look = duchessLook(m);
  return look > (m.duchessLook ?? 1) ? LOOK_LINES[look] : undefined;
}
/** It has been shown (the caller saves). */
export const lookTold = (m: Meta): void => void (m.duchessLook = duchessLook(m));

/** Whether she is on the field herself in this fight: the rare visit, or a guest of a quest battle (the Old Road, the Long Barn). The goat at the page's
 *  edge then stays away from the moment the fight is set up, and no vigil is kept: there is only one of her. */
export const onTheField = (b: Battle): boolean => !!b.duchess || ['duchess', 'guestDuchess'].includes(b.rules?.protect?.kind ?? '');

/** What she gives back to the hero she goes to: a share of its health, as the cabbage gave. */
export const DUCHESS_MEND = 0.1;

/** The hero worst hurt: the lowest share of health among the standing heroes, or none when nobody is hurt. */
export function worstHurt(b: Battle): Unit | undefined {
  let best: Unit | undefined;
  for (const u of b.units) {
    if (!u.alive || u.side !== 'hero' || u.owner !== undefined || u.id === b.guard || u.def === 'duchess' || u.hp >= u.maxHp) continue;
    if (!best || u.hp / u.maxHp < best.hp / best.maxHp) best = u;
  }
  return best;
}

/** She has reached the hero she set out to: it is mended, or, if it has fallen or is whole by now, the one worst hurt is. */
export function goatMend(b: Battle, id: number): Unit | undefined {
  if (b.phase !== 'fight') return undefined;
  const meant = b.units.find((x) => x.id === id);
  const u = meant?.alive && meant.hp < meant.maxHp ? meant : worstHurt(b);
  if (!u) return undefined;
  const amount = Math.min(u.maxHp - u.hp, Math.max(1, Math.round(u.maxHp * DUCHESS_MEND * tiredHeal(u))));
  u.hp += amount;
  b.spells.events.push({ kind: 'heal', to: u.id, amount });
  return u;
}

/** A hero who has fallen and will not be raised in this fight: she goes and stands beside it (the first of them). */
export const fallenForGood = (b: Battle): Unit | undefined => (b.phase === 'fight' ? fallenHeroes(b).find((u) => reviveIn(b, u) === null) : undefined);

/** The Shop's three costumes were painted on the goat she was: one who owns any is told once, in one line, that they are being made again (they stay owned: `iapRules.ts`). The line, or none. */
export const COSTUMES_ANEW = 'The costumes you own for Duchess are being made anew. They are still yours.';
export function costumesAnew(m: { costumesTold?: true }, owned: (entitlement: string) => boolean): string | undefined {
  if (!SEVENTH.on || m.costumesTold || !['duchess_regalia', 'duchess_knight', 'duchess_lantern'].some(owned)) return undefined;
  m.costumesTold = true;
  return COSTUMES_ANEW;
}
