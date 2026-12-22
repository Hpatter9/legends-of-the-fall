// The arrival of a hero earned by a deed (RECAP-REVEAL, `sim/heroArrival.ts`): no summoner and no chamber. The keep's overlook at
// dusk (the camp's own painting), the deed that earned the hero named at the top, then the hero walks in along the rampart, its
// painted art rises behind it as it plants its feet and strikes once, and the plate gives its name, title and "Joins your company".
// It keeps the summoning reveal's manners: the same skip guard, a tap to the end and a tap to close, the hero marked seen on the
// close, the music ducked while it shows, and with reduced motion a calm fade with no walk.

import { UNITS } from './sim/units';
import { heroName, heroTitle } from './sim/heroNames';
import { saveMeta, type Meta } from './sim/meta';
import { markHeroSeen } from './sim/heroesSeen';
import { traitsOf, TRAITS } from './sim/traits';
import { deedLine } from './sim/heroArrival';
import { auraOf } from './render/auraStyles';
import { revealCrop, revealSprite } from './render/revealSprite';
import { sheetDecoded } from './render/sheets';
import { heroArtwork } from './heroArtwork';
import { titleLine } from './heroTitleView';
import { duck, play as playSfx } from './render/sound';
import { SKIP_GUARD_MS } from './render/summonRules';
import overlookUrl from './art/camp/overlook.png';
import { openScreen } from './screens';
import { toolHook } from './toolHooks';
import { answersCall } from './ravenWords';
import { letterOf } from './ravenLetters';
import { starfallBurst, starfallWorn } from './starfall';

/** The arrival's beats (ms): the deed and the road, the hero walking in, the hero arriving (its art, one strike), the plate. */
export const ARRIVAL_BEATS = [0, 600, 2300, 3100] as const;
/** With reduced motion: no walk, a calm fade to the hero and its name. */
export const CALM_ARRIVAL_BEATS = [0, 0, 700, 700] as const;

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = ''): HTMLElementTagNameMap[K] => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text) e.textContent = text;
  return e;
};
const hex = (c: number): string => `#${c.toString(16).padStart(6, '0')}`;
const reducedMotion = (): boolean => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** SUMMON-SMOOTH: a hero's painting and battle sheet decoded ahead of its arrival (a draw knows who answers while its ravens are still
 *  flying), so the arrival opens on pictures that are ready and does not decode them as it starts. The painting is kept for the arrival
 *  to use; a few at most. */
const warmed = new Map<string, HTMLImageElement>();
export function warmArrival(kind: string): void {
  const def = UNITS[kind];
  if (!def || warmed.has(kind) || warmed.size >= 10) return;
  // (and its walking sprite's crop found, a moment after the sheet is in, in a turn of its own)
  void sheetDecoded(def.sheet).then(() => window.setTimeout(() => revealCrop(def.sheet, true), 0));
  const art = heroArtwork(kind, true);
  warmed.set(kind, art);
  void art.decode?.().catch(() => undefined);
}

/** RAVENS stage 2: a hero who answered the Rookery's ravens arrives here too: its raven comes home with its token and its last reply
 *  in place of the deed, then the same walk in by the campfire. */
export interface RavenHome {
  lucky?: boolean;
  /** The token its raven carries (`heroToken`, a stand-in until stage 4's). */
  token: HTMLElement;
}

/** SUMMON-SMOOTH: an arrival stands in the reveals' own holder on the body (`#revealHost`, made once), so one opening and closing puts
 *  nothing on the body and takes nothing off it; the body says a reveal is up by its class `revealUp`. */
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

/** An earned hero's first reveal, full screen. Resolves when it is closed (and the hero is marked seen). `hold` (the screenshot
 *  tools) stops the scene at a beat. `raven`: a hero who answered the ravens (its token and reply at the top). `onward` (a hero of a
 *  draw with another still to come) closes it by itself that long after the hero is in full view. */
