// DECREE-EXPLAIN (docs/notes/decree-explain.md): the Decree's card, the standard ornate menu. The same card every time: the crown, the
// ruler's Decree by name and what it does, that it is the king's once-a-fight call, how it fills, how it is cast and why. Raised by the
// game the first time a Decree fills in a fight (once a save; the fight held), and opened by the player with a hold on its crown in the
// spell fan or on the Last Stand's mana box, or a tap on it on the King page, in Settings' ruler page and on the king's choice. The words
// are `decreeWords.ts`.

import { menuFoot, menuWell, ornateMenu } from './ornateMenu';
import { decreeLines, type DecreePlace } from './decreeWords';
import { DECREES, type DecreeId } from './sim/decrees';

/** The Decree's picture: the crown its node wears in the spell fan. */
export const DECREE_ART = 'ui/ic-crown.png';

/**
 * Open the card for Decree `id`. `first`: the game raised it as the Decree first filled (eyebrow "Your Decree is ready", "Got it");
 * otherwise the player asked (eyebrow "The king's Decree", "Close"). `where` says how it is cast where the player is. `onClose` once it
 * has gone.
 */
export function openDecreeCard(id: DecreeId, o: { first?: boolean; where?: DecreePlace; onClose?: () => void } = {}): void {
  const d = DECREES[id];
  const menu = ornateMenu({
    id: 'decreeCard',
    eyebrow: o.first ? 'Your Decree is ready' : 'The king’s Decree',
    title: d.name,
    label: `Your Decree: ${d.name}`,
    asked: !o.first,
    onClose: o.onClose,
  });
  const img = document.createElement('img');
  img.className = 'tuArt dcArt';
  img.src = DECREE_ART;
  img.alt = '';
  menu.body.append(img);
  const well = menuWell(menu.body);
  const list = document.createElement('ul');
  list.className = 'tuLines';
  for (const line of decreeLines(id, o.where ?? 'fan')) {
    const li = document.createElement('li');
    li.textContent = line;
    list.append(li);
  }
  well.append(list);
  if (o.first) menuFoot(menu, { primary: { label: 'Got it', onClick: () => menu.close() } });
  else menuFoot(menu, { back: { word: 'close' } });
}

/** A press held this long (ms) on the Decree's crown or box opens its card, and its tap is not taken as a cast. */
export const DECREE_HOLD_MS = 450;
/** How far (px) a finger may wander through a hold. */
const HOLD_SLOP = 10;

/**
 * Let a long press (or a phone's long tap, `contextmenu`) on `el` open the card; returns a check for the click handler: whether the
 * click that follows a hold should be swallowed (true once, after a hold).
 */
export function holdForDecree(el: HTMLElement, open: () => void): () => boolean {
  let timer: number | null = null;
  let held = false;
  const stop = () => {
    if (timer !== null) clearTimeout(timer);
    timer = null;
  };
  let from: [number, number] = [0, 0];
  el.addEventListener('pointerdown', (e) => {
    held = false;
    stop();
    from = [e.clientX, e.clientY];
    timer = window.setTimeout(() => {
      timer = null;
      held = true;
      open();
    }, DECREE_HOLD_MS);
  });
  // (a finger that slides off is a drag, not a hold; the node easing out under a still finger is not: only a real move counts)
  el.addEventListener('pointermove', (e) => {
    if (timer !== null && Math.hypot(e.clientX - from[0], e.clientY - from[1]) > HOLD_SLOP) stop();
  });
  for (const ev of ['pointerup', 'pointercancel'] as const) el.addEventListener(ev, stop);
  el.addEventListener('contextmenu', (e) => {
    e.preventDefault();
    if (held) return;
    stop();
    held = true;
    open();
  });
  return () => {
    if (!held) return false;
    held = false;
    return true;
  };
}
