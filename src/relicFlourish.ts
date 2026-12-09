// KEPT-RELICS (docs/notes/kept-relics-4.md): the king's relics in a fight are not shown (the owner: "Relics don't need to stay visible during
// the match"); when one acts (the fight's `{ kind: 'kept' }` events: the Phoenix's rise, a Whetstone's kill, the Hourglass's turn...) its icon
// pops up by the king's disc with RELIC-FX's trigger moment, then fades (the three Uniques their own moments: the Hourglass's ripple, the
// shade's wisp, the Crown's double flare). Looks only: it reads the battle and never changes it. The fight's info card still lists the three.

import { relicIcon } from './relicLook';
import { relicMoment, type RelicMomentKind } from './relicFx';
import { flourishSpot, FLOURISH_MS, RARITY_COLOUR } from './relicLookRules';
import { KEPT, type KeptId, type KeptLoadout } from './sim/keptRelics';

/** The Uniques' own moments when they act. */
const UNIQUE_MOMENT: Partial<Record<KeptId, RelicMomentKind>> = { karnokHourglass: 'rewind', lichPhylactery: 'shade', firstCrown: 'decree' };

export class RelicFlourish {
  readonly root: HTMLElement;
  private load = new Map<KeptId, number>();
  private feet: { x: number; y: number } | null = null;
  private live = new Map<KeptId, HTMLElement>();

  constructor() {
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

  /** Where the king's disc stands on the page (its feet), or null while it is not shown. */
  place(p: { x: number; y: number } | null): void {
    this.feet = p;
    // (a flourish up follows the disc as the camera moves)
    if (p) for (const e of this.live.values()) this.lay(e, p);
  }

  private lay(e: HTMLElement, feet: { x: number; y: number }): void {
    const at = flourishSpot(feet, Number(e.dataset.nth), innerWidth, innerHeight);
    const x = `${Math.round(at.x)}px`;
    const y = `${Math.round(at.y)}px`;
    if (e.style.left !== x) e.style.left = x;
    if (e.style.top !== y) e.style.top = y;
  }

  /** A relic acted: its icon pops up by the disc with its moment, then fades. */
  pulse(id: KeptId): void {
    const rank = this.load.get(id);
    if (rank === undefined || !this.feet) return;
    this.live.get(id)?.remove();
    const e = document.createElement('span');
    e.className = 'krFlourish';
    e.dataset.relic = id;
    e.dataset.nth = String(this.live.size);
    this.lay(e, this.feet);
    e.style.setProperty('--krCol', RARITY_COLOUR[KEPT[id].rarity]);
    e.append(relicIcon(id, rank, { px: 30 }));
    this.root.append(e);
    this.live.set(id, e);
    void relicMoment(UNIQUE_MOMENT[id] ?? 'trigger', e, { rarity: KEPT[id].rarity });
    window.setTimeout(() => {
      e.remove();
      if (this.live.get(id) === e) this.live.delete(id);
    }, FLOURISH_MS);
  }
}
