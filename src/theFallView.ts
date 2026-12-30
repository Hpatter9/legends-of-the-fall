// THE FALL (docs/notes/the-fall.md): what the page lays over a new save's first fight: a line as each wave begins, one mark at a time on the very
// thing it is about, a quiet Skip, and the short beat that ends it. A mark is a ring, a pointing chevron and one line of words; nothing it draws
// takes a tap, and no card is ever raised. The fight is `sim/theFall.ts`; when a deed is left undone the page does it, so nothing here can stop it.

import type { Battle } from './sim/battle';
import type { Run } from './sim/run';
import { FALL_TWIN, FALL_ULT } from './sim/theFall';

/** The words (the voice: docs/design/voice.md). */
export const FALL_WORDS = {
  waves: ['The last keep but one', 'They have found the gate', 'The one who raised them'],
  place: 'Drag your heroes to the blue tiles.',
  more: 'All of them. Hold nothing back.',
  fight: 'Now fight.',
  merge: 'Two alike. Drag one on to the other.',
  ult: 'The storm is hers. Tap to loose it.',
  book: 'The king has a spell ready. Tap his book.',
  spell: 'Tap the bone spear.',
  aim: 'Now tap the dead.',
  horn: 'Blow the War Horn.',
  call: 'Call the light.',
  risen: 'They are getting up again.',
  lives: 'They will not stop coming.',
  down: (name: string) => `${name} is down.`,
  alone: (name: string) => `${name} stands alone.`,
  taken: 'The king is taken.',
  end: ['It fell before morning.', 'One keep still stands.'],
  skip: 'Skip',
} as const;

/** How long the fight is slowed as a hero goes down for good, and as the last of them does (ms of the page's clock). */
export const FALL_BEAT = { FALL: 1100, LAST: 1500 } as const;

/** How long the page waits on a still hand (ms): before it sets the heroes out, and before it begins the fight; and on a busy one that gets nowhere. */
export const FALL_IDLE = { place: 16_000, fight: 9_000, horn: 11_000, stuck: 45_000 } as const;

export interface FallHost {
  battle(): Battle;
  run(): Run;
  /** The mark's own things on the page. */
  tiles(): Box | null;
  unit(id: number): Box | null;
  horn(): HTMLElement;
  /** What the page does for a hand that does nothing. */
  placeAll(): void;
  begin(): void;
  blow(): void;
  /** Something else has the screen (a show, a call, an entrance): no mark. */
  busy(): boolean;
  /** A cut-in has the screen's upper half: the strip gives way to it, and comes back. */
  covered(): boolean;
  skip(): void;
}
export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

const reduced = (): boolean => matchMedia('(prefers-reduced-motion: reduce)').matches;
const el = (cls: string, text = '', tag = 'div'): HTMLElement => {
  const e = document.createElement(tag);
  e.className = cls;
  if (text) e.textContent = text;
  return e;
};
const boxOf = (e: Element | null | undefined): Box | null => {
  const r = e?.getBoundingClientRect();
  return r && r.width > 3 && r.height > 3 ? { x: r.left, y: r.top, w: r.width, h: r.height } : null;
};
interface Mark {
  key: string;
  words: string;
  at: Box | null;
  /** Where a drag goes: the chevron travels there from the ring. */
  to?: Box | null;
}

export class FallView {
  private root = el('fallRoot');
  private ring = el('fallRing');
  private hand = el('fallHand');
  private say = el('fallSay');
  private line = el('fallLine');
  private key = '';
  private timer = 0;
  private touched = performance.now();
  private readonly onTouch = (): void => void (this.touched = performance.now());
  private said = new Set<string>();
  private wave = 0;
  /** What was left to set out, and since when. */
  private left = '';
  private leftAt = 0;
  private lineAt = 0;
  private stepAt = performance.now();
  private hornAt = 0;

  constructor(private host: FallHost) {
    const skip = el('fallSkip', FALL_WORDS.skip, 'button') as HTMLButtonElement;
    skip.type = 'button';
    skip.addEventListener('click', () => host.skip());
    this.root.append(this.ring, this.hand, this.say, this.line, skip);
    document.body.append(this.root);
    document.body.classList.add('theFall');
    window.addEventListener('pointerdown', this.onTouch, true);
    this.timer = window.setInterval(() => this.step(), 90);
  }

