// THUMB-HUD (docs/notes/thumb-hud.md): the king's spell button low in the fight's corner, in easy reach of a thumb, and the fan of spell
// nodes that bursts out of it. The owner: "Reaching up across the screen to cast isn't a good method. Maybe it'll be a button to open
// spells, with the spells shooting off of it into their own spell nodes that you click on to cast from there, or tap and drag out."
//
// Two ways to cast: tap the button, tap a node (a spell over the whole field casts at once; one that wants a tile waits for a tap on the
// board); or press on the button and drag out over a node and on to the target in one motion, letting go there. The page does the casting
// through the sim's own `castSpell`, as it always did; this file only draws the button and the nodes and reads the finger. The layout and
// the gesture's rules are pure, in `spellFanRules.ts`.
//
// SPELL-PEEK (docs/notes/spell-peek.md): while the fan is shut its nodes rest as small circles just outside the book (`peekLayout`), each
// with its cooldown as a ring, dimmed while cooling, blue while the mana is short, lit when ready with a pulse as it comes ready; a tap on
// one opens the fan as the book does, and they grow and travel out into it, and shrink back as it shuts.

import { canAfford, cooldownLeft, costOf, MANA_MAX, SPELLS, type SpellId } from './sim/spells';
import type { Battle } from './sim/battle';
import { spellIconHtml } from './spellIcons';
import { BUTTON, burstDelay, dragPick, fanLayout, fanRelease, nodeUnder, peekLayout, peekState, type FanNode, type PeekState } from './spellFanRules';
import { holdForDecree } from './decreeCard';

/** A node's cost badge: "Free" for a Basic (KING-FIRST 1), else the mana it costs now. */
const costWord = (id: SpellId, cost: number): string => (SPELLS[id].basic ? 'Free' : String(cost));

/** What the fan asks of the page. */
export interface SpellFanHost {
  /** The fight now. */
  battle(): Battle;
  /** The spells equipped, in their slots' order. */
  spells(): readonly SpellId[];
  /** The spell waiting for its tile now, if any. */
  armed(): SpellId | null;
  /** Choose a spell to wait for its tile, or none. */
  arm(id: SpellId | null): void;
  /** Cast a spell over the whole field (no tile): whether it went off. */
  castAll(id: SpellId): boolean;
  /** While a spell is dragged over the board: show the tiles it would hit with the finger at (x, y) (none when off the board). */
  aim(id: SpellId, x: number, y: number): void;
  /** SPELL-AIM: a spell over the whole field is lit under the finger (null: none is): the board shows what it would strike. */
  preview?(id: SpellId | null): void;
  /** Cast a spell on the tile under the finger at (x, y): whether it went off. */
  castAt(id: SpellId, x: number, y: number): boolean;
  /** Whether a finger at (x, y) is over the board (not the panel, nor the fan). */
  overBoard(x: number, y: number): boolean;
  /** COMBAT-KING: the ruler's Decree this fight (it took the mana box's place at the top): its name, how full its meter is (0 to 1),
   *  whether it can be cast now, and whether it has been; null when the fight has none. */
  decree(): { name: string; fill: number; ready: boolean; used: boolean } | null;
  /** Cast the Decree: whether it went off. */
  castDecree(): boolean;
  /** DECREE-EXPLAIN: a hold on the Decree's crown: its card (what it is, how it fills, why to use it). */
  explainDecree(): void;
  /** Whether motion is reduced (no burst: the nodes simply appear). */
  reduced(): boolean;
  /** The fan opened or closed, or a spell was picked or put back: the page refreshes its hint and its marks. */
  changed(): void;
}

/** A press that began on the button or on a node. */
interface Press {
  id: number;
  x: number;
  y: number;
  moved: boolean;
  /** Where it began: the button (`-1`) or a node's index. */
  from: number;
  /** The fan was open as the press began (a tap on the button then shuts it). */
  wasOpen: boolean;
  /** The spell picked on the way (passed over a node), dragged on toward the board. */
  picked: SpellId | null;
  /** The finger has carried the picked spell out onto the board: from then on the other nodes step back and no longer count. */
  out: boolean;
}

