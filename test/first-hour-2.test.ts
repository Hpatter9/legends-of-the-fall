// FIRST-HOUR-2 (docs/notes/first-hour-2.md): the first hour made quieter and plainer, from the new-player review's findings: one card a
// fight in a save's first runs, the rest told at the next deploy or the camp; the Pause, the Daily and the talents told where they apply;
// the first rune told by a card; the class an army is weak to named beside every hero; Auto-pick filling every slot; an Overmatched army
// said so plainly, with what to do instead; a title card before the king pick.
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ARMIES } from '../src/sim/armies';
import { armyTarget } from '../src/sim/armyChallenge';
import { newMeta, useStones, type Meta } from '../src/sim/meta';
import { firstPullHero, gateHeld, gateHold, holdForGate, sanctumFirst, sanctumStones, wholeLine, WHOLE_UNTIL } from '../src/sim/firstSummon';
import { GATES } from '../src/sim/castleGates';
import { countRunBegun, fightCardCap, firstRuns, FIRST_RUNS, mayStopFight } from '../src/firstHourRules';
import { dueAt, dueAtDeploy, dueAtFight, dueOnPage, markTutorialSeen, settleTutorials, TUTORIALS } from '../src/tutorialRules';
import { aimPlace, currentStep, goOnWord, roomInFight, RUN_ORDER, stepOf, type CoachScreen } from '../src/firstStepsRules';
import { fillParty, suggestParty } from '../src/sim/suggest';
import { GROWN } from '../src/sim/firstWin';
import { campWarning, overmatchAdvice, partyLevel } from '../src/campAdviceRules';
import { ownedOfClass, roleAndClass, weakClassName } from '../src/classWordsRules';
import { ARMY_MATCH, classOf } from '../src/sim/armyWeakness';
import { TITLE_BEAT } from '../src/titleBeat';
import { TIPS } from '../src/tips';
import { armyRun, summon, summonCost, SUMMON_BASE, SUMMON_STEP } from '../src/sim/run';
import { EASY_STEP, easyHires, freshHire } from '../src/sim/firstHires';
import { mixSeed, Rng } from '../src/sim/rng';
import { easyStartFor } from '../src/firstHourRules';
import { featureOpen, GATE_FEATURES, shutFeatures } from '../src/featureGate';
import { campGate, gateOffered, siteOffer } from '../src/sim/castleGates';
import { buildRows, greyed } from '../src/keepBuildRules';

const beat = (m: Meta, n: number): void => {
  for (const a of ARMIES.slice(0, n)) m.armies[a.id] = { best: 15, won: 15, clears: 1, stars: {} };
};
const fresh = (): Meta => {
  const m = newMeta(1);
  settleTutorials(m);
  return m;
};
/** A save past the guided run (its coach marks done or off). */
const pastGuide = (m: Meta): Meta => {
  m.firstSteps = { done: [...RUN_ORDER], ran: true };
  return m;
};

