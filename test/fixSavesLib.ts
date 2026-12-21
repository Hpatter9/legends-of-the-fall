// FIX-SAVES (docs/notes/fix-saves.md): the tests' shared loader: a save's text loaded as the page's start-up loads it.
import { loadMeta, saveMeta, type Meta } from '../src/sim/meta';
import { settleKings } from '../src/sim/kingsOwned';
import { convertOld } from '../src/sim/kingTree';
import { settleCasts } from '../src/sim/spellPassives';
import { settleTutorials } from '../src/tutorialRules';
import { settleFirstSteps } from '../src/firstStepsRules';
import { keepStage, settleKeepFilm } from '../src/storyFilmRules';
import { migrateOldClimb } from '../src/sim/oldClimb';
import { settleStandSlot } from '../src/sim/standGone';
import { settleCalamitySlot } from '../src/sim/calamityGone';
import { settleTrialSlot } from '../src/sim/trialGone';
import { castleRank, castleTopRank } from '../src/sim/keepMap';

export function store(init: Record<string, string> = {}) {
  const data = new Map<string, string>(Object.entries(init));
  return { data, getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => void data.set(k, v), removeItem: (k: string) => void data.delete(k) };
}

/** Load a save's text as the page's start-up does, up to the run's load. Returns the keep, and whether it was taken for unreadable. */
export function loadAsPage(text: string, extra: Record<string, string> = {}): { m: Meta; unreadable: boolean; s: ReturnType<typeof store> } {
  const s = store({ 'legends.meta': text, ...extra });
  let unreadable = false;
  const m = loadMeta(99, s, () => (unreadable = true));
  settleKings(m, 'iron_stag');
  convertOld(m, 'iron_stag');
  settleCasts(m);
  settleTutorials(m);
  settleFirstSteps(m);
  settleKeepFilm(m, keepStage(castleRank(m), castleTopRank()));
  migrateOldClimb(m, s);
  settleStandSlot(m, s, m.standGone);
  settleCalamitySlot(m, s, m.calamityGone);
  settleTrialSlot(s, m.trialGone);
  saveMeta(m, s);
  return { m, unreadable, s };
}