export class SpellFan {
  readonly root = document.createElement('div');
  readonly button = document.createElement('button');
  /** One short line while a spell is picked: what to do next, and how to put it back. */
  readonly hint = document.createElement('div');
  private nodesEl = document.createElement('div');
  private ghost = document.createElement('div');
  private nodes: HTMLButtonElement[] = [];
  /** COMBAT-KING: the Decree's node, the fan's last, while the fight has a Decree. */
  private decreeNode: HTMLButtonElement | null = null;
  private places: FanNode[] = [];
  private ids: SpellId[] = [];
  /** SPELL-PEEK: each node's resting state last shown (a pulse plays as one comes ready), and whether the places are laid for the button
   *  as it stands (laid again on a new fight, a resize, or the fight beginning; never read a frame). */
  private peeks: PeekState[] = [];
  private laid = false;
  private press: Press | null = null;
  private key = '';
  /** Whether the fan is open now. */
  open = false;
  /** FIRST-HOUR-3: no king's spell yet (the Mage Tower not standing): the book is hidden and the Decree's crown stands in its place,
   *  tapped to cast once full (`decreeOnly`). The first time spells come, the book comes back with a flourish (`hadNoSpells`). */
  decreeOnly = false;
  private hadNoSpells = false;

  constructor(private host: SpellFanHost) {
    this.root.id = 'spellFan';
    this.button.id = 'spellBtn';
    this.button.type = 'button';
    this.button.setAttribute('aria-label', "King's spells");
    this.button.setAttribute('aria-expanded', 'false');
    this.button.innerHTML = '<i class="sfRing" aria-hidden="true"></i><i class="sfArt" aria-hidden="true"></i><b class="sfMana"></b><i class="sfX" aria-hidden="true"></i>';
    this.nodesEl.className = 'sfNodes';
    this.hint.id = 'spellHint';
    this.ghost.className = 'sfGhost';
    this.ghost.hidden = true;
    this.root.append(this.button);
    document.body.append(this.nodesEl, this.ghost);
    this.button.addEventListener('pointerdown', (e) => this.down(e, -1));
    // (a keyboard or a screen reader presses it as a click, with no pointer: open or shut)
    this.button.addEventListener('click', (e) => {
      if (e.detail === 0) this.toggle();
    });
    window.addEventListener('pointermove', (e) => this.move(e));
    window.addEventListener('pointerup', (e) => this.up(e, true));
    window.addEventListener('pointercancel', (e) => this.up(e, false));
    window.addEventListener('resize', () => (this.laid = false));
  }

  /** FIRST-HOUR-3: whether the spells on offer are not those the nodes were built for (the Mage Tower raised mid-run, a spell learnt):
   *  the page then builds the fan again while it is shut. */
  stale(): boolean {
    return this.host.spells().join() !== this.ids.join();
  }

