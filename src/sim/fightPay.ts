// FIX-PAID 2: what a fight pays its heroes in lasting XP, in one place. The page's settle at a fight's end and the live stats' "XP from
// this fight so far" (HERO-LIVE-STATS) both ask `paidXp`, so the number a hero shows mid-fight is the number it is paid: the Library's
// rate and the tier's, an army's own share and its march's, a road stretch's, the apprentices' catch-up under a mentor and, in an army run,
// a rested hero's half again. Pure rules: no Pixi, no DOM, no randomness; nothing here changes the save or the run.

import type { Battle, Unit } from './battle';
import { armyXpShare } from './armies';
import { xpRate } from './castle';
import { guestOf } from './guest';
import { restedOf, restedXp } from './hall';
import { mentoredXp } from './legacy';
import { benchXp, fightXp, progressOf } from './levels';
import { marchPay } from './march';
import type { Meta } from './meta';
import { armyOfRun, tierOfRun, waveArmyOf, type Run } from './run';
import { tierOf } from './tiers';

/** What a fight's XP is multiplied by before any hero's own share: the Library's rate, the tier's, and the run's own (an army's XP share
 *  and its march's pay; a road stretch's army's share). */
export function xpRateOf(m: Meta, run: Run): number {
  const army = armyOfRun(run);
  const fixed = waveArmyOf(run);
  const tier = tierOfRun(run);
  return xpRate(m.castle) * tierOf(tier).xp * (army ? armyXpShare(army, tier) * marchPay(run.orders).xp : run.mode?.kind === 'road' && fixed ? armyXpShare(fixed) : 1);
}

/** Who of a run's own heroes is rested for it: an army run's alone (HALL-OF-HEROES). Asked before the fight is settled: a run's last
 *  fight starts the rest again there. */
export const restedFor = (m: Meta, run: Run): string[] => (run.mode?.kind === 'army' ? restedOf(m, run.roster.filter((h) => !h.guest).map((h) => h.kind)) : []);

export interface XpPay {
  /** What each fighter's kind earned (the guest's too), at the fight's rate: the recap's numbers. */
  gains: Record<string, number>;
  /** The small share of the run's heroes that sat the fight out. */
  bench: Record<string, number>;
  /** What is added to the save, by kind: `gains` without the guest's and `bench`, with the apprentices' and the rested heroes' shares. */
  lasting: Record<string, number>;
}

/** What the fight pays as it stands (mid-fight: so far; at its end: the sum paid). `rested` is who came rested, kept from before the
 *  settle (`restedFor`); without it the save is asked now. A quest battle replayed for practice pays nothing. */
export function paidXp(m: Meta, run: Run, b: Battle, rested: readonly string[] = restedFor(m, run)): XpPay {
  const gains = run.mode?.kind === 'quest' && run.mode.practice ? {} : fightXp(b, xpRateOf(m, run));
  // (the heroes of the run that sat out the fight earn a small share, to power-level the low ones)
  const bench = benchXp(gains, run.roster.filter((h) => !h.guest).map((h) => h.kind));
  // (GUEST-HERO: the guest's share stays with the guest, for this run: nothing lasting for its kind)
  const own = { ...gains };
  const g = guestOf(run);
  if (g) delete own[g.kind];
  // (DEPTH-BUILD: an apprentice below half its mentor's level earns half again; HALL-OF-HEROES: in an army run, a rested hero too)
  const taught = mentoredXp(m, { ...own, ...bench });
  return { gains, bench, lasting: run.mode?.kind === 'army' ? restedXp(m, taught, rested) : taught };
}

/** HERO-LIVE-STATS: a hero's XP into its lasting level, and what this fight will pay it as it stands. None for a fighter whose level is
 *  not the save's (a guest, a called fighter). */
export function liveXp(m: Meta, run: Run, b: Battle, u: Unit): { into: number; need: number; fight?: number } | undefined {
  const p = progressOf(m.xp[u.def] ?? 0);
  if (p.level !== (u.level ?? 1)) return undefined;
  return { into: p.into, need: p.need, fight: paidXp(m, run, b).lasting[u.def] };
}
