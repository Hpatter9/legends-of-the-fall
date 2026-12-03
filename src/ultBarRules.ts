// ULT-BAR (docs/notes/ult-bar.md): the hero rows' ultimate meter made unmistakable. Pure rules, so the tests can hold them: when the glow
// builds, when a row flares, and how long its flare lasts.

/** The share of a full meter from which its glow starts to build. */
export const ULT_NEAR = 0.75;
/** How long a row's flare plays (ms of the page's clock). */
export const FLARE_MS = 900;
/** Within this much of the battle's time one ultimate flares once: a meter that fills and an Auto cast of it a tick later are one flare. */
export const FLARE_GAP_MS = 1500;

/** The meter's look: none, building towards full (from `ULT_NEAR`), or full. A locked ultimate (below its level) shows nothing. */
export function meterLook(meter: number, ready: boolean, locked: boolean): 'none' | 'near' | 'full' {
  if (locked) return 'none';
  if (ready) return 'full';
  return meter >= ULT_NEAR ? 'near' : 'none';
}

/** Whether a row flares now: its ultimate has just become full (`was` not ready, `now` ready), or it has just been fired by Auto before the
 *  row could show it full (`fired`); never twice for one ultimate (`last`, the battle time of its last flare). */
export function flareNow(was: boolean, now: boolean, fired: boolean, t: number, last: number | undefined): boolean {
  if (!((now && !was) || fired)) return false;
  return last === undefined || t - last >= FLARE_GAP_MS;
}

/** The cue a row's flare plays: an existing chime from the cue bank (bright, short, gold). */
export const ULT_FLARE_CUE = 'holyChime' as const;
