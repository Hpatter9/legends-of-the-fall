// The painted arcane study behind the Spells tab. The spellbook owns the controls;
// this view owns only the room, the Chapel gate and visible-page ambient motion.
import { drawKingBadge } from './kingBadge';
import { kingProgress } from './sim/king';
import { kingView } from './kingView';
import { drawKingRelics } from './relicCouncil';
import { saveMeta } from './sim/meta';
import { trialDayKey } from './trialClock';
import { trialWeekOf } from './sim/trial';
import { onSettings, settings, saverOn } from './settings';
import { spellbookView } from './spellbook';
import { menuWell } from './ornateMenu';
import type { Meta } from './sim/meta';
import { chapelOpen, chapelWaits, modeOpen } from './sim/modeUnlock';
import { schoolOf } from './sim/schools';
import { AmbientLayer } from './render/ambientLayer';
import { SCENE_LIFE } from './render/ambientScenes';

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = ''): HTMLElementTagNameMap[K] => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text) e.textContent = text;
  return e;
};

/** KING-FIRST 2: "King level 4 · 120 / 241 XP" (at the cap, just the level). */
export const kingLine = (meta: Meta): string => {
  const p = kingProgress(meta);
  return p.need ? `King level ${p.level} · ${p.into} / ${p.need} XP` : `King level ${p.level} · the crown's height`;
};

export class Library {
  readonly root = el('div', 'lbWrap');
  private scene = el('div', 'lbScene');
  private panel = el('div', 'lbPanel');
  private lock = menuWell(this.panel);
  private readonly lockWhy = el('p');
  private page = el('div', 'lbPage');
  private known = el('span', 'lbKnown');
  /** KING-FIRST 2: the king's level and XP, in the ledger's place of the old motto. */
  private kingLine = el('span', 'lbKing', 'Study. Prepare. Command.');
  private school = el('p', 'lbSchool');
  private book = spellbookView(() => (this.known.textContent = this.book?.known() ?? ''));
  /** KING-FIRST 3b: the King page in the spellbook's place (`kingView.ts`). */
  private meta: Meta | null = null;
  private king = kingView({
    meta: () => this.meta!,
    save: () => {
      saveMeta(this.meta!);
      // (KING-FIRST 8: the camp's king badge keeps the points to spend in step)
      const badge = document.getElementById('hmKing');
      if (badge) drawKingBadge(badge, this.meta!, settings().ruler);
    },
    ruler: () => settings().ruler,
    week: () => String(trialWeekOf(trialDayKey())),
    // (RELICS-HOME: the relics' home, the three sockets under the Battle slots, and the Reliquary and the Relic Altar beside them)
    drawRelics: (box, dropped) => drawKingRelics(box, {
      meta: this.meta!,
      kinds: () => this.meta!.party,
      army: () => undefined,
      openReliquary: () => this.relics.openReliquary(),
      save: () => saveMeta(this.meta!),
      redraw: (slot) => this.king.redrawRelics(slot),
    }, () => this.relics.openAltar(), dropped),
  });
  private running = false;

  constructor(onCastle: () => void = () => {}, private relics: { openReliquary(): void; openAltar(): void } = { openReliquary: () => {}, openAltar: () => {} }) {
    const painting = el('img', 'lbPainting');
    painting.src = 'ui/spells-study.png';
    painting.alt = 'A glowing spellbook in a candlelit study, beneath a moonlit stained-glass window';
    painting.decoding = 'async';
    const title = el('header', 'lbTitle');
    title.append(el('small', '', 'The royal library'), el('h2', '', 'Spellbook'), this.school);
    const magic = el('div', 'lbMagic');
    magic.setAttribute('aria-hidden', 'true');
    for (let i = 0; i < 5; i++) magic.append(el('i'));
    // (ALIVE: the study's own life over the painting: the candles gutter, the book's magic winds up and glows, moonlight, ivy, dust)
    const life = new AmbientLayer(SCENE_LIFE.study, painting.src, { fit: 'cover' }, 'lbLife');
    this.scene.append(painting, life.root, title, magic);
    this.lock.classList.add('lbLock');
    const go = el('button', 'omPrimary lbGo', 'To the Castle');
    go.addEventListener('click', onCastle);
    this.lock.append(el('h2', '', 'A little magic awaits'), this.lockWhy, go);
    // (KING-FIRST 3b: the King page takes the tab whole, the painting and the ledger stood aside, so it fits with no scroll up and down)
    this.page.append(this.king.root);
    this.scene.hidden = true;
    this.root.classList.add('lbKingPage');
    this.panel.append(this.page);
    const ledger = el('div', 'lbLedger');
    ledger.append(this.kingLine, this.known);
    ledger.hidden = true;
    this.root.append(this.scene, ledger, this.panel);
    this.known.textContent = this.book.known();
    onSettings(() => this.motion());
    document.addEventListener('visibilitychange', () => this.motion());
  }

  update(meta: Meta): void {
    this.meta = meta;
    this.kingLine.textContent = kingLine(meta);
    // (KING-FIRST 4: the King page is open from the start: the king is the first thing a save has)
    const open = true;
    this.lock.hidden = open;
    // (FIRST-HOUR: while the Chapel cannot be raised the reason says so, with the stars still to win, not only "build the Chapel";
    // FIRST-HOUR 3: the Castle opens at 6 stars and the Chapel still at 10, so the line counts the Chapel's stars)
    this.lockWhy.textContent = chapelOpen(meta) && modeOpen(meta, 'castle') ? 'Build the Chapel in the Castle to open your spellbook.' : `Your spellbook opens with the Chapel, a building of the Castle. ${chapelWaits(meta)}.`;
    this.page.hidden = !open;
    this.root.classList.toggle('lbSealed', !open);
    this.school.textContent = `School of ${schoolOf(settings().ruler).name}`;
    if (open) this.king.redraw();
  }

  start(): void { this.running = true; this.motion(); }
  stop(): void { this.running = false; this.motion(); }
  /** The image paints before the tab opens; there is no canvas loop to warm up. */
  paintOnce(): void { this.motion(); }
  private motion(): void {
    this.root.classList.toggle('lbAlive', this.running && !document.hidden && !saverOn());
  }
}
