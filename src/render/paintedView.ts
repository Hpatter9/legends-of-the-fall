// CINE-PAINTED: the painted player (docs/notes/cine-painted.md). A story film played as a motion comic made for an upright phone: each
// shot of the directed script is a painted panel filling the screen (the land's painting, the one in the shot as a painting over it),
// the camera gliding across it (a push in, a pan, a drift, a snap zoom), panels cross-faded or cut through black or white; the land's
// air (embers, snow, motes, ash ...) drifts over it, and the painting's own life (ALIVE) where the painting has one. The words are in an
// ornate box at the foot (the standard menu's rim and slate), the speaker's painted face beside them, typed at the pace of their
// punctuation with a blip in the speaker's voice. A tap finishes the line or goes on; a held finger or Skip ends it. Reduced motion:
// nothing moves, every cut is a cross-fade, the words come whole. No pixel sprite is ever shown. The rules are `paintedRules.ts`; the
// same clock as the pixel player (`sceneClock.ts`). It never touches a battle.

import { castOf, namesOf, type Cast, type Players } from '../sim/sceneRules';
import { fillLine, plainText, type Scene, type Shot, type Weather } from '../sim/sceneScripts';
import { ALL_HEROES, UNITS } from '../sim/units';
import { lineNow, lineStart, next, shotLength, start, tick, type Cursor } from './sceneClock';
import { blipsBetween, emphasis, HIT_CUTS, outVeil, pressOf, typedCount, typeLength, VOICE_CUE, weightOf, type Voice } from './cineShots';
import { cutOf, figBox, kenAt, kenOf, panelKey, panelOf, speakerKey, type FigKey, type Panel } from './paintedRules';
import { figArt, landArt } from './paintedArt';
import { duck, endScene, play, playScene } from './sound';
import { settings, saverOn } from '../settings';
import { FrameGate, loopFps } from '../coolRules';
import { rulerOf, rulerWords } from '../rulerRules';
import { AmbientLayer } from './ambientLayer';
import { SCENE_LIFE } from './ambientScenes';
import { loopName, loopsPlay, loopUrl } from './aliveLoopRules';
import { figLoop, landLoop, warmLoop, type Loop } from './aliveLoop';
import { FigureLife } from './figureLife';
import { airOf, driftAt, mistOf } from './figureLifeRules';
import { stageRes } from '../coolRules';

/** What a scene's end was: played to the end, or skipped. */
export type Ending = 'done' | 'skipped';

/** The film's frame in the page (the cinematic's root and its Skip, from `sceneView.ts`). */
export interface PaintedHud {
  readonly root: HTMLElement;
  readonly skip: HTMLButtonElement;
  press(ring: number): void;
}

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = ''): HTMLElementTagNameMap[K] => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text) e.textContent = text;
  return e;
};

const reduced = (): boolean => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
/** The screen kept still: reduced motion, or shake turned off (the fight's own rule). */
const calm = (): boolean => reduced() || !settings().shake;

/** A one-shot shake lasts this long (s); a flash this long, at most this bright. A fade from or to black this long. */
const SHAKE_S = 0.5;
const FLASH_S = 0.14;
const FLASH_ALPHA = 0.55;
const FADE_S = 1.2;
/** A figure's parallax: it moves this much more than the land behind it. */
const PARALLAX = 1.6;

/** Where a hero portrait's head is, as shares of the picture: the middle across and the head's middle down (found once a picture). */
const heads = new Map<string, Promise<{ x: number; y: number }>>();
/** Heads the scan cannot find (a weapon held high, a banner, a plume), set by eye: the middle across and the top (the pixel
 *  player's table). */
