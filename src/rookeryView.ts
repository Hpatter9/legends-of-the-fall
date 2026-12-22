// RAVENS stage 2 (docs/notes/ravens-2.md), restaged by ROOKERY-TOWER (docs/notes/rookery-tower.md): the Rookery's draw on the screen.
// The raven tower's loft (`rookeryTowerView.ts`): the king's seal pressed on a letter at the desk, a raven a pull dropping from its
// perch, swooping over the desk and out through the window to a glint over its hero's land, and home through the window to its perch,
// each landing a report with the hero's reply in its own words (`rookeryRules.ts` lays the flight out in time, `rookeryTowerRules.ts`
// says where each raven is; this only draws it), now and then the sill's raven lost over a land. A hero who answers comes home last, its
// raven gold with its token; its arrival follows (`queueReveal`). One loop of its own, held to the page's frame rate (`FrameGate`),
// moving a few small pieces by their transforms; the room's paintings are decoded as the Rookery opens.

import type { Meta, Pull } from './sim/meta';
import { UNITS } from './sim/units';
import { heroName } from './sim/heroNames';
import { portrait, sheetDecoded } from './render/sheets';
import { FrameGate, loopFps } from './coolRules';
import { saverOn } from './settings';
import { flightPlan, landedBy, lostOf, OUT_MS, reportsOf, SEAL_MS, type FlightPlan, type Report } from './rookeryRules';
import { homeOf, horizonOf, landOf, landsOf, letterGoneAt, NAMED_LANDS, roomFit, SEAL_FRAMES, sealFrame, TOWER_LOST_AT, towerRavenAt, upperFit, type RoomFit } from './rookeryTowerRules';
import { FOLD_URL, NOTE_URL, RAVEN_SHEETS, sheetUrl, TOWER_URLS, TowerRoom } from './rookeryTowerView';
import { TOKENS_URL } from './ravenShared';
import { oaths, pleas, pleasReceived } from './ravenWords';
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

/** The king's seal: the wax poured on the letter, his ring pressed into it and lifted, the crowned raven left (`sealFrame`). */
const SEAL_URL = 'ravens/seal-press.webp';

/** SUMMON-SMOOTH: the room's paintings, the ravens' sheets, the letters, the tokens and the seal fetched and decoded as the Rookery opens, so the tab and a draw
 *  open on pictures that are ready. */
