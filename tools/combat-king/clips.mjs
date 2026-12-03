// KING-DISC clips (docs/notes/king-disc-clips.md): a short film of each ruler on its disc, and a montage of the ten. At 393x852, device
// pixel ratio 2, the camera close on the king: the ruler idling on its disc behind the line (the aura breathing, what it sheds falling or
// rising), one spell cast, then the wave won and the march to the next, the disc gliding after the party with its trail.
//
// This container's browser draws slowly (WebGL in software), so the film is not recorded live: the page's own loop is stopped and the game
// stepped by hand a thirtieth of a second at a time (`Game.frame`, as the phone's loop would), a picture taken after each step, and the
// pictures made into H.264 at 30 frames a second by ffmpeg. The film plays at the game's own speed, as a phone shows it.
//
//   npm run web && node tools/combat-king/clips.mjs [--rulers frost_witch,ash_empress] [--secs 6.5] [--montage-only]
import { mkdirSync, rmSync, readdirSync, statSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { serve, launch } from '../calmap/lib.mjs';

const args = process.argv.slice(2);
const opt = (k, d) => (args.includes(k) ? args[args.indexOf(k) + 1] : d);
const ROOT = process.env.ROOT ?? 'out/web';
const OUT = opt('--out', 'docs/samples/king-disc/clips');
const TMP = opt('--tmp', '/tmp/king-clips');
const FPS = 30;
const DT = 1000 / FPS;
const SECS = Number(opt('--secs', '6.5'));
const ALL = ['iron_stag', 'ash_empress', 'sun_viper', 'frost_witch', 'rose_duchess', 'moon_oracle', 'storm_corsair', 'gilded_necromancer', 'ember_sovereign', 'starlit_empress'];
const RULERS = opt('--rulers', ALL.join(',')).split(',');
const NAMES = { iron_stag: 'Iron Stag', ash_empress: 'Ash Empress', sun_viper: 'Sun Viper', frost_witch: 'Frost Witch', rose_duchess: 'Rose Duchess', moon_oracle: 'Moon Oracle', storm_corsair: 'Storm Corsair', gilded_necromancer: 'Gilded Necromancer', ember_sovereign: 'Ember Sovereign', starlit_empress: 'Starlit Empress' };
const PORT = 8176;
mkdirSync(OUT, { recursive: true });

const PARTY = ['knight', 'cleric', 'archer', 'wizard', 'samurai'];
const ARMIES_WON = Object.fromEntries(['orcs', 'undead', 'beasts', 'wildwood', 'labyrinth', 'ogres'].map((id) => [id, { waves: 15, best: 15, won: 15, clears: 1, stars: {}, met: { 0: 255, 1: 255, 2: 255, 3: 255, 4: 255 }, hard: { 1: { won: 15, clears: 1 }, 2: { won: 15, clears: 1 } } }]));
const TUTORIALS = ['pause', 'autoMerge', 'traitPerks', 'spellSlots', 'daily', 'eidolons', 'castle', 'autoRunes', 'nemesis', 'chapel', 'talents', 'secondSkill', 'duels', 'warHorn', 'ultimates', 'autoPlace', 'tavern', 'summoning', 'council', 'hunts', 'spare', 'tiers', 'hall', 'armyWeakness', 'weeklyTrial', 'shop'];
const META = { seed: 7, crowns: 0, unlocked: PARTY, party: PARTY, chapel: true, xp: Object.fromEntries(PARTY.map((k) => [k, 99999])), eidolons: { horn: 1000, bound: ['gorm'], chosen: 'gorm', confirmed: true }, armies: ARMIES_WON, featuresTold: ['autoMerge', 'autoRunes', 'autoPlace'], bestStage: 14, opened: ['undead', 'beasts', 'castle'], tutorials: TUTORIALS, king: { xp: 0, told: 1, converted: true, owned: ALL, trees: {} } };
// (the film is of the king: the tips, the toasts, the wave's card and the fight's rows are kept off it)
const QUIET = '#tip, .tip, #tipBox, .duchess, .say, [class*=bubble], [class*=Bubble], #quip, .toast, #result, #waveNotes, .twinNote, #hireHint { display: none !important; }';

const srv = serve(ROOT, PORT);
const browser = await launch();

async function film(ruler) {
  const ctx = await browser.newContext({ viewport: { width: 393, height: 852 }, deviceScaleFactor: 2, hasTouch: true });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => console.log('PAGE ERROR', ruler, e.message));
  await page.goto(`http://localhost:${PORT}/?x=1`);
  await page.evaluate(([m, r]) => {
    localStorage.clear();
    localStorage.setItem('lotf-tips-off', '1');
    // (the two rulers sold in the Shop are owned by their entitlement)
    localStorage.setItem('legends.purchases', JSON.stringify({ entitlements: ['ruler_ember', 'ruler_starlit'] }));
    localStorage.setItem('legends.settings', JSON.stringify({ cinematics: false, speed: 1, ruler: r }));
    localStorage.setItem('legends.meta', JSON.stringify(m));
  }, [META, ruler]);
  await page.goto(`http://localhost:${PORT}/`);
  await page.waitForFunction(() => !!window.__game?.home, null, { timeout: 60000 });
  await page.waitForTimeout(1200);
  await page.addStyleTag({ content: QUIET });
  await page.evaluate(async (party) => {
    const g = window.__game;
    const r = JSON.parse(JSON.stringify(g.run));
    Object.assign(r, { seed: 4242, mode: { kind: 'army', army: 'beasts' }, stage: 1, over: false, cleared: false, gold: 0, event: undefined, roster: party.map((kind, i) => ({ id: 100 + i, kind, grade: 1, paid: 30 })), squad: [], nextId: 200 });
    document.getElementById('home').hidden = true;
    g.startRun(r);
    await new Promise((res) => setTimeout(res, 600));
    g.autoArrange(true);
  }, PARTY);
  // (the king's sheets and disc load, then the fight begins, its foes held sturdy while the king is filmed)
  await page.waitForTimeout(2500);
  await page.evaluate(() => document.getElementById('fight').click());
  await page.waitForTimeout(600);
  await page.evaluate(() => {
    const g = window.__game;
    for (const u of g.b.units) if (u.side === 'foe' && u.alive) { u.maxHp = 1e6; u.hp = 1e6; }
    // (the page's loop stopped, and its watch kept from starting it again: the game is stepped by hand from here)
    g.app.ticker.stop();
    g.watchLoop = () => {};
    window.__clip = { frame: 0 };
  });
  const dir = `${TMP}/${ruler}`;
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  const N = Math.round(SECS * FPS);
  const CAST_AT = Math.round(1.9 * FPS);
  const WIN_AT = Math.round(2.8 * FPS);
  for (let i = 0; i < N; i++) {
    await page.evaluate(([i, dt, castAt, winAt]) => {
      const g = window.__game;
      const b = g.b;
      const k = g.kingField;
      if (i === castAt) {
        // (a spell cast on the foes ahead: the sim's own, a paid one with the mana filled; the king casts it)
        b.spells.mana = 10;
        for (const id of Object.keys(b.spells.ready)) b.spells.ready[id] = 0;
        const foe = b.units.find((u) => u.side === 'foe' && u.alive);
        const done = Object.keys(b.spells.ready).some((id) => foe && window.__castSpell?.(b, id, foe.u, foe.v));
        // (a save with no spell ready: the king's cast shown towards the foes)
        if (!done && foe) {
          const p = g.sprites.get(foe.id)?.root;
          k.cast = { at: k.t, x: p ? p.x : k.px + 90, y: p ? p.y : k.py - 120 };
        }
      }
      // (the wave won: the march to the next begins as the page settles it)
      if (i === winAt) for (const u of b.units) if (u.side === 'foe') u.hp = 0;
      // (the page's two seconds over a won wave before it is settled are skipped, so the march is in the film)
      if (i > winAt && b.phase === 'won') g.endWait = Math.max(g.endWait, 2000);
      g.frame(dt, dt);
      // (the camera on the king and its disc, close in, following it through the march)
      g.takeCam?.();
      g.held = null;
      const z = Math.min(g.camLimits().hi, 1.7);
      g.zoom = g.tzoom = z;
      g.cx = g.tx = k.px + 30;
      g.cy = g.ty = k.py - 120;
      g.place();
      g.app.render();
    }, [i, DT, CAST_AT, WIN_AT]);
    await page.screenshot({ path: `${dir}/${String(i).padStart(4, '0')}.jpg`, type: 'jpeg', quality: 92 });
    // (from the win to the march's first step the film cuts: the falls, the victory beat and the settling are stepped through unfilmed)
    if (i === WIN_AT + 12)
      await page.evaluate((dt) => {
        const g = window.__game;
        for (let k = 0; k < 400 && !g.chain.active; k++) {
          if (g.b.phase === 'won') g.endWait = Math.max(g.endWait, 2000);
          g.frame(dt, dt);
        }
        // (a beat into the walk, so the disc is already on its way)
        for (let k = 0; k < 6; k++) g.frame(dt, dt);
      }, DT);
  }
  await ctx.close();
  const mp4 = `${OUT}/${ruler}.mp4`;
  encode(`${dir}/%04d.jpg`, mp4, NAMES[ruler]);
  return mp4;
}

