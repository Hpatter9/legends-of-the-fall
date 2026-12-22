// EIDOLON-RESTAGE (docs/notes/eidolon-restage.md): a restaged call on the page: its clock (the freeze, the wait for the strike's one tick,
// the skip, a fight the strike ended), its name, the HUD sent away and brought back, its sounds. The scene is `render/restageView.ts`'s,
// its beats and places `eidolonRestageRules.ts`'s. `eidolonCall.ts` starts it in place of today's call and passes the page's frames on.
// It never changes the battle: the page steps the one tick it waits for, as for any call.

import type { Container, Sprite } from 'pixi.js';
import type { Battle, BattleEvent } from './sim/battle';
import type { Eidolon } from './sim/eidolons';
import { strikeOverdue } from './eidolonRules';
import { fxUrl } from './eidolonWarmRules';
import { beatsOf, BLOW_SEEN_MS, EIDOLON_STYLE, RESTAGE, restageGeo, type EidolonStyle, type P, type RestageBeats, type RestageMode } from './eidolonRestageRules';
import { RestageScene, warmRestage, type RestageFoe, type Thrown } from './render/restageView';
import { scorchFrame, STAGED } from './eidolonStage';
import { groundDecal, groundFrames } from './render/groundSheet';
import { at as tileTop } from './render/iso';
import { tileAt } from './sim/board';
import { play } from './render/sound';
import { saverOn, settings } from './settings';
import { toolsOn } from './toolHooks';

/** The staging in force: the code's own (`EIDOLON_STYLE`), or the one a tool asks for (`window.__eidStage`), to film them side by side. */
export const eidolonStyle = (): EidolonStyle => (toolsOn() && (window as unknown as { __eidStage?: EidolonStyle }).__eidStage) || EIDOLON_STYLE;

/** The board's stage, and where the board's picture lies on the screen. */
export interface RestagePixi {
  stage: Container;
  world: Container;
}
export interface RestageOpts {
  e: Eidolon;
  b: Battle;
  mode: RestageMode;
  layer: HTMLElement;
  pixi: RestagePixi;
  figure: string;
  foes: readonly RestageFoe[];
  /** 1: the foes are to its right. */
  dir: 1 | -1;
  k: number;
  reduced: boolean;
  /** The ground the fire scorches (nearest first), and the layer of a tile's ground. */
  burnt: readonly { u: number; v: number }[];
  groundAt: (u: number, v: number) => Container | null | undefined;
  pose: (id: number, t: Thrown | null) => void;
  copy: (id: number) => Sprite | null;
}

const runUrl = (id: string): string => fxUrl(RESTAGE[id].run.strip);
/** Its pictures and shaders made ready while the heroes are placed. */
export const warmRestaged = (id: string, figure: string, pixi: RestagePixi): Promise<void> => warmRestage(figure, runUrl(id), pixi.stage);

/** The body's class while the scene has the screen: the HUD slides away by it (`eidolons.css`). */
const AWAY = 'eidAway';
const GONE = 'eidGone';
/** The body's class from the call's start until its HUD is back: the slides' own times. */
const SCENE = 'eidScene';
let scenes = 0;

export class RestagedCall {
  private t = 0;
  private now = 0;
  private stop = 0;
  private waited = 0;
  private releasing = false;
  private struckDone = false;
  private overAt: number | null = null;
  private rate = 1;
  private beats: RestageBeats;
  private scene: RestageScene;
  private name: HTMLElement;
  private attack: HTMLElement;
  private skipTip: HTMLElement;
  /** The call is over: the fight runs again (the scene's last flames burn on under it). */
  over = false;