const warm = new Map<string, HTMLImageElement>();
export function warmRookery(_m?: Meta): void {
  for (const url of [...Object.values(TOWER_URLS), NOTE_URL, FOLD_URL, SEAL_URL, ...(Object.keys(RAVEN_SHEETS) as (keyof typeof RAVEN_SHEETS)[]).map(sheetUrl), TOKENS_URL, 'ravens/letter-paper.webp']) {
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

/** A picture's address as it was warmed (the same picture, already decoded), or as it is served. */
export const warmed = (url: string): string => warm.get(url)?.src ?? url;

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
  /** ROOKERY-TOWER: the loft. It has the stage to itself through the seal and the flight (the whole room, the desk at its foot); as the
   *  first reply lands it eases (`shrink`) to its place over the reports, showing its upper part: the window and the perches. */
  private readonly room = new TowerRoom(warmed);
  private readonly box = this.room.root;
  private readonly whole: RoomFit;
  private small = { w: 0, h: 0 };
  private shrunk = false;
  private readonly list = el('ol', 'rkReports');
  private readonly rows = new Map<string, HTMLElement>();
  private readonly seal = el('div', 'rkSeal');
  private readonly wax = el('i', 'rkSealWax');
  private waxAt = -1;
  private readonly heading = el('div', 'rkHeading');
  /** Each raven's land on the horizon, and whether its glint is lit. */
  private readonly far: (readonly [number, number])[];
  private readonly lands: (Area | null)[];
  private readonly letterGone: number;
  private t0 = performance.now();
  private held: number | null = null;
  private landed = 0;
  private lostTold = false;
  private raf = 0;
  /** Every reply landed and rested (the measuring tools read it). */
  done = false;
  private readonly gate = new FrameGate();
  /** COSMETICS: Starfall worn (bought and chosen): the seal bursts with its stars, the ravens fly with a trail of them, and each reply
   *  lands with a burst. Looks only. */
  private readonly starfall = starfallWorn();

  constructor(host: HTMLElement, _meta: Meta, private readonly got: Pull[], private readonly opts: FlightOpts, size: { w: number; h: number }) {
    const lost = rookeryHook.forceLost !== undefined ? rookeryHook.forceLost : lostOf(got, opts.salt);
    this.plan = flightPlan(got, lost, opts.reduced);
    // (with the reports in, the room takes the upper part of the stage and the reports the rest; through the seal and the flight it
    // fills the stage's height, the Skip under it: the same layer, moved and scaled to show its upper part)
    const smallH = Math.round(Math.max(240, Math.min(420, size.h * 0.5 - 30)));
    const w = Math.round(Math.min(size.w, 560));
    this.small = { w, h: smallH };
    this.whole = roomFit(w, Math.round(Math.max(smallH, size.h - 34)));
    // (the box is as tall as the room fills: a very tall stage is not all room)
    const bigH = Math.round(this.whole.h);
    // (with motion reduced the room is at its place over the reports from the start: the replies are in at once)
    this.shrunk = opts.reduced;
    this.box.classList.add('rkRoomBox', 'draw');
    this.box.classList.toggle('upper', this.shrunk);
    this.box.style.cssText = `width:${w}px;height:${this.shrunk ? smallH : bigH}px`;
    this.room.lay(this.shrunk ? upperFit(this.whole, w, smallH) : this.whole);
    this.room.hang(w);
    // (the lands flown to, a glint over each on the horizon as its raven reaches it; a draw to a few lands names them)
    this.lands = this.plan.ravens.map((rv) => landOf(rv, this.plan));
    this.far = this.lands.map((land) => horizonOf(land));
    const named = landsOf(this.plan).length <= NAMED_LANDS;
    for (const land of landsOf(this.plan)) this.room.addGlint(land, named);
    this.letterGone = letterGoneAt(this.plan);
    this.seal.append(el('i', 'rkSealRing'), this.wax);
    this.wax.style.backgroundImage = `url("${warmed(SEAL_URL)}")`;
    this.wax.style.backgroundSize = `${SEAL_FRAMES * 100}% 100%`;
    this.room.desk.append(this.seal);
    for (const rv of this.plan.ravens) {
      const bird = this.room.bird(homeOf(rv.idx));
      if (rv.token) {
        bird.classList.add('token');
        bird.append(opts.token(rv.kind, 18));
      }
      if (rv.idx < 0) bird.classList.add('lost');
    }
    this.heading.textContent = 'The king’s seal is pressed';
    this.root.append(this.heading, this.box, this.list);
    if (this.starfall) this.root.classList.add('starfall');
    host.append(this.root);
    if (!opts.reduced) play('rustle');
    this.raf = requestAnimationFrame(this.frame);
  }

  /** The room eases from filling the stage to its place over the reports, its upper part on show (once; the box's height and the
   *  layer's move and scale, by the stylesheet's transitions). */
  private shrink(): void {
    if (this.shrunk) return;
    this.shrunk = true;
    this.box.classList.add('upper');
    this.box.style.height = `${this.small.h}px`;
    this.room.lay(upperFit(this.whole, this.small.w, this.small.h));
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
    const seal = reduced ? 'gone' : t < SEAL_MS * 0.45 ? 'fall' : t < this.letterGone ? 'pressed' : 'gone';
    // (a piece's words and marks are set only when they change: set again each frame, each is restyled each frame)
    if (this.seal.dataset.at !== seal) {
      this.seal.dataset.at = seal;
      // (the letter goes with its seal, once the last raven sent has swooped over the desk)
      this.room.desk.dataset.at = seal;
      if (seal === 'pressed' && this.starfall) starfallBurst(this.seal, 'sfBurstSeal');
    }
    const wax = sealFrame(t);
    if (wax !== this.waxAt) {
      this.waxAt = wax;
      this.wax.style.backgroundPositionX = `${(wax / (SEAL_FRAMES - 1)) * 100}%`;
    }
    this.plan.ravens.forEach((rv, i) => {
      this.room.set(homeOf(rv.idx), towerRavenAt(rv, t, this.far[i], reduced));
      // (its land's glint, lit as it gets there; the outrider's as it is lost short of it)
      const land = this.lands[i];
      if (land && (reduced || t >= rv.outAt + OUT_MS * (rv.idx < 0 ? TOWER_LOST_AT : 1))) this.room.light(land);
    });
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
