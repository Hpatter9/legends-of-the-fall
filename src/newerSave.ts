// SAVE-FORMAT (docs/notes/fix-saves.md, the rules in `sim/saveFormat.ts`): the card for a save written by a newer version of the game than this
// one. Met at the start, the game goes no further: nothing is loaded, nothing saved, the keep stays whole in the storage until the game is
// updated. Met in a save code, nothing is written and the player may carry on with the keep they have.

import { appUpdate, inApp, STORE } from './appUpdate';
import { getUpdate } from './getUpdate';
import { menuChoice, menuFoot, menuNote, menuWell, ornateMenu } from './ornateMenu';
import { NEWER_SAVE_WORDS as W } from './newerSaveWords';
import { stopSaves } from './sim/saveGuard';
import { tooNew } from './sim/saveFormat';

const RELEASES = 'https://github.com/hpatter9/legends-of-the-fall/releases/latest';

/** Put the card up. `code`: the save came by a save code, so the keep here can be played on (Close); else there is no way on but Update.
 *  `copy`: offers the save code of the keep left alone. */
export function showNewerSave(o: { code: boolean; copy?: () => void }): void {
  const menu = ornateMenu({
    id: 'newerSave',
    eyebrow: 'The Keep’s records',
    title: W.title,
    asked: true,
    // (at the start it comes back however it is closed: the game behind it has not begun)
    onClose: o.code ? undefined : () => setTimeout(() => showNewerSave(o), 0),
  });
  const well = menuWell(menu.body);
  const store = inApp() && STORE !== '';
  for (const line of [...(o.code ? W.code : W.start), ...(store ? [W.store] : [])]) {
    const p = document.createElement('p');
    p.textContent = line;
    well.append(p);
  }
  if (o.copy) menuChoice(menu.body, { title: W.copy.title, lines: [W.copy.line], onPick: o.copy });
  const said = menuNote(menu.body);
  said.setAttribute('role', 'status');
  const update = (): void => {
    if (inApp()) return void window.open(appUpdate()?.url ?? RELEASES, '_blank', 'noopener');
    if (foot.primary) foot.primary.disabled = true;
    const door = { sw: navigator.serviceWorker, reload: () => location.reload(), wait: (ms: number) => new Promise<void>((ok) => setTimeout(ok, ms)) };
    void getUpdate(door, (words) => (said.textContent = words)).finally(() => foot.primary && (foot.primary.disabled = false));
  };
  const foot = menuFoot(menu, {
    ...(o.code ? { back: { word: W.stay } } : {}),
    // (a store's build is updated by its store: no button that does nothing)
    ...(store ? {} : { primary: { label: W.update, onClick: update } }),
  });
  (foot.primary ?? foot.back)?.focus();
}

/** At the start, before anything of the save is read into the game: true if the keep here is a newer version's. Saves are stopped and the
 *  card is up; the caller goes no further. */
export function stopForNewerSave(copy: () => void): boolean {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem('legends.meta');
  } catch {
    /* (no storage to read: no save either) */
  }
  if (!tooNew(raw)) return false;
  stopSaves();
  showNewerSave({ code: false, copy });
  return true;
}
