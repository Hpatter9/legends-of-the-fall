// FIX-FINGERS (docs/notes/fix-fingers.md): what careless fingers broke, each held by its rule here; the page's half of each is a tool in
// tools/fix-fingers/.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { BACK_LAYERS } from '../src/backRules';
import { answersSure, SURE_READ_MS, tapAt } from '../src/sureRules';
import { aimRate, AIM_RATE } from '../src/spellFanRules';

const main = readFileSync('src/main.ts', 'utf8');

test('a fight begins at its own pace, whatever the last fight’s aim left behind', () => {
  // (the aim's pace eases towards its slow rate while a spell is aimed, and to a stop with Pause while aiming)
  let pace = 1;
  for (let i = 0; i < 60; i++) pace = aimRate(pace, true, 50);
  assert.equal(pace, AIM_RATE);
  let stopped = 1;
  for (let i = 0; i < 60; i++) stopped = aimRate(stopped, true, 50, true);
  assert.equal(stopped, 0);
  // (it is stepped only while a fight is on, so a fight that ends mid-aim leaves it there: the next fight's beginning sets it back)
  const begin = main.slice(main.indexOf('  private begin(): void {'), main.indexOf('  private anchorOfKind('));
  assert.ok(begin.indexOf('this.aimPace = 1;') > begin.indexOf('if (!fight(this.b)) return;'));
});

