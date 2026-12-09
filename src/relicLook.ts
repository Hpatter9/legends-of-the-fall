// KEPT-RELICS (docs/notes/kept-relics-2.md): a relic's icon on the page, the one function every page draws a relic with (`relicIcon`). The
// look is `relicLookRules.ts`: the relic's own painting with its glow breathing behind it (ART-WIRE-6b) in RELIC-FX's
// living frame for its rarity (`relicFrame`, rendered in Blender: `docs/notes/relic-fx.md`), the rank's pips and the combo mark.

import { relicFrame } from './relicFx';
import { FRAME_INSET } from './relicFxRules';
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
  /** Hold its frame on its still picture (a locked relic's always is). */
  still?: boolean;
  /** Keep room round it for its frame, which stands out beyond the icon's box (`FRAME_INSET`): where text or a tag sits close by. */
  room?: boolean;
}

/** A relic's icon at a rank (0: locked, a dim silhouette). */
export function relicIcon(id: KeptId, rank: number, opts: RelicIconOpts = {}): HTMLElement {
  const px = opts.px ?? 64;
  const look = lookOf(id, rank);
  const box = document.createElement('span');
  box.className = `krIcon kr-${look.rarity}${look.locked ? ' krLocked' : ''}${opts.cls ? ` ${opts.cls}` : ''}`;
  box.dataset.relic = id;
  box.style.width = box.style.height = `${px}px`;
  box.style.setProperty('--krCol', look.colour);
  if (opts.room) box.style.margin = `${Math.ceil(px * FRAME_INSET)}px`;
  const art = document.createElement('i');
  art.className = 'krArt';
  if (look.art) {
    // (the painting on its own layer, so a locked relic shows its silhouette on the window's colour)
    warmIcon(look.art);
    if (look.glow && !look.locked) {
      // (ART-WIRE-6b: its painted glow behind it, breathing; still for reduced motion)
      warmIcon(look.glow);
      const glow = document.createElement('i');
      glow.className = 'krGlow';
      glow.style.backgroundImage = `url(${look.glow})`;
      glow.style.animationDelay = `${-((id.length * 397) % 2800)}ms`;
      art.append(glow);
    }
    const pic = document.createElement('i');
    pic.className = 'krPic';
    pic.style.backgroundImage = `url(${look.art})`;
    art.append(pic);
  } else {
    art.classList.add('krGlyph');
    art.textContent = look.locked ? '?' : look.glyph;
    art.style.fontSize = `${Math.round(px * 0.46)}px`;
  }
  box.append(art);
  // (RELIC-FX: the rarity's living frame, its window over the picture)
  relicFrame(box, look.rarity, { still: look.locked || !!opts.still });
  if (opts.pips && look.pips.length) {
    const row = document.createElement('span');
    row.className = 'krPips';
    for (const on of look.pips) row.append(Object.assign(document.createElement('i'), { className: on ? 'on' : '' }));
    box.append(row);
  }
  if (opts.combo) box.append(Object.assign(document.createElement('i'), { className: 'krCombo', title: 'Combo with your party' }));
  return box;
}
