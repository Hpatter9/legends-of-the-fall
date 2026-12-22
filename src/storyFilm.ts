// FILM-WIRE-2 (docs/notes/film-wire-2.md): a story film at its moment (`storyFilmRules.ts` picks which), played full screen over the page by
// the Eidolon films' player (`eidolonFilm.ts`: Skip, Back, the card's fallbacks on a file that will not load, start or finish). What
// follows it is the moment's own (the short boss entrance, the scene's end card, the building's card, the War Council, the king's pick).
// With reduced motion nothing plays by itself: a card of the standard ornate menu offers it ("Watch") and goes on with its button.

import { menuChoice, menuFoot, menuWell, ornateMenu } from './ornateMenu';
import { playFilm } from './eidolonFilm';
import { filmPlan, type Film } from './eidolonFilmRules';
import { filmOffer } from './storyFilmRules';

/** Whether the phone asks for reduced motion. */
const reducedMotion = (): boolean => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/** How a story film's moment went: it played (however it ended), it was offered on its card (reduced motion), or there was none. */
export type StoryFilmHow = 'played' | 'offered' | 'none';

/** Play a story film (or, with reduced motion, offer it on its card); resolves once it, or its card, is over. */
export async function playStory(film: Film | undefined): Promise<StoryFilmHow> {
  const plan = filmPlan(film, reducedMotion());
  if (plan === 'card' || !film) return 'none';
  if (plan === 'play') {
    // (INTRO-SHADOW: the intro's last picture fades off the king's pick)
    await playFilm(film, film.name === 'intro');
    return 'played';
  }
  await offerFilm(film);
  return 'offered';
}

/** The card a story film is offered on: what it tells, a "Watch" row that plays it over the card, and the button that goes on. */
export function offerFilm(film: Film): Promise<void> {
  const w = filmOffer(film);
  return new Promise((done) => {
    const menu = ornateMenu({ id: 'storyFilm', eyebrow: w.eyebrow, title: w.title, onClose: () => done() });
    const well = menuWell(menu.body);
    for (const line of w.lines) {
      const p = document.createElement('p');
      p.textContent = line;
      well.append(p);
    }
    menuChoice(menu.body, { title: 'Watch', lines: ['The film, with sound'], onPick: () => void playFilm(film) });
    menuFoot(menu, { back: { word: 'close' }, primary: { label: w.button, onClick: () => menu.close() } });
  });
}
