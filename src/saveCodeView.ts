// IPHONE-SAVES (docs/notes/iphone-saves.md): Settings, Save and data's two save-code cards, each a standard ornate card. "Copy save code"
// shows the code and copies it; "Load save code" takes a pasted code, checks it in full (`decodeSave`), says what it holds and asks before
// it replaces the keep here, then loads the game again from it. A bad code is refused with its reason and nothing is written.

import { applySave, clearShown, CODE_WORDS, decodeSave, encodeSave, packSave, packSummary, type SavePack } from './saveCode';
import { menuFoot, menuNote, menuWell, ornateMenu } from './ornateMenu';
import { showNewerSave } from './newerSave';
import { copyText } from './storageNotice';
import { stopSaves } from './sim/saveGuard';

/** The code box, read-only for a code shown, editable for a code pasted. */
function codeBox(value: string, readonly: boolean): HTMLTextAreaElement {
  const box = document.createElement('textarea');
  box.className = 'saveCodeBox';
  box.value = value;
  box.readOnly = readonly;
  box.spellcheck = false;
  box.autocapitalize = 'off';
  box.setAttribute('autocomplete', 'off');
  box.setAttribute('aria-label', 'Save code');
  box.rows = 5;
  return box;
}

/** The "Copy save code" card: the code made from the save as it is, shown in a box and copied with a tap. */
export async function showCopyCode(keys: readonly string[], ruler: string | undefined, opener?: HTMLElement): Promise<void> {
  const code = await encodeSave(packSave(localStorage, keys, ruler));
  const menu = ornateMenu({ id: 'saveCodeCopy', eyebrow: 'The Keep’s records', title: CODE_WORDS.copyTitle, asked: true, onClose: () => opener?.focus() });
  const well = menuWell(menu.body);
  for (const line of CODE_WORDS.copyLines) {
    const p = document.createElement('p');
    p.textContent = line;
    well.append(p);
  }
  const box = codeBox(code, true);
  box.addEventListener('focus', () => box.select());
  menu.body.append(box);
  const foot = menuFoot(menu, {
    back: { word: 'close' },
    primary: {
      label: CODE_WORDS.copy,
      onClick: () => {
        void copyText(code).then((ok) => {
          if (foot.primary) foot.primary.textContent = ok ? CODE_WORDS.copied : CODE_WORDS.copyFailed;
          if (!ok) box.select();
        });
      },
    },
  });
  foot.primary?.focus();
}

/** The "Load save code" card: a box to paste into, the code checked as Load is tapped, a refusal said under the box. `shown` are the
 *  device's records of what the keep here was shown, cleared with it (FIX-SAVES). */
export function showLoadCode(keys: readonly string[], setRuler: (ruler: string) => void, opener?: HTMLElement, shown: readonly string[] = []): void {
  const menu = ornateMenu({ id: 'saveCodeLoad', eyebrow: 'The Keep’s records', title: CODE_WORDS.loadTitle, asked: true, onClose: () => opener?.focus() });
  const p = document.createElement('p');
  p.textContent = CODE_WORDS.loadLine;
  menuWell(menu.body).append(p);
  const box = codeBox('', false);
  box.placeholder = 'LOTK…';
  menu.body.append(box);
  const said = menuNote(menu.body);
  said.classList.add('saveCodeSaid');
  said.setAttribute('role', 'status');
  const foot = menuFoot(menu, {
    back: { word: 'close' },
    primary: {
      label: CODE_WORDS.load,
      onClick: () => {
        if (foot.primary) foot.primary.disabled = true;
        void decodeSave(box.value).then((r) => {
          if (foot.primary) foot.primary.disabled = false;
          if ('trouble' in r) {
            said.textContent = CODE_WORDS.trouble[r.trouble];
            if (r.trouble === 'newer') showNewerSave({ code: true });
            return;
          }
          said.textContent = '';
          confirmLoad(keys, r.pack, setRuler, () => menu.close(), shown);
        });
      },
    },
  });
  box.focus();
}

/** Ask before the keep here is replaced; on yes, write the code's keep in its place and load the game again from it. */
function confirmLoad(keys: readonly string[], pack: SavePack, setRuler: (ruler: string) => void, closeLoad: () => void, shown: readonly string[]): void {
  const menu = ornateMenu({ id: 'saveCodeConfirm', eyebrow: 'The Keep’s records', title: CODE_WORDS.confirmTitle, asked: true });
  const p = document.createElement('p');
  p.textContent = CODE_WORDS.confirm(packSummary(pack));
  menuWell(menu.body).append(p);
  const said = menuNote(menu.body);
  said.setAttribute('role', 'status');
  menuFoot(menu, {
    back: { word: 'close' },
    primary: {
      label: CODE_WORDS.replace,
      danger: true,
      onClick: () => {
        if (!applySave(localStorage, keys, pack)) {
          said.textContent = CODE_WORDS.failed;
          return;
        }
        // (FIX-SAVES: saves stop here, as Start over stops them: the page's save as it is put away for the reload wrote the keep still in
        // memory straight back over the code's, so the load did nothing. The old keep's notices and marks go with it)
        stopSaves();
        clearShown(localStorage, shown);
        if (pack.ruler) setRuler(pack.ruler);
        closeLoad();
        location.reload();
      },
    },
  });
}
