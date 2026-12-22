// HERO-LIVE-STATS (docs/notes/hero-live-stats.md): the fight HUD's stats panel. A tap on a hero (on the board, or its row) swaps the hero
// rows for this panel, in the same place at the foot of the screen: the hero's portrait, name, level, rank and stars, its health, pool and
// shield as bars with their numbers, its XP into the level, its ultimate's charge, this fight's numbers (dealt, taken, healed, kills,
// skills cast), its fighting numbers marked up or down against the fight's start, every buff and ailment with its icon and time left (a
// tap on one says what it does), and the rest worth knowing. "‹ Skills" (or a tap on the portrait) puts the rows back.
//
// It reads the battle only (`heroLiveRules.ts`), and is written a few times a second, each part only when its words have changed: the
// fight's speed is never touched.

import { weakClassName } from './classWordsRules';
import { meterLook } from './ultBarRules';
import type { Battle, Unit } from './sim/battle';
import { portrait } from './render/sheets';
import { battleSheet } from './render/awakenLook';
import { heroFace } from './heroFace';
import { COMBAT_ART } from './combatArtAssets';
import atlasUrl from './art/fx/status/atlas.png';
import atlas from './art/fx/status/atlas.json';
import { leftWords, liveOf, shortNum, type LiveEffect, type LiveOpts, type LiveRune, type LiveView, type StatNumbers } from './heroLiveRules';
import type { HeroStat } from './sim/fightStats';
import { iconHtml, iconText } from './sweepIcons';
import { RUNE_ICON, RUNE_FRAME } from './gearUiArt';
import type { RuneKind } from './sim/runes';

/** How often the panel is written (ms of the page's clock): five times a second reads as live, and costs next to nothing. */
export const LIVE_EVERY_MS = 200;

const ATLAS = atlas as { cell: number; parts: Record<string, number[]> };
/** The atlas's size in cells (1536 x 1152 at 96 px). */
const ATLAS_COLS = 16;
const ATLAS_ROWS = 12;

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

/** An effect's icon at `px`: the ailment's own frame of the status atlas, or a painted combat motif. */
export function effectIcon(e: LiveEffect, px: number): string {
  if ('ail' in e.icon) {
    const at = ATLAS.parts[`${e.icon.ail}.icon`];
    if (at) {
      const k = px / ATLAS.cell;
      return `<i class="fhlIco" style="width:${px}px;height:${px}px;background-image:url(${atlasUrl});background-size:${ATLAS_COLS * ATLAS.cell * k}px ${ATLAS_ROWS * ATLAS.cell * k}px;background-position:-${at[0] * px}px -${at[1] * px}px"></i>`;
    }
    return `<i class="fhlIco dot" style="width:${px}px;height:${px}px"></i>`;
  }
  const src = COMBAT_ART[e.icon.motif];
  return src ? `<img class="fhlIco" src="${src}" width="${px}" height="${px}" alt="" draggable="false">` : `<i class="fhlIco dot" style="width:${px}px;height:${px}px"></i>`;
}

/** A rune's stone: its kind's icon in its level's frame. */
const stoneOf = (r: LiveRune): string =>
  `<span class="fhlStone"><img src="${RUNE_ICON[r.kind as RuneKind] ?? ''}" alt="" draggable="false"><img src="${RUNE_FRAME[r.lv] ?? ''}" alt="" draggable="false"></span>`;

export interface LivePanelOpts extends LiveOpts {
  /** The hero's row of the fight's tally (`fightStats.ts`). */
  statOf?: (id: number) => HeroStat | undefined;
  /** The awakened step its portrait is drawn at. */
  equipmentStep?: (kind: string) => number;
  /** The panel's "‹ Skills" or portrait was tapped. */
  onClose: () => void;
  /** The back control's words ("‹ Skills"; the Assault's "‹ Orders"). */
  back?: string;
  /** DEPLOY-INSPECT: the Runes heading's "Sockets" was tapped (the hero's Rune sockets card). */
  onSockets?: () => void;
  /** RUN-TALLY: a worn rune's "Take off" was tapped (between waves only: it goes back to the bag). */
  onTakeOff?: (id: number) => void;
  /** FIX-FINGERS: a bench hero's "Recycle" was tapped (the page asks first). */
  onRecycle?: () => void;
}

