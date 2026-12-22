// RAVENS stage 2 (docs/notes/ravens-2.md): the Rookery's draw on the screen. The war table's map with the keep at its heart, the king's
// seal pressed into wax, a raven a pull flying out to its hero's land and home again, each landing a report with the hero's reply in its
// own words (`rookeryRules.ts` lays it all out in time; this only draws it), now and then a raven lost over a land. A hero who answers
// comes home last, its raven carrying its token; its arrival follows (`queueReveal`). One loop of its own, held to the page's frame
// rate (`FrameGate`), moving a few small pieces by their transforms; the map and the pieces' pictures are the page's already (the war
// table's and the quest board's), decoded as the Rookery opens. The raven is a stand-in until stage 4's sheet (`ravenFigure`).

import type { Meta, Pull } from './sim/meta';
import { UNITS } from './sim/units';
import { heroName } from './sim/heroNames';
import { portrait, sheetDecoded } from './render/sheets';
import { FrameGate, loopFps } from './coolRules';
import { saverOn } from './settings';
import { bigScale, flightPlan, landedBy, lostOf, mapFit, OUT_MS, ravenAt, reportsOf, SEAL_MS, type FlightPlan, type Report } from './rookeryRules';
import { regionAt } from './ravenShared';
import { HERO_LETTERS, LOST_OVER } from './ravenLetters';
import { oaths, pleas, pleasReceived } from './ravenWords';
import { TABLE_PIECES } from './warTableArtData';
import { KEEP_W } from './warTableRules';
import { castleRank, castleTopRank, keepLookOf } from './sim/keepMap';
import { play } from './render/sound';
import { toolHook } from './toolHooks';
import { starfallBurst, starfallWorn } from './starfall';
import type { Area } from './sim/board';
import { count } from './sim/numWords';

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = ''): HTMLElementTagNameMap[K] => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text) e.textContent = text;
  return e;
};

/** The pictures the flight is drawn from, all served and cached already (the war table's map and keep, the quest board's seal). */
const MAP_URL = 'ui/war-table/map.webp';
const SEAL_URL = 'ui/quest-board/seal.webp';
const keepUrl = (stage: number): string => `ui/war-table/keep-${stage}.webp`;
const KEEPBASE_URL = 'ui/war-table/keepbase.webp';

/** SUMMON-SMOOTH: the map and the seal fetched and decoded as the Rookery opens, so a draw opens on pictures that are ready. */
const warm = new Map<string, HTMLImageElement>();
export function warmRookery(m: Meta): void {
  for (const url of [MAP_URL, SEAL_URL, KEEPBASE_URL, keepUrl(keepStage(m))]) {
    if (warm.has(url)) continue;
    const img = new Image();
    img.src = url;
    warm.set(url, img);
    void img.decode?.().catch(() => undefined);
  }
}

/** The warmed pictures let go (the results screen shut): the screens that show them keep their own. */
export function coolRookery(): void {
  warm.clear();
}

function keepStage(m: Meta): number {
  const s = keepLookOf(castleRank(m), castleTopRank());
  return TABLE_PIECES[`keep-${s}`] ? s : 0;
}

function picture(url: string, cls: string): HTMLImageElement {
  const img = el('img', cls);
  img.src = warm.get(url)?.src ?? url;
  img.alt = '';
  img.decoding = 'async';
  return img;
}

/** The raven's stand-in (stage 4 paints its sheet, `docs/design/ravens.md`): a black bird drawn facing right, its wings beating. */
export function ravenFigure(): HTMLElement {
  const box = el('i', 'rkBird');
  box.innerHTML = '<svg viewBox="0 0 40 26" aria-hidden="true"><path class="rkBody" d="M3 17 L7 14 Q13 10 22 11.5 Q27 9.5 31 10.6 L38.5 12.2 L31.6 13.8 Q28 16.2 22 16 Q14 18 8 16.4 Z"/><path class="rkWing up" d="M13 12.5 Q15 2 27 1 Q23 6 23 12.4 Z"/><path class="rkWing down" d="M13 14 Q16 23.5 26.5 24 Q22.5 19 22.6 15 Z"/><circle class="rkEye" cx="31.2" cy="11.4" r=".75"/></svg>';
  return box;
}

export interface FlightOpts {
  /** The save's pull count before the draw: a lost raven is chosen by it and the draw. */
  salt: number;
  reduced: boolean;
  /** The token a hero who answers carries home (its class's sigil until stage 4's token). */
  token: (kind: string, px: number) => HTMLElement;
  /** Every reply landed and rested. */
  onDone: () => void;
}

