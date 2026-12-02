// KING-FIRST art (PR #732, `art-source/king-first/`, scaled by tools/king-first/ui_art.py): the King page's and the king pick's painted frames,
// bundled into game.js (so they play offline) and handed to the stylesheet as custom properties (`kingPage.css`): the tree's band behind the
// tree, the king's plate behind the page's head, the king card's arched window round each king's picture in the first pick (its top, cut by
// the tool), and the node frames round each node of the
// tree (four states across, locked, open, learnt and maxed; five kinds down, a spell, an Enhancement, a split, a passive and a Key Passive).

import bandUrl from './art/king/tree-band.webp';
import framesUrl from './art/king/node-frames.webp';
import plateUrl from './art/king/king-plate.webp';
import archUrl from './art/king/king-arch.webp';

let set = false;
/** Put the pictures on the page's root as `--kg-band`, `--kg-frames`, `--kg-plate` and `--kg-arch` (once). */
export function useKingFrames(): void {
  if (set || typeof document === 'undefined') return;
  set = true;
  const r = document.documentElement.style;
  r.setProperty('--kg-band', `url("${bandUrl}")`);
  r.setProperty('--kg-frames', `url("${framesUrl}")`);
  r.setProperty('--kg-plate', `url("${plateUrl}")`);
  r.setProperty('--kg-arch', `url("${archUrl}")`);
}

export type FrameKind = 'spell' | 'enhance' | 'split' | 'passive' | 'key';
export type FrameState = 'locked' | 'open' | 'learnt' | 'maxed';
const ROW: Record<FrameKind, number> = { spell: 0, enhance: 1, split: 2, passive: 3, key: 4 };
const COL: Record<FrameState, number> = { locked: 0, open: 1, learnt: 2, maxed: 3 };

/** A node's frame: an element laid over the node, its cell of the sheet by kind and state (CSS sizes it to the node). */
export function nodeFrame(kind: FrameKind, state: FrameState): HTMLElement {
  useKingFrames();
  const f = document.createElement('i');
  f.className = 'kgFrame';
  f.setAttribute('aria-hidden', 'true');
  f.style.backgroundPosition = `${(COL[state] / 3) * 100}% ${(ROW[kind] / 4) * 100}%`;
  return f;
}