export function earnedArrival(meta: Meta, kind: string, opts: { hold?: 1 | 2 | 3 | 4; raven?: RavenHome; onward?: number } = {}): Promise<void> {
  const def = UNITS[kind];
  const reduced = reducedMotion();
  const colour = hex(auraOf(kind).colour);
  const [origin, trait] = traitsOf(kind);
  const title = [origin && TRAITS[origin]?.name, trait && TRAITS[trait]?.name].filter(Boolean).join(' · ');
  const root = el('div', `earnedArrival${reduced ? ' calm' : ''}`);
  root.setAttribute('role', 'dialog');
  root.setAttribute('aria-label', answersCall(heroTitle(kind)));
  root.style.setProperty('--cls', colour);
  root.style.backgroundImage = `linear-gradient(#020805aa, #02080522 34%, #02080511 55%, #020906f0 92%), url("${overlookUrl}")`;
  const raven = opts.raven;
  const deed = el('div', `eaDeed${raven ? ' raven' : ''}`);
  if (raven) {
    // (the raven home with the hero's token, and its reply: "I come…")
    const reply = letterOf(kind, 'coming');
    deed.append(raven.token, el('small', '', raven.lucky ? 'A lucky raven returns' : 'A raven returns'), el('b', '', reply ? `“${reply}”` : answersCall(heroTitle(kind))));
  } else deed.append(el('small', '', 'A deed done'), el('b', '', deedLine(kind) ?? 'Earned in the field'));
  const lead = el('p', 'eaLead', raven ? `${heroName(kind)} rides for the keep…` : 'Word of the deed has reached the road…');
  const stage = el('div', 'eaStage');
  const light = el('div', 'eaLight');
  const artwork = warmed.get(kind) ?? heroArtwork(kind, true);
  warmed.delete(kind);
  artwork.className = 'eaArtwork';
  // (the art decodes while the hero walks; the battle sprite stays if the illustration cannot load)
  void artwork.decode().catch(() => { artwork.hidden = true; });
  const showcase = revealSprite(def.sheet, reduced, { walk: true });
  const walker = el('div', `eaWalker${showcase.facesRight ? '' : ' flip'}`);
  walker.append(showcase.canvas);
  const dust = el('div', 'eaDust');
  stage.append(light, artwork, dust, walker);
  const plate = el('div', 'eaPlate');
  // (the name with its title under it, and the calling, as the summoning's plate has them: BENCH-TITLES)
  plate.append(el('small', 'eaKicker', raven ? (raven.lucky ? 'A lucky raven' : 'Your plea is answered') : 'Word of your deeds reached them'), titleLine(kind, 'h3', '', true), el('span', 'eaTitle', [def.name, title].filter(Boolean).join(' · ')), el('p', 'eaRole', def.role), el('span', 'eaJoin', 'Answers your call'));
  const hint = el('small', 'eaHint', 'Tap to skip');
  root.append(deed, lead, stage, plate, hint);
  // (CLOSE-SCREENS: a moment, laid over whatever is up; it is the player's to dismiss)
  const leave = openScreen('earned', () => undefined, { kind: 'moment' });
  revealHost().append(root);
  document.body.classList.add('revealUp');
  duck(true, 'reveal');
  let at = performance.now();
  const set = (n: number) => {
    root.dataset.stage = `${n}`;
    if (n === 2) showcase.walk();
    if (n >= 3) showcase.start(n === 3);
    // (COSMETICS: a hero who answered the ravens arrives in Starfall's burst, when it is worn, as the summoning's reveal had it)
    if (n === 3 && raven && starfallWorn()) starfallBurst(stage, 'sfBurstHero');
    if (n === 4) {
      hint.textContent = 'Tap to continue';
      at = performance.now();
    }
  };
  const beats = reduced ? CALM_ARRIVAL_BEATS : ARRIVAL_BEATS;
  const timers: number[] = [];
  set(1);
  for (let n = 2; n <= 4; n++) {
    if (opts.hold && n > opts.hold) break;
    timers.push(window.setTimeout(() => {
      set(n);
      if (n === 2 && !reduced) playSfx('steps');
      if (n === 3) playSfx('eliteSting');
    }, beats[n - 1]));
  }
  return new Promise((done) => {
    let closed = false;
    const close = (): void => {
      if (closed) return;
      closed = true;
      timers.forEach((t) => window.clearTimeout(t));
      markHeroSeen(meta, kind);
      saveMeta(meta);
      duck(false, 'reveal');
      showcase.stop();
      root.remove();
      if (!revealHost().childElementCount) document.body.classList.remove('revealUp');
      leave();
      done();
    };
    // (a hero of a draw with another still to come goes on by itself once it has been seen in full)
    const onward = (): void => {
      if (opts.onward !== undefined && !opts.hold) timers.push(window.setTimeout(close, opts.onward));
    };
    if (opts.onward !== undefined && !opts.hold) timers.push(window.setTimeout(onward, beats[3]));
    // (FIX-FIRST-HOUR: it closes as the tap ends, on its own click. Closed as the finger went down, that same tap's click fell on what
    // was under the scene: the draw page's "Send 1 raven", and a raven was gone. The tools' made-up taps have no click: they close at once)
    let leaving = false;
    root.addEventListener('click', () => leaving && close());
    root.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      // (the first moments of the scene, and of its last beat, let a tap go: a double tap cannot skip the hero)
      if (performance.now() - at < SKIP_GUARD_MS) return;
      if (root.dataset.stage !== '4') {
        timers.forEach((t) => window.clearTimeout(t));
        timers.length = 0;
        root.classList.add('skipped');
        set(4);
        onward();
        return;
      }
      if (e.isTrusted) leaving = true;
      else close();
    });
  });
}

