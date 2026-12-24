// STAMINA on the page (docs/notes/stamina.md): the count in the camp's top bar, the cost on a button that starts a run, the one card (how
// much there is, the time to the next and to a full bar, the refills) and the refills on Hester's Chests shelf. A Start with too little opens
// the same card; nothing else is ever raised for it. The rules are `src/sim/stamina.ts`'s; this only reads and changes the keep through them.

import boltUrl from './art/ui/combat-icon-bolt.png';
import { ICONS, icon } from './menuArt';
import { todayKey } from './modes';
import { menuChoice, menuFoot, menuNote, menuSection, menuWell, ornateMenu } from './ornateMenu';
import { play } from './render/sound';
import { saveMeta, type Meta } from './sim/meta';
import { buyRefill, canStart, refillPrice, refillShort, refillsLeft, refillStock, STAMINA, staminaOf, staminaWait, type RefillKind } from './sim/stamina';
import { refillLine, shortLine, waitLines } from './staminaRules';
import { toolsOn } from './toolHooks';
import { chipNumber } from './topbarRules';

/** (a stand-in until the painted one lands: docs/notes/stamina-art-prompts.md) */
export const STAMINA_ICON = boltUrl;

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = ''): HTMLElementTagNameMap[K] => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text) e.textContent = text;
  return e;
};

/** Told after a refill, wherever it was bought: the page redraws its top bar. */
let changed: () => void = () => {};

/** Whether a run of this cost may begin. The developer's tools play hundreds of runs on one save, so under automation a start is never
 *  refused unless the page is asked to (`?stamina`, `toolHooks.ts`); what is shown and taken is the same. */
export const staminaAllows = (m: Meta, cost: number): boolean => canStart(m, cost, Date.now()) || (toolsOn() && !/[?&]stamina\b/.test(location.search));
/** The same, for a tap on Start: with too little the card opens. */
export function staminaGate(m: Meta, cost: number): boolean {
  if (staminaAllows(m, cost)) return true;
  openStamina(m, cost);
  return false;
}

/** Write a run's cost on the button that starts it ("15" and the icon); none for a free run. */
export function costMark(button: HTMLElement, cost: number): void {
  button.querySelector('.stCost')?.remove();
  if (cost <= 0) return;
  const s = el('span', 'stCost');
  s.append(icon(STAMINA_ICON, ''), el('b', '', String(cost)));
  s.setAttribute('aria-label', `costs ${cost} stamina`);
  button.append(s);
}

/** The count in the top bar, written only when it changes. */
export function drawStaminaChip(chip: HTMLElement, m: Meta): void {
  chip.hidden = !STAMINA.on;
  if (!STAMINA.on) return;
  const n = staminaOf(m, Date.now());
  const shown = chipNumber(n);
  const b = chip.querySelector('b');
  if (b?.textContent === shown) return;
  if (b) b.textContent = shown;
  else chip.replaceChildren(icon(STAMINA_ICON), el('b', '', shown));
  chip.title = `${n} of ${STAMINA.CAP}`;
  chip.setAttribute('aria-label', `Stamina: ${chip.title}`);
}
export function wireStaminaChip(chip: HTMLElement, m: Meta, onChange: () => void): void {
  changed = onChange;
  chip.addEventListener('click', () => openStamina(m));
}

function buy(m: Meta, kind: RefillKind): boolean {
  if (!buyRefill(m, kind, todayKey(), Date.now())) return false;
  saveMeta(m);
  play('coinClaim');
  changed();
  return true;
}
const KINDS: readonly RefillKind[] = ['crowns', 'stones'];

/** The card. `need`: the cost of the run that could not begin. */
export function openStamina(m: Meta, need = 0): void {
  if (!STAMINA.on) return;
  const menu = ornateMenu({ id: 'staminaCard', eyebrow: 'The warband', title: 'Stamina', sub: `${STAMINA.WAVE} for each wave fought`, asked: true, onClose: () => clearInterval(timer) });
  const well = menuWell(menu.body);
  well.classList.add('stWell');
  const count = el('p', 'stCount');
  const big = el('b');
  count.append(icon(STAMINA_ICON, ''), big, el('span', '', `/ ${STAMINA.CAP}`));
  const lines = el('div', 'stLines');
  well.append(count, lines);
  const why = need ? menuNote(menu.body) : null;
  const ways = menuSection(menu.body, 'Refill', `+${STAMINA.REFILL}`, 2);
  let had = -1;
  const tick = (): void => {
    const n = staminaOf(m, Date.now());
    if (n !== had) changed();
    had = n;
    big.textContent = String(n);
    lines.replaceChildren(...waitLines(n, staminaWait(m, Date.now())).map((t) => el('span', '', t)));
    if (why) why.textContent = n >= need ? `This run needs ${need}. You have enough to begin.` : shortLine(need, n);
  };
  const shelf = (): void => {
    const day = todayKey();
    ways.replaceChildren();
    for (const kind of KINDS) {
      const price = refillPrice(m, kind, day);
      const short = refillShort(m, kind, day);
      menuChoice(ways, {
        title: price === null ? '—' : price.toLocaleString('en-GB'),
        icon: ICONS[kind],
        lines: [refillLine(kind, refillsLeft(m, kind, day), refillStock(kind), short)],
        disabled: short !== 0,
        onPick: () => {
          if (!buy(m, kind)) return;
          shelf();
          tick();
        },
      }).dataset.refill = kind;
    }
  };
  tick();
  shelf();
  const timer = setInterval(tick, 1000);
  menuFoot(menu, { back: { word: 'close' } });
}

/** The refills as cards on the chest shelf, in its own dress (`shopView.ts`). `redraw` draws the shelf again. */
export function staminaShopCards(m: Meta, after: () => void, redraw: () => void): HTMLElement[] {
  if (!STAMINA.on) return [];
  const day = todayKey();
  return KINDS.map((kind) => {
    const card = el('div', 'shopCard stShop');
    const text = el('div');
    const short = refillShort(m, kind, day);
    text.append(el('h3', '', 'Stamina'), el('p', '', `+${STAMINA.REFILL}, even above a full bar. You have ${staminaOf(m, Date.now())}.`), el('p', 'shopLeft', `${refillsLeft(m, kind, day)} of ${refillStock(kind)} left today · each costs more than the last`));
    card.append(icon(STAMINA_ICON, 'stShopPic'), text);
    const b = el('button', 'shopBuy');
    const price = refillPrice(m, kind, day);
    if (price !== null) b.append(icon(ICONS[kind], ''), price.toLocaleString('en-GB'));
    if (short !== 0) b.append(el('small', '', price === null ? 'Sold out today' : ` · need ${short!.toLocaleString('en-GB')} more`));
    b.disabled = short !== 0;
    b.addEventListener('click', () => {
      if (!buy(m, kind)) return;
      after();
      redraw();
    });
    card.append(b);
    return card;
  });
}