test('a "Sure? Tap again" is not answered by the bounce of the finger that asked it, on any button that asks', () => {
  assert.equal(answersSure(1000, 1000), false);
  assert.equal(answersSure(1000, 1050), false);
  assert.equal(answersSure(1000, 1300), false, 'an eager double tap');
  assert.equal(answersSure(1000, 1000 + SURE_READ_MS), true);
  // (made before the question was up, however late a stuttering page handles it)
  assert.equal(answersSure(1600, 1020), false);
  // (the finger's own time, off the event being handled; none being handled, now)
  const g = globalThis as { event?: unknown };
  g.event = { timeStamp: 1020 };
  assert.equal(tapAt(), 1020);
  delete g.event;
  assert.ok(Math.abs(tapAt() - performance.now()) < 50);
  // (every button that asks twice goes through the rule: Start over, a game that could not start, leaving a run, Recycle, Respec, Recall, Retire)
  for (const f of ['settings', 'startFailed', 'twoTap', 'talentView', 'home', 'menuHeroes']) assert.match(readFileSync(`src/${f}.ts`, 'utf8'), /answersSure\([^\n]+, tapAt\(\)\)/, f);
  // (and a new one that asks in its own way is caught: whoever writes "Sure?" or "Tap again" on a button uses the rule, or hands its
  // words to `twoTap`, which is held to the rule just above)
  for (const f of readdirSync('src').filter((x) => x.endsWith('.ts') && x !== 'startFailedRules.ts' && x !== 'sureRules.ts')) {
    const src = readFileSync(`src/${f}`, 'utf8').replace(/^\s*(\/\/|\*|\/\*).*$/gm, '');
    if (/['`](Sure\?|[^'`\n]*Tap again)/.test(src)) assert.ok(src.includes('answersSure(') || src.includes("import { twoTap } from './twoTap'"), `${f} asks twice without the rule in sureRules.ts`);
  }
});

test('Back knows the War Horn’s fan, and the king’s spell nodes keep out of Settings', () => {
  const fan = BACK_LAYERS.find((l) => l.sel.startsWith('.hfLayer'));
  assert.ok(fan && fan.kind === 'overlay' && fan.act?.includes('.hfHorn'), 'its horn puts it away');
  assert.match(readFileSync('src/spellFan.css', 'utf8'), /body\.settingsUp \.sfNodes \{ display: none; \}/);
  const s = readFileSync('src/settings.ts', 'utf8');
  assert.ok(s.includes("classList.add('settingsUp')") && s.includes("classList.remove('settingsUp')"));
});

test('the rune row is put away under the camp, and back at the deploy', () => {
  assert.ok(main.includes("canEdit: () => this.b.phase === 'deploy' && !this.auto && !this.homeUp,"));
  assert.match(main, /this\.homeUp = !home\.hidden;\n\s*this\.syncRunes\(\);/);
});

test('a fight is held while Settings is open and runs on as it closes; one the player paused stays paused', () => {
  const watch = main.slice(main.indexOf('// (PAUSE-TIPS: Settings opened from the paused card'), main.indexOf(".observe($('settings')"));
  assert.match(watch, /if \(open\) this\.pauseFight\('settings', false\);\n\s*else if \(this\.paused === 'settings'\) this\.resumeFight\(\);/);
  // (the music plays on under Settings, whose sliders are set by ear; a fight held before it opened goes back to its quiet as it closes)
  assert.ok(watch.includes("if (this.paused && this.paused !== 'settings') holdSound(!open);"));
  assert.match(main, /if \(why === 'settings'\) hushMoment\(\);\n\s*else holdSound\(true\);/);
  // (already paused, by the player or a tutorial, it keeps its own reason, so closing Settings does not let it go)
  const hold = main.slice(main.indexOf('private pauseFight('), main.indexOf('private pauseFight(') + 900);
  assert.ok(hold.indexOf('if (this.paused) return;') > 0 && hold.indexOf('if (this.paused) return;') < hold.indexOf('this.paused = why;'));
});

test('a sting still ringing as the board is left fades out, after the next place’s music is asked for', () => {
  const s = readFileSync('src/render/sound.ts', 'utf8');
  const fn = s.slice(s.indexOf('export function setScene('), s.indexOf('/** Holds the music and the ambience down'));
  assert.match(fn, /const left = music\.place === 'deploy' && placeOf\(scene\) !== 'deploy';\n\s*music = atPlace/);
  assert.ok(fn.indexOf('syncMusic();') < fn.indexOf('if (left) engine?.music.stopSting();'));
});

test('a popup that came up beneath a menu does not swallow the taps on that menu', () => {
  const g = readFileSync('src/popupGuard.ts', 'utf8');
  assert.ok(g.includes("t.closest('.omVeil')") && g.includes('now - o.at < GUARD_MS && under(o)'));
  // (only the young one lying under the tapped menu is left out: a menu's own youth, and a popup over it, still count)
  assert.match(g, /layer === o\.e \|\| layer\.contains\(o\.e\) \|\| o\.e\.contains\(layer\)\) return false;/);
});

test('a bench hero is recycled from its panel, with the question, and no button for it lies under the panel', () => {
  assert.ok(!main.includes("className = 'recycle'"), 'the covered button is gone');
  assert.match(main, /onRecycle: \(\) => this\.chosen !== null && this\.recycleDropped\(this\.chosen\)/);
  assert.match(main, /!placed && this\.run\.roster\.length > 1 && !isCastHero\(this\.run, h\) && !h\.guest \? \{ recycle: recycleValue\(this\.run\) \}/);
  const live = readFileSync('src/heroLive.ts', 'utf8');
  assert.ok(live.includes("t.closest('.fhlRecycle')") && live.includes('sell.hidden = d?.recycle === undefined;'));
});

test('a ready pair tapped while another still merges waits its turn; the pair merging is not queued twice', () => {
  const fn = main.slice(main.indexOf('  private tapMerge(id: number): void {'), main.indexOf('  /** DEPLOY-INSPECT: the chosen hero'));
  assert.match(fn, /if \(this\.merging\) \{\n\s*if \(!this\.mergingPair\.includes\(id\) && !this\.mergeNext\.includes\(id\)\) this\.mergeNext\.push\(id\);\n\s*return;/);
  assert.ok(fn.includes("if (this.b.phase !== 'deploy') return void (this.mergeNext = []);"), 'none waits into a fight');
  assert.ok(fn.indexOf('this.mergeHeroes(now[0], now[1])') < fn.indexOf('this.mergeNext.shift()'));
});

test('a button that asks: the phone\'s Back puts its question and never answers it, however often; the road\'s Skip is one', async (t) => {
  const { twoTap } = await import('../src/twoTap');
  let clock = 1000;
  t.mock.method(performance, 'now', () => clock);
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const b = {
    textContent: 'Skip',
    childNodes: ['Skip'],
    replaceChildren(...w: string[]) { this.textContent = w.join(''); },
    tap: () => {},
    addEventListener(_: string, f: () => void) { this.tap = f; },
  };
  let left = 0;
  const ask = twoTap(b as unknown as HTMLButtonElement, 'Leave them? Tap again', () => left++);
  for (let i = 0; i < 5; i++) {
    ask();
    clock += 900;
    t.mock.timers.tick(900);
    assert.equal(b.textContent, 'Leave them? Tap again');
  }
  assert.equal(left, 0);
  // (left alone it is Skip again, and a tap only asks)
  t.mock.timers.tick(3100);
  assert.equal(b.textContent, 'Skip');
  b.tap();
  assert.equal(left, 0);
  clock += 800;
  b.tap();
  assert.equal(left, 1);
  const view = readFileSync('src/roadBoonsView.ts', 'utf8');
  assert.match(view, /const ask = twoTap\(foot\.back!, 'Leave them\? Tap again', \(\) => menu\.close\(\)\);/);
  assert.match(view, /addEventListener\('omback', \(e\) => \{\n\s*if \(settled\) return;\n\s*e\.preventDefault\(\);\n\s*ask\(\);/);
  assert.match(readFileSync('src/phoneBack.ts', 'utf8'), /if \(!e\.dispatchEvent\(new Event\('omback', \{ cancelable: true \}\)\)\) return;/);
});
