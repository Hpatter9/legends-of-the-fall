import { bodyUp } from './render/bodySize';
import { landOf } from './sim/board';
// The Battle tab: the company scouts its current enemy army from a cliffside command post.
// All troop ranks, animation and atmosphere are decorative; they never step the battle.

import { walkArt } from './duchessDress';
import { drawDuchess } from './duchessArt';
import { SEVENTH } from './sim/seventh';
import { countDuchessTap, treatFoundToday } from './sim/duchessTaps';
import { saveMeta } from './sim/meta';
import { tok } from './render/tok';
import type { Meta } from './sim/meta';
import { menuAuraStep, heroRig, heroSheet, lookKey } from './render/awakenRig';
import { drawAura, drawAuraGlow } from './render/auraCanvas';
import { auraParts, type AuraPart } from './render/auraStyles';
import type { Army } from './sim/armies';
import { sheetInfo } from './render/sheets';
import { rearView } from './render/heroFacing';
import { canvasOf, ROWS, shrinkRig, type Small } from './render/smallRig';
import { loadUntilIn } from './render/loadImage';
import { onSettings, settings, saverOn } from './settings';
import { EMOTE_NAMES, EMOTES } from './tavern';
import { goatSheet } from './duchess';
import { lookLineDue, lookTold } from './sim/duchessDay';
import { goatSays } from './quips';
import { showQuip } from './quipView';
import {
  chewBob,
  drawDuchessCosmetic,
  drawHaystack,
  FRAME,
  goatFrame,
  hopLift,
  nearOf,
  newGoat,
  rollDailyTreat,
  stepGoat,
  tapNudgeGoat,
  type Goat,
} from './render/duchessRules';
import type { Camp } from './render/campSpots';
import { CAMP_PAINT, scoutCamp, overlookLayout, overlookCrew, overlookRanks, ROAD_PLATE } from './render/overlookLayout';
import { duchessGround, FLICK_REACH, litSide, RING, ringSpots, shadowOf, type RingSpot } from './render/fireRing';
import { CAMPFIRE, CAMPFIRE_SHADE } from './render/campfireData';
import { UNITS } from './sim/units';
import { AREA_NAMES } from './menuArt';
import overlookUrl from './art/camp/overlook.png';
import fireBaseUrl from './art/camp/campfire-base.webp';
import fireFlameUrl from './art/camp/campfire-flame.webp';
import fireShadeUrl from './art/camp/campfire-shade.webp';
import warCampUrl from './art/camp/camp-war.png';
import wildCampUrl from './art/camp/camp-wild.png';
import arcaneCampUrl from './art/camp/camp-arcane.png';
import bannerUrl from './art/castle/banner.png';
import { emberAt, flicker, hotSpots, motionPlan, puffAt, type MotionPlan } from './render/ambient';
import { LifePainter } from './render/ambientPaint';
import { SCENE_LIFE } from './render/ambientScenes';
import { FrameGate, sceneFps } from './coolRules';
import { idleFrameAt } from './render/calmIdleRules';

const ART: Record<string, string> = { overlook: overlookUrl, fireBase: fireBaseUrl, fireFlame: fireFlameUrl, fireShade: fireShadeUrl, war: warCampUrl, wild: wildCampUrl, arcane: arcaneCampUrl, banner: bannerUrl };
type Art = Record<string, HTMLImageElement>;
let art: Art | null = null;
let artLoading: Promise<Art> | null = null;
/** The camp's pictures, loaded and decoded (the page waits for them behind its loading screen, so the camp never opens empty). */
export const campArtReady = (): Promise<unknown> => loadArt();
function loadArt(): Promise<Art> {
  if (art) return Promise.resolve(art);
  if (artLoading) return artLoading;
  artLoading = (async () => {
    const got: Art = {};
    // (FIX-SPEED 2: a painting that fails, the line dropped, is asked for again; one failure used to leave the camp unpainted)
    await Promise.all(Object.entries(ART).map(async ([k, url]) => (got[k] = await loadUntilIn(url))));
    return (art = got);
  })().catch((error: unknown) => {
    artLoading = null;
    throw error;
  });
  return artLoading;
}

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = ''): HTMLElementTagNameMap[K] => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text) e.textContent = text;
  return e;
};
const rand = (a: number, b: number) => a + Math.random() * (b - a);

/** OVERLOOK-FIRE: a shrunk hero sheet drawn `k` times its size, frame by frame (smoothed, then its edge cut hard again, so it stays
 *  pixel art), for a hero nearer or farther round the fire. Its size as it is when `k` is about 1. */
function sizeSmall(small: Small, k: number): Small {
  if (Math.abs(k - 1) < 0.02) return small;
  const fw = Math.round(small.fw * k);
  const fh = Math.round(small.fh * k);
  const cols = Math.round(small.c.width / small.fw);
  const rows = Math.round(small.c.height / small.fh);
  const c = canvasOf(fw * cols, fh * rows);
  const g = c.getContext('2d', { willReadFrequently: true })!;
  g.imageSmoothingEnabled = true;
  g.imageSmoothingQuality = 'high';
  for (let r = 0; r < rows; r++) for (let i = 0; i < cols; i++) g.drawImage(small.c, i * small.fw, r * small.fh, small.fw, small.fh, i * fw, r * fh, fw, fh);
  const px = g.getImageData(0, 0, c.width, c.height);
  for (let p = 3; p < px.data.length; p += 4) px.data[p] = px.data[p] >= 110 ? 255 : 0;
  g.putImageData(px, 0, 0);
  return { ...small, c, fw, fh, figure: Math.round(small.figure * k) };
}

/** OVERLOOK-FIRE: a hero stands at their place round the fire, idling, now and then saying something or swinging their weapon (the
 *  wandering of CLIFF-ROAM ended when the party gathered round the fire). */
type Mood = 'idle' | 'flourish';

interface Actor {
  kind: string;
  /** Its place round the fire (`fireRing.ts`): where its feet are, which way it faces, whether we see its face or its back, its size. */
  spot: RingSpot;
  small: Small;
  /** The look the shrink was cut from (a new form re-cuts it), and the view and size it was cut for. */
  cut: string;
  form: string;
  /** Where its feet are (scene pixels; `y` is also what it sorts by). */
  x: number;
  y: number;
  face: 1 | -1;
  mood: Mood;
  at: number;
  clock: number;
  clip: string;
  /** Its frames as a soft shadow, and as the firelight on its fire-facing side, made once a frame of its sheet is first shown. */
  shades: Map<string, { c: HTMLCanvasElement; foot: number }>;
  rims: Map<string, HTMLCanvasElement>;
  emote: { name: string; until: number } | null;
  phase: number;
  /** Its awakened step, and the parts of its class's aura (none below the first step). */
  step: number;
  aura: readonly AuraPart[];
}

/** The army being scouted: the active run's army, otherwise the next unbeaten army. */
export interface CampArmy {
  army: Army;
  /** The boss's name and its sheet. */
  boss: string;
  sheet: string;
}

