// The Chapel's rooms (DEPTH-BUILD, docs/notes/depth-design.md section 3): the Vigil (level 2) chooses how a hero rises when a life (a heart, before TEN-LIVES)
// burns, set on the march card (`Run.orders.vigil`); LAST RITES (level 3, docs/notes/lives-kept.md): once in each army run, the first hero a life
// would raise costs no life (`lives.ts` `raise`). It used to raise the first to fall after 10 s, at 15% of health; since TEN-LIVES a life did
// that after 5 s at half, so it hardly ever came. Both are fixed when the fight starts (the stage carries them) and draw from no stream. Pure rules: no Pixi, no DOM.

import { cleanse } from './ailments';
import type { Battle, BattleEvent, Unit } from './battle';

export type VigilId = 'shielded' | 'swift' | 'cleansed';
export const VIGILS: Readonly<Record<VigilId, { name: string; line: string; icon: string }>> = {
  shielded: { name: 'Shielded', line: 'A hero a life raises stands up with a shield of 15% of its health.', icon: '🛡' },
  swift: { name: 'Swift', line: 'A hero a life raises stands up hasted for 4 s.', icon: '💨' },
  cleansed: { name: 'Cleansed', line: 'A hero a life raises stands up with every ailment gone.', icon: '✨' },
};
export const VIGIL_IDS = Object.keys(VIGILS) as VigilId[];
export const isVigil = (x: unknown): x is VigilId => typeof x === 'string' && (VIGIL_IDS as string[]).includes(x);

/** The Vigil's gifts. */
export const RITES = { SHIELD: 0.15, HASTE_MS: 4000 };

/** The Vigil's gift to the heroes a life has just raised (`lives.ts`). */
export function applyVigil(b: Battle, raised: readonly Unit[], vigil: VigilId | undefined, out: BattleEvent[] = []): void {
  if (!vigil) return;
  for (const u of raised) {
    if (!u.alive) continue;
    if (vigil === 'shielded') u.shield = { hp: Math.round(u.maxHp * RITES.SHIELD) + (u.shield && u.shield.until > b.t ? u.shield.hp : 0), until: 1e9 };
    else if (vigil === 'swift') {
      u.hasteUntil = Math.max(u.hasteUntil ?? 0, b.t + RITES.HASTE_MS);
      out.push({ kind: 'haste', to: u.id, ms: RITES.HASTE_MS });
    } else cleanse(b, u);
  }
}