export class HeroLivePanel {
  readonly el: HTMLElement;
  private id: number | null = null;
  private at = -Infinity;
  private parts: Record<string, string> = {};
  /** The effect whose meaning shows (by key), until another is tapped or it wears off. */
  private tip: string | null = null;
  private last: LiveView | null = null;

  constructor(private opts: LivePanelOpts) {
    this.el = document.createElement('div');
    this.el.className = 'fhLive';
    this.el.hidden = true;
    this.el.innerHTML =
      '<div class="fhlHead"><button type="button" class="fhlPic" aria-label="Back to the skills"></button><div class="fhlWho"><b></b><small></small></div>' +
      '<div class="fhlUlt"><i></i><span></span></div><button type="button" class="fhlBack" aria-label="Back to the skills"></button></div>' +
      '<div class="fhlBars"></div><div class="fhlTally"><h5></h5><div class="fhlFight"></div></div><div class="fhlFx"></div><p class="fhlTip" hidden></p>' +
      '<dl class="fhlStats"></dl><div class="fhlNotes"></div><div class="fhlMoves" hidden></div><div class="fhlRunes" hidden></div><div class="fhlSell" hidden></div>';
    // (a tap anywhere on the panel is the panel's: it never reaches the rows or the board)
    this.el.addEventListener('click', (e) => {
      e.stopPropagation();
      const t = e.target as HTMLElement;
      if (t.closest('.fhlBack, .fhlPic')) return this.opts.onClose();
      if (t.closest('.fhlRecycle')) return this.opts.onRecycle?.();
      if (t.closest('.fhlSockets')) return this.opts.onSockets?.();
      const off = t.closest<HTMLElement>('[data-off]');
      if (off) return this.opts.onTakeOff?.(Number(off.dataset.off));
      const fx = t.closest<HTMLElement>('[data-fx]');
      if (fx) {
        this.tip = this.tip === fx.dataset.fx ? null : fx.dataset.fx!;
        this.writeTip();
      }
    });
    // (an effect's meaning closes on the next tap anywhere, the panel, the board or the rest of the page; a tap on another effect opens
    // that one's instead)
    document.addEventListener(
      'pointerdown',
      (e) => {
        if (this.tip && !(e.target as HTMLElement | null)?.closest?.('.fhlEff, .fhlWornStone, .fhlTip .fhlOff')) {
          this.tip = null;
          this.writeTip();
        }
      },
      true,
    );
    this.el.addEventListener('pointerdown', (e) => e.stopPropagation());
    this.el.querySelector('.fhlBack')!.textContent = opts.back ?? '‹ Skills';
  }

  /** The hero shown, or none. */
  get shown(): number | null {
    return this.id;
  }

  /** Show hero `u` (its portrait is drawn afresh), or hide the panel with none. */
  show(b: Battle | null, u: Unit | undefined): void {
    if (!u) {
      this.id = null;
      this.el.hidden = true;
      return;
    }
    if (this.id !== u.id) {
      this.id = u.id;
      this.parts = {};
      this.tip = null;
      const step = this.opts.equipmentStep?.(u.def) ?? u.awaken ?? 0;
      const pic = heroFace(u.def, step, 96, portrait(battleSheet(u.def, step, u.grade ?? 1), 40, u.grade ?? 1));
      pic.classList.add('fhlFace');
      this.el.querySelector('.fhlPic')!.replaceChildren(pic);
    }
    this.el.hidden = false;
    this.at = -Infinity;
    if (b) this.refresh(b, new Map());
  }

  /** DEPLOY-INSPECT: show hero `u` as the page has read it (`deployOf`: no fight, its moves and runes). Written at once, each part only when
   *  its words have changed. */
  inspect(u: Unit, v: LiveView): void {
    this.show(null, u);
    this.last = v;
    this.write(v);
  }