export class CampScene {
  readonly root = el('div', 'cpWrap');
  /** Earned chests rest by the supplies at the left of the ledge. */
  readonly stashMount = el('div', 'cpStash');
  /** The Daily board's plaque below the company and the distant landmark. */
  readonly dailySlot = el('div', 'cpSlot cpDailySlot');
  /** The Nemesis War's Dark Council (`nemesisView.ts`): above the Daily, once the War is open. */
  readonly councilSlot = el('div', 'cpSlot cpCouncilSlot');
  /** ALIVE: the painting's own life: its clouds, lake, river and falls, its pines and banners, its lights and birds (`ambientPaint.ts`). */
  private life = new LifePainter(SCENE_LIFE.overlook, true);
  /** LONG-ROAD: the Long Road's signpost, a piece of its own on the Overlook's left (`home.ts` fills it). */
  readonly roadSlot = el('div', 'cpSlot cpRoadSlot');
  private heading = el('div', 'cpHeading');
  private armyRigs = new Map<string, Small>();
  private bossRig: Small | null = null;
  private crew: string[] = [];
  private ranks: ReturnType<typeof overlookRanks> = [];
  /** The army's brass plaque doubles as the war council's party button. */
  private plate = el('button', 'cpPlate');
  private canvas = el('canvas', 'cpRoom');
  private ctx = this.canvas.getContext('2d')!;
  private camp: Camp | null = null;
  /** Css pixels per scene pixel: a whole number of device pixels each (`k`) over the device pixel ratio, so it stays crisp. */
  private unit = 1;
  /** The page's width as `fit` last measured it (MENU-GLITCH: `at` reads this, not the layout, so a redraw forces no reflow). */
  private boxW = 0;
  private back: HTMLCanvasElement | null = null;
  /** OVERLOOK-FIRE: the dusk over the ledge with the fire's pool of light lifted out of it, the pool's warm light on the ground, and
   *  the glow in the air round the flame (made as the scene is laid out; a frame only draws them, the light ones flickering). */
  private dusk: HTMLCanvasElement | null = null;
  private pool: HTMLCanvasElement | null = null;
  private halo: HTMLCanvasElement | null = null;
  /** A soft puff of the fire's smoke (drawn at each puff's size), and a spark's warm glow. */
  private puff: HTMLCanvasElement | null = null;
  private spark: HTMLCanvasElement | null = null;
  /** How bright the fire was at the last frame drawn (the shots tool picks two moments by it). */
  flickNow = 1;
  /** A frame's work canvas for the heroes' shadows and rims (one, reused). */
  private work = canvasOf(1, 1);
  private actors = new Map<string, Actor>();
  private party: string[] = [];
  private meta: Meta | null = null;
  private next: CampArmy | null = null;
  private raf = 0;
  private last = 0;
  private now = 0;
  private running = false;
  private reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  private saver = saverOn();
  private gate = new FrameGate();
  private down: { x: number; y: number; t: number } | null = null;
  private watch: ResizeObserver;
  private bubbles = new Map<string, HTMLCanvasElement>();
  /** Duchess, who wanders the camp, nibbles at the heroes and hops when tapped (`render/duchessRules.ts`). */
  private goat: Goat | null = null;
  private goatArt: HTMLImageElement | null = null;
  private goatWas = '';

  constructor(
    private onPick: (kind: string) => void,
    private onParty: () => void,
  ) {
    this.plate.addEventListener('click', () => this.onParty());
    // (camp-declutter: the heading is its name alone; the small eyebrow and the strapline are gone)
    this.heading.append(el('h2', '', 'Battle Overlook'));
    this.canvas.setAttribute('role', 'img');
    this.canvas.setAttribute('aria-label', 'Your company on a cliff overlooking the enemy army.');
    // (CLIFF-ROAM: Hester's Stall, and the front ground drawn over it, left the ledge for the tavern; one canvas holds the whole scene again)
    this.root.append(this.canvas, this.stashMount, this.dailySlot, this.councilSlot, this.roadSlot, this.plate, this.heading);
    this.ctx.imageSmoothingEnabled = false;
    onSettings(() => (this.saver = saverOn()));
    window.matchMedia('(prefers-reduced-motion: reduce)').addEventListener?.('change', (e) => (this.reduced = e.matches));
    this.canvas.addEventListener('pointerdown', (e) => (this.down = { x: e.clientX, y: e.clientY, t: performance.now() }));
    this.canvas.addEventListener('pointercancel', () => (this.down = null));
    this.canvas.addEventListener('pointerup', (e) => {
      const d = this.down;
      this.down = null;
      if (d && Math.hypot(e.clientX - d.x, e.clientY - d.y) < 14 && performance.now() - d.t < 700) this.tap(e);
    });
    // (FIRST-HOUR-4: the pieces over the picture are kept out of sight until they are laid on it: on a slow phone the first look at the camp
    //  had the Daily, the chests and the plate heaped in its corner, with the tour's mark already up)
    this.root.classList.add('campWait');
    this.watch = new ResizeObserver(() => this.fit());
    this.watch.observe(this.root);
    document.addEventListener('visibilitychange', () => (document.hidden ? this.halt() : this.running && this.start()));
  }

  /** Refresh the party and enemy ranks without restarting actors already on the ledge. */
  update(meta: Meta, party: string[], next: CampArmy | null): void {
    this.meta = meta;
    this.party = party;
    for (const k of [...this.actors.keys()]) if (!party.includes(k)) this.actors.delete(k);
    const changed = next?.army.id !== this.next?.army.id || next?.boss !== this.next?.boss;
    this.next = next;
    if (art && this.camp) {
      this.dress(meta);
      if (changed || !this.bossRig) {
        this.prepareArmy();
        // (MENU-GLITCH: the canvas keeps its last picture while the camp is stopped, so a new army is painted at once: the camp never
        //  shows the old army's land for a frame as the home screen comes back)
        this.draw();
      }
      this.layPlate();
    }
  }

  /** Make an actor for each party member (once the pictures are ready) at its place round the fire, and re-cut a sheet that has
   *  changed form, view or size. OVERLOOK-FIRE: the places are the ring's for the party's size (`fireRing.ts`), the leader's first. */
  private dress(meta: Meta): void {
    const camp = this.camp!;
    const spots = ringSpots(this.party.length, camp.w, camp.h);
    this.party.forEach((kind, i) => {
      const sheet = lookKey(meta, kind);
      const rig = heroRig(meta, kind);
      const spot = spots[i];
      if (!rig || !spot) return;
      const step = menuAuraStep(meta, kind);
      const aura = auraParts(kind, step, this.saver);
      const form = `${sheet}|${spot.view}|${spot.scale.toFixed(3)}`;
      const a = this.actors.get(kind);
      if (a) {
        a.step = step;
        a.aura = aura;
        // (a hero takes its place round the fire for the party as it is now: a new order, size or layout puts them on the new spots)
        [a.spot, a.x, a.y, a.face] = [spot, spot.x, spot.y, spot.face];
        if (a.form !== form) {
          a.small = this.cutHero(meta, kind, rig, spot);
          [a.cut, a.form] = [sheet, form];
          a.shades.clear();
          a.rims.clear();
        }
        return;
      }
      this.actors.set(kind, {
        kind,
        spot,
        small: this.cutHero(meta, kind, rig, spot),
        cut: sheet,
        form,
        x: spot.x,
        y: spot.y,
        face: spot.face,
        mood: 'idle',
        at: this.now + rand(2500, 6000) + i * 400,
        clock: rand(0, 4000),
        clip: 'idle',
        emote: null,
        phase: rand(0, 6),
        step,
        aura,
        shades: new Map(),
        rims: new Map(),
      });
    });
  }

  /** A hero's sheet shrunk to the camp's size, from behind when it stands in front of the fire (its view from behind where it has one;
   *  its own side view where not), and drawn a little bigger or smaller by its depth in the ring. */
  private cutHero(meta: Meta, kind: string, rig: NonNullable<ReturnType<typeof heroRig>>, spot: RingSpot): Small {
    const rear = spot.view === 'back' ? sheetInfo(rearView(heroSheet(meta, kind))) : null;
    return sizeSmall(shrinkRig(rear ?? rig, Math.round(46 * bodyUp(kind))), spot.scale);
  }