export class RookeryFlight {
  readonly plan: FlightPlan;
  private readonly root = el('div', 'rkFlight');
  private readonly mapBox = el('div', 'rkMapBox');
  /** RAVENS 2c: the map's pieces in one layer, laid at the map's size under the reports and scaled up about the keep to fill the stage
   *  through the seal and the flight; it eases back (`shrink`) as the first reply lands, the box easing to its size with it. */
  private readonly layer = el('div', 'rkLayer');
  private small = { w: 0, h: 0 };
  private shrunk = false;
  private readonly list = el('ol', 'rkReports');
  private readonly birds: HTMLElement[] = [];
  private readonly rows = new Map<string, HTMLElement>();
  private readonly marks = new Map<Area, HTMLElement>();
  private readonly seal = el('div', 'rkSeal');
  private readonly heading = el('div', 'rkHeading');
  private fit: ReturnType<typeof mapFit>;
  private t0 = performance.now();
  private held: number | null = null;
  private landed = 0;
  private lostTold = false;
  private raf = 0;
  private done = false;
  private readonly gate = new FrameGate();
  /** COSMETICS: Starfall worn (bought and chosen): the seal bursts with its stars, the ravens fly with a trail of them, and each reply
   *  lands with a burst. Looks only. */
  private readonly starfall = starfallWorn();

  constructor(host: HTMLElement, private readonly meta: Meta, private readonly got: Pull[], private readonly opts: FlightOpts, size: { w: number; h: number }) {
    const lost = rookeryHook.forceLost !== undefined ? rookeryHook.forceLost : lostOf(got, opts.salt);
    this.plan = flightPlan(got, lost, opts.reduced);
    // (with the reports in, the map takes the upper part of the stage and the reports the rest; through the seal and the flight it fills
    // the stage's height, the Skip under it: the same layer, scaled up about the keep as far as every land still fits)
    const mapH = Math.round(Math.max(240, Math.min(420, size.h * 0.5 - 30)));
    const mapW = Math.round(Math.min(size.w, 560));
    this.fit = mapFit(mapW, mapH);
    this.small = { w: mapW, h: mapH };
    const bigH = Math.round(Math.max(mapH, size.h - 34));
    // (at the large size the whole parchment is as large as the stage lets it be, every edge of it in view)
    const big = bigScale(mapW, bigH, this.fit.s, opts.reduced);
    this.mapBox.style.cssText = `width:${mapW}px;height:${big > 1 ? bigH : mapH}px`;
    this.layer.style.cssText = `width:${mapW}px;height:${mapH}px;margin:${-mapH / 2}px 0 0 ${-mapW / 2}px;transform:scale(${big.toFixed(4)})`;
    this.shrunk = big === 1;
    this.mapBox.append(this.layer);
    const map = picture(MAP_URL, 'rkMap');
    const r = this.fit.rect;
    map.style.cssText = `left:${r.x}px;top:${r.y}px;width:${r.w}px;height:${r.h}px`;
    this.layer.append(map);
    // (the lands flown to, inked on the map as their ravens reach them)
    for (const land of new Set([...got.map((p) => HERO_LETTERS[p.kind]?.land), lost].filter(Boolean) as Area[])) {
      const [x, y] = this.fit.at(regionAt(land));
      // (a land near the parchment's side has its name laid inward from its spot, so the name stays on the parchment)
      const side = x < mapW * 0.3 ? ' west' : x > mapW * 0.7 ? ' east' : '';
      const mark = el('span', `rkLand${side}`, LOST_OVER[land].replace(/^the /, ''));
      mark.style.cssText = `left:${x}px;top:${y}px`;
      this.marks.set(land, mark);
      this.layer.append(mark);
    }
    this.layer.append(this.keep());
    this.seal.append(el('i', 'rkSealRing'), el('i', 'rkSealWax'));
    this.seal.style.cssText = `left:${mapW / 2}px;top:${mapH / 2}px`;
    this.seal.querySelector<HTMLElement>('.rkSealWax')!.style.backgroundImage = `url("${warm.get(SEAL_URL)?.src ?? SEAL_URL}")`;
    this.layer.append(this.seal);
    for (const rv of this.plan.ravens) {
      const bird = el('div', `rkRaven${rv.token ? ' token' : ''}${rv.idx < 0 ? ' lost' : ''}`);
      bird.append(ravenFigure());
      if (rv.token) bird.append(opts.token(rv.kind, 18));
      bird.style.display = 'none';
      this.birds.push(bird);
      this.layer.append(bird);
    }
    this.heading.textContent = 'The king’s seal is pressed';
    this.root.append(this.heading, this.mapBox, this.list);
    if (this.starfall) this.root.classList.add('starfall');
    host.append(this.root);
    if (!opts.reduced) play('rustle');
    this.raf = requestAnimationFrame(this.frame);
  }