  constructor(private o: RestageOpts) {
    const b = (this.beats = beatsOf(o.e.id, o.mode)!);
    const w = o.pixi.world;
    const from = { x: w.x, y: w.y, k: w.scale.x };
    const el = (tag: string, cls: string, text = ''): HTMLElement => {
      const d = document.createElement(tag);
      d.className = cls;
      d.textContent = text;
      return d;
    };
    this.name = el('div', 'erName');
    this.name.append(el('small', '', o.e.title.replace(/^the /, 'The ')), el('b', '', o.e.name));
    this.attack = el('div', 'erAttack', o.e.attack);
    o.layer.append(this.name, this.attack, (this.skipTip = el('small', 'erSkip', 'Tap to skip')));
    const felled = new Set<number>();
    this.felled = felled;
    this.scene = new RestageScene({
      id: o.e.id, stage: o.pixi.stage, figure: o.figure, run: runUrl(o.e.id),
      geo: restageGeo(o.e.id, o.foes.map((f) => f.at), o.dir, innerWidth, innerHeight), beats: b, foes: o.foes, glass: o.mode === 'glass', reduced: o.reduced, saver: saverOn(), k: o.k,
      numbers: settings().numbers, pose: o.pose, copy: o.copy, world: from, board: w, felled: (id) => felled.has(id),
      drift: () => ({ k: w.scale.x / from.k, x: w.x - (from.x * w.scale.x) / from.k, y: w.y - (from.y * w.scale.x) / from.k }),
      sound: (n) => this.sound(n),
    });
    scenes++;
    document.body.classList.add(SCENE);
    if (o.mode !== 'short') play('horn');
    else play('riseSummon');
  }
  private felled: Set<number>;

  private sound(n: string): void {
    if (n === 'glass') play('dash');
    else if (n === 'loom') play('shadowHum');
    else if (n === 'break') {
      play('frostShatter');
      play('boom');
    } else if (n === 'run') play('dash');
    else if (n === 'leap') play('windGust');
    else if (n === 'land') {
      play('earthRumble');
      if (this.o.mode !== 'short') play('wolfHowl');
    } else if (n === 'breath') play('crackle');
    else if (n === 'loose') play('fireWhoosh');
    else if (n === 'hit') {
      play('fireBoom');
      play('ultImpact');
    } else if (n === 'away') play('dash');
  }

  get holds(): boolean {
    return !this.over && !this.releasing;
  }
  get wantsTick(): boolean {
    return !this.over && this.releasing;
  }
  get element(): Eidolon['element'] {
    return this.o.e.element;
  }
  get clock(): number {
    return this.t;
  }
  get done(): boolean {
    return this.scene.done && !this.scorch.some((c) => !c.sp.destroyed);
  }

  /** The scorched ground, under every fighter: laid a few tiles a frame before the fire reaches it, burning on well after the call. */
  private scorch: { sp: Sprite; at: number }[] = [];
  private laid = 0;
  private stepScorch(): void {
    const b = this.beats;
    const look = STAGED[this.o.e.id];
    const frames = look && groundFrames(look.scorch);
    if (!frames || this.t < b.LOOSE) return;
    const n = this.o.burnt.length;
    for (let i = 0; i < 3 && this.laid < n && !this.over; i++, this.laid++) {
      const { u, v } = this.o.burnt[this.laid];
      const t = tileAt(this.o.b.board, u, v);
      const layer = this.o.groundAt(u, v);
      if (!t || !layer) continue;
      const sp = groundDecal(look.scorch, frames, layer, ...tileTop(u, v, t.h), (u * 7 + v * 13) % 2 === 1);
      sp.visible = false;
      this.scorch.push({ sp, at: b.HIT + (this.laid / Math.max(1, n)) * 420 });
    }
    for (const c of this.scorch) {
      if (c.sp.destroyed) continue;
      const age = this.t - c.at;
      const i = age < 0 ? -2 : scorchFrame(look, age * 0.42, this.o.reduced);
      if (i === -1) c.sp.destroy();
      else if ((c.sp.visible = i >= 0)) c.sp.texture = frames[i];
    }
  }