describe('FIRST-HOUR-2: one card a fight in the first runs', () => {
  it('a new save is in its first runs until FIRST_RUNS army runs have begun; a save from before never is', () => {
    const m = pastGuide(fresh());
    assert.equal(m.runsBegun, 0);
    assert.ok(firstRuns(m));
    assert.equal(fightCardCap(m), 1);
    for (let i = 0; i < FIRST_RUNS; i++) assert.ok(countRunBegun(m, 100 + i));
    assert.equal(firstRuns(m), false);
    assert.equal(fightCardCap(m), Infinity);
    // (a run taken up again is not counted twice)
    const n = fresh();
    assert.ok(countRunBegun(n, 7));
    assert.equal(countRunBegun(n, 7), false);
    assert.equal(n.runsBegun, 1);
    // (an old save, no `runsBegun`: past its first runs, and nothing counted)
    const old = pastGuide(fresh());
    delete old.runsBegun;
    assert.equal(firstRuns(old), false);
    assert.equal(countRunBegun(old, 1), false);
    // (the guided run on: first runs whatever the count)
    const guided = fresh();
    guided.firstSteps = { done: [] };
    guided.runsBegun = 99;
    assert.ok(firstRuns(guided));
  });

  it('a card may come over a fight only while it has room: the first, or the one already up', () => {
    const m = fresh();
    assert.ok(mayStopFight(m, [], 'spell'));
    assert.ok(mayStopFight(m, ['spell'], 'spell'), 'the card up is not a second one');
    assert.equal(mayStopFight(m, ['spell'], 'decree'), false);
    const later = pastGuide(fresh());
    later.runsBegun = FIRST_RUNS;
    assert.ok(mayStopFight(later, ['spell', 'decree'], 'pause'));
  });

  it('a coach mark over a fight waits for a fight with room; off a fight it is never held back', () => {
    const skills = stepOf('skills')!;
    const fight = (o: Partial<CoachScreen>): CoachScreen => ({ where: 'fight', clear: true, armyRun: true, fightMs: 2000, spellReady: true, fightCap: 1, ...o });
    assert.ok(roomInFight(skills, fight({ fightCards: [] })));
    assert.equal(roomInFight(skills, fight({ fightCards: ['decree'] })), false);
    assert.ok(roomInFight(skills, fight({ fightCards: ['skills'] })));
    assert.ok(roomInFight(skills, { where: 'deploy', clear: true, fightCards: ['decree'], fightCap: 1 }));
    // (the guided run's first fight: only the spell's mark)
    const fs = { done: ['hire', 'place', 'hire2', 'place2', 'fight'] };
    assert.equal(currentStep(fs, fight({ fightCards: [] }))!.id, 'spell');
  });

  it('in the first runs no tutorial holds a fight: those meant for its start are told on the deploy screen instead', () => {
    const m = pastGuide(fresh());
    beat(m, 4);
    m.opened = ['castle'];
    const fightOnes = dueAt(m, 'fight');
    assert.ok(fightOnes.length > 0);
    assert.deepEqual(dueAtFight(m), []);
    for (const id of dueAt(m, 'deploy')) markTutorialSeen(m, id);
    const atDeploy = dueAtDeploy(m);
    assert.ok(atDeploy.length > 0 && atDeploy.length <= 2);
    assert.ok(atDeploy.some((id) => fightOnes.includes(id)), `${atDeploy}`);
    // (past the first runs, as before)
    m.runsBegun = FIRST_RUNS;
    assert.deepEqual(dueAtFight(m), fightOnes);
    assert.deepEqual(dueAtDeploy(m), dueAt(m, 'deploy'));
  });

  it('the Pause and the Daily are told at the camp, the talent points on the Hero Field, the first rune at a deploy', () => {
    const of = (id: string) => TUTORIALS.find((t) => t.id === id)!;
    assert.equal(of('pause').at, 'camp');
    assert.equal(of('daily').at, 'camp');
    assert.equal(of('talents').at, 'tavern');
    const m = fresh();
    beat(m, 1);
    // (FIRST-HOUR-3: the Castle's card is told on the camp too)
    assert.deepEqual(dueOnPage(m, 'camp'), ['pause', 'daily', 'castle']);
    assert.equal(TUTORIALS.find((t) => t.id === 'castle')!.at, 'camp');
    // (a save whose guided camp tour told the Daily is not told it twice)
    m.firstSteps = { done: ['campDaily'], ran: true };
    assert.deepEqual(dueOnPage(m, 'camp'), ['pause', 'castle']);
    // (the first rune: once a rune has floated over the bar)
    const r = of('runeFirst');
    assert.equal(r.at, 'deploy');
    assert.equal(r.open(fresh()), false);
    assert.equal(r.open({ ...fresh(), runeMet: true }), true);
    assert.match(r.lines.join(' '), /Drag it onto a hero/);
    markTutorialSeen(m, 'pause');
    markTutorialSeen(m, 'castle');
    assert.deepEqual(dueOnPage(m, 'camp'), []);
    // (a page's cards wait for a hero's reveal, showing or queued, to close)
    const view = readFileSync('src/tutorialView.ts', 'utf8');
    assert.match(view, /if \(revealing\(\)(?: \|\| tipUp\(\))?\) \{\n\s*setTimeout\(\(\) => offerPageTutorials\(page\), 1000\);/);
    assert.match(view, /if \(revealing\(\)(?: \|\| tipUp\(\))?\) \{\n\s*setTimeout\(show, 1000\);/);
  });
});

describe('FIRST-HOUR-2: the coach card and the words on screen', () => {
  // (FIRST-HOUR-3, the director: the shut button of a do-it step reads as what to do, in the quiet style, and is gold only when it can be
  //  pressed; FIRST-HOUR-2 had kept it gold while shut)
  it('a do-it step\'s shut button says what to do, quietly; Next is gold only when a tap goes on; "Skip tutorial" is a small word', () => {
    const css = readFileSync('src/firstSteps.css', 'utf8');
    assert.match(css, /\.coVeil \.coCard \.omFoot button\.omPrimary\.coWait:disabled \{[^}]*border-image: none;[^}]*font: italic/);
    assert.doesNotMatch(css, /button\.omPrimary:disabled \{[^}]*plate-primary/);
    assert.equal(goOnWord(stepOf('spell')!), 'Cast to go on');
    assert.equal(goOnWord(stepOf('hire')!), 'Hire to go on');
    assert.equal(goOnWord(stepOf('lives')!), 'Next');
    assert.match(css, /\.coVeil \.coCard \.omFoot button\.omBack\.omDanger \{[^}]*border-image: none;[^}]*text-decoration: underline/);
  });

  it('Recycle is said where it comes from, and the chests where they are (no cart)', () => {
    assert.match(stepOf('lone')!.line, /drag it off the bench onto the Recycle spot/);
    assert.doesNotMatch(TIPS.stash.text, /cart/);
    assert.match(TIPS.stash.text, /Battle tab/);
    assert.doesNotMatch(readFileSync('src/sim/comeback.ts', 'utf8'), /on the cart/);
  });

  it('a title card comes before the king pick on a new save', () => {
    assert.equal(TITLE_BEAT.title, 'Legends of the Last Keep');
    assert.ok(TITLE_BEAT.line.length > 40 && TITLE_BEAT.line.length <= 180);
    const main = readFileSync('src/main.ts', 'utf8');
    // (FILM-WIRE-2: the intro film, when it is in, plays between the title card's Begin and the king pick, and nothing else does)
// (FIX-SPEED 2: a new player's film plays in the title's own step, while the pictures come; a save with no king has both here)
    assert.match(main, /fontsIn\.then\(\(\) => titleBeat\(\)\)\.then\(film\)/);
    assert.match(main, /const film = async \(\)[^\n]*\n\s*begun\(\);\n\s*if \(!intro\) return;\n[^\n]*\n\s*await playStory\(intro\);/);
    assert.match(main, /if \(!title\) await titleBeat\(\);\n\s*const film = [^\n]*introFilm\(this\.meta\)[^\n]*\n\s*if \(film\) \{\n\s*markFilm\(this\.meta, film\.name\);\n\s*saveMeta\(this\.meta\);\n\s*if \(!title\) await playStory\(film\);\n\s*\}\n\s*await pickKing\(this\.meta\);/);
    assert.match(readFileSync('src/titleBeat.ts', 'utf8'), /ornateMenu\(\{ id: 'titleBeat'/);
  });
});

describe('FIRST-HOUR-2: one class vocabulary', () => {
  it('every hero names its role and the class an army is weak to, and every class an army names is some hero\'s', () => {
    assert.equal(roleAndClass('paladin'), `Front-liner · ${weakClassName('paladin')}`);
    for (const k of ['paladin', 'inquisitor', 'cleric', 'ranger', 'knight']) assert.ok(weakClassName(k), k);
    const heroClasses = new Set(['paladin', 'inquisitor', 'cleric', 'beastmaster', 'mercenary', 'ranger', 'knight', 'minotaur', 'banneret'].map(classOf));
    // (the first two armies are weak to a class of every starting band: KING-FIRST 7)
    for (const id of ['orcs', 'undead']) assert.ok(ARMY_MATCH[id].weak.some((c) => heroClasses.has(c)), id);
    assert.deepEqual(ownedOfClass(['paladin', 'cleric', 'knight'], classOf('cleric')!), ['cleric']);
  });

  it('the starter pick, the War Council, the hero\'s card and the army\'s rows show the class', () => {
    assert.match(readFileSync('src/starter.ts', 'utf8'), /roleAndClass\(kind\)/);
    assert.match(readFileSync('src/party.ts', 'utf8'), /weakClassName\(kind\)/);
    assert.match(readFileSync('src/heroLive.ts', 'utf8'), /weakClassName\(v\.kind\)/);
    assert.match(readFileSync('src/armiesView.ts', 'utf8'), /matchBlock\(a\.id, true, m\.unlocked\)/);
  });
});

describe('FIRST-HOUR-2: Auto-pick and the Overmatched army', () => {
  it('Auto-pick fills every open slot it can', () => {
    const owned = ['paladin', 'cleric', 'inquisitor', 'ranger'];
    assert.deepEqual(fillParty(['paladin', 'cleric', 'inquisitor'], owned, 4), ['paladin', 'cleric', 'inquisitor', 'ranger']);
    assert.deepEqual(fillParty(suggestParty(owned, 4), owned, 4).length, 4);
    // (the strongest first, and never past the slots)
    assert.deepEqual(fillParty([], owned, 2, (k) => (k === 'ranger' ? 9 : k === 'cleric' ? 5 : 0)), ['ranger', 'cleric']);
    assert.deepEqual(fillParty(owned, owned, 3), owned.slice(0, 3));
  });

  it('an army far beyond the party says so plainly and offers a beaten army\'s tier, the Daily and levelling; an even one says nothing', () => {
    const m = newMeta(1);
    m.unlocked = ['paladin', 'cleric', 'inquisitor'];
    m.party = [...m.unlocked];
    m.xp = { paladin: 200, cleric: 200, inquisitor: 200 };
    beat(m, 1);
    const undead = ARMIES[1];
    const before = armyTarget(undead, 0);
    const adv = overmatchAdvice(m, undead, 0)!;
    assert.ok(adv, 'a level-low party against the second army is Overmatched');
    assert.match(adv.warn, /You are likely to lose/);
    assert.deepEqual(adv.tips.map((t) => t.kind), ['tier', 'daily', 'level']);
    assert.equal(adv.tips[0].army, ARMIES[0].id);
    assert.match(adv.tips[2].text, new RegExp(`level ${GROWN},`));
    assert.equal(adv.tips[2].text.includes(`averages ${partyLevel(m)}`), true);
    assert.match(campWarning(m, undead)!, /Overmatched, you are likely to lose\. First play the Orc Warband/);
    // (no number of the game's changed: the estimate is the War Room's own)
    assert.equal(armyTarget(undead, 0), before);
    // (a party strong enough: nothing said)
    m.xp = { paladin: 9e7, cleric: 9e7, inquisitor: 9e7 };
    assert.equal(overmatchAdvice(m, undead, 0), null);
    assert.equal(campWarning(m, undead), null);
  });

  it('on the army page an Overmatched fight keeps Prepare Battle as the second button', () => {
    const view = readFileSync('src/armiesView.ts', 'utf8');
    assert.match(view, /open && !risk \? 'primary asFight' : risk \? 'asFight asFightRisk' : 'asFight'/);
  });
});

describe('FIRST-HOUR-2 B: a new save\'s first runs hire more easily', () => {
  const band = ['paladin', 'inquisitor', 'cleric', 'ranger', 'knight'];
  const hires = (easy: boolean, n: number, seed = 41) => {
    const r = armyRun(seed, ARMIES[0].id, band);
    if (easy) r.easyStart = true;
    r.gold = 10_000;
    const kinds: string[] = [];
    const costs: number[] = [];
    for (let i = 0; i < n; i++) {
      costs.push(summonCost(r));
      kinds.push(summon(r)!.kind);
    }
    return { kinds, costs };
  };

  it('no copy is hired before every hero of the band is held; then the ordinary draw', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const { kinds } = hires(true, 8, seed);
      assert.deepEqual([...new Set(kinds.slice(0, 5))].sort(), [...band].sort(), `seed ${seed}: ${kinds}`);
    }
    // (a band of three: three different, then copies to merge)
    const r = armyRun(5, ARMIES[0].id, band.slice(0, 3));
    r.easyStart = true;
    r.gold = 10_000;
    const got = [0, 1, 2].map(() => summon(r)!.kind);
    assert.equal(new Set(got).size, 3);
    assert.equal(freshHire(r, band.slice(0, 3)), null);
  });

  it('the Hire\'s price rises by EASY_STEP, not SUMMON_STEP', () => {
    assert.ok(EASY_STEP < SUMMON_STEP);
    assert.deepEqual(hires(true, 4).costs, [SUMMON_BASE, SUMMON_BASE + EASY_STEP, SUMMON_BASE + 2 * EASY_STEP, SUMMON_BASE + 3 * EASY_STEP]);
    assert.deepEqual(hires(false, 4).costs, [SUMMON_BASE, SUMMON_BASE + SUMMON_STEP, SUMMON_BASE + 2 * SUMMON_STEP, SUMMON_BASE + 3 * SUMMON_STEP]);
  });

  it('a run without the mark hires exactly as before (later runs, recorded fights, the tools)', () => {
    // (the ordinary draw, written out: the pool on its own stream)
    const r = armyRun(77, ARMIES[0].id, band);
    r.gold = 10_000;
    for (let i = 0; i < 9; i++) {
      const want = band[new Rng(mixSeed(r.seed, 0x5033, r.nextId)).int(0, band.length - 1)];
      assert.equal(summon(r)!.kind, want);
    }
    assert.equal(easyHires({}), false);
  });

  it('the page marks a run only in a save\'s first runs, as it begins', () => {
    const m = newMeta(3);
    settleTutorials(m);
    assert.equal(easyStartFor(m), true);
    m.runsBegun = FIRST_RUNS;
    m.firstSteps = { done: [...RUN_ORDER], ran: true };
    assert.equal(easyStartFor(m), false);
    const main = readFileSync('src/main.ts', 'utf8');
    assert.match(main, /run\.easyStart === undefined && run\.summons === 0 && run\.roster\.length === 0 && easyStartFor\(this\.meta\)\) run\.easyStart = true;/);
    // (and the guided run, the board laid behind the camp on the first load, made fresh there, not loaded)
    assert.match(main, /if \(!seed && this\.run\.mode\?\.kind === 'army' && this\.run\.easyStart === undefined && this\.run\.summons === 0 && this\.run\.roster\.length === 0 && easyStartFor\(this\.meta\)\) this\.run\.easyStart = true;/);
  });
});

