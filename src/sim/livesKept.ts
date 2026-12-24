// LIVES-KEPT (the owner: "no free retries"; docs/notes/lives-kept.md): what a fight still going writes of itself into the saved run. The saved
// run is the wave as it began (`flushRules.ts`): closing the page mid-fight fights it again from its deploy, with the gold, the heroes and
// the runes it had then. FIX-SAVES kept it wholly so, or a wave cost its lives twice and paid a party fall's gold twice; but then closing the
// page gave every life the fight had spent back. So the lives alone are written into it, as each is spent: the wave fought again begins with
// what was left, and counts only what it loses itself. With them go the party falls, and Last Rites once used; and a fight lost for good
// marks its run as ended. Written at once, never as the page is put away: a phone may end the app with no warning. Pure: no DOM; the storage is handed in.

import { settleWave } from './armies';
import type { Battle } from './battle';
import { fallenHeroes } from './lives';
import { mayFightAgain } from './lastWave';
import type { Meta } from './meta';
import { settleDaily } from './modes';
import { settleFinds } from './runGear';
import { finish, RUN_KEY, SLOT_KEYS, tierOfRun, type Run } from './run';
import { guardedSave } from './saveGuard';

type Store = Pick<Storage, 'getItem' | 'setItem'>;

/** Where a run is saved: a mode with a slot of its own in it, any other in the ordinary one. */
export const keyOfRun = (run: Pick<Run, 'mode'>): string => {
  const kind = run.mode?.kind;
  return kind && kind in SLOT_KEYS ? SLOT_KEYS[kind as keyof typeof SLOT_KEYS] : RUN_KEY;
};

/** The saved text under a key read as a run, or null. */
function saved(key: string, store: Pick<Storage, 'getItem'>): Run | null {
  try {
    const r = JSON.parse(store.getItem(key) ?? 'null') as Run | null;
    return r && typeof r === 'object' && Array.isArray(r.roster) && typeof r.stage === 'number' ? r : null;
  } catch {
    return null;
  }
}

/** Change the saved copy of the wave `run` is fighting, and nothing if the storage holds another run, another wave, or an ended one. */
function amend(run: Run, store: Store, change: (r: Run) => void): boolean {
  const key = keyOfRun(run);
  const r = saved(key, store);
  if (!r || r.over || r.seed !== run.seed || r.stage !== run.stage || r.mode?.kind !== run.mode?.kind) return false;
  if (r.mode?.kind === 'road' && run.mode?.kind === 'road' && r.mode.leg !== run.mode.leg) return false;
  change(r);
  return guardedSave(store, key, JSON.stringify(r));
}

/** What the heroes down at this moment of a fight will cost, though no life has raised them yet: closing the page inside a fallen hero's
 *  five seconds saves nothing. `lives`: how many lives they will take. `rite`: Last Rites will be used for the first. `down`: the heroes
 *  (by roster id) no life is left for. */
export interface Owed {
  lives: number;
  rite: boolean;
  down: number[];
}
export function owedBy(b: Pick<Battle, 'lives' | 'phase' | 'units'>): Owed {
  const l = b.lives;
  // (a fight won raises nobody, and charges for nobody)
  if (!l || b.phase !== 'fight') return { lives: 0, rite: false, down: [] };
  const fallen = fallenHeroes(b as Battle).sort((x, y) => (x.diedAt ?? 0) - (y.diedAt ?? 0) || x.id - y.id);
  const rite = !!l.rite && l.left > 0 && fallen.length > 0;
  const raised = Math.min(fallen.length, Math.max(0, l.left) + (rite ? 1 : 0));
  return { lives: raised - (rite ? 1 : 0), rite, down: fallen.slice(raised).flatMap((u) => (u.tag === undefined ? [] : [u.tag])) };
}

/** What a fight's saved wave says of its lives, as one word: the page writes it again only when this changes (a hero falls, is raised, or is
 *  revived by a healer). */
export const keptKey = (run: Pick<Run, 'lives' | 'falls' | 'ritesUsed'>, o: Owed): string => [run.lives ?? 0, run.falls ?? 0, !!run.ritesUsed || o.rite, o.lives, o.down.join('.')].join('|');

/** Lives were just spent, or a hero has just fallen, in the fight going: the saved wave keeps the run's count of lives with what is owed for the heroes down (`owed`), its party falls (the star for a clear without one
 *  is lost for good) and whether Last Rites has come. Its gold stays as the wave began: a fall kept is marked unpaid, so one in the wave
 *  fought again pays its Hire in its place, and no fall pays twice. */
export const keepLives = (run: Run, store: Store, owed: Owed = { lives: 0, rite: false, down: [] }): boolean =>
  amend(run, store, (r) => {
    // (set, not added: a hero a healer revives is owed for no longer)
    r.lives = (run.lives ?? 0) + owed.lives;
    // (a quest battle needs its cast to fight, and a new try of it is free: nobody stands out of one)
    const down = run.mode?.kind === 'quest' ? [] : [...new Set([...(run.down ?? []), ...owed.down])];
    if (down.length) r.down = down;
    else delete r.down;
    const falls = (run.falls ?? 0) - (r.falls ?? 0);
    if (falls > 0) {
      r.falls = run.falls;
      r.fallsUnpaid = (r.fallsUnpaid ?? 0) + falls;
    }
    if (run.ritesUsed || owed.rite) r.ritesUsed = true;
    else delete r.ritesUsed;
  });

/** The fight going was just lost for good (no life left to raise anyone): its saved run is marked, before the two seconds its end takes to
 *  show. Not a quest battle's: a lost try costs nothing, and the next begins at once. */
export const keepFall = (run: Run, store: Store): boolean => run.mode?.kind !== 'quest' && amend(run, store, (r) => ((r.fell = true), (r.lives = Math.max(r.lives ?? 0, run.lives ?? 0))));

/**
 * As the game starts: a run whose fight was lost as its page closed is ended as its result would have ended it, once: its record (an army's
 * best wave, the daily's day), its trophies' shards home, then over. The lost wave's own small XP, worked out from the fight, is not paid: the
 * fight is gone. Returns the runs ended, for the camp to name. LAST-WAVE RETRY: a run that may still fight its last wave again is left as it is,
 * unless the choice is being let go (`letGo`: the run ended by the player, or another begun in its place).
 */
export function settleFallen(m: Meta, store: Store, letGo = false): Run[] {
  const out: Run[] = [];
  for (const key of [RUN_KEY, ...Object.values(SLOT_KEYS)]) {
    const r = saved(key, store);
    if (!r?.fell || r.over || (!letGo && mayFightAgain(r))) continue;
    const stage = r.stage;
    finish(r, false);
    r.over = true;
    delete r.fell;
    if (r.mode?.kind === 'army') settleWave(m, r.mode.army, stage, false, 0, tierOfRun(r));
    settleDaily(m, r, { won: false, stage });
    // (its trophies come home, as any run's that has ended do)
    settleFinds(m, r);
    guardedSave(store, key, JSON.stringify(r));
    out.push(r);
  }
  return out;
}
