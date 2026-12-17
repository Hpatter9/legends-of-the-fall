// Shard rewards use tarot cards. New allies get a chamber charge, an arrival impact and a full-art reveal,
// with the real battle sprite performing one attack in front before settling into idle.
// The existing seen-hero queue covers stone pulls, earned heroes (who walk in instead: `earnedArrival.ts`) and interrupted reveals.
// Atlas effects are from the credited Pixel Effects pack; reduced motion uses a calm fade.

import { starfallBack, starfallBurst, starfallWorn } from './starfall';
import { ALL_HEROES, UNITS } from './sim/units';
import { heroClassLabel, heroName, heroTitle } from './sim/heroNames';
import { titleLine } from './heroTitleView';
import { RANK_SHARDS, rankOf, saveMeta, type Meta, type Pull } from './sim/meta';
import { heroSeen, markHeroSeen, unseenHeroes } from './sim/heroesSeen';
import { traitsOf, TRAITS } from './sim/traits';
import { CLASS_OF, type StarterClass } from './sim/starter';
import { auraOf } from './render/auraStyles';
import { portrait, sheetDecoded } from './render/sheets';
import { revealCrop, revealSprite } from './render/revealSprite';
import daisUrl from './art/first-hour/summon-dais.webp';
import { heroArtwork } from './heroArtwork';
import { duck, hushSummon, play as playSfx } from './render/sound';
import { SKIP_GUARD_MS } from './render/summonRules';
import arcanaUrl from './art/tarot/arcana.png';
import sigilsUrl from './art/release/class-sigils.webp';
import sanctumUrl from './art/hall/sanctum.png';
import { summoner } from './summoner';
import { earnedArrival } from './earnedArrival';
import { arrivalOf } from './sim/heroArrival';
import swordIcon from './art/talent/sword.webp';
import shieldIcon from './art/talent/shield.webp';
import flameIcon from './art/talent/blast.webp';
import targetIcon from './art/talent/target.webp';
import haloIcon from './art/talent/halo.webp';
import { openScreen } from './screens';
import { roman } from './sim/roman';
import { HeroShow, summonFxReady } from './summonFx';
import { toolHook } from './toolHooks';
import { oaths, pleas } from './ravenWords';
import { answersCall } from './ravenWords';

/** The rows of the arcana atlas, by the Pixel Effects element. */
const ELEMENTS = ['light', 'earth', 'blood', 'wind', 'lightning', 'crystal', 'star', 'fire', 'dark', 'moon', 'forest', 'sand'] as const;
/** Which element's sigil each class trait wears (nearest in colour to its aura). */
const TRAIT_ELEMENT: Record<string, (typeof ELEMENTS)[number]> = {
  guardian: 'light', bulwark: 'earth', blade: 'blood', marksman: 'wind', gunner: 'lightning', caster: 'crystal', arcanist: 'star',
  support: 'light', beast: 'fire', assassin: 'dark', trickster: 'moon', warden: 'forest', vanguard: 'sand',
};
const PART = { glyph: 0, burst: 1, circle: 2, aura: 3 } as const;
const CLASS_ICON: Record<StarterClass, string> = { front: shieldIcon, striker: swordIcon, caster: flameIcon, shooter: targetIcon, support: haloIcon };

/** Reveal beats (ms): casting, flash and eye shield, hero arrival, then name and return to idle. */
export const BEATS = [0, 1400, 1900, 3100] as const;
/** With reduced motion: casting pose, then a calm fade to the hero and its name. */
export const CALM_BEATS = [0, 900, 900, 900] as const;

const hex = (c: number): string => `#${c.toString(16).padStart(6, '0')}`;
const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = ''): HTMLElementTagNameMap[K] => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text) e.textContent = text;
  return e;
};

/** MENU-GLITCH: the light behind the reveal, painted once into a canvas at half the screen's css size: thin rays (4 degrees every
 *  19, from 7) round a point at the middle and 45% down, fading out over an ellipse, as the old masked gradient drew them. That
 *  gradient spun as a layer 1.8 screens wide and tall, with its mask another, which on a phone came to tens of megabytes of
 *  graphics memory; running out left parts of the reveal unpainted (flat boxes, light cut off at a tile's edge). */
function raysCanvas(): HTMLCanvasElement {
  const c = el('canvas', 'trRays');
  const w = Math.max(1, Math.round(innerWidth * 0.9));
  const h = Math.max(1, Math.round(innerHeight * 0.9));
  c.width = w;
  c.height = h;
  const g = c.getContext('2d');
  if (!g) return c;
  const cx = w / 2;
  const cy = h * 0.45;
  const far = Math.hypot(w, h);
  const deg = Math.PI / 180;
  g.fillStyle = 'rgb(255 241 172 / 0.125)';
  for (let a = 7; a < 367; a += 19) {
    // (a CSS conic gradient's 0 degrees is straight up, the canvas's is to the right)
    g.beginPath();
    g.moveTo(cx, cy);
    g.arc(cx, cy, far, (a - 90) * deg, (Math.min(a + 4, 367) - 90) * deg);
    g.closePath();
    g.fill();
  }
  // (the fade: CSS's farthest-corner ellipse round that point, solid at the middle and gone 60% of the way out)
  const rx = (w / 2) * Math.SQRT2;
  const ry = h * 0.55 * Math.SQRT2;
  g.globalCompositeOperation = 'destination-in';
  g.setTransform(1, 0, 0, ry / rx, 0, cy - (cy * ry) / rx);
  const fade = g.createRadialGradient(cx, cy, 0, cx, cy, rx);
  fade.addColorStop(0, 'rgb(0 0 0)');
  fade.addColorStop(0.6, 'rgb(0 0 0 / 0)');
  g.fillStyle = fade;
  g.fillRect(0, (0 - (cy - (cy * ry) / rx)) * (rx / ry), w, h * (rx / ry));
  g.setTransform(1, 0, 0, 1, 0, 0);
  return c;
}

