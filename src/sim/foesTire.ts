// FOES-TIRE (docs/notes/foes-tire.md), the owner's yes to `fix-late-game-proposals.md`: in a long fight the foes' healing fades. Whole for the
// first minute, then less each tick, and nothing from two and a half minutes on. A late party's healer foes (the Wildwood, the Yokai, the
// Golems) could mend as fast as the heroes struck, and the fight stood still for up to ten minutes. The heroes' healing is never touched,
// nor a foe that rises again or a boss's one mending as it changes form. A fight over inside a minute is as it was, a duel among them
// (sixty seconds at most). Behind its own switch, as the fight's other rules are. Pure rules: no Pixi, no DOM, no randomness.

import type { Battle, BattleEvent, Unit } from './battle';

/** The switch (off: a fight as it was, for the measure and the recorded fights). */
export const FOES_TIRE = { on: true };
/** When the fading begins and when nothing is left (the fight's own clock, ms). */
export const TIRE = { FROM: 60_000, TO: 150_000 };

/** The share of a foe's healing left at a moment of the fight: 1 to the first minute, 0 from `TIRE.TO`. */
export const tireShare = (t: number): number => (!FOES_TIRE.on || t <= TIRE.FROM ? 1 : Math.max(0, 1 - (t - TIRE.FROM) / (TIRE.TO - TIRE.FROM)));

/** Each tick past the first minute: what is left of healing, kept on the battle for `mendUnit`'s callers through the unit healed. */
export function tickTire(b: Battle): void {
  if (!FOES_TIRE.on || b.t <= TIRE.FROM) return;
  const left = tireShare(b.t);
  // (every foe, the ones called up a moment ago too; a foe turned to the heroes' side heals whole)
  for (const u of b.units) {
    if (u.side === 'foe') u.tired = left;
    else if (u.tired !== undefined) delete u.tired;
  }
}

/** The page's word for it, once a fight: the first time a foe heals after the fading began. Not in a fight whose foes do not heal, where it would
 *  mean nothing. */
export function tellTire(b: Battle, out: BattleEvent[]): void {
  if (!FOES_TIRE.on || b.t <= TIRE.FROM || b.tireTold) return;
  const foes = new Set(b.units.filter((u) => u.side === 'foe').map((u) => u.id));
  if (!out.some((e) => e.kind === 'heal' && e.amount > 0 && foes.has(e.to))) return;
  b.tireTold = true;
  out.push({ kind: 'tire' });
}

/** What the page says as it begins. */
export const TIRE_WORDS = 'The foes tire: their healing fades.';

/** The multiplier on a unit's healing now. */
export const tiredHeal = (u: Unit): number => u.tired ?? 1;