  /** Start drawing (the tab is showing). */
  start(): void {
    this.running = true;
    if (this.raf || document.hidden) return;
    void loadArt().then(() => {
      if (!this.running || this.raf) return;
      this.fit();
      this.last = performance.now();
      this.raf = requestAnimationFrame((t) => this.frame(t));
    });
  }

  /** Paint one still picture without starting the loop (MENU-GLITCH: the page has its picture before it ever slides into view). */
  paintOnce(): void {
    if (this.raf || document.hidden) return;
    void loadArt().then(() => {
      if (this.raf) return;
      this.fit();
      this.draw();
    });
  }

  stop(): void {
    this.running = false;
    this.halt();
  }

  private halt(): void {
    cancelAnimationFrame(this.raf);
    this.raf = 0;
  }

  // ---- layout and the parts that never change ----

  private fit(): void {
    const bw = this.root.clientWidth;
    const bh = this.root.clientHeight;
    if (!bw || !bh || !art) return;
    const widthWas = this.boxW;
    this.boxW = bw;
    // (a scene pixel is `k` device pixels, about a css pixel: the canvas holds the scene one to one and the page stretches it by whole device pixels)
    const dpr = window.devicePixelRatio || 1;
    const k = Math.max(1, Math.round(dpr));
    this.unit = k / dpr;
    const w = Math.ceil((bw * dpr) / k);
    const h = Math.ceil((bh * dpr) / k);
    if (this.camp && this.camp.w === w && this.camp.h === h && this.back) {
      // (the page's width can change by less than a scene pixel: the pieces over the canvas follow it)
      if (bw !== widthWas) this.layOut();
      return;
    }
    const camp = overlookLayout(w, h);
    this.camp = camp;
    this.ranks = overlookRanks(w, h);
    this.canvas.width = w;
    this.canvas.height = h;
    this.canvas.style.width = `${w * this.unit}px`;
    this.canvas.style.height = `${h * this.unit}px`;
    this.canvas.style.left = `${(bw - w * this.unit) / 2}px`;
    this.ctx.imageSmoothingEnabled = false;
    this.paintBack(art, camp);
    this.paintLight(camp);
    if (this.meta) {
      this.dress(this.meta);
      if (this.next) this.prepareArmy();
    }
    this.layOut();
  }

  /** Where a scene pixel is on the page. */
  private at(x: number, y: number): { left: string; top: string } {
    const ox = ((this.boxW || this.root.clientWidth) - this.camp!.w * this.unit) / 2;
    return { left: `${ox + x * this.unit}px`, top: `${y * this.unit}px` };
  }

  /** The DOM pieces over the canvas sit at scene positions turned to css pixels. */
  private layOut(): void {
    const camp = this.camp!;
    const u = this.unit;
    const box = (e: HTMLElement, r: { x: number; y: number; w: number; h: number }) => Object.assign(e.style, this.at(r.x, r.y), { width: `${r.w * u}px`, height: `${r.h * u}px` });
    box(this.stashMount, camp.stash);
    box(this.dailySlot, camp.places.daily.box);
    // (the Dark Council stands over the Daily, the same size, a little gap between)
    const d = camp.places.daily.box;
    // (the army's plate keeps the Daily's left clear; TRIAL-GONE: the Council stands where the Weekly Trial stood)
    box(this.councilSlot, { ...d, y: d.y - d.h - 14 });
    if (camp.places.road) box(this.roadSlot, camp.places.road.box);
    this.roadSlot.style.setProperty('--plateH', `${ROAD_PLATE}px`);
    for (const e of [this.dailySlot]) e.style.setProperty('--plateH', '44px');
    this.layPlate();
    this.root.classList.remove('campWait');
  }

  /** Whether the camp's picture and pieces are laid, so there is something to point at. */
  get laid(): boolean {
    return !this.root.classList.contains('campWait');
  }

  private layPlate(): void {
    const camp = this.camp;
    if (!camp) return;
    const n = this.next;
    this.plate.hidden = !n;
    if (!n) return;
    // (MENU-GLITCH: written only when it reads differently, so a home refresh leaves the plate as it is)
    const line = `${scoutCamp(n.army.id).name} · ${n.boss}`;
    if (this.plate.dataset.key !== `${n.army.name}|${line}`) {
      this.plate.dataset.key = `${n.army.name}|${line}`;
      // (BATTLE-PICK-FIX: the camp and its lord each kept whole, so a line too long for the plate wraps at the dot between them)
      const small = el('small');
      small.append(el('span', 'cpWhole', scoutCamp(n.army.id).name), ' · ', el('span', 'cpWhole', n.boss));
      this.plate.replaceChildren(el('span', 'cpEyebrow', 'THE ENEMY BELOW'), el('b', '', n.army.name), small);
    }
    this.root.dataset.army = n.army.id;
    this.root.dataset.area = n.army.area;
    this.canvas.setAttribute('aria-label', `Your company on a cliff above ${n.army.name}, led by ${n.boss}, in ${AREA_NAMES[landOf(n.army.area)]}.`);
    this.plate.setAttribute('aria-label', `War council: ${n.army.name}, led by ${n.boss}. Opens your party.`);
    // (the owner's call: the plate sits low in the scene, in the clear ground above the bottom bar, rather than just under the party:
    //  never higher than the table's own spot, and 10 px above the scene's foot)
    const spot = this.at(camp.table.x, camp.table.y + 1);
    // (FIX-UI: with a quest followed and a run to carry on, the bar is tall and the scene short, and the plate covered the two heroes in
    // front of the fire: it gives up its last line, then its eyebrow, until it stands clear of their feet)
    const feet = Math.max(0, ...ringSpots(this.party.length, camp.w, camp.h).map((s) => parseFloat(this.at(s.x, s.y).top)));
    const roomFor = (): number => this.root.clientHeight - (this.plate.offsetHeight || 60) - 10;
    this.plate.classList.remove('cpShort', 'cpShorter');
    if (roomFor() < feet) this.plate.classList.add('cpShort');
    if (roomFor() < feet) this.plate.classList.add('cpShorter');
    const room = roomFor();
    Object.assign(this.plate.style, { left: spot.left, top: `${Math.max(parseFloat(spot.top), room)}px` });
  }

  /** The shared cliff and horizon surround a different painted base for each army. */
  private paintBack(a: Art, camp: Camp): void {
    const c = canvasOf(camp.w, camp.h);
    const g = c.getContext('2d')!;
    g.imageSmoothingEnabled = false;
    g.drawImage(a.overlook, 0, 0, camp.w, camp.h);
    const plan = scoutCamp(this.next?.army.id ?? 'orcs');
    const atlas = a[plan.atlas];
    const patch = canvasOf(camp.w, Math.round(camp.h * CAMP_PAINT.h));
    const pg = patch.getContext('2d')!;
    pg.imageSmoothingEnabled = false;
    const panelH = atlas.height / 3;
    pg.drawImage(atlas, 0, plan.row * panelH, atlas.width, panelH, 0, 0, patch.width, patch.height);
    // Feather into the valley mist, keeping the foreground banners and cliff intact.
    pg.globalCompositeOperation = 'destination-in';
    const vertical = pg.createLinearGradient(0, 0, 0, patch.height);
    for (const [at, alpha] of [[0, 0], [0.12, 1], [0.82, 1], [1, 0]]) vertical.addColorStop(at, `rgba(0,0,0,${alpha})`);
    pg.fillStyle = vertical;
    pg.fillRect(0, 0, patch.width, patch.height);
    const horizontal = pg.createLinearGradient(0, 0, patch.width, 0);
    for (const [at, alpha] of [[0, 0], [0.12, 1], [0.88, 1], [1, 0]]) horizontal.addColorStop(at, `rgba(0,0,0,${alpha})`);
    pg.fillStyle = horizontal;
    pg.fillRect(0, 0, patch.width, patch.height);
    g.drawImage(patch, 0, Math.round(camp.h * CAMP_PAINT.y));
    this.root.dataset.camp = `${plan.atlas}:${plan.row}`;
    this.back = c;
    // (ALIVE: the enemy camp's own fires are found in its picture, where it lies in the scene, to flicker and smoke)
    const top = Math.round(camp.h * CAMP_PAINT.y);
    const found = hotSpots(g.getImageData(0, top, camp.w, patch.height).data, camp.w, patch.height, { cell: 6, least: 2, most: 10 }).map(({ at, n }) => ({
      at: [at[0], CAMP_PAINT.y + at[1] * CAMP_PAINT.h] as const,
      n,
    }));
    this.life.layout(c, camp.w, camp.h, { x: 0, y: 0, w: camp.w, h: camp.h }, found);
  }

