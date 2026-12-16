// MERGE-MARK (docs/notes/merge-mark.md): a bench card whose hero has a match ready wears a rising-star badge in its top corner (a small gold
// orb with a gold star and an up chevron, the ART-SWEEP icons `pip`, `star` and `up`), on the frame and off the face, and a soft gold rim that breathes in step with
// every other ready card, gold sparkles rising slowly from its foot. A tap on the badge or the card merges: the match's rim flares, a thread
// of gold runs between the two, then the merge plays. Reduced motion: a still rim and badge, no pulse, no sparkles, no thread. The rules
// are `mergeMarkRules.ts`.

import { inStep, MERGE_AFTER_MS, threadOf, THREAD_MS, type Pt } from './mergeMarkRules';

const reduced = (): boolean => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Mark a bench card ready to merge: its badge (a tap on it calls `onTap`), its rim and its sparkles, the rim and the badge's pulse in step
 *  with every other ready card. */
export function markReady(card: HTMLElement, onTap: () => void): void {
  card.classList.add('mergeReady');
  card.style.setProperty('--rim-delay', `${inStep(performance.now())}ms`);
  const badge = document.createElement('button');
  badge.type = 'button';
  badge.className = 'mergeBadge';
  badge.title = 'A match is ready: tap to merge the two (or drag one onto the other)';
  badge.setAttribute('aria-label', 'Merge with its match');
  // (spans, not the card's `i`s: the card's own stars are `i`s, styled)
  badge.innerHTML = '<span class="mbStar" aria-hidden="true"></span><span class="mbUp" aria-hidden="true"></span>';
  // (a press on it still picks the card up, so a drag from it works as ever; only a tap merges)
  badge.addEventListener('click', (e) => {
    e.stopPropagation();
    onTap();
  });
  card.append(badge);
  if (!reduced()) {
    const sparks = document.createElement('span');
    sparks.className = 'mergeSparks';
    sparks.setAttribute('aria-hidden', 'true');
    for (let i = 0; i < 4; i++) sparks.append(document.createElement('i'));
    card.append(sparks);
  }
}

/** The tap's show: the match's rim flares, and a thread of gold light runs from the tapped card to it; then `done` (the merge). Reduced
 *  motion: straight to `done`. `to` is the match's card, or its place on the board (client px). */
export function playMergeThread(from: HTMLElement, to: HTMLElement | Pt, done: () => void): void {
  if (reduced()) return done();
  const centre = (e: HTMLElement): Pt => {
    const r = e.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height * 0.4 };
  };
  const a = centre(from);
  const b = to instanceof HTMLElement ? centre(to) : to;
  from.classList.add('mergeFlare');
  if (to instanceof HTMLElement) to.classList.add('mergeFlare');
  const line = document.createElement('div');
  line.className = 'mergeThread';
  document.body.append(line);
  const t0 = performance.now();
  const step = (t: number) => {
    const k = (t - t0) / THREAD_MS;
    const th = threadOf(a, b, k);
    line.style.transform = `translate(${th.x}px, ${th.y}px) rotate(${th.angle}rad)`;
    line.style.width = `${th.len.toFixed(1)}px`;
    if (t - t0 < MERGE_AFTER_MS) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
  setTimeout(() => {
    line.remove();
    from.classList.remove('mergeFlare');
    if (to instanceof HTMLElement) to.classList.remove('mergeFlare');
    done();
  }, MERGE_AFTER_MS);
}