/** The look of a hero's card: its class trait, colour, sigil row, arcana number and class icon. */
export function arcanaOf(kind: string): { trait: string; title: string; colour: string; row: number; numeral: string; icon: string } {
  const trait = traitsOf(kind)[1] ?? 'guardian';
  const origin = traitsOf(kind)[0];
  const row = ELEMENTS.indexOf(TRAIT_ELEMENT[trait] ?? 'light');
  const title = [origin && TRAITS[origin]?.name, TRAITS[trait]?.name].filter(Boolean).join(' · ');
  return { trait, title, colour: hex(auraOf(kind).colour), row, numeral: roman(ALL_HEROES.indexOf(kind) + 1), icon: CLASS_ICON[CLASS_OF[kind] ?? 'front'] };
}

/** An animated strip of the atlas (`part` of the element `row`), `size` square. */
function strip(row: number, part: keyof typeof PART, size: string, cls: string): HTMLElement {
  const s = el('i', `tarotStrip ${cls}`);
  // (in shares of the atlas, 24 frames across and 12 rows down, so a strip scales with its box)
  const c = PART[part] * 6;
  const pc = (col: number) => `${(col / 23) * 100}%`;
  s.style.cssText = `width:${size};height:${size};background-size:2400% 1200%;--sx:${pc(c)};--ex:${pc(c + 6)};--lx:${pc(c + 3)};background-position-y:${(row / 11) * 100}%`;
  return s;
}

/** RELEASE-ART: the class sigils' order in their sheet (art-source/release/class-sigils.png, 13 across): `TRAIT_ELEMENT`'s. */
export const SIGIL_ORDER: readonly string[] = Object.keys(TRAIT_ELEMENT);

/** A class trait's painted sigil, `size` square (a share of the card's width). */
function sigil(trait: string, size = '74cqw'): HTMLElement {
  const i = Math.max(0, SIGIL_ORDER.indexOf(trait));
  const s = el('i', 'tarotSigil');
  s.style.cssText = `width:${size};height:${size};background-image:url(${sigilsUrl});background-size:${SIGIL_ORDER.length * 100}% 100%;background-position-x:${(i / (SIGIL_ORDER.length - 1)) * 100}%`;
  return s;
}

/** RAVENS: a hero's token, the thing its raven carries home when it answers: its class's painted sigil in a gold-rimmed round, a
 *  stand-in until stage 4 paints each hero's own (`tokenFile` in `ravenShared.ts`). `px` square. */
export function heroToken(kind: string, px: number): HTMLElement {
  const t = el('i', 'rkToken');
  t.style.setProperty('--tk', `${px}px`);
  t.append(sigil(arcanaOf(kind).trait, '100%'));
  return t;
}

/** The face of a hero's tarot card: its silhouette behind its class sigil, never its figure. `px` is about the card's width. */
export function tarotFace(kind: string, px: number): HTMLElement {
  const a = arcanaOf(kind);
  const card = el('div', 'tarotCard');
  card.style.setProperty('--cls', a.colour);
  card.append(el('span', 'tarotNum', a.numeral));
  const heart = el('div', 'tarotHeart');
  const sil = portrait(UNITS[kind].sheet, Math.max(48, Math.round(px * 0.9)));
  sil.className = 'tarotShadow';
  // (RELEASE-ART: the class's painted sigil, burned in light over a faint silhouette, in place of the pack's glyph scaled up; the class's
  // small icon is in the sigil now, so it goes)
  heart.append(sil, sigil(a.trait));
  card.append(heart, el('span', 'tarotTrait', TRAITS[a.trait]?.name ?? ''));
  return card;
}

/** The back every card shows before it turns. */
export function tarotBack(): HTMLElement {
  const card = el('div', 'tarotCard back');
  card.style.setProperty('--cls', '#e9c46a');
  const heart = el('div', 'tarotHeart');
  heart.append(strip(0, 'glyph', '72cqw', 'glyph'), el('b', 'tarotQ', '?'));
  card.append(heart);
  // (COSMETICS: Starfall summons, when owned and chosen)
  if (starfallWorn()) starfallBack(card);
  return card;
}

/** A hero's card once its figure has been revealed (a join, after its scene). */
export function heroCard(kind: string, px: number): HTMLElement {
  const fig = el('div', 'tarotFig');
  fig.style.setProperty('--cls', arcanaOf(kind).colour);
  fig.append(portrait(UNITS[kind].sheet, Math.max(64, Math.round(px * 1.2))));
  return fig;
}

