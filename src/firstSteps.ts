// FIRST-STEPS (docs/notes/first-steps.md): the coach marks of the guided first run and the camp's tour. One step at a time: the page
// dimmed but for the one thing to do (and, for a drag, the field it is dragged to), a brass ring on it, a pointing hand (a stand-in, prompt
// FS1 in docs/notes/first-steps-art-prompts.md) and a small standard ornate card with the step's line, a small red "Skip tutorial" and
// "Next" (dimmed and shut on a step that waits for something done). Taps go through to the lit thing alone (and the card); the rest of the page is deaf while a mark is up. The rules
// (which step, what finishes it, skip and replay) are `firstStepsRules.ts`; the page tells this module the screen and the events.

import { menuFoot, menuNote, ornateMenu, type OrnateMenu } from './ornateMenu';
import { iconText } from './sweepIcons';
import { aimPlace, ALWAYS_OPEN, goOnWord, coachOn, currentStep, finishStep, placeCoach, settleScreen, skipFirstSteps, type CoachBox, type CoachEvent, type CoachScreen, type CoachStep, type CoachTarget } from './firstStepsRules';
import type { Meta } from './sim/meta';
import { hideQuip } from './quipView';

export interface CoachHooks {
  meta: () => Meta;
  save: () => void;
  /** The screen now (`main.ts`). */
  screen: () => CoachScreen;
  /** Hold the fight (true) or let it go (false), for a step that pauses. */
  hold: (on: boolean) => void;
  /** The box of the deploy's blue tiles, where a hero is dragged to (null off the deploy). */
  tiles: () => CoachBox | null;
  /** A free tile the first hero on the bench could be dropped on (where the hand shows the drag going). */
  spot: () => CoachBox | null;
  /** FIRST-STEPS 2: the bench card of a hero that can be neither placed nor merged. */
  lone: () => HTMLElement | null;
  /** The bench card of a pair ready to merge, and where its twin stands. */
  pair: () => { from: HTMLElement | null; to: CoachBox | null };
  /** The board's open part (between the top bar and the panel). */
  board: () => CoachBox | null;
  /** Where the heroes stand on the board (a spell is aimed there: the card keeps clear of it). */
  heroes: () => CoachBox | null;
  /** FIX-FIRST-HOUR: where the spell in hand (or the first ready to cast) is aimed: the foes on the screen for one that strikes foes, the
   *  heroes for one that helps them. Every king's first Free spell strikes a foe, and the ring used to frame the player's own heroes. */
  aim?: () => CoachBox | null;
  /** Skipped: the old tips go quiet too. */
  skipped: () => void;
  /** FIRST-HOUR-2: a mark has come up (the page counts the cards over a fight). */
  shown?: (id: string) => void;
}

const reduced = (): boolean => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const q = (sel: string): HTMLElement | null => document.querySelector<HTMLElement>(sel);
const tab = (label: string): HTMLElement | null => [...document.querySelectorAll<HTMLElement>('#hmTabs .hmTab')].find((b) => b.textContent?.trim().startsWith(label)) ?? null;

/** The element a step lights, if it is on the page and shown. */
function find(t: CoachTarget, hooks: CoachHooks): HTMLElement | null {
  const e: HTMLElement | null = (() => {
    switch (t) {
      case 'hire': return q('#summon');
      case 'bench': return q('#bench .card:not(.placed)');
      case 'pair': return hooks.pair().from;
      case 'fight': return q('#fight');
      case 'skill': return q('#fightHud .fhRow .fhChip');
      // (THUMB-HUD: the spell button, low on the right since COMBAT-KING; once its fan is open, the first spell it can pay for)
      case 'spell': return (document.body.classList.contains('spellFanOpen') ? q('.sfNodes .sfNode:not(.dim)') : null) ?? q('#spellBtn');
      case 'spellAuto': return q('#spellBtn');
      case 'lives': return q('#lives');
      case 'traits': return q('#traits');
      case 'homeBtn': return q('#homeBtn');
      case 'trophy': return q('#hmTrophy');
      case 'tabHeroes': return tab('Heroes');
      case 'tabRecruit': return tab('Rookery');
      case 'tabCastle': return tab('Castle');
      case 'tabSpells': return tab('Spells');
      case 'gateCall': return q('#home .hmGateCall');
      case 'battle': return q('#hmBattle');
      case 'daily': return q('#hmDaily');
      case 'continue': return q('#home .hmCont');
      case 'lone': return hooks.lone();
    }
  })();
  if (!e || e.closest('[hidden]')) return null;
  const r = e.getBoundingClientRect();
  if (r.width < 4 || r.height < 4 || r.bottom < 0 || r.top > innerHeight || r.right < 0 || r.left > innerWidth) return null;
  return e;
}

