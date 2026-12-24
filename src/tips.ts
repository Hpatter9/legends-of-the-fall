// The guided first run: a few tips, each shown once at the moment it matters, as a small speech bubble with a tail
// pointing at the thing it talks about (and that thing lit) and a "Got it" button. A tip never blocks the game: the
// bubble takes taps only on its own card, and tips wait in a queue, one at a time, for the page they belong to.
// What has been seen is kept in localStorage ('legends.tips'). The store and the placing are pure, so the tests run
// them; the page parts only touch the DOM when they are used.

import { colLeft, viewH, viewW } from './viewport';
import { SYSTEM_FINDERS } from './systemTips';

/** Every tip, by the moment it is for. */
export type TipId = 'home' | 'deploy' | 'fight' | 'mana' | 'skill' | 'ult' | 'summon' | 'crowns' | SystemTipId;

/** The tips for the newer systems: each shows once, the first time its element is on the page and open to the player. */
export type SystemTipId = 'talents' | 'castle' | 'spellbook' | 'stash' | 'recycle' | 'retry' | 'autoReplay' | 'runes';

/** Where a tip's bubble is shown: on the home screen, or in the game (not under the recruit page or a result). */
interface TipDef {
  text: string;
  page: 'home' | 'game' | 'result' | 'any';
  /** The battle phase it is for; a tip still waiting when the phase has moved on is dropped. */
  during?: 'deploy' | 'fight';
}

export const TIPS: Readonly<Record<TipId, TipDef>> = {
  home: { text: 'Tap Choose your battle to send your heroes out.', page: 'home' },
  deploy: { text: 'Drag your heroes onto the blue tiles. High ground hits harder; blows from behind hit hardest.', page: 'game', during: 'deploy' },
  fight: { text: 'Press Fight! Your heroes fight on their own.', page: 'game', during: 'deploy' },
  // (FIRST-HOUR: the king's spells decide the early fights (`tools/first-hour/pace.mjs`: about 2 tries to clear the first army with them, 6 without), so the tip says so and names the Auto switch)
  // (FIRST-HOUR-2: there is no SPELL switch since KING-FIRST 6, and a king need not begin with Heal)
  mana: { text: 'Your king\'s magic wins fights: tap the spell button, then a spell, then a tile. More spells are learnt on the Spells tab.', page: 'game', during: 'fight' },
  skill: { text: 'Heroes cast their skills on their own, paid from the blue mana or gold stamina bar under each portrait.', page: 'game', during: 'fight' },
  ult: { text: 'A glowing portrait means its ultimate is ready: tap it to fire. The Auto ultimates button fires them for you; your king\'s spells are cast by your hand alone.', page: 'game', during: 'fight' },
  summon: { text: 'Spend gold to Hire a hero. Drag a hero onto another of the same kind and grade to merge them into a stronger one (up to grade four), or tap one then the other. Beating the second army unlocks Auto merge.', page: 'game', during: 'deploy' },
  crowns: { text: 'Crowns buy chests in the Rookery, and chests hold ravens. Each raven carries your plea to a hero. Army stars open the Castle\'s buildings.', page: 'home' },
  talents: { text: 'Spend talent points here to change how this hero fights. Each hero has its own tree.', page: 'any' },
  castle: { text: 'Each build takes real time, and the builders do one at a time. It carries on while the game is closed.', page: 'home' },
  spellbook: { text: 'Three spells ride into every fight, set in the battle slots here. Spare mana fills your Decree.', page: 'home' },
  // (FIRST-HOUR-2: "the cart" was named nowhere on the screen; the chests sit at the foot of the Battle tab)
  stash: { text: 'Chests from army stars wait at the camp, bottom left of the Battle tab. Tap one to open it.', page: 'home' },
  recycle: { text: 'Drag a spare hero off the bench and a Recycle spot appears: drop it there to turn it back into gold.', page: 'game', during: 'deploy' },
  retry: { text: 'Lives: the party shares ten, and a fallen hero rises after 5 seconds for one. With none left, the fallen stay down.', page: 'game' },
  // (FIRST-HOUR: the first rune came with no word; RUNE-FLOAT: it floats over the bar)
  runes: { text: 'A rune floats over the bar. Drag it onto a hero to set it, or onto a rune of its level to merge them.', page: 'game', during: 'deploy' },
  autoReplay: { text: 'Switch Auto on to repeat a cleared army by itself, for as many runs as you set.', page: 'home' },
};

