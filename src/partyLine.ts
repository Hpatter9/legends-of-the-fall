// PARTY-LINE (docs/notes/party-line.md): the party standing on the bar over March to battle, drawn on one small canvas. A hero picked
// marches in from the left and flourishes its weapon; one taken out gives a beat and walks off to the right; the line stands behind the
// king's banner and faces the host of the army ahead, far off at the right; heroes who share a trait are joined by a soft glowing link;
// a hero the army is weak to glows, one it resists stands in a dim shadow; the last place filled raises every weapon together ("Ready!").
// What moves and when is `partyLineRules.ts`; this only draws it. Cheap on a phone (COOL-RUN): the canvas at two device pixels at most
// (1.5 on the saver), the full rate only while something moves and twelve frames a second while the line only breathes, nothing drawn
// while the page is hidden, the banner and the host drawn once. With reduced motion nobody walks: each hero is in its place, still.

import bannerUrl from './art/party/kings-banner.png';
import { FPS, FrameGate, loopFps, stageRes } from './coolRules';
import { saverOn } from './settings';
import { sheetInfo, loadSomeSheets, needSheets } from './render/sheets';
import { play } from './render/sound';
import { armyById, bossOf } from './sim/armies';
import { FOES } from './sim/foes';
import { TRAIT_COLOURS } from './traitColours';
import { BANNER, bannerFrame, cellOf, settled, facesRight, frameOf, glowSpot, layPlates, LINE, linkLabels, markOf, moving, poseBob, poseGlow, poseOf, raiseAll, readyBeat, stepActor, syncLine, traitLinks, type Actor, type Pose } from './partyLineRules';
import { breath, idleFrameAt } from './render/calmIdleRules';
import { bodyUp } from './render/bodySize';

/** The stage's height (CSS px) and a hero's figure on it. */
const STAGE_H = 128;
/** (PARTY-LINE 2: half as tall again as at first, so the ready poses read) */
const FIGURE = 70;
/** The host's figures, far off (the front rank and the back). */
const HOST_FIG = [34, 26] as const;
/** The banner drawn half as big again as its art (three device pixels to an art pixel on most phones). */
const BANNER_SCALE = 1.5;

/** A colour `#rrggbb` with an alpha, for a gradient's stops. */
const hexA = (hex: string, a: number): string => `rgba(${parseInt(hex.slice(1, 3), 16)}, ${parseInt(hex.slice(3, 5), 16)}, ${parseInt(hex.slice(5, 7), 16)}, ${Math.max(0, Math.min(1, a)).toFixed(3)})`;

const reduced = (): boolean => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

export class PartyLine {
  readonly root = document.createElement('div');
  private readonly canvas = document.createElement('canvas');
  private readonly word = document.createElement('b');
  private readonly g = this.canvas.getContext('2d')!;
  private actors: Actor[] = [];
  private picked: string[] = [];
  private slots = 4;
  private army: string | undefined;
  private sheetOf: (kind: string) => string = (k) => k;
  private host: HTMLCanvasElement | null = null;
  private hostKey = '';
  private banner = new Image();
  private gate = new FrameGate();
  private raf = 0;
  private last = 0;
  private flash = 0;
  /** The party is full: the ready beat waits for the last hero to reach its place. */
  private waiting = false;
  private width = 0;
  private res = 1;
  private colours = new Map<string, string>();

  constructor() {
    this.root.id = 'plStage';
    this.root.setAttribute('aria-hidden', 'true');
    this.canvas.id = 'plLine';
    this.word.className = 'plReady';
    this.word.textContent = 'Ready!';
    this.root.append(this.canvas, this.word);
    this.banner.src = bannerUrl;
    this.banner.decoding = 'async';
    this.banner.onload = () => this.kick();
    this.word.addEventListener('animationend', () => this.word.classList.remove('on'));
  }

  /** How a hero looks (its sheet), the army faced (its host, and each hero's mark against it). */
  setLooks(sheetOf: (kind: string) => string, army: string | undefined): void {
    this.sheetOf = sheetOf;
    if (army !== this.army) {
      this.army = army;
      this.host = null;
      this.hostKey = '';
      const a = army ? armyById(army) : undefined;
      if (a) void loadSomeSheets(this.hostSheets()).then(() => ((this.hostKey = ''), this.kick()));
    }
  }

