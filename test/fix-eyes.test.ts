import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { AIM_HOW_COLOUR, AIM_HOW_SHAPE, type AimHow } from '../src/spellAimRules';
import { deployChip } from '../src/armyWeaknessRules';
import { heroName } from '../src/sim/heroNames';
import { ARMIES } from '../src/sim/armies';
import { ALL_HEROES } from '../src/sim/units';

// FIX-EYES (docs/notes/fix-eyes.md): the phone's own settings and every pair of eyes.

const css = (f: string): string => readFileSync(`src/${f}`, 'utf8');

test('the page is never laid out narrower than 360, and is let be from 360 up', () => {
  const html = readFileSync('src/index.html', 'utf8');
  const plain = /<meta name="viewport" content="([^"]+)"/.exec(html)![1];
  const code = /<meta name="viewport"[^>]*>\s*<script>([\s\S]*?)<\/script>/.exec(html)![1];
  let writes = 0;
  let content = plain;
  const tag = { get content() { return content; }, set content(v: string) { writes++; content = v; } };
  let onResize = (): void => undefined;
  // (a phone `own` wide: laid out at the tag's width, and drawn to fit)
  let own = 277;
  const laid = (): number => Number(/width=(\d+)/.exec(content)?.[1] ?? own);
  const window = {
    visualViewport: { get width() { return laid(); }, get scale() { return own / laid(); } },
    get innerWidth() { return laid(); },
    addEventListener: (_: string, f: () => void) => (onResize = f),
  };
  runInNewContext(code, { window, document: { querySelector: () => tag } });
  assert.equal(laid(), 360);
  onResize();
  onResize();
  assert.equal(writes, 1, 'settled at once: its own change of width does not set it off again');
  for (const w of [360, 393, 412, 800]) {
    own = w;
    onResize();
    assert.equal(content, plain, `${w}`);
  }
  own = 317;
  onResize();
  assert.equal(laid(), 360);
});

test('what a spell does to a fighter is told by the mark\'s shape, not its colour alone', () => {
  const hows = Object.keys(AIM_HOW_COLOUR) as AimHow[];
  assert.equal(new Set(hows.map((h) => AIM_HOW_SHAPE[h].join())).size, hows.length);
  for (const h of hows) assert.ok(AIM_HOW_SHAPE[h].length >= 6 && AIM_HOW_SHAPE[h].length % 2 === 0, h);
  // (and the tile that says "not here" wears a cross; an ailment wears a sign in the live stats)
  assert.match(css('render/boardView.ts'), /if \(kind === 'bad'\) \{[\s\S]{0,120}lineTo|if \(kind === 'bad'\) \{[\s\S]{0,300}moveTo/);
  assert.match(css('heroLive.ts'), /e\.good \? '' : `<i class="fhlDown">/);
});

/** WCAG's contrast of two colours (#rrggbb). */
function contrast(a: string, b: string): number {
  const lum = (h: string): number => {
    const [r, g, bl] = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
  };
  const [x, y] = [lum(a), lum(b)];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

test('small words stand 4.5 to 1 off the ground they were measured on', () => {
  const say = /--ornate-brass-say: (#[0-9a-f]{6})/.exec(css('ornateMenus.css'))![1];
  // (the lightest of the menus' green, at the head's glow)
  assert.ok(contrast(say, '#3c3c2c') >= 4.5, `brass words ${contrast(say, '#3c3c2c')}`);
  assert.match(css('ornateMenus.css'), /\.omEyebrow \{[^}]*color: var\(--ornate-brass-say\)/);
  // (the quest board's inks on its parchment)
  const board = css('questBoard.css');
  const inks = ['qbRules', 'qbDays', 'qbDays.last', 'qbReward', 'qbProgress', 'qbSaid', 'qbTaken'];
  for (const k of inks) {
    const rule = new RegExp(`^\\.${k.replace('.', '\\.')} \\{([^}]*)\\}`, 'm').exec(board);
    const ink = /(?:^|[ ;\n])color: (#[0-9a-f]{6})/.exec(rule?.[1] ?? '')?.[1];
    assert.ok(ink, `${k}: its ink`);
    assert.ok(contrast(ink!, '#bd8b4d') >= 4.5, `${k} ${contrast(ink!, '#bd8b4d')}`);
  }
});

test('a screen reader hears the army chip in words, and comes to the heroes on the bench', () => {
  for (const a of ARMIES) {
    const chip = deployChip(a.id, ALL_HEROES, heroName);
    if (!chip) continue;
    assert.doesNotMatch(chip.said, /[▲▼]/);
    assert.match(chip.said, /^Against .+\. Weak to .+, resists .+\./, a.id);
  }
  const main = css('main.ts');
  assert.match(main, /card\.setAttribute\('role', 'button'\);/);
  assert.match(main, /pips\.setAttribute\('aria-hidden', 'true'\);/);
  assert.match(css('ornateMenu.ts'), /card\.focus\?\.\(\{ preventScroll: true \}\)/);
});

test('with animations removed, the chest, the horn and the page\'s own flourishes keep still', () => {
  assert.match(css('eidolons.css'), /prefers-reduced-motion: reduce\) \{ \.ehHorn\[data-state='ready'\] \.ehAura \{ animation: none; \}/);
  assert.match(css('pixel.css'), /\.chestPic\.burst, \.chestShow\.lit \.chestGlow \{ animation: none; \} \.chestShow\.lit \.chestSparks \{ display: none; \}/);
  const fx = css('render/uiFx.ts');
  for (const f of ['summonBurst', 'recyclePuff']) assert.match(fx, new RegExp(`function ${f}\\([^{]*\\{\\n(?:\\s*//.*\\n)?\\s*if \\(reducedMotion\\(\\)\\) return;`), f);
  assert.match(fx, /const dx = still \? 0/);
});
