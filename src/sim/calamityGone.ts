// CALAMITY-GONE: the Calamity is gone (the owner's call: "I also want to remove all mention and code related to the calamity mode. It's been
// gone for a while but needs to be scrubbed out."). It had been hidden from players since FIRST-HOUR 2, but a save from before then may still
// hold what it left behind. That save loads cleanly and is settled once, as the Last Stand's was (STAND-GONE, `standGone.ts`):
//
// - a run left in its slot (`legends.calamity`) is ended where it stood and paid as giving it up paid: crowns for each map cleared (more at
//   an Ascension level), and the rift ores its bosses and mini-bosses had dropped. Its crowns a fight were paid as each was won; its gold,
//   heroes and Boons were the run's alone, so they go with it. The slot is emptied, and the Calamity map's two hints with it;
// - the save's record (`calamity`: the most maps cleared, the clears, the Ascension cleared) and its titles (`calTitles`) are dropped. Its
//   clears are read first: a save from before the rift ores is still paid its Rift Caches for them (`readCaches`), and one that cleared a
//   Calamity and was not yet given Karnok's Hourglass is owed it, given as the Reliquary stands (`hourglassOwed`, `keptFeats.ts`);
// - the modes it had open (`opened`: the Calamity, and the old spire that ran on the same map engine) are taken off the list.
//
// The Gloaming Dealer's days at Hester's stall (`stall.guardians`, `gloaming`, `dealerDue` and his sales) are dropped as the stall is read
// (`readStall`). Chests a run paid into the stash (`tower: true`, a clear's `half` ones) stay and open as before; the heroes, rift ores, relic
// shards and books a run paid stay too, as do quests already done. Pure rules: no Pixi, no DOM.

import { grantOres, ORES, type OreDrop } from './awakenMats';
import type { Meta } from './meta';
import { count } from './numWords';

/** The slot the Calamity saved its run in. Read once, here, and emptied (Start over wipes it too, `SAVE_KEYS`). */
export const OLD_CALAMITY_KEY = 'legends.calamity';
/** The Calamity map's hint and the altar's explainer, each shown once: dropped with the slot. */
export const OLD_CALAMITY_HINTS: readonly string[] = ['lotf-cal-hint', 'legends.altarHelp'];

/** The crowns a Calamity paid for each map cleared, on top of its fights' (maps 1 to 6). */
export const OLD_MAP_CROWNS: readonly number[] = [60, 120, 200, 300, 420, 600];
/** The share an Ascension level added to those crowns (a fifth a level, to level 10). */
export const oldAscCrowns = (level: number): number => 1 + 0.2 * Math.max(0, Math.min(10, Math.floor(level) || 0));

/** What a save was settled with, for the page to say once (then it is deleted). */
export interface CalamityGone {
  crowns: number;
  /** The rift ores an unfinished run had dropped, paid. */
  ores: number;
  /** The maps an unfinished run had cleared. */
  maps: number;
  /** The Calamity clears the save's record held, read before it was dropped (a save from before the rift ores is paid a Rift Cache for each). */
  clears: number;
}

const blank = (): CalamityGone => ({ crowns: 0, ores: 0, maps: 0, clears: 0 });

/** The part of a raw save this reads and changes, before the rest is read. */
interface RawSave {
  crowns: number;
  calamity?: unknown;
  calTitles?: unknown;
  opened?: unknown;
  reliquary?: unknown;
  hourglassOwed?: boolean;
}

/** Settle the save itself, once: its record and titles dropped, its clears read, the modes it had open. Returns what was done, or
 *  undefined for a save with nothing of it. */