/** FIRST-HOUR-4 (docs/notes/first-hour-4.md): the counsel bubbles no longer come up by themselves. In an hour's play every one of them said
 *  what the screen, a card or a mark said already, and one and a mark kept taking each other's place for a minute. What they told is on the
 *  Tutorials page. */
export const TIP_BUBBLES = false;

const IDS = Object.keys(TIPS) as TipId[];

const COUNT_WORDS = ['', 'one hero is', 'two are', 'three are', 'four are', 'five are'];
/** The hint over the Hire button when a run starts with no hero: it counts the party picked for the run (a new save's is three). */
export const hireHintWords = (pool: number): string =>
  `Hire to start: your ${COUNT_WORDS[pool] || 'heroes are'} the pool you hire from. Tap Hire below for ${pool === 1 ? 'one, then drag them' : 'two, then drag each'} onto a blue tile.`;
const KEY = 'legends.tips';

/** A box on the screen, in CSS pixels. */
export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** What a tip points at: a page element (lit while the tip is up), or a box that is worked out each frame. */
export type Anchor = HTMLElement | (() => Box | null);

/** Whether every bubble is held back, one that is up put away unseen (it comes again after): a coach mark is up, the guided first run is on, or an Eidolon's
 *  call has the screen, from its horn to the end of its landing; or a boss's cut-in or change of form does (FIX-RUNS: its band crossed the bubble, and neither
 *  could be read). */
export const tipsHeld = (on: { mark: boolean; firstRun: boolean; call: boolean; cutIn: boolean }): boolean => on.mark || on.firstRun || on.call || on.cutIn;

type Store = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

/** The tips already seen, from the store (none if the store is empty, unreadable or has junk in it). */
export function loadSeen(store: Pick<Store, 'getItem'>): Set<TipId> {
  try {
    const list: unknown = JSON.parse(store.getItem(KEY) ?? '[]');
    if (!Array.isArray(list)) return new Set();
    return new Set(IDS.filter((id) => list.includes(id)));
  } catch {
    return new Set();
  }
}

/** Remember a tip as seen. A store that refuses writing just forgets it (the tip may show again). */
export function saveSeen(seen: ReadonlySet<TipId>, store: Pick<Store, 'setItem'>): void {
  try {
    store.setItem(KEY, JSON.stringify([...seen]));
  } catch {
    /* (no storage: the tips show again next time) */
  }
}

export type Side = 'above' | 'below' | 'left' | 'right';

/** Where a bubble goes beside its anchor: its top left corner, the side the tail is on, and the tail's place inside it. */
export interface Placed {
  x: number;
  y: number;
  side: Side;
  ax: number;
  ay: number;
}

/**
 * Put a bubble of `size` beside `anchor` inside `view`: above it, else below, else right, else left (the first that fits
 * clear of the anchor). Each choice leaves a gap, so the bubble never covers the anchor; the tail points at the anchor's middle.
 */
export function placeBubble(anchor: Box, size: { w: number; h: number }, view: { w: number; h: number }, gap = 12, margin = 8): Placed {
  const cx = anchor.x + anchor.w / 2;
  const cy = anchor.y + anchor.h / 2;
  const inX = (x: number) => Math.min(view.w - margin - size.w, Math.max(margin, x));
  const inY = (y: number) => Math.min(view.h - margin - size.h, Math.max(margin, y));
  const cands: [Side, number, number][] = [
    ['above', inX(cx - size.w / 2), anchor.y - gap - size.h],
    ['below', inX(cx - size.w / 2), anchor.y + anchor.h + gap],
    ['right', anchor.x + anchor.w + gap, inY(cy - size.h / 2)],
    ['left', anchor.x - gap - size.w, inY(cy - size.h / 2)],
  ];
  const fits = ([, x, y]: [Side, number, number]) => x >= margin && y >= margin && x + size.w <= view.w - margin && y + size.h <= view.h - margin;
  const [side, x, y] = cands.find(fits) ?? cands[0];
  const tail = (v: number, len: number) => Math.min(len - 14, Math.max(14, v));
  return { x, y, side, ax: tail(cx - x, size.w), ay: tail(cy - y, size.h) };
}

/** The tip queue and the bubble on the page: a singleton (`tips`), made lazily so importing this does not touch the page. */
class Tips {
  private seen: Set<TipId> | null = null;
  private queue: { id: TipId; anchor: Anchor }[] = [];
  private shown: { id: TipId; anchor: Anchor; lit: HTMLElement | null } | null = null;
  private card: HTMLElement | null = null;

