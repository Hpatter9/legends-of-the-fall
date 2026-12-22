// STAND-GONE: the Last Stand is gone (the owner's call: "The last stand has already been removed. Please remove everything about the last
// stand from the repo"; `docs/notes/stand-gone.md`). It had been hidden from players since FIRST-HOUR 2, but a save from before then may still
// hold what it left behind. That save loads cleanly and is settled once, as the Assault's was (RELEASE-TRIM, `assaultGone.ts`):
//
// - a run left in its slot (`legends.stand`) is ended where it stood and paid as its end paid: crowns for each wave cleared, and its
//   chests into the stash (stones in them only if the run passed the save's best, as before). The run's own gold and Boons were the run's
//   alone, so they go with it. The slot is emptied;
// - its four achievements (Hold the Keep, Last Stand, Twenty Waves, Thirty Waves; nothing else could earn them) are taken off the list: one
//   earned and not yet claimed is paid its crowns and stones first;
// - the save's best wave and furthest room (`stand`, `standAct`) are dropped: nothing reads them now.
//
// Chests already paid into the stash by a run (`tower: true`) stay and open as before; the relic shards, rift ores and heroes a run paid
// stay too, as do quests already done. Pure rules: no Pixi, no DOM.

import { armyById, armyUnlocked, ARMIES } from './armies';
import { chestsFor } from './oldClimb';
import { mixSeed } from './rng';
import type { Meta, StashChest } from './meta';
import { count } from './numWords';

/** The slot the Last Stand saved its run in. Read once, here, and emptied. */
export const OLD_STAND_KEY = 'legends.stand';

/** The four achievements only the Last Stand could earn, with what each paid (crowns, stones). */
export const GONE_ACHIEVEMENTS: Readonly<Record<string, { crowns: number; stones: number }>> = {
  tower1: { crowns: 10, stones: 2 },
  tower20: { crowns: 40, stones: 3 },
  stage20: { crowns: 20, stones: 2 },
  stage30: { crowns: 40, stones: 3 },
};

/** The crowns a cleared wave of the Last Stand paid: climbing to wave 8 and staying there. */
export const oldWaveCrowns = (n: number): number => 8 + 16 * Math.min(n, 8);

/** What a save was settled with, for the page to say once (then it is deleted). */
export interface StandGone {
  crowns: number;
  stones: number;
  /** Earned achievements taken off the list (paid first if they were waiting). */
  badges: number;
  /** The waves cleared by a run left in the slot, and the chests it paid. */
  waves: number;
  chests: number;
  /** The save's best wave, read before it was dropped: a run left in the slot pays stones only past it. */
  best?: number;
}

const blank = (): StandGone => ({ crowns: 0, stones: 0, badges: 0, waves: 0, chests: 0 });

/** The part of a raw save this reads and changes, before its achievements are read. */
interface RawSave {
  crowns: number;
  stones?: number;
  stand?: unknown;
  standAct?: unknown;
  achievements?: unknown;
  claimed?: unknown;
  standGone?: StandGone;
}

/** Settle the save itself, once: its achievements and its fields. Returns what was done, or undefined for a save with nothing of it. */
export function settleStandMeta(m: RawSave): StandGone | undefined {
  const out = blank();
  let any = false;
  if ('stand' in m || 'standAct' in m) {
    const best = Math.floor(Number(m.stand));
    if (best > 0) out.best = best;
    delete m.stand;
    delete m.standAct;
    any = true;
  }
  const got = Array.isArray(m.achievements) ? (m.achievements as unknown[]) : [];
  const claimed = Array.isArray(m.claimed) ? (m.claimed as unknown[]) : [];
  for (const [id, pay] of Object.entries(GONE_ACHIEVEMENTS)) {
    if (!got.includes(id)) {
      if (claimed.includes(id)) claimed.splice(claimed.indexOf(id), 1);
      continue;
    }
    any = true;
    out.badges++;
    // (a save from before the claims has none: its earned ones count as claimed, as `loadMeta` reads them)
    if (Array.isArray(m.claimed) && !claimed.includes(id)) {
      out.crowns += pay.crowns;
      out.stones += pay.stones;
    } else claimed.splice(claimed.indexOf(id), 1);
    got.splice(got.indexOf(id), 1);
  }
  if (!any) return undefined;
  m.crowns = (Number.isFinite(m.crowns) ? m.crowns : 0) + out.crowns;
  if (out.stones) m.stones = (Number.isFinite(m.stones) ? m.stones! : 0) + out.stones;
  return out;
}

