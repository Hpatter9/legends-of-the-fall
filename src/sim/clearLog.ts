// FIX-RULES: a run's record of its waves, so a quest that asks for a whole clear a certain way ("Clear the Beast Packs with no hero
// falling", "with exactly three heroes", "no spell cast") is held to every wave of the clear, not only to the last one (which was all a
// settled fight could say before). One small entry a wave fought, kept on the run (`Run.clearLog`), written as each fight settles
// (`logWave` in `quests.ts`) and read by the clear goals (`wholeMet` there).
//
// - The record begins with the run's first wave. A run with no record (one saved before this, or one whose first wave was never noted) is
//   judged as it always was, by its last wave alone: nothing a player had under way is taken away.
// - It is read only; nothing in a fight reads it, so every fight plays as it did. Pure: no Pixi, no DOM, no clock, no random numbers.

/** What one wave of a run was, as the quests' riders read it (short keys: it is saved with the run). */
export interface WaveFacts {
  /** The wave (a road stretch's stage). */
  s: number;
  /** The hero kinds that fought. */
  h: string[];
  /** No hero fell (a hero a life raised fell). */
  fl: boolean;
  /** The king's spells cast, by id (none: left out). */
  sp?: string[];
  /** The ultimates fired (none: left out). */
  ul?: number;
  /** The highest level among the heroes fielded. */
  lv?: number;
  /** The save's highest-level hero fought. */
  bi?: boolean;
  /** The heroes fielded of a class the army ahead was weak to. */
  wk?: number;
  /** DUCHESS-EIDOLON: the hero kinds that fell in it, raised again or not (none: left out). */
  fe?: string[];
}

/** The most waves a record keeps (an army has fifteen, a road stretch ten: a record longer than this is not one of theirs). */
export const CLEAR_LOG_MAX = 40;

/** A saved record, read safely: every entry sane, else no record at all (the run is then judged by its last wave, as before). */
export function readClearLog(raw: unknown): WaveFacts[] | undefined {
  if (!Array.isArray(raw) || raw.length > CLEAR_LOG_MAX) return undefined;
  const out: WaveFacts[] = [];
  const count = (x: unknown): x is number => typeof x === 'number' && Number.isInteger(x) && x >= 0 && x < 1e6;
  for (const e of raw as Partial<WaveFacts>[]) {
    if (!e || typeof e !== 'object' || !count(e.s) || e.s < 1 || !Array.isArray(e.h) || !e.h.every((k) => typeof k === 'string') || typeof e.fl !== 'boolean') return undefined;
    if (e.sp !== undefined && !(Array.isArray(e.sp) && e.sp.every((k) => typeof k === 'string'))) return undefined;
    if (e.fe !== undefined && !(Array.isArray(e.fe) && e.fe.every((k) => typeof k === 'string'))) return undefined;
    for (const k of ['ul', 'lv', 'wk'] as const) if (e[k] !== undefined && !count(e[k])) return undefined;
    out.push({ s: e.s, h: [...e.h], fl: e.fl, ...(e.sp?.length ? { sp: [...e.sp] } : {}), ...(e.ul ? { ul: e.ul } : {}), ...(e.lv ? { lv: e.lv } : {}), ...(e.bi === true ? { bi: true } : {}), ...(e.wk ? { wk: e.wk } : {}), ...(e.fe?.length ? { fe: [...e.fe] } : {}) });
  }
  // (a record that does not begin at the first wave says nothing of the waves before it)
  return out.length && out[0].s === 1 ? out : undefined;
}
