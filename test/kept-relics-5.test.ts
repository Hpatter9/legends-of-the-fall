// KEPT-RELICS 5 (docs/notes/kept-relics-5.md): the three run Boons folded into the king's kept relics no longer drop, and the Relics
// tutorial is told the first War Council after the guided first run.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ALL_RELIC_IDS, FOLDED_BOONS, GREAT_RELIC_IDS, RELIC_IDS, RELICS, relicEffects } from '../src/sim/relics';
import { newMeta } from '../src/sim/meta';
import { dueOnPage, settleTutorials, tutorialOf } from '../src/tutorialRules';

test('the Phoenix Feather, the Ember of the Great Hall and the Crown of the First King leave every Boon pool, and still work where held', () => {
  assert.deepEqual([...FOLDED_BOONS].sort(), ['emberRuby', 'phoenix', 'sunCrown']);
  for (const id of FOLDED_BOONS) {
    assert.ok(RELICS[id], `${id} is still known, for a run that holds it`);
    assert.ok(!RELIC_IDS.includes(id) && !GREAT_RELIC_IDS.includes(id) && !ALL_RELIC_IDS.includes(id), `${id} drops nowhere`);
  }
  // (a run already holding one keeps what it gives)
  assert.equal(relicEffects(['emberRuby']).atk, 1.16);
  // (the rest of the pools are as they were)
  assert.ok(RELIC_IDS.includes('warDrum') && GREAT_RELIC_IDS.includes('dragonHeart') && ALL_RELIC_IDS.includes('dragonScale'));
});

test('the Relics tutorial: told on the War Council once the guided first run is over, and once to a save from before', () => {
  const t = tutorialOf('relics');
  assert.ok(t && t.at === 'warCouncil' && t.newer);
  const m = newMeta(1);
  settleTutorials(m);
  // (in the guided first run: not yet)
  m.firstSteps = { done: [] };
  assert.ok(!dueOnPage(m, 'warCouncil').includes('relics'));
  // (the first run over, or the guide skipped)
  m.firstSteps = { done: [], ran: true };
  assert.ok(dueOnPage(m, 'warCouncil').includes('relics'));
  m.firstSteps = { done: [], off: true };
  assert.ok(dueOnPage(m, 'warCouncil').includes('relics'));
  // (a veteran's first load with the tutorials does not mark it seen: it is newer than its unlock)
  const old = { ...newMeta(2), pulls: 3, tutorials: undefined } as unknown as ReturnType<typeof newMeta>;
  settleTutorials(old);
  assert.ok(!old.tutorials?.includes('relics'));
  // (the War Council offers it as it opens)
  assert.match(readFileSync('src/party.ts', 'utf8'), /offerPageTutorials\('warCouncil'\)/);
});