/** What a pull's card says under it: the name, what it gave, and its bar (green to join, gold to the next rank). */
export function pullInfo(m: Meta, p: Pull): HTMLElement {
  const info = el('div', 'tarotInfo');
  // (a new hero's card carries its title under its name, BENCH-TITLES; a shard card keeps the name alone)
  info.append(p.isNew ? titleLine(p.kind, 'b', 'tarotName', true) : el('b', 'tarotName', heroName(p.kind)));
  const n = p.unlock ?? p.shards;
  const gain = p.isNew ? (p.lucky ? 'Lucky! Answers at once' : 'Answers your call') : p.crowns ? `+${p.crowns} crowns` : `${p.lucky ? 'Lucky! ' : ''}+${p.unlock ? pleas(n) : oaths(n)}`;
  info.append(el('em', 'tarotGain', gain));
  if (p.isNew) return info;
  const bar = el('span', 'tarotBar');
  const fill = el('i');
  let part: number;
  let label: string;
  if (p.unlock && p.need) {
    part = p.have! / p.need;
    label = `${p.have}/${p.need} to join`;
    bar.setAttribute('aria-label', `${heroClassLabel(p.kind)} recruitment`);
  } else {
    // (a hero owned: its shards towards the next rank, as they stand now)
    const rank = rankOf(m, p.kind);
    const got = m.shards[p.kind] ?? 0;
    const from = rank ? RANK_SHARDS[rank - 1] : 0;
    const to = RANK_SHARDS[rank];
    part = to ? (got - from) / (to - from) : 1;
    label = to ? `rank ${rank + 1}: ${got}/${to}` : 'top rank';
    info.classList.add('rankShard');
  }
  fill.style.width = `${Math.max(0, Math.min(1, part)) * 100}%`;
  bar.append(fill);
  info.append(bar, el('small', 'tarotBarLabel', label));
  return info;
}

const reducedMotion = (): boolean => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** SUMMON-SMOOTH: where a reveal stands: a holder of its own on the body, made once (it lays nothing out itself), so a reveal opening
 *  and closing puts nothing on the body and takes nothing off it. The page's rules that ask the body what its children are
 *  (`body:has(> …)`, pixel.css) were asked again at each, and every element under the screens they name was given its style anew.
 *  The body says a reveal is up by its class `revealUp`. */
function revealHost(): HTMLElement {
  let host = document.getElementById('revealHost');
  if (!host) {
    host = el('div');
    host.id = 'revealHost';
    host.style.display = 'contents';
    document.body.append(host);
  }
  return host;
}

/** SUMMON-SMOOTH: a hero's painting and battle sheet decoded ahead of its reveal (a draw knows who is coming while its cards are still
 *  being read), so the reveal opens on pictures that are ready and does not decode them as it starts. The painting is kept for the
 *  reveal to use; a few at most. */
const warmed = new Map<string, HTMLImageElement>();
export function warmReveal(kind: string): void {
  const def = UNITS[kind];
  if (!def || warmed.has(kind) || warmed.size >= 10) return;
  // (and its sprite's crop found, a moment after the sheet is in, in a turn of its own)
  void sheetDecoded(def.sheet).then(() => window.setTimeout(() => revealCrop(def.sheet), 0));
  const art = heroArtwork(kind, true);
  warmed.set(kind, art);
  void art.decode?.().catch(() => undefined);
}

/** The first-time reveal of a hero: a full-screen scene over everything but a cinematic. A tap (after the first moments, so a
 *  double tap cannot pass it) goes to the hero in full view with its name; a tap then closes it, and the hero is marked seen.
 *  `hold` (the screenshot tools) stops the scene at a beat. `onward` (SUMMON-SHOW: a hero of a draw with another still to come) closes
 *  the scene by itself that long after the hero is in full view; the last hero of a draw has none, and is held until a tap. */