  /** How the scene's life plays now (held still under reduced motion; half as busy on a battery saver). */
  private plan(): MotionPlan {
    return motionPlan({ reduced: this.reduced, saver: this.saver, hidden: false });
  }

  /** Cache small sheets once per army; never resize/read sprite pixels in a frame. */
  private prepareArmy(): void {
    this.armyRigs.clear();
    if (this.camp) {
      this.ranks = overlookRanks(this.camp.w, this.camp.h, this.next?.army.id);
      if (art) this.paintBack(art, this.camp);
    }
    this.crew = this.next ? overlookCrew(this.next.army) : [];
    if (!this.crew.length && this.next) this.crew = [this.next.army.waves[0].foes[0]];
    for (const kind of this.crew) {
      const rig = sheetInfo(UNITS[kind].sheet);
      if (rig) this.armyRigs.set(kind, this.litRig(shrinkRig(rig, 24)));
    }
    const boss = this.next && sheetInfo(this.next.sheet);
    this.bossRig = boss ? this.litRig(shrinkRig(boss, 32)) : null;
  }

  /** Distant figures catch the sunset so they remain legible against detailed ground. */
  private litRig(rig: Small): Small {
    const c = canvasOf(rig.c.width, rig.c.height);
    const g = c.getContext('2d')!;
    g.filter = 'brightness(1.15) saturate(1.1)';
    g.drawImage(rig.c, 0, 0);
    return { ...rig, c };
  }

  private army(g: CanvasRenderingContext2D, camp: Camp): void {
    const draw = (rig: Small, x: number, y: number, size: number, phase: number) => {
      const scale = size / rig.figure;
      const w = Math.round(rig.fw * scale);
      const h = Math.round(rig.fh * scale);
      const frame = this.reduced ? 0 : Math.floor(this.now / 220 + phase) % (rig.counts.idle || 1);
      g.fillStyle = 'rgba(8, 16, 20, 0.45)';
      g.fillRect(x - size / 3, y - 1, size * 0.66, 2);
      g.drawImage(rig.c, frame * rig.fw, 0, rig.fw, rig.fh, Math.round(x - w / 2), y - h, w, h);
    };
    const [bx, by] = scoutCamp(this.next?.army.id ?? 'orcs').boss;
    for (const [i, rank] of this.ranks.entries()) {
      const rig = this.armyRigs.get(this.crew[rank.kind % this.crew.length]);
      if (rig) draw(rig, rank.x, rank.y, rank.size, i * 1.7);
    }
    if (this.bossRig) draw(this.bossRig, Math.round(camp.w * bx), Math.round(camp.h * (CAMP_PAINT.y + by * CAMP_PAINT.h)), 17, 0);
  }

  /** Low mist moves continuously; reduced motion keeps an identical still frame. */
  private mist(g: CanvasRenderingContext2D, camp: Camp): void {
    const drift = this.reduced ? 0 : this.now / 45000;
    const area = this.next?.army.area;
    const tint: Partial<Record<NonNullable<typeof area>, string>> = {
      snow: '#9cd4ee', graveyard: '#5c67b0', dungeon: '#77649a',
      forest: '#5a9569', swamp: '#76965c', volcano: '#c45c38',
      forge: '#cd843e', desert: '#d4b276', crystal: '#8c7ac9', shrine: '#9e75bb',
    };
    if (area && tint[area]) {
      g.save();
      g.globalAlpha = 0.17;
      g.fillStyle = tint[area]!;
      g.fillRect(0, 0, camp.w, Math.round(camp.h * 0.64));
      g.restore();
    }
    for (let i = 0; i < 3; i++) {
      const x = camp.w * (0.15 + i * 0.35 + Math.sin(drift + i) * 0.08);
      const y = camp.h * (0.44 + i * 0.07);
      const fog = g.createRadialGradient(x, y, 0, x, y, camp.w * 0.36);
      fog.addColorStop(0, 'rgba(178, 204, 211, 0.12)');
      fog.addColorStop(1, 'rgba(178, 204, 211, 0)');
      g.fillStyle = fog;
      g.fillRect(0, y - 14, camp.w, 28);
    }
    if (area === 'snow' || area === 'volcano' || area === 'forge') {
      const snow = area === 'snow';
      g.fillStyle = snow ? 'rgba(229, 243, 248, 0.65)' : 'rgba(241, 167, 84, 0.65)';
      for (let i = 0; i < 24; i++) {
        const travel = this.reduced ? 0 : this.now / (snow ? 110 : -150);
        const x = (i * 67 + Math.round(Math.sin(drift + i) * 9)) % camp.w;
        const span = Math.round(camp.h * 0.58);
        const y = ((i * 43 + travel) % span + span) % span + camp.h * 0.08;
        g.fillRect(x, Math.round(y), snow && i % 4 === 0 ? 2 : 1, 1);
      }
    }
  }

