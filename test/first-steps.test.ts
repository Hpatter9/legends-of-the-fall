import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ARMIES } from '../src/sim/armies';
import { loadMeta, newMeta, pickStarter, saveMeta, startedMeta, type Meta } from '../src/sim/meta';
import {
  coachOn,
  currentStep,
  finishStep,
  learnt,
  placeCoach,
  replayFirstSteps,
  RUN_ORDER,
  runPartOn,
  settleFirstSteps,
  settleScreen,
  skipFirstSteps,
  STEPS,
  stepOf,
  type CoachEvent,
  type CoachScreen,
  type FirstSteps,
} from '../src/firstStepsRules';

/** A new save, settled as its first load does. */
const fresh = (): Meta => {
  const m = newMeta(1);
  assert.equal(settleFirstSteps(m), true);
  return m;
};

// (the screens of a first run)
const deploy = (o: Partial<CoachScreen> = {}): CoachScreen => ({ where: 'deploy', clear: true, armyRun: true, bench: 0, placed: 0, canHire: true, ...o });
const fight = (o: Partial<CoachScreen> = {}): CoachScreen => ({ where: 'fight', clear: true, armyRun: true, fightMs: 2000, spellReady: true, ...o });
const home = (o: Partial<CoachScreen> = {}): CoachScreen => ({ where: 'home', clear: true, tab: 'battle', runOn: false, ...o });

/** The step shown on this screen (after the screen is settled), by id. */
const at = (fs: FirstSteps | undefined, s: CoachScreen): string | null => {
  settleScreen(fs, s);
  return currentStep(fs, s)?.id ?? null;
};
/** Do what the step on show asks: the event, or the state it waits for. */
const doIt = (fs: FirstSteps, s: CoachScreen, ev: CoachEvent | null, after?: CoachScreen): void => {
  const st = currentStep(fs, s);
  assert.ok(st, 'a step is on show');
  assert.equal(finishStep(fs, st, ev, after), true, st.id);
};