export function firstReveal(meta: Meta, kind: string, opts: { lucky?: boolean; hold?: 1 | 2 | 3 | 4; onward?: number } = {}): Promise<void> {
  const def = UNITS[kind];
  const a = arcanaOf(kind);
  const reduced = reducedMotion();
  const root = el('div', `tarotReveal${reduced ? ' calm' : ''}`);
  root.setAttribute('role', 'dialog');
  root.setAttribute('aria-label', answersCall(heroTitle(kind)));
  root.style.setProperty('--cls', a.colour);
  root.style.background = `linear-gradient(#02080588, #02080566 46%, #020906ed 90%), url("${sanctumUrl}") center / cover`;
  const heading = el('div', 'trHeading', 'The ravens return');
  const charge = el('div', 'trCharge');
  const beam = el('div', 'trBeam');
  const impact = el('div', 'trImpact');
  // (SUMMON-SHOW: the show rendered in Blender, once its sheets are in: the charge, the rift, the burst and the aftermath, laid between
  //  the painting and the battle sprite; the older pieces stay for a page whose sheets have not loaded, and the drawn rays are not made)
  const fx = !reduced && summonFxReady() ? new HeroShow() : null;
  const rays = fx ? el('canvas', 'trRays') : raysCanvas();
  const stage = el('div', 'trStage');
  const actor = summoner();
  const flash = el('div', 'trFlash');
  const burst = strip(a.row, 'burst', '240px', 'trBurst once');
  const ring = strip(a.row, 'circle', '200px', 'trRing');
  const halo = strip(a.row, 'glyph', '210px', 'trHalo');
  const artwork = warmed.get(kind) ?? heroArtwork(kind, true);
  warmed.delete(kind);
  artwork.className = 'trArtwork';
  // The art decodes during the charge; the battle sprite remains available if the illustration cannot load.
  void artwork.decode().catch(() => { artwork.hidden = true; });
  const showcase = revealSprite(def.sheet, reduced);
  const sparks = el('div', 'trSparks');
  for (let i = 0; i < 18; i++) {
    const spark = el('i');
    spark.style.cssText = `--x:${8 + (i * 37) % 84}%;--y:${8 + (i * 23) % 75}%;--delay:${-(i % 7) * .4}s`;
    sparks.append(spark);
  }
  const plate = el('div', 'trPlate');
  plate.append(
    el('small', 'trKicker', opts.lucky ? 'A lucky raven' : 'A new ally answers your call'),
    titleLine(kind, 'h3', '', true),
    el('span', 'trTitle', `${def.name} · ${a.title}`),
    el('p', 'trRole', def.role),
    el('span', 'trJoin', 'Answers your call'),
  );
  const lead = el('p', 'trLead', opts.lucky ? 'A raven returns gilded…' : 'A raven returns with a reply…');
  const hint = el('small', 'trHint', 'Tap to skip');
  if (fx) root.classList.add('bfx');
  // (ART-WIRE-7: the painted summoning dais the new hero lands on, in place of the plain ring under its feet)
  const dais = el('img', 'trDais') as HTMLImageElement;
  dais.src = daisUrl;
  dais.alt = '';
  stage.append(charge, beam, halo, artwork, ...(fx ? [fx.el] : []), ring, impact, dais, showcase.canvas, burst, sparks);
  root.append(rays, actor, heading, lead, stage, plate, flash, hint);
  // (CLOSE-SCREENS: a moment, laid over whatever is up; it is the player's to dismiss)
  const leave = openScreen('tarot', () => undefined, { kind: 'moment' });
  revealHost().append(root);
  document.body.classList.add('revealUp');
  if (fx) {
    fx.fit(stage.clientWidth, stage.clientHeight);
    fx.start();
  }
  duck(true, 'reveal');
  let at = performance.now();
  const set = (n: number) => {
    root.dataset.stage = `${n}`;
    actor.dataset.pose = n === 1 ? 'cast' : n < 4 ? 'shield' : 'idle';
    if (n >= 3) showcase.start(n === 3);
    // (COSMETICS: Starfall's burst as the hero arrives)
    if (n === 3 && starfallWorn()) starfallBurst(stage, 'sfBurstHero');
    if (n === 4) {
      hint.textContent = 'Tap to continue';
      at = performance.now();
    }
  };
  const beats = reduced ? CALM_BEATS : BEATS;
  const timers: number[] = [];
  set(1);
  if (!reduced) playSfx('riseSummon');
  for (let n = 2; n <= 4; n++) {
    if (opts.hold && n > opts.hold) break;
    timers.push(window.setTimeout(() => {
      set(n);
      if (n === 2) playSfx('stingSummon');
      if (n === 3 && !reduced) playSfx('slam');
    }, beats[n - 1]));
  }
  return new Promise((done) => {
    let closed = false;
    const close = (): void => {
      if (closed) return;
      closed = true;
      timers.forEach((t) => window.clearTimeout(t));
      hushSummon();
      markHeroSeen(meta, kind);
      saveMeta(meta);
      duck(false, 'reveal');
      showcase.stop();
      fx?.stop();
      root.remove();
      if (!revealHost().childElementCount) document.body.classList.remove('revealUp');
      leave();
      done();
    };
    // (SUMMON-SHOW: a hero with another still to come goes on by itself once it has been seen in full)
    const onward = (): void => {
      if (opts.onward !== undefined && !opts.hold) timers.push(window.setTimeout(close, opts.onward));
    };
    if (opts.onward !== undefined && !opts.hold) timers.push(window.setTimeout(onward, beats[3]));
    root.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      // (the first moments of the scene, and of its last beat, let a tap go: a double tap cannot skip the hero)
      if (performance.now() - at < SKIP_GUARD_MS) return;
      if (root.dataset.stage !== '4') {
        timers.forEach((t) => window.clearTimeout(t));
        timers.length = 0;
        hushSummon();
        if (root.dataset.stage === '1') playSfx('stingSummon');
        root.classList.add('skipped');
        fx?.skip();
        set(4);
        onward();
        return;
      }
      close();
    });
  });
}

// The reveals wait in one line, one after another; a hero already waiting (or seen) is not queued twice.
let line: Promise<void> = Promise.resolve();
const waiting = new Set<string>();
let playing = 0;

