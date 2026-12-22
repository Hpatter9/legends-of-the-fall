// CAMP-REST (docs/notes/camp-rest.md): nothing let go at the camp is blank when it is wanted again. In the built page, a run under way and then
// none: a board drawn, the camp up until its atlases rest, then the board again. Each time every effect atlas that can be drawn from as
// the board opens, and then every one of them, is read back off the graphics
// card and held to what it was before anything rested, the opacity of the whole of it summed; and so with the graphics context lost and given back at the camp,
// lost as Continue is pressed, and with no connection at all (the server stopped). Fails on one that is empty or differs, a run that never
// comes back, a page error, or the page loading itself again.
//   npm run web && node tools/fix-speed/camplost.mjs
import { serve, launch, phone } from './lib.mjs';
const srv = serve();
const browser = await launch();
const { page, errors } = await phone(browser);
await page.goto(`http://localhost:${srv.port()}/?nocool`, { timeout: 120000 });
await page.waitForFunction(() => !!window.__game?.home && !document.getElementById('loading') && window.__sheets().behind === 0, null, { timeout: 120000 });
await page.evaluate(() => { window.__same = true; });
const fresh = (army, seed) => page.evaluate(([army, seed]) => {
  const g = window.__game;
  document.querySelectorAll('.omVeil').forEach((v) => v.dispatchEvent(new Event('omclose')));
  const r = JSON.parse(JSON.stringify(g.run));
  Object.assign(r, { seed, mode: { kind: 'army', army }, stage: 1, over: false, cleared: false, gold: 0, event: undefined, duel: undefined, nemesis: undefined, roster: g.meta.party.map((k, i) => ({ id: 100 + i, kind: k, grade: 1, paid: 30 })), squad: [], nextId: 200 });
  g.home.go(() => g.startRun(r));
}, [army, seed]);
const onBoard = () => page.waitForFunction(() => !window.__game.homeUp && window.__game.b.phase === 'deploy' && !document.getElementById('loading'), null, { timeout: 60000 });
const camp = async (over) => {
  await page.evaluate((over) => { const g = window.__game; if (over) { g.run.over = true; localStorage.removeItem('legends.run'); } g.home.open(); }, over);
  await page.waitForFunction(() => window.__rest().resting.length > 0, null, { timeout: 20000 });
  return page.evaluate(() => window.__rest().resting.length);
};
const cont = () => page.evaluate(() => window.__game.home.go(() => window.__game.resume()));
const lose = (back) => page.evaluate((back) => { const gl = window.__game.app.renderer.gl; const x = (window.__lose ??= gl.getExtension('WEBGL_lose_context')); x.loseContext(); setTimeout(() => x.restoreContext(), back); }, back);
/** Every atlas read back off the card (what is not up yet is handed over first, as a draw would), against the first reading. */
const read = () => page.evaluate(async () => {
  // (what can be drawn from now: one still at rest is "not loaded yet" to the fight, which never draws it)
  const r = window.__game.app.renderer, gl = r.gl;
  const bad = [];
  let n = 0;
  for (const [id, s, drawable] of window.__atlases()) {
    if (!drawable) continue;
    n++;
    r.texture.bind(s, 0);
    const t = s._gpuData[r.uid].texture;
    const w = s.pixelWidth, h = s.pixelHeight;
    const fb = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    const px = new Uint8Array(w * h * 4);
    gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.deleteFramebuffer(fb);
    let sum = 0;
    for (let i = 3; i < px.length; i += 4) sum += px[i];
    const want = (window.__want ??= new Map());
    if (!want.has(id)) want.set(id, sum);
    if (!sum || want.get(id) !== sum) bad.push(`${id} ${sum}/${want.get(id)}`);
  }
  r.resetState?.();
  return { n, bad };
});
let failed = 0;
const check = async (what) => {
  const first = await read();
  await page.waitForFunction(() => window.__atlases().every((a) => a[2]), null, { timeout: 45000 });
  const { n, bad } = await read();
  bad.push(...first.bad.map((x) => `at once: ${x}`));
  const same = await page.evaluate(() => window.__same === true);
  const ok = n > 12 && !bad.length && same && !errors.length;
  if (!ok) failed++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}: ${first.n} atlases drawable as the board opened and ${n} in all, read off the card, ${bad.length} wrong ${bad.slice(0, 3).join(', ')}${same ? '' : '; the page loaded itself again'}; page errors ${errors.length} ${errors.slice(0, 2).join(' | ')}`);
};
await fresh('orcs', 5);
await onBoard();
await page.waitForTimeout(3000);
await check('before any rest');
let n = await camp(false);
await cont();
await onBoard();
await check(`Continue after ${n} rested`);
n = await camp(false);
await lose(800);
await page.waitForTimeout(2000);
await cont();
await onBoard();
await check(`the context lost at the camp, ${n} rested, then Continue`);
n = await camp(false);
await lose(700);
await cont();
await onBoard();
await page.waitForTimeout(1500);
await check(`the context lost as Continue is pressed, ${n} rested`);
// (CAMP-REST 2: in the middle of a fight, the atlases' copies given back since the deploy: how long after the card returns any is missing)
await page.waitForTimeout(3000);
await page.evaluate(() => { const g = window.__game; g.autoArrange(true); document.getElementById('bossCard')?.click(); document.getElementById('fight').click(); });
await page.waitForFunction(() => window.__game.b.phase === 'fight' && window.__game.b.t > 1500, null, { timeout: 60000 });
n = await page.evaluate(() => window.__rest().resting.length);
const gone = await page.evaluate(() => new Promise((ok) => {
  const g = window.__game, x = (window.__lose ??= g.app.renderer.gl.getExtension('WEBGL_lose_context'));
  g.app.canvas.addEventListener('webglcontextrestored', () => {
    const t = performance.now();
    const missing = window.__atlases().filter((a) => !a[2]).length;
    const look = () => (window.__atlases().every((a) => a[2]) ? ok({ missing, ms: Math.round(performance.now() - t) }) : setTimeout(look, 10));
    look();
  }, { once: true });
  x.loseContext();
  setTimeout(() => x.restoreContext(), 1000);
}));
await check(`the context lost mid-fight for a second, ${n} copies given back; ${gone.missing} missing as it returned, all there ${gone.ms} ms on`);
await page.evaluate(() => { const g = window.__game; g.b.phase = 'won'; g.closeResult?.(); });
n = await camp(true);
srv.server.closeAllConnections?.();
srv.server.close();
await fresh('undead', 6);
await onBoard();
await check(`a new run after ${n} rested, the server stopped`);
await browser.close();
process.exit(failed ? 1 : 0);