/** The pictures into H.264 at 30 frames a second, phone-playable (yuv420p, faststart), the ruler's name small at the foot. */
function encode(pattern, mp4, name, crf = 26) {
  const label = `drawtext=fontfile=/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf:text='${name}':fontcolor=0xffe9b0:fontsize=44:borderw=3:bordercolor=0x1a1208:x=(w-text_w)/2:y=h-150`;
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(FPS), '-i', pattern, '-vf', `scale=786:1704,${label}`, '-c:v', 'libx264', '-profile:v', 'high', '-pix_fmt', 'yuv420p', '-crf', String(crf), '-preset', 'slow', '-movflags', '+faststart', mp4]);
  const mb = statSync(mp4).size / 1048576;
  if (mb > 3.9 && crf < 34) return encode(pattern, mp4, name, crf + 2);
  console.log(`${mp4}: ${mb.toFixed(2)} MB (crf ${crf})`);
}

const made = [];
for (const r of RULERS) made.push([r, args.includes('--montage-only') ? `${OUT}/${r}.mp4` : await film(r)]);
await browser.close();
srv.close();

// (the montage: from each ruler's pictures, its cast and the march, 2.8 s a ruler, 28 s in all; made from the pictures, not the clips, so
// it is encoded once, at 590x1278 to stay under 4 MB)
if (RULERS.length === ALL.length) {
  const from = Math.round(1.9 * FPS);
  const n = Math.round(2.8 * FPS);
  const parts = made.map(([r]) => ['-framerate', String(FPS), '-start_number', String(from), '-i', `${TMP}/${r}/%04d.jpg`]).flat();
  const label = (r) => `drawtext=fontfile=/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf:text='${NAMES[r]}':fontcolor=0xffe9b0:fontsize=34:borderw=3:bordercolor=0x1a1208:x=(w-text_w)/2:y=h-112`;
  const filter = made.map(([r], i) => `[${i}:v]trim=end_frame=${n},setpts=PTS-STARTPTS,scale=590:1278,${label(r)}[v${i}]`).join(';') + ';' + made.map((_, i) => `[v${i}]`).join('') + `concat=n=${made.length}:v=1:a=0[out]`;
  const mont = `${OUT}/montage.mp4`;
  for (let crf = 26; ; crf += 2) {
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...parts, '-filter_complex', filter, '-map', '[out]', '-r', String(FPS), '-c:v', 'libx264', '-profile:v', 'high', '-pix_fmt', 'yuv420p', '-crf', String(crf), '-preset', 'slow', '-movflags', '+faststart', mont]);
    const mb = statSync(mont).size / 1048576;
    if (mb <= 3.9 || crf >= 36) {
      console.log(`${mont}: ${mb.toFixed(2)} MB (crf ${crf})`);
      break;
    }
  }
}
console.log(readdirSync(OUT).join(' '));