/** Queue a hero's first reveal. `force`: a pull's join plays whatever the list says (it has just joined). Resolves when it has played. */
export function queueReveal(meta: Meta, kind: string, opts: { lucky?: boolean; force?: boolean; onward?: number } = {}): Promise<void> {
  if (waiting.has(kind) || (!opts.force && heroSeen(meta, kind)) || !UNITS[kind]) return line;
  waiting.add(kind);
  line = line.then(async () => {
    playing++;
    try {
      // (RECAP-REVEAL: a hero earned by a deed walks in to the keep instead)
      // (RAVENS stage 2: one who answered the Rookery's ravens arrives as an earned hero does, at the overlook by the campfire, but its
      // raven home first with its token and its reply; the summoner's chamber, `firstReveal`, no longer plays)
      if (opts.force || !heroSeen(meta, kind)) await (arrivalOf(kind, opts.force) === 'earned' ? earnedArrival(meta, kind) : earnedArrival(meta, kind, { raven: { lucky: opts.lucky, token: heroToken(kind, 46) }, onward: opts.onward }));
    } finally {
      playing--;
      waiting.delete(kind);
    }
  });
  return line;
}

/** Play the reveal of every hero owned and not yet seen (one that joined in play, or one whose reveal was missed). */
export function revealUnseen(meta: Meta): Promise<void> {
  for (const kind of unseenHeroes(meta)) void queueReveal(meta, kind);
  return line;
}

/** Whether a reveal is showing or waiting. */
export const revealing = (): boolean => playing > 0 || waiting.size > 0;