  /** The party now. `fresh`: the page has just opened, so the heroes already picked are standing in their places (only a hero picked
   *  from now on marches in). */
  set(picked: readonly string[], slots: number, fresh = false): void {
    const before = this.picked.length;
    this.slots = slots;
    this.picked = [...picked];
    this.measure();
    // (a hero whose sheet is not loaded yet is fetched, and stands on the line once it is)
    const missing = this.picked.filter((k) => !sheetInfo(this.sheetOf(k)));
    if (missing.length) void needSheets(missing.map(this.sheetOf)).then(() => this.kick(), () => undefined);
    const calm = fresh || reduced();
    this.actors = syncLine(fresh ? [] : this.actors, this.picked, slots, this.width, calm);
    if (!fresh && readyBeat(before, this.picked.length, slots)) this.waiting = true;
    if (this.picked.length < slots) this.waiting = false;
    this.kick();
  }

  /** The five raise their weapons together: the attack frame held, a flash, a horn and the word. */
  private ready(): void {
    this.actors = raiseAll(this.actors);
    this.flash = reduced() ? 0 : 1;
    play('horn');
    this.word.classList.remove('on');
    void this.word.offsetWidth;
    this.word.classList.add('on');
  }

  /** Start drawing (the page opened, or something changed). */
  kick(): void {
    this.gate.reset();
    if (!this.raf) this.raf = requestAnimationFrame(this.loop);
  }

  /** Stop drawing (the page closed). */
  stop(): void {
    cancelAnimationFrame(this.raf);
    this.raf = 0;
    this.word.classList.remove('on');
  }

  private hostSheets(): string[] {
    const a = this.army ? armyById(this.army) : undefined;
    if (!a) return [];
    const ids = [...new Set([...a.waves[0].foes, ...(a.waves[1]?.foes ?? []), bossOf(a)])];
    return [...new Set(ids.map((id) => FOES[id]?.sheet).filter((s): s is string => !!s))];
  }

  private measure(): void {
    const w = Math.round(this.root.clientWidth || this.canvas.clientWidth || 360);
    const res = Math.min(2, stageRes(window.devicePixelRatio || 1, saverOn()));
    if (w === this.width && res === this.res) return;
    this.width = w;
    this.res = res;
    this.canvas.width = Math.round(w * res);
    this.canvas.height = Math.round(STAGE_H * res);
    this.canvas.style.width = `${w}px`;
    this.canvas.style.height = `${STAGE_H}px`;
    this.hostKey = '';
    // (the line's places follow the stage's width)
    this.actors = syncLine(this.actors, this.picked, this.slots, w, true);
  }

  private loop = (now: number): void => {
    this.raf = 0;
    // (the page shut: nothing more is drawn until it opens again)
    if (!this.root.isConnected || this.root.offsetParent === null) return;
    const calm = reduced();
    if (calm && this.waiting) {
      this.waiting = false;
      this.ready();
    }
    const busy = !calm && (moving(this.actors) || this.flash > 0 || this.waiting);
    if (document.hidden || !this.gate.pass(now, busy ? loopFps(saverOn()) : FPS.still)) {
      this.raf = requestAnimationFrame(this.loop);
      return;
    }
    const dt = this.last ? Math.min(100, now - this.last) : 16;
    this.last = now;
    this.measure();
    if (!calm) {
      const next: Actor[] = [];
      for (const a of this.actors) {
        const s = sheetInfo(this.sheetOf(a.kind));
        const n = stepActor(a, dt, s?.counts.attack ?? 1, this.width);
        if (n) next.push(n);
      }
      this.actors = next;
      if (this.waiting && settled(this.actors)) {
        this.waiting = false;
        this.ready();
      }
      this.flash = Math.max(0, this.flash - dt / 420);
    }
    this.draw(calm ? 0 : now);
    // (with reduced motion the line is drawn once and stands still until something changes)
    if (!calm) this.raf = requestAnimationFrame(this.loop);
  };