const FACE_AT: Readonly<Record<string, readonly [number, number]>> = {
  barbarian: [0.36, 0.12], gorgon: [0.39, 0.05], karasu: [0.58, 0.2], siegeBot: [0.44, 0.15], warlock: [0.42, 0.16], gunslinger: [0.47, 0.05], lancer: [0.55, 0.08],
};
function headOf(url: string, kind: string): Promise<{ x: number; y: number }> {
  let p = heads.get(url);
  if (p) return p;
  const set = url.includes('awakened-') ? undefined : FACE_AT[kind];
  p = new Promise<HTMLImageElement>((ok, no) => {
    const i = new Image();
    i.onload = () => ok(i);
    i.onerror = no;
    i.src = url;
  })
    .then((img) => {
      const w = 64;
      const h = Math.max(1, Math.round((img.height / img.width) * w));
      const cv = document.createElement('canvas');
      cv.width = w;
      cv.height = h;
      const g = cv.getContext('2d', { willReadFrequently: true });
      if (!g) return { x: 0.5, y: 0.1 };
      g.drawImage(img, 0, 0, w, h);
      const d = g.getImageData(0, 0, w, h).data;
      const widest = (y: number): { n: number; mid: number } => {
        let best = { n: 0, mid: w / 2 };
        let from = -1;
        for (let x = 0; x <= w; x++) {
          const on = x < w && d[(y * w + x) * 4 + 3] > 60;
          if (on && from < 0) from = x;
          if (!on && from >= 0) {
            if (x - from > best.n) best = { n: x - from, mid: (from + x) / 2 };
            from = -1;
          }
        }
        return best;
      };
      let top = 0;
      while (top < h - 1 && widest(top).n < w * 0.1) top++;
      const band = Math.max(2, Math.round(h * 0.06));
      const mids: number[] = [];
      for (let y = top; y < Math.min(h, top + band); y++) mids.push(widest(y).mid);
      mids.sort((a, b) => a - b);
      const hx = set ? set[0] : (mids[mids.length >> 1] ?? w / 2) / w;
      const ht = set ? set[1] : top / h;
      return { x: hx, y: ht + 0.06 };
    })
    .catch(() => ({ x: 0.5, y: 0.1 }));
  heads.set(url, p);
  return p;
}

/** A painted face in a small frame: the head of the painting, or a stand-in medallion with the speaker's initial. */
function setFace(box: HTMLElement, key: FigKey | null, name: string): void {
  const k = `${key ?? ''}|${name}`;
  if (box.dataset.k === k) return;
  box.dataset.k = k;
  box.replaceChildren();
  box.hidden = !key;
  if (!key) return;
  const art = figArt(key);
  box.classList.toggle('stand', !art);
  if (!art) {
    box.append(el('b', '', name.replace(/^the\s+/i, '').charAt(0).toUpperCase() || '?'));
    return;
  }
  const i = el('i', 'pcFaceArt');
  i.style.backgroundImage = `url("${art.url}")`;
  if (art.fit === 'square') {
    i.style.backgroundSize = 'cover';
    i.style.backgroundPosition = '50% 30%';
  } else if (key.startsWith('hero:') || key.startsWith('awake:') || key.startsWith('foe:') || key.startsWith('eidolon:') || key === 'king') {
    // (a full figure: drawn large, with its head in the frame's middle; a foe, the ruler and an Eidolon as a hero is)
    const S = 2.6;
    i.style.backgroundSize = `${S * 100}% auto`;
    i.style.backgroundPosition = '50% 4%';
    void headOf(art.url, key.split(':')[1]).then((h) => {
      if (box.dataset.k !== k) return;
      const img = new Image();
      img.src = art.url;
      const aspect = img.naturalWidth ? img.naturalHeight / img.naturalWidth : 1.5;
      const H = S * aspect;
      const px = Math.max(0, Math.min(100, ((h.x * S - 0.5) / (S - 1)) * 100));
      const py = Math.max(0, Math.min(100, ((h.y * H - 0.46) / (H - 1)) * 100));
      i.style.backgroundPosition = `${px}% ${py}%`;
    });
  } else {
    i.style.backgroundSize = 'cover';
    i.style.backgroundPosition = '50% 12%';
  }
  box.append(i);
}

/** A particle of the air (css px in the stage). */
interface Speck {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  a: number;
  ph: number;
}

