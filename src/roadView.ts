// LONG-ROAD (docs/notes/long-road-1.md, long-road-2.md): the Long Road's screens, each the standard ornate menu (`ornateMenu.ts`): the road
// page (the road's map and the ways onto the road), the waystones passed (LONG-ROAD 5: told at the camp; mid-run a checkpoint banner),
// the loss card's two ways back, and the notice that the road has opened. The words are `roadRules.ts`; the page (`main.ts`) hands in what each choice does.

import { menuChoice, menuFoot, menuNote, menuSection, menuWell, ornateMenu, type OrnateMenu } from './ornateMenu';
import { costMark, staminaGate } from './staminaView';
import { roadCost } from './sim/stamina';
import type { Meta } from './sim/meta';
import { CHECKPOINT_MS, checkpointWords, lossChoices, passedLines, ROAD_NAME, roadStarts, roadSub, type RoadStart } from './roadRules';
import { stonesSaved } from './sim/roadStones';
import { lastWaystone, roadMarks, roadOf, waystoneStage, type WaystonePay } from './sim/road';
import { artUrl, markLine, markPictures, roadPicture } from './roadMapRules';
import { RoadMapView } from './roadMapView';
import { toolHook } from './toolHooks';
import { heroTitle } from './sim/heroNames';
import { pbUrl } from './paintedButton';
import signpostUrl from './art/castle/signpost.png';
import { play } from './render/sound';

/** The ways onto the road, each with its painted picture (no glyph stands in for an icon): the warband waiting, a waystone (the road's
 *  signpost, a stand-in until its painting lands), the beginning. */
const HAVE: readonly string[] = typeof __ROAD_ART__ !== 'undefined' ? __ROAD_ART__ : [];
// (LONG-ROAD-ART: the painted signpost once landed)
const START_ICON: Record<RoadStart['id'], string> = { continue: pbUrl('continue'), waystone: roadPicture('signpost', HAVE) ?? signpostUrl, beginning: pbUrl('fight') };

/** The road page (LONG-ROAD 2): the road's map (`roadMapView.ts`) over its ways on (carry on, a waystone, the beginning). A tap on a mark
 *  says what it is under the map; a tap on a lit waystone makes it the one the waystone's choice starts from. */
export function openRoadPage(m: Meta, going: number | null, lives: number | null, hooks: { start(s: RoadStart): void; onClose(): void }): OrnateMenu {
  let picked = false;
  let map: RoadMapView | null = null;
  const menu = ornateMenu({
    id: 'roadPage',
    kind: 'sheet',
    eyebrow: 'The endless road',
    title: ROAD_NAME,
    sub: roadSub(m),
    asked: true,
    onClose: () => {
      map?.stop();
      if (!picked) hooks.onClose();
    },
  });
  menu.root.classList.add('roadPage');
  // (LONG-ROAD 3: the medals and titles won, as their paintings once they land; the sub names them all in words)
  const marks = roadMarks(m);
  const pics = markPictures([...marks.titles, ...marks.medals], typeof __ROAD_ART__ !== 'undefined' ? __ROAD_ART__ : []);
  if (pics.length) {
    const row = document.createElement('div');
    row.className = 'roadMarks';
    for (const p of pics) row.append(Object.assign(document.createElement('img'), { src: p.url, alt: p.mark, title: p.mark }));
    menu.body.append(row);
  }
  const paid = lastWaystone(m);
  const line = document.createElement('p');
  line.className = 'roadMapLine';
  map = new RoadMapView(m, going, {
    pick: (hit) => {
      line.textContent = markLine(hit, paid, roadOf(m).best);
      if (hit?.kind === 'waystone' && hit.n <= paid) lay(hit.n);
    },
  });
  map.picked = paid || null;
  toolHook('__roadMap', map);
  line.textContent = markLine(null, paid, roadOf(m).best);
  menu.body.append(map.root, line);
  const ways = menuSection(menu.body, 'Set out', undefined, 2);
  /** The ways on, laid again when another waystone is picked on the map. */
  const lay = (stone: number | null) => {
    ways.querySelectorAll('.omChoice').forEach((c) => c.remove());
    for (const s of roadStarts(m, going, stone, stonesSaved(), lives)) {
      const cost = s.id === 'continue' ? 0 : roadCost();
      const way = menuChoice(ways, {
        title: s.title,
        icon: START_ICON[s.id],
        lines: [s.line],
        on: s.id === (going ? 'continue' : 'waystone'),
        onPick: () => {
          // (STAMINA: a road run sets out with enough for the waves to its next waystone)
          if (!staminaGate(m, cost)) return;
          picked = true;
          map?.stop();
          menu.close();
          hooks.start(s);
        },
      });
      way.dataset.road = s.id;
      costMark(way, cost);
    }
  };
  lay(null);
  menuFoot(menu, { back: { word: 'back' } });
  requestAnimationFrame(() => map?.start());
  return menu;
}