  /** Build the nodes for the spells equipped now (a new fight, or the spellbook changed); the fan shuts. */
  build(): void {
    const ids = [...this.host.spells()];
    this.close();
    this.ids = ids;
    this.key = '';
    for (const n of this.nodes) n.remove();
    this.nodes = ids.map((id, i) => {
      const sp = SPELLS[id];
      const n = document.createElement('button');
      n.type = 'button';
      n.className = 'sfNode';
      n.dataset.id = id;
      // (KING-FIRST 1: a Basic is free and gives a mana back)
      const price = sp.basic ? 'Free' : `${sp.cost} mana`;
      n.title = `${sp.name} (${price}): ${sp.text}`;
      n.setAttribute('aria-label', `${sp.name}, ${price}`);
      n.innerHTML = `<i class="sfCool" aria-hidden="true"></i>${spellIconHtml(id)}<em class="sfCost">${costWord(id, sp.cost)}</em><b class="sfName">${sp.name}</b>`;
      // (SPELL-PEEK: a resting circle tapped opens the fan, as the book does)
      n.addEventListener('pointerdown', (e) => this.down(e, this.open ? i : -1));
      n.addEventListener('click', (e) => {
        if (e.detail === 0) (this.open ? this.pickNode(i) : this.toggle());
      });
      this.nodesEl.append(n);
      return n;
    });
    // (COMBAT-KING: the Decree, cast from the mana box at the top until the owner had the mana bar taken away, is the fan's last node: a
    // crown that fills as its meter does and casts on a tap once full)
    this.decreeNode?.remove();
    const dec = this.host.decree();
    this.decreeNode = null;
    if (dec) {
      const n = document.createElement('button');
      n.type = 'button';
      n.className = 'sfNode sfDecree';
      n.title = `${dec.name}: your Decree, cast once a fight when its crown is full (hold to read it)`;
      n.setAttribute('aria-label', `Decree: ${dec.name}`);
      n.innerHTML = `<i class="sfCool" aria-hidden="true"></i><i class="sfCrown" aria-hidden="true"></i><em class="sfCost">Decree</em><b class="sfName">${dec.name}</b>`;
      n.addEventListener('pointerdown', (e) => (this.open || this.decreeOnly ? e.stopPropagation() : this.down(e, -1)));
      // (DECREE-EXPLAIN: a hold opens its card, and that press casts nothing; a tap casts it once full. SPELL-PEEK: at rest, a press on
      // its circle opens the fan as the book does)
      const held = holdForDecree(n, () => this.host.explainDecree());
      n.addEventListener('click', () => {
        if (held()) return;
        // (FIRST-HOUR-3: alone in the book's place, a tap on the full crown casts it)
        if (this.decreeOnly) return void this.host.castDecree();
        if (this.open && this.host.castDecree()) this.close();
      });
      this.nodesEl.append(n);
      this.decreeNode = n;
    }
    const any = ids.length > 0 || !!dec;
    this.root.hidden = !any;
    // (FIRST-HOUR-3: no spell to cast, no book; spells at last, the book arrives with a flourish, once)
    this.decreeOnly = !ids.length && !!dec;
    this.root.classList.toggle('decreeOnly', this.decreeOnly);
    this.nodesEl.classList.toggle('decreeOnly', this.decreeOnly);
    if (!ids.length) this.hadNoSpells = true;
    else if (this.hadNoSpells) {
      this.hadNoSpells = false;
      if (!this.host.reduced()) {
        this.button.classList.remove('arrive');
        void this.button.offsetWidth;
        this.button.classList.add('arrive');
      }
    }
    document.body.classList.toggle('spellFanOn', any);
    // (SPELL-PEEK: shut, the nodes rest as small circles round the book)
    this.peeks = [];
    this.laid = false;
    this.nodesEl.hidden = !any;
    this.nodesEl.classList.add('peek');
    this.nodesEl.classList.remove('laid');
    this.nodesEl.classList.toggle('still', this.host.reduced());
  }

  /** Open the fan: the nodes burst out of the button along their arc. */
  show(): void {
    if (this.open || this.decreeOnly || (!this.ids.length && !this.decreeNode)) return;
    this.open = true;
    this.lay();
    const reduced = this.host.reduced();
    this.nodesEl.classList.toggle('still', reduced);
    this.nodes.forEach((n, i) => n.style.setProperty('--delay', `${burstDelay(i, reduced)}ms`));
    this.decreeNode?.style.setProperty('--delay', `${burstDelay(this.nodes.length, reduced)}ms`);
    document.body.classList.add('spellFanOpen');
    this.button.setAttribute('aria-expanded', 'true');
    // (SPELL-PEEK: the nodes start where they rest, small round the book, and grow and travel out into the fan a frame later)
    this.nodesEl.classList.remove('out');
    this.nodesEl.classList.add('peek');
    this.nodesEl.hidden = false;
    void this.nodesEl.offsetWidth;
    this.nodesEl.classList.remove('peek');
    this.nodesEl.classList.add('out');
    this.host.changed();
  }

  /** Shut the fan (and put back any spell waiting for its tile). */
  close(): void {
    if (!this.open && !this.press) return;
    this.open = false;
    this.press = null;
    this.ghost.hidden = true;
    // (SPELL-PEEK: they shrink back to their places round the book)
    this.nodesEl.classList.remove('out');
    this.nodesEl.classList.add('peek');
    this.nodesEl.hidden = !this.ids.length && !this.decreeNode;
    document.body.classList.remove('spellFanOpen');
    this.button.setAttribute('aria-expanded', 'false');
    if (this.host.armed()) this.host.arm(null);
    this.host.changed();
  }