/** One painted panel on the stage: its land, its figures, the camera over them. */
class PanelView {
  readonly root = el('div', 'pcPanel');
  private readonly cam = el('div', 'pcCam');
  private readonly figCam = el('div', 'pcFigCam');
  private life: AmbientLayer | null = null;
  /** SCENES-ALIVE: the land's and the figures' loops playing over their stills. */
  private readonly loops: Loop[] = [];
  /** SCENES-ALIVE stage 1: the figures without a loop, alive in code (breathing, swaying); and whether the figures drift. */
  private readonly lives: FigureLife[] = [];
  private readonly alive: boolean;
  constructor(readonly panel: Panel, names: Readonly<Record<string, string>>, saver: boolean, still: boolean) {
    const alive = loopsPlay({ reduced: still, saver });
    this.alive = alive;
    const ruler = settings().ruler;
    const back = el('div', `pcBack${panel.soft && !saver ? ' soft' : ''}${panel.soft && saver ? ' dim' : ''}`);
    const art = landArt(panel.land);
    if ('url' in art) {
      const img = el('img', 'pcBackImg');
      img.alt = '';
      img.decoding = 'async';
      img.draggable = false;
      img.src = art.url;
      back.append(img);
      // (SCENES-ALIVE: the land's own loop over its painting, where it has one; it stands in for the painting's ALIVE life)
      const loop = alive ? loopUrl(loopName({ land: panel.land })) : null;
      if (loop) this.loops.push(landLoop(loop, img));
      // (ALIVE: the painting's own life, where it has one: the overlook's clouds, falls, pines and fires)
      else if (art.life && !panel.soft) {
        this.life = new AmbientLayer(SCENE_LIFE[art.life], art.url, { fit: 'cover' }, 'pcLife', still);
        back.append(this.life.root);
      }
    } else {
      // (a stand-in until the land is painted: its own layers, thrown out of focus and dimmed, so the land's colours hold the panel)
      back.classList.add('stand', `land-${panel.land.replace(':', '-')}`);
      const stack = el('div', 'pcLayers');
      stack.style.backgroundImage = art.layers.slice().reverse().map((u) => `url("${u}")`).join(', ');
      back.append(stack);
    }
    this.cam.append(back);
    // (SCENES-ALIVE: the land's low mist, drifting)
    const mist = alive ? mistOf(panel.land) : null;
    if (mist) {
      const m = el('i', 'pcMist');
      m.style.setProperty('--mist', mist);
      m.append(el('b'), el('b'));
      this.cam.append(m);
    }
    const loopFor: [string, HTMLElement][] = [];
    for (const f of panel.figs) {
      const box = figBox(panel.layout, f.side);
      const a = figArt(f.key);
      const name = names[f.who] ?? f.who;
      let fig: HTMLElement;
      if (a) {
        const img = el('img', `pcFig ${a.fit}`);
        img.alt = name;
        img.decoding = 'async';
        img.draggable = false;
        img.src = a.url;
        fig = img;
        // (SCENES-ALIVE: the figure's idle loop in its painting's place, where it has one)
        const loop = alive ? loopUrl(loopName({ fig: f.key, ruler })) : null;
        if (loop) loopFor.push([loop, img]);
        else if (alive) this.lives.push(new FigureLife(img, f.key, stageRes(devicePixelRatio, saver)));
      } else {
        // (a stand-in until the figure is painted: a dark shape against the light, a foe's eyes burning)
        fig = el('div', `pcFig pcShadow${f.key === 'king' ? ' friend' : ''}`);
        const eyes = el('i', 'pcEyes');
        eyes.append(el('b'), el('b'));
        fig.append(el('i', 'pcBody'), eyes);
        fig.setAttribute('aria-label', name);
      }
      if (f.shade) fig.classList.add('shade');
      fig.classList.add(`side-${f.side}`, `lay-${panel.layout}`);
      fig.style.left = `${box.cx * 100}%`;
      fig.style.top = `${box.top * 100}%`;
      fig.style.height = `${box.h * 100}%`;
      this.figCam.append(fig);
    }
    this.root.append(this.cam, this.figCam, el('i', `pcShadeTop`), el('i', `pcVig lay-${panel.layout}`));
    for (const [url, img] of loopFor) this.loops.push(figLoop(url, img));
  }

