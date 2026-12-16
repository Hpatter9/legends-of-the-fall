// The royal spells use the real cast hook. Hero auras use staged battle
// events and the same clock and duration as their kits, with no other attacks between ticks.
export const variants = [
  ['meteor', 78, 23], ['starfall', 96, 41], ['renewal', 48, 13],
  ['deepfreeze', 48, 11], ['shatter', 48, 10], ['thunderclap', 48, 10],
];

export const finale = [
  ['drain', 48, 15], ['charm', 48, 15], ['snare', 48, 16], ['foresight', 48, 15],
  ['haste', 48, 14], ['rally', 48, 15], ['warcry', 48, 15], ['cleanse', 48, 16],
  ['wolves', 48, 17], ['storm', 168, 31], ['guardians', 264, 22],
];

export function setupFinale(id) {
  const g = window.__game, fx = g.fx, b = g.b;
  g.app.ticker.stop();
  fx.clear();
  g.boardView.clearMarks();
  g.app.stage.renderable = g.world.visible = true;
  g.weather.root.visible = false;
  const storm = id === 'storm', spirits = id === 'guardians';
  const buff = ['haste', 'rally', 'warcry', 'cleanse', 'foresight', 'renewal'].includes(id);
  const sky = id === 'meteor' || id === 'starfall';
  const solo = id === 'charm' || id === 'drain' || id === 'deepfreeze';
  const original = window.trialUnits ??= structuredClone(b.units);
  const units = structuredClone(original);
  const heroes = units.filter(u => u.side === 'hero'), foes = units.filter(u => u.side === 'foe');
  const sam = heroes.find(u => u.def === 'samurai');
  const caster = heroes.find(u => u.def === (storm ? 'lightningMage' : 'cleric'));
  b.units = [];
  function place(actor, u, v) {
    if (!actor) throw Error('Missing actor in ' + id + ' ' + units.map(u=>u.def));
    Object.assign(actor, { u, v, hp: actor.maxHp, alive: true, step: undefined, facing: actor.side === 'hero' ? 3 : 1 });
    b.units.push(actor);
  }
  if (sky) {
    place(foes[0], 3, 5);
    place(sam, 3, 8);
  } else if (id === 'thunderclap') {
    place(sam, 3, 5);
    place(foes[0], 2, 5);
    place(foes[1], 3, 4);
  } else if (buff) {
    place(sam, 2, 6);
    place(caster, 4, 4);
    if (id === 'cleanse') for (const u of b.units) u.hp = Math.round(u.maxHp * 0.5);
  } else if (spirits) place(caster, 3, 5);
  else if (storm) {
    place(caster, 2, 6);
    place(foes[0], 4, 4);
    place(foes[1], 2, 3);
  } else if (id === 'wolves') place(sam, 3, 8);
  else if (solo) {
    place(foes[0], 4, 4);
    if (id === 'drain') {
      place(sam, 2, 6);
      sam.hp = Math.floor(sam.maxHp / 4);
    } else place(sam, 3, 7);
  } else {
    place(foes[0], 2, 6);
    place(foes[1], 4, 4);
  }
  b.auras = [];
  b.t = 10000;
  b.phase = 'fight';
  Object.assign(b.spells, { mana: 10, events: [], ranks: {}, ready: { [id]: 0 }, risen: [] });
  b.rng = new b.rng.constructor(123);
  g.syncSprites(true);
  fx.clear();
  g.app.renderer.resize(600, 600, 1);
  const zoom = sky ? 1.23 : storm ? 1.61 : spirits ? 1.23 : id === 'wolves' ? 1.77 : 1.97;
  const [cx, cy] = fx.tilePos(b, 3, 5);
  g.world.scale.set(zoom);
  g.world.position.set(300 - cx * zoom, 300 - (cy - (sky ? 123 : storm ? 68 : spirits ? 27 : 44)) * zoom);
  fx.view = { x0: -g.world.x / zoom, x1: (600 - g.world.x) / zoom,
    y0: -g.world.y / zoom, y1: (600 - g.world.y) / zoom };
  let seed = 123;
  Math.random = () => ((seed = Math.imul(1664525, seed) + 1013904223 | 0) >>> 0) / 4294967296;
  return (i, capture = true) => {
    const dt = 1000 / 24;
    b.t = 10000 + i * dt;
    if (i) {
      fx.step(dt);
      fx.stepMoment(dt);
      g.boardView.step(dt);
    }
    if (i === 6 && (storm || spirits)) {
      const ms = storm ? 6000 : 10000, until = b.t + ms;
      const cue = { kind: 'aura', by: caster.id, what: storm ? 'storm cloud' : 'Spirit Guardians', ms, reach: storm ? 6 : 3, at: null };
      b.auras = [{ ...cue, at: 'self', until, every: 1000, next: b.t + 1000 }];
      if (storm) caster.kx = { storm: { until, next: b.t + 1000, pow: 1 } };
      fx.show(b, [cue]);
    } else if (i === 6) {
      if (!window.__castSpell(b, id, 3, 5)) throw Error('Cast failed ' + id);
      const events = b.spells.events.splice(0);
      const contacts = events.filter(e => e.kind === 'spellfx' && e.id === id);
      if (sky && events.filter(e => e.kind === 'area').length !== (id === 'meteor' ? 1 : 5)) throw Error('Missing impacts');
      if (!sky && contacts.length !== (solo ? 1 : 2)) throw Error('Unexpected contacts ' + id + ' ' + JSON.stringify(events));
      if (id === 'drain' && !events.some(e=>e.kind==='heal' && e.to===sam.id)) throw Error('Drain did not heal');
      fx.show(b, events);
      g.syncSprites();
    }
    if (storm && i >= 6 && i < 150 && (i - 6) % 24 === 0) {
      const to = foes[((i - 6) / 24) % 2].id;
      fx.show(b, [{ kind: 'arc', from: caster.id, to },
        { kind: 'hit', by: caster.id, to, dmg: 32, heavy: true, src: 'skill', splash: false, killed: false }]);
    }
    for (const s of g.sprites.values()) s.update(b.board, b.t, true);
    if (!capture) return;
    g.app.render();
    return g.app.canvas.toDataURL('image/webp', 0.96).split(',')[1];
  };
}
