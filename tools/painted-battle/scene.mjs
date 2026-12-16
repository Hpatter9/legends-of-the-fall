// Freeze the simulation and feed matching cues to each renderer at 24 fps for magic and 30 fps for melee and meteors. Keep the phone's board
// and sprites. A square close-up lets both recordings sit next to one another without covering the hit.
import { finale, variants, setupFinale } from './completion.mjs';
import { setupCast } from './casts.mjs';
import { writeFileSync } from 'node:fs';
export async function record(page, out, mode, magic = false) {
  const spells = ['chain', 'frost', 'heal', 'hex', 'smite', 'venom', 'fire'];
  const fields = ['sunbeam', 'lance', 'poison', 'firewall', 'shield', 'bulwark'];
  const selected = id => !process.env.SCENE || process.env.SCENE.split(',').includes(id);
  const walls = ['icewall', 'icewall-wide', 'bonewall', 'bonewall-wide'].filter(selected);
  const casts = process.env.ELEMENTS || process.env.ILLUSIONS || process.env.RISING;
  const staged = (process.env.ELEMENTS ? ['quake', 'gale'] : process.env.ILLUSIONS ? ['blink', 'mirage', 'mirage-three'] : ['resurrect', 'raisedead', 'raisedead-three']).filter(selected);
  const scenes = (process.env.VARIANTS ? variants : finale).filter(([id]) => selected(id));
  const frames = process.env.FINALE ? scenes : casts ? staged.map(id => [id, 48])
    : process.env.WALLS ? walls.map(id => [id, 72])
    : process.env.FIELDS ? fields.filter(selected).map(id => [id, ['sunbeam', 'lance'].includes(id) ? 48 : 60])
    : magic ? spells.filter(selected).map(id => [id, 26]) : [['cut', 36], ['swarm', 83]];
  const samples = process.env.FINALE ? scenes.map(([id, , frame]) => [id, frame]) : casts ? staged.map(id => [id, id === 'blink' ? 11 : id === 'quake' ? 13 : id === 'gale' ? 12 : 17])
    : process.env.WALLS ? walls.map(id => [id, 21])
    : process.env.FIELDS ? fields.map((id, i) => [id, [17, 15, 21, 19, 10, 10][i]])
    : magic ? [['chain', 7], ['frost', 9], ['heal', 10], ['smite', 6], ['venom', 6], ['fire', 15]] : [['cut', 17], ['swarm', 42], ['strike', 33], ['strike', 52]];
  const info = process.env.FINALE ? 'Staging spell comparisons' : await page.evaluate((magic) => {
    const g = window.__game, b = g.b, fx = g.fx;
    g.app.ticker.stop();
    g.app.stage.renderable = true;
    g.world.visible = true;
    g.weather.root.visible = false;
    g.boardView.clearMarks();
    fx.clear();
    b.phase = 'fight';
    b.t = 10000;
    const hero = (k) => b.units.find((u) => u.def === k), sam = hero('samurai'), wiz = hero('wizard');
    const foes = b.units.filter((u) => u.side === 'foe').slice(0, 3);
    const at = (u, x, y, facing) => Object.assign(u, { u: x, v: y, facing, step: undefined, cast: undefined, swing: undefined, hp: u.maxHp });
    at(sam, 8, 9, 3);
    at(wiz, 7, 10, 3);
    const spots = magic ? [[8, 8], [9, 7], [7, 7]] : [[8, 8], [10, 7], [7, 6]];
    const home = window.trialHome ??= foes.map(u => [u.u, u.v]);
    g.app.renderer.resize(600, 600, 1);
    const setup = (scene) => {
      const breakCentre = scene === 'icewall-gap';
      if (breakCentre) scene = 'icewall-wide';
      const wide = scene.endsWith('-wide');
      if (wide) scene = scene.slice(0, -5);
      const wall = scene === 'icewall' || scene === 'bonewall';
      const duration = scene === 'bonewall' ? 8000 : 6000;
      if (wall) b.spells.ranks = { [scene]: wide ? 3 : 1 };
      const cut = scene === 'cut';
      const protect = scene === 'shield' || scene === 'bulwark';
      const field = scene === 'poison' || scene === 'firewall';
      const line = scene === 'sunbeam' || scene === 'lance';
      const heal = scene === 'heal' || protect;
      b.walls = [];
      b.spells.clouds = [];
      for (const actor of [sam, wiz]) actor.shield = undefined;
      const positions = wall ? [[7, 6]] : scene === 'sunbeam' ? [[8, 8], [10, 8], [6, 8]] :
        scene === 'lance' ? [[8, 8], [8, 10], [8, 6]] : spots;
      at(sam, line ? 6 : wall ? 7 : 8, line ? 11 : wall ? 10 : 9, 3);
      at(wiz, line ? 5 : 7, line ? 12 : wall ? 11 : 10, 3);
      const single = cut || (magic && !line && !['chain', 'frost', 'hex'].includes(scene));
      const targets = heal ? [] : single ? [foes[0]] : foes;
      // A hidden sprite near the action can still host a particle behind its body.
      // Leave unused foes on their starting tiles so the entire tail renders.
      foes.forEach((u, i) => at(u, ...(targets.includes(u) ? positions[i] : home[i]), 1));
      fx.clear();
      b.t = 10000;
      g.boardView.clearMarks();
      sam.swing = cut ? { at: b.t + 100, ms: 650, to: foes[0].id } : undefined;
      wiz.cast = cut || (magic && scene !== 'fire') ? undefined : { at: b.t, ms: 900, anim: 'attack2' };
      let seed = 41;
      Math.random = () => ((seed = Math.imul(1664525, seed) + 1013904223 | 0) >>> 0) / 4294967296;
      for (const s of g.sprites.values()) {
        s.update(b.board, b.t, true);
        s.root.visible = s.unit === sam || (!cut && s.unit === wiz) || targets.includes(s.unit);
      }
      const aims = foes.map(({ u, v }) => ({ u, v }));
      const target = g.sprites.get(heal ? sam.id : foes[0].id);
      const caster = g.sprites.get(sam.id);
      const ends = line ? [0, (scene === 'lance' ? b.board.d : b.board.w) - 1].map(n =>
        scene === 'lance' ? fx.tilePos(b, 8, n) : fx.tilePos(b, n, 8)) : undefined;
      const zoom = wall ? (wide ? 1.86 : 2.3) : ends ? 580 / (Math.abs(ends[1][0] - ends[0][0]) + 125) : field ? 1.94 : protect ? 2.1 : magic ? 2.33 : cut ? 3.35 : 2.04;
      g.world.scale.set(zoom);
      const [wx, wy] = wall ? fx.tilePos(b, 7, 8) : [0, 0];
      const cx = wall ? wx : ends ? (ends[0][0] + ends[1][0]) / 2 : heal ? (target.x + g.sprites.get(wiz.id).x) / 2 : cut ? (caster.x + target.x) / 2 : target.x;
      const cy = wall ? wy - 25 : ends ? (ends[0][1] + ends[1][1]) / 2 - 36 : cut ? (caster.y + target.y) / 2 - 26 : target.y - (line || field ? 22 : heal ? 28 : 64);
      g.world.position.set(300 - cx * zoom, 300 - cy * zoom);
      const events = aims.map(({ u, v }, i) => ({ kind: 'area', by: wiz.id, id: 'meteor', u, v, ms: 1000 + i * 220 }));
      return (i, capture = true) => {
        const dt = 1000 / (magic ? 24 : 30);
        // Hold two seconds of each duration, then show the complete release.
        const skip = wall || field || protect ? duration - 2000 : 0;
        if (i === 34) for (let j = 0; j < skip / 100; j++) {
          b.t += 100;
          fx.step(100);
          fx.stepMoment(100);
          g.boardView.step(100);
        }
        b.t = 10000 + i * dt + (i >= 34 ? skip : 0);
        if (breakCentre && i === 24) {
          b.walls[2].until = b.t;
          fx.show(b, [{ kind: 'wallBreak', u: 7, v: 8 }]);
        }
        if (protect && i >= 52) for (const actor of [sam, wiz]) actor.shield = undefined;
        if (i) {
          fx.step(dt);
          fx.stepMoment(dt);
          g.boardView.step(dt);
        }
        for (const s of g.sprites.values()) {
          if (!s.root.visible) continue;
          s.update(b.board, b.t, true);
        }
        if (magic && i === 4) {
          const { u, v } = wall ? { u: 7, v: 8 } : target.unit;
          const cues = [{ kind: 'spell', id: scene, u, v }];
          if (scene === 'poison') b.spells.clouds.push({ u, v, until: b.t + 6000, next: b.t + 1000 });
          const radius = wide ? 2 : 1;
          if (wall || scene === 'firewall') for (let x = u - radius; x <= u + radius; x++) {
            const kind = scene === 'icewall' ? 'ice' : scene === 'bonewall' ? 'stone' : 'fire';
            b.walls.push({ i: v * b.board.w + x, kind, by: 0, until: b.t + duration, side: 'hero' });
            cues.push({ kind: 'terrain', what: kind, u: x, v, side: 'hero', ms: duration });
          }
          const recipients = wall || field ? [] : heal ? [sam, wiz] : targets;
          if (protect) for (const actor of recipients) actor.shield = { hp: 90, until: b.t + 6000 };
          recipients.forEach(({ id: to }, j) => {
            if (scene === 'heal') cues.push({ kind: 'heal', amount: 90, to });
            if (scene === 'chain' && j) cues.push({ kind: 'arc', from: foes[j - 1].id, to });
            cues.push({ kind: 'spellfx', id: scene, to });
          });
          fx.show(b, scene === 'fire' ? [{ kind: 'shot', by: wiz.id, to: foes[0].id, shot: 'fire', ms: 375 }] : cues);
        }
        if (scene === 'fire' && i === 13)
          fx.show(b, [{ kind: 'hit', src: 'blow', by: wiz.id, to: foes[0].id, dmg: 76, splash: false, heavy: false, killed: false }]);
        if (cut && i === 15) fx.show(b, [{ kind: 'hit', src: 'blow', by: sam.id, to: foes[0].id, dmg: Math.round(foes[0].maxHp * 0.24), splash: false, heavy: true, crit: true, killed: false }]);
        if (scene === 'swarm' && i === 6) fx.show(b, [...events, { kind: 'skill', by: wiz.id, name: 'Armageddon', ms: 900 }]);
        if (scene === 'strike' && i === 6) {
          for (const a of aims) fx.showBeat('sky', ...fx.tilePos(b, a.u, a.v), { el: 'fire', hero: 'wizard' });
        }
        if (scene === 'strike' && i === 26) fx.ultImpact(b, 'fire', aims, 1, 'wizard');
        if (scene === 'strike' && i === 45) fx.ultAfter(b, 'fire', aims, 950, 'wizard');
        if (!capture) return;
        g.app.render();
        return g.app.canvas.toDataURL('image/webp', 0.96).split(',')[1];
      };
    };
    window.trialSetup = setup;
    return [foes.map((u) => u.def), g.app.canvas.width, g.app.canvas.height, window.__bfxMem()];
  }, magic);
  console.log(info);
  if (process.env.FINALE) await page.addScriptTag({ content: 'window.trialSetup = ' + setupFinale.toString() });
  else if (casts) await page.addScriptTag({ content: 'window.trialSetup = ' + setupCast.toString() });
  if (mode === 'phones') {
    if (process.env.WALLS && walls.includes('icewall-wide')) {
      const gap = await page.evaluate(() => {
        const draw = window.trialSetup('icewall-gap');
        for (let i = 0; i < 40; i++) draw(i, false);
        return draw(40);
      });
      writeFileSync(out + '/broken-centre.webp', Buffer.from(gap, 'base64'));
    }
    for (const [width, height, still] of [[360, 780, false], [393, 852, false], [412, 915, false], [393, 852, true]]) {
      await page.setViewportSize({ width, height });
      await page.emulateMedia({ reducedMotion: still ? 'reduce' : 'no-preference' });
      // A software-rendered frame can take longer than the old fixed 250 ms wait.
      await page.waitForFunction(({ width, height, still }) =>
        innerWidth === width && innerHeight === height && window.__game.fx.reduced === still,
        { width, height, still }, { timeout: 30000 });
      for (const [scene, frame] of samples) {
        if (magic && !frames.some(([id]) => id === scene)) continue;
        const art = await page.evaluate(({ width, height, still, scene, frame }) => {
          const g = window.__game;
          g.app.ticker.stop();
          if (g.fx.reduced !== still) throw Error('Motion preference did not update');
          const draw = window.trialSetup(scene);
          g.app.renderer.resize(width, height, 1);
          const k = width / 630;
          g.world.position.set(width / 2 + (g.world.x - 300) * k, height / 2 + (g.world.y - 300) * k);
          g.world.scale.set(g.world.scale.x * k);
          for (let i = 0; i < frame; i++) draw(i, false);
          return draw(frame);
        }, { width, height, still, scene, frame });
        writeFileSync(out + '/' + scene + '-phone-' + frame + '-' + width + (still ? '-still' : '') + '.webp', Buffer.from(art, 'base64'));
      }
    }
    return;
  }
  for (const [scene, n] of frames) {
    await page.evaluate((s) => {
      window.trialFrame = window.trialSetup(s);
    }, scene);
    for (let i = 0; i < n; i++) {
      const frame = await page.evaluate((i) => window.trialFrame(i), i);
      writeFileSync(out + '/' + scene + '-' + String(i).padStart(3, '0') + '.webp', Buffer.from(frame, 'base64'));
    }
    console.log(scene, 'captured');
  }
}
