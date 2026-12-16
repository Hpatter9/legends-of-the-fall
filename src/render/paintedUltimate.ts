// Hero moments use the original ability paintings, the game's hand-painted motion strips and
// small independent sprites. All positions are relative to the contact tile, in widths of the strike.
import { Container, Sprite, type Texture } from 'pixi.js';
import type { Particles } from './particles';
import type { ShowBeat } from './fx';
import { KITS, keyOf } from '../sim/abilities';
import { abilityPicture } from './abilityArt';
import { battleFrames } from './battlePaint';
import { commandPicture } from './paintedCommand';
import { fieldFrames } from './paintedFields';
import { magicFrames } from './paintedMagic';
import { showArt, type ShowArt } from './showArt';
import { spellFrames } from './spellArt';
import { fraction } from './elementRules';
import { HERO_PAINT, stageWidth, type PaintedStage } from './ultimatePaintRules';

const props: Record<string, ShowArt> = {
  vael: 'mythic-black-sun', astrax: 'mythic-star-chart', ilyra: 'mythic-saint-halo',
  orrun: 'mythic-world-tree', nyxara: 'mythic-fate-clock',
};

function subject(kind: string) {
  const skill = KITS[kind]?.ultimate;
  return skill && ((props[kind] && showArt(props[kind])) || abilityPicture('skill:' + keyOf(skill)));
}
export function hasUltimatePaint(kind: string): boolean {
  return !!(HERO_PAINT[kind] && subject(kind));
}

const turn = Math.PI * 2;
const ease = (p: number) => 1 - (1 - fraction(p)) ** 3;
const pulse = (p: number) => Math.sin(Math.PI * fraction(p));
type Draw = (s: Sprite, p: number) => void;
type Art = Texture | readonly Texture[];

/** A small local timeline. Delayed sprites start hidden. A still holds the composed pose,
 * including the exact strip frames, with just the outer fade and the game's original delay. */
