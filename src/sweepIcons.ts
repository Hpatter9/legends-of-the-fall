// ART-SWEEP (docs/notes/art-sweep.md): the owner's painted small icons on the page. `sweepImg` is one picture; `iconText` fills an
// element with a line of words whose glyphs (★☆◇●○▲▼✓🔒♛⚔☠✦) are drawn as their pictures (`iconRuns`); `coinText` is a sum of gold
// with the coin before it. The names and the glyphs are `sweepIconRules.ts`; the stylesheet is `sweepIcons.css`.

import { GLYPH_WORDS, iconRuns, sweepUrl, type SweepIcon } from './sweepIconRules';

/** One painted icon as an <img> (never smoothed away: these are paintings, not pixel art). `alt` is what it says to a screen reader. */
export function sweepImg(name: SweepIcon, cls = 'swIco', alt = ''): HTMLImageElement {
  const im = document.createElement('img');
  im.decoding = 'async';
  im.src = sweepUrl(name);
  im.className = cls;
  im.alt = alt;
  im.draggable = false;
  return im;
}

/** The nodes of a line of words with its glyphs drawn as pictures (each picture's alt its name, so a screen reader still says it). */
export function iconNodes(line: string, gem?: SweepIcon, cls = 'swIco', money = false): Node[] {
  return iconRuns(line, gem, money).map((r) => ('icon' in r ? sweepImg(r.icon, cls, GLYPH_WORDS[r.icon]) : document.createTextNode(r.text)));
}

/** Fill `el` with a line of words, its glyphs drawn as pictures; returns `el`. */
export function iconText<E extends HTMLElement>(el: E, line: string, gem?: SweepIcon): E {
  el.replaceChildren(...iconNodes(line, gem));
  return el;
}

/** Fill `el` with a line of words whose sums ("+53 gold", "+17 crowns") and glyphs are drawn as their pictures; returns `el`. */
export function moneyText<E extends HTMLElement>(el: E, line: string): E {
  el.replaceChildren(...iconNodes(line, undefined, 'swIco', true));
  return el;
}

/** A new element (as `el(tag, cls, text)` makes) with its glyphs drawn as pictures. */
export function iconEl(tag: string, cls: string, line: string, gem?: SweepIcon): HTMLElement {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  return iconText(e, line, gem);
}

/** A sum with its currency's picture before it ("<coin> 37"), as a span a screen reader reads "37 gold". */
export function sumWith(icon: SweepIcon, amount: string | number, words: string, cls = 'swSum'): HTMLSpanElement {
  const s = document.createElement('span');
  s.className = cls;
  s.setAttribute('aria-label', `${amount} ${words}`);
  s.append(sweepImg(icon), document.createTextNode(String(amount)));
  return s;
}

/** A sum of gold: the coin, then the number. */
export const coinText = (amount: string | number, cls?: string): HTMLSpanElement => sumWith('coin', amount, 'gold', cls);

/** Set `el` to a sum with its currency's picture before it ("Hire · <coin> 30": `lead` the words before it), keeping the picture when
 *  nothing changed (the fight's top bar is set every frame, and a picture made afresh each time would blink). `words` names the
 *  currency for a screen reader. */
export function setSum(el: HTMLElement, icon: SweepIcon, amount: string | number, words: string, lead = ''): void {
  const key = `${icon}|${lead}|${amount}`;
  if (el.dataset.swSum === key) return;
  el.dataset.swSum = key;
  el.setAttribute('aria-label', `${lead}${amount} ${words}`);
  el.classList.add('swSum');
  el.replaceChildren(...(lead ? [document.createTextNode(lead)] : []), sweepImg(icon), document.createTextNode(String(amount)));
}

/** Set `el` to plain words again after `setSum` (its picture and its label go). */
export function clearSum(el: HTMLElement, text: string): void {
  delete el.dataset.swSum;
  el.removeAttribute('aria-label');
  el.classList.remove('swSum');
  el.textContent = text;
}

const escHtml = (s: string): string => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/** A line of words as HTML (escaped) with its glyphs drawn as their pictures, for the views that write their markup whole. */
export function iconHtml(line: string, gem?: SweepIcon, money = false): string {
  return iconRuns(line, gem, money)
    .map((r) => ('icon' in r ? `<img class="swIco" src="${sweepUrl(r.icon)}" alt="${GLYPH_WORDS[r.icon]}">` : escHtml(r.text)))
    .join('');
}
