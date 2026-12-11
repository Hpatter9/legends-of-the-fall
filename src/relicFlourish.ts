// KEPT-RELICS (docs/notes/kept-relics-4.md): the king's relics in a fight are not shown (the owner: "Relics don't need to stay visible during
// the match"); when one acts (the fight's `{ kind: 'kept' }` events: the Phoenix's rise, a Whetstone's kill, the Hourglass's turn...) it pops
// up with RELIC-FX's trigger moment (the three Uniques their own: the Hourglass's ripple, the shade's wisp, the Crown's double flare).
// CASTLE-GATES (docs/notes/castle-gates.md): larger and named, it rises once where it is laid (by the king's disc when the disc stands well
// inside the screen, else over the board's middle: never pinned to an edge as the camera swings) and then flies into the king's seal in the
// top bar, so the player learns where the relics are kept. With reduced motion it fades where it rose. Looks only: it reads the battle and
// never changes it.

import { relicIcon } from './relicLook';
import { relicMoment, type RelicMomentKind } from './relicFx';
import { RARITY_COLOUR } from './relicLookRules';
import { flourishSpot, FLOURISH_FLY_MS, FLOURISH_HOLD_MS, FLOURISH_MS, FLOURISH_PX } from './relicSealRules';
import { reducedMotion } from './reviveView';
import { KEPT, type KeptId, type KeptLoadout } from './sim/keptRelics';

/** The Uniques' own moments when they act. */
const UNIQUE_MOMENT: Partial<Record<KeptId, RelicMomentKind>> = { karnokHourglass: 'rewind', lichPhylactery: 'shade', firstCrown: 'decree' };

export class RelicFlourish {
  readonly root: HTMLElement;
  private load = new Map<KeptId, number>();
  private feet: { x: number; y: number } | null = null;
  private live = new Map<KeptId, HTMLElement>();

  /** `seal`: where the king's seal stands now (null while it is not shown); `landed`: a flourish reached it. */
  constructor(
    private seal: () => DOMRect | null = () => null,
    private landed: (id: KeptId) => void = () => {},
  ) {
    this.root = document.createElement('div');
    this.root.id = 'relicFlourish';
    this.root.setAttribute('aria-hidden', 'true');
    document.body.append(this.root);
  }

  /** The relics the fight carries (their ranks, for the icons). */
  set(load: KeptLoadout | undefined): void {
    // (a flourish already up plays out: it is gone in a moment anyway)
    this.load = new Map((load ?? []).map((r) => [r.id, r.rank]));
  }

  /** Where the king's disc stands on the page (its feet), or null while it is not shown. Read as a flourish rises; one already up stays
   *  where it rose (it no longer follows the disc, so a camera swinging away cannot drag it to an edge). */
  place(p: { x: number; y: number } | null): void {
    this.feet = p;
  }

  /** A relic acted: its icon and name pop up, hold, then fly into the seal (or fade, with reduced motion or no seal shown). */
  pulse(id: KeptId): void {
    const rank = this.load.get(id);
    if (rank === undefined) return;
    this.live.get(id)?.remove();
    const top = document.getElementById('top')?.getBoundingClientRect().bottom ?? 0;
    const at = flourishSpot(this.feet, this.live.size, innerWidth, innerHeight, top);
    const e = document.createElement('span');
    e.className = 'krFlourish';
    e.dataset.relic = id;
    e.style.left = `${Math.round(at.x)}px`;
    e.style.top = `${Math.round(at.y)}px`;
    e.style.setProperty('--krCol', RARITY_COLOUR[KEPT[id].rarity]);
    const name = document.createElement('b');
    name.className = 'krFlourishName';
    name.textContent = KEPT[id].name;
    e.append(relicIcon(id, rank, { px: FLOURISH_PX }), name);
    this.root.append(e);
    this.live.set(id, e);
    void relicMoment(UNIQUE_MOMENT[id] ?? 'trigger', e, { rarity: KEPT[id].rarity });
    const end = (): void => {
      e.remove();
      if (this.live.get(id) === e) this.live.delete(id);
    };
    window.setTimeout(() => {
      const to = this.seal();
      if (!e.isConnected) return;
      if (!to || reducedMotion() || typeof e.animate !== 'function') {
        e.classList.add('krFade');
        window.setTimeout(end, FLOURISH_FLY_MS);
        return;
      }
      // (the flight: from where it rose to the seal's middle, shrinking into it)
      const dx = to.left + to.width / 2 - at.x;
      const dy = to.top + to.height / 2 - at.y;
      e.classList.add('krFly');
      const fly = e.animate([{ transform: 'translate(0, 0) scale(1)', opacity: 1 }, { transform: `translate(${dx}px, ${dy}px) scale(0.32)`, opacity: 0.85 }], { duration: FLOURISH_FLY_MS, easing: 'cubic-bezier(0.5, 0, 0.75, 0.4)', fill: 'forwards' });
      fly.onfinish = () => {
        end();
        this.landed(id);
      };
    }, FLOURISH_HOLD_MS);
    // (a belt: whatever happens to the flight, the flourish is gone in time)
    window.setTimeout(end, FLOURISH_MS + 400);
  }
}