describe('FIRST-STEPS: the guided first run', () => {
  it('every step has an id of its own, a short title and one or two short sentences', () => {
    assert.equal(new Set(STEPS.map((s) => s.id)).size, STEPS.length);
    for (const s of STEPS) {
      assert.ok(s.title.length > 0 && s.title.length <= 24, s.id);
      const sentences = s.line.split(/[.!?](?:\s|$)/).filter((x) => x.trim()).length;
      assert.ok(sentences >= 1 && sentences <= 2, `${s.id}: ${s.line}`);
      assert.ok(s.line.length <= 140, `${s.id}: ${s.line}`);
      // (each waits for something: an event, a state, or its Next)
      assert.ok(s.doneOn?.length || s.doneWhen || s.next, s.id);
    }
  });

  it('a new save is guided; the old tips it covers stay quiet; skipping ends it', () => {
    const m = fresh();
    assert.ok(coachOn(m.firstSteps));
    assert.ok(runPartOn(m.firstSteps));
    skipFirstSteps(m);
    assert.equal(coachOn(m.firstSteps), false);
    assert.equal(at(m.firstSteps, deploy()), null);
    assert.equal(at(m.firstSteps, home({ gateCall: 'summoning' })), null);
  });

  // (FIRST-HOUR-4, the owner: "our popups feel like distractions more than useful": eight marks where there were twenty-four)
  it('the tour is eight marks, and no more', () => {
    assert.deepEqual(STEPS.map((x) => x.id), ['hire', 'place', 'hire2', 'fight', 'spell', 'hire3', 'merge', 'campCastle']);
    assert.deepEqual([...RUN_ORDER], ['hire', 'place', 'hire2', 'fight', 'hire3']);
  });

  it('the first deploy: Hire, drag to a tile, Hire again, Fight! once both stand', () => {
    const fs = fresh().firstSteps!;
    assert.equal(at(fs, deploy()), 'hire');
    // (the wrong thing done does nothing: a merge is not a hire)
    assert.equal(finishStep(fs, currentStep(fs, deploy())!, 'merge'), false);
    doIt(fs, deploy(), 'hire');
    assert.equal(at(fs, deploy({ bench: 1 })), 'place');
    // (the state reached finishes it: the hero stands on a tile)
    doIt(fs, deploy({ bench: 1 }), null, deploy({ placed: 1 }));
    assert.equal(at(fs, deploy({ placed: 1, deployCards: ['hire', 'place'] })), 'hire2', 'the first deploy is led step by step');
    doIt(fs, deploy({ placed: 1 }), 'hire');
    // (a hero that could stand waits on the bench: Fight!'s mark would take the drag that places it)
    assert.equal(at(fs, deploy({ placed: 1, bench: 1, canHire: false })), null);
    assert.equal(at(fs, deploy({ placed: 1, bench: 1, canHire: false, fits: false })), 'fight', 'one no tile will take is not waited for');
    doIt(fs, deploy({ placed: 2, canHire: false }), 'fight');
    assert.deepEqual(fs.done, ['hire', 'place', 'hire2', 'fight']);
  });

  it('a second hire with no gold for it is passed over', () => {
    const fs = fresh().firstSteps!;
    doIt(fs, deploy(), 'hire');
    doIt(fs, deploy({ bench: 1 }), null, deploy({ placed: 1 }));
    assert.equal(at(fs, deploy({ placed: 1, canHire: false })), 'fight');
    assert.ok(fs.done.includes('hire2'));
  });

  it('the first spell holds the fight and waits for a cast, and is the only mark over a fight', () => {
    const fs: FirstSteps = { done: ['hire', 'place', 'hire2', 'fight'] };
    // (not before the fight has run a moment, nor while no spell can be cast)
    assert.equal(at(fs, fight({ fightMs: 200 })), null);
    assert.equal(at(fs, fight({ spellReady: false })), null);
    const spell = currentStep(fs, fight())!;
    assert.equal(spell.id, 'spell');
    assert.equal(spell.pause, true);
    assert.match(spell.line, /Free spell comes back/);
    assert.equal(finishStep(fs, spell, 'next'), false, 'no Next: it waits for the cast');
    doIt(fs, fight(), 'spell');
    assert.equal(at(fs, fight()), null, 'nothing more over any fight');
  });

  it('with the spells shut the spell\'s mark waits, never on a fixed wave, and the run goes on without it', () => {
    const fs: FirstSteps = { done: ['hire', 'place', 'hire2', 'fight'] };
    assert.equal(stepOf('spell')!.needs, 'spells');
    assert.equal(RUN_ORDER.includes('spell'), false);
    assert.equal(at(fs, fight({ shut: ['spells'] })), null);
    assert.equal(at(fs, deploy({ placed: 2, shut: ['spells'] })), 'hire3');
    // (a later run, the Mage Tower built: the first fight with a spell ready)
    const later: FirstSteps = { done: [...RUN_ORDER], ran: true };
    assert.equal(at(later, fight({ armyRun: false, shut: ['spells'] })), null);
    assert.equal(at(later, fight({ armyRun: false })), 'spell');
  });

  it('the second deploy: a hire with the winnings, and the guided run is over', () => {
    const fs: FirstSteps = { done: ['hire', 'place', 'hire2', 'fight', 'spell'] };
    assert.equal(at(fs, deploy({ placed: 2 })), 'hire3');
    doIt(fs, deploy({ placed: 2 }), 'hire');
    assert.equal(runPartOn(fs), false);
    assert.equal(at(fs, deploy({ placed: 2, bench: 1 })), null);
  });

  it('after the first deploy, at most one card or mark between two waves', () => {
    const fs: FirstSteps = { done: ['hire', 'place', 'hire2', 'fight', 'hire3'] };
    const pair = (deployCards: string[]) => deploy({ placed: 2, bench: 1, pair: true, deployCards });
    assert.equal(at(fs, pair(['hire3'])), null, 'the hire had this deploy: the merge waits for the next');
    assert.equal(at(fs, pair(['runeFirst'])), null);
    assert.equal(at(fs, pair([])), 'merge');
    assert.equal(at(fs, pair(['merge'])), 'merge', 'the mark up is not a second one');
  });

  it('a pair ready to merge is shown once, and not to a player who has merged already', () => {
    const fs: FirstSteps = { done: ['hire', 'place', 'hire2'] };
    const s = deploy({ placed: 1, bench: 1, pair: true });
    assert.equal(at(fs, s), 'merge');
    // (a drag to a tile is not a merge)
    assert.equal(finishStep(fs, currentStep(fs, s)!, null, deploy({ placed: 2, pair: true })), false);
    doIt(fs, s, 'merge');
    assert.equal(at(fs, deploy({ placed: 1, pair: true })), 'fight');
    const knows: FirstSteps = { done: ['hire', 'place', 'hire2', 'fight', 'hire3'] };
    assert.equal(learnt(knows, 'merge'), true);
    assert.equal(at(knows, s), null);
    assert.equal(learnt(knows, 'merge'), false, 'once');
    assert.equal(learnt(knows, 'hire'), false, 'only what is shown whenever it comes');
  });

  it('nothing shows while something else is over the screen, nor in a run that is not an army run', () => {
    const fs = fresh().firstSteps!;
    assert.equal(at(fs, deploy({ clear: false })), null);
    assert.equal(at(fs, deploy({ armyRun: false })), null);
    assert.equal(at(fs, deploy()), 'hire');
  });

  it('the first run ends (lost, won or left): its steps are over, and the camp has one mark, the Rookery to raise', () => {
    const fs: FirstSteps = { done: ['hire', 'place', 'hire2', 'fight', 'spell'] };
    assert.equal(at(fs, home({ runOn: true, gateCall: 'summoning' })), null, 'a run waits: its Continue is on the screen');
    settleScreen(fs, deploy({ runOver: true }));
    assert.equal(fs.ran, true);
    assert.equal(runPartOn(fs), false);
    assert.equal(at(fs, deploy()), null, 'a later run is not guided');
    assert.equal(at(fs, home({ gateCall: 'heroes' })), null, 'only the first building');
    assert.equal(at(fs, home({ tab: 'castle', gateCall: 'summoning' })), null, 'nothing over the Castle\'s map');
    assert.equal(at(fs, home({ gateCall: 'summoning' })), 'campCastle');
    doIt(fs, home({ gateCall: 'summoning' }), 'tap');
    assert.equal(at(fs, home({ gateCall: 'summoning' })), null);
  });

  it('a tap on the lit thing finishes its mark even if the coach\'s own look put the mark away first (a slow phone)', () => {
    const src = readFileSync('src/firstSteps.ts', 'utf8');
    assert.match(src, /if \(this\.step === step\) this\.event\('tap'\);\s*else if \(h && finishStep\(h\.meta\(\)\.firstSteps, step, 'tap'\)\) h\.save\(\);/);
  });

  it('home with no run waiting after the first fight counts as the first run over', () => {
    const fs: FirstSteps = { done: ['hire', 'place', 'fight'] };
    settleScreen(fs, home({ runOn: false }));
    assert.equal(fs.ran, true);
    // (but not before the first fight: a player who left the first deploy is still to be guided)
    const early: FirstSteps = { done: ['hire'] };
    settleScreen(early, home({ runOn: false }));
    assert.equal(early.ran, undefined);
  });

  it('replay starts it all again, from the next army run, on a save that skipped it or never had it', () => {
    const m = startedMeta(3);
    m.armies[ARMIES[0].id] = { best: 15, won: 15, clears: 1, stars: {} };
    settleFirstSteps(m);
    assert.equal(coachOn(m.firstSteps), false);
    replayFirstSteps(m);
    assert.ok(coachOn(m.firstSteps));
    assert.equal(at(m.firstSteps, home({ gateCall: 'summoning' })), null, 'the camp waits for the run');
    // (a run already under way: heroes stand, none waits on the bench; the guide picks up where it can)
    assert.equal(at(m.firstSteps, deploy({ placed: 3, canHire: true })), 'hire2');
    skipFirstSteps(m);
    replayFirstSteps(m);
    assert.deepEqual(m.firstSteps, { done: [] });
  });
});