  private colour(trait: string): string {
    let c = this.colours.get(trait);
    if (!c) {
      const token = TRAIT_COLOURS[trait]?.fill ?? 's9';
      c = getComputedStyle(document.documentElement).getPropertyValue(`--${token}`).trim() || '#e8d39a';
      this.colours.set(trait, c);
    }
    return c;
  }

  /** The host, far off at the right: a few of the army's own figures in two ranks, dark and hazy, facing the line. Drawn once. */
  private drawHost(): HTMLCanvasElement | null {
    const key = `${this.army}|${this.width}|${this.res}`;
    if (this.hostKey === key) return this.host;
    const sheets = this.hostSheets().filter((s) => sheetInfo(s));
    if (!sheets.length) return null;
    const c = document.createElement('canvas');
    const left = Math.round(this.width * (LINE.LINE_SHARE + 0.07));
    c.width = Math.max(1, Math.round((this.width - left) * this.res));
    c.height = Math.round(STAGE_H * this.res);
    const g = c.getContext('2d')!;
    g.imageSmoothingEnabled = false;
    g.filter = 'brightness(0.7) saturate(0.55)';
    const span = this.width - left - 8;
    for (const [rank, fig] of HOST_FIG.map((f, i) => [i, f] as const).reverse()) {
      const n = rank ? 5 : 4;
      const feet = STAGE_H - 6 - (rank ? 9 : 0);
      for (let i = 0; i < n; i++) {
        const s = sheetInfo(sheets[(i + rank * 2) % sheets.length])!;
        const k = (fig / s.figure) * this.res;
        const x = (4 + ((i + (rank ? 0.5 : 0.1)) / n) * span) * this.res;
        const row = Math.max(0, s.rows.indexOf('idle'));
        g.save();
        g.globalAlpha = rank ? 0.55 : 0.8;
        g.translate(x, feet * this.res);
        // (the host faces the line, to its left)
        if (s.facesRight) g.scale(-1, 1);
        g.drawImage(s.img, 0, row * s.h, s.w, s.h, (-s.w * k) / 2, -s.h * k, s.w * k, s.h * k);
        g.restore();
      }
    }
    // (a haze over the host: it stands far off)
    g.filter = 'none';
    g.globalCompositeOperation = 'source-atop';
    g.fillStyle = 'rgba(70, 60, 80, 0.28)';
    g.fillRect(0, 0, c.width, c.height);
    this.host = c;
    this.hostKey = key;
    return c;
  }

  /** A ready pose's light, by its class: a spell gathering at the hands, holy light over the head, a gleam at an arrow's head, a glint on a
   *  weapon's edge. Drawn by code, a soft gradient and a few strokes; `level` is 0 to 1. */
  private drawPose(p: Pose, a: Actor, level: number): void {
    if (level <= 0.01) return;
    const g = this.g;
    const feet = STAGE_H - 3;
    const spot = glowSpot(p);
    const dir = facesRight(a) ? 1 : -1;
    const x = a.x + dir * spot.x * FIGURE;
    const y = feet - spot.y * FIGURE;
    g.save();
    g.globalCompositeOperation = 'lighter';
    const halo = (r: number, alpha: number) => {
      const grad = g.createRadialGradient(x, y, 0, x, y, r);
      grad.addColorStop(0, `rgba(255, 255, 255, ${alpha})`);
      grad.addColorStop(0.35, hexA(p.colour, alpha * 0.85));
      grad.addColorStop(1, hexA(p.colour, 0));
      g.fillStyle = grad;
      g.beginPath();
      g.arc(x, y, r, 0, Math.PI * 2);
      g.fill();
    };
    if (p.glow === 'charge') {
      halo(7 + 4 * level, 0.9 * level);
      // (motes drawn in towards the hands)
      for (let i = 0; i < 3; i++) {
        const ang = a.t / 400 + (i * Math.PI * 2) / 3;
        const r = 9 - ((a.t / 90 + i * 3) % 7);
        g.fillStyle = hexA(p.colour, 0.9 * level);
        g.fillRect(x + Math.cos(ang) * r - 0.75, y + Math.sin(ang) * r - 0.75, 1.5, 1.5);
      }
    } else if (p.glow === 'holy') {
      // (a shaft of light down on the hero, and a crown of light over the head)
      // (an upright ellipse of light, soft at every edge)
      g.save();
      g.translate(x, (y + feet) / 2);
      g.scale(0.3, 1);
      const r = (feet - y) / 2 + 8;
      const shaft = g.createRadialGradient(0, 0, 0, 0, 0, r);
      shaft.addColorStop(0, hexA(p.colour, 0.32 * level));
      shaft.addColorStop(1, hexA(p.colour, 0));
      g.fillStyle = shaft;
      g.beginPath();
      g.arc(0, 0, r, 0, Math.PI * 2);
      g.fill();
      g.restore();
      halo(6 + 3 * level, 0.8 * level);
    } else if (p.glow === 'nock') halo(4 + 2 * level, 0.85 * level);
    else {
      // (a four-pointed glint on the blade)
      g.strokeStyle = hexA(p.colour, level);
      g.lineWidth = 1;
      const r = 3 + 4 * level;
      g.beginPath();
      g.moveTo(x - r, y);
      g.lineTo(x + r, y);
      g.moveTo(x, y - r);
      g.lineTo(x, y + r);
      g.stroke();
      halo(3 + 2 * level, 0.7 * level);
    }
    g.restore();
  }

