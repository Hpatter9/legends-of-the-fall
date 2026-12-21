// TRIAL-GONE: the Weekly Trial is gone (the owner's call: "Remove trial mode"; `docs/notes/trial-gone.md`). A save from its time loads
// cleanly and is settled once, as the Last Stand's and the Calamity's were (`standGone.ts`, `calamityGone.ts`):
//
// - the save's record of the week (`Meta.trial`) is read one last time: a reward tier its best wave reached that was never paid is paid
//   now (crowns, and stones for the tiers that gave them), then the record, its Trial Laurels and the week's pip are dropped;
// - a trial run left in the ordinary run slot (`legends.run`, a run whose mode is the trial's) is ended and the slot emptied. Its waves
//   were paid into the record as each was cleared, so the record's settling covers them; the run's own gold and Boons were its alone.
//
// The Mythics' trials (`mythicEcho.ts`), the Eidolons' trials and the Dark Council's Trial of Strength are other things and stay.
// Pure rules: no Pixi, no DOM.

import { count } from './numWords';

/** The waves of a week's trial. */
export const OLD_TRIAL_WAVES = 7;

/** The reward tiers the trial paid once a week, by the furthest wave cleared (what `TRIAL_TIERS` was). */
export const OLD_TRIAL_TIERS: readonly { waves: number; crowns: number; stones: number }[] = [
  { waves: 3, crowns: 80, stones: 0 },
  { waves: 5, crowns: 80, stones: 1 },
  { waves: OLD_TRIAL_WAVES, crowns: 40, stones: 3 },
];

/** The ordinary run slot, which a trial run shared with every other run. */
export const RUN_SLOT_KEY = 'legends.run';

/** What a save was settled with, for the page to say once (then it is deleted). */
export interface TrialGone {
  crowns: number;
  stones: number;
  /** Tiers reached and never paid, paid now. */
  tiers: number;
  /** The Trial Laurels the save had won (full clears), read before they were dropped. */
  laurels: number;
  /** A trial run under way was ended. */
  ended?: boolean;
}

const blank = (): TrialGone => ({ crowns: 0, stones: 0, tiers: 0, laurels: 0 });
const int = (n: unknown): n is number => typeof n === 'number' && Number.isInteger(n);

/** The part of a raw save this reads and changes. */
interface RawSave {
  crowns: number;
  stones?: number;
  trial?: unknown;
  trialGone?: TrialGone;
}

/** Settle the save itself, once: pay any tier its week's best reached and was never paid, and drop the record. Returns what was done, or
 *  undefined for a save with no record of the trial. */
export function settleTrialMeta(m: RawSave): TrialGone | undefined {
  if (!('trial' in m)) return undefined;
  const raw = m.trial;
  delete m.trial;
  const out = blank();
  if (!raw || typeof raw !== 'object') return out;
  const t = raw as { cur?: { best?: unknown; paid?: unknown }; laurels?: unknown };
  if (int(t.laurels) && t.laurels > 0) out.laurels = t.laurels;
  const cur = t.cur && typeof t.cur === 'object' ? t.cur : undefined;
  const best = cur && int(cur.best) ? Math.max(0, Math.min(OLD_TRIAL_WAVES, cur.best)) : 0;
  const paid = cur && Array.isArray(cur.paid) ? cur.paid.filter(int) : [];
  for (const tier of OLD_TRIAL_TIERS) {
    if (best < tier.waves || paid.includes(tier.waves)) continue;
    out.tiers++;
    out.crowns += tier.crowns;
    out.stones += tier.stones;
  }
  m.crowns = (Number.isFinite(m.crowns) ? m.crowns : 0) + out.crowns;
  if (out.stones) m.stones = (Number.isFinite(m.stones) ? m.stones! : 0) + out.stones;
  return out;
}

/** End a trial run left in the ordinary run slot, once: the slot is emptied when it holds one (any other run is left as it is). Adds to
 *  `into` (or a fresh record) and returns it, or `into` unchanged when the slot holds no trial run. */
export function settleTrialSlot(store: Pick<Storage, 'getItem' | 'removeItem'>, into?: TrialGone): TrialGone | undefined {
  let raw: string | null = null;
  try {
    raw = store.getItem(RUN_SLOT_KEY);
  } catch {
    return into;
  }
  if (raw === null) return into;
  type Saved = { mode?: { kind?: unknown } } | null;
  let run: Saved;
  try {
    run = JSON.parse(raw) as Saved;
  } catch {
    return into;
  }
  if (!run || typeof run !== 'object' || run.mode?.kind !== 'trial') return into;
  try {
    store.removeItem(RUN_SLOT_KEY);
  } catch {
    /* (a store that will not let go: the run no longer reads as one that can go on) */
  }
  const out = into ?? blank();
  out.ended = true;
  return out;
}

/** The page's words for what was settled. */
export function trialGoneLine(g: TrialGone): string {
  const paid = [g.crowns ? `${count(g.crowns, 'crown')}` : '', g.stones ? `${g.stones} raven${g.stones === 1 ? '' : 's'}` : ''].filter(Boolean).join(' and ');
  const parts = [
    paid ? `${paid} paid for ${g.tiers === 1 ? 'a reward' : 'rewards'} you had earned` : '',
    g.ended ? 'a trial under way was ended' : '',
    g.laurels ? `your ${g.laurels} Trial Laurel${g.laurels === 1 ? '' : 's'} retired with it` : '',
  ].filter(Boolean);
  return `The Weekly Trial has been retired${parts.length ? `: ${parts.join('; ')}` : ''}`;
}