// The styles (the page's palette: brass, emerald, parchment).
const css = `
.tarotReveal .trFlash { position: absolute; inset: 0; pointer-events: none; opacity: 0; background: radial-gradient(ellipse at 54% 52%, #fffef1, #fff4bbcc 25%, #ffeaa000 75%); }
.tarotReveal[data-stage="2"] .trFlash { animation: summonFlash .7s ease-out both; }
@keyframes summonFlash { 0% { opacity: 0; } 12% { opacity: .95; } 100% { opacity: 0; } }
.tarotReveal.calm .trFlash, .tarotReveal.skipped .trFlash { display: none; }
/* SUMMON-SHOW: with the Blender show, its pieces take the place of the pack's strips and the drawn charge, beam, sparks and rays,
   and the flash comes with the arrival's burst rather than the rift */
.tarotReveal.bfx :is(.trCharge, .trBeam, .trImpact, .trBurst, .trRing, .trHalo, .trSparks, .trRays) { display: none; }
.tarotReveal.bfx[data-stage="2"] .trFlash { animation: none; }
.tarotReveal.bfx[data-stage="3"] .trFlash { animation: summonFlashSoft .35s ease-out both; }
@keyframes summonFlashSoft { 0% { opacity: 0; } 12% { opacity: .4; } 100% { opacity: 0; } }
.tarotReveal.bfx .sfxHero { z-index: 1; }
.tarotReveal .summonerActor { z-index: 1; }
.tarotReveal .trStage, .tarotReveal .trPlate { z-index: 2; }

.tarotStrip { display: block; background-image: url("${arcanaUrl}"); background-repeat: no-repeat; image-rendering: pixelated; background-position-x: var(--sx); animation: tarotStrip 0.9s steps(6) infinite; }
.tarotStrip.once { animation: none; background-position-x: var(--sx); }
.tarotReveal[data-stage="2"] .tarotStrip.once { animation: tarotOnce 0.5s steps(4, jump-none) forwards; }
@keyframes tarotOnce { from { background-position-x: var(--sx); } to { background-position-x: var(--lx); } }
@keyframes tarotStrip { from { background-position-x: var(--sx); } to { background-position-x: var(--ex); } }
.tarotCard { position: relative; aspect-ratio: 2 / 3; width: 100%; background: radial-gradient(ellipse at 50% 46%, color-mix(in srgb, var(--cls) 34%, transparent), transparent 62%), linear-gradient(#10261d, #07140f); border-radius: 4px; overflow: hidden; container-type: inline-size; }
.tarotCard::after { content: ''; position: absolute; inset: 0; background: url(ui/tarot-frame.png) center / 100% 100% no-repeat; image-rendering: pixelated; pointer-events: none; }
.tarotCard .tarotNum { position: absolute; top: 13.5%; left: 0; right: 0; text-align: center; font: 900 9cqw/1 var(--display); color: #f1d38c; text-shadow: 0 1px 0 #000; z-index: 2; }
.tarotCard .tarotHeart { position: absolute; inset: 18% 10% 22%; display: grid; place-items: center; }
.tarotCard .tarotHeart > * { grid-area: 1 / 1; }
.tarotCard .glyph { filter: drop-shadow(0 0 4px var(--cls)); }
.tarotCard .tarotIcon { image-rendering: pixelated; filter: drop-shadow(0 0 3px var(--cls)) drop-shadow(0 1px 0 #000); }
.tarotCard .tarotShadow { width: 92cqw; height: auto; image-rendering: pixelated; filter: brightness(0) drop-shadow(0 0 3px var(--cls)); opacity: .3; }
.tarotCard .tarotSigil { display: block; background-repeat: no-repeat; filter: drop-shadow(0 0 5px var(--cls)); }
.tarotCard .glyph { opacity: .55; }
.tarotCard .tarotIcon { width: 20cqw; height: 20cqw; align-self: end; margin-bottom: 6%; }
.tarotCard.back .glyph { opacity: 1; }
.tarotCard .tarotTrait { position: absolute; bottom: 12.5%; left: 12%; right: 12%; text-align: center; font: 700 8cqw/1 var(--display); color: #f1d38c; letter-spacing: .5px; text-transform: uppercase; z-index: 2; }
.tarotCard.back { background: radial-gradient(ellipse at 50% 46%, #2b6a4a, #0a1d15 65%); }
.tarotCard .tarotQ { font: 900 26cqw/1 var(--display); color: #ffe39a; text-shadow: 0 0 8px #e9c46a; }
.tarotResult { display: flex; flex-direction: column; align-items: center; min-width: 0; text-align: center; }
.tarotTurn { position: relative; width: 100%; aspect-ratio: 2 / 3; perspective: 700px; cursor: pointer; }
.tarotTurn > .tarotSide { position: absolute; inset: 0; backface-visibility: hidden; -webkit-backface-visibility: hidden; transition: transform .5s ease; }
.tarotTurn > .tarotSide.front { transform: rotateY(180deg); }
.tarotResult.up .tarotTurn > .tarotSide.back { transform: rotateY(-180deg); }
.tarotResult.up .tarotTurn > .tarotSide.front { transform: rotateY(0); }
.tarotTurn:focus-visible { outline: 2px solid #c1ffd1; outline-offset: 2px; }
.tarotInfo { display: flex; flex-direction: column; align-items: center; gap: 2px; width: 100%; visibility: hidden; }
.tarotResult.up .tarotInfo { visibility: visible; }
.tarotInfo .tarotName { margin-top: 3px; color: #ffe4a4; font: 900 11px/1.1 var(--display); overflow-wrap: anywhere; min-height: 2.2em; display: flex; align-items: center; justify-content: center; }
/* (FIRST-HOUR: a new hero's name and title are stacked; as flex items in a row they ran together, "RaviKindler of Pyres") */
.tarotInfo .tarotName.htStack { flex-direction: column; }
.tarotInfo .tarotGain { color: #b8eac2; font: 700 11px var(--body); font-style: normal; }
.tarotInfo .tarotBar { display: block; width: 92%; height: 5px; background: #06120d; border: 1px solid #6c7749; }
.tarotInfo .tarotBar i { display: block; height: 100%; background: linear-gradient(#ceefab, #4f9e70); }
.tarotInfo.rankShard .tarotBar i { background: linear-gradient(#ffe39a, #b8862f); }
.tarotInfo .tarotBarLabel { color: #c9d4c4; font: 11px var(--body); }
.tarotResult.joined .tarotName { color: #fff2c4; }
.tarotResult.joined .tarotGain { color: #ffd76a; }
.tarotFig { position: relative; width: 100%; height: 100%; display: grid; place-items: end center; overflow: hidden; background: radial-gradient(ellipse at 50% 70%, color-mix(in srgb, var(--cls) 45%, transparent), transparent 65%), linear-gradient(#15382a, #08170f); border: 2px solid #e8c56c; border-radius: 4px; box-shadow: 0 0 10px #e8c56c88; }
.tarotFig canvas { width: 118%; image-rendering: pixelated; margin-bottom: 8%; }
#gacha #reveal.tarotSpread { display: grid !important; grid-template-columns: repeat(5, minmax(0, 1fr)) !important; gap: 12px 6px; padding: 4px 0 8px; }
/* UX-FIXES (#19): repeats turned to crowns are bare small cards, told in the totals. SUMMON-SHOW: the new heroes come after every shard, on a row of their own */
#gacha #reveal.tarotSpread .tarotResult.dupe .tarotInfo { display: none; }
#gacha #reveal .tarotTotals { grid-column: 1 / -1; margin: 2px 0 0; padding: 8px 10px; border-top: 1px solid #d5b56c70; border-bottom: 1px solid #d5b56c40; background: linear-gradient(90deg, #05130fb0, #05130fe0 50%, #05130fb0); }
#gacha #reveal .tarotTotals[hidden] { display: none; }
#gacha #reveal .tarotTotals h3, #gacha #reveal .tarotHeroes h3 { margin: 0 0 6px; text-align: center; font: 700 11px var(--display); letter-spacing: 2px; text-transform: uppercase; color: #e6ca87; }
#gacha #reveal .tarotTotals ul { list-style: none; margin: 0; padding: 0; display: grid; gap: 3px; }
#gacha #reveal .tarotTotals li { display: grid; grid-template-columns: 28px auto 1fr auto; align-items: center; gap: 0 8px; font: 13px/1.2 var(--body); color: #c9d8c5; }
#gacha #reveal .tarotTotals li canvas { width: 28px; height: 28px; image-rendering: pixelated; }
#gacha #reveal .tarotTotals li b { color: #ffe4a4; font: 900 13px var(--display); white-space: nowrap; }
#gacha #reveal .tarotTotals li span { min-width: 0; overflow-wrap: anywhere; }
#gacha #reveal .tarotTotals li em { font: italic 700 12px var(--display); color: #ffd76a; }
#gacha #reveal .tarotTotals li.lucky b { color: #fff2c4; text-shadow: 0 0 6px #e9c46a; }
#gacha #reveal .tarotHeroes { grid-column: 1 / -1; display: flex; flex-wrap: wrap; justify-content: center; gap: 10px 12px; padding-top: 4px; }
#gacha #reveal .tarotHeroes h3 { flex: 0 0 100%; }
#gacha #reveal.tarotSpread .tarotHeroes .tarotResult { width: 110px; animation: tarotJoin .5s cubic-bezier(.16,1,.3,1) both; }
@keyframes tarotJoin { from { opacity: 0; transform: translateY(14px) scale(.9); } to { opacity: 1; transform: none; } }
#gacha #reveal.tarotSingle .tarotHeroes { width: min(230px, 62vw); }
#gacha #reveal.tarotSingle .tarotHeroes .tarotResult { width: 100%; }
#gacha #reveal.tarotSingle { display: flex !important; justify-content: center; padding: 4px 0 8px; }
#gacha #reveal.tarotSingle .tarotResult { width: min(230px, 62vw); }
#gacha #reveal.tarotSingle .tarotName { font-size: 20px; min-height: 0; margin-top: 8px; }
#gacha #reveal.tarotSingle .tarotGain { font-size: 16px; }
#gacha #reveal.tarotSingle .tarotBar { height: 7px; }
#gacha #reveal.tarotSingle .tarotBarLabel { font-size: 13px; }
@media (prefers-reduced-motion: reduce) {
  #gacha #reveal .tarotHeroes .tarotResult { animation: none !important; }
  .tarotTurn > .tarotSide { transition: opacity .3s; transform: none !important; }
  .tarotTurn > .tarotSide.front { opacity: 0; }
  .tarotResult.up .tarotTurn > .tarotSide.front { opacity: 1; }
  .tarotResult.up .tarotTurn > .tarotSide.back { opacity: 0; }
}

/* The chamber charges before the full illustration and the real battle sprite arrive together. */
.tarotReveal { position: fixed; inset: 0; z-index: 44; display: flex; flex-direction: column; align-items: center; overflow: hidden; touch-action: none; background: #030a07; color: #ffe4a4; }
.tarotReveal::after { content: ''; position: absolute; inset: 0; box-shadow: inset 0 0 90px 24px #0008; pointer-events: none; }
.tarotReveal .trHeading { position: absolute; top: max(30px, 5%); z-index: 3; text-align: center; font: 700 12px var(--display); letter-spacing: 4px; text-transform: uppercase; color: #e6ca87; }
.tarotReveal .trHeading::after { content: ''; display: block; width: 110px; height: 1px; margin: 14px auto; background: linear-gradient(90deg, transparent, #edca77, transparent); }
.tarotReveal .trRays { position: absolute; inset: -40%; width: 180%; height: 180%; opacity: 0; transition: opacity .6s; }
.tarotReveal .trLead { position: absolute; top: 21%; z-index: 3; margin: 0; font: italic 700 18px var(--display); color: #e9d6a5; transition: opacity .3s; text-align: center; padding: 0 24px; }
.tarotReveal .trStage { position: absolute; top: 12%; bottom: 26%; width: min(100%, 440px); display: grid; place-items: center; }
.tarotReveal .trStage > * { position: absolute; pointer-events: none; }
.tarotReveal .trArtwork { top: 0; height: 94%; width: 86%; object-fit: contain; opacity: 0; transform: translateY(20px) scale(.93); filter: brightness(2); transition: opacity .5s, transform 1.1s cubic-bezier(.16,1,.3,1), filter 1s; mask-image: linear-gradient(#000 85%, transparent); }
.tarotReveal .trCharge { width: 220px; height: 220px; bottom: 8%; border-radius: 50%; background: radial-gradient(ellipse, #fff7d799, color-mix(in srgb, var(--cls) 45%, transparent) 35%, transparent 70%); animation: trGather 1.4s ease-in both; }
@keyframes trGather { from { transform: scale(.3); opacity: .15; } to { transform: scale(1.5); opacity: 1; } }
.tarotReveal .trBeam { width: 16%; inset-block: -5% 4%; background: linear-gradient(90deg, transparent, #fffbe8cc, transparent); filter: blur(6px); opacity: 0; transform-origin: 50% 100%; }
.tarotReveal .trImpact { width: 80%; height: 15%; bottom: -1%; border: 2px solid #ffe9b3; border-radius: 50%; opacity: 0; box-shadow: 0 0 22px #f5c66a80; }
.tarotReveal .trBurst { opacity: 0; bottom: 1%; pointer-events: none; filter: drop-shadow(0 0 12px var(--cls)); }
.tarotReveal .trRing { bottom: -5%; opacity: 0; transform: scaleY(.4) scaleX(1.4); transition: opacity .5s; }
.tarotReveal .trDais { bottom: 2%; width: min(70%, 300px); height: auto; opacity: 0; transform: translateY(10px); transition: opacity .5s, transform .6s cubic-bezier(.16,1,.3,1); filter: drop-shadow(0 6px 8px #000b); z-index: 1; }
.tarotReveal:is([data-stage="3"], [data-stage="4"]) .trDais { opacity: 1; transform: none; }
/* (the hero stands on the dais's top face, clear of the name plate below) */
.tarotReveal .trStage > .trFigure { bottom: 11%; }
.tarotReveal .trHalo { top: 20%; opacity: 0; transition: opacity .8s; filter: drop-shadow(0 0 25px var(--cls)); }
.tarotReveal .trFigure { bottom: 0; left: 50%; image-rendering: pixelated; opacity: 0; translate: -50% 0; transform: translateY(20px); filter: drop-shadow(0 0 7px var(--cls)) drop-shadow(0 5px 3px #000); transition: opacity .3s, transform .5s cubic-bezier(.2,.9,.3,1.2); z-index: 2; }
.tarotReveal .trSparks { inset: 0; opacity: 0; transition: opacity .5s; }
.tarotReveal .trSparks i { position: absolute; left: var(--x); top: var(--y); width: 2px; height: 5px; background: #ffe7a6; box-shadow: 0 0 6px #edc05c; border-radius: 50%; animation: trEmber 3.2s var(--delay) linear infinite; }
@keyframes trEmber { from { transform: translateY(35px); } to { transform: translateY(-35px); } }
.tarotReveal .trPlate { position: absolute; bottom: max(7%, calc(env(safe-area-inset-bottom) + 44px)); width: calc(100% - 32px); max-width: 400px; padding: 14px 10px; text-align: center; opacity: 0; transform: translateY(12px); transition: opacity .4s, transform .6s cubic-bezier(.16,1,.3,1); border: 0; border-top: 1px solid #d5b56c90; border-bottom: 1px solid #d5b56c60; background: linear-gradient(90deg, #05130fd9, #05130ff5 50%, #05130fd9); box-shadow: 0 8px 28px #0006; }
.tarotReveal .trPlate h3 { margin: 8px 0 5px; font: 900 clamp(25px, 8vw, 36px)/1.1 var(--display); color: #ffe7a6; text-wrap: balance; text-shadow: 0 2px 0 #3a2410, 0 0 18px #f1cc6750; }
.tarotReveal .trKicker { display: block; font: 700 10px var(--display); letter-spacing: 2px; text-transform: uppercase; color: #e9c578; }
.tarotReveal .trTitle { display: block; font: 700 12px var(--body); color: #b8cabe; letter-spacing: 1px; }
.tarotReveal .trRole { margin: 6px 8px 0; font: 13px/1.2 var(--body); color: #c9d8c5; }
.tarotReveal .trJoin { display: block; margin-top: 9px; font: italic 14px var(--display); color: #f2deb0; }
.tarotReveal .trHint { position: absolute; bottom: calc(env(safe-area-inset-bottom) + 20px); z-index: 3; color: #a7b4a8; font: 11px var(--body); letter-spacing: 2px; text-transform: uppercase; }
.tarotReveal[data-stage="2"] .trRays, .tarotReveal[data-stage="3"] .trRays, .tarotReveal[data-stage="4"] .trRays { opacity: 1; animation: trSpin 32s linear infinite; }
@keyframes trSpin { to { rotate: 360deg; } }
.tarotReveal[data-stage="2"] .trBeam { animation: trBeam .8s ease-out both; }
@keyframes trBeam { 0% { opacity: 0; transform: scaleX(.2); } 20% { opacity: 1; transform: scaleX(2); } 100% { opacity: 0; transform: scaleX(.4); } }
.tarotReveal[data-stage="2"] .trBurst { opacity: 1; }
.tarotReveal:not([data-stage="1"]) .trCharge { display: none; }
.tarotReveal:is([data-stage="3"], [data-stage="4"]) .trArtwork { opacity: 1; transform: none; filter: brightness(1); }
.tarotReveal[data-stage="3"] .trStage { animation: trLand .35s ease-out; }
@keyframes trLand { 0%, 100% { transform: translateY(0); } 22% { transform: translateY(4px); } 55% { transform: translateY(-2px); } }
.tarotReveal[data-stage="3"] .trImpact { animation: trShock .65s ease-out both; }
@keyframes trShock { from { opacity: .9; transform: scale(.3); } to { opacity: 0; transform: scale(1.6); } }
.tarotReveal:is([data-stage="3"], [data-stage="4"]) .trRing { opacity: 0; }
.tarotReveal:is([data-stage="3"], [data-stage="4"]) .trHalo { opacity: .35; }
.tarotReveal:is([data-stage="3"], [data-stage="4"]) .trFigure { opacity: 1; transform: none; }
.tarotReveal:is([data-stage="3"], [data-stage="4"]) .trSparks { opacity: .75; }
.tarotReveal:is([data-stage="3"], [data-stage="4"]) .trLead { opacity: 0; }
.tarotReveal:is([data-stage="3"], [data-stage="4"]) .trBurst { opacity: 0; transition: opacity .4s; }
.tarotReveal[data-stage="4"] .trPlate { opacity: 1; transform: none; }
.tarotReveal.calm *, .tarotReveal.skipped * { animation: none !important; transition-duration: .35s !important; transition-delay: 0s !important; }
.tarotReveal.calm :is(.trRays, .trBurst, .trCharge, .trBeam, .trImpact, .trSparks), .tarotReveal.skipped :is(.trCharge, .trBeam, .trImpact) { display: none; }
.tarotReveal.calm .trFigure, .tarotReveal.calm .trArtwork, .tarotReveal.calm .trPlate { transform: none !important; }

`;
const style = document.createElement('style');
style.textContent = css;
document.head.append(style);

// (the screenshot tools reach the reveal here, as they reach the hall by `__hall`)
toolHook('__tarot', { firstReveal, queueReveal, revealUnseen });
