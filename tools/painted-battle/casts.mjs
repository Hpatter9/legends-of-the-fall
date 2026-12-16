// The real cast hook emits both the heal and the summon events. As in main.ts, the new
// wraiths acquire sprites after Fx.show. Advance the get-up animation on the recording clock.
export function setupCast(scene) {
  const g = window.__game, b = g.b, fx = g.fx;
  const spell = scene.replace('-three', '');
  const holy = spell === 'resurrect', blink = spell === 'blink';
  const illusion = blink || spell === 'mirage';
  const quake = spell === 'quake', gale = spell === 'gale', elements = quake || gale;
  const count = quake ? 3 : gale ? 2 : holy || blink ? 1 : scene.endsWith('-three') ? 3 : 2;
  fx.clear();
  g.app.ticker.stop();
  g.app.stage.renderable = g.world.visible = true;
  g.weather.root.visible = false;
  g.boardView.clearMarks();
  b.units = b.units.filter(u => u.def !== 'wraith' && u.def !== 'decoy');
  if (elements) {
    const extras = b.units.filter(u => u.side === 'foe').slice(3);
    b.units = b.units.filter(u => !extras.includes(u));
  }
  g.syncSprites();
  b.t = 10000;
  b.phase = 'fight';
  b.spells.ready[spell] = 0;
  Object.assign(b.spells, { mana: 10, events: [], ranks: { [spell]: gale || (!quake && count === 3) ? 3 : 1 }, risen: [] });
  const sam = b.units.find(u => u.def === 'samurai');
  const foes = b.units.filter(u => u.side === 'foe');
  function place(u, x, y, dead = false) {
    Object.assign(u, { u: x, v: y, step: undefined, cast: undefined, swing: undefined, hp: dead ? 0 : u.maxHp,
      alive: !dead, diedAt: dead ? b.t - 850 : undefined, facing: u.side === 'hero' ? 3 : 1 });
  }
  let [u, v] = holy ? [7, 8] : [6, 7];
  if (elements) {
    // Two open lanes leave room for Gale, including any extra movement from the strength contest.
    u = 3;
    v = 5;
    place(sam, 3, 8);
    place(b.units.find(u => u.def === 'wizard'), 2, 9);
    place(b.units.find(u => u.def === 'knight'), 4, 9);
    place(foes[0], 2, quake ? 6 : 5);
    place(foes[1], 4, quake ? 4 : 5);
    place(foes[2], quake ? 1 : 6, quake ? 3 : 4);
    b.rng = new b.rng.constructor(123);
  } else if (illusion) {
    place(sam, blink ? 5 : 7, 10);
    sam.hp = Math.round(sam.maxHp * 0.3);
    sam.hideUntil = undefined;
    place(b.units.find(u => u.def === 'wizard'), 8, 11);
    place(b.units.find(u => u.def === 'knight'), 6, 12);
    foes.forEach((foe, i) => place(foe, 6 + i, 4 - i));
    // Choose a legal landing on the rolled terrain without editing the board.
    const free = (x, y) => {
      const t = b.board.tiles[y * b.board.w + x];
      return t && !t.rock && !t.wall && !t.barrel && !t.brazier && !t.bar && t.ground !== 'deep' && !t.scene &&
        !b.units.some(unit => unit.u === x && unit.v === y);
    };
    const choices = blink ? [[8, 7], [7, 7], [8, 6], [7, 6], [7, 8]] : [[6, 7], [6, 8], [7, 8], [7, 7]];
    [u, v] = choices.find(([x, y]) => free(x, y) && (blink || (free(x, y - 1) && free(x - 1, y)))) ??
      choices.find(([x, y]) => free(x, y));
  } else {
    place(sam, 7, holy ? 8 : 10, holy);
    place(b.units.find(u => u.def === 'wizard'), holy ? 7 : 8, 10);
    place(b.units.find(u => u.def === 'knight'), 6, 11);
    place(foes[0], u - 1, v + 1, !holy);
    place(foes[1], u + 1, v - 1, !holy);
    place(foes[2], u, count === 3 ? v : v - 3, count === 3);
  }
  const [tx, ty] = fx.tilePos(b, u, v);
  const [sx, sy] = fx.tilePos(b, sam.u, sam.v);
  const x = gale ? tx + 42 : blink ? (tx + sx) / 2 : tx;
  const y = blink ? (ty + sy) / 2 : ty;
  g.app.renderer.resize(600, 600, 1);
  const zoom = gale ? 1.66 : quake ? 1.94 : blink ? 1.80 : spell === 'mirage' ? 2.24 : holy ? 2.28 : 1.94;
  g.world.scale.set(zoom);
  g.world.position.set(300 - x * zoom, 300 - (y - (quake ? 52 : 37)) * zoom);
  // The fixed camera replaces the game's normal update of the bounds used by labels.
  if (illusion || elements) fx.view = { x0: -g.world.x / zoom, x1: (600 - g.world.x) / zoom,
    y0: -g.world.y / zoom, y1: (600 - g.world.y) / zoom };
  let z = 123;
  Math.random = () => ((z = Math.imul(1664525, z) + 1013904223 | 0) >>> 0) / 4294967296;
  // Phone samples stop mid-cast. Start the next shot after the previous get-up clock
  // has expired, even though each scene rewinds the simulated fight to the same tick.
  window.trialEpoch = (window.trialEpoch ?? 1700000000000) + 3000;
  Date.now = () => window.trialEpoch + b.t;
  return (i, capture = true) => {
    const dt = 1000 / 24;
    b.t = 10000 + i * dt;
    if (i) {
      fx.step(dt);
      fx.stepMoment(dt);
      g.boardView.step(dt);
    }
    if (i === 6) {
      if (!window.__castSpell(b, spell, u, v)) throw Error('Cast failed ' + scene);
      const events = b.spells.events.splice(0);
      if (events.filter(e => e.kind === 'spellfx' && e.id === spell).length !== count) throw Error('Unexpected recipients ' + scene);
      if (gale && !events.some(e => e.kind === 'shove')) throw Error('Gale moved nobody');
      fx.show(b, events);
      g.syncSprites();
    }
    for (const s of g.sprites.values()) {
      s.update(b.board, b.t, true);
      if ((elements && (s.unit.def === 'wizard' || foes.slice(count).includes(s.unit))) || s.unit.def === 'knight' || (illusion && (s.unit.def === 'wizard' || foes.slice(1).includes(s.unit))) || (holy && (s.unit === foes[0] || s.unit === foes[1]))) s.root.visible = false;
    }
    if (!capture) return;
    g.app.render();
    return g.app.canvas.toDataURL('image/webp', 0.96).split(',')[1];
  };
}
