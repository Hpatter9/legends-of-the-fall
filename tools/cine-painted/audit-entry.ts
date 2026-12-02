// (bundled by audit.mjs: every scene, directed, as the painted player would show it)
import { SCENES, SCENE_ORDER } from '../../src/sim/sceneScripts';
import { direct } from '../../src/sim/cineDirector';
import { castOf } from '../../src/sim/sceneRules';
import { panelOf, speakerKey } from '../../src/render/paintedRules';
import { UNITS } from '../../src/sim/units';
const party = ['knight', 'archer', 'cleric', 'samurai', 'wizard'];
export const rows = SCENE_ORDER.map((id) => {
  const written = SCENES[id];
  const s = direct(written);
  const cast = castOf(s, { party, lead: 'knight' });
  const lands = new Set<string>();
  const figs = new Set<string>();
  s.shots.forEach((sh, i) => {
    for (let b = 0; b <= (sh.lines?.length ?? 0); b++) {
      const p = panelOf(s, i, b, cast);
      lands.add(p.land);
      p.figs.forEach((f) => figs.add(f.key));
    }
    for (const l of sh.lines ?? []) {
      const k = speakerKey(s, l.who, i, cast);
      if (k) figs.add(k);
    }
  });
  const lines = written.shots.reduce((n, x) => n + (x.lines?.length ?? 0), 0);
  return { id, title: written.title, family: written.family ?? '', moment: written.moment.kind, calamity: !!written.calamity, short: !!written.short, shots: s.shots.length, lines, lands: [...lands], figs: [...figs] };
});
export const names: Record<string, string> = Object.fromEntries(Object.entries(UNITS).map(([k, u]) => [k, u.name]));
