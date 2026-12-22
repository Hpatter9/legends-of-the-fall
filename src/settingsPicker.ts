// A pick-one card for Settings (the owner's ask: the rulers open as a menu on a tap, not laid out in the page). Settings
// shows one compact row with the current choice; its button opens this card over the page, listing every option. Picking
// one, Close, a tap on the dimmed backdrop, Back or Escape closes it. A standard ornate menu (`ornateMenu.ts`, FIX-UI).

import { menuFoot, menuNote, ornateMenu, type OrnateMenu } from './ornateMenu';

export interface PickerOption {
  /** What is saved when it is picked. */
  id: string;
  /** The option's button, filled by the caller (portrait, name, title...). */
  fill: (b: HTMLButtonElement) => void;
  /** Whether this is the current choice (pressed, and focused on opening). */
  on: boolean;
  /** Shown but not pickable (a costume still locked). */
  locked?: boolean;
  /** The button's own class, for the option's look (`rulerChoice`, `costumeChoice`). */
  className: string;
}

export interface PickerSpec {
  title: string;
  hint?: string;
  /** The class of the list (`rulerChoices`: the two-column grid of portraits). */
  listClass: string;
  options: readonly PickerOption[];
  onPick: (id: string) => void;
}

let menu: OrnateMenu | null = null;

/** Closes the card if it is open (also called when Settings closes, so it never outlives the page). */
export function closePicker(): void {
  menu?.close();
}

/** Whether the card is up (for checks). */
export const pickerOpen = (): boolean => !!menu;

/** Opens the card over the settings page, listing `spec`'s options; as it closes the focus goes back to `opener`. */
export function openPicker(spec: PickerSpec, opener?: HTMLElement): void {
  closePicker();
  const m = ornateMenu({
    id: 'settingsPick',
    eyebrow: 'Settings',
    title: spec.title,
    asked: true,
    onClose: () => {
      menu = null;
      if (opener?.isConnected) opener.focus();
    },
  });
  menu = m;
  // (a tap on the dimmed backdrop, not the card, closes it)
  m.root.addEventListener('click', (e) => e.target === m.root && m.close());
  if (spec.hint) menuNote(m.body, spec.hint);
  const list = document.createElement('div');
  list.className = `spList ${spec.listClass}`;
  let current: HTMLButtonElement | null = null;
  for (const o of spec.options) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = o.className;
    b.classList.toggle('on', o.on);
    b.classList.toggle('locked', !!o.locked);
    b.setAttribute('aria-pressed', String(o.on));
    if (o.locked) b.setAttribute('aria-disabled', 'true');
    o.fill(b);
    b.addEventListener('click', () => {
      if (o.locked) return;
      m.close();
      spec.onPick(o.id);
    });
    if (o.on) current = b;
    list.append(b);
  }
  m.body.append(list);
  const foot = menuFoot(m, { back: { word: 'close' } });
  (current ?? foot.back!).focus({ preventScroll: true });
  current?.scrollIntoView({ block: 'nearest' });
}