  /** Gone, and the page as it was. */
  close(): void {
    clearInterval(this.timer);
    window.removeEventListener('pointerdown', this.onTouch, true);
    this.root.remove();
    document.body.classList.remove('theFall');
  }

  /** A line over the board, once. */
  tell(words: string, ms = 2600): void {
    if (this.said.has(words)) return;
    this.said.add(words);
    this.line.textContent = words;
    this.lineAt = performance.now() + ms;
  }

  private step(): void {
    const b = this.host.battle();
    const run = this.host.run();
    const now = performance.now();
    // (one thing said at a time: under a cut-in the strip waits, its time with it; and it lies clear under the top bar, or the boss's)
    const covered = this.lineAt > 0 && this.host.covered();
    if (covered) this.lineAt += now - this.stepAt;
    this.stepAt = now;
    this.line.classList.toggle('on', this.lineAt > now && !covered);
    if (this.lineAt && now > this.lineAt) this.lineAt = 0;
    const bar = boxOf(document.getElementById('bossBar'));
    this.line.style.top = `${bar ? bar.y + bar.h + 6 : 106}px`;
    if (!b.fall) return this.mark(null);
    const busy = this.host.busy();
    if (this.wave !== run.stage && !busy) {
      this.wave = run.stage;
      this.touched = now;
      this.tell(FALL_WORDS.waves[run.stage - 1]);
    }
    if (busy) {
      if (b.phase === 'deploy') this.touched = now;
      return this.mark(null);
    }
    if (b.phase === 'deploy') return this.deploy(b, run, now);
    if (b.phase !== 'fight') return this.mark(null);
    const s = b.fall;
    if (s.risen !== undefined) {
      this.tell(FALL_WORDS.risen);
      if (b.t - s.risen > 3400) this.tell(FALL_WORDS.lives, 2400);
    }
    if (s.ask === 'ult') {
      const u = b.units.find((x) => x.def === FALL_ULT && x.alive && x.side === 'hero');
      return this.mark(u && u.ultOrder === undefined ? { key: 'ult', words: FALL_WORDS.ult, at: boxOf(document.querySelector(`#fightHud .fhRow[data-unit="${u.id}"] .fhPic`)) } : null);
    }
    if (s.ask === 'spell') {
      if (document.body.classList.contains('spellFanOpen')) {
        const armed = document.querySelector('.sfNodes .sfNode.armed');
        if (!armed) return this.mark({ key: 'node', words: FALL_WORDS.spell, at: boxOf(document.querySelector('.sfNodes .sfNode')) });
        const foe = b.units.filter((x) => x.alive && x.side === 'foe').map((x) => this.host.unit(x.id)).find((r) => r && r.x > 0 && r.x + r.w < innerWidth && r.y > 90);
        return this.mark({ key: 'aim', words: FALL_WORDS.aim, at: foe ?? null });
      }
      return this.mark({ key: 'book', words: FALL_WORDS.book, at: boxOf(document.getElementById('spellBtn')) });
    }
    if (s.ask === 'horn') {
      this.hornAt ||= now;
      if (now - this.hornAt > FALL_IDLE.horn) {
        this.hornAt = Infinity;
        this.host.blow();
      }
      const node = [...document.querySelectorAll<HTMLElement>('.hfNode, .hornFan button')].find((e) => e.getClientRects().length);
      return this.mark(node ? { key: 'call', words: FALL_WORDS.call, at: boxOf(node) } : { key: 'horn', words: FALL_WORDS.horn, at: boxOf(this.host.horn()) });
    }
    this.mark(null);
  }

  private deploy(b: Battle, run: Run, now: number): void {
    const left = `${run.stage}:${run.roster.length}:${b.units.filter((u) => u.side === 'hero').length}`;
    if (left !== this.left) {
      this.left = left;
      this.leftAt = now;
    }
    const still = now - this.leftAt > FALL_IDLE.stuck ? Infinity : now - this.touched;
    const on = new Set(b.units.filter((u) => u.side === 'hero').map((u) => u.tag));
    const twins = run.roster.filter((h) => h.kind === FALL_TWIN);
    const waiting = run.roster.filter((h) => !on.has(h.id) && !(h.kind === FALL_TWIN && twins.some((t) => on.has(t.id))));
    const card = (id: number): Element | null => document.querySelector(`#bench .card[data-id="${id}"]`);
    if (twins.length > 1) {
      const loose = twins.find((h) => !on.has(h.id)) ?? twins[1];
      const other = twins.find((h) => h !== loose)!;
      const stood = b.units.find((u) => u.tag === other.id);
      if (still > FALL_IDLE.place) return this.host.begin();
      return this.mark({ key: 'merge', words: FALL_WORDS.merge, at: boxOf(card(loose.id)), to: stood ? this.host.unit(stood.id) : boxOf(card(other.id)) });
    }
    if (waiting.length) {
      if (still > FALL_IDLE.place) return this.host.placeAll();
      return this.mark({ key: on.size ? 'more' : 'place', words: on.size ? FALL_WORDS.more : FALL_WORDS.place, at: boxOf(card(waiting[0].id)), to: this.host.tiles() });
    }
    if (still > FALL_IDLE.fight) return this.host.begin();
    this.mark({ key: 'fight', words: FALL_WORDS.fight, at: boxOf(document.getElementById('fight')) });
  }

