// FIX-FIRST-HOUR (docs/notes/fix-first-hour.md): a brand-new player's first hour and offline play, the bugs found by playing a fresh save
// by touch and by cutting the network: the tutorial's hand never points at a tile hidden behind the king; the first rune's card waits until
// the guided run's marks let the rune be dragged; the page asks only for the raven paintings the build found; and every file the build
// writes for the page is in the service worker's list.
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
// @ts-expect-error: a plain Node module of the tool's, with no types
import { listFaults, NOT_KEPT } from '../tools/fix-first-hour/list.mjs';
import { KING_FIELD_H, kingCover } from '../src/kingFieldRules';
import { aimPlace, ALWAYS_OPEN, currentStep, RUN_ORDER, runeCardWaits, runPartOn, type CoachScreen, type FirstSteps } from '../src/firstStepsRules';
import { RAVEN_ART, ravenArtToLoad } from '../src/heroHorizonRules';
import { DECREE_CAST, decreeLines } from '../src/decreeWords';
import { fingerUnder, HOLD_LIFT } from '../src/mergeDropRules';
import { comebackTips } from '../src/sim/comeback';
import { ARMIES } from '../src/sim/armies';
import { armyChallenge, firstArmyAhead } from '../src/sim/armyChallenge';
import { campWarning, overmatchAdvice } from '../src/campAdviceRules';
import { FIXED_PACKS } from '../src/sim/starter';
import { spellsOfMine, spellsWords } from '../src/noticeRules';
import { SCHOOLS, firstSpells } from '../src/sim/schools';
import { aimSide } from '../src/spellAimRules';
import { BASIC_MANA, SPELLS } from '../src/sim/spells';
import { startedMeta } from '../src/sim/meta';
import { xpFor } from '../src/sim/levels';

