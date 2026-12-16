import type { BattleEvent } from '../sim/battle';
import type { SpellId } from '../sim/spells';
import { fraction } from './elementRules';

export const COMMANDS = ['drain', 'charm', 'snare', 'foresight', 'haste', 'rally', 'warcry', 'cleanse', 'wolves'] as const;
export type Command = typeof COMMANDS[number];
export function isCommand(id: SpellId): id is Command {
  return (COMMANDS as readonly SpellId[]).includes(id);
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

export const commandLife: Record<Command, number> = {
  drain: 790, charm: 1320, snare: 1460, foresight: 1280, haste: 940,
  rally: 1350, warcry: 1060, cleanse: 1220, wolves: 1240,
};

export function commandPose(id: Command, t: number, still: boolean) {
  const life = commandLife[id];
  const p = fraction(t / life);
  const enter = fraction(t / 235);
  return {
    p, rise: still ? 1 : 1 - (1 - enter) ** 3,
    alpha: fraction(t / 85) * fraction((life - t) / (life * 0.34)),
    done: t >= life,
  };
}

/** Follow a phase-shifted arch. The ribbon draws out from the target, then reels in. */
export function lifeThread(t: number) {
  return { head: fraction((t - 50) / 425), tail: fraction((t - 280) / 425) };
}
export function lifePoint(p: number, dx: number, dy: number, phase: number) {
  const bow = Math.min(58, Math.hypot(dx, dy) * 0.32) * Math.sin(Math.PI * p);
  return { x: dx * p, y: dy * p - bow * (1 + 0.16 * Math.sin(phase + p * 8)) };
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