  /** OVERLOOK-FIRE: the fire's light, made once for the layout. The dusk is a cool dark over the ledge (fading in below the valley),
   *  with the fire's reach cut out of it, so the ground round the fire stands lit out of the gloom (LAND-IDENTITY's dark layer with
   *  its pools of light); the pool is the warm light thrown on the ground round the fire, and the halo the glow in the air round the
   *  flame, both drawn additively and flickering (ALIVE). */
  private paintLight(camp: Camp): void {
    const f = camp.fire;
    const reach = Math.round(Math.max(170, camp.w * 0.48));
    const dusk = canvasOf(camp.w, camp.h);
    const d = dusk.getContext('2d')!;
    const top = Math.round(camp.h * 0.56);
    const fall = d.createLinearGradient(0, top, 0, camp.h);
    fall.addColorStop(0, 'rgba(10, 12, 32, 0)');
    fall.addColorStop(0.35, 'rgba(10, 12, 32, 0.34)');
    fall.addColorStop(1, 'rgba(8, 9, 24, 0.5)');
    d.fillStyle = fall;
    d.fillRect(0, top, camp.w, camp.h - top);
    const hole = (r: number, squash: number, al: number) => {
      d.save();
      d.globalCompositeOperation = 'destination-out';
      d.translate(f.x, f.y - 6);
      d.scale(1, squash);
      const rg = d.createRadialGradient(0, 0, 0, 0, 0, r);
      rg.addColorStop(0, `rgba(0, 0, 0, ${al})`);
      rg.addColorStop(0.55, `rgba(0, 0, 0, ${al * 0.6})`);
      rg.addColorStop(1, 'rgba(0, 0, 0, 0)');
      d.fillStyle = rg;
      d.fillRect(-r, -r, r * 2, r * 2);
      d.restore();
    };
    hole(reach, 0.62, 1);
    this.dusk = dusk;
    const pool = canvasOf(reach * 2, reach * 2);
    const p = pool.getContext('2d')!;
    const pr = p.createRadialGradient(reach, reach, 0, reach, reach, reach);
    pr.addColorStop(0, 'rgba(255, 180, 84, 0.85)');
    pr.addColorStop(0.45, 'rgba(255, 150, 58, 0.55)');
    pr.addColorStop(0.75, 'rgba(255, 120, 40, 0.2)');
    pr.addColorStop(1, 'rgba(255, 100, 30, 0)');
    p.fillStyle = pr;
    p.fillRect(0, 0, reach * 2, reach * 2);
    this.pool = pool;
    const hr = 64;
    const halo = canvasOf(hr * 2, hr * 2);
    const hg = halo.getContext('2d')!;
    const hh = hg.createRadialGradient(hr, hr, 0, hr, hr, hr);
    hh.addColorStop(0, 'rgba(255, 190, 90, 0.5)');
    hh.addColorStop(0.4, 'rgba(255, 130, 40, 0.18)');
    hh.addColorStop(1, 'rgba(255, 110, 30, 0)');
    hg.fillStyle = hh;
    hg.fillRect(0, 0, hr * 2, hr * 2);
    this.halo = halo;
    const puff = canvasOf(32, 32);
    const pg = puff.getContext('2d')!;
    const pp = pg.createRadialGradient(16, 16, 0, 16, 16, 16);
    pp.addColorStop(0, 'rgba(128, 138, 160, 1)');
    pp.addColorStop(0.5, 'rgba(112, 122, 146, 0.5)');
    pp.addColorStop(1, 'rgba(100, 110, 136, 0)');
    pg.fillStyle = pp;
    pg.fillRect(0, 0, 32, 32);
    this.puff = puff;
    // (a spark's glow, and the warm light on the smoke's foot)
    const spark = canvasOf(16, 16);
    const sg = spark.getContext('2d')!;
    const sp = sg.createRadialGradient(8, 8, 0, 8, 8, 8);
    sp.addColorStop(0, 'rgba(255, 200, 110, 1)');
    sp.addColorStop(0.4, 'rgba(255, 130, 40, 0.45)');
    sp.addColorStop(1, 'rgba(255, 100, 30, 0)');
    sg.fillStyle = sp;
    sg.fillRect(0, 0, 16, 16);
    this.spark = spark;
  }

  // ---- behaviour ----

  /** An idle hero, when their time comes, says something or (now and then) swings their weapon; mostly they just stand and watch the
   *  fire. OVERLOOK-FIRE: they no longer stroll or turn away, so the ring round the fire holds. */
  private think(a: Actor, now: number): void {
    if (a.mood !== 'idle' || now < a.at) return;
    const roll = Math.random();
    a.at = now + rand(3000, 8000);
    if (roll < 0.55) return;
    if (roll < 0.88) a.emote = { name: EMOTE_NAMES[Math.floor(Math.random() * EMOTE_NAMES.length)], until: now + rand(1800, 3000) };
    else {
      a.mood = 'flourish';
      a.clip = 'attack';
      a.clock = 0;
    }
  }

  private step(a: Actor, dt: number, now: number): void {
    a.clock += dt;
    if (a.mood === 'flourish' && a.clock >= (a.small.counts.attack ?? 1) * 110) {
      a.mood = 'idle';
      a.clip = 'idle';
      a.at = now + rand(3000, 8000);
    }
    if (a.emote && now >= a.emote.until) a.emote = null;
  }

  private frame(t: number): void {
    this.raf = requestAnimationFrame((n) => this.frame(n));
    // (COOL-RUN: never the screen's rate; OVERLOOK-FIRE: nothing walks here, so 30 frames a second, 20 on the battery saver: `coolRules.ts`)
    if (!this.gate.pass(t, sceneFps(this.saver))) return;
    const dt = Math.min(100, t - this.last);
    this.last = t;
    this.now += dt;
    for (const a of this.actors.values()) {
      if (!this.reduced) {
        this.think(a, this.now);
        this.step(a, dt, this.now);
      }
    }
    this.stepGoat(dt);
    this.draw();
  }

  /** Where Duchess's ground is: OVERLOOK-FIRE, a strip on the left of the ledge beside the ring, where the old fire was (`fireRing.ts`). */
  private goatGround(camp: Camp): { y: number; min: number; max: number } {
    return duchessGround(camp.w, camp.h);
  }

  private stepGoat(dt: number): void {
    const camp = this.camp;
    if (!camp) return;
    if (!this.goatArt) {
      void goatSheet().then((im) => (this.goatArt = im));
      return;
    }
    const ground = this.goatGround(camp);
    const hayX = ground.min + 8;
    this.goat ??= { ...newGoat(ground.min, this.now), face: 1 };
    this.goat.x = Math.max(ground.min, Math.min(ground.max, this.goat.x));
    // Duchess occasionally nests on the haystack
    if (this.goat.mode !== 'nest' && this.goat.mode !== 'hop' && this.goat.mode !== 'come' && Math.random() < 0.003) {
      this.goat.mode = 'nest';
      this.goat.x = hayX;
      this.goat.at = this.now + 12000;
    }
    // (heroes' feet along her strip: she may go and nibble one; only those standing near her line, not across the fire)
    const friends = [...this.actors.values()].filter((a) => Math.abs(a.y - ground.y) < 22).map((a) => a.x);
    stepGoat(this.goat, dt, this.now, { min: ground.min, max: ground.max, friends }, Math.random, this.reduced);
    this.tellLook(ground.y);
    // (a nibble starts: now and then she says so)
    if (this.goat.mode === 'nibble' && this.goatWas !== 'nibble') this.goatSpeak('nibble');
    this.goatWas = this.goat.mode;
  }

  /** DUCHESS-EIDOLON: the first time she is seen in a new look, one line is said of it over her, once (`duchessDay.ts`). It waits its turn: tried now and then until the
   *  bubble is truly up, and only then is it told. */
  private lookTry = 4000;
  private tellLook(foot: number): void {
    const line = this.meta && this.goat && this.now > this.lookTry && this.canvas.offsetParent ? lookLineDue(this.meta) : undefined;
    if (!line) return;
    this.lookTry = this.now + 2500;
    const box = this.canvas.getBoundingClientRect();
    if (!showQuip({ x: box.left + this.goat!.x * this.unit, y: box.top + (foot - 34) * this.unit }, line, { goat: true, hold: 6500 })) return;
    lookTold(this.meta!);
    saveMeta(this.meta!);
  }

  /** Duchess's bubble, over her head. */
  private goatSpeak(kind: 'tap' | 'nibble'): void {
    const camp = this.camp;
    const goat = this.goat;
    if (!camp || !goat) return;
    const box = this.canvas.getBoundingClientRect();
    const g = this.goatGround(camp);
    goatSays(kind, { x: box.left + goat.x * this.unit, y: box.top + (g.y - 34) * this.unit });
  }

  // ---- drawing ----