const boxOf = (e: Element, pad = 0): CoachBox => {
  const r = e.getBoundingClientRect();
  return { x: r.left - pad, y: r.top - pad, w: r.width + pad * 2, h: r.height + pad * 2 };
};
const inside = (b: CoachBox, x: number, y: number): boolean => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h;

/** The ids of the coach's own cards: they are not "something else over the screen". */
export const COACH_IDS = ['coachCard', 'coachSkip'] as const;

class Coach {
  private hooks: CoachHooks | null = null;
  private timer = 0;
  private step: CoachStep | null = null;
  private menu: OrnateMenu | null = null;
  private confirm: OrnateMenu | null = null;
  private layer: HTMLElement | null = null;
  private holes: CoachBox[] = [];
  private held = false;
  private sig = '';

  /** Start watching the screen (once the save is loaded). */
  bind(hooks: CoachHooks): void {
    this.hooks = hooks;
    if (!this.timer) {
      this.timer = window.setInterval(() => this.tick(), 160);
      // (taps elsewhere are swallowed while a mark is up: caught first, on the window, before the page or the board hears them)
      for (const ev of ['pointerdown', 'touchstart', 'mousedown', 'click'] as const) window.addEventListener(ev, (e) => this.filter(e), { capture: true, passive: false });
    }
  }

  /** Whether a mark is on the screen now (the old tips and bubbles keep away while one is). */
  get showing(): boolean {
    return !!this.step;
  }

  /** The page tells what happened: a hire, a merge, Fight!, a spell cast, a skill read. */
  event(ev: CoachEvent): void {
    const h = this.hooks;
    if (!h || !this.step) return;
    if (finishStep(h.meta().firstSteps, this.step, ev)) this.after();
  }

  private after(): void {
    this.hooks!.save();
    this.hide();
    // (the next step a moment later: the page has settled from what was done)
    window.setTimeout(() => this.tick(), 60);
  }

  private tick(): void {
    const h = this.hooks;
    if (!h) return;
    const m = h.meta();
    if (!coachOn(m.firstSteps)) return this.hide();
    let s: CoachScreen;
    try {
      s = h.screen();
    } catch {
      return this.hide();
    }
    if (settleScreen(m.firstSteps, s)) h.save();
    const step = currentStep(m.firstSteps, s);
    // (a step done by the state reached: a hero placed, the bench emptied)
    if (step && this.step === step && finishStep(m.firstSteps, step, null, s)) return this.after();
    if (!step || (this.confirm && this.step !== step)) return this.hide();
    const target = find(step.target, h);
    if (!target) return this.hide();
    if (this.step !== step) this.show(step);
    this.lay(step, target);
  }