export function paintedUltimate(kind: string, stage: PaintedStage, ms: number, size: number, delay: number,
  still: boolean, saver: boolean, again = false) {
  const look = HERO_PAINT[kind], lead = subject(kind);
  if (!look || !lead) return;
  const { motion, colour } = look;
  const width = stageWidth(look, stage, size);
  const view = new Container();
  view.scale.set(width);
  const tracks: ((p: number) => void)[] = [];
  const wind = stage === 'windup', after = stage === 'aftermath';
  const star = commandPicture('star');
  const compact = saver || size < 0.75;
  const count = (n: number) => compact ? Math.ceil(n / 2) : n;

  function layer(art: Art, start: number, end: number, w: number, draw: Draw, tint = 0xffffff, add = false) {
    const frames: readonly Texture[] = Array.isArray(art) ? art : [art];
    if (!frames.length) return;
    const s = view.addChild(new Sprite(frames[0]));
    s.anchor.set(0.5);
    s.tint = tint;
    if (add) s.blendMode = 'add';
    const scale = w / Math.max(frames[0].width, frames[0].height);
    tracks.push(time => {
      const p = (time - start) / (end - start);
      s.visible = p >= 0 && p < 1;
      if (!s.visible) return;
      s.texture = frames[Math.floor(p * frames.length)];
      s.scale.set(scale);
      s.alpha = Math.min(1, p * 9, (1 - p) * 4);
      draw(s, p);
    });
  }

  // Flecks accelerate downwards after a blow. While gathering they spiral in from the outer edge.
  function sparks(n: number) {
    for (let i = 0; i < n; i++) {
      const a = i * 2.4, r = 0.29 + 0.23 * ((i * 7 % 11) / 10);
      const start = (i % 5) * (wind ? 0.084 : 0.035);
      layer(star, start, 0.65 + (i % 4) * 0.11, 0.055 + (i % 3) * 0.027, (s, p) => {
        const angle = a + (wind ? p * 2.6 : 0);
        const travel = wind ? 1 - p : after ? 0.88 : ease(p);
        const y = wind ? -0.1 - 0.35 * p : after ? -0.05 - p * r : -0.18 - r * p * (2.5 - 2.45 * p);
        s.position.set(Math.cos(angle) * travel * r, y + Math.sin(angle) * travel * 0.09);
        s.rotation = angle + p * 3;
        s.alpha *= pulse(p) * (after ? 0.7 : 1);
      }, i % 3 ? colour : 0xfff2cd, true);
    }
  }

  function orbit(art: Art, n: number, radius: number, w: number, speed: number, tint = 0xffffff) {
    for (let i = 0; i < n; i++) layer(art, 0, 1, w, (s, p) => {
      const a = turn * (i / n + speed * p) + 0.35;
      const z = Math.sin(a), r = radius * ease(p * 4);
      s.position.set(r * Math.cos(a), -0.33 + z * r * 0.39 - 0.06 * Math.sin(2 * a));
      s.scale.x *= (0.84 + z * 0.16) * (z < 0 ? -1 : 1);
      s.scale.y *= 0.84 + z * 0.16;
      s.rotation = Math.cos(a) * 0.3;
    }, tint);
  }

  function flare(x: number, y: number, start: number, w: number) {
    layer(star, start, start + 0.32, w, (s, p) => {
      s.position.set(x, y);
      s.rotation = p * 0.52;
      s.scale.x *= 1.5 - p;
      s.scale.y *= 0.42 + pulse(p);
    }, colour, true);
  }

  if (wind) {
    const flat = look.gather.endsWith('.ground');
    layer(spellFrames(look.gather), 0, 1, 1.08, (s, p) => {
      s.y = flat ? 0 : -0.29;
      s.alpha *= 0.87;
      s.scale.x *= 0.7 + 0.3 * ease(p * 2);
      if (flat) s.scale.y *= 0.56;
    });
    const reverse = motion === 'rewind' || motion === 'drain';
    layer(lead, 0, 1, again ? 0.64 : 0.79, (s, p) => {
      const lift = ease(p * 1.6);
      s.y = -0.21 - (again ? 0.32 : 0.39) * lift;
      s.rotation = reverse ? -p * 1.2 : motion === 'vortex' || motion === 'bloom' ? p * 1.4 : 0;
      s.scale.set(s.scale.x * (0.38 + 0.62 * lift));
      s.alpha *= 0.88;
    });
    if (!compact) orbit(star, 3, 0.43, 0.135, reverse ? -0.88 : 0.88, colour);
    flare(0, -0.41, 0.62, 0.39);
    sparks(count(9));
  } else if (after) {
    // A remnant of the contact settles first. Loose pieces stay in the air as the ground clears.
    const low = ['fracture', 'rush', 'rain', 'broadside'].includes(motion) || kind === 'geomancer';
    const remnant = low ? fieldFrames('quake')[0] : spellFrames(look.hit).slice(-3);
    layer(remnant, 0, 0.84, 0.91, (s, p) => {
      s.alpha *= 0.58 * (1 - p);
      s.y = low ? 0 : -0.26 - p * 0.12;
      if (low) s.scale.y *= 0.51;
    });
    const feather = motion === 'wings' || motion === 'ascend' || motion === 'hunt' || motion === 'spirits';
    const leaf = motion === 'roots' || motion === 'bloom';
    const drift = feather ? commandPicture('feather') : leaf ? fieldFrames('gale')[3]
      : motion === 'drain' || motion === 'eclipse' ? commandPicture('petal') : star;
    for (let i = 0; i < count(6); i++) {
      const side = i % 2 ? -1 : 1;
      layer(drift, i * 0.048, 1 - (i % 3) * 0.07, drift === star ? 0.12 : 0.17, (s, p) => {
        s.x = side * (0.12 + 0.09 * (i % 3) + 0.12 * Math.sin(4 * p + i));
        s.y = feather || leaf ? -0.62 + 0.66 * p : -0.08 - p * (0.29 + i * 0.066);
        s.rotation = side * (p * 3 + i);
        s.alpha *= 0.8 - 0.4 * p;
      }, drift === star ? colour : 0xffffff, drift === star);
    }
    sparks(count(5));
  } else {
    const sweep = motion === 'cut' || motion === 'cross' || kind === 'vael';
    const tall = motion === 'ascend' || motion === 'eclipse' || motion === 'stars';
    const charged = motion === 'storm' || motion === 'rain' || motion === 'broadside';
    // The shape is recognisable at the opening contact. Each family has its own follow-through.
    layer(lead, -0.04, 0.8, motion === 'spirits' ? 0.56 : 0.93, (s, p) => {
      s.y = -0.35;
      const open = ease(5 * p);
      let k = 0.64 + open * 0.36;
      switch (motion) {
        case 'cut': case 'cross': s.x = (open - 0.8) * 0.23; s.rotation = 0.65 * (open - 1); break;
        case 'broadside': s.x = -0.22 + 0.32 * p; s.y = -0.57 + 0.04 * Math.sin(9 * p); break;
        case 'rush': case 'hunt': case 'tide': case 'breath':
          s.x = -0.3 + ease(2 * p) * 0.34 + p * 0.1; s.y -= pulse(p) * 0.06; break;
        case 'stars': case 'rewind': case 'vortex': case 'bloom': case 'drain':
          s.rotation = p * (motion === 'rewind' ? -3.5 : motion === 'vortex' ? 4.5 : 1.6);
          k *= motion === 'drain' ? 1 - p * 0.51 : 1;
          break;
        case 'rain': case 'storm': s.y = -0.65 + 0.38 * ease(p * 2); break;
        case 'hook': s.rotation = 0.7 * pulse(p); s.x = 0.17 - 0.38 * p; break;
        case 'flurry': case 'volley': s.x = Math.sin(p * 30) * (1 - p) * 0.07; break;
        case 'ascend': case 'eclipse': s.y = -0.36 - 0.26 * ease(p * 2); break;
        case 'wings': case 'shelter': case 'spirits': s.y -= 0.08 * pulse(p); break;
        case 'spires': case 'roots': case 'fracture': s.y = -0.12 - 0.26 * open; break;
        case 'anthem': s.y = -0.48 - 0.036 * Math.sin(p * 14); break;
      }
      s.scale.set(s.scale.x * k);
      s.alpha *= 1 - 0.55 * p;
    });
    layer(spellFrames(look.hit), 0, 0.78, 0.94, (s, p) => {
      s.y = -0.24;
      s.alpha *= 0.87;
      if (motion === 'breath' || motion === 'tide') s.x = 0.26 * (p - 0.5);
    });
    if (sweep) {
      for (const dir of motion === 'cross' ? [-1, 1] : [1]) {
        const at = dir < 0 ? 0 : 0.1;
        layer(battleFrames('cut'), at, at + 0.28, 1.22, (s, p) => {
          s.y = -0.31; s.rotation = dir * (0.52 - 0.67 * p); s.scale.x *= dir;
        }, colour, true);
      }
    } else if (motion === 'spirits') {
      orbit(commandPicture('guardian'), saver ? 3 : 4, 0.46, 0.38, 0.84);
    } else if (motion === 'vortex' || motion === 'bloom' || motion === 'rewind' || motion === 'drain') {
      const piece = motion === 'rewind' ? fieldFrames('mirage')[3] : motion === 'drain' ? commandPicture('petal')
        : motion === 'vortex' ? fieldFrames('gale')[1] : star;
      orbit(piece, count(5), 0.43, motion === 'vortex' ? 0.37 : 0.2, motion === 'rewind' ? -0.96 : 0.92, colour);
    } else if (motion === 'anthem' || motion === 'shelter') {
      for (let i = 0; i < count(3); i++) layer(commandPicture('ring'), i * 0.14, i * 0.14 + 0.66, 1.24, (s, p) => {
        const k = 0.21 + ease(p) * 0.79;
        s.scale.set(s.scale.x * k, s.scale.y * k * 0.64);
        s.y = motion === 'shelter' ? -p * 0.47 : 0;
        s.alpha *= 1 - p * 0.7;
      }, colour, true);
    } else if (motion === 'fracture' || motion === 'spires' || motion === 'roots') {
      const loose = motion === 'roots' ? magicFrames('leaves') : kind === 'illusionist' ? fieldFrames('mirage')[3]
        : kind === 'shambler' ? magicFrames('venom') : motion === 'spires' ? fieldFrames('bulwark')[3] : fieldFrames('quake')[2];
      for (const dir of [-1, 1]) layer(loose,
        0.04, 0.73, 0.38, (s, p) => {
          s.x = dir * (0.13 + 0.34 * p);
          s.y = -pulse(p) * 0.38;
          s.rotation = dir * (p * 3.5);
        });
    } else if (motion === 'wings' || motion === 'hunt') {
      const part = kind === 'nightstalker' ? spellFrames('vampire-bats.travel') : kind === 'beastmaster'
        ? commandPicture('wolves') : commandPicture('feather');
      for (const dir of [-1, 1]) layer(part, 0.06, 0.85, 0.31, (s, p) => {
        s.x = dir * (0.12 + ease(p) * 0.36); s.y = -0.19 - pulse(p) * 0.38;
        s.scale.x *= dir; s.rotation = dir * (p - 0.5);
      });
    } else if (charged || tall) {
      const bolt = motion === 'storm' ? magicFrames('bolt') : motion === 'ascend' ? magicFrames('sun')
        : kind === 'bombardier' || kind === 'siegeBot' ? magicFrames('flame') : star;
      for (let i = 0; i < count(3); i++) layer(bolt, i * 0.12, 0.46 + i * 0.12, bolt === star ? 0.24 : 0.78, (s, p) => {
        s.x = (i - 1) * 0.22;
        s.y = bolt === star ? -0.8 + p * 0.73 : -0.32;
        if (bolt === star) s.scale.y *= 1.65;
      }, bolt === star ? colour : 0xffffff, bolt === star);
    } else {
      for (let i = 0; i < count(4); i++) {
        const dir = motion === 'flurry' && i % 2 ? -1 : 1;
        const art = motion === 'tide' ? fieldFrames('gale')[1] : motion === 'breath' ? magicFrames('flame') : star;
        layer(art, 0.065 * i, 0.33 + i * 0.065, art === star ? 0.19 : 0.41, (s, p) => {
          s.x = dir * (p - 0.5) * 0.78; s.y = -0.19 - i * 0.069;
          if (art === star) s.scale.x *= 2.6;
        }, colour, true);
      }
    }
    flare(0, -0.19, 0, 0.51);
    sparks(count(12));
  }

  let elapsed = -delay;
  function step(dt: number) {
    elapsed += dt;
    view.visible = elapsed >= 0 && elapsed < ms;
    if (!view.visible) return elapsed < ms;
    const p = elapsed / ms;
    view.alpha = fraction((1 - p) * 6) * (still ? 0.8 : 1);
    for (const draw of tracks) draw(still ? wind ? 0.65 : 0.28 : p);
    return true;
  }
  step(0);
  return { view, step, width };
}

