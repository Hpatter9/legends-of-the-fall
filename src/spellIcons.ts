// Painted icons for the king's spells. Existing school emblems keep their atlas;
// the original spell set uses the same painted motifs as the combat controls.
import type { SpellId } from './sim/spells';
import { lookOf } from './sim/spellSounds';
import { COMBAT_ART } from './combatArtAssets';
import { KING_SPELL_MOTIFS } from './combatIconRules';
import kingsUrl from './art/fx/kings/icons.webp';
import kingOrder from './art/fx/kings/icons.json';
// (KING-FIRST art, PR #732: the 45 new spells' painted emblems, cut by tools/king-first/emblems.py; first, before the Blender-made icons)
import emblemsUrl from './art/fx/kings/emblems-kf.webp';
import emblemOrder from './art/fx/kings/emblems-kf.json';

export const KING_ICONS: readonly string[] = kingOrder;
/** The new spells with a painted emblem of their own (64 x 64 cells). */
export const KF_EMBLEMS: readonly string[] = emblemOrder;
const SCALE = 2;
let styled = false;
function place(wanted: SpellId): string {
  const kf = KF_EMBLEMS.indexOf(wanted);
  if (kf >= 0) return `background:url(${emblemsUrl}) no-repeat ${-kf * 64}px 0 / ${KF_EMBLEMS.length * 64}px 64px;image-rendering:auto`;
  // (KING-FIRST 1: a spell still waiting for its emblem shows the one it borrows)
  const id = KING_ICONS.includes(wanted) || KING_SPELL_MOTIFS[wanted] ? wanted : lookOf(wanted);
  const king = KING_ICONS.indexOf(id);
  if (king >= 0) return `background:url(${kingsUrl}) no-repeat ${-king * 32 * SCALE}px 0 / ${KING_ICONS.length * 32 * SCALE}px ${32 * SCALE}px;image-rendering:auto`;
  const src = COMBAT_ART[KING_SPELL_MOTIFS[id] ?? 'arcane'];
  return `background:url(${src}) center / contain no-repeat;image-rendering:auto`;
}
function addStyle(): void {
  if (styled) return;
  styled = true;
  const style = document.createElement('style');
  style.textContent = `.spIcon { display:inline-block;flex:none;width:64px;height:64px;image-rendering:auto; }`;
  document.head.append(style);
}
export function spellIconHtml(id: SpellId): string {
  addStyle();
  return `<i class="spIcon" style="${place(id)}"></i>`;
}
export function spellIcon(id: SpellId): HTMLElement {
  addStyle();
  const e = document.createElement('i');
  e.className = 'spIcon';
  e.style.cssText = place(id);
  return e;
}