  private draw(): void {
    const g = this.ctx;
    const camp = this.camp;
    const a = art;
    if (!a || !camp || !this.back) return;
    g.globalAlpha = 1;
    g.globalCompositeOperation = 'source-over';
    g.drawImage(this.back, 0, 0);
    const plan = this.plan();
    const t = this.now / 1000;
    // (OVERLOOK-FIRE: how bright the fire is now, around 1: the pool, the halo, the rims and the shadows all follow it; steady when still.
    //  The pool's size and the shadows' length swing wider than the light itself (`FLICK_REACH`), so the flicker is seen on the ground)
    const flick = plan.run ? flicker(t, 3, 'fire') : 1;
    const reach = 1 + (flick - 1) * FLICK_REACH;
    this.flickNow = flick;
    this.life.regions(g, t, plan);
    this.army(g, camp);
    this.mist(g, camp);
    this.life.smoke(g, t, plan);
    // (the fire's warm pool of light on the ground, growing and shrinking a little as the flame stands taller and sinks)
    if (this.pool) {
      const r = (this.pool.width / 2) * (1 + (reach - 1) * 0.35);
      g.globalCompositeOperation = 'lighter';
      g.globalAlpha = Math.min(1, 0.95 * reach);
      g.drawImage(this.pool, camp.fire.x - r, camp.fire.y - 6 - r * 0.6, r * 2, r * 2 * 0.6);
      g.globalCompositeOperation = 'source-over';
      g.globalAlpha = 1;
    }
    // (the shadows the fire's stones throw on it, rendered with the fire, then each hero's long soft shadow, away from the fire)
    g.globalAlpha = Math.min(1, 0.55 * (2 - reach));
    g.drawImage(a.fireShade, Math.round(camp.fire.x - CAMPFIRE_SHADE.groundX), Math.round(camp.fire.y - CAMPFIRE_SHADE.groundY));
    g.globalAlpha = 1;
    for (const actor of this.actors.values()) this.shadow(g, actor, camp, reach, t, plan.run);
    const list: { depth: number; paint: (c: CanvasRenderingContext2D) => void }[] = [];
    list.push({ depth: camp.fire.y, paint: (c) => this.fire(c, camp, t, plan.run) });
    // (the heroes, the fire and Duchess sorted by where their feet are, so the ones behind the fire are drawn before it)
    for (const actor of this.actors.values()) list.push({ depth: actor.y, paint: (c) => this.hero(c, actor, camp, flick) });
    if (this.goat && this.goatArt) list.push({ depth: this.goatGround(camp).y, paint: (c) => this.duchess(c, camp) });
    list.sort((p, q) => p.depth - q.depth);
    for (const e of list) e.paint(g);
    // (the dusk over the ledge and all on it, the fire's reach lifted out of it)
    if (this.dusk) g.drawImage(this.dusk, 0, 0);
    if (this.halo) {
      // (the glow in the air over the flame, kept off the fire itself so its colours stay deep)
      const r = this.halo.width / 2;
      g.globalCompositeOperation = 'lighter';
      g.globalAlpha = 0.4 * flick;
      g.drawImage(this.halo, camp.fire.x - r, camp.fire.y - 70 - r);
    }
    g.globalCompositeOperation = 'source-over';
    g.globalAlpha = 1;
    this.fireAir(g, camp, t, plan);
    this.life.lights(g, t, plan);
    g.globalCompositeOperation = 'source-over';
    g.globalAlpha = 1;
    // (the emote bubbles stay clear of the dusk)
    for (const actor of this.actors.values()) if (actor.emote) this.bubble(g, actor);
  }

  /** OVERLOOK-FIRE: the campfire rendered in Blender (`tools/blender-fx/campfire/`): its stones and logs, then its flame's frame (a
   *  seamless loop of 16 at 12 a second; the first held still with motion reduced), the ring's middle on the fire's spot. */
  private fire(g: CanvasRenderingContext2D, camp: Camp, t: number, run: boolean): void {
    const a = art;
    if (!a) return;
    const x = Math.round(camp.fire.x - CAMPFIRE.groundX);
    const y = Math.round(camp.fire.y - CAMPFIRE.groundY);
    g.drawImage(a.fireBase, x, y);
    const i = run ? ((Math.floor(t * 12) % CAMPFIRE.frames) + CAMPFIRE.frames) % CAMPFIRE.frames : 0;
    g.drawImage(a.fireFlame, i * CAMPFIRE.w, 0, CAMPFIRE.w, CAMPFIRE.h, x, y, CAMPFIRE.w, CAMPFIRE.h);
  }

  /** The fire's smoke, drifting up and off with the wind, and its embers rising lazily a few at a time, fading out (ALIVE's own puffs
   *  and embers, `ambient.ts`: each a sum of its index and the clock; none with motion reduced, half on the battery saver). */
  private fireAir(g: CanvasRenderingContext2D, camp: Camp, t: number, plan: MotionPlan): void {
    if (!plan.run || !plan.particles || !this.puff || !this.spark) return;
    // (a thin grey-blue column of smoke from just over the flame's tips, rising past the leader's head and on, spreading and thinning,
    //  leaning off to the right with the wind; lit warm by the fire at its foot)
    const top: readonly [number, number] = [(camp.fire.x + 3) / camp.w, (camp.fire.y - 62) / camp.h];
    const smoke = Math.ceil(26 * plan.particles);
    const spread = 0.05;
    for (let i = 0; i < smoke; i++) {
      const p = puffAt(i, t, top, { rise: 0.42, life: 9, spread, drift: 0.13, seed: 911 });
      if (p.a <= 0.01) continue;
      const r = p.size * camp.w;
      const x = p.x * camp.w - r;
      const y = p.y * camp.h - r;
      g.globalAlpha = Math.min(1, p.a * 0.75);
      g.drawImage(this.puff, x, y, r * 2, r * 2);
      // (how far up it is, 0 to 1, from how much it has spread: `puffAt` grows it with its age)
      const k = (p.size / spread - 0.35) / 1.1;
      if (k < 0.3) {
        g.globalCompositeOperation = 'lighter';
        g.globalAlpha = p.a * 0.5 * (1 - k / 0.3);
        g.drawImage(this.spark, x, y, r * 2, r * 2);
        g.globalCompositeOperation = 'source-over';
      }
    }
    // (embers: a handful of bright sparks drifting up on wandering paths well over the flame, slowly, fading as they go)
    g.globalCompositeOperation = 'lighter';
    const base: readonly [number, number] = [camp.fire.x / camp.w, (camp.fire.y - 30) / camp.h];
    const embers = Math.ceil(12 * plan.particles);
    for (let i = 0; i < embers; i++) {
      const e = emberAt(i, t, base, { spread: 0.05, rise: 0.3, life: 5.5, drift: 0.04, seed: 577 });
      if (e.a <= 0.02) continue;
      // (a slow wander across on top of `emberAt`'s own sway)
      const x = Math.round(e.x * camp.w + Math.sin(t * 0.8 + i * 2.3) * 5 * (base[1] - e.y) * 6);
      const y = Math.round(e.y * camp.h);
      const b = Math.min(1, e.a * 1.6);
      g.globalAlpha = b;
      g.drawImage(this.spark, x - 7, y - 7, 15, 15);
      g.fillStyle = b > 0.6 ? '#fff8d8' : b > 0.3 ? '#ffc050' : '#f07030';
      g.fillRect(x, y, 2, 2);
      if (b > 0.5) g.fillRect(x, y - 1, 2, 1);
    }
    g.globalCompositeOperation = 'source-over';
    g.globalAlpha = 1;
  }

