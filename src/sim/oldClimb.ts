// The old spire climb is gone (a player has not been able to start one for a long while). A very old save may still hold a climb, in the
// Tower's own slot or in the ordinary one: it is dropped on load, and what it had earned is paid once as the old end of a climb paid it,
// its chests into the stash by the floors cleared (its crowns were paid fight by fight). STAND-GONE pays the Last Stand's chests by the same
// rule (`chestsFor`). Pure rules: no Pixi, no DOM.

import { armyById, armyUnlocked, ARMIES } from './armies';
import { mixSeed } from './rng';
import type { Meta } from './meta';
import { count } from './numWords';

/** The slot the old climb saved its run in. Read once on load, and emptied (Start over wipes it too, `SAVE_KEYS`). */
export const OLD_CLIMB_KEY = 'legends.tower';

/** What a climb that reached `floors` floors paid besides crowns: chests (a bronze every 8 floors, a silver for each act boss, a gold for every third). */
export function chestsFor(floors: number, bosses: number): { bronze: number; silver: number; gold: number } {
  return { bronze: Math.floor(floors / 8), silver: bosses, gold: Math.floor(bosses / 3) };
}

/** A climb as an old save kept it, as far as its end's pay reads it. */
interface OldClimb {
  over?: boolean;
  seed?: number;
  stage?: number;
  mode?: { kind?: string };
  tower?: { act?: number; armies?: unknown; bosses?: number; prevBest?: number; summary?: unknown };
}

/** Pay an old climb's chests into the stash, once (none for one already paid). Returns the count of chests. */
function payClimb(m: Meta, run: OldClimb): number {
  const t = run.tower!;
  // (a climb already ended had been paid: its summary says what it paid)
  if (t.summary && typeof t.summary === 'object') {
    const s = t.summary as { bronze?: number; silver?: number; gold?: number };
    return (s.bronze ?? 0) + (s.silver ?? 0) + (s.gold ?? 0);
  }
  const seed = Number(run.seed);
  if (!Number.isFinite(seed)) return 0;
  const floors = Math.max(0, Math.floor(Number(run.stage ?? 1)) - 1);
  const bosses = Math.max(0, Math.floor(Number(t.bosses) || 0));
  const c = chestsFor(floors, bosses);
  const ids = Array.isArray(t.armies) ? t.armies.filter((id): id is string => typeof id === 'string' && !!armyById(id) && armyUnlocked(m, id)) : [];
  const act = Math.max(1, Math.floor(Number(t.act) || 1));
  const army = ids[Math.min(act - 1, ids.length - 1)] ?? ARMIES[0].id;
  // (QUESTS-3: stones only in the chests of a new best floor)
  const dry = floors <= (Number(t.prevBest) || 0);
  let n = 0;
  const give = (at: number, count: number) => {
    for (let i = 0; i < count; i++) m.stash.push({ army, at, tier: 0, seed: mixSeed(seed, 0x70e7, ++n), tower: true, ...(dry ? { dry: true } : {}) });
  };
  give(3, c.bronze);
  give(5, c.silver);
  give(10, c.gold);
  return n;
}

/**
 * A climb still saved (in the Tower's slot, or in the ordinary one by a very old save) is dropped, and what it had earned is paid once.
 * Returns a line for the page to show, or null when there was none. Anything unreadable is dropped with a plain note.
 */
export function migrateOldClimb(m: Meta, store: Pick<Storage, 'getItem' | 'removeItem'>): string | null {
  let note: string | null = null;
  for (const key of [OLD_CLIMB_KEY, 'legends.run']) {
    let run: OldClimb | null = null;
    try {
      run = JSON.parse(store.getItem(key) ?? 'null') as OldClimb | null;
    } catch {
      run = null;
    }
    if (!run || typeof run !== 'object' || run.mode?.kind !== 'tower') continue;
    store.removeItem(key);
    const floors = Math.max(0, Math.floor(Number(run.stage ?? 1)) - 1);
    try {
      if (run.tower && typeof run.tower === 'object') note = `The old tower climb has been closed: its ${count(floors, 'floor')} paid ${count(payClimb(m, run), 'chest')}.`;
    } catch {
      /* (a record that cannot be settled pays nothing) */
    }
    note ??= 'The old tower climb has been closed.';
  }
  return note;
}