/** A run the Last Stand saved, as far as its end's pay reads it. */
interface OldStandRun {
  v?: number;
  over?: boolean;
  seed?: number;
  wave?: number;
  best?: number;
  armies?: unknown;
}

/** Settle a run left in the Last Stand's slot, once, and empty the slot. `best` is the save's best wave before it was dropped. Adds to
 *  `into` (or a fresh record) and returns it, or undefined when the slot was empty. A run already ended had been paid: it is only dropped. */
export function settleStandSlot(m: Meta, store: Pick<Storage, 'getItem' | 'removeItem'>, into?: StandGone): StandGone | undefined {
  let raw: string | null = null;
  try {
    raw = store.getItem(OLD_STAND_KEY);
  } catch {
    return into;
  }
  if (raw === null) return into;
  try {
    store.removeItem(OLD_STAND_KEY);
  } catch {
    /* (a store that will not let go: it is never read again) */
  }
  const out = into ?? blank();
  let run: OldStandRun | null = null;
  try {
    run = JSON.parse(raw) as OldStandRun | null;
  } catch {
    run = null;
  }
  const seed = Number(run?.seed);
  const wave = Math.floor(Number(run?.wave));
  if (!run || typeof run !== 'object' || run.over || !Number.isFinite(seed) || !(wave >= 1)) return out;
  const cleared = Math.max(0, wave - 1);
  let crowns = 0;
  for (let w = 1; w <= cleared; w++) crowns += oldWaveCrowns(w);
  m.crowns += crowns;
  out.crowns += crowns;
  out.waves += cleared;
  const c = chestsFor(cleared, Math.floor(cleared / 13));
  const ids = Array.isArray(run.armies) ? run.armies.filter((id): id is string => typeof id === 'string' && !!armyById(id) && armyUnlocked(m, id)) : [];
  const army = ids[Math.min(ids.length - 1, Math.floor(cleared / 13))] ?? ARMIES[0].id;
  // (as before: stones only in the chests of a run that passed the save's best)
  const dry = !(Math.floor(Number(run.best)) > (out.best ?? 0));
  let n = 0;
  const give = (at: number, count: number) => {
    for (let i = 0; i < count; i++) m.stash.push({ army, at, tier: 0, seed: mixSeed(seed, 0x70e7, ++n), tower: true, ...(dry ? { dry: true } : {}) } satisfies StashChest);
  };
  give(3, c.bronze);
  give(5, c.silver);
  give(10, c.gold);
  out.chests += n;
  return out;
}

/** The page's words for what was settled. */
export function standGoneLine(g: StandGone): string {
  const paid = [g.crowns ? `${count(g.crowns, 'crown')}` : '', g.stones ? `${g.stones} raven${g.stones === 1 ? '' : 's'}` : ''].filter(Boolean).join(' and ');
  const run = g.waves ? ` for ${g.waves} wave${g.waves === 1 ? '' : 's'} of an unfinished run${g.chests ? ` (${g.chests} chest${g.chests === 1 ? '' : 's'} to your stash)` : ''}` : g.badges ? ' for its achievements' : '';
  const badges = g.badges ? `; ${g.badges} achievement${g.badges === 1 ? '' : 's'} retired with it` : '';
  return `The Last Stand has been retired${paid ? `: ${paid} paid${run}` : ''}${badges}`;
}
