// LONG-ROAD (docs/notes/long-road-1.md): the Long Road's screens, each the standard ornate menu (`ornateMenu.ts`): the road page (the ways
// onto the road and the waystones near the player's place on it), a waystone's card, the loss card's two ways back, and the notice that the
// road has opened. The words are `roadRules.ts`; the page (`main.ts`) hands in what each choice does.

import { menuChoice, menuFoot, menuNote, menuSection, menuWell, ornateMenu, type OrnateMenu } from './ornateMenu';
import type { Meta } from './sim/meta';
import { lossChoices, ROAD_NAME, roadStarts, roadSub, waystoneLines, waystoneRows, type RoadStart } from './roadRules';
import { waystoneStage, type WaystonePay } from './sim/road';
import { heroTitle } from './sim/heroNames';
import { pbUrl } from './paintedButton';
import signpostUrl from './art/castle/signpost.png';

/** The ways onto the road, each with its painted picture (no glyph stands in for an icon): the warband waiting, a waystone (the road's
 *  signpost, a stand-in until its painting lands), the beginning. */
const START_ICON: Record<RoadStart['id'], string> = { continue: pbUrl('continue'), waystone: signpostUrl, beginning: pbUrl('fight') };

/** The road page: its ways on (carry on, a waystone, the beginning) and the waystones near the player's place. */
export function openRoadPage(m: Meta, going: number | null, hooks: { start(s: RoadStart): void; onClose(): void }): OrnateMenu {
  let picked = false;
  const menu = ornateMenu({ id: 'roadPage', kind: 'sheet', eyebrow: 'The endless road', title: ROAD_NAME, sub: roadSub(m), asked: true, onClose: () => !picked && hooks.onClose() });
  menu.root.classList.add('roadPage');
  const ways = menuSection(menu.body, 'Set out', 'Every road stage is a fight; a boss every fifth, a waystone every tenth.', 2);
  for (const s of roadStarts(m, going)) {
    menuChoice(ways, {
      title: s.title,
      icon: START_ICON[s.id],
      lines: [s.line],
      on: s.id === (going ? 'continue' : 'waystone'),
      onPick: () => {
        picked = true;
        menu.close();
        hooks.start(s);
      },
    });
  }
  const stones = menuSection(menu.body, 'Waystones', 'Each pays its reward once, ever, and becomes a place to start from.', 2);
  for (const row of waystoneRows(m)) {
    menuChoice(stones, {
      title: row.title,
      icon: row.state === 'claimed' ? '✓' : row.state === 'next' ? '★' : '☆',
      lines: [[row.line, row.state === 'claimed' ? 'lock' : 'pay']],
      on: row.state === 'next',
      disabled: row.state !== 'next',
    }).classList.add(`roadStone`, row.state);
  }
  menuFoot(menu, { back: { word: 'back' } });
  return menu;
}

/** A waystone reached: what it paid, and the way on (walk on with the warband, or home with the run saved). */
export function showWaystone(p: WaystonePay, hooks: { walkOn(): void; home(): void }): OrnateMenu {
  let went = false;
  const menu = ornateMenu({ id: 'roadStone', title: `Waystone ${p.n} reached`, eyebrow: ROAD_NAME, sub: `Stage ${waystoneStage(p.n)} · the stone lights`, onClose: () => !went && hooks.home() });
  menu.root.classList.add('roadStoneCard');
  const well = menuWell(menu.body);
  for (const line of waystoneLines(p)) menuNote(well, line);
  if (p.shardKind) menuNote(well, `Hero shards: ${heroTitle(p.shardKind)}${p.joined ? ' joins your heroes!' : ''}`);
  menuFoot(menu, {
    back: { word: 'Back to camp' },
    primary: {
      label: 'Walk on',
      onClick: () => {
        went = true;
        menu.close();
        hooks.walkOn();
      },
    },
  });
  return menu;
}

/** The road has stopped the run: start again from the last waystone (a fresh warband with its gold), from the beginning, or go home. */
export function showRoadLoss(m: Meta, stage: number, hooks: { start(s: RoadStart): void; home(): void }): OrnateMenu {
  let went = false;
  const menu = ornateMenu({ id: 'roadLoss', title: 'The road holds you', eyebrow: ROAD_NAME, sub: `Stopped at stage ${stage}. Tries are free: set out again.`, onClose: () => !went && hooks.home() });
  menu.root.classList.add('roadLossCard');
  const ways = menuSection(menu.body, undefined, undefined, 2);
  for (const s of lossChoices(m)) {
    const b = menuChoice(ways, {
      title: s.id === 'waystone' ? `Restart from the waystone · stage ${waystoneStage(s.from) + 1}` : s.title,
      icon: START_ICON[s.id],
      lines: [s.line],
      on: s.id === 'waystone',
      onPick: () => {
        went = true;
        menu.close();
        hooks.start(s);
      },
    });
    b.dataset.road = s.id;
  }
  menuFoot(menu, { back: { word: 'Back to camp' } });
  return menu;
}

/** QUIET-NOTICES: the road has opened (15 army stars), told on the main menus once. */
export function showRoadOpen(onSee: () => void, done: () => void): OrnateMenu {
  let seeing = false;
  const menu = ornateMenu({ id: 'roadOpen', title: `${ROAD_NAME} opens`, eyebrow: 'A new road', sub: 'An endless road through every army’s land, harder at every stage.', onClose: () => (seeing ? undefined : done()) });
  const well = menuWell(menu.body);
  menuNote(well, 'Every tenth stage is a waystone: it pays its reward once, and you can always start again from it.');
  menuNote(well, 'Find it on the Battle Overlook, by the signpost.');
  menuFoot(menu, {
    back: { word: 'close' },
    primary: {
      label: 'See the road',
      onClick: () => {
        seeing = true;
        menu.close();
        done();
        onSee();
      },
    },
  });
  return menu;
}