describe('FIRST-HOUR-2 A and C: the warband\'s words; cards wait for their feature', () => {
  it('the War Council says it chooses the band a run hires from, and the deploy points at Hire', () => {
    const html = readFileSync('src/index.html', 'utf8');
    assert.match(html, /<small>CHOOSE YOUR WARBAND<\/small><h2>War Council<\/h2>/);
    assert.match(html, /<small>Warband Power<\/small>/);
    const party = readFileSync('src/party.ts', 'utf8');
    assert.match(party, /'⚔ March with this warband'/);
    assert.match(party, /Warband of \$\{slots\}: hired in battle/);
    const card = TUTORIALS.find((t) => t.id === 'warband')!;
    assert.equal(card.at, 'warCouncil');
    assert.match(card.lines.join(' '), /None of them starts on the field/);
    assert.match(readFileSync('src/main.ts', 'utf8'), /· Hire from your warband`/);
  });

  it('a new save has every feature shut until its building stands (CASTLE-GATES); the coach and the mana tip ask it', () => {
    const m = newMeta(1);
    assert.deepEqual(shutFeatures(m), GATE_FEATURES);
    assert.ok(GATE_FEATURES.every((f) => !featureOpen(m, f)));
    m.castle.mageTower = 1;
    assert.deepEqual(shutFeatures(m), GATE_FEATURES.filter((f) => f !== 'spells'));
    const main = readFileSync('src/main.ts', 'utf8');
    assert.match(main, /shut: shutFeatures\(this\.meta\)/);
    assert.match(main, /featureOpen\(this\.meta, 'spells'\)\) tips\.offer\('mana'/);
  });
});

describe('FIRST-HOUR-3: the build list leads with the building the camp calls for', () => {
  it('with the Mage Tower and the Reliquary both offered, the Mage Tower (the next gate) comes first', () => {
    const m = newMeta(5);
    m.crowns = 5000;
    m.firstSteps = { done: [...RUN_ORDER], ran: true };
    // (six stars: the Mage Tower's three and the Reliquary's five)
    m.armies[ARMIES[0].id] = { best: 15, won: 15, clears: 1, stars: {}, met: { 0: 7 } } as Meta['armies'][string];
    m.armies[ARMIES[1].id] = { best: 15, won: 15, clears: 1, stars: {}, met: { 0: 7 } } as Meta['armies'][string];
    m.castle.sanctum = 1;
    m.castle.heroHall = 1;
    assert.ok(gateOffered(m, 'spells') && gateOffered(m, 'relics'));
    assert.equal(campGate(m)?.feature, 'spells');
    const rows = buildRows(m, { open: true, waits: '' }, (id) => siteOffer(m, id)).filter((r) => !greyed(r.state));
    assert.deepEqual(rows.slice(0, 2).map((r) => r.id), ['mageTower', 'armoury']);
  });

  // (QUIET-NOTICES, the owner: no such card in a run at all, not even on the next deploy screen: it waits for the main menus)
  it('a gate building that stands while a run is on keeps its card for the camp', () => {
    const main = readFileSync('src/main.ts', 'utf8');
    assert.match(main, /if \(gate && siteLevel\(this\.meta\.castle, site\) === 1\) oweGate\(q, gate\.feature\);/);
    assert.match(main, /onOpened: \(\) => \{\n(\s*\/\/.*\n)*\s*this\.notices\.pump\(\);/);
    assert.ok(!/gateWaiting|flushGates/.test(main));
  });
});

describe('FIRST-HOUR-3: the Sanctum first, the Decree alone, the card aside while aiming', () => {
  const guidedOver = (): Meta => {
    const m = newMeta(9);
    m.firstSteps = { done: [...RUN_ORDER], ran: true };
    m.unlocked = ['paladin', 'inquisitor', 'cleric'];
    return m;
  };

  it('a guided save\'s camp waits for the Sanctum and the first summon; a skipped or old save does not', () => {
    const m = guidedOver();
    assert.equal(sanctumFirst(m), true);
    m.castle.sanctum = 1;
    assert.equal(sanctumFirst(m), true, 'standing, but no stone used yet');
    m.pulls = 1;
    assert.equal(sanctumFirst(m), false);
    // (the guided run just ended, before the coach has noted it: `runOver`)
    const fresh = guidedOver();
    fresh.firstSteps = { done: [...RUN_ORDER] };
    assert.equal(sanctumFirst(fresh), false);
    assert.equal(sanctumFirst(fresh, true), true);
    const skipped = guidedOver();
    skipped.firstSteps!.off = true;
    assert.equal(sanctumFirst(skipped), false);
    const old = guidedOver();
    delete old.firstSteps;
    assert.equal(sanctumFirst(old), false);
  });

  it('the Sanctum puts the first summon in hand, and that summon is a whole new hero', () => {
    const m = guidedOver();
    m.stones = 0;
    assert.equal(sanctumStones(m), 1);
    assert.equal(m.stones, 1);
    assert.equal(sanctumStones(m), 0, 'never more than one, and only while none is held');
    const got = useStones(m, 1)!;
    assert.equal(got[0].isNew, true);
    assert.equal(m.unlocked.length, 4, 'four heroes before run 2');
    // (the director, FIRST-HOUR-3 round 3: every pull comes whole until six heroes are owned, then pulls are ordinary again)
    assert.equal(firstPullHero(m), true);
    m.stones = 5;
    for (let i = 0; i < 2; i++) assert.equal(useStones(m, 1)![0].isNew, true, 'whole while under six');
    assert.equal(m.unlocked.length, 6);
    assert.equal(firstPullHero(m), false, 'six owned: shards as for everyone');
    assert.equal(wholeLine(m), null);
    // (a save without the guided run pulls as before)
    const old = guidedOver();
    delete old.firstSteps;
    assert.equal(firstPullHero(old), false);
    assert.equal(sanctumStones(old), 0);
  });

  it('the camp holds its cards, the next army\'s page and the coach\'s War Room and Daily while the Sanctum comes first', () => {
    const home = readFileSync('src/home.ts', 'utf8');
    assert.match(home, /else if \(tab === 'battle' && !sanctumFirst\(this\.meta\) && !gateHeld\(this\.meta\)\) offerPageTutorials\('camp'\);/);
    assert.match(home, /battle\.classList\.toggle\('hmQuiet', sanctumFirst\(m\) \|\| gateHeld\(m\)\);/);
    assert.match(readFileSync('src/main.ts', 'utf8'), /if \(sanctumFirst\(this\.meta, true\)\) return;[\s\S]{0,200}if \(holdForGate\(this\.meta\)\) \{[\s\S]{0,120}return;\s*\}[\s\S]{0,240}if \(newcomer\(this\.meta\)\) return;\s*const focus = nextFight\(this\.meta\)\?\.army\.id \?\? armiesFocusAfterClear/);
    const s: CoachScreen = { where: 'home', clear: true, tab: 'battle', sanctumFirst: true };
    assert.equal(stepOf('campBattle')!.due(s), false);
    assert.equal(stepOf('campDaily')!.due(s), false);
    assert.equal(stepOf('campBattle')!.due({ ...s, sanctumFirst: false }), true);
  });

  it('with no spell to cast the book hides and the Decree\'s crown stands in its place; the book arrives with a flourish', () => {
    const fan = readFileSync('src/spellFan.ts', 'utf8');
    assert.match(fan, /this\.decreeOnly = !ids\.length && !!dec;/);
    assert.match(fan, /if \(this\.decreeOnly\) return void this\.host\.castDecree\(\);/);
    assert.match(fan, /this\.button\.classList\.add\('arrive'\);/);
    const css = readFileSync('src/spellFan.css', 'utf8');
    assert.match(css, /#spellFan\.decreeOnly #spellBtn \{ visibility: hidden; pointer-events: none; \}/);
    assert.match(css, /@media \(prefers-reduced-motion: reduce\) \{ #spellBtn\.arrive \{ animation: none; \} \}/);
  });

  it('while a spell is aimed the card stays low, out of the board\'s middle and under the fight\'s own controls', () => {
    const view = { w: 393, h: 852 };
    const size = { w: 360, h: 120 };
    const at = aimPlace(size, view, null);
    assert.equal(at.y, 852 - 8 - 120);
    // (the spell button, its "tap a tile" line and Advance, low on the board: the card stands under them all, over the heroes' rows)
    const controls = [{ x: 314, y: 619, w: 78, h: 78 }, { x: 160, y: 660, w: 150, h: 30 }, { x: 8, y: 640, w: 56, h: 56 }];
    const low = aimPlace(size, view, controls);
    for (const c of controls) assert.ok(low.y >= c.y + c.h, 'under each control, covering none');
    assert.ok(low.y >= view.h * 0.62);
  });
  it('a lone raven needs no tap: its flight plays through by itself (RAVENS 2: the lone card that waited for one is gone)', () => {
    const src = readFileSync('src/gacha.ts', 'utf8');
    assert.match(src, /this\.flight = new RookeryFlight\(box, this\.meta, got, \{/);
    assert.match(src, /onDone: \(\) => \{[\s\S]*?void this\.playJoins\(got, batch\)/);
    assert.doesNotMatch(src, /tarotTap/);
  });
  it('spells that come mid-run (the Mage Tower raised) rebuild the fan, so the book replaces the lone crown', () => {
    assert.match(readFileSync('src/spellFan.ts', 'utf8'), /stale\(\): boolean \{\s*return this\.host\.spells\(\)\.join\(\) !== this\.ids\.join\(\);/);
    assert.match(readFileSync('src/main.ts', 'utf8'), /if \(!this\.fan\.open && !this\.fan\.pressing && this\.fan\.stale\(\)\) this\.buildSpells\(\);/);
  });
  it('with no room under the controls the aiming card goes to the top, never the board\'s middle; aiming, it is its title and its button', () => {
    const at = aimPlace({ w: 340, h: 200 }, { w: 393, h: 852 }, [{ x: 314, y: 619, w: 78, h: 78 }, { x: 8, y: 640, w: 56, h: 56 }]);
    assert.equal(at.y, 8);
    const coach = readFileSync('src/firstSteps.ts', 'utf8');
    assert.match(coach, /card\.classList\.toggle\('coAim', aiming\);/);
    assert.match(coach, /\['#spellBtn', '#spellHint', '#tacticDock', '#ultDock'\]/);
    assert.match(readFileSync('src/firstSteps.css', 'utf8'), /\.coVeil \.coCard\.coAim \.coLine/);
  });
  it('the summon page says the first heroes come whole while they do', () => {
    const m = guidedOver();
    assert.match(wholeLine(m)!, new RegExp(`come at once.*until you have ${WHOLE_UNTIL}.*pleas`));
    assert.match(readFileSync('src/gacha.ts', 'utf8'), /\$\('pity'\)\.textContent = wholeLine\(m\) \?\? pityLine\(m\);/);
  });

  it('a win holds the next army\'s card once per gate while a building\'s call is open and its price in hand', () => {
    const m = guidedOver();
    m.castle.sanctum = 1;
    m.pulls = 1;
    const armies = m.armies as Record<string, { met?: Record<number, number> }>;
    armies.orcs = { ...(armies.orcs ?? {}), met: { 0: 7 } } as never;
    m.crowns = 10;
    assert.equal(gateHold(m), null, 'the Hall\'s price not in hand');
    m.crowns = 500;
    assert.equal(gateHold(m), 'heroes');
    assert.equal(holdForGate(m), true);
    assert.equal(gateHeld(m), true, 'the camp holds: battle quiet, the call loud');
    assert.equal(holdForGate(m), false, 'once per gate');
    m.castle.heroHall = 1;
    assert.equal(gateHeld(m), false, 'built: the hold is over');
    assert.equal(gateHold(m), 'spells', 'the next gate may hold once in turn');
    const old = guidedOver();
    delete old.firstSteps;
    old.castle.sanctum = 1;
    old.crowns = 500;
    (old.armies as Record<string, unknown>).orcs = { ...(armies.orcs as object) };
    assert.equal(gateHold(old), null, 'a save without the guided run is as before');
    assert.deepEqual(GATES.map((g) => g.stars), [0, 3, 3, 6, 9]);
  });
});
