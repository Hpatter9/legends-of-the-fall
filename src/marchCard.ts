// The March orders (DEPTH-BUILD, docs/notes/depth-design.md section 5; UI-STANDARD, docs/notes/ui-standard.md): a button on the War
// Council opens them in the standard ornate menu (`ornateMenu.ts`): the modifiers as gilded rows ("Plain march" chosen), each with its
// icon, name and lines of cost and reward, a locked one saying what opens it; then the Vigil, as its room stands. March on the War Council
// then starts the run with the orders set. The button is left out while no order is open, so a new player never sees it. Reads the rules
// only (`sim/march.ts`); the page starts the run.

import { armyById } from './sim/armies';
import { MARCHES, MARCHES_OPEN, CURSES, curseFor, marchOpen, ordersFor, standingVigil, type MarchMod, type Orders } from './sim/march';
import type { Meta } from './sim/meta';
import { roomOpen } from './sim/rooms';
import { SPELLS, type SpellId } from './sim/spells';
import { menuFoot, menuNote, menuPick, menuSection, ornateMenu } from './ornateMenu';
import { VIGILS, VIGIL_IDS, type VigilId } from './sim/chapelRooms';


/** Whether the card has anything to choose: some modifier other than the plain march is open. */
export function marchChoice(meta: Meta, army: string, tier: number): boolean {
  return vigilOpen(meta) || MARCHES_OPEN.some((d) => d.id !== 'plain' && marchOpen(meta, army, tier, d.id).open);
}
/** The Chapel's Vigil is chosen on the card too, once its room stands. */
const vigilOpen = (meta: Meta): boolean => roomOpen(meta.castle, 'vigil', meta.chapel);

/** The orders being chosen on the War Council: the march, the Vigil and the spare spell. */
export interface MarchPicks {
  chosen: MarchMod | 'plain';
  vigil?: VigilId;
  spare?: SpellId;
}

/** The orders a run starts with when none are changed: a plain march and the Shielded Vigil. */
export function defaultPicks(meta: Meta): MarchPicks {
  return {
    chosen: 'plain',
    vigil: standingVigil(meta),
  };
}

/** The run's orders from the picks (undefined for a plain march with nothing else). */
export function ordersOf(picks: MarchPicks, seed: number): Orders | undefined {
  const o = { ...(ordersFor(picks.chosen, seed) ?? {}), ...(picks.vigil ? { vigil: picks.vigil } : {}), ...(picks.spare ? { spare: picks.spare } : {}) };
  return Object.keys(o).length ? o : undefined;
}

/** The War Council button's line: the march and what else is set ("Cursed · Shielded"). */
export function marchLine(picks: MarchPicks): string {
  const parts = [MARCHES.find((d) => d.id === picks.chosen)?.name ?? 'Plain march'];
  if (picks.vigil) parts.push(VIGILS[picks.vigil].name);
  if (picks.spare) parts.push(SPELLS[picks.spare].name);
  return parts.join(' · ');
}

/** Open the March orders over the War Council. Choices are made in the menu; "Set orders" keeps them (`set`), Close leaves them as they were.
 *  (PARTY-LINE 2: nothing in the game opens it now, the War Council's Plan gone at the owner's word; it and the orders' rules are kept for a
 *  later home. Marches take `defaultPicks`.) */
export function openMarchOrders(meta: Meta, army: string, tier: number, seed: number, now: MarchPicks, set: (picks: MarchPicks) => void): void {
  const a = armyById(army);
  const tierName = ['Normal', 'Hard', 'Elite', 'Legendary', 'Mythic'][tier] ?? 'Normal';
  const p: MarchPicks = { ...now };
  const menu = ornateMenu({ asked: true, id: 'marchOrders', eyebrow: 'The War Council', title: 'March orders', sub: `${a?.name ?? army} · ${tierName} · one order for the whole run`, kind: 'sheet' });
  const body = menu.body;
  // (the march: each order's cost and reward; a locked one says what opens it. Cursed names this run's curse)
  const grid = menuSection(body, 'The march', 'one for the whole run', 2);
  const note = menuNote(body);
  const tell = () => {
    note.textContent = p.chosen === 'cursed' ? `This run's curse: ${CURSES[curseFor(seed)].name}. ${CURSES[curseFor(seed)].line}` : '';
    note.hidden = !note.textContent;
  };
  menuPick(grid, MARCHES_OPEN, MARCHES_OPEN.find((d) => d.id === p.chosen), (d) => {
    const open = marchOpen(meta, army, tier, d.id);
    return { icon: d.icon, title: d.name, disabled: !open.open, lines: open.open ? [d.change, [d.reward, 'pay']] : [[open.lock ?? '', 'lock']] };
  }, (d) => {
    p.chosen = d.id;
    tell();
  });
  tell();
  // (the Chapel's Vigil, once its room stands: how a hero rises when a life raises it, TEN-LIVES)
  if (p.vigil) menuPick(menuSection(body, 'The Vigil', 'when a life raises a hero, it rises'), VIGIL_IDS, p.vigil, (id) => ({ icon: VIGILS[id].icon, title: VIGILS[id].name, lines: [VIGILS[id].line] }), (id) => (p.vigil = id));
  // (KING-FIRST: the Mage Tower's Spell Lectern was retired, its room refunded once: `lectern.ts`; spells are swapped freely out of a fight)
  menuFoot(menu, {
    back: { word: 'close' },
    primary: {
      label: 'Set orders',
      onClick: () => {
        menu.close();
        set(p);
      },
    },
  });
}