  /** Bring the panel up to date (at most every `LIVE_EVERY_MS`, unless `now`). `base` holds each hero's numbers as the fight began. */
  refresh(b: Battle, base: Map<number, StatNumbers>, now = false): void {
    if (this.id === null) return;
    const clock = performance.now();
    if (!now && clock - this.at < LIVE_EVERY_MS) return;
    this.at = clock;
    const u = b.units.find((x) => x.id === this.id);
    if (!u) return;
    const v = liveOf(b, u, this.opts.statOf?.(u.id), base.get(u.id), this.opts);
    this.last = v;
    this.write(v);
  }

  private put(sel: string, key: string, html: string): void {
    if (this.parts[sel] === key) return;
    this.parts[sel] = key;
    this.el.querySelector(sel)!.innerHTML = html;
  }

  private write(v: LiveView): void {
    this.el.classList.toggle('fallen', !v.alive);
    const stars = '★'.repeat(v.grade);
    const who = `${v.name}|${v.title ?? ''}|${v.level}|${v.rank}|${v.grade}`;
    if (this.parts.who !== who) {
      this.parts.who = who;
      this.el.querySelector('.fhlWho b')!.textContent = v.name;
      // (FIRST-HOUR-2: its class, the word an army is weak to or resists)
      const cls = weakClassName(v.kind);
      // (FIX-RULES: the stars are pictures, so the line is given its words too: read aloud, or as text, it had an empty item between two dots)
      this.el.querySelector<HTMLElement>('.fhlWho small')!.setAttribute('aria-label', [`Level ${v.level}`, cls, v.rank ? `Rank ${v.rank}` : '', v.grade ? `grade ${v.grade}` : '', v.awaken ? `Awakened ${v.awaken}` : ''].filter(Boolean).join(', '));
      iconText(this.el.querySelector<HTMLElement>('.fhlWho small')!, `Lv ${v.level}${cls ? ` · ${cls}` : ''}${v.rank ? ` · Rank ${v.rank}` : ''}${stars ? ` · ${stars}` : ''}${v.awaken ? ` · Awakened ${v.awaken}` : ''}`);
    }
    const ult = this.el.querySelector<HTMLElement>('.fhlUlt')!;
    const uk = `${v.ult.text}|${Math.round(v.ult.meter * 100)}`;
    if (this.parts.ult !== uk) {
      this.parts.ult = uk;
      ult.style.setProperty('--m', v.ult.meter.toFixed(2));
      ult.classList.toggle('ready', v.ult.ready);
      ult.classList.toggle('locked', v.ult.locked);
      // (ULT-BAR: the row's gold ring in small: its glow builds near full, and full it says "ULT")
      ult.classList.toggle('near', meterLook(v.ult.meter, v.ult.ready, v.ult.locked) === 'near');
      ult.querySelector('span')!.textContent = v.ult.locked ? 'Ult at Lv 30' : v.deploy ? 'Ult' : v.ult.ready ? 'ULT' : `Ult ${v.ult.text}`;
      ult.title = v.ult.name ? `${v.ult.name}: ${v.ult.text}` : v.ult.text;
    }
    const barH = (cls: string, label: string, share: number, text: string) =>
      `<div class="fhlBar ${cls}"><span>${label}</span><i style="width:${(share * 100).toFixed(1)}%"></i><b>${esc(text)}</b></div>`;
    const bars =
      barH('hp', 'HP', v.hp.share, v.hp.text) +
      barH(`res ${v.pool.tag === 'MP' ? 'mana' : 'stamina'}`, v.pool.tag, v.pool.share, v.pool.text) +
      (v.shield ? barH('sh', 'Shield', v.shield.share, v.shield.text) : '') +
      (v.xp ? barH('xp', 'XP', v.xp.share, v.xp.text) : '');
    this.put('.fhlBars', bars, bars);
    const f = v.fight;
    // (RUN-TALLY: the run's number, and the wave's small beside it while one is fought; DEPLOY-INSPECT: a run with nothing counted yet has
    // no tally between waves)
    const cell = (label: string, n: number, w?: number) => `<span><b>${shortNum(n)}${w !== undefined ? `<em>+${shortNum(w)}</em>` : ''}</b><small>${label}</small></span>`;
    const fight = f
      ? cell('Dealt', f.dealt, f.wave?.dealt) + cell('Taken', f.taken, f.wave?.taken) + cell('Healed', f.healed, f.wave?.healed) + cell('Kills', f.kills, f.wave?.kills) + cell('Casts', f.casts, f.wave?.casts)
      : '';
    this.put('.fhlFight', fight, fight);
    // (the runes worn sit on the tally's heading line, seen as the panel opens and in the place the heading alone had, so the panel mid-fight
    // still never scrolls: a tap on a stone says what it gives; between waves its line has Take off, mid-fight it says when it comes off)
    const list = (v.deploy ? v.deploy.runes : v.runes) ?? [];
    const note = v.deploy ? (v.deploy.sockets ? 'Tap one to take it off' : '') : 'Off between waves';
    const worn = list.length
      ? `<span class="fhlWorn">${list.map((r) => `<button type="button" class="fhlWornStone${this.tip === `rune:${r.id}` ? ' on' : ''}" data-fx="rune:${r.id}" aria-label="${esc(r.name)}">${stoneOf(r)}</button>`).join('')}${note ? `<small>${note}</small>` : ''}</span>`
      : '';
    const head = f || worn ? `<span${f?.wave ? ' title="The whole run so far; in green, this wave\u2019s share"' : ''}>${esc(f?.label ?? 'Runes')}</span>${worn}` : '';
    this.put('.fhlTally h5', `${head}|${this.tip}`, head);
    this.el.querySelector<HTMLElement>('.fhlTally')!.hidden = !head;
    this.el.querySelector<HTMLElement>('.fhlFight')!.hidden = !f;
    const power = v.deploy?.power !== undefined ? `<dt>Power</dt><dd class="power">${v.deploy.power.toLocaleString('en-GB')}</dd>` : '';
    const stats = power + v.stats
      .map((s) => `<dt>${s.label}</dt><dd class="${s.trend}"${s.was ? ` title="${esc(`${s.label} was ${s.was} as the fight began`)}"` : ''}>${esc(s.value)}${s.trend === 'up' ? `<em>${iconHtml('▲')}</em>` : s.trend === 'down' ? `<em>${iconHtml('▼')}</em>` : ''}</dd>`)
      .join('');
    this.put('.fhlStats', stats, stats);
    // (the effects: their seconds tick, so the key holds them to a tenth; none says so)
    const fxKey = v.effects.map((e) => `${e.key}${e.stacks ?? ''}${leftWords(e)}`).join() || 'none';
    const fx = v.effects.length
      ? v.effects
          .map((e) => `<button type="button" class="fhlEff ${e.good ? 'good' : 'bad'}${this.tip === e.key ? ' on' : ''}" data-fx="${e.key}" aria-label="${esc(`${e.name}${e.left !== undefined ? `, ${leftWords(e)} left` : ''}${e.good ? '' : ', an ailment'}`)}">${effectIcon(e, 16)}${e.good ? '' : `<i class="fhlDown">${iconHtml('▼')}</i>`}<span>${esc(e.name)}${e.stacks ? ` x${e.stacks}` : ''}</span>${e.left !== undefined ? `<em>${leftWords(e)}</em>` : ''}</button>`)
          .join('')
      : v.deploy
        ? ''
        : '<span class="fhlNone">No buffs or ailments</span>';
    // (FIX-UI: not written again for the one picked, whose mark `writeTip` moves by itself: the row rebuilt under a finger lost its tap)
    this.put('.fhlFx', `${fxKey}|${!!v.deploy}`, fx);
    this.el.querySelector<HTMLElement>('.fhlFx')!.hidden = !fx;
    this.writeTip();
    const notes = v.notes.map((n) => `<span>${esc(n)}</span>`).join('');
    this.put('.fhlNotes', notes, notes);
    this.writeDeploy(v);
  }

