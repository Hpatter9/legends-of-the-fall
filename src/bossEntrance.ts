// BOSS-ENTRANCE (docs/notes/boss-entrance.md, the rules in `bossEntranceRules.ts`): the page's part of a boss's entrance: the letterbox
// bars, the dark wash behind the title card, and the card itself in the ornate standard's lettering (the crest, an eyebrow, the boss's
// name large, its epithet, its quote in italics, and its known weakness where the Library has learnt it). The board's part (the camera,
// the walk, the flex, the shake, the darkening and the heroes' brace) is `Game.stepEntrance` in `main.ts`. A tap anywhere skips to the end.
// Looks only: it never touches the battle.

/** BOSS-ENTRANCE-BANNER: the painted war banner behind the card's words (`src/art/ui/boss-banner.webp`, served and cached as a ui file). */
export const BANNER_URL = 'ui/boss-banner.webp';
let banner: HTMLImageElement | null = null;
/** The banner fetched and decoded off the main thread, once (the entrance waits for it as it waits for the boss's painting). */
export function warmBanner(): Promise<void> {
  if (!banner) {
    banner = new Image();
    banner.src = BANNER_URL;
  }
  return banner.complete && banner.naturalWidth > 0 ? Promise.resolve() : banner.decode().catch(() => undefined);
}

/** The words the card shows. */
export interface EntranceCard {
  name: string;
  epithet: string;
  quote: string;
  /** The line over the name ("Boss", "Nemesis warchief", "Calamity guardian"...). */
  eyebrow: string;
  /** The known weakness, once learnt. */
  weak?: string;
  /** The boss's painting, laid faint behind the words (BOSS-INTRO-FACES). */
  art?: HTMLElement;
}

const el = (tag: string, cls: string, text?: string): HTMLElement => {
  const e = document.createElement(tag);
  e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
};

export class BossEntranceView {
  readonly root = el('div', 'beLayer');
  private readonly top = el('i', 'beBar beTop');
  private readonly bottom = el('i', 'beBar beBottom');
  private readonly wash = el('i', 'beWash');
  private readonly card = el('div', 'beCard');
  private shownCard: 'off' | 'in' | 'out' = 'off';
  private lastBars = -1;

  constructor(onSkip: () => void) {
    this.root.hidden = true;
    this.root.setAttribute('aria-live', 'polite');
    this.root.append(this.wash, this.top, this.bottom, this.card);
    // (a tap anywhere skips to the fight's deploy: nothing under it is reached)
    this.root.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      onSkip();
    });
    document.body.append(this.root);
  }

  /** Lay the card's words and show the layer (the card still off until the impact). `short`: no bars. */
  open(c: EntranceCard, short: boolean, reduced: boolean): void {
    c.art?.classList.add('beArt');
    // (the words on the painted war banner's red cloth (`BANNER_URL`, 9-sliced: its gilt hems and torn ends keep their size, the plain
    // cloth stretches to the words), the boss's painting faint behind it, the known weakness under it)
    const banner = el('div', 'beBanner');
    banner.append(
      el('span', 'omEyebrow beEyebrow', c.eyebrow),
      el('b', 'omTitle beName', c.name),
      el('span', 'beEpithet', c.epithet),
      el('i', 'omRule beRule'),
      el('q', 'beQuote', c.quote),
    );
    this.card.replaceChildren(...(c.art ? [c.art] : []), banner, ...(c.weak ? [el('em', 'beWeak', `Known weakness: ${c.weak}`)] : []));
    // (a long name is set a size smaller, and a longer one smaller again, so it keeps to two lines inside the cloth at 360 wide)
    this.card.classList.toggle('long', c.name.length > 12);
    this.card.classList.toggle('longer', c.name.length > 18);
    this.root.classList.toggle('short', short);
    this.root.classList.toggle('still', reduced);
    this.root.classList.remove('cardIn', 'cardOut');
    this.shownCard = 'off';
    this.lastBars = -1;
    this.root.hidden = false;
    document.body.classList.add('bossEntrance');
  }

  /** Each frame: how far in the bars are (0 to 1) and the card's state. Only what changed is written. */
  frame(bars: number, card: 'off' | 'in' | 'out'): void {
    const b = Math.round(bars * 100) / 100;
    if (b !== this.lastBars) {
      this.lastBars = b;
      this.root.style.setProperty('--bars', String(b));
    }
    if (card !== this.shownCard) {
      this.shownCard = card;
      this.root.classList.toggle('cardIn', card === 'in');
      this.root.classList.toggle('cardOut', card === 'out');
      // (the HUD comes back as the card goes)
      if (card === 'out') document.body.classList.remove('bossEntrance');
    }
  }

  /** It is over (or skipped): everything goes at once. */
  close(): void {
    this.root.hidden = true;
    this.root.classList.remove('cardIn', 'cardOut');
    document.body.classList.remove('bossEntrance');
    this.shownCard = 'off';
  }

  get shown(): boolean {
    return !this.root.hidden;
  }
}