  private draw(now: number): void {
    const g = this.g;
    const r = this.res;
    const feet = STAGE_H - 3;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, this.canvas.width, this.canvas.height);
    g.imageSmoothingEnabled = false;
    const host = this.drawHost();
    if (host) g.drawImage(host, Math.round(this.width * (LINE.LINE_SHARE + 0.07) * r), 0);
    g.setTransform(r, 0, 0, r, 0, 0);
    // the king's banner, the line's back
    if (this.banner.complete && this.banner.naturalWidth) {
      // (PL1: a strip of frames, one art pixel to a CSS pixel; its foot on the bar, its cloth stirring, still with reduced motion)
      const f = bannerFrame(now, reduced());
      const bw = BANNER.W * BANNER_SCALE;
      const bh = BANNER.H * BANNER_SCALE;
      g.drawImage(this.banner, f * BANNER.W, 0, BANNER.W, BANNER.H, LINE.BANNER_X - bw / 2, feet + 1 - bh, bw, bh);
    }
    const at = new Map(this.actors.map((a) => [a.kind, a]));
    // the links between heroes who share a trait, behind the line (a soft glow that breathes)
    const standing = this.actors.filter((a) => a.phase !== 'salute' && a.phase !== 'leave' && a.phase !== 'enter').map((a) => a.kind);
    const links = traitLinks(this.picked.filter((k) => standing.includes(k)));
    const traits = [...new Set(links.map((l) => l.trait))];
    for (const l of links) {
      const a = at.get(l.a)!;
      const b = at.get(l.b)!;
      const i = traits.indexOf(l.trait);
      const y = feet - 6 - i * 4;
      const lift = 10 + i * 5 + Math.min(18, Math.abs(b.x - a.x) * 0.12);
      g.save();
      g.strokeStyle = this.colour(l.trait);
      g.globalAlpha = 0.72 + 0.22 * Math.sin(now / 520 + i);
      g.lineWidth = 2;
      g.lineCap = 'round';
      g.shadowColor = g.strokeStyle;
      g.shadowBlur = 7 * r;
      g.lineWidth = 3.5;
      g.beginPath();
      g.moveTo(a.x, y);
      g.quadraticCurveTo((a.x + b.x) / 2, y - lift, b.x, y);
      g.stroke();
      // (a pale core, so a dark trait's colour still shows against a dark land)
      g.shadowBlur = 0;
      g.strokeStyle = 'rgba(255, 238, 190, 0.7)';
      g.lineWidth = 1;
      g.stroke();
      g.restore();
    }
    // the heroes, back to front by place
    for (const a of [...this.actors].sort((p, q) => p.x - q.x)) {
      const s = sheetInfo(this.sheetOf(a.kind));
      if (!s) continue;
      const mark = markOf(this.army, a.kind);
      const k = (FIGURE * bodyUp(a.kind)) / s.figure;
      const pose = poseOf(a.kind);
      const sheet = this.sheetOf(a.kind);
      const shown = frameOf(a, s.counts, now, pose.hold);
      const { row } = shown;
      // (CALM-IDLES: standing at its idle, a hero keeps the cast's one tempo, a restless idle its steady frames, and breathes)
      const atRest = row === 'idle' && a.phase === 'idle';
      const frame = atRest ? idleFrameAt(sheet, s.counts.idle ?? 1, now, a.kind, reduced()) : shown.frame;
      const br = atRest ? breath(sheet, now, a.kind, reduced()) : { sx: 1, sy: 1 };
      const bob = a.phase === 'poised' ? poseBob(a.t, reduced()) : 0;
      const cell = cellOf(s.rows, row, frame, s.perRow);
      const fade = a.phase === 'leave' ? Math.max(0, Math.min(1, (this.width * 0.98 - a.x) / (this.width * 0.25))) : 1;
      g.save();
      g.globalAlpha = fade;
      // (its shadow on the bar: a resisted hero's is wide and dark)
      g.fillStyle = mark === 'resist' ? 'rgba(18, 10, 30, 0.75)' : 'rgba(0, 0, 0, 0.45)';
      g.beginPath();
      g.ellipse(a.x, feet, mark === 'resist' ? 20 : 13, mark === 'resist' ? 5 : 3.2, 0, 0, Math.PI * 2);
      g.fill();
      g.translate(a.x, feet);
      if (s.facesRight !== facesRight(a)) g.scale(-1, 1);
      g.scale(br.sx, br.sy);
      if (mark === 'weak') {
        g.shadowColor = 'rgba(150, 255, 120, 0.95)';
        g.shadowBlur = (7 + 3 * Math.sin(now / 300)) * r;
      } else if (mark === 'resist') g.globalAlpha = fade * 0.62;
      g.drawImage(s.img, cell.col * s.w, cell.line * s.h, s.w, s.h, (-s.w * k) / 2, -s.h * k + bob, s.w * k, s.h * k);
      g.restore();
      if (a.phase === 'poised') this.drawPose(pose, a, poseGlow(pose, a.t, reduced()));
    }
    // each link's words, once a trait (PARTY-LINE 2): "Holy ×3" in a dark plate rimmed in the trait's colour, laid low between the two
    // heroes it joins, at their feet, so the faces and "Ready!" stay clear (`layPlates`: two rows at most, the rest counted "+1")
    g.font = '600 9px system-ui, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    const labels = linkLabels(this.picked.filter((k) => standing.includes(k)))
      .map((lab) => ({ lab, a: at.get(lab.a), b: at.get(lab.b) }))
      .filter((l) => l.a && l.b)
      .map((l) => ({ trait: l.lab.trait, text: l.lab.text, x: (l.a!.x + l.b!.x) / 2 }));
    for (const p of layPlates(labels, (t) => g.measureText(t).width + 8)) {
      const trait = labels.find((l) => p.text.startsWith(l.text))!.trait;
      const w = g.measureText(p.text).width + 8;
      const x = Math.min(this.width - w / 2 - 2, Math.max(w / 2 + 2, p.x));
      const y = feet - 7 - p.row * 14;
      g.fillStyle = 'rgba(10, 9, 8, 0.86)';
      g.strokeStyle = this.colour(trait);
      g.lineWidth = 1;
      g.beginPath();
      g.roundRect(x - w / 2, y - 6, w, 12, 4);
      g.fill();
      g.stroke();
      g.fillStyle = '#f6ecd0';
      g.fillText(p.text, x, y + 0.5);
    }
    // the ready beat's flash, from the line's middle
    if (this.flash > 0) {
      const xs = this.actors.map((a) => a.x);
      const mid = xs.length ? (Math.min(...xs) + Math.max(...xs)) / 2 : this.width / 2;
      const grad = g.createRadialGradient(mid, feet - 24, 4, mid, feet - 24, this.width * 0.45);
      grad.addColorStop(0, `rgba(255, 236, 170, ${0.75 * this.flash})`);
      grad.addColorStop(1, 'rgba(255, 236, 170, 0)');
      g.fillStyle = grad;
      g.fillRect(0, 0, this.width, STAGE_H);
    }
  }
}
