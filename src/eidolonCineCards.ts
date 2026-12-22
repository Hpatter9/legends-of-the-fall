// EIDOLON-CINE-OFF (docs/notes/eidolon-cine-off.md): the cards that stand in for the Eidolon chains' films: a plain card of the standard
// ornate menu, its words from `eidolonCineRules.ts` and, for a binding, the Eidolon's card art over them. Each waits for its button (or
// Close, or Escape) and then resolves, so the page goes on as it did after the film. EIDOLON-FILM-WIRE: the chain's new film, when its file is
// in, plays before the card (`eidolonFilm.ts`).

import { menuChoice, menuFoot, menuNote, menuWell, ornateMenu } from './ornateMenu';
import { cardUrl } from './eidolonCall';
import type { ChainCard } from './eidolonCineRules';
import { playFilm } from './eidolonFilm';
import { filmPlan } from './eidolonFilmRules';

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = ''): HTMLElementTagNameMap[K] => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text) e.textContent = text;
  return e;
};

/** Whether the phone asks for reduced motion. */
const reducedMotion = (): boolean => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Show a chain's card and wait for it to go. EIDOLON-FILM-WIRE: a card with its chain's film plays the film first, full screen, and the
 *  card after it (however the film ended: run out, skipped, or failed to load); with reduced motion the card shows at once, with a "Watch"
 *  row that plays the film over it. */
export async function showChainCard(c: ChainCard): Promise<void> {
  const plan = filmPlan(c.film, reducedMotion());
  if (plan === 'play' && c.film) await playFilm(c.film);
  return cardOnly(c, plan === 'offer');
}

function cardOnly(c: ChainCard, offer: boolean): Promise<void> {
  return new Promise((done) => {
    const menu = ornateMenu({ id: c.id, eyebrow: c.eyebrow, title: c.title, sub: c.sub, onClose: () => done() });
    if (c.art) {
      const pic = el('img', 'eccArt');
      pic.alt = '';
      pic.draggable = false;
      pic.src = cardUrl(c.art);
      menu.body.append(pic);
    }
    const well = menuWell(menu.body);
    well.classList.add('eccLines');
    for (const line of c.lines) well.append(el('p', '', line));
    if (c.deed) menu.body.append(el('p', 'eccDeed', c.deed));
    if (c.hint) menu.body.append(el('p', 'eccHint', c.hint));
    if (!c.lines.length) menuNote(menu.body, c.title);
    // (reduced motion: the film is offered, never played on its own)
    if (offer && c.film) {
      const film = c.film;
      menuChoice(menu.body, { title: 'Watch', lines: ['The film, with sound'], onPick: () => void playFilm(film) });
    }
    menuFoot(menu, { back: { word: 'close' }, primary: { label: c.button, onClick: () => menu.close() } });
  });
}
