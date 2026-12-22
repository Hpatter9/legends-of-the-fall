// FILM-WIRE-2 (docs/notes/film-wire-2.md): a story film at its moment (`storyFilmRules.ts` picks which), played full screen over the page by
// the Eidolon films' player (`eidolonFilm.ts`: Skip, Back, the card's fallbacks on a file that will not load, start or finish). What
// follows it is the moment's own (the short boss entrance, the scene's end card, the building's card, the War Council, the king's pick).
// With reduced motion nothing plays by itself: a card of the standard ornate menu offers it ("Watch") and goes on with its button.

import { menuChoice, menuFoot, menuWell, ornateMenu } from './ornateMenu';
import { playFilm, warmFilm, type FilmEdges } from './eidolonFilm';
import { filmPlan, type Film } from './eidolonFilmRules';
import { filmOffer, introFilm, kingFilm, markFilm } from './storyFilmRules';
import { rewardOf } from './sim/questPay';
import type { QuestDef } from './sim/questData';
import type { Meta } from './sim/meta';
import { TITLE_PICTURE } from './titleBeat';

/** Whether the phone asks for reduced motion. */
const reducedMotion = (): boolean => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/** INTRO-SHADOW: the intro stands between two cards on one painting, so that painting is up until its first frame, and its last picture
 *  fades off the king's pick. */
const edgesOf = (film: Film): FilmEdges => (film.name === 'intro' ? { still: TITLE_PICTURE, clear: true } : {});

/** The intro's file fetched while a new player reads the title, so that it is in by Begin (not where the phone asks for less motion). */
export function warmIntro(): Promise<unknown> {
  const film = introFilm({});
  return film && !reducedMotion() ? warmFilm(film) : Promise.resolve();
}

/** How a story film's moment went: it played (however it ended), it was offered on its card (reduced motion), or there was none. */
export type StoryFilmHow = 'played' | 'offered' | 'none';

/** Play a story film (or, with reduced motion, offer it on its card); resolves once it, or its card, is over. */
export async function playStory(film: Film | undefined): Promise<StoryFilmHow> {
  const plan = filmPlan(film, reducedMotion());
  if (plan === 'card' || !film) return 'none';
  if (plan === 'play') {
    await playFilm(film, edgesOf(film));
    return 'played';
  }
  await offerFilm(film);
  return 'offered';
}

/** SHADOW-PLAY: a quest handed in that has just brought a king (`snap`, read before): their tale first, the one time, marked before it plays; then what
 *  follows (the Quest complete card), at once where there is no film to play. The caller saves with `save`. */
export function kingTaleFirst(m: Meta, snap: { def: QuestDef; kingJoins?: boolean }, save: () => void, then: () => void): void {
  const film = snap.kingJoins ? kingFilm(rewardOf(snap.def).king?.id, m) : undefined;
  if (!film) return then();
  markFilm(m, film.name);
  save();
  void playStory(film).then(then);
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
