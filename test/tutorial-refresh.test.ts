// TUTORIAL-REFRESH (docs/notes/tutorial-refresh.md): the tutorials brought up to the game as it stands, and the coach card's foot.
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { STEPS } from '../src/firstStepsRules';
import { newMeta } from '../src/sim/meta';
import { unreadTutorials, settleTutorials, TUTORIALS } from '../src/tutorialRules';

/** Every word a player reads in the tutorials: the unlock cards and the guided run's marks. */
const words: { id: string; text: string }[] = [
  ...TUTORIALS.map((t) => ({ id: t.id, text: [t.title, ...t.lines, t.when].join(' ') })),
  ...STEPS.map((s) => ({ id: s.id, text: `${s.title} ${s.line}` })),
];

/** Every source file under src/, and the page. */
const sources = (dir: string): string[] =>
  readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? sources(p) : /\.(ts|html)$/.test(f) ? [p] : [];
  });
// (the tutorials' own files aside: they name the selectors they look for)
const all = sources('src')
  .filter((p) => !/(firstSteps|tutorialRules)\.ts$/.test(p))
  .map((p) => readFileSync(p, 'utf8'))
  .join('\n');

/** Whether a selector's id or class is put on the page somewhere: written in the page, or set by the code. */
function onPage(sel: string): boolean {
  for (const part of sel.split(/[\s>]+/)) {
    const m = /^(?:[a-z]+)?([#.])([\w-]+)/.exec(part);
    if (!m) continue;
    const [, kind, name] = m;
    const ok =
      kind === '#'
        ? new RegExp(`id="${name}"|'${name}'`).test(all)
        : new RegExp(`class(?:Name)?\\s*=\\s*["'\`][^"'\`]*\\b${name}\\b|el\\(\\s*'\\w+',\\s*'[^']*\\b${name}\\b|classList\\.(?:add|toggle)\\('${name}'|class="[^"]*\\b${name}\\b`).test(all);
    if (!ok) return false;
  }
  return true;
}

describe('TUTORIAL-REFRESH: the tutorials as the game stands', () => {
  it('no tutorial names the Roster, Upgrade all, the tavern or the Spell switch (all gone)', () => {
    for (const { id, text } of words) {
      assert.doesNotMatch(text, /\broster\b/i, id);
      assert.doesNotMatch(text, /upgrade all/i, id);
      assert.doesNotMatch(text, /\btavern\b/i, id);
      assert.doesNotMatch(text, /spell switch|auto spells?\b/i, id);
    }
  });

  it('the spell button is low on the right, and the War Horn low on the left', () => {
    for (const { id, text } of words) {
      assert.doesNotMatch(text, /spell button low on the left/i, id);
      assert.doesNotMatch(text, /horn[^.]*on the right/i, id);
    }
  });

  it('every point a tutorial lights is still put on the page', () => {
    for (const t of TUTORIALS) if (t.point) assert.ok(onPage(t.point), `${t.id}: ${t.point} is on no page`);
  });

  it('every thing the guided run lights is still put on the page', () => {
    const view = readFileSync('src/firstSteps.ts', 'utf8');
    const sels = [...view.matchAll(/\bq\('([^']+)'\)/g)].map((m) => m[1]);
    // (FIRST-HOUR-4: the marks are eight, on the deploy's own buttons, the spell button and the camp's call)
    assert.ok(sels.length >= 5);
    for (const sel of sels) assert.ok(onPage(sel), `${sel} is on no page`);
  });

  it('the quest board has its own tutorial, there to read (FIRST-HOUR-4)', () => {
    const t = TUTORIALS.find((x) => x.id === 'quests');
    assert.ok(t && t.at === 'quests' && t.newer);
    assert.match(t.lines.join(' '), /read/);
    assert.match(t.lines.join(' '), /Complete/);
    const m = newMeta(1);
    settleTutorials(m);
    assert.ok(unreadTutorials(m).includes('quests'));
  });

  it('each Eidolon\'s mark and the Blinded ailment are told once the horn is held, to an older save too', () => {
    const t = TUTORIALS.find((x) => x.id === 'eidolonMarks');
    assert.ok(t && t.at === 'fight' && t.newer);
    assert.match(t.lines.join(' '), /Blinded/);
    const m = newMeta(1);
    assert.equal(t.open(m), false);
  });

  it('the Heroes page and the Chapel say what they are now', () => {
    const field = TUTORIALS.find((x) => x.id === 'tavern')!;
    assert.match(field.lines.join(' '), /window/i);
    assert.match(field.lines.join(' '), /still to answer/);
    assert.doesNotMatch(field.lines.join(' '), /field|plain|campfire/i);
    const chapel = TUTORIALS.find((x) => x.id === 'chapel')!;
    assert.doesNotMatch(chapel.lines.join(' '), /Spells tab opens/);
  });
});

describe('TUTORIAL-REFRESH: the coach card\'s foot', () => {
  const view = readFileSync('src/firstSteps.ts', 'utf8');
  // (FIRST-HOUR-3, the director: on a step that waits for something done, the shut button reads as what to do, "Cast to go on", not "Next")
  it('a button on every mark: "Next" where a tap goes on, what to do where the step waits; "Skip tutorial" is the small red way out', () => {
    assert.match(view, /back: \{ word: 'Skip tutorial', danger: true/);
    assert.match(view, /primary: \{ label: goOnWord\(step\), onClick: [^}]*, disabled: !step\.next \}/);
    // (the confirm's Skip is on the oxblood plate too)
    assert.match(view, /label: 'Skip',\s*danger: true/);
  });

  it('the danger variant is the standard\'s: named, styled small, on the oxblood plate', () => {
    const om = readFileSync('src/ornateMenu.ts', 'utf8');
    assert.match(om, /'omDanger'\] as const/);
    assert.match(readFileSync('src/ornateMenus.css', 'utf8'), /\.omBack\.omDanger[^{]*\{[^}]*flex: 0 0 auto/);
    assert.match(readFileSync('src/paintedButtons.css', 'utf8'), /\.omFoot button\.omDanger \{/);
  });
});
