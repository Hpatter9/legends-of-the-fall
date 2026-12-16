// Presentation only. Distinguish the king's teleport from another hero's blink in the same tick.
import type { BattleEvent } from '../sim/battle';

export function royalBlink(events: readonly BattleEvent[], i: number): boolean {
  const before = events[i - 1], move = events[i], after = events[i + 1];
  return move?.kind === 'blink' && before?.kind === 'spell' && before.id === 'blink' &&
    after?.kind === 'spellfx' && after.id === 'blink' && after.to === move.by;
}

const clamp = (n: number) => Math.max(0, Math.min(1, n));

/** Both endpoints stay on their respective tile elevations. Bound the bend for long hops. */
export function blinkBend(t: number, distance: number): number {
  return 4 * t * (1 - t) * Math.min(34, distance * 0.155);
}

export function blinkPose(age: number, still: boolean) {
  const head = clamp(age / 225);
  const tail = clamp((age - 205) / 310);
  const arrival = still ? 0 : 110;
  return {
    head, tail,
    ribbon: still ? 0 : clamp(age / 55) * clamp((520 - age) / 200),
    source: clamp((455 - age) / 260),
    destination: clamp((age - arrival) / 115) * clamp((820 - age) / 385),
    done: age >= 820,
  };
}

/** The decoys already exist. Only their reflections are offset. */
export function miragePose(age: number, index: number, still: boolean) {
  const t = age - (still ? 0 : Math.min(index, 2) * 70);
  const fade = clamp((1050 - t) / 370);
  const emerge = clamp(t / 165);
  const crack = still ? 0 : clamp((t - 400) / 150);
  return {
    t, crack, emerge,
    ripple: clamp(age / 90) * clamp((910 - age) / 400),
    mirror: emerge * (1 - crack) * fade,
    pieces: crack * fade,
    split: still || t <= 100 || t >= 650 ? 0 : Math.sin(Math.PI * (t - 100) / 550),
    done: t >= 1050,
  };
}
