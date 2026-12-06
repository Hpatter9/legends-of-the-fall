// KEPT-RELICS (docs/notes/kept-relics-2.md): a relic's icon on the page, the one function every page draws a relic with (`relicIcon`). The
// look is `relicLookRules.ts`; the stand-ins are the gear's grade frames, the folded relics' paintings, a letter and a CSS shimmer. The animated
// look (`src/render/relicFx*.ts`, made apart) is swapped in here.

import { paintGradeFrame } from './gearIcons';
import { lookOf } from './relicLookRules';
import type { KeptId } from './sim/keptRelics';
import { warmIcon } from './menuArt';

export interface RelicIconOpts {
  /** Its size in CSS pixels (64 by default). */
  px?: number;
  /** Show the rank's pips under it. */
  pips?: boolean;
  /** The gold "combo" mark: it plays off the party now set. */
  combo?: boolean;
  /** An extra class (a reveal, a pulse). */
  cls?: string;
}

/** A relic's icon at a rank (0: locked, a dim silhouette). */
export function relicIcon(id: KeptId, rank: number, opts: RelicIconOpts = {}): HTMLElement {
  const px = opts.px ?? 64;
  const look = lookOf(id, rank);
  const box = document.createElement('span');
  box.className = `eqIcon krIcon kr-${look.rarity}${look.locked ? ' krLocked' : ''}${look.shimmer ? ` ${look.shimmer}` : ''}${opts.cls ? ` ${opts.cls}` : ''}`;
  box.dataset.relic = id;
  box.style.width = box.style.height = `${px}px`;
  box.style.setProperty('--krCol', look.colour);
  const art = document.createElement('i');
  if (look.art) {
    warmIcon(look.art);
    art.style.backgroundImage = `url(${look.art})`;
    art.style.backgroundSize = 'contain';
    art.style.backgroundPosition = 'center';
    art.style.backgroundRepeat = 'no-repeat';
  } else {
    art.className = 'krGlyph';
    art.textContent = look.locked ? '?' : look.glyph;
    art.style.fontSize = `${Math.round(px * 0.46)}px`;
  }
  paintGradeFrame(box, look.grade, px, art);
  if (!look.locked && look.shimmer) box.append(Object.assign(document.createElement('i'), { className: 'krSheen' }));
  if (opts.pips && look.pips.length) {
    const row = document.createElement('span');
    row.className = 'krPips';
    for (const on of look.pips) row.append(Object.assign(document.createElement('i'), { className: on ? 'on' : '' }));
    box.append(row);
  }
  if (opts.combo) box.append(Object.assign(document.createElement('i'), { className: 'krCombo', title: 'Combo with your party' }));
  return box;
}