  /** The camera: the land moves with it, the figures a little more (they stand nearer). */
  place(k: { s: number; x: number; y: number; r: number }, jx: number, jy: number, clock = 0): void {
    // (SCENES-ALIVE: the figures drift a little against the land, so a still shot has depth too)
    const d = this.alive ? driftAt(clock) : { x: 0, y: 0 };
    const t = (m: number): string => `translate3d(${((k.x * m + (m > 1 ? d.x : 0)) * 100).toFixed(3)}%, ${((k.y * m + (m > 1 ? d.y : 0)) * 100).toFixed(3)}%, 0) translate(${jx.toFixed(1)}px, ${jy.toFixed(1)}px) rotate(${k.r.toFixed(2)}deg) scale(${(1 + (k.s - 1) * m).toFixed(4)})`;
    this.cam.style.transform = t(1);
    this.figCam.style.transform = t(PARALLAX);
  }

  /** The figures alive in code, drawn at the film's time (s). */
  tick(t: number): void {
    for (const l of this.lives) l.tick(t);
  }

  drop(): void {
    for (const l of this.loops) l.drop();
    for (const l of this.lives) l.drop();
    this.life?.dispose();
    this.root.remove();
  }
}

/** The painted run of one scene (the directed script). */
export class PaintedRun {
  private readonly ui = el('div', 'pcRoot');
  private readonly stage = el('div', 'pcStage');
  private readonly air = el('canvas', 'pcAir');
  private readonly veil = el('div', 'pcVeil');
  private readonly cap = el('div', 'pcCap');
  private readonly title = el('div', 'pcTitle');
  private readonly titleOver = el('small');
  private readonly titleName = el('b');
  private readonly box = el('div', 'om pcBox');
  private readonly face = el('div', 'pcFace');
  private readonly who = el('div', 'pcName');
  private readonly text = el('div', 'pcText');
  private readonly more = el('div', 'pcMore', '▾');
  private readonly cast: Record<string, Cast>;
  private readonly names: Record<string, string>;
  private cursor: Cursor = start();
  private frozen = false;
  private ended: ((e: Ending) => void) | null = null;
  private cur: PanelView | null = null;
  private prev: PanelView | null = null;
  /** The cut now in play: its kind, its length and when it began (s of the film's clock). */
  private cutting: { kind: 'cut' | 'fade' | 'black' | 'white'; s: number; at: number } | null = null;
  /** The shot the current panel came up in. */
  private panelShot = -1;
  private clock = 0;
  private cued = -1;
  private typed = 0;
  private typedLine = '';
  private shown = '';
  private ducked = false;
  private pressAt = -1;
  private raf = 0;
  private specks: Speck[] = [];
  private weather: Weather = 'none';
  private readonly saver = saverOn();
  private readonly held: HTMLImageElement[] = [];
  private readonly gate = new FrameGate();
  private last = 0;
  private readonly keys = (e: KeyboardEvent): void => {
    if (e.key === 'Escape') this.finish('skipped');
    else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      if (this.quick) this.finish('skipped');
      else this.tap();
    }
  };

  constructor(
    private readonly scene: Scene,
    players: Players,
    private readonly hud: PaintedHud,
    private readonly quick = false,
  ) {
    this.cast = castOf(scene, players);
    this.names = namesOf(this.cast);
    for (const [id, actor] of Object.entries(this.cast)) if (actor.kind === 'standKing') this.names[id] = rulerOf(settings().ruler).name;
    this.title.append(this.titleOver, this.titleName);
    const words = el('div', 'pcWords');
    words.append(this.who, this.text);
    this.box.append(this.face, words, this.more);
    this.box.setAttribute('aria-live', 'polite');
    this.air.setAttribute('aria-hidden', 'true');
    this.ui.append(this.stage, this.air, this.veil, this.cap, this.title, this.box);
  }

  async go(): Promise<Ending> {
    const hud = this.hud;
    const root = hud.root;
    root.classList.add('painted');
    root.prepend(this.ui);
    const down = (e: PointerEvent): void => {
      if (e.target === hud.skip) return;
      this.pressAt = performance.now();
    };
    const up = (e: PointerEvent): void => {
      if (this.pressAt < 0 || e.target === hud.skip) return;
      const p = pressOf(performance.now() - this.pressAt, true);
      this.pressAt = -1;
      hud.press(0);
      if (p.kind === 'skip' || this.quick) return this.finish('skipped');
      this.tap();
    };
    const cancel = (): void => {
      this.pressAt = -1;
      hud.press(0);
    };
    const skipped = (e: Event): void => {
      e.stopPropagation();
      this.finish('skipped');
    };
    let scored = false;
    let result: Ending = 'skipped';
    try {
      window.addEventListener('keydown', this.keys);
      root.addEventListener('pointerdown', down);
      root.addEventListener('pointerup', up);
      root.addEventListener('pointercancel', cancel);
      root.addEventListener('pointerleave', cancel);
      hud.skip.addEventListener('click', skipped);
      if (this.scene.music) {
        playScene(this.scene.music);
        scored = true;
      }
      if (this.scene.sting) play(this.scene.sting);
      this.warm();
      const ending = new Promise<Ending>((ok) => (this.ended = ok));
      this.last = performance.now();
      const loop = (now: number): void => {
        if (!this.ended) return;
        this.raf = requestAnimationFrame(loop);
        // (COOL-RUN: 60 frames a second at most, 30 on the battery saver)
        if (!this.gate.pass(now, loopFps(this.saver))) return;
        const dt = Math.min(0.1, (now - this.last) / 1000);
        this.last = now;
        this.frame(dt);
      };
      this.raf = requestAnimationFrame(loop);
      this.frame(0);
      result = await ending;
    } catch {
      /* (skipped) */
    } finally {
      cancelAnimationFrame(this.raf);
      window.removeEventListener('keydown', this.keys);
      root.removeEventListener('pointerdown', down);
      root.removeEventListener('pointerup', up);
      root.removeEventListener('pointercancel', cancel);
      root.removeEventListener('pointerleave', cancel);
      hud.skip.removeEventListener('click', skipped);
      if (this.ducked) duck(false, 'cinematic');
      this.cur?.drop();
      this.prev?.drop();
      this.ui.remove();
      root.classList.remove('painted');
      hud.press(0);
      if (scored) endScene();
    }
    return result;
  }

  /** Jump there and hold the clock still (a tap lets it go on), for previews and screenshots. */
  seek(shot: number, beat: number, sec: number): void {
    const s = this.scene.shots[shot];
    if (!s) return;
    this.cursor = { shot, beat, t: sec, shotT: lineStart(s, beat) + sec };
    this.frozen = true;
    this.cutting = null;
    this.prev?.drop();
    this.prev = null;
  }

  private finish(how: Ending): void {
    const done = this.ended;
    this.ended = null;
    done?.(how);
  }

  /** Every painting the film will show, asked for up front, so a cut never waits on a picture. */
  private warm(): void {
    const urls = new Set<string>();
    const loops = new Set<string | null>();
    const alive = loopsPlay({ reduced: reduced(), saver: this.saver });
    const ruler = settings().ruler;
    this.scene.shots.forEach((s, i) => {
      for (let b = 0; b <= (s.lines?.length ?? 0); b++) {
        const p = panelOf(this.scene, i, b, this.cast);
        const land = landArt(p.land);
        if ('url' in land) urls.add(land.url);
        else land.layers.forEach((u) => urls.add(u));
        if (alive) loops.add(loopUrl(loopName({ land: p.land })));
        for (const f of p.figs) {
          const a = figArt(f.key);
          if (a) urls.add(a.url);
          if (a && alive) loops.add(loopUrl(loopName({ fig: f.key, ruler })));
        }
      }
    });
    for (const u of loops) if (u) warmLoop(u);
    // (held, decoded, for the film's length, so a face or a figure shown at a cut is there at once)
    for (const u of urls) {
      const i = new Image();
      i.decoding = 'async';
      i.src = u;
      void i.decode().catch(() => {});
      this.held.push(i);
    }
  }

  private lineText(c: Cursor): string {
    const line = lineNow(c, this.scene);
    return line ? rulerWords(fillLine(line.text, this.names), settings().ruler) : '';
  }

  /** A tap: the line typed out in full, else the next line or shot, else the end. */
  private tap(): void {
    this.frozen = false;
    const text = this.lineText(this.cursor);
    if (text && !reduced() && typedCount(text, this.cursor.t) < plainText(text).length) {
      const t = typeLength(text);
      this.cursor = { ...this.cursor, shotT: this.cursor.shotT + (t - this.cursor.t), t };
      return;
    }
    const n = next(this.cursor, this.scene);
    if (!n) return this.finish('done');
    this.cursor = n;
  }

  /** The voice a speaker blips in (as the pixel player's). */
  private voiceOf(who: string): Voice {
    if (who === 'narrator') return 'narrator';
    const m = this.scene.cast[who];
    if (!m) return 'narrator';
    if (m.role === 'duchess') return 'goat';
    const kind = this.cast[who]?.kind;
    if (kind === 'standKing') return 'king';
    if (kind && ALL_HEROES.includes(kind)) return 'hero';
    if ((m.scale ?? 1) >= 1.3) return 'boss';
    const name = UNITS[kind ?? '']?.name.toLowerCase() ?? '';
    return /wolf|boar|beast|bear|hound|fox|crow|spider|drake/.test(name) ? 'beast' : 'hero';
  }

  /** A shot begins: its sound, its cut's hit. */
  private beginShot(shot: Shot): void {
    if (shot.cue) play(shot.cue);
    if (shot.cut && HIT_CUTS.has(shot.cut)) play(shot.cut === 'smash' ? 'cineHit' : 'cineWhoosh');
    if (shot.move === 'snapZoom') play('cineWhoosh');
    if (shot.angle === 'low' && !shot.react) play('cineSwell');
  }

  private frame(dt: number): void {
    if (!this.ended) return;
    const scene = this.scene;
    const still = reduced();
    const rate = still ? 1 : (scene.shots[this.cursor.shot]?.slow ?? 1);
    const moved = tick(this.cursor, scene, this.frozen ? 0 : dt * rate);
    if (!moved) return this.finish('done');
    this.cursor = moved;
    this.clock += this.frozen ? 0 : dt;
    const c = this.cursor;
    const shot = scene.shots[c.shot];
    const newShot = this.cued !== c.shot;
    if (newShot) {
      this.cued = c.shot;
      this.beginShot(shot);
    }
    if (this.pressAt >= 0) {
      const p = pressOf(performance.now() - this.pressAt, false);
      this.hud.press(p.ring);
      if (p.kind === 'skip') return this.finish('skipped');
    }
    // the panel: a new one at a new shot or a new speaker's turn; the cut it comes in by
    const panel = panelOf(scene, c.shot, c.beat, this.cast);
    if (!this.cur || panelKey(panel) !== panelKey(this.cur.panel)) {
      const first = !this.cur;
      const view = new PanelView(panel, this.names, this.saver, still || calm());
      this.stage.append(view.root);
      this.prev?.drop();
      this.prev = this.cur;
      this.cur = view;
      this.panelShot = c.shot;
      const how = newShot || first ? cutOf(first ? 'fade' : shot.cut ?? 'cut', still) : cutOf('cut', still);
      this.cutting = this.frozen ? null : { ...how, at: this.clock };
      if (!this.cutting) {
        this.prev?.drop();
        this.prev = null;
      }
    }
    // the camera over the panel (a shot's move runs the length of the shot; a panel that came mid-shot starts its move there)
    const len = shotLength(shot);
    const t = this.panelShot === c.shot ? c.shotT : 0;
    const ken = kenAt(kenOf(shot.move ?? 'still', panel.layout, still || calm()), shot.move ?? 'still', t, len);
    let jx = 0;
    let jy = 0;
    const fx = shot.fx ?? [];
    if (!calm()) {
      if (fx.includes('shake') && c.shotT < SHAKE_S) {
        const k = (1 - c.shotT / SHAKE_S) * 9;
        jx += Math.sin(c.shotT * 90) * k;
        jy += Math.cos(c.shotT * 70) * k * 0.6;
      }
      if (fx.includes('rumble')) {
        jx += Math.sin(this.clock * 27) * 1.2;
        jy += Math.cos(this.clock * 34) * 0.8;
      }
      if (shot.move === 'shake') {
        jx += Math.sin(this.clock * 13) * 2.5;
        jy += Math.cos(this.clock * 11) * 1.8;
      }
    }
    this.cur!.place(ken, jx, jy, this.clock);
    this.cur!.tick(this.clock);
    this.prev?.tick(this.clock);
    this.drawCut();
    this.drawVeil(shot, c.shotT, len);
    this.drawAir(airOf(shot.weather, panel.land, panel.figs.map((f) => f.key), settings().ruler), dt, still);
    // the words
    const line = lineNow(c, scene);
    this.words(c, line?.who ?? null, line?.tone);
    const capAlpha = shot.caption && c.shotT < 4 ? Math.max(0, Math.min(1, c.shotT / 0.8, (4 - c.shotT) / 0.8)) : 0;
    this.caption(shot.caption ? rulerWords(shot.caption, settings().ruler) : null, still ? (capAlpha > 0 ? 1 : 0) : capAlpha);
    const tAlpha = shot.title ? (still ? 1 : Math.max(0, Math.min(1, (c.shotT - 0.35) / 0.5))) : 0;
    this.card(shot.title ? { over: rulerWords(fillLine(shot.title.over, this.names), settings().ruler), name: rulerWords(fillLine(shot.title.name, this.names), settings().ruler) } : null, tAlpha);
  }

  /** The cut between the last panel and this one: a cross-fade, or through black or white. */
  private drawCut(): void {
    const cur = this.cur!;
    const k = this.cutting;
    if (!k) {
      cur.root.style.opacity = '1';
      return;
    }
    const u = k.s > 0 ? Math.min(1, (this.clock - k.at) / k.s) : 1;
    if (k.kind === 'fade' || k.kind === 'cut') {
      cur.root.style.opacity = String(u);
      this.stage.dataset.cut = '';
    } else {
      // (through a colour: the old panel goes out to it, the new comes up out of it)
      const half = u < 0.5;
      cur.root.style.opacity = half ? '0' : String((u - 0.5) * 2);
      if (this.prev) this.prev.root.style.opacity = half ? String(1 - u * 2) : '0';
      this.stage.dataset.cut = k.kind;
    }
    if (u >= 1) {
      this.cutting = null;
      this.prev?.drop();
      this.prev = null;
      cur.root.style.opacity = '1';
      this.stage.dataset.cut = '';
    }
  }

  /** The tints and fades over the picture: a pall, a warm glow, the fade in and out, a flash, the film's end. */
  private drawVeil(shot: Shot, t: number, len: number): void {
    const fx = shot.fx ?? [];
    let black = 0;
    let white = 0;
    if (fx.includes('fadeIn') && t < FADE_S) black = Math.max(black, 1 - t / FADE_S);
    const left = len - t;
    if (fx.includes('fadeOut') && left < FADE_S) black = Math.max(black, Math.min(1, 1 - left / FADE_S));
    if (fx.includes('flash') && !calm() && t < FLASH_S) white = FLASH_ALPHA * (1 - t / FLASH_S);
    if (this.cursor.shot === this.scene.shots.length - 1) black = Math.max(black, outVeil(this.scene.out, left));
    this.veil.style.setProperty('--black', black.toFixed(3));
    this.veil.style.setProperty('--white', white.toFixed(3));
    this.ui.classList.toggle('darken', fx.includes('darken'));
    this.ui.classList.toggle('glow', fx.includes('glow'));
  }

  /** The air of the land: embers rise, snow and ash fall, motes and dust drift (fewer on a battery saver, held still with reduced motion). */
  private drawAir(w: Weather, dt: number, still: boolean): void {
    const cv = this.air;
    const W = cv.clientWidth;
    const H = cv.clientHeight;
    if (!W || !H) return;
    const dpr = Math.min(2, devicePixelRatio || 1);
    if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) {
      cv.width = Math.round(W * dpr);
      cv.height = Math.round(H * dpr);
    }
    const g = cv.getContext('2d');
    if (!g) return;
    const want = weightOf(this.saver, still, w).motes;
    if (w !== this.weather) {
      this.weather = w;
      this.specks = [];
    }
    const seed = (i: number): Speck => {
      const r = (k: number): number => {
        const x = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453;
        return x - Math.floor(x);
      };
      const fall = w === 'snow' || w === 'ash' || w === 'rain' || w === 'leaves';
      return {
        x: r(1) * W,
        y: r(2) * H,
        vx: (r(3) - 0.5) * (w === 'dust' ? 30 : 14),
        vy: w === 'embers' ? -(20 + r(4) * 40) : fall ? (w === 'rain' ? 420 + r(4) * 200 : 18 + r(4) * 30) : (r(4) - 0.5) * 10,
        r: w === 'rain' ? 1 : w === 'embers' ? 1 + r(5) * 2 : w === 'snow' ? 1.2 + r(5) * 2.4 : 0.8 + r(5) * 1.8,
        a: 0.35 + r(6) * 0.55,
        ph: r(7) * 6.28,
      };
    };
    while (this.specks.length < want) this.specks.push(seed(this.specks.length));
    this.specks.length = Math.min(this.specks.length, want);
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, W, H);
    const colour = w === 'embers' ? '255,150,60' : w === 'snow' ? '235,242,255' : w === 'ash' ? '170,160,150' : w === 'rain' ? '180,200,230' : w === 'leaves' ? '210,120,50' : w === 'dust' ? '220,190,140' : '255,236,180';
    for (const s of this.specks) {
      if (!still) {
        s.ph += dt;
        s.x += (s.vx + Math.sin(s.ph * 1.3) * 8) * dt;
        s.y += s.vy * dt;
        if (s.y < -10) s.y = H + 10;
        if (s.y > H + 10) s.y = -10;
        if (s.x < -10) s.x = W + 10;
        if (s.x > W + 10) s.x = -10;
      }
      const a = s.a * (w === 'embers' || w === 'motes' ? 0.6 + 0.4 * Math.sin(s.ph * 3) : 1);
      if (w === 'rain') {
        g.strokeStyle = `rgba(${colour},${(a * 0.5).toFixed(3)})`;
        g.lineWidth = 1;
        g.beginPath();
        g.moveTo(s.x, s.y);
        g.lineTo(s.x - 2, s.y + 14);
        g.stroke();
        continue;
      }
      g.fillStyle = `rgba(${colour},${a.toFixed(3)})`;
      if (w === 'embers' || w === 'motes') {
        g.shadowColor = `rgba(${colour},0.9)`;
        g.shadowBlur = 6;
      } else g.shadowBlur = 0;
      g.beginPath();
      g.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      g.fill();
    }
    g.shadowBlur = 0;
  }

  /** The words: typed at the pace of their punctuation, the speaker's painted face and name beside them, a blip in their voice. */
  private words(c: Cursor, who: string | null, tone: string | undefined): void {
    const text = this.lineText(c);
    const plain = plainText(text);
    const n = typedCount(text, c.t, reduced());
    if (text !== this.typedLine) {
      this.typedLine = text;
      this.typed = 0;
    }
    if (who && n > this.typed && !reduced()) {
      const v = VOICE_CUE[this.voiceOf(who)];
      if (blipsBetween(plain, this.typed, n, v.every)) play(v.cue);
    }
    this.typed = n;
    if (!!text && !this.ducked) {
      this.ducked = true;
      duck(true, 'cinematic');
    }
    const speaking = !!who && who !== 'narrator';
    const name = speaking ? (this.cast[who!]?.kind === 'standKing' ? rulerOf(settings().ruler).name : rulerWords(this.names[who!] ?? who!, settings().ruler)) : '';
    this.box.hidden = !text;
    this.box.dataset.tone = tone ?? (speaking ? '' : 'narrator');
    this.box.classList.toggle('narrator', !speaking);
    setFace(this.face, speaking ? speakerKey(this.scene, who!, c.shot, this.cast) : null, name);
    if (this.who.textContent !== name) this.who.textContent = name;
    this.who.hidden = !speaking;
    const key = `${text}|${n}`;
    if (this.shown !== key) {
      this.shown = key;
      this.text.replaceChildren();
      let left = n;
      for (const r of emphasis(text)) {
        if (left <= 0) break;
        const part = r.text.slice(0, left);
        left -= part.length;
        this.text.append(r.em ? el('em', 'pcEm', part) : document.createTextNode(part));
      }
    }
    this.more.hidden = n < plain.length || !text;
  }

  private caption(text: string | null, alpha: number): void {
    if (this.cap.textContent !== (text ?? '')) this.cap.textContent = text ?? '';
    this.cap.style.opacity = text ? String(alpha) : '0';
  }

  private card(t: { over: string; name: string } | null, alpha: number): void {
    if (t && this.titleName.textContent !== t.name) {
      this.titleOver.textContent = t.over;
      this.titleName.textContent = t.name;
    }
    this.title.style.opacity = t ? String(alpha) : '0';
  }
}
