// FIX-SAVES 2 (docs/notes/fix-saves.md, the rules in `sim/asideKeep.ts`): the card that offers a keep kept aside back, at the start, when
// it can be read again. Two ways on: restore it (the two keeps change places and the game loads again), or keep the one being played
// (and not be asked about that copy again). Resolves when the player has chosen to stay.

import { menuFoot, menuNote, menuWell, ornateMenu } from './ornateMenu';
import { asideOffer, ASIDE_WORDS as W, leaveAside, restoreAside, sumOf } from './sim/asideKeep';
import { SHOWN_KEYS } from './settings';
import { clearShown } from './saveCode';
import { stopSaves } from './sim/saveGuard';
import type { Meta } from './sim/meta';

export function offerAsideKeep(here: Meta): Promise<void> {
  const offer = asideOffer(localStorage, here.seed);
  if (!offer) return Promise.resolve();
  return new Promise((done) => {
    let chosen = false;
    const menu = ornateMenu({
      id: 'asideKeep',
      eyebrow: 'The Keep’s records',
      title: W.title,
      // (closed some other way: the same as waiting; they are asked again at the next start)
      onClose: () => {
        if (!chosen) done();
      },
    });
    const well = menuWell(menu.body);
    for (const text of [W.line(offer.sum, sumOf(here)), W.swap]) {
      const p = document.createElement('p');
      p.textContent = text;
      well.append(p);
    }
    const said = menuNote(menu.body);
    said.setAttribute('role', 'status');
    menuFoot(menu, {
      back: {
        word: W.stay,
        onClick: () => {
          chosen = true;
          leaveAside(localStorage, offer.raw);
          menu.close();
          done();
        },
      },
      primary: {
        label: W.restore,
        onClick: () => {
          if (!restoreAside(localStorage, offer.raw)) {
            said.textContent = W.failed;
            return;
          }
          // (as a save code's load: nothing in memory is written back, and the replaced keep's notices go with it)
          chosen = true;
          stopSaves();
          clearShown(localStorage, SHOWN_KEYS);
          location.reload();
        },
      },
    });
  });
}