  /** DEPLOY-INSPECT: the hero's moves (each skill, its ultimate, passives and traits, a locked one dimmed with the level it opens at) and the
   *  runes it wears (each stone in its level's frame, its name and what it gives). Hidden mid-fight. */
  private writeDeploy(v: LiveView): void {
    const d = v.deploy;
    const moves = this.el.querySelector<HTMLElement>('.fhlMoves')!;
    const runes = this.el.querySelector<HTMLElement>('.fhlRunes')!;
    moves.hidden = runes.hidden = !d;
    // (at the panel's foot, out of a hurried thumb's way)
    const sell = this.el.querySelector<HTMLElement>('.fhlSell')!;
    sell.hidden = d?.recycle === undefined;
    if (d?.recycle !== undefined) {
      const html = `<button type="button" class="fhlRecycle">Recycle for ${d.recycle} gold</button>`;
      this.put('.fhlSell', html, html);
    }
    if (!d) return;
    const stone = stoneOf;
    const mv = d.moves
      .map(
        (m) =>
          `<div class="fhlMove${m.locked ? ' locked' : ''}${m.slot === 'Ultimate' ? ' ult' : ''}${m.slot === 'Trait' ? ' fhlTrait' : ''}"><span class="fhlSlot">${m.slot}</span><b>${esc(m.name)}${m.lv ? ` <em>Lv ${m.lv}</em>` : ''}</b>` +
          `<small>${m.locked ? `<i class="fhlLock">${esc(m.locked)}</i> ` : ''}${esc(m.text)}</small></div>`,
      )
      .join('');
    const movesHtml = `<h4>Moves</h4>${mv}`;
    this.put('.fhlMoves', movesHtml, movesHtml);
    const rn = d.runes.length
      ? d.runes
          .map(
            (r) =>
              `<div class="fhlRune${d.sockets ? ' off' : ''}">${stone(r)}<b>${esc(r.name)}</b><small>${esc(r.text)}</small>${d.sockets ? `<button type="button" class="fhlOff" data-off="${r.id}" aria-label="${esc(`Take ${r.name} off, back to the bag`)}">Take off</button>` : ''}</div>`,
          )
          .join('')
      : '<span class="fhlNone">No runes worn: drag one from above the bench onto a hero</span>';
    const runesHtml = `<h4>Runes${d.sockets ? '<button type="button" class="fhlSockets">Sockets</button>' : ''}</h4>${rn}`;
    this.put('.fhlRunes', runesHtml, runesHtml);
  }

