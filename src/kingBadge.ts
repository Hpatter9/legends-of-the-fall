// KING-FIRST 8, the king's presence: the camp's king badge drawn (the words are `kingBadgeRules.ts`): the ruler's head in the round button
// beside the crowns and stones, the king's level on a pip at its foot and the skill points to spend on a glowing pip at its shoulder. Only the
// parts that changed are written, so the picture never blinks when the camp is drawn again.

import { RULER_HEADS } from './rulerHeads';
import { rulerOf, type RulerId } from './rulerRules';
import { kingBadge } from './kingBadgeRules';
import { kingLevel } from './sim/king';
import { pointsFree } from './sim/kingTree';
import type { Meta } from './sim/meta';

export function drawKingBadge(host: HTMLElement, m: Meta, ruler: RulerId): void {
  const b = kingBadge(rulerOf(ruler).name, kingLevel(m), pointsFree(m, ruler));
  let face = host.querySelector<HTMLImageElement>('img.kbFace');
  if (!face) {
    face = document.createElement('img');
    face.className = 'kbFace';
    face.alt = '';
    face.draggable = false;
    const lv = document.createElement('b');
    lv.className = 'kbLevel';
    const pts = document.createElement('i');
    pts.className = 'kbPoints';
    host.replaceChildren(face, lv, pts);
  }
  const url = RULER_HEADS[ruler] ?? RULER_HEADS.iron_stag;
  if (face.getAttribute('src') !== url) face.src = url;
  const lv = host.querySelector('.kbLevel')!;
  if (lv.textContent !== String(b.level)) lv.textContent = String(b.level);
  const pts = host.querySelector<HTMLElement>('.kbPoints')!;
  const shown = b.points ? `◆${b.points}` : '';
  if (pts.textContent !== shown) pts.textContent = shown;
  pts.hidden = !b.points;
  host.classList.toggle('kbHas', b.points > 0);
  host.title = b.label;
  host.setAttribute('aria-label', b.label);
}
