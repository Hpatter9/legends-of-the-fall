// REPORT (docs/notes/report-problem.md): the "Report a problem" card, a standard ornate card opened from Settings and from the card of a
// game that could not start. A box for the player's words, the whole report under it as it will be sent, and Copy and Send.

import { menuChoice, menuFoot, menuNote, menuWell, ornateMenu } from './ornateMenu';
import { makeReport, readPhone, sendReport } from './report';
import { FAULTS, REPORT_TO, REPORT_WORDS as W } from './reportRules';
import { copyText } from './storageNotice';

export function showReport(opener?: HTMLElement): void {
  const menu = ornateMenu({ id: 'report', eyebrow: W.eyebrow, title: W.title, asked: true, onClose: () => opener?.focus() });
  const at = Date.now();
  const label = document.createElement('label');
  label.className = 'reportAsk';
  label.htmlFor = 'reportSaid';
  label.textContent = W.ask;
  const said = document.createElement('textarea');
  said.id = 'reportSaid';
  said.className = 'reportSaid';
  said.rows = 3;
  said.maxLength = FAULTS.SAID;
  said.placeholder = W.hint;
  menu.body.append(label, said);
  menuNote(menu.body, REPORT_TO ? `${W.shown} ${W.goesTo(REPORT_TO)}` : W.shown);
  const text = document.createElement('pre');
  text.className = 'reportText';
  text.tabIndex = 0;
  menuWell(menu.body).append(text);
  // (what is shown is what is sent: both read this one text)
  const write = (): void => void (text.textContent = makeReport(said.value, at));
  write();
  void readPhone().then(write);
  said.addEventListener('input', write);

  const told = menuNote(menu.body);
  told.setAttribute('role', 'status');
  const copy = menuChoice(menu.body, {
    title: W.copy,
    lines: [W.copyLine],
    onPick: () =>
      void copyText(text.textContent ?? '').then((ok) => {
        copy.querySelector('b')!.textContent = ok ? W.copied : W.copyFailed;
      }),
  });
  copy.classList.add('reportCopy');
  const foot = menuFoot(menu, {
    back: { word: 'close' },
    primary: {
      label: W.send,
      onClick: () => {
        if (foot.primary) foot.primary.disabled = true;
        const words = text.textContent ?? '';
        void sendReport(words)
          .then(async (ok) => {
            if (!ok) told.textContent = (await copyText(words)) ? W.noShare : W.copyFailed;
          })
          .finally(() => {
            if (foot.primary) foot.primary.disabled = false;
          });
      },
    },
  });
}