  toggle(): void {
    if (this.open) this.close();
    else this.show();
  }

  /** Whether the fight should be paced for aiming: the fan open, or a spell being dragged. */
  get aiming(): boolean {
    return this.open || !!this.press?.picked;
  }

  /** Whether a press on the fan is under way (the page leaves the board's own drag alone). */
  get pressing(): boolean {
    return !!this.press;
  }

  /** Whether the point (x, y) is on the button or a node that counts now (a cancel, not the board). */
  over(x: number, y: number): boolean {
    const r = this.button.getBoundingClientRect();
    if (x >= r.left - 6 && x <= r.right + 6 && y >= r.top - 6 && y <= r.bottom + 6) return true;
    return this.open && this.nodeAt(x, y) >= 0;
  }

  /** Whether the other nodes have stepped back: a spell waits for its tile (chosen by a tap, or carried out onto the board by a drag). While
   *  a drag is still among the nodes, every node counts, so the finger can slide from one to another. */
  private get stepped(): boolean {
    return !!this.host.armed() && (!this.press || this.press.out);
  }

  /** The node under (x, y) that counts now, or -1: none once the nodes have stepped back (a spell waiting for its tile, or carried out
   *  onto the board by a drag), so the board under the fan can be aimed at. */
  private nodeAt(x: number, y: number): number {
    return this.stepped ? -1 : nodeUnder(this.places, x, y);
  }

  /** Each frame of a fight: the button's mana ring and number, its ready glow, and each node's cost, cooldown and whether it can be paid.
   *  Written only when something changed. */
  refresh(): void {
    const b = this.host.battle();
    // (SPELL-PEEK: the places laid once the book is on the screen, and again after a resize; not a frame)
    if (!this.laid && b.phase === 'fight') this.lay();
    const armed = this.host.armed();
    const mana = Math.floor(b.spells.mana);
    const dec = this.host.decree();
    const ready = b.phase === 'fight' && (this.ids.some((id) => canAfford(b, id)) || !!dec?.ready);
    const cools = this.ids.map((id) => Math.round((cooldownLeft(b, id) / SPELLS[id].cooldownMs) * 50) / 50);
    const pays = this.ids.map((id) => canAfford(b, id));
    const costs = this.ids.map((id) => costOf(b, id));
    const stepped = this.stepped;
    const peeks = this.ids.map((id, i) => peekState(cools[i] > 0 || cooldownLeft(b, id) > 0, pays[i]));
    const key = `${peeks.join()}|${dec ? `${Math.round(dec.fill * 40)}${dec.ready}${dec.used}` : ''}|${mana}|${ready}|${armed}|${stepped}|${!!this.press?.out}|${this.open}|${cools.join()}|${pays.join()}|${costs.join()}|${Math.round((b.spells.mana / MANA_MAX) * 40)}`;
    if (key === this.key) return;
    this.key = key;
    this.button.style.setProperty('--mana', String(Math.min(1, b.spells.mana / MANA_MAX)));
    const word = String(mana);
    const m = this.button.querySelector('.sfMana')!;
    if (m.textContent !== word) m.textContent = word;
    this.button.classList.toggle('ready', ready && !this.open);
    this.button.classList.toggle('aiming', !!armed);
    this.button.classList.toggle('opened', this.open);
    this.button.title = armed ? `${SPELLS[armed].name}: tap here to put it back` : `King's spells · ${mana}/${MANA_MAX} mana${ready ? ' · a spell is ready' : ''}`;
    if (this.decreeNode && dec) {
      // (the crown fills as the meter does; spent, it is gone for the fight)
      this.decreeNode.hidden = dec.used;
      this.decreeNode.classList.toggle('dim', !dec.ready);
      this.decreeNode.classList.toggle('full', dec.ready);
      this.decreeNode.style.setProperty('--cd', String(Math.round((1 - dec.fill) * 50) / 50));
    }
    this.button.classList.toggle('decree', !!dec?.ready);
    this.peeks = peeks;
    this.nodesEl.classList.toggle('aiming', stepped);
    this.nodesEl.classList.toggle('carried', !!this.press?.out);
    this.nodes.forEach((n, i) => {
      n.classList.toggle('dim', !pays[i] && armed !== this.ids[i]);
      n.classList.toggle('armed', armed === this.ids[i]);
      n.style.setProperty('--cd', String(cools[i]));
      // (SPELL-PEEK: the resting circle's state, and a pulse as it comes ready)
      const was = this.peeks[i];
      n.dataset.peek = peeks[i];
      if (peeks[i] === 'ready' && was && was !== 'ready' && !this.host.reduced()) {
        n.classList.remove('pulse');
        void n.offsetWidth;
        n.classList.add('pulse');
      }
      const c = n.querySelector('.sfCost')!;
      const word = costWord(this.ids[i], costs[i]);
      if (c.textContent !== word) c.textContent = word;
    });
  }

