// KEPT-RELICS (docs/notes/kept-relics-2.md): the king's three relics in a fight, as small medallions under the king's disc. Each pulses when
// its relic acts (the fight's `{ kind: 'kept' }` events: the Phoenix's rise, a Whetstone's kill, the Hourglass's turn...). Looks only: it reads
// the battle and never changes it. Placed once a frame from the disc's feet, moved only when the disc has moved.

import { relicIcon } from './relicLook';
import { relicMoment, type RelicMomentKind } from './relicFx';
import { medalSpot, RARITY_COLOUR } from './relicLookRules';
import { KEPT, type KeptId, type KeptLoadout } from './sim/keptRelics';

/** How long a pulse plays (it is laid again by a relic acting again). */
export const PULSE_MS = 700;
/** The Uniques' own moments when they act. */
const UNIQUE_MOMENT: Partial<Record<KeptId, RelicMomentKind>> = { karnokHourglass: 'rewind', lichPhylactery: 'shade', firstCrown: 'decree' };

export class RelicMedals {
  readonly root: HTMLElement;
  private key = '';
  private at = { x: -1, y: -1 };
  private timers = new Map<string, number>();

  constructor() {
    this.root = document.createElement('div');
    this.root.id = 'relicMedals';
    this.root.hidden = true;
    this.root.setAttribute('aria-hidden', 'true');
    document.body.append(this.root);
  }

  /** The relics the fight carries (none hides the medallions). */
  set(load: KeptLoadout | undefined): void {
    const key = load?.map((r) => `${r.id}:${r.rank}`).join(',') ?? '';
    if (key === this.key) return;
    this.key = key;
    this.root.replaceChildren(
      ...(load ?? []).map((r) => {
        const m = document.createElement('span');
        m.className = 'krMedal';
        m.dataset.relic = r.id;
        m.dataset.name = KEPT[r.id].name;
        m.style.setProperty('--krCol', RARITY_COLOUR[KEPT[r.id].rarity]);
        m.append(relicIcon(r.id, r.rank, { px: 24 }));
        return m;
      }),
    );
  }

  /** Show them at a point of the page (the disc's feet), or hide them (null). */
  place(p: { x: number; y: number } | null): void {
    const show = !!p && !!this.key;
    if (this.root.hidden === show) this.root.hidden = !show;
    if (!p || !show) return;
    // (kept inside the screen: the disc may stand at its edge as the camera follows the fight)
    const at = medalSpot(p, this.key.split(',').length, innerWidth, innerHeight);
    if (Math.abs(at.x - this.at.x) < 0.5 && Math.abs(at.y - this.at.y) < 0.5) return;
    this.at = at;
    this.root.style.transform = `translate(${Math.round(at.x)}px, ${Math.round(at.y)}px) translateX(-50%)`;
  }

  /** A relic acted: its medallion pulses (RELIC-FX's trigger; the three Uniques their own moments: the Hourglass's ripple, the shade's
   *  wisp, the Crown's double flare). */
  pulse(id: KeptId): void {
    const m = this.root.querySelector<HTMLElement>(`.krMedal[data-relic="${id}"]`);
    if (!m || this.root.hidden) return;
    void relicMoment(UNIQUE_MOMENT[id] ?? 'trigger', m, { rarity: KEPT[id].rarity });
    m.classList.remove('krPulse');
    // (a reflow, so the pulse plays again if it is already playing)
    void m.offsetWidth;
    m.classList.add('krPulse');
    window.clearTimeout(this.timers.get(id));
    this.timers.set(id, window.setTimeout(() => m.classList.remove('krPulse'), PULSE_MS));
  }
}