// Small contacts during the posed section. The actor, target, weapon cues and timing
// still come from the showcase plan. No large centrepiece repeats on each hit of a flurry.

export function paintedBeat(pool: Particles, hero: string, beat: ShowBeat, x: number, y: number,
  to: { x: number; y: number; tall: number } | undefined, still: boolean, saver: boolean,
  skyMs: number, space: number, sideRoom: number, prop = false) {
  const look = HERO_PAINT[hero];
  if (!look) return;
  const { colour } = look;
  const hit = spellFrames(look.hit);
  const star = commandPicture('star');
  const tx = to?.x ?? x, ty = to?.y ?? y;
  const body = ty - (to?.tall ?? 48) * 0.44;
  const dx = tx - x, dy = ty - y;
  const reach = Math.hypot(dx, dy);
  const side = Math.sign(dx || 1);
  let life = 420, width = 100, shake = 0;
  let art: readonly Texture[] = hit;
  let py = body;
  let delay = 0;
  switch (beat) {
    case 'gather':
      if (!prop) return;
      art = spellFrames(look.gather);
      life = 1400; width = 131; py = look.gather.endsWith('.ground') ? y : y - 28;
      break;
    case 'vanish': case 'appear':
      art = spellFrames(beat === 'vanish' ? 'blink.cast' : 'blink.impact');
      width = 77; life = 330; break;
    case 'cut': shake = 0.22; life = 300; width = 114; break;
    case 'blow': shake = 0.06; life = 226; width = 73; break;
    case 'shot':
      if (hero === 'dragoon') return; // The continuous breath starts at the mouth.
      if (hero === 'lightningMage') {
        art = magicFrames('bolt'); width = Math.min(148, space); py = ty - width * 0.4; shake = 0.2;
      } else { delay = 70; shake = 0.1; width = 79; }
      break;
    case 'mark': art = [commandPicture('ring')]; py = ty; shake = 0.12; width = 110; life = 800; break;
    case 'sky': {
      const lead = subject(hero);
      if (!lead) return;
      const lift = Math.max(0, Math.min(154, (space - 6) * 0.59, sideRoom - 5));
      width = Math.min(122, lift * 1.22);
      if (width < 26 || still || prop) {
        art = [star]; width = 53; life = skyMs; break;
      }
      // The fall arrives with the end of the sky beat. The next cue supplies its impact.
      pool.spawn({ frames: [lead], x: x + lift * 0.28, y: y - lift, scale: width / Math.max(lead.width, lead.height),
        vx: -lift * 0.28 / skyMs, vy: (lift - 22) / skyMs, life: skyMs, prio: true });
      art = [star]; width = 49; life = skyMs; py = y - 8; break;
    }
    case 'cloud': art = [commandPicture('cloud')]; width = 130; py = y - Math.min(107, space * 0.57); life = 2400; break;
    case 'burn': art = fieldFrames('firewall'); life = 1600; width = 74; break;
    case 'call': case 'finish': art = [star]; width = 47; life = 260; break;
    case 'tunnel': art = spellFrames('burrow.ground'); py = y; shake = 0.04; break;
    case 'land': art = spellFrames('dash.impact'); py = y; shake = 0.08; break;
    case 'dash': art = spellFrames('dash.impact'); width = 69; life = 275; py = ty; break;
    case 'crash': width = 157; shake = 0.5; break;
    case 'hook': delay = 180; width = 89; break;
    case 'snare': case 'stone': life = 720; break;
    case 'taunt': art = [commandPicture('ring')]; py = ty; width = 80; break;
    case 'smite': shake = 0.07; break;
    case 'rise': shake = 0.05; break;
    case 'bless': delay = 120; life = 600; break;
    case 'transform': width = 152; life = 880; shake = 0.35; break;
  }
  if (!art.length || width <= 0) return;
  const frames = still ? [art[Math.floor(art.length / 2)]] : [...art];
  pool.spawn({ frames, x: tx, y: py, delay, life, scale: width / frames[0].width,
    frameMs: life / frames.length, prio: true, tint: art[0] === star || beat === 'mark' ? colour : 0xffffff });
  if (!still && to && reach > 12 && ['bless', 'taunt', 'dash', 'hook', 'shot'].includes(beat) && hero !== 'lightningMage') {
    const back = beat === 'taunt', duration = delay || 150;
    const n = saver ? 1 : 4;
    for (let i = 0; i < n; i++) {
      const d = duration + i * 23;
      pool.spawn({ frames: [star], x: back ? tx : x, y: (back ? ty : y) - 22,
        scale: (28 - i * 4) / star.width, tint: colour, add: true, life: d,
        vx: (back ? -dx : dx) / d, vy: (back ? -dy : dy) / d });
    }
  }
  if (beat === 'cut') {
    const stroke = battleFrames('cut');
    pool.spawn({ frames: still ? [stroke[1]] : stroke, x: tx, y: body, scale: 108 / stroke[0].width,
      stretchX: side, frameMs: 40, life: 160, tint: colour, add: true, prio: true });
  }
  const half = width * 0.58;
  return { box: [tx - half, py - half, tx + half, py + half] as const, life, delay, shake, x: tx, y: py, width };
}
