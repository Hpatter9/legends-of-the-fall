// NO-SCROLL (docs/notes/no-scroll.md): the page turner under a paged list: an arrow each side, a dot a page (a tap on one goes there),
// and a swipe across the list itself. Plain DOM; the rules are `pagerRules.ts`. The list's owner draws the page; this says which.
import { clampPage, pageCount, swipeTurn } from './pagerRules';

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = ''): HTMLElementTagNameMap[K] => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text) e.textContent = text;
  return e;
};

export interface Pager {
  /** The row of arrows and dots (hidden while there is only one page). */
  bar: HTMLElement;
  page(): number;
  /** Show a page (kept on the list) and redraw the arrows and dots; `draw` is called when it changed or `force`. */
  go(page: number, force?: boolean): void;
  /** The list's length or the page size changed: keep the page on the list and redraw. */
  sized(count: number, per: number): void;
}

/** A pager over `surface` (the list a swipe is read on); `draw(page)` fills the list. `label` names the list to a reader. */
export function makePager(surface: HTMLElement, label: string, draw: (page: number) => void): Pager {
  const bar = el('nav', 'pgBar');
  bar.setAttribute('aria-label', `${label} pages`);
  const prev = el('button', 'pgPrev', '‹');
  prev.type = 'button';
  prev.setAttribute('aria-label', 'Page before');
  const next = el('button', 'pgNext', '›');
  next.type = 'button';
  next.setAttribute('aria-label', 'Next page');
  const dots = el('span', 'pgDots');
  bar.append(prev, dots, next);
  let page = 0;
  let count = 0;
  let per = 1;
  const pages = () => pageCount(count, per);
  const paint = () => {
    const n = pages();
    bar.hidden = n < 2;
    prev.disabled = page <= 0;
    next.disabled = page >= n - 1;
    if (dots.childElementCount !== n) {
      dots.replaceChildren();
      for (let i = 0; i < n; i++) {
        const d = el('button', 'pgDot');
        d.type = 'button';
        d.setAttribute('aria-label', `Page ${i + 1} of ${n}`);
        d.addEventListener('click', () => go(i));
        dots.append(d);
      }
    }
    [...dots.children].forEach((d, i) => {
      d.classList.toggle('on', i === page);
      d.setAttribute('aria-current', i === page ? 'page' : 'false');
    });
  };
  const go = (to: number, force = false) => {
    const was = page;
    page = clampPage(to, count, per);
    paint();
    if (force || page !== was) draw(page);
  };
  prev.addEventListener('click', () => go(page - 1));
  next.addEventListener('click', () => go(page + 1));
  // (a swipe across the list turns the page; the tap that ends a swipe opens nothing)
  let start: { x: number; y: number; id: number } | null = null;
  let swallow = false;
  surface.addEventListener('pointerdown', (e) => { start = { x: e.clientX, y: e.clientY, id: e.pointerId }; swallow = false; });
  surface.addEventListener('pointerup', (e) => {
    if (!start || start.id !== e.pointerId) return;
    const by = swipeTurn(e.clientX - start.x, e.clientY - start.y);
    start = null;
    if (!by) return;
    swallow = true;
    go(page + by);
  });
  surface.addEventListener('pointercancel', () => (start = null));
  surface.addEventListener('click', (e) => {
    if (!swallow) return;
    swallow = false;
    e.stopPropagation();
    e.preventDefault();
  }, true);
  return {
    bar,
    page: () => page,
    go,
    sized(n, p) {
      count = n;
      per = Math.max(1, p);
      go(page, true);
    },
  };
}
