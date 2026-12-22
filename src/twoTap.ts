// A button that asks first (the army page's "Leave ...?", and the Daily's since FIX-RUNS): plain DOM, no game rules.

import { answersSure } from './sureRules';

/** A button that asks first: the first tap changes its words, the second does it (and a pause puts it back). */
export function twoTap(btn: HTMLButtonElement, ask: string, then: () => void): void {
  // (its own parts, not only their text: a button may hold a second line)
  const words = [...btn.childNodes];
  let askedAt = 0;
  let armed: ReturnType<typeof setTimeout> | undefined;
  btn.addEventListener('click', () => {
    if (armed === undefined) {
      btn.textContent = ask;
      askedAt = performance.now();
      armed = setTimeout(() => {
        btn.replaceChildren(...words);
        armed = undefined;
      }, 3000);
      return;
    }
    // (FIX-FINGERS: a finger's bounce is no answer)
    if (!answersSure(askedAt, performance.now())) return;
    clearTimeout(armed);
    then();
  });
}