  private show(step: CoachStep): void {
    this.hide();
    this.step = step;
    const menu = ornateMenu({
      id: 'coachCard',
      eyebrow: step.part === 'run' ? 'First steps' : step.part === 'camp' ? 'Around the keep' : 'A word of advice',
      title: step.title,
      asked: true,
      label: `${step.title}: ${step.line}`,
      onClose: () => {
        // (Escape or the phone's Back: the mark goes, and comes back on the next look unless the step is done)
        if (this.menu === menu) {
          this.menu = null;
          this.step = null;
        }
      },
    });
    menu.root.classList.add('coVeil');
    // (a hero's line already up goes: the mark's is the one to read)
    hideQuip();
    menu.card.classList.add('coCard');
    iconText(menuNote(menu.body, step.line), step.line).classList.add('coLine');
    // (TUTORIAL-REFRESH, the owner: "a next and skip tutorial buttons. smaller skip though in red": "Skip tutorial" small on the oxblood
    // plate (the standard's danger way out, still asked once more), "Next" the main button; on a step that waits for something done, Next
    // stays where it is but dimmed and shut, so the card keeps its shape and the line says what to do)
    const foot = menuFoot(menu, {
      back: { word: 'Skip tutorial', danger: true, onClick: () => this.askSkip() },
      primary: { label: goOnWord(step), onClick: () => this.event('next'), disabled: !step.next },
    });
    // (FIRST-HOUR-3: shut, it says what does the step, quietly; gold only when a tap goes on)
    if (!step.next) {
      foot.primary!.title = 'Do this step first';
      foot.primary!.classList.add('coWait');
    }
    foot.back?.classList.add('coSkip');
    this.menu = menu;
    this.hooks!.shown?.(step.id);
    if (step.pause && !this.held) {
      this.held = true;
      this.hooks!.hold(true);
    }
    const layer = document.createElement('div');
    layer.id = 'coach';
    layer.setAttribute('aria-hidden', 'true');
    layer.innerHTML = '<svg class="coDim"><path fill-rule="evenodd"></path></svg><i class="coRing"></i><i class="coHand"></i>';
    if (reduced()) layer.classList.add('still');
    menu.root.before(layer);
    this.layer = layer;
    this.sig = '';
  }

  /** The dim with its holes, the ring, the hand and the card, laid by the lit thing. */
  private lay(step: CoachStep, target: HTMLElement): void {
    const h = this.hooks!;
    const layer = this.layer;
    const menu = this.menu;
    if (!layer || !menu) return;
    // (FIRST-HOUR-3: a spell picked and waiting for its tile: the ring frames the heroes (or the board), not the faded node, and the card
    //  drops low, clear of the board's middle and of the spell button)
    const aiming = step.target === 'spell' && !!document.querySelector('.sfNodes.aiming');
    const aimAt = aiming ? (h.aim?.() ?? h.heroes() ?? h.board()) : null;
    const lit = aimAt ?? boxOf(target, 4);
    const holes = [lit];
    const keep: CoachBox[] = [];
    let to: CoachBox | null = null;
    if (step.alsoBoard) {
      const board = h.board();
      if (board) holes.push(board);
      // (a hero to a free tile, a pair to its twin, a spell onto the heroes; none while aiming: the ring is on them already)
      to = aiming ? null : step.target === 'pair' ? h.pair().to : step.target === 'spell' ? (h.aim?.() ?? h.heroes()) : h.spot();
      // (the card keeps clear of the whole of the heroes' rows, not just the tile shown)
      const tiles = step.target === 'bench' ? h.tiles() : to;
      if (tiles) keep.push(tiles);
    }
    this.holes = holes;
    const W = innerWidth;
    const H = innerHeight;
    const card = menu.card;
    // (NEXT-FIGHT: aiming, the card is its title and "Cast to go on" alone, the line already done, so it fits under the fight's controls)
    card.classList.toggle('coAim', aiming);
    const size = { w: card.offsetWidth, h: card.offsetHeight };
    const sig = [W, H, size.w, size.h, ...holes.flatMap((b) => [b.x, b.y, b.w, b.h].map(Math.round)), ...(to ? [to.x, to.y].map(Math.round) : [])].join(',');
    if (sig === this.sig) return;
    this.sig = sig;
    const svg = layer.querySelector('svg')!;
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    // (the sound and Settings, which answer all the same, stand out of the dim: those a finger can reach, not the battle's own two lying
    // under the camp)
    const onTop = (e: Element, b: CoachBox): boolean => {
      const at = document.elementsFromPoint(b.x + b.w / 2, b.y + b.h / 2).find((x) => !x.closest('#coach, #coachCard'));
      return !!at && e.contains(at);
    };
    const lamps = ALWAYS_OPEN.flatMap((sel) => { const e = q(sel); return e ? [{ e, b: boxOf(e) }] : []; }).filter(({ e, b }) => b.w > 0 && onTop(e, b)).map(({ b }) => b).filter((b) => !holes.some((h) => b.x < h.x + h.w && b.x + b.w > h.x && b.y < h.y + h.h && b.y + b.h > h.y));
    const rect = (b: CoachBox) => `M${b.x} ${b.y}h${b.w}v${b.h}h${-b.w}Z`;
    svg.querySelector('path')!.setAttribute('d', `M0 0H${W}V${H}H0Z` + [...holes, ...lamps].map(rect).join(''));
    const ring = layer.querySelector<HTMLElement>('.coRing')!;
    Object.assign(ring.style, { left: `${lit.x}px`, top: `${lit.y}px`, width: `${lit.w}px`, height: `${lit.h}px` });
    // (the hand: over the lit thing, pointing down at it; for a drag it shows the way, from the lit thing to where it goes)
    const hand = layer.querySelector<HTMLElement>('.coHand')!;
    const cx = lit.x + lit.w / 2;
    const cy = lit.y + lit.h / 2;
    hand.classList.toggle('drag', !!to);
    if (to) {
      hand.style.left = `${cx}px`;
      hand.style.top = `${cy}px`;
      hand.style.setProperty('--dx', `${to.x + to.w / 2 - cx}px`);
      hand.style.setProperty('--dy', `${to.y + to.h / 2 - cy}px`);
    } else {
      // (over the thing, pointing down; one at the very top of the screen has it under it, pointing up)
      const under = lit.y < 56;
      hand.classList.toggle('up', under);
      hand.style.left = `${cx}px`;
      hand.style.top = `${under ? lit.y + lit.h + 6 : lit.y - 6}px`;
      hand.style.removeProperty('--dx');
      hand.style.removeProperty('--dy');
    }
    hand.hidden = aiming;
    const at = aiming ? aimPlace(size, { w: W, h: H }, ['#spellBtn', '#spellHint', '#tacticDock', '#ultDock'].flatMap((sel) => { const e = q(sel); return e && e.offsetParent ? [boxOf(e, 6)] : []; }), 8, aimAt) : placeCoach(lit, keep, size, { w: W, h: H }, 40, 8, 0);
    Object.assign(card.style, { left: `${at.x}px`, top: `${at.y}px` });
    card.dataset.side = at.side;
  }

