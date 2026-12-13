// ROAD-BOONS (docs/notes/road-boons.md): the pick of three Boons at a Long Road mid-boss's win, a standard ornate card: each Boon a gilded
// row (its icon, name, what it does and its price, its hoard or "Storied"), a tap gilding it and "Take" taking it, "Skip" taking none.
// "?" on the card opens the chosen Boon's own card (`relicCard.ts`). It changes the run only through `takeBoon`.

import { menuFoot, menuNote, menuPick, menuSection, ornateMenu } from './ornateMenu';
import { relicText, RELICS } from './sim/relics';
import { setOf } from './sim/relicSets';
import { takeBoon } from './sim/roadBoons';
import { relicIcon } from './render/items';
import { openRelicCard } from './relicCard';
import type { Run } from './sim/run';
import type { Meta } from './sim/meta';

/** The row's last line: which hoard a Boon is of, or Storied. */
export const boonKin = (id: string): string => {
  const set = setOf(id);
  return set ? set.name : RELICS[id]?.rarity === 'storied' ? 'Storied: a rare find' : '';
};

/** Show the run's offer (`Run.boons`); `done` runs once it is taken or skipped, with the Boon taken. */
export function openBoonPick(run: Run, meta: Meta, done: (took?: string) => void): void {
  const offer = run.boons ?? [];
  if (!offer.length) return done();
  let picked: string | undefined;
  let settled = false;
  const finish = (id: string | null): void => {
    if (settled) return;
    settled = true;
    done(takeBoon(run, meta, id));
  };
  const menu = ornateMenu({
    id: 'roadBoons',
    eyebrow: 'The Long Road',
    title: 'Spoils of the mid-boss',
    sub: 'one Boon for the rest of this run',
    // (closed any other way than its buttons, it is skipped: the offer never waits behind another card)
    onClose: () => finish(null),
  });
  const grid = menuSection(menu.body, 'Choose one', undefined, 2);
  grid.classList.add('rbGrid');
  menuPick(grid, offer, undefined, (id) => ({ icon: relicIcon(id), title: RELICS[id]?.name ?? id, lines: [relicText(id), boonKin(id)] }), (id) => {
    picked = id;
    foot.primary!.disabled = false;
    if (look) look.disabled = false;
  });
  menuNote(menu.body, 'Restarting from a waystone begins a fresh warband, without its Boons.');
  const foot = menuFoot(menu, {
    back: { word: 'Skip', onClick: () => menu.close() },
    primary: { label: 'Take', disabled: true, onClick: () => { const id = picked ?? null; settled = true; menu.close(); done(takeBoon(run, meta, id)); } },
  });
  // (the chosen Boon's full card: its story and its hoard)
  const look = document.createElement('button');
  look.type = 'button';
  look.className = 'omBack rbLook';
  look.textContent = 'Details';
  look.disabled = true;
  look.addEventListener('click', () => picked && openRelicCard(run, picked));
  foot.primary!.before(look);
}