// The styles (the page's palette: brass, emerald, parchment), the plate as the summoning's so the two read as one family.
const css = `
.earnedArrival { position: fixed; inset: 0; z-index: 44; display: flex; flex-direction: column; align-items: center; overflow: hidden; touch-action: none; color: #ffe4a4; background-color: #030a07; background-size: cover; background-position: 50% 100%; }
.earnedArrival::after { content: ''; position: absolute; inset: 0; box-shadow: inset 0 0 90px 24px #0008; pointer-events: none; }
.earnedArrival .eaDeed { position: absolute; top: calc(env(safe-area-inset-top) + max(26px, 4%)); z-index: 3; width: calc(100% - 32px); max-width: 400px; padding: 9px 12px; text-align: center; border-top: 1px solid #d5b56c90; border-bottom: 1px solid #d5b56c60; background: linear-gradient(90deg, #05130f00, #05130fd9 18%, #05130fd9 82%, #05130f00); animation: eaDrop .6s cubic-bezier(.16,1,.3,1) both; }
.earnedArrival .eaDeed small { display: block; font: 700 10px var(--display); letter-spacing: 3px; text-transform: uppercase; color: #e6ca87; }
.earnedArrival .eaDeed b { display: block; margin-top: 5px; font: 700 15px/1.25 var(--display); color: #fff0c4; text-wrap: balance; text-shadow: 0 1px 0 #000; }
.earnedArrival .eaDeed b::first-letter { text-transform: uppercase; }
.earnedArrival .eaDeed.raven { display: grid; grid-template-columns: auto 1fr; column-gap: 10px; align-items: center; text-align: left; padding: 6px 8px; border: 14px solid #0000; border-image: url("ravens/letter-paper.webp") 40 fill / 14px / 3px; background: none; filter: drop-shadow(0 3px 6px #000a); }
.earnedArrival .eaDeed.raven::after { content: ''; position: absolute; left: 50%; top: -22px; width: 62px; height: 35px; margin-left: -31px; background: url("ravens/seal-broken.webp") 0 0 / 100% 100% no-repeat; }
.earnedArrival .eaDeed.raven small { color: #7a3a1c; }
.earnedArrival .eaDeed.raven .rkToken { grid-row: span 2; animation: eaToken .9s cubic-bezier(.16,1,.3,1) both; }
.earnedArrival .eaDeed.raven b { font: italic 600 14px/1.3 var(--body); margin-top: 3px; color: #33210f; text-shadow: none; }
@keyframes eaToken { from { opacity: 0; transform: translateY(-40px) scale(.4) rotate(-30deg); } to { opacity: 1; transform: none; } }
@keyframes eaDrop { from { opacity: 0; transform: translateY(-10px); } to { opacity: 1; transform: none; } }
.earnedArrival .eaLead { position: absolute; top: 24%; z-index: 3; margin: 0; padding: 0 24px; text-align: center; font: italic 700 17px var(--display); color: #f0dfb4; text-shadow: 0 2px 6px #000; transition: opacity .4s; }
.earnedArrival .eaStage { position: absolute; top: 14%; bottom: 25%; width: min(100%, 440px); display: grid; place-items: center; }
.earnedArrival .eaStage > * { position: absolute; pointer-events: none; }
.earnedArrival .eaLight { width: 130%; height: 60%; bottom: -12%; border-radius: 50%; background: radial-gradient(ellipse, color-mix(in srgb, var(--cls) 40%, #ffe9b366), transparent 66%); opacity: 0; transition: opacity .8s; }
.earnedArrival .eaArtwork { top: 0; height: 94%; width: 86%; object-fit: contain; opacity: 0; transform: translateY(18px) scale(.95); transition: opacity .7s, transform 1.1s cubic-bezier(.16,1,.3,1); mask-image: linear-gradient(#000 85%, transparent); }
.earnedArrival .eaWalker { bottom: 0; left: 50%; translate: -50% 0; transform: translateX(-62vw); transition: transform 1.7s linear; z-index: 2; }
.earnedArrival .eaWalker.flip { scale: -1 1; }
.earnedArrival .eaWalker .trFigure { display: block; image-rendering: pixelated; filter: drop-shadow(0 0 7px var(--cls)) drop-shadow(0 5px 3px #000); }
.earnedArrival .eaDust { width: 200px; height: 26px; bottom: -6px; border-radius: 50%; background: radial-gradient(ellipse, #e8d3a088, transparent 70%); opacity: 0; }
.earnedArrival .eaPlate { position: absolute; bottom: max(7%, calc(env(safe-area-inset-bottom) + 44px)); z-index: 3; width: calc(100% - 32px); max-width: 400px; padding: 14px 10px; text-align: center; opacity: 0; transform: translateY(12px); transition: opacity .4s, transform .6s cubic-bezier(.16,1,.3,1); border-top: 1px solid #d5b56c90; border-bottom: 1px solid #d5b56c60; background: linear-gradient(90deg, #05130fd9, #05130ff5 50%, #05130fd9); box-shadow: 0 8px 28px #0006; }
.earnedArrival .eaPlate h3 { margin: 8px 0 5px; font: 900 clamp(25px, 8vw, 36px)/1.1 var(--display); color: #ffe7a6; text-wrap: balance; text-shadow: 0 2px 0 #3a2410, 0 0 18px #f1cc6750; }
.earnedArrival .eaKicker { display: block; font: 700 10px var(--display); letter-spacing: 2px; text-transform: uppercase; color: #e9c578; }
.earnedArrival .eaTitle { display: block; font: 700 12px var(--body); color: #b8cabe; letter-spacing: 1px; }
.earnedArrival .eaRole { margin: 6px 8px 0; font: 13px/1.2 var(--body); color: #c9d8c5; }
.earnedArrival .eaJoin { display: block; margin-top: 9px; font: italic 14px var(--display); color: #f2deb0; }
.earnedArrival .eaHint { position: absolute; bottom: calc(env(safe-area-inset-bottom) + 20px); z-index: 3; color: #c4cdc2; font: 11px var(--body); letter-spacing: 2px; text-transform: uppercase; text-shadow: 0 1px 3px #000; }
.earnedArrival:not([data-stage="1"]) .eaWalker { transform: none; }
.earnedArrival:is([data-stage="3"], [data-stage="4"]) .eaArtwork { opacity: 1; transform: none; }
.earnedArrival:is([data-stage="3"], [data-stage="4"]) .eaLight { opacity: .8; }
.earnedArrival:is([data-stage="3"], [data-stage="4"]) .eaLead { opacity: 0; }
.earnedArrival[data-stage="3"] .eaDust { animation: eaDust .7s ease-out both; }
@keyframes eaDust { from { opacity: .9; transform: scale(.4); } to { opacity: 0; transform: scale(1.5); } }
.earnedArrival[data-stage="4"] .eaPlate { opacity: 1; transform: none; }
.earnedArrival.calm *, .earnedArrival.skipped * { animation: none !important; transition-duration: .35s !important; transition-delay: 0s !important; }
.earnedArrival.calm .eaWalker, .earnedArrival.skipped .eaWalker { transform: none !important; transition: none !important; }
.earnedArrival.calm :is(.eaDust, .eaLead) { display: none; }
.earnedArrival.calm :is(.eaArtwork, .eaPlate) { transform: none !important; }
`;
const style = document.createElement('style');
style.textContent = css;
document.head.append(style);

// (the screenshot tools reach the arrival here)
toolHook('__earned', { earnedArrival });