describe('FIRST-STEPS: old saves', () => {
  it('a save at its starter pick, or with nothing done, is guided', () => {
    const m = newMeta(5);
    delete m.firstSteps;
    assert.equal(settleFirstSteps(m), true);
    assert.deepEqual(m.firstSteps, { done: [] });
    const picked = newMeta(6);
    pickStarter(picked, 0);
    assert.equal(settleFirstSteps(picked), true);
    assert.deepEqual(picked.firstSteps, { done: [] });
  });

  it('a save from before that has played past its first run never sees it: a hero with XP, a star, a stone pulled or an army beaten', () => {
    const withXp = newMeta(7);
    pickStarter(withXp, 0);
    withXp.xp[withXp.unlocked[0]] = 40;
    const pulled = newMeta(8);
    pickStarter(pulled, 1);
    pulled.pulls = 1;
    const beaten = startedMeta(9);
    beaten.armies[ARMIES[0].id] = { best: 15, won: 15, clears: 1, stars: {} };
    for (const m of [withXp, pulled, beaten]) {
      settleFirstSteps(m);
      assert.equal(coachOn(m.firstSteps), false);
      assert.equal(at(m.firstSteps, deploy()), null);
    }
  });

  it('settles once: a save with the field keeps it, and it is kept through a save and a load', () => {
    const m = fresh();
    m.firstSteps!.done.push('hire', 'place');
    assert.equal(settleFirstSteps(m), false);
    const store = new Map<string, string>();
    const ls = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v), removeItem: (k: string) => void store.delete(k) };
    saveMeta(m, ls as unknown as Storage);
    const back = loadMeta(1, ls as unknown as Storage);
    assert.deepEqual(back.firstSteps, { done: ['hire', 'place'] });
  });

  it('a stored record that is not one is dropped, and settled afresh', () => {
    const m = fresh();
    (m as unknown as { firstSteps: unknown }).firstSteps = { done: 'nope' };
    const store = new Map<string, string>();
    const ls = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v), removeItem: (k: string) => void store.delete(k) };
    saveMeta(m, ls as unknown as Storage);
    const back = loadMeta(1, ls as unknown as Storage);
    assert.equal(back.firstSteps, undefined);
  });
});