  /* ---------------------------------------------------------- the finger */

  private down(e: PointerEvent, from: number): void {
    const b = this.host.battle();
    if (b.phase !== 'fight' || this.press) return;
    e.preventDefault();
    e.stopPropagation();
    const wasOpen = this.open;
    // (a press on the button opens the fan at once, so the finger can carry straight on to a node)
    if (from < 0) this.show();
    this.press = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: false, from, wasOpen, picked: null, out: false };
  }

  private move(e: PointerEvent): void {
    const p = this.press;
    if (!p || e.pointerId !== p.id) return;
    if (!p.moved && Math.hypot(e.clientX - p.x, e.clientY - p.y) < 8) return;
    p.moved = true;
    const b = this.host.battle();
    if (b.phase !== 'fight') return this.close();
    // (over a node it can pay for, that node lights; one that wants a tile is picked and stays picked as the finger carries on to the
    // board. KING-FIRST 6, the director's call: passing over a spell over the whole field only lights it: it casts only when let go on its
    // node, `dragPick`)
    const at = this.nodeAt(e.clientX, e.clientY);
    const id = at >= 0 ? this.ids[at] : p.from >= 0 && !p.picked ? this.ids[p.from] : null;
    const payable = id && canAfford(b, id) ? id : null;
    this.nodes.forEach((n, i) => n.classList.toggle('hot', this.ids[i] === (payable ?? p.picked)));
    const next = dragPick(p.picked, payable, !!payable && SPELLS[payable].target === 'all') as SpellId | null;
    this.host.preview?.(payable && SPELLS[payable].target === 'all' && !p.picked ? payable : null);
    if (next && next !== p.picked) {
      p.picked = next;
      this.host.arm(next);
      this.ghost.innerHTML = spellIconHtml(next);
    }
    if (!p.picked) return;
    // (on the board the spell's icon rides over the finger and the tiles it would hit show; over the fan it waits)
    const board = SPELLS[p.picked].target !== 'all' && at < 0 && !this.over(e.clientX, e.clientY) && this.host.overBoard(e.clientX, e.clientY);
    // (out on the board, clear of every node: the others step back, and the board under them can be aimed at)
    if (board && !p.out && nodeUnder(this.places, e.clientX, e.clientY) < 0) {
      p.out = true;
      this.key = '';
      this.refresh();
    }
    this.ghost.hidden = !board;
    if (board) {
      this.ghost.style.left = `${e.clientX}px`;
      this.ghost.style.top = `${e.clientY - 40}px`;
    }
    this.host.aim(p.picked, board ? e.clientX : -1, board ? e.clientY : -1);
  }

  private up(e: PointerEvent, ok: boolean): void {
    const p = this.press;
    if (!p || e.pointerId !== p.id) return;
    this.ghost.hidden = true;
    this.host.preview?.(null);
    for (const n of this.nodes) n.classList.remove('hot');
    // (the press is read as it stood (a spell carried out onto the board counts no node under the finger) until what to do is settled)
    const over = (): void => {
      this.press = null;
      this.nodesEl.classList.remove('carried');
    };
    if (!ok) {
      over();
      if (p.picked) this.host.arm(null);
      return this.host.changed();
    }
    // (a tap on a node: the same as letting go on it)
    if (!p.moved && p.from >= 0) {
      over();
      return this.pickNode(p.from);
    }
    const at = this.nodeAt(e.clientX, e.clientY);
    const id = at >= 0 ? this.ids[at] : p.picked;
    const what = fanRelease({
      moved: p.moved,
      overNode: at >= 0,
      nodeNeedsTarget: at >= 0 && SPELLS[this.ids[at]].target !== 'all',
      picked: !!p.picked,
      overBoard: !this.over(e.clientX, e.clientY) && this.host.overBoard(e.clientX, e.clientY),
    });
    if (what === 'cast' && id) {
      const done = SPELLS[id].target === 'all' ? this.host.castAll(id) : this.host.castAt(id, e.clientX, e.clientY);
      over();
      if (done) return this.close();
      this.host.arm(null);
      return this.host.changed();
    }
    over();
    if (what === 'toggle') {
      // (the press opened a shut fan: it stays open; a tap on an open one shuts it, putting back a spell waiting for its tile)
      if (p.wasOpen) this.close();
      return;
    }
    if (what === 'arm' && at >= 0) return this.pickNode(at, true);
    if (what === 'cancel') this.host.arm(null);
    this.host.changed();
  }

  /** A node tapped (or let go on): a spell over the whole field casts at once; one that wants a tile waits for a tap on the board (the
   *  button's cross puts it back). One that cannot be paid for does nothing. `fresh`: picked by a drag, so never put back. */
  private pickNode(i: number, fresh = false): void {
    const id = this.ids[i];
    const b = this.host.battle();
    if (!id || b.phase !== 'fight') return;
    if (this.host.armed() === id && !fresh) {
      this.host.arm(null);
      return this.host.changed();
    }
    if (!canAfford(b, id)) return;
    if (SPELLS[id].target === 'all') {
      if (this.host.castAll(id)) this.close();
      return;
    }
    this.host.arm(id);
    this.host.changed();
  }

  /** Place the nodes round the button as it stands now (KING-FIRST 6: no Auto spells switch beside them; the spells are cast by hand). */
  private lay(): void {
    const r = this.button.getBoundingClientRect();
    if (!r.width) return;
    const cx = r.left + r.width / 2;
    const cy = r.top + r.height / 2;
    const side = cx > innerWidth / 2 ? 'right' : 'left';
    const count = this.ids.length + (this.decreeNode ? 1 : 0);
    const { nodes } = fanLayout(count, cx, cy, innerWidth, innerHeight, side);
    // (SPELL-PEEK: where each rests while the fan is shut, small round the book: it flies out from there, and back)
    const rest = peekLayout(count, cx, cy, innerWidth, innerHeight, side);
    const place = (n: HTMLElement, p: FanNode, q: FanNode) => {
      n.style.left = `${p.x}px`;
      n.style.top = `${p.y}px`;
      n.style.setProperty('--fx', `${q.x - p.x}px`);
      n.style.setProperty('--fy', `${q.y - p.y}px`);
    };
    this.nodes.forEach((n, i) => place(n, nodes[i], rest[i]));
    const last = this.decreeNode && nodes[this.ids.length];
    // (FIRST-HOUR-3: the Decree alone rests where the book would be)
    if (this.decreeNode && this.decreeOnly) place(this.decreeNode, { ...nodes[0], x: cx, y: cy }, { ...rest[0], x: cx, y: cy });
    else if (this.decreeNode && last) place(this.decreeNode, last, rest[this.ids.length]);
    this.laid = true;
    this.nodesEl.classList.add('laid');
    // (the spells' places only: the Decree's node is tapped, never dragged through)
    this.places = nodes.slice(0, this.ids.length);
    this.nodesEl.style.setProperty('--bx', `${cx}px`);
    this.nodesEl.style.setProperty('--by', `${cy}px`);
    this.nodesEl.style.setProperty('--bs', `${BUTTON}px`);
  }
}
