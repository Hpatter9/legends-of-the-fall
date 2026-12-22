// UPDATE-PROGRESS (docs/notes/quick-updates.md): the line on Settings' Updates page while a new version is being fetched. The rules are
// `updateProgressRules.ts`; this listens to the new version's worker and writes the line, there and nowhere else.

import { fetchingLine, heard, type Fetching } from './updateProgressRules';

let now: Fetching | null = null;
let line: HTMLElement | null = null;

function write(): void {
  if (!line) return;
  const words = fetchingLine(now, Date.now());
  line.hidden = !words;
  if (words && line.textContent !== words) line.textContent = words;
}

/** Start listening (the web build only: the app has no worker). */
export function watchFetching(): void {
  const sw = typeof navigator !== 'undefined' ? navigator.serviceWorker : undefined;
  sw?.addEventListener('message', (e) => {
    now = heard(now, e.data, Date.now(), !!sw.controller);
    write();
  });
}

/** The line for the Updates page, hidden while nothing is being fetched. */
export function fetchingRow(): HTMLElement {
  line = document.createElement('p');
  line.className = 'updateFetching';
  line.setAttribute('role', 'status');
  write();
  return line;
}