  /** The strike's tick has come: whom it struck, how hard, and who fell. */
  noteEvents(b: Battle, events: readonly BattleEvent[]): void {
    if (this.struckDone || !events.some((e) => e.kind === 'eidolon' && e.phase === 'call')) return;
    const hits = new Map<number, number>();
    for (const e of events) if (e.kind === 'hit' && e.eidolon) hits.set(e.to, (hits.get(e.to) ?? 0) + e.dmg);
    for (const u of b.units) if (hits.has(u.id) && !u.alive) this.felled.add(u.id);
    this.releasing = false;
    this.struckDone = true;
    this.stop = this.o.reduced ? 0 : this.beats.STOP;
    this.scene.struck(hits);
  }

  /** The strike ended the fight: the rest is played quicker, so the blow is seen whole and it is gone before the result is shown. One that
   *  has not struck never will: it goes. */
  fightOver(): void {
    if (this.over || this.overAt !== null) return;
    if (!this.struckDone) return this.end();
    this.overAt = 0;
    this.rate = Math.max(1, (this.beats.END - this.t) / (BLOW_SEEN_MS - this.stop));
  }
  /** How long the page's result waits for the blow to be seen (ms after the fight's end; 0 when no strike of this call ended it). */
  get blowWait(): number {
    return this.overAt !== null ? BLOW_SEEN_MS : 0;
  }

  skip(): void {
    if (this.over || this.t < 250) return;
    // (to the attack, already on its way; once it has struck, to the end)
    this.t = this.struckDone ? this.beats.END : Math.max(this.t, this.beats.LOOSE + 60);
  }

  frame(dt: number, free: boolean): void {
    const b = this.beats;
    const ms = Math.min(dt, 120);
    this.now += ms;
    let step = ms * this.rate;
    if (this.stop > 0) {
      this.stop -= ms;
      step = 0;
    } else if (!this.struckDone && !this.over && this.t + step >= b.HIT) {
      // (it stands on the blow until the fight's strike has come, and only so long: FREEZE-FIX)
      step = Math.max(0, b.HIT - this.t);
      this.releasing = true;
      if (free) this.waited += ms;
      if (strikeOverdue(this.waited) || this.o.b.phase !== 'fight') {
        console.warn(`the Eidolon's strike never came (${this.o.e.id}): the call plays on without it`);
        this.releasing = false;
        this.struckDone = true;
      }
    }
    this.t += step;
    if (this.overAt !== null) this.overAt += ms;
    const leaving = this.overAt === null ? 0 : Math.max(0, Math.min(1, (this.overAt - BLOW_SEEN_MS + 100) / 300));
    if (this.t >= b.END && !this.over) this.end();
    // (taken down already, the fight over: only its scorched ground is left to cool)
    if (!this.scene.done) this.scene.frame(this.t, this.now, leaving);
    this.stepScorch();
    if (leaving >= 1) this.scene.drop();
    if (this.over) return;
    // (once it is off the screen it is not drawn at all)
    document.body.classList.toggle(GONE, this.t > 420 && this.t < b.LIGHT + 100);
    document.body.classList.toggle(AWAY, this.t < b.LIGHT + 150);
    this.skipTip.classList.toggle('on', this.t > 250 && this.t < b.LIGHT);
    this.name.classList.toggle('on', this.t >= b.NAME && this.t < b.NAME_OFF);
    this.attack.classList.toggle('on', this.t >= b.HIT && this.t < b.AWAY && b.NAME < b.HIT);
  }

  /** The call is over: the HUD back, the words gone. */
  private end(): void {
    this.over = true;
    this.releasing = false;
    document.body.classList.remove(AWAY, GONE);
    if (this.ended) return;
    this.ended = true;
    const n = scenes;
    setTimeout(() => n === scenes && document.body.classList.remove(SCENE), 500);
  }
  private ended = false;
  drop(): void {
    this.end();
    this.scene.drop();
    for (const c of this.scorch) if (!c.sp.destroyed) c.sp.destroy();
    this.scorch = [];
  }
}

/** Which side of the foes it stands: away from the nearer edge of the sim's aim. */
export const sideOf = (apex: P | null, mid: P, W: number): 1 | -1 => ((apex ? apex.x < mid.x : mid.x >= W / 2) ? 1 : -1);