  /** The keep on its plinth at the map's heart (the war table's own pieces, small). */
  private keep(): HTMLElement {
    const box = el('div', 'rkKeep');
    const kb = TABLE_PIECES.keepbase;
    const s = this.fit.s;
    const w = KEEP_W * s * (kb.w / kb.base);
    const h = (w * kb.h) / kb.w;
    // (the keep stands at the map's middle, which is the box's)
    const cx = this.fit.rect.x + this.fit.rect.w / 2;
    const cy = this.fit.rect.y + this.fit.rect.h / 2;
    const base = picture(KEEPBASE_URL, 'rkKeepBase');
    base.style.cssText = `width:${w}px;left:${cx - (kb.foot[0] / kb.w) * w}px;top:${cy - (kb.foot[1] / kb.h) * h}px`;
    const stage = keepStage(this.meta);
    const kp = TABLE_PIECES[`keep-${stage}`];
    const tower = picture(keepUrl(stage), 'rkKeepTower');
    const tw = KEEP_W * 0.86 * s;
    const top = kb.top ?? [kb.w / 2, kb.h * 0.4];
    const tx = cx + ((top[0] - kb.foot[0]) / kb.w) * w;
    const ty = cy + ((top[1] - kb.foot[1]) / kb.h) * h;
    const th = kp ? (tw * kp.h) / kp.w : tw;
    const fx = kp ? kp.foot[0] / kp.w : 0.5;
    const fy = kp ? kp.foot[1] / kp.h : 0.92;
    tower.style.cssText = `width:${tw}px;left:${tx - fx * tw}px;top:${ty - fy * th}px`;
    box.append(base, tower);
    return box;
  }

  /** RAVENS 2c: the map eases from filling the stage to its place over the reports (once; the box's height and the layer's scale, by
   *  the stylesheet's transitions). */
  private shrink(): void {
    if (this.shrunk) return;
    this.shrunk = true;
    this.mapBox.style.height = `${this.small.h}px`;
    this.layer.style.transform = 'scale(1)';
  }

  /** Jump to the end: every raven home, every reply in. */
  skip(): void {
    if (this.done) return;
    this.t0 = performance.now() - this.plan.doneAt;
    this.gate.reset();
  }

  /** The screenshot tools: hold the flight at `ms` since the seal (null lets it run on from there). */
  hold(ms: number | null): void {
    if (ms === null) {
      if (this.held !== null) this.t0 = performance.now() - this.held;
      this.held = null;
    } else this.held = ms;
    this.gate.reset();
    if (!this.raf && !this.done) this.raf = requestAnimationFrame(this.frame);
  }

  stop(): void {
    cancelAnimationFrame(this.raf);
    this.raf = 0;
    this.done = true;
  }

  private readonly frame = (now: number): void => {
    this.raf = 0;
    if (this.done) return;
    if (this.gate.pass(now, loopFps(saverOn()))) this.draw(this.held ?? now - this.t0);
    const t = this.held ?? now - this.t0;
    if (t >= this.plan.doneAt && this.held === null) {
      this.draw(this.plan.doneAt);
      this.done = true;
      this.opts.onDone();
      return;
    }
    this.raf = requestAnimationFrame(this.frame);
  };