  /** What row and frame a hero shows now. */
  private pose(a: Actor): { row: number; i: number; lift: number } {
    if (this.reduced) return { row: 0, i: 0, lift: 0 };
    const name = a.mood === 'flourish' ? 'attack' : 'idle';
    const n = a.small.counts[name] ?? 1;
    // (CALM-IDLES: standing, a hero keeps the cast's one idle tempo, a restless idle its steady frames; `cut` is the look, sheet@step)
    const i = name === 'idle' ? idleFrameAt(a.cut.split('@')[0], n, a.clock, a.kind, false) : Math.floor(a.clock / 110) % n;
    const lift = name === 'idle' && n === 1 && Math.sin((this.now + a.phase * 1300) / 520) > 0.35 ? 1 : 0;
    return { row: ROWS.indexOf(name), i: a.mood === 'flourish' ? Math.min(i, n - 1) : i, lift };
  }

  /** The hero's frame drawn into the work canvas the way it shows (mirrored when it faces against its sheet), its feet at the bottom middle. */
  private frameOf(a: Actor, row: number, i: number): HTMLCanvasElement {
    const { small } = a;
    const w = this.work;
    if (w.width !== small.fw || w.height !== small.fh) [w.width, w.height] = [small.fw, small.fh];
    const g = w.getContext('2d')!;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalCompositeOperation = 'source-over';
    g.clearRect(0, 0, w.width, w.height);
    if ((a.face === 1) !== small.facesRight) g.setTransform(-1, 0, 0, 1, small.fw, 0);
    g.drawImage(small.c, i * small.fw, row * small.fh, small.fw, small.fh, 0, 0, small.fw, small.fh);
    g.setTransform(1, 0, 0, 1, 0, 0);
    return w;
  }

  /** A frame as a soft shadow: its shape in black, a little blurred (a few soft offset copies, as a 2D canvas's blur filter is not on
   *  every phone), dark at the feet and fading towards the head. Made once a frame and kept. */
  private shadeOf(a: Actor, row: number, i: number): { c: HTMLCanvasElement; foot: number } {
    const key = `${row}:${i}:${a.face}`;
    const kept = a.shades.get(key);
    if (kept) return kept;
    const src = this.frameOf(a, row, i);
    const pad = 2;
    // (where the feet are across the frame: the middle of its lowest rows, so the shadow starts under them)
    const low = src.getContext('2d')!.getImageData(0, Math.max(0, src.height - 6), src.width, Math.min(6, src.height)).data;
    let sum = 0;
    let n = 0;
    for (let p = 3; p < low.length; p += 4) if (low[p]) [sum, n] = [sum + ((p - 3) / 4) % src.width, n + 1];
    const foot = (n ? sum / n : src.width / 2) + pad;
    const c = canvasOf(src.width + pad * 2, src.height + pad * 2);
    const g = c.getContext('2d')!;
    for (const [dx, dy, al] of [[0, 0, 1], [-1, 0, 0.5], [1, 0, 0.5], [0, -1, 0.5], [0, 1, 0.5], [-2, 0, 0.25], [2, 0, 0.25], [0, -2, 0.2]] as const) {
      g.globalAlpha = al;
      g.drawImage(src, pad + dx, pad + dy);
    }
    g.globalAlpha = 1;
    g.globalCompositeOperation = 'source-in';
    const fade = g.createLinearGradient(0, c.height, 0, 0);
    fade.addColorStop(0, 'rgba(6, 4, 10, 1)');
    fade.addColorStop(0.6, 'rgba(6, 4, 10, 0.85)');
    fade.addColorStop(1, 'rgba(6, 4, 10, 0.45)');
    g.fillStyle = fade;
    g.fillRect(0, 0, c.width, c.height);
    const made = { c, foot };
    a.shades.set(key, made);
    return made;
  }

  /** A frame as the firelight on it: its shape in the fire's orange, bright on the side towards the fire and gone by the far side (all
   *  over, for a hero facing the fire across it). Drawn additively over the hero. Made once a frame and kept. */
  private rimOf(a: Actor, row: number, i: number, side: 1 | -1 | 0): HTMLCanvasElement {
    const key = `${row}:${i}:${a.face}:${side}`;
    let c = a.rims.get(key);
    if (c) return c;
    const src = this.frameOf(a, row, i);
    c = canvasOf(src.width, src.height);
    const g = c.getContext('2d')!;
    g.drawImage(src, 0, 0);
    g.globalCompositeOperation = 'source-in';
    const w = c.width;
    const mid = w / 2;
    const across = side === 0 ? null : g.createLinearGradient(side === 1 ? mid + 12 : mid - 12, 0, side === 1 ? mid - 6 : mid + 6, 0);
    if (across) {
      across.addColorStop(0, 'rgba(255, 150, 60, 0.7)');
      across.addColorStop(1, 'rgba(255, 120, 40, 0)');
    }
    g.fillStyle = across ?? 'rgba(255, 140, 55, 0.28)';
    g.fillRect(0, 0, w, c.height);
    a.rims.set(key, c);
    return c;
  }

  /** A hero's shadow on the ground, thrown away from the fire: the frame's shape laid flat along the shadow's way, as long as the fire
   *  throws it, swaying a little with the flame (`fireRing.ts` `shadowOf`; still with motion reduced). */
  private shadow(g: CanvasRenderingContext2D, a: Actor, camp: Camp, flick: number, t: number, run: boolean): void {
    const { row, i } = this.pose(a);
    const { c: sh, foot } = this.shadeOf(a, row, i);
    const sway = run ? (flick - 1) * 0.25 + Math.sin(t * 0.7 + a.phase) * 0.03 : 0;
    const s = shadowOf(a, camp.fire, flick, sway);
    // (along the shadow, the frame's height; across it, its width, squashed onto the ground)
    const len = (s.long * a.small.figure) / a.small.fh;
    // (across: square to the shadow's way on the ground, so a shadow falling towards us or away keeps the figure's width and one
    //  falling to the side is squashed to the ground's depth; never mirrored, as the shadow is seen from the fire's side)
    const sgn = s.dy >= 0 ? 1 : -1;
    const px = sgn * s.dy;
    const py = -sgn * s.dx * RING.depth;
    // (from the feet as drawn: the frame is laid with its middle on the hero's spot, so its feet are `foot` less half its width over)
    const fx = Math.round(a.x) - Math.round(a.small.fw / 2) + foot - 2;
    g.save();
    g.globalAlpha = 0.9;
    g.setTransform(px, py, -s.dx * len, -s.dy * len, fx, Math.round(a.y));
    g.drawImage(sh, -foot, -sh.height + 2);
    g.restore();
  }

  private hero(g: CanvasRenderingContext2D, a: Actor, camp: Camp, flick: number): void {
    const { small } = a;
    const { row, i, lift } = this.pose(a);
    const fx = Math.round(a.x);
    const fy = Math.round(a.y);
    g.fillStyle = 'rgba(8, 3, 1, 0.4)';
    const sw = Math.max(8, Math.round(small.figure * 0.24));
    g.fillRect(fx - sw, fy - 1, sw * 2, 2);
    const dy = fy - lift - small.fh;
    // (an awakened hero stands in its class's aura: the glow and the parts behind it, then the parts in front)
    if (a.step) {
      drawAuraGlow(g, a.kind, a.step, fx, fy, small.figure);
      drawAura(g, a.aura, fx, fy, small.figure, this.now, 'back', a.face, this.reduced);
    }
    // (a sheet's figures face right unless the sheet says otherwise; a mirror turns them)
    if ((a.face === 1) !== small.facesRight) {
      g.setTransform(-1, 0, 0, 1, fx, 0);
      g.drawImage(small.c, i * small.fw, row * small.fh, small.fw, small.fh, -Math.round(small.fw / 2), dy, small.fw, small.fh);
      g.setTransform(1, 0, 0, 1, 0, 0);
    } else g.drawImage(small.c, i * small.fw, row * small.fh, small.fw, small.fh, fx - Math.round(small.fw / 2), dy, small.fw, small.fh);
    // (OVERLOOK-FIRE: the firelight on the side towards the fire, flickering with it)
    const lit = litSide(a, camp.fire);
    g.globalCompositeOperation = 'lighter';
    g.globalAlpha = Math.min(1, 0.8 * lit.power * flick);
    g.drawImage(this.rimOf(a, row, i, lit.side), fx - Math.round(small.fw / 2), dy);
    g.globalCompositeOperation = 'source-over';
    g.globalAlpha = 1;
    if (a.step) drawAura(g, a.aura, fx, fy, small.figure, this.now, 'front', a.face, this.reduced);
  }