/** LONG-ROAD 5: the waystones a run passed (it walked straight on past each), told at the camp in one card: the waystone's moment, then
 *  what each paid. */
export function showWaystones(pays: readonly WaystonePay[], done: () => void): OrnateMenu {
  const last = pays[pays.length - 1];
  const menu = ornateMenu({
    id: 'roadStone',
    title: pays.length > 1 ? `${pays.length} waystones passed` : `Waystone ${last.n} passed`,
    eyebrow: ROAD_NAME,
    sub: `Your run is saved at each: start again from stage ${waystoneStage(last.n) + 1} any time`,
    onClose: () => {
      play('coinClaim');
      done();
    },
  });
  play('setChime3');
  menu.root.classList.add('roadStoneCard');
  // (LONG-ROAD-ART: the moment the stone is reached, the owner's painting over what it paid)
  const scene = roadPicture('waystone-arrival', HAVE);
  if (scene) menu.body.append(Object.assign(document.createElement('img'), { src: scene, alt: '', className: 'roadArrival', draggable: false }));
  const well = menuWell(menu.body);
  for (const p of pays) {
    const head = menuNote(well, `Waystone ${p.n} · stage ${waystoneStage(p.n)}`);
    head.classList.add('roadStoneHead');
    for (const line of passedLines(p)) menuNote(well, line);
    // (FIX-LATE-GAME: shards that went to a hero owned are said by the card's own line, `oathLine`)
    if (p.shardKind && p.oaths === undefined) menuNote(well, p.joined ? `${heroTitle(p.shardKind)} answers your call!` : `Pleas received by ${heroTitle(p.shardKind)}`);
  }
  menuFoot(menu, { back: { word: 'close' } });
  return menu;
}

/** LONG-ROAD 5: the checkpoint banner, laid over the run's flow as it walks straight on past a waystone: a grand line that rises, holds and
 *  fades by itself (a few seconds; still for reduced motion), taking no tap. It is not a card: nothing waits on it. */
export function showCheckpoint(p: WaystonePay, host: HTMLElement = document.body): HTMLElement {
  host.querySelector('#roadCheckpoint')?.remove();
  const w = checkpointWords(p);
  const el = document.createElement('div');
  el.id = 'roadCheckpoint';
  el.setAttribute('role', 'status');
  const crest = document.createElement('i');
  crest.className = 'rcpStone';
  const stone = artUrl('waystone-lit', HAVE);
  if (stone) crest.style.backgroundImage = `url(${stone})`;
  const title = Object.assign(document.createElement('b'), { textContent: w.title });
  const line = Object.assign(document.createElement('small'), { textContent: w.line });
  el.append(crest, title, line);
  host.append(el);
  setTimeout(() => el.remove(), CHECKPOINT_MS);
  return el;
}

/** The road has stopped the run: start again from the last waystone (a fresh warband with its gold), from the beginning, or go home. */
export function showRoadLoss(m: Meta, stage: number, hooks: { start(s: RoadStart): void; home(): void }): OrnateMenu {
  let went = false;
  const menu = ornateMenu({ id: 'roadLoss', title: 'The road holds you', eyebrow: ROAD_NAME, sub: `Stopped at stage ${stage}. Set out again from a way below.`, onClose: () => !went && hooks.home() });
  menu.root.classList.add('roadLossCard');
  const ways = menuSection(menu.body, undefined, undefined, 2);
  for (const s of lossChoices(m, stonesSaved())) {
    const b = menuChoice(ways, {
      title: s.id === 'waystone' ? `Restart from the waystone · stage ${waystoneStage(s.from) + 1}` : s.title,
      icon: START_ICON[s.id],
      lines: [s.line],
      on: s.id === 'waystone',
      onPick: () => {
        if (!staminaGate(m, roadCost())) return;
        went = true;
        menu.close();
        hooks.start(s);
      },
    });
    b.dataset.road = s.id;
    costMark(b, roadCost());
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