  private hide(): void {
    if (this.held) {
      this.held = false;
      this.hooks?.hold(false);
    }
    const menu = this.menu;
    this.menu = null;
    this.step = null;
    this.holes = [];
    menu?.close();
    this.layer?.remove();
    this.layer = null;
  }

  /** "Skip tutorial": asked once more, then the guided run is over for this save (Settings can replay it). */
  private askSkip(): void {
    if (this.confirm) return;
    const menu = ornateMenu({ id: 'coachSkip', eyebrow: 'First steps', title: 'Skip the tutorial?', asked: true, onClose: () => (this.confirm = null) });
    menuNote(menu.body, 'No more marks will show. You can replay it any time from Settings › Tutorials.');
    menuFoot(menu, {
      back: { word: 'Keep going' },
      primary: {
        label: 'Skip',
        danger: true,
        onClick: () => {
          const h = this.hooks!;
          skipFirstSteps(h.meta());
          h.skipped();
          h.save();
          menu.close();
          this.hide();
        },
      },
    });
    this.confirm = menu;
  }

  /** A tap's first event: through to the lit thing, the board for a drag or an aim, and the coach's own cards; swallowed elsewhere. A tap
   *  on the lit thing tells the step so (`tap`). */
  private filter(e: Event): void {
    if (!this.step || !this.layer) return;
    const t = e.target as Element | null;
    if (t?.closest?.('#coachCard .om, #coachSkip')) return;
    if (this.confirm) return;
    const pt = 'touches' in e ? (e as TouchEvent).touches[0] ?? (e as TouchEvent).changedTouches[0] : (e as MouseEvent);
    if (!pt) return;
    const { clientX: x, clientY: y } = pt;
    if (t?.closest?.(ALWAYS_OPEN.join(', '))) return;
    if (this.holes.some((b) => inside(b, x, y))) {
      if (e.type === 'click' && inside(this.holes[0], x, y)) {
        const step = this.step;
        // (after the page has had the tap: the tab opened, the switch thrown)
        window.setTimeout(() => this.step === step && this.event('tap'), 0);
      }
      return;
    }
    e.preventDefault();
    e.stopImmediatePropagation();
  }
}

export const coach = new Coach();