export function settleCalamityMeta(m: RawSave): CalamityGone | undefined {
  const out = blank();
  let any = false;
  if ('calamity' in m) {
    const rec = m.calamity as { clears?: unknown } | null | undefined;
    const clears = Math.floor(Number(rec && typeof rec === 'object' ? rec.clears : 0));
    if (clears > 0) {
      out.clears = clears;
      const ranks = (m.reliquary as { ranks?: Record<string, unknown> } | undefined)?.ranks;
      if (!(ranks && typeof ranks === 'object' && Number(ranks.karnokHourglass) > 0)) m.hourglassOwed = true;
    }
    delete m.calamity;
    any = true;
  }
  if ('calTitles' in m) {
    delete m.calTitles;
    any = true;
  }
  if (Array.isArray(m.opened) && m.opened.some((x) => x === 'calamity' || x === 'tower')) {
    m.opened = m.opened.filter((x) => x !== 'calamity' && x !== 'tower');
    any = true;
  }
  return any ? out : undefined;
}

/** A run the Calamity saved, as far as giving it up paid it. */
interface OldCalamityRun {
  over?: boolean;
  mode?: { kind?: string; ascension?: unknown };
  tower?: { bosses?: unknown; ores?: unknown; summary?: unknown };
}

/** Settle a run left in the Calamity's slot, once, and empty the slot (and drop its hints). Adds to `into` (or a fresh record) and returns
 *  it, or `into` as it was when the slot was empty. A run already ended had been paid: it is only dropped. */
export function settleCalamitySlot(m: Meta, store: Pick<Storage, 'getItem' | 'removeItem'>, into?: CalamityGone): CalamityGone | undefined {
  for (const key of OLD_CALAMITY_HINTS) {
    try {
      store.removeItem(key);
    } catch {
      /* (a store that will not let go: it is never read again) */
    }
  }
  let raw: string | null = null;
  try {
    raw = store.getItem(OLD_CALAMITY_KEY);
  } catch {
    return into;
  }
  if (raw === null) return into;
  try {
    store.removeItem(OLD_CALAMITY_KEY);
  } catch {
    /* (as above) */
  }
  const out = into ?? blank();
  let run: OldCalamityRun | null = null;
  try {
    run = JSON.parse(raw) as OldCalamityRun | null;
  } catch {
    run = null;
  }
  const t = run && typeof run === 'object' ? run.tower : undefined;
  if (!run || run.over || run.mode?.kind !== 'calamity' || !t || typeof t !== 'object' || t.summary) return out;
  // (as giving the run up paid: crowns for each map cleared, by the Ascension level it was played at)
  const maps = Math.max(0, Math.min(OLD_MAP_CROWNS.length, Math.floor(Number(t.bosses)) || 0));
  const crowns = Math.round(OLD_MAP_CROWNS.slice(0, maps).reduce((n, c) => n + c, 0) * oldAscCrowns(Number(run.mode.ascension) || 0));
  m.crowns += crowns;
  out.crowns += crowns;
  out.maps += maps;
  // (and the rift ores its bosses and mini-bosses had dropped, a loss's too)
  const ores: OreDrop[] = Array.isArray(t.ores) ? t.ores.filter((d): d is OreDrop => !!d && typeof d === 'object' && !!ORES[(d as OreDrop).trait] && Number((d as OreDrop).n) >= 1).map((d) => ({ trait: d.trait, n: Math.floor(d.n) })) : [];
  grantOres(m, ores);
  out.ores += ores.reduce((n, d) => n + d.n, 0);
  return out;
}

/** Whether a settling paid anything (the page says so only then). */
export const calamityPaid = (g: CalamityGone): boolean => g.crowns > 0 || g.ores > 0;

/** The page's words for what was settled. */
export function calamityGoneLine(g: CalamityGone): string {
  const paid = [g.crowns ? `${count(g.crowns, 'crown')}` : '', g.ores ? `${g.ores} rift ore${g.ores === 1 ? '' : 's'}` : ''].filter(Boolean).join(' and ');
  const run = g.maps ? ` for ${g.maps} map${g.maps === 1 ? '' : 's'} of an unfinished run` : ' for an unfinished run';
  return `The Calamity has been retired${paid ? `: ${paid} paid${run}` : ''}`;
}
