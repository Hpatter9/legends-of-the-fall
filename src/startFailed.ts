// FIX-SAVES 2 (docs/notes/fix-saves.md, the words in `startFailedRules.ts`): a way back when the game cannot start. The loading screen
// used to end on one line, "Could not start: ...", with the keep in the storage and no way to reach it. Now a standard card says so and
// offers four things that need nothing of the game to have started: load it again, copy the save code (read straight from the
// storage), report it (`reportView.ts`), or start over (two taps, as in Settings).

import { menuChoice, menuNote, menuWell, ornateMenu } from './ornateMenu';
import { showCopyCode } from './saveCodeView';
import { showReport } from './reportView';
import { SAVE_KEYS, settings, startOver } from './settings';
import { answersSure, tapAt } from './sureRules';
import { faultText, START_FAILED_WORDS as W, SURE_MS } from './startFailedRules';

/** Put the card up over the loading screen. It has no way out but its choices. */
export function showStartFailed(err: unknown): void {
  const menu = ornateMenu({ id: 'startFailed', eyebrow: 'The Keep’s records', title: W.title, asked: true, onClose: () => setTimeout(() => showStartFailed(err), 0) });
  const well = menuWell(menu.body);
  for (const line of W.lines) {
    const p = document.createElement('p');
    p.textContent = line;
    well.append(p);
  }
  menuChoice(menu.body, { title: W.again.title, lines: [W.again.line], onPick: () => location.reload() });
  menuChoice(menu.body, {
    title: W.copy.title,
    lines: [W.copy.line],
    onPick: () => {
      let ruler: string | undefined;
      try {
        ruler = settings().ruler;
      } catch {
        /* (no settings read: the code carries the keep alone) */
      }
      void showCopyCode(SAVE_KEYS, ruler);
    },
  });
  menuChoice(menu.body, { title: W.report.title, lines: [W.report.line], onPick: () => showReport() });
  let armed = 0;
  let askedAt = 0;
  const over = menuChoice(menu.body, {
    title: W.over.title,
    lines: [W.over.line],
    onPick: () => {
      // (FIX-FINGERS: a finger's bounce is no answer)
      if (Date.now() - armed <= SURE_MS) return void (answersSure(askedAt, tapAt()) && startOver());
      armed = Date.now();
      askedAt = performance.now();
      setWords(over, W.sure);
      setTimeout(() => {
        if (Date.now() - armed >= SURE_MS) setWords(over, W.over);
      }, SURE_MS + 100);
    },
  });
  menuNote(menu.body, W.fault(faultText(err))).classList.add('startFailedFault');
}

/** Change a choice's title and line in place. */
function setWords(b: HTMLElement, w: { title: string; line: string }): void {
  const [title, line] = [b.querySelector('b, .omChoiceTitle, strong'), b.querySelector('small, .omChoiceLine, span:not(.rlIco)')];
  if (title) title.textContent = w.title;
  if (line) line.textContent = w.line;
}
