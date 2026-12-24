import type { BattleEvent } from '../sim/battle';

/** mendUnit emits a self heal for each actual recipient, just after the King's hit.
 * A full-health team gets no threads. Stop at a new cast or any unrelated action. */
export function drainLinks(events: readonly BattleEvent[]) {
  let source: number | undefined;
  let links: Map<BattleEvent, number> | undefined;
  for (const e of events) {
    if (e.kind === 'spellfx' && e.id === 'drain') source = e.to;
    else if (source !== undefined) {
      if (e.kind === 'hit' && e.by === 0 && e.to === source) continue;
      if (e.kind === 'heal' && e.by === e.to && e.amount > 0) (links ??= new Map()).set(e, source);
      else source = undefined;
    }
  }
  return links;
}

export const STORM_LIFT = 106;
export function orbit(t: number, i: number, count: number, turn: number, still: boolean) {
  const angle = (i + 0.5) * Math.PI * 2 / count + (still ? 0 : t / turn);
  const z = Math.sin(angle);
  return { x: Math.cos(angle), z, side: z < 0 ? 1 : -1, scale: 1 + z * 0.17 };
}

/** The tail points up and right. Allow for its full diagonal even at the edge
 * of a zoomed portrait viewport. The warning and impact still play without a flight. */
export function royalFlight(shower: boolean, above: number, right: number, ms: number) {
  const width = Math.max(0, Math.min(shower ? 87 : 139, (above - 5) / 1.18, (right - 5) / 0.87));
  const height = Math.min(shower ? 175 : 235, above - 0.46 * width - 5, (right - 0.35 * width - 5) * 245 / 135);
  return { width, height: width < 24 || height < 32 ? 0 : height, ms: shower ? Math.min(ms, 520) : ms };
}