  /** Duchess herself: a shadow, then her frame (the sheet is 48-pixel frames, her feet at the bottom). */
  private duchess(g: CanvasRenderingContext2D, camp: Camp): void {
    const goat = this.goat!;
    const ground = this.goatGround(camp).y;
    const hayX = this.goatGround(camp).min + 8;
    drawHaystack(g, hayX, ground, 1);
    // (DUCHESS-EIDOLON: tapped, she comes nearer: a few steps down the ledge)
    const foot = Math.round(ground + (this.reduced ? 0 : nearOf(goat, this.now) * 8));
    const x = Math.round(goat.x);
    g.fillStyle = 'rgba(8, 3, 1, 0.4)';
    g.fillRect(x - 10, foot - 1, 20, 2);
    g.fillRect(x - 7, foot - 2, 14, 1);
    // (DUCHESS-EIDOLON: from her paintings, brought down to the ledge's own pixels as the heroes are)
    if (SEVENTH.on) return drawDuchess(g, goat, this.now, x, foot, FRAME, this.reduced, FRAME);
    const lift = Math.round(hopLift(goat, this.now));
    const bob = chewBob(goat, this.now, this.reduced);
    const dy = foot - FRAME - lift - bob;
    // (COSMETICS: her dressed strip, when the costume she wears has one)
    g.drawImage(walkArt(this.goatArt!), goatFrame(goat, this.now) * FRAME, 0, FRAME, FRAME, x - FRAME / 2, dy, FRAME, FRAME);
    drawDuchessCosmetic(g, settings().duchessHat, x - FRAME / 2, dy, 1, goat.face, 0);
  }

  /** The speech bubbles, each drawn once into a small canvas (the tavern's emotes). */
  private bubbleArt(name: string): HTMLCanvasElement {
    let c = this.bubbles.get(name);
    if (c) return c;
    const e = EMOTES[name];
    c = canvasOf(13, 15);
    const g = c.getContext('2d')!;
    g.fillStyle = tok('--s1', '#0b0e12');
    g.fillRect(1, 0, 11, 13);
    g.fillRect(0, 1, 13, 11);
    g.fillRect(5, 13, 3, 2);
    g.fillStyle = tok('--s14', '#cfd9e3');
    g.fillRect(1, 1, 11, 11);
    g.fillRect(5, 13, 2, 1);
    e.rows.forEach((row, ry) =>
      [...row].forEach((ch, rx) => {
        if (ch === '.') return;
        g.fillStyle = e.ink[ch];
        g.fillRect(3 + rx, 3 + ry, 1, 1);
      }),
    );
    this.bubbles.set(name, c);
    return c;
  }

  private bubble(g: CanvasRenderingContext2D, a: Actor): void {
    const y = Math.round(a.y) - a.small.fh - 14 + (this.reduced ? 0 : Math.floor(this.now / 380) % 2);
    g.drawImage(this.bubbleArt(a.emote!.name), Math.round(a.x) - 6, y);
  }

  // ---- tapping ----

  private tap(e: PointerEvent): void {
    const camp = this.camp;
    if (!camp) return;
    const box = this.canvas.getBoundingClientRect();
    const rx = (e.clientX - box.left) / this.unit;
    const ry = (e.clientY - box.top) / this.unit;
    // (Duchess first: a tap on her few pixels is hers, and she hops)
    if (this.goat && this.goatArt) {
      const foot = this.goatGround(camp).y;
      if (Math.abs(rx - this.goat.x) < 16 && ry > foot - 30 && ry < foot + 6) {
        const nudge = tapNudgeGoat(this.goat, this.now);
        if (nudge.hopped) {
          // (DUCHESS-TAPS: counted on the game's own meta and saved, not on a copy read from storage behind it: `sim/duchessTaps.ts`)
          const tapped = this.meta;
          if (tapped) {
            countDuchessTap(tapped);
            saveMeta(tapped);
          }
          if (nudge.nudgedFromNest) {
            this.claimHaystackTreat();
          } else {
            this.goatSpeak('tap');
          }
        }
        return;
      }
    }
    const kind = this.heroAt(e.clientX, e.clientY);
    if (kind) return this.onPick(kind);
    // The painted war table at the left of the ledge also opens the party.
    if (rx < camp.w * 0.2 && ry > camp.h * 0.62 && ry < camp.h * 0.75) this.onParty();
  }

  /** The hero a finger at this point on the page picks: the hero whose body is nearest the finger wins, within a reach a little wider
   *  and taller than the body, on a tie the nearer one. CLIFF-ROAM: it looks where each hero is this frame, so a walking hero is
   *  as easy to tap as a standing one. */
  private heroAt(clientX: number, clientY: number): string | null {
    if (!this.camp) return null;
    const box = this.canvas.getBoundingClientRect();
    const rx = (clientX - box.left) / this.unit;
    const ry = (clientY - box.top) / this.unit;
    let best: { kind: string; d: number; y: number } | null = null;
    for (const a of this.actors.values()) {
      const half = Math.max(16, a.small.fw / 4) + 10;
      const tall = a.small.fh + 8;
      if (rx < a.x - half || rx > a.x + half || ry < a.y - tall || ry > a.y + 12) continue;
      const d = Math.hypot((rx - a.x) / half, (ry - (a.y - tall / 2)) / (tall / 2));
      if (!best || d < best.d - 0.15 || (Math.abs(d - best.d) <= 0.15 && a.y > best.y)) best = { kind: a.kind, d, y: a.y };
    }
    return best?.kind ?? null;
  }

  private claimHaystackTreat(): void {
    const today = new Date().getFullYear() * 10000 + (new Date().getMonth() + 1) * 100 + new Date().getDate();
    // (DUCHESS-TAPS: today's treat is read from, and paid into, the game's own meta and saved. It was paid into a copy read from storage,
    // and the game's next save took the stones or crowns back)
    const meta = this.meta;
    const claimed = !!meta && treatFoundToday(meta, today);

    const box = this.canvas.getBoundingClientRect();
    const g = this.goatGround(this.camp!);
    const x = box.left + this.goat!.x * this.unit;
    const y = box.top + (g.y - 34) * this.unit;

    if (claimed) {
      showQuip({ x, y }, 'Duchess stands up. There is nothing more in the hay today.', { who: 'Duchess', goat: true, hold: 2200 });
      return;
    }

    const treat = rollDailyTreat();
    if (meta) {
      meta.duchessHay = true;
      meta.duchessTreat = today;
      if (treat.kind === 'stones') {
        meta.stones = (meta.stones ?? 0) + treat.amount;
      } else if (treat.kind === 'crowns') {
        meta.crowns = (meta.crowns ?? 0) + treat.amount;
      }
      saveMeta(meta);
    }
    showQuip({ x, y }, treat.message, { who: 'Duchess', goat: true, hold: 3200 });
  }
}
