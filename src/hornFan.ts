// EIDOLON-HORN (docs/notes/eidolon-horn.md): the War Horn's fan on the page, a HUD piece like the king's spell fan (`spellFan.ts`), not a
// card. A tap on the full horn opens it: the screen dims, a copy of the horn glides from its corner to the middle (reduced motion: it is
// simply there), and the bound Eidolons burst out of it in a ring, each a node with its portrait, name and one line. A tap on a node
// flares it, sounds the horn and closes the fan, and the page calls that Eidolon; a tap anywhere else, or on the horn, closes it and the
// horn stays full. The rules (the ring, the lines, the default, the timings) are `hornFanRules.ts`; it never touches the battle.

import { eidolonById } from './sim/eidolons';
import { burstDelay, CLOSE_MS, FAN_HORN, FLARE_MS, GLIDE_MS, glideTo, nodeLine, ringLayout, type HornNode } from './hornFanRules';
import { play } from './render/sound';

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text?: string): HTMLElementTagNameMap[K] => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
};

/** What the fan asks of the page. */
export interface HornFanHost {
  /** The horn's painting when ready. */
  hornUrl: string;
  /** An Eidolon's portrait: the picture fetched as the board was first seen, laid in the node as it is (a new picture of the same file
   *  waited behind the sheets the fan's opening fetches, and showed black for its first second). */
  portrait(id: string): HTMLImageElement;
  /** The horn in its corner (where the copy glides from and back to). */
  corner(): HTMLElement;
  /** Whether motion is reduced (no glide and no burst). */
  reduced(): boolean;
  /** A node was picked (after its flare): the page calls that Eidolon. */
  picked(id: string): void;
  /** The fan closed without a pick. */
  cancelled(): void;
}

export class HornFan {
  readonly root = el('div', 'hfLayer');
  private horn = el('button', 'hfHorn');
  private ring = el('div', 'hfRing');
  private nodes: HTMLButtonElement[] = [];
  private busy = false;
  /** Whether the fan is up (opening, open or flaring). */
  open = false;

  constructor(private host: HornFanHost) {
    this.root.hidden = true;
    this.root.setAttribute('role', 'group');
    this.root.setAttribute('aria-label', 'Choose the Eidolon to call');
    this.horn.type = 'button';
    this.horn.setAttribute('aria-label', 'Put the horn away');
    this.horn.append(Object.assign(el('img', 'hfHornArt'), { src: host.hornUrl, alt: '', draggable: false }), el('i', 'hfHornGlow'));
    this.root.append(el('i', 'hfDim'), this.ring, this.horn, el('p', 'hfHint', 'Choose who answers · tap away to keep the horn'));
    // (a tap anywhere but a node, the horn among them, puts the fan away)
    this.root.addEventListener('click', (e) => {
      e.stopPropagation();
      if (!(e.target as HTMLElement).closest('.hfNode')) this.cancel();
    });
    document.body.append(this.root);
  }

  /** Open the fan with these nodes (the first lit one is the default). */
  show(nodes: readonly HornNode[]): void {
    const reduced = this.host.reduced();
    this.open = true;
    this.busy = false;
    this.root.hidden = false;
    this.root.classList.remove('hfClosing', 'hfPicked', 'hfWaiting');
    this.root.classList.toggle('hfStill', reduced);
    const w = innerWidth;
    const h = innerHeight;
    const mid = glideTo(w, h);
    // (the horn starts over its corner and glides to the middle; reduced motion, it is simply there)
    const from = this.host.corner().getBoundingClientRect();
    const fx = from.width ? from.left + from.width / 2 : mid.x;
    const fy = from.height ? from.top + from.height / 2 : mid.y;
    this.horn.style.left = `${mid.x - FAN_HORN / 2}px`;
    this.horn.style.top = `${mid.y - FAN_HORN / 2}px`;
    this.horn.style.setProperty('--fromX', `${Math.round(fx - mid.x)}px`);
    this.horn.style.setProperty('--fromY', `${Math.round(fy - mid.y)}px`);
    this.horn.style.setProperty('--glide', `${reduced ? 0 : GLIDE_MS}ms`);
    this.root.style.setProperty('--midX', `${mid.x}px`);
    this.root.style.setProperty('--midY', `${mid.y}px`);
    const places = ringLayout(nodes.length, mid.x, mid.y, w, h);
    for (const n of this.nodes) n.remove();
    this.nodes = nodes.map((n, i) => {
      const e = eidolonById(n.id);
      const b = el('button', `hfNode el-${e?.element ?? 'fire'}${n.on ? ' on' : ''}${n.why ? ' off' : ''}`);
      b.type = 'button';
      b.dataset.id = n.id;
      b.disabled = !!n.why;
      b.setAttribute('aria-label', `${e?.name ?? n.id}: ${n.why ?? nodeLine(n.id)}`);
      const face = el('span', 'hfFace');
      const pic = this.host.portrait(n.id);
      pic.alt = '';
      pic.draggable = false;
      face.append(pic);
      b.append(face, el('b', 'hfName', e?.name ?? n.id), el('small', 'hfLine', n.why ?? nodeLine(n.id)));
      b.style.left = `${places[i].x}px`;
      b.style.top = `${places[i].y}px`;
      b.style.setProperty('--dx', `${Math.round(mid.x - places[i].x)}px`);
      b.style.setProperty('--dy', `${Math.round(mid.y - places[i].y)}px`);
      b.style.animationDelay = `${burstDelay(i, reduced)}ms`;
      b.addEventListener('click', (ev) => {
        ev.stopPropagation();
        this.pick(n.id);
      });
      this.ring.append(b);
      return b;
    });
    // (restart the glide: the class is laid a frame after the start place)
    this.root.classList.remove('hfOpen');
    void this.root.offsetWidth;
    this.root.classList.add('hfOpen');
    (this.nodes.find((b) => b.classList.contains('on')) ?? this.nodes[0])?.focus({ preventScroll: true });
  }

  /** A node picked: it flares, the horn sounds, the fan closes, then the page calls it. */
  private pick(id: string): void {
    if (this.busy || !this.open) return;
    this.busy = true;
    for (const n of this.nodes) n.classList.toggle('flare', n.dataset.id === id);
    this.root.classList.add('hfPicked');
    play('horn');
    const flare = this.host.reduced() ? 120 : FLARE_MS;
    setTimeout(() => this.host.picked(id), flare);
  }

  /** While the picked Eidolon's pictures are still being decoded: the horn's flourish holds the screen (the fan stays dim). */
  waiting(on: boolean): void {
    this.root.classList.toggle('hfWaiting', on);
  }

  /** Close without a pick (a tap away, or on the horn). */
  cancel(): void {
    if (this.busy || !this.open) return;
    this.close();
    this.host.cancelled();
  }

  /** Close the fan (after a pick, or a cancel); quick, and at once for reduced motion. */
  close(): void {
    if (!this.open) return;
    this.open = false;
    this.busy = false;
    this.root.classList.add('hfClosing');
    const done = () => {
      if (this.open) return;
      this.root.hidden = true;
      this.root.classList.remove('hfOpen', 'hfClosing', 'hfPicked', 'hfWaiting');
      for (const n of this.nodes) n.remove();
      this.nodes = [];
    };
    if (this.host.reduced()) done();
    else setTimeout(done, CLOSE_MS);
  }
}
