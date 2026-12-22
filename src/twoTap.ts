// A button that asks first (the army page's "Leave ...?", and the Daily's since FIX-RUNS): plain DOM, no game rules.

import { answersSure, tapAt } from './sureRules';

/** A button that asks first: the first tap changes its words, the second does it (and a pause puts it back). Returns its first tap alone, for
 *  another way of asking the same (the phone's Back): it puts the question up, or keeps it up, and never answers it. */
export function twoTap(btn: HTMLButtonElement, ask: string, then: () => void): () => void {
  // (its own parts, not only their text: a button may hold a second line)
  const words = [...btn.childNodes];
  let askedAt = 0;
  let armed: ReturnType<typeof setTimeout> | undefined;
  const put = (): void => {
    if (armed === undefined) {
      btn.textContent = ask;
      askedAt = performance.now();
    } else clearTimeout(armed);
    armed = setTimeout(() => {
      btn.replaceChildren(...words);
      armed = undefined;
    }, 3000);
  };
  btn.addEventListener('click', () => {
    if (armed === undefined) return put();
    // (FIX-FINGERS: a finger's bounce is no answer)
    if (!answersSure(askedAt, tapAt())) return;
    clearTimeout(armed);
    then();
  });
  return put;
}