  private known(): Set<TipId> {
    if (!this.seen) this.seen = loadSeen(localStorage);
    return this.seen;
  }

  /** Ask for a tip at the moment it is for: it waits its turn unless seen or already waiting. Safe to call every frame. */
  offer(id: TipId, anchor: Anchor): void {
    if (!TIP_BUBBLES) return;
    if (this.known().has(id) || this.shown?.id === id || this.queue.some((q) => q.id === id)) return;
    this.queue.push({ id, anchor });
  }

  /** The tips of the deploy screen, offered each time it is drawn: `placed` heroes are on the board, `stage` is the run's,
   *  and `tiles` is the box of the blue tiles (the bubble goes above them, so it does not cover them). */
  atDeploy(placed: number, stage: number, tiles: () => Box | null, heroes = 1, canHire = false): void {
    // (FIRST-HOUR: a new army run starts with no hero, so "drag your heroes" waits for the first hire; the Hire hint says what to do first)
    if (heroes > 0) this.offer('deploy', tiles);
    // (and "press Fight!" waits on the first wave while there is still gold for the second hire, or the player fights with one hero)
    if (placed && !(stage === 1 && canHire)) this.offer('fight', $('fight'));
    // (after the first win, the gold is there to summon with)
    if (stage > 1) this.offer('summon', $('summon'));
  }

  /** The newer systems' tips, looked for a few times a second: one is offered when its element is on show. They wait until the
   *  first tip (or "Skip tutorial") has been seen, so a new player meets them after the basics and a skip silences them all. */
  private lastScan = 0;
  private scan(): void {
    const now = Date.now();
    if (now - this.lastScan < 300) return;
    this.lastScan = now;
    if (!this.known().has('home')) return;
    for (const id of Object.keys(SYSTEM_FINDERS) as SystemTipId[]) {
      if (this.known().has(id) || this.shown?.id === id || this.queue.some((q) => q.id === id)) continue;
      const found = SYSTEM_FINDERS[id]!();
      if (found) this.offer(id, found);
    }
  }

  /** FIRST-STEPS: while a coach mark of the guided run is up, no bubble shows (`firstSteps.ts`): never two at once. */
  quiet: () => boolean = () => false;

  /** FIRST-STEPS: the tips the guided run says better are counted seen (`COVERED_TIPS`), so they never show beside it. */
  cover(ids: readonly string[]): void {
    let changed = false;
    for (const id of ids as TipId[]) {
      if (!IDS.includes(id) || this.known().has(id)) continue;
      this.known().add(id);
      changed = true;
    }
    if (changed) saveSeen(this.known(), localStorage);
    this.queue = this.queue.filter((q) => !this.known().has(q.id));
    if (this.shown && this.known().has(this.shown.id)) this.dismiss(false);
  }

  /** Each frame: keep the bubble by its anchor, and show the next waiting tip whose page is up. */
  update(): void {
    if (!TIP_BUBBLES) return;
    if (this.quiet()) {
      if (this.shown) this.dismiss(false);
      return;
    }
    this.scan();
    if (this.shown) {
      const box = boxOf(this.shown.anchor);
      // (the thing it points at has gone: the bubble goes, unseen, and the tip is offered again when it is back)
      if (!box) return this.dismiss(false);
      // (a deploy tip still up when the fight starts goes too, unseen)
      const during = TIPS[this.shown.id].during;
      if (during && document.body.dataset.phase !== during) return this.dismiss(false);
      return this.position(box);
    }
    for (let i = 0; i < this.queue.length; i++) {
      const q = this.queue[i];
      const def = TIPS[q.id];
      // (a tip for a phase that has passed is dropped; one whose page is not up waits)
      if (def.during && document.body.dataset.phase !== def.during) {
        this.queue.splice(i--, 1);
        continue;
      }
      if (!pageUp(def.page)) continue;
      this.queue.splice(i, 1);
      const box = boxOf(q.anchor);
      if (box) return this.show(q.id, q.anchor, box);
      i--;
    }
  }

  /** The bubble's "Got it" (the tip counts as seen) or a dismissal by the game (it does not). */
  private dismiss(seen: boolean): void {
    if (!this.shown) return;
    if (seen) {
      this.known().add(this.shown.id);
      saveSeen(this.known(), localStorage);
    }
    this.shown.lit?.classList.remove('tipLit');
    this.shown = null;
    if (this.card) this.card.hidden = true;
  }