describe('FIRST-STEPS: where the card goes', () => {
  const view = { w: 393, h: 852 };
  const size = { w: 340, h: 150 };
  const overlaps = (a: { x: number; y: number; w: number; h: number }, b: { x: number; y: number; w: number; h: number }) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

  for (const [w, h] of [[393, 852], [360, 780], [412, 915]]) {
    it(`never over the lit thing, inside the screen, clear of the tiles where it can be (${w}x${h})`, () => {
      const v = { w, h };
      const card = { w: Math.min(340, w - 16), h: 150 };
      // (Hire at the foot, a bench card with the tiles above it, Fight! at the foot, the hearts at the top, a tab, the spell orb)
      const cases = [
        { anchor: { x: 8, y: h - 52, w: 172, h: 44 }, keep: [] },
        { anchor: { x: 8, y: h - 220, w: 70, h: 90 }, keep: [{ x: 0, y: 220, w, h: 200 }] },
        { anchor: { x: 8, y: h - 110, w: w - 16, h: 52 }, keep: [] },
        { anchor: { x: 6, y: 4, w: 100, h: 48 }, keep: [] },
        { anchor: { x: 80, y: h - 70, w: 72, h: 66 }, keep: [] },
        { anchor: { x: 175, y: 124, w: 48, h: 48 }, keep: [{ x: 0, y: 440, w, h: 160 }] },
      ];
      for (const c of cases) {
        const p = placeCoach(c.anchor, c.keep, card, v, 40);
        const box = { x: p.x, y: p.y, ...card };
        assert.ok(!overlaps(box, c.anchor), JSON.stringify(c.anchor));
        assert.ok(p.x >= 0 && p.y >= 0 && p.x + card.w <= w && p.y + card.h <= h, JSON.stringify(p));
        for (const k of c.keep) assert.ok(!overlaps(box, k), `clear of ${JSON.stringify(k)}`);
      }
    });
  }

  it('with no clean place, it covers the least, and never the lit thing', () => {
    const p = placeCoach({ x: 0, y: 300, w: 393, h: 252 }, [{ x: 0, y: 0, w: 393, h: 300 }, { x: 0, y: 552, w: 393, h: 300 }], size, view, 14);
    assert.ok(!overlaps({ x: p.x, y: p.y, ...size }, { x: 0, y: 300, w: 393, h: 252 }));
  });
});
