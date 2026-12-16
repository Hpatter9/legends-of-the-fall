// RELIC-FX (docs/notes/relic-fx.md, the rules in `relicFxRules.ts`): the kept relics' animated rarity frames and moments on the page.
//
//   relicFrame(el, rarity)          lays the rarity's living frame over `el` (a relic's picture, a socket, a medallion): its window over
//                                   the element, the frame round it; returns a handle to change the rarity or take it away
//   relicMoment(kind, at, opts)     plays a moment once over an element (or at a point): a socket's set-flash, a medallion's trigger, a
//                                   rank-up's burst (I to V), an unlock's crack to colour, each Unique's flourish
//
// The frames step through their strips by the stylesheet (a few pictures a second; twice as slow on the battery saver or in the automatic
// cool mode, `saverOn`; one still picture for reduced motion). Looks only: nothing here touches a fight.

import framesUrl from './art/fx/relic/frames.webp';
import momentsUrl from './art/fx/relic/moments.webp';
import uniqueBaseUrl from './art/fx/relic/frame-unique.webp';
import manifest from './art/fx/relic/relic.json';
import { onSettings, saverOn } from './settings';
import { momentPlan, relicCss, type MomentStrip, type RelicFxManifest, type RelicMomentKind, type RelicRarity } from './relicFxRules';

export type { RelicMomentKind, RelicRarity } from './relicFxRules';

const M = manifest as unknown as RelicFxManifest;
let styled = false;

/** The stylesheet laid once, and the saver's class kept on the page's root as the setting (or the cool mode) changes. */
function ensureStyle(): void {
  if (styled) return;
  styled = true;
  const s = document.createElement('style');
  s.id = 'relicFxCss';
  s.textContent = relicCss(M, framesUrl, momentsUrl);
  document.head.append(s);
  const saver = (): void => void document.documentElement.classList.toggle('rfSaver', saverOn());
  saver();
  onSettings(saver);
}

const reducedMotion = (): boolean => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/** A frame laid over an element. */
export interface RelicFrameHandle {
  readonly el: HTMLElement;
  /** Draw it in another rarity (a rank's change never changes the frame: only the relic's rarity does). */
  set(rarity: RelicRarity): void;
  /** Hold it on its still picture (or let it run again). */
  still(on: boolean): void;
  remove(): void;
}

/** Lay `rarity`'s living frame over `host`: an element of the host's own box, standing out beyond it on every side by `FRAME_INSET` so its
 *  window lies over the host. The host is made a positioned box if it is not one. `still`: the still picture only (a long list of relics,
 *  where only the one in focus should move). A host framed again keeps one frame. */
export function relicFrame(host: HTMLElement, rarity: RelicRarity, opts: { still?: boolean } = {}): RelicFrameHandle {
  ensureStyle();
  // (a host not yet on the page has no computed position: it is asked again on the next frame, once it is laid)
  const place = (): void => {
    if (host.isConnected && getComputedStyle(host).position === 'static') host.style.position = 'relative';
  };
  if (host.isConnected) place();
  else requestAnimationFrame(place);
  let el = host.querySelector<HTMLElement>(':scope > .rfFrame');
  if (!el) {
    el = document.createElement('i');
    el.setAttribute('aria-hidden', 'true');
    host.append(el);
  }
  const frame = el;
  // (ART-WIRE-6b: the Unique's painted obsidian ring, under its Blender frame; its window is the frame's, so it is laid in the frame's box)
  const base = (r: RelicRarity): void => {
    let b = host.querySelector<HTMLElement>(':scope > .rfBase');
    if (r !== 'unique') return void b?.remove();
    if (!b) {
      b = document.createElement('i');
      b.className = 'rfBase';
      b.setAttribute('aria-hidden', 'true');
      b.style.backgroundImage = `url(${uniqueBaseUrl})`;
    }
    host.insertBefore(b, frame);
  };
  const set = (r: RelicRarity): void => {
    frame.className = `rfFrame rf-${r}${frame.classList.contains('rfStill') ? ' rfStill' : ''}`;
    base(r);
  };
  base(rarity);
  frame.className = `rfFrame rf-${rarity}`;
  frame.classList.toggle('rfStill', !!opts.still);
  return {
    el: frame,
    set,
    still: (on) => void frame.classList.toggle('rfStill', on),
    remove: () => {
      frame.remove();
      host.querySelector(':scope > .rfBase')?.remove();
    },
  };
}

/** Where a moment plays: over an element (its box) or at a point on the page with a size (client px). */
export type MomentAt = HTMLElement | { x: number; y: number; size?: number };

/** A moment under way. */
export interface RelicMomentHandle {
  /** Settles when it is over (or cancelled). */
  readonly done: Promise<void>;
  cancel(): void;
}

/** Play a moment once over `at`. `rarity` lights it in the rarity's colour; `rank` is a rank-up's new rank (1 to 5); `onReveal` is called
 *  as an unlock's light floods the window (the moment to swap the silhouette for the relic's colours). Each layer is a page element laid
 *  over `at` and taken away when its strip has played; a reduced-motion moment shows each layer's brightest picture, faded in and out. */
export function relicMoment(
  kind: RelicMomentKind,
  at: MomentAt,
  opts: { rarity?: RelicRarity; rank?: number; onReveal?: () => void; reduced?: boolean } = {},
): RelicMomentHandle {
  ensureStyle();
  const frames = Object.fromEntries(Object.entries(M.moments.strips).map(([k, [, n]]) => [k, n])) as Record<MomentStrip, number>;
  const plan = momentPlan(kind, { rarity: opts.rarity, rank: opts.rank, reduced: opts.reduced ?? reducedMotion(), frames });
  const box = at instanceof HTMLElement ? at.getBoundingClientRect() : null;
  const cx = box ? box.left + box.width / 2 : (at as { x: number }).x;
  const cy = box ? box.top + box.height / 2 : (at as { y: number }).y;
  // (the cell is the host's size over the window's share, so the strip's frame lies round the host as a frame would)
  const side = (box ? Math.max(box.width, box.height) : ((at as { size?: number }).size ?? 72)) / (90 / 144);
  const els: HTMLElement[] = [];
  const timers: number[] = [];
  let finish!: () => void;
  const done = new Promise<void>((res) => (finish = res));
  for (const l of plan.layers) {
    const e = document.createElement('i');
    e.className = `rfMoment rfm-${l.strip}${plan.still ? ' still' : ''}`;
    e.setAttribute('aria-hidden', 'true');
    const s = side * l.scale;
    Object.assign(e.style, { left: `${cx - s / 2}px`, top: `${cy - s / 2}px`, width: `${s}px`, height: `${s}px`, filter: `drop-shadow(0 0 ${Math.round(s * 0.05)}px ${plan.tint})` });
    e.style.setProperty('--rfMs', `${frames[l.strip] * l.ms}ms`);
    document.body.append(e);
    els.push(e);
    timers.push(window.setTimeout(() => e.classList.add('go'), l.delay));
  }
  if (plan.revealAt !== null && opts.onReveal) timers.push(window.setTimeout(opts.onReveal, plan.revealAt));
  const end = (): void => {
    for (const t of timers) clearTimeout(t);
    for (const e of els) e.remove();
    finish();
  };
  // (a little after the last layer's last picture, whatever the page's clock did meanwhile)
  timers.push(window.setTimeout(end, plan.total + 60));
  return { done, cancel: end };
}