  private show(id: TipId, anchor: Anchor, box: Box): void {
    const card = this.cardEl();
    // (the first tip ever shown can be skipped: the whole tutorial goes)
    ($('tipSkip') as HTMLButtonElement).hidden = this.known().size > 0;
    $('tipText').textContent = TIPS[id].text;
    const lit = anchor instanceof HTMLElement ? anchor : null;
    lit?.classList.add('tipLit');
    this.shown = { id, anchor, lit };
    card.hidden = false;
    this.placed = '';
    this.position(box);
  }

  /** FIX-SPEED (docs/notes/fix-speed.md): where the bubble was last put, as its sums' inputs: a frame that would put it in the same place
   *  writes nothing. (It was written afresh on every frame of a fight, so the page was laid out twice a frame while a tip was up.) */
  private placed = '';

  private position(box: Box): void {
    const card = this.cardEl();
    const size = { w: card.offsetWidth, h: card.offsetHeight };
    const view = { w: viewW(), h: viewH() };
    const key = `${box.x},${box.y},${box.w},${box.h},${size.w},${size.h},${view.w},${view.h}`;
    if (key === this.placed) return;
    this.placed = key;
    const p = placeBubble(box, size, view);
    card.style.left = `${p.x}px`;
    card.style.top = `${p.y}px`;
    card.dataset.side = p.side;
    card.style.setProperty('--ax', `${p.ax}px`);
    card.style.setProperty('--ay', `${p.ay}px`);
  }

  /** The bubble's element, made the first time (its buttons wired then). */
  private cardEl(): HTMLElement {
    if (!this.card) {
      this.card = $('tip');
      $('tipGot').addEventListener('click', () => this.dismiss(true));
      $('tipSkip').addEventListener('click', () => {
        for (const id of IDS) this.known().add(id);
        saveSeen(this.known(), localStorage);
        this.queue = [];
        this.dismiss(false);
      });
    }
    return this.card;
  }

  /** "Skip tutorial" from the guided run: every tip counted seen, as the bubble's own Skip does. */
  skipAll(): void {
    this.cover(IDS);
  }

  /** Start the tutorial again: every tip is unseen, and the next time its moment comes it shows. */
  reset(): void {
    this.seen = new Set();
    try {
      localStorage.removeItem(KEY);
    } catch {
      /* (no storage: nothing to clear) */
    }
    this.queue = [];
    this.dismiss(false);
    // (FIRST-STEPS: the tips the guided run says stay quiet while it is on)
    this.cover(this.covered());
  }

  /** FIRST-STEPS: the tips the guided run covers while it is on (none once it is skipped or never was). */
  covered: () => readonly string[] = () => [];
}

const $ = (id: string) => document.getElementById(id) as HTMLElement;

/** Whether the page a tip belongs to is the one showing: the home screen, or the game under no recruit page or result. */
function pageUp(page: TipDef['page']): boolean {
  const up = (id: string) => !$(id).hidden;
  if (up('gacha')) return false;
  // (a game tip waits while a sheet, a card or a film is over the board: the party picker, Settings, an unlock or a cutscene)
  if (page === 'game' && (up('party') || up('settings') || document.querySelector('.rvCard, .unlock, #cutscene:not([hidden])'))) return false;
  // (PAUSE-TIPS: nor over a paused fight's card or a wave's tutorial)
  if (page === 'game' && document.body.classList.contains('gamePaused')) return false;
  if (page === 'any') return true;
  if (page === 'result') return !up('home') && up('result');
  return page === 'home' ? up('home') : !up('home') && !up('result');
}

/** The box an anchor is at now, or null if it is not on the screen (hidden, or no longer there). */
function boxOf(anchor: Anchor): Box | null {
  if (!(anchor instanceof HTMLElement)) return anchor();
  const r = anchor.getBoundingClientRect();
  return r.width > 0 && r.height > 0 ? { x: r.left - colLeft(), y: r.top, w: r.width, h: r.height } : null;
}

export const tips = new Tips();

/** A button for the Castle page that starts the tips again. */
export function resetTipsButton(): HTMLButtonElement {
  const b = document.createElement('button');
  b.textContent = 'Reset tips';
  b.addEventListener('click', () => {
    tips.reset();
    b.textContent = 'Tips reset';
  });
  return b;
}