  private draw(t: number): void {
    const reduced = this.opts.reduced;
    const seal = reduced ? 'gone' : t < SEAL_MS * 0.45 ? 'fall' : t < SEAL_MS * 1.6 ? 'pressed' : 'gone';
    // (a piece's words and marks are set only when they change: set again each frame, each is restyled each frame)
    if (this.seal.dataset.at !== seal) {
      this.seal.dataset.at = seal;
      if (seal === 'pressed' && this.starfall) starfallBurst(this.seal, 'sfBurstSeal');
    }
    this.plan.ravens.forEach((rv, i) => {
      const bird = this.birds[i];
      const at = reduced ? null : ravenAt(rv, t);
      if (!at) {
        if (bird.style.display !== 'none') bird.style.display = 'none';
        return;
      }
      const [x, y] = this.fit.at([at.x, at.y]);
      if (bird.style.display) bird.style.display = '';
      bird.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) rotate(${at.rot.toFixed(1)}deg)${at.flip ? ' scaleX(-1)' : ''}`;
      bird.style.opacity = at.alpha < 1 ? at.alpha.toFixed(2) : '';
    });
    for (const rv of this.plan.ravens) {
      const land = rv.idx < 0 ? this.plan.lost?.land : HERO_LETTERS[rv.kind]?.land;
      const mark = land && this.marks.get(land);
      if (mark && !mark.classList.contains('on') && (reduced || t >= rv.outAt + OUT_MS * (rv.idx < 0 ? 0.6 : 1))) mark.classList.add('on');
    }
    const landed = landedBy(this.plan, t);
    if (landed.length !== this.landed) {
      const fresh = landed.slice(this.landed);
      this.landed = landed.length;
      this.report(landed, fresh);
    }
    if (this.plan.lost && !this.lostTold && t >= this.plan.lost.at) {
      this.lostTold = true;
      const li = el('li', 'rkLost', this.plan.lost.line);
      // (told among the replies, after those landed so far)
      this.list.append(li);
      li.scrollIntoView?.({ block: 'nearest' });
    }
    const head = t < SEAL_MS && !reduced ? 'The king’s seal is pressed' : !this.landed ? 'The ravens fly' : 'The ravens return';
    if (this.heading.textContent !== head) this.heading.textContent = head;
  }

  /** The reports after the pulls `landed`: each hero's row made or brought up to date (`fresh` just landed). */
  private report(landed: number[], fresh: number[]): void {
    this.shrink();
    const reports = reportsOf(this.got, landed);
    const touched = new Set(fresh.map((i) => this.got[i].kind));
    for (const r of reports) {
      if (!touched.has(r.kind)) continue;
      let row = this.rows.get(r.kind);
      if (!row) {
        row = el('li', 'rkReport');
        this.rows.set(r.kind, row);
        this.list.append(row);
      }
      fillRow(row, r);
      row.classList.remove('fresh');
      void row.offsetWidth;
      row.classList.add('fresh');
      if (this.starfall) starfallBurst(row, 'sfBurstRow');
      row.scrollIntoView?.({ block: 'nearest' });
    }
    if (!this.opts.reduced) play(fresh.some((i) => this.got[i].isNew) ? 'holyChime' : 'rustle');
  }
}

/** A hero's report: its portrait (once its sheet is decoded), its name, what its ravens brought, and its reply. */
function fillRow(row: HTMLElement, r: Report): void {
  row.classList.toggle('answers', r.answers);
  row.classList.toggle('lucky', r.lucky);
  row.dataset.kind = r.kind;
  const face = el('span', 'rkFace');
  void sheetDecoded(UNITS[r.kind].sheet).then(() => face.replaceChildren(portrait(UNITS[r.kind].sheet, 34)));
  const words = el('div', 'rkWords');
  const name = el('b', 'rkName', `${heroName(r.kind)}${r.ravens > 1 ? ` ×${r.ravens}` : ''}`);
  const gains: string[] = [];
  if (r.answers) gains.push(r.lucky ? 'A lucky raven: answers your call!' : 'Answers your call!');
  else if (r.pleas) gains.push(`+${pleas(r.pleas)}${r.need ? ` · ${pleasReceived(r.have ?? 0, r.need)}` : ''}`);
  if (r.oaths) gains.push(`${r.lucky ? 'A lucky raven: ' : ''}+${oaths(r.oaths)}`);
  if (r.crowns) gains.push(`+${count(r.crowns, 'crown')} in tribute`);
  words.append(name, el('em', 'rkGain', gains.join(' · ')));
  if (r.line) words.append(el('q', 'rkLine', r.line));
  row.replaceChildren(face, words);
}

// (the screenshot tools hold the flight at a moment, `__rookery.flight.hold(ms)`, and may name the land a raven is lost over, words only,
// `__rookery.forceLost = 'swamp'`; under automation only, RELEASE-TRIM's `toolHook`)
export const rookeryHook: { flight: RookeryFlight | null; forceLost?: Area | null } = { flight: null };
toolHook('__rookery', rookeryHook);
