import type { BattleEvent } from '../sim/battle';
import { fraction } from './elementRules';

/** The king's spells whose own painting is kept, a short entrance behind each it touches (BATTLE-FX step C): a butterfly, an eye, wings, a
 *  banner, a horn, and the spirits' heads high over the wolves they come as. */
export const EMBLEMS = ['charm', 'foresight', 'haste', 'rally', 'warcry', 'wolves'] as const;
export type Emblem = typeof EMBLEMS[number];
export const isEmblem = (id: string): id is Emblem => (EMBLEMS as readonly string[]).includes(id);

export const emblemLife: Record<Emblem, number> = { charm: 1320, foresight: 1280, haste: 940, rally: 1350, warcry: 1060, wolves: 820 };

export function emblemPose(id: Emblem, t: number, still: boolean) {
  const life = emblemLife[id];
  const enter = fraction(t / 235);
  return {
    p: fraction(t / life), rise: still ? 1 : 1 - (1 - enter) ** 3,
    alpha: fraction(t / 85) * fraction((life - t) / (life * 0.34)),
    done: t >= life,
  };
}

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
