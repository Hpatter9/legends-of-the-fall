// A button that asks first (the army page's "Leave ...?", and the Daily's since FIX-RUNS): plain DOM, no game rules.

/** A button that asks first: the first tap changes its words, the second does it (and a pause puts it back). */
export function twoTap(btn: HTMLButtonElement, ask: string, then: () => void): void {
  // (its own parts, not only their text: a button may hold a second line)
  const words = [...btn.childNodes];
  let armed: ReturnType<typeof setTimeout> | undefined;
  btn.addEventListener('click', () => {
    if (armed === undefined) {
      btn.textContent = ask;
      armed = setTimeout(() => {
        btn.replaceChildren(...words);
        armed = undefined;
      }, 3000);
      return;
    }
    clearTimeout(armed);
    then();
  });
}