describe('FIX-FIRST-HOUR: the tutorial\'s tile', () => {
  it('the king covers the tiles straight behind the feet, and none to the side or beyond the crown', () => {
    const c = kingCover(100, 200);
    const inside = (x: number, y: number) => x > c.x && x < c.x + c.w && y > c.y && y < c.y + c.h;
    assert.ok(inside(100, 200 - KING_FIELD_H * 0.3), 'a tile a third of the king\'s height behind the feet is hidden');
    assert.ok(inside(100, 200 - KING_FIELD_H), 'so is one behind the crown');
    assert.ok(!inside(100 + KING_FIELD_H, 200 - KING_FIELD_H * 0.3), 'a tile a king\'s height to the side is clear');
    assert.ok(!inside(100, 200 - KING_FIELD_H * 1.5), 'and one well beyond the crown');
  });
  it('the hand ends where a finger must let go for the hero to land on that tile', () => {
    assert.equal(fingerUnder(300) - HOLD_LIFT, 300, 'the drop lands HOLD_LIFT over the finger');
    const main = readFileSync('src/main.ts', 'utf8');
    const spot = main.slice(main.indexOf('private coachSpot()'), main.indexOf('private coachLone()'));
    assert.match(spot, /spot\.y \+ fingerUnder\(0\) - 1/);
    assert.doesNotMatch(spot, /spot\.y \+ 24/, 'not the lift of before THUMB-HUD');
  });
  it('the page leaves a tile behind the king out, as it does one behind a hero', () => {
    const main = readFileSync('src/main.ts', 'utf8');
    const spot = main.slice(main.indexOf('private coachSpot()'), main.indexOf('private coachLone()'));
    assert.match(spot, /kingCover\(feet\.x, feet\.y\)/);
    assert.match(spot, /bodies\.push\(/);
  });
});

describe('FIX-FIRST-HOUR: the first rune\'s card', () => {
  const fs = (done: string[], more: Partial<FirstSteps> = {}): FirstSteps => ({ done, ...more }) as FirstSteps;
  it('waits while the guided run still has marks to show', () => {
    const early = fs(['hire', 'place', 'hire2', 'place2', 'fight']);
    assert.ok(runPartOn(early));
    assert.equal(runeCardWaits(early, false, 1), true, 'the second wave\'s deploy: the marks hold the screen');
  });
  it('comes once the last mark is done, the run has ended, or the tutorial is skipped', () => {
    assert.equal(runeCardWaits(fs([...RUN_ORDER]), false, 1), false);
    assert.equal(runeCardWaits(fs(['hire'], { ran: true }), false, 1), false);
    assert.equal(runeCardWaits(fs([], { off: true }), false, 1), false);
    assert.equal(runeCardWaits(undefined, false, 1), false);
  });
  it('has nothing to wait for with no rune, or once told', () => {
    assert.equal(runeCardWaits(fs([]), false, 0), false);
    assert.equal(runeCardWaits(fs([]), true, 2), false);
  });
});

describe('FIX-FIRST-HOUR: the raven paintings', () => {
  it('none is asked for until the build has found it', () => {
    assert.deepEqual(ravenArtToLoad([]), {});
  });
  it('each found is asked for by its served path', () => {
    assert.deepEqual(ravenArtToLoad(['raven-fly', 'campfire-far', 'something-else']), { fly: 'ravens/raven-fly.webp', fire: 'ravens/campfire-far.webp' });
    assert.equal(Object.keys(ravenArtToLoad(Object.values(RAVEN_ART))).length, 6);
  });
  it('the build tells the page which are in, copies them and lists them for offline play', () => {
    const build = readFileSync('build.mjs', 'utf8');
    assert.match(build, /__RAVEN_ART__: JSON\.stringify\(RAVEN_ART\)/);
    assert.match(build, /UI_FILES\.push\(`ravens\/\$\{f\}\.webp`\)/);
    assert.doesNotMatch(readFileSync('src/heroField.ts', 'utf8'), /loadImage\('ravens\//, 'no painting asked for by a fixed name');
  });
});

describe('FIX-FIRST-HOUR: the Decree\'s card in a new save', () => {
  it('says where the crown is when it stands alone, and names no spell fan', () => {
    const alone = decreeLines('standFast', 'alone');
    assert.ok(alone.includes(DECREE_CAST.alone));
    assert.ok(!alone.some((l) => /spell fan/.test(l)), 'no fan is on the screen before the Mage Tower stands');
    assert.match(DECREE_CAST.alone, /low on the right/);
    assert.ok(decreeLines('standFast', 'fan').includes(DECREE_CAST.fan), 'with spells, the fan as before');
  });
  it('the page tells the card which it is', () => {
    assert.match(readFileSync('src/main.ts', 'utf8'), /where: this\.fan\.decreeOnly \? 'alone' : 'fan'/);
  });
});

describe('FIX-FIRST-HOUR: the camp\'s tour lets the Rookery be raised', () => {
  const fs: FirstSteps = { done: [...RUN_ORDER, 'campCastle'], ran: true };
  const shut = ['summoning', 'heroes', 'spells', 'relics', 'eidolons'] as const;
  const camp = (more: Partial<CoachScreen>): CoachScreen => ({ where: 'home', clear: true, tab: 'battle', claimable: 2, castleOpen: true, ...more });
  it('the achievements\' mark does not come up over the Castle\'s map while the Rookery is still to raise', () => {
    assert.equal(currentStep(fs, camp({ tab: 'castle', shut })), null, 'the call was tapped, the map is on the Rookery\'s plot: nothing covers it');
  });
  it('it comes once the Rookery stands, or back on the Battle tab', () => {
    assert.equal(currentStep(fs, camp({ tab: 'castle', shut: shut.filter((f) => f !== 'summoning') }))?.id, 'campTrophy');
    assert.equal(currentStep(fs, camp({ tab: 'battle', shut }))?.id, 'campTrophy');
  });
});

describe('FIX-FIRST-HOUR: the first loss\'s pointers', () => {
  const lost = () => {
    const m = startedMeta(7);
    m.ranked = {};
    for (const k of m.party) m.xp[k] = xpFor(5);
    m.stones = 3;
    return m;
  };
  it('send no one to the Heroes tab or the Rookery before they are built', () => {
    const m = lost();
    const tips = comebackTips(m, { army: 'undead', tier: 0, party: m.party, shut: ['summoning', 'heroes', 'spells'] }, 10);
    assert.ok(!tips.some((t) => t.go?.to === 'heroes' || t.go?.to === 'recruit'), JSON.stringify(tips.map((t) => [t.id, t.go])));
    assert.ok(!tips.some((t) => t.id === 'talents' || t.id === 'rank' || t.id === 'summon'));
    const train = tips.find((t) => t.id === 'train');
    assert.ok(train && !train.button, 'the levels are still named, with no button to a shut tab');
    assert.ok(tips.length >= 2);
  });
  it('and send them there as before once the buildings stand', () => {
    const m = lost();
    const tips = comebackTips(m, { army: 'undead', tier: 0, party: m.party, shut: [] }, 10);
    assert.deepEqual(tips.find((t) => t.id === 'train')?.go, { to: 'heroes' });
    assert.ok(tips.some((t) => t.id === 'summon'));
  });
  it('a pointer to a hero opens no sheet under the Hall\'s shut card', () => {
    const home = readFileSync('src/home.ts', 'utf8');
    const go = home.slice(home.indexOf('goTo(go: ComebackGo)'), home.indexOf('goTo(go: ComebackGo)') + 600);
    assert.match(go, /if \(!featureOpen\(this\.meta, 'heroes'\)\) return;/);
  });
});

describe('FIX-FIRST-HOUR: the new spells\' card', () => {
  const tier1 = { kind: 'spells' as const, tiers: [{ tier: 1, spells: ['chain', 'frost', 'rally', 'hex', 'venom', 'spearThrow', 'cinders'] as never[] }] };
  it('names only the spells the save\'s own king can learn', () => {
    const mine = spellsOfMine(tier1, new Set(SCHOOLS.iron_stag.spells));
    assert.deepEqual(mine?.tiers, [{ tier: 1, spells: ['rally', 'spearThrow'] }]);
    assert.match(spellsWords(mine!).sub, /^2 new spells to learn/);
  });
  it('a second king\'s spells are named too, and a tier with none of theirs has no card', () => {
    assert.equal(spellsOfMine(tier1, new Set([...SCHOOLS.iron_stag.spells, ...SCHOOLS.ash_empress.spells]))?.tiers[0].spells.length, 3);
    assert.equal(spellsOfMine({ kind: 'spells', tiers: [{ tier: 1, spells: ['chain', 'frost'] as never[] }] }, new Set(SCHOOLS.iron_stag.spells)), null);
  });
});

describe('FIX-FIRST-HOUR: the first spell\'s ring', () => {
  it('a strike is aimed at the foes, a spell that only helps at the heroes', () => {
    assert.equal(aimSide(['foe']), 'foe');
    assert.equal(aimSide(['foe', 'hero']), 'foe');
    assert.equal(aimSide(['hero', 'hero']), 'hero');
    assert.equal(aimSide([]), 'hero');
  });
  it('every starting king\'s Free spell strikes a foe, so its ring frames the foes', () => {
    assert.ok(BASIC_MANA > 0);
    for (const school of ['iron_stag', 'ash_empress', 'sun_viper'] as const) {
      const basic = firstSpells(SCHOOLS[school]).find((id) => SPELLS[id].basic)!;
      assert.match(SPELLS[basic].text, /foe/, `${basic} is a strike`);
    }
  });
  it('the card stands clear of the fighters the ring frames', () => {
    const size = { w: 340, h: 120 };
    const view = { w: 393, h: 852 };
    const controls = [{ x: 320, y: 660, w: 70, h: 70 }];
    const high = { x: 240, y: 110, w: 90, h: 70 };
    const at = aimPlace(size, view, controls, 8, high);
    assert.ok(at.y >= high.y + high.h || at.y + size.h <= high.y, `the card at ${at.y} is off the foes at ${high.y}`);
    assert.ok(at.y + size.h <= 660, 'and above the fight\'s controls');
    assert.deepEqual(aimPlace(size, view, controls, 8, { x: 10, y: 300, w: 80, h: 40 }), aimPlace(size, view, controls), 'fighters in the board\'s middle leave it where it stood');
  });
});

describe('FIX-FIRST-HOUR: playing offline', () => {
  const build = readFileSync('build.mjs', 'utf8');
  it('the build holds the service worker\'s list to the files it wrote, and fails on one left out', () => {
    assert.match(build, /const faults = listFaults\(out\);/);
    assert.match(build, /process\.exitCode = 1;/);
  });
  it('only the worker, the source map, the policy pages and the rulers\' own cuts of the ending are never kept', () => {
    const kept = (f: string) => !NOT_KEPT.some((re: RegExp) => re.test(f));
    for (const f of ['sw.js', 'game.js.map', 'privacy.html', 'terms.html', 'films/ending/the-ending-rose_duchess.mp4']) assert.ok(!kept(f), f);
    for (const f of ['game.js', 'index.html', 'films/the-ending.mp4', 'films/intro.mp4', 'audio/camp.opus', 'ravens/raven-fly.webp', 'art/units/knight-ABCDEFGH.webp']) assert.ok(kept(f), f);
  });
  it('the built game, when there is one: every file written for the page is listed, every listed file written', { skip: !existsSync('out/web/sw.js') }, () => {
    const f = listFaults('out/web');
    assert.deepEqual(f.unlisted, [], 'written and not listed');
    assert.deepEqual(f.missing, [], 'listed and not written');
    assert.deepEqual(f.twice, []);
    assert.ok(f.listed > 1000);
  });
  it('a new version\'s worker keeps the version before\'s files while its page may still be on show', () => {
    // (QUICK-UPDATES moved the worker to `src/serviceWorker.js`; `test/quick-updates.test.ts` plays this through)
    const sw = readFileSync('src/serviceWorker.js', 'utf8');
    assert.match(sw, /if \(\(await pages\(\)\)\.length > 1\) return;/, 'nothing is cleared while another page is open');
    assert.match(sw, /if \(!\(await pages\(\)\)\.length\) await tidy\(\);/, 'at once only when no page is open');
    assert.match(sw, /if \(nav\) void wait\(5000\)\.then\(tidy\)/, 'else once a page has been opened under the new worker');
    assert.match(sw, /return r\.ok \? r : fromBefore\(e\.request\)\.then\(\(hit\) => hit \|\| r\);/, 'a file the server no longer has comes from what was kept');
  });
});

describe('FIX-FIRST-HOUR: a new save\'s first army', () => {
  it('is never called Overmatched, whichever band was chosen, on the camp or the army\'s page', () => {
    for (const pack of FIXED_PACKS) {
      const m = startedMeta(7);
      m.unlocked = [...pack.heroes];
      m.party = [...pack.heroes];
      m.xp = {};
      const c = armyChallenge(m, ARMIES[0], 0);
      assert.notEqual(c.label, 'Overmatched', `${pack.name}: ${c.strength} against ${c.target}`);
      assert.equal(campWarning(m, ARMIES[0]), null, pack.name);
      assert.equal(overmatchAdvice(m, ARMIES[0], 0), null, pack.name);
    }
  });
  it('the estimate is as it was for every other fight: a harder tier, the next army, a save with an army beaten', () => {
    const m = startedMeta(7);
    m.party = [...FIXED_PACKS[1].heroes];
    m.xp = {};
    assert.equal(firstArmyAhead(m, ARMIES[0], 0), true);
    assert.equal(firstArmyAhead(m, ARMIES[0], 1), false);
    assert.equal(firstArmyAhead(m, ARMIES[1], 0), false);
    assert.equal(armyChallenge(m, ARMIES[1], 0).label, 'Overmatched', 'the second army at level 1 still is');
    m.armies[ARMIES[0].id] = { waves: 15, best: 15, won: 15, clears: 1, stars: {}, met: { 0: 1 } };
    assert.equal(firstArmyAhead(m, ARMIES[0], 0), false);
  });
});

describe('FIX-FIRST-HOUR: the draw\'s foot, and what answers under a mark', () => {
  it('on a draw\'s page the button that leaves is the lowest, where the camp\'s tabs were: a tap out of habit sends no raven', () => {
    const foot = readFileSync('src/index.html', 'utf8').match(/<footer class="gachaActions">[\s\S]*?<\/footer>/)![0];
    assert.ok(foot.indexOf('id="gachaClose"') > foot.indexOf('id="pull1"'));
    assert.ok(foot.indexOf('id="gachaClose"') > foot.indexOf('id="pull10"'));
  });
  it('the tap that sends a hero\'s arrival away ends on the arrival, never on the draw page\'s buttons under it', () => {
    const arrival = readFileSync('src/earnedArrival.ts', 'utf8');
    assert.match(arrival, /root\.addEventListener\('click', \(\) => leaving && close\(\)\);/);
    assert.match(arrival, /if \(e\.isTrusted\) leaving = true;\s*else close\(\);/);
  });
  it('the sound and Settings answer while a mark is up, and nothing else does', () => {
    assert.deepEqual([...ALWAYS_OPEN], ['#mute', '#gear', '#hmGear']);
    const page = readFileSync('src/index.html', 'utf8');
    for (const sel of ALWAYS_OPEN) assert.ok(page.includes(`id="${sel.slice(1)}"`), sel);
    assert.match(readFileSync('src/firstSteps.ts', 'utf8'), /closest\?\.\(ALWAYS_OPEN\.join\(', '\)\)\) return;/);
  });
});

describe('SECOND-HOUR: the king\'s magic mark', () => {
  it('waits until the spell button holds a spell: the tower finished mid-fight, it held the fight for a cast that could not be made', () => {
    assert.match(readFileSync('src/main.ts', 'utf8'), /spellReady: [^\n]*!this\.fan\.stale\(\) && !this\.fan\.decreeOnly && kingCastList/);
  });
});

describe('FIX-FIRST-HOUR: a page\'s card and a tip\'s bubble', () => {
  it('the card waits for the bubble to go, as it does for a hero\'s reveal', () => {
    const view = readFileSync('src/tutorialView.ts', 'utf8');
    assert.equal(view.match(/if \(revealing\(\) \|\| tipUp\(\)\)/g)?.length, 2);
    assert.match(view, /#tip:not\(\[hidden\]\)/);
  });
});
