// The run's result card's Found row (RUN-GEAR, docs/notes/run-gear.md; KEPT-RELICS 4): with the gear gone, the bosses' trophies come
// home as their army's relic's shards, shown here with the relic's icon.

import type { FoundHome } from './sim/runGear';
import { relicIcon } from './relicLook';
import { KEPT } from './sim/keptRelics';
import { overWords } from './sim/keptCollection';

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = ''): HTMLElementTagNameMap[K] => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text) e.textContent = text;
  return e;
};

/** The Found row, or null when the run found nothing. */
export function foundRow(home: FoundHome | undefined): HTMLElement | null {
  const r = home?.relics;
  if (!r) return null;
  const box = el('section', 'rcFound');
  box.setAttribute('aria-label', 'Found');
  box.append(el('h3', '', 'Found'));
  const row = el('div', 'rcFoundRow');
  row.append(relicIcon(r.id, Math.max(1, r.rank), { px: 40, room: true }));
  box.append(row, el('p', 'rcFoundLine', `The bosses' trophies: ${r.n} relic shards · ${KEPT[r.id].name}${overWords(r.crowns ?? 0)}`));
  return box;
}