  private mark(m: Mark | null): void {
    const at = m?.at;
    this.root.classList.toggle('marked', !!at);
    if (!m || !at) {
      this.key = '';
      return;
    }
    const pad = 5;
    Object.assign(this.ring.style, { left: `${at.x - pad}px`, top: `${at.y - pad}px`, width: `${at.w + pad * 2}px`, height: `${at.h + pad * 2}px` });
    if (this.key !== m.key) {
      this.key = m.key;
      this.say.textContent = m.words;
      this.hand.getAnimations().forEach((a) => a.cancel());
    }
    // (the words over the thing, or under it near the top; whole on the screen)
    const w = this.say.offsetWidth;
    const h = this.say.offsetHeight;
    const cx = at.x + at.w / 2;
    this.say.style.left = `${Math.max(8, Math.min(innerWidth - w - 8, cx - w / 2))}px`;
    const above = at.y - pad - h - 34;
    this.say.style.top = `${above > 96 ? above : at.y + at.h + pad + 30}px`;
    const from = { x: cx - 14, y: above > 96 ? at.y - pad - 27 : at.y + at.h + pad + 3 };
    this.hand.classList.toggle('up', above <= 96);
    this.hand.style.left = `${from.x}px`;
    this.hand.style.top = `${from.y}px`;
    // (a drag shown: the chevron goes from the thing to its place)
    if (m.to && !reduced() && !this.hand.getAnimations().length) {
      const dx = m.to.x + m.to.w / 2 - cx;
      const dy = m.to.y + m.to.h / 2 - at.y;
      this.hand.animate([{ transform: 'none', opacity: 1 }, { transform: 'none', opacity: 1, offset: 0.2 }, { transform: `translate(${dx}px, ${dy}px)`, opacity: 1, offset: 0.8 }, { transform: `translate(${dx}px, ${dy}px)`, opacity: 0 }], { duration: 1700, easing: 'ease-in-out' });
    }
  }
}

/** The end: the king taken, the dark, "One keep still stands", and the game's name. Settles as the name is up; `clear` lifts it off what comes next.
 *  `film`: the intro follows, which tells of the one keep left and ends on the game's name itself, so neither is said here; the dark stays behind it. */
export async function fallEnding(full: boolean, film = false): Promise<{ clear: () => void }> {
  const wait = (ms: number) => new Promise((ok) => setTimeout(ok, ms));
  const dark = el('fallDark');
  const words = el('fallWords');
  const name = el('fallName');
  name.append(el('', 'Legends of', 'small'), el('', 'The Last Keep', 'b'));
  dark.append(words, name);
  document.body.append(dark);
  let hurry: () => void = () => undefined;
  const tapped = new Promise<void>((ok) => (hurry = ok));
  dark.addEventListener('pointerdown', () => hurry());
  const beat = (ms: number) => Promise.race([wait(ms), tapped]);
  void dark.offsetWidth;
  dark.classList.add('on');
  await wait(full ? 1100 : 500);
  if (full) {
    for (const [i, t] of FALL_WORDS.end.slice(0, film ? 1 : undefined).entries()) {
      words.textContent = t;
      words.classList.add('on');
      await beat(i ? 2600 : 3000);
      words.classList.remove('on');
      await wait(500);
    }
  }
  if (film) dark.classList.add('under');
  else {
    name.classList.add('on');
    await beat(full ? 2800 : 1400);
  }
  return {
    clear: () => {
      dark.classList.add('off');
      setTimeout(() => dark.remove(), 700);
    },
  };
}
