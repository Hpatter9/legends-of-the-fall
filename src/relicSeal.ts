// CASTLE-GATES (docs/notes/castle-gates.md): the king's seal, one small medallion hung under the fight's top bar on the deploy and in the
// fight, for the relics the run carries (they stay hidden in the fight: the owner's call). Each relic's flourish flies into it and it
// glows; a tap opens its card (the standard ornate menu): the three, their ranks and rules, and what each has done this fight. While the
// card is up the fight waits, as it does for a hero's live stats (`inspectPaused`). Looks only: it reads the battle and never changes it.
// The words are `relicSealRules.ts`.

import { menuFoot, menuNote, ornateMenu, type OrnateMenu } from './ornateMenu';
import { relicIcon } from './relicLook';
import { rankWord, RARITY_COLOUR } from './relicLookRules';
import { sealLabel, sealLine, tallyKept, type SealTally } from './relicSealRules';
import { play } from './render/sound';
import type { Battle, BattleEvent } from './sim/battle';
import { KEPT, keptRule, type KeptId, type KeptLoadout } from './sim/keptRelics';

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = ''): HTMLElementTagNameMap[K] => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text) e.textContent = text;
  return e;
};

export class RelicSeal {
  readonly root = el('button', 'krSeal');
  private load: KeptLoadout = [];
  private tally: SealTally = {};
  private of: Battle | null = null;
  private fighting = false;
  private card: OrnateMenu | null = null;

  constructor() {
    this.root.id = 'relicSeal';
    this.root.type = 'button';
    this.root.hidden = true;
    this.root.append(el('i', 'krSealPip'));
    this.root.addEventListener('click', () => this.open());
    // (hung from the fight's top bar; the bar is the page's own, so the seal goes where the bar goes)
    (document.getElementById('top') ?? document.body).append(this.root);
  }

  /** Whether its card is up (the fight waits while it is). */
  get isOpen(): boolean {
    return !!this.card;
  }

  /** Each frame: the fight it stands for, and whether it shows (a deploy or a fight that carries relics, the board on the screen). */
  show(b: Battle | null, on: boolean): void {
    if (b !== this.of) {
      this.of = b;
      this.tally = {};
      this.load = b?.keptRelics ?? [];
      this.draw();
    }
    this.fighting = b?.phase === 'fight';
    const shown = on && this.load.length > 0;
    if (this.root.hidden === shown) this.root.hidden = !shown;
    if (!shown && this.card) this.card.close();
  }

  /** A tick's events: the relics that acted are counted for the card. */
  events(events: readonly BattleEvent[]): void {
    tallyKept(this.tally, events);
  }

  /** A flourish reached the seal: it glows for a beat. */
  landed(_id: KeptId): void {
    this.root.classList.remove('krSealHit');
    void this.root.offsetWidth;
    this.root.classList.add('krSealHit');
  }

  /** Where it stands (null while hidden), for a flourish to fly to. */
  rect(): DOMRect | null {
    return this.root.hidden ? null : this.root.getBoundingClientRect();
  }

  private draw(): void {
    const first = this.load[0];
    this.root.querySelector('.krIcon')?.remove();
    if (first) this.root.prepend(relicIcon(first.id, first.rank, { px: 30 }));
    this.root.querySelector('.krSealPip')!.textContent = String(this.load.length);
    const label = sealLabel(this.load.map((r) => r.id));
    this.root.setAttribute('aria-label', label);
    this.root.title = label;
  }

  /** The card: the three, and what each has done this fight. */
  open(): void {
    if (!this.load.length || this.card) return;
    play('tap');
    const menu = ornateMenu({ id: 'krSealCard', eyebrow: 'The king carries', title: 'The king’s relics', sub: this.fighting ? 'What each has done this fight' : 'They act for the whole party', onClose: () => (this.card = null) });
    this.card = menu;
    menu.root.addEventListener('click', (e) => e.target === menu.root && menu.close());
    const list = el('div', 'krSealList');
    for (const r of this.load) {
      const d = KEPT[r.id];
      const row = el('div', 'krSealRow');
      row.dataset.relic = r.id;
      row.style.setProperty('--krCol', RARITY_COLOUR[d.rarity]);
      const words = el('div', 'krSealWords');
      words.append(el('b', '', `${d.name}${d.rarity === 'unique' ? '' : ` · ${rankWord(r.id, r.rank)}`}`), el('span', '', keptRule(r.id, r.rank)));
      row.append(relicIcon(r.id, r.rank, { px: 44 }), words, el('span', 'krSealDid countMark pill', sealLine(r.id, this.tally[r.id] ?? 0, this.fighting)));
      list.append(row);
    }
    menu.body.append(list);
    menuNote(menu.body, 'Set them in the Reliquary, between runs.');
    menuFoot(menu, { back: { word: 'close' } });
  }

  /** Close the card (a fight ending, the board leaving). */
  close(): void {
    this.card?.close();
  }
}
