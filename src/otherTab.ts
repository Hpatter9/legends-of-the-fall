// FIX-SAVES (docs/notes/fix-saves.md, the rules in `otherTabRules.ts`): the page's ear for another tab writing the save. From the first
// such write this page saves nothing more, and a standard card says why, with one button: load the game again. The card comes back if it
// is closed some other way (Escape, another screen closing every card): a page that no longer saves must not be played on unawares.

import { menuFoot, menuWell, ornateMenu } from './ornateMenu';
import { savesStopped, stopSaves } from './sim/saveGuard';
import { OTHER_TAB_WORDS, takenOver } from './otherTabRules';

let reloading = false;

function tell(): void {
  const menu = ornateMenu({
    id: 'otherTab',
    eyebrow: 'The Keep’s records',
    title: OTHER_TAB_WORDS.title,
    onClose: () => {
      if (!reloading) setTimeout(tell, 0);
    },
  });
  const well = menuWell(menu.body);
  for (const line of OTHER_TAB_WORDS.lines) {
    const p = document.createElement('p');
    p.textContent = line;
    well.append(p);
  }
  menuFoot(menu, {
    primary: {
      label: OTHER_TAB_WORDS.reload,
      onClick: () => {
        reloading = true;
        location.reload();
      },
    },
  }).primary?.focus();
}

/** Listen from now on (called once the keep has been read: before that this page holds nothing another page's save could be newer than). */
export function watchOtherTab(): void {
  addEventListener('storage', (e) => {
    let ours = false;
    try {
      ours = e.storageArea === localStorage;
    } catch {
      /* (no storage here: nothing of ours changed) */
    }
    // (saves already stopped: this page is itself starting over or loading a code, or has been told)
    if (!ours || !takenOver(e.key) || savesStopped()) return;
    stopSaves();
    tell();
  });
}