  private writeTip(): void {
    const p = this.el.querySelector<HTMLElement>('.fhlTip')!;
    // (RUN-TALLY: a worn rune's stone says what it gives, and when it can come off)
    const d = this.last?.deploy;
    const r = this.tip?.startsWith('rune:') ? ((d ? d.runes : this.last?.runes) ?? []).find((x) => `rune:${x.id}` === this.tip) : undefined;
    if (r) {
      const html =
        `${esc(r.name)}: ${esc(r.text)}.` +
        (!d ? ' Take it off between waves.' : d.sockets ? ` <button type="button" class="fhlOff" data-off="${r.id}" aria-label="${esc(`Take ${r.name} off, back to the bag`)}">Take off</button>` : '');
      if (p.innerHTML !== html) p.innerHTML = html;
      p.hidden = false;
      for (const b of this.el.querySelectorAll<HTMLElement>('.fhlWornStone, .fhlEff')) b.classList.toggle('on', b.dataset.fx === this.tip);
      return;
    }
    for (const b of this.el.querySelectorAll<HTMLElement>('.fhlWornStone.on')) b.classList.remove('on');
    const e = this.last?.effects.find((x) => x.key === this.tip);
    if (!e) {
      if (!p.hidden) p.hidden = true;
      // (the effect has worn off: its chip's highlight goes with the next write)
      if (this.tip) delete this.parts['.fhlFx'];
      this.tip = null;
      for (const b of this.el.querySelectorAll<HTMLElement>('.fhlEff.on')) b.classList.remove('on');
      return;
    }
    const text = `${e.name}: ${e.text}`;
    if (p.textContent !== text) p.textContent = text;
    p.hidden = false;
    for (const b of this.el.querySelectorAll<HTMLElement>('.fhlEff')) b.classList.toggle('on', b.dataset.fx === this.tip);
  }
}
