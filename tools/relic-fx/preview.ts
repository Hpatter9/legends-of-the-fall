// RELIC-FX preview (docs/notes/relic-fx.md): a page of every rarity frame and every moment, built by `shots.mjs` beside it with the game's
// own `relicFx.ts`. Five medallions round a stand-in king's disc (the deploy's), a shelf of relics in every rarity at a card's size, and a
// button for each moment. Looks only; it never loads the game.
import { relicFrame, relicMoment, type RelicMomentKind, type RelicRarity } from '../../src/relicFx';
import ashTooth from '../../src/art/relics/ashTooth.webp';
import copperTorc from '../../src/art/relics/copperTorc.webp';
import frostSapphire from '../../src/art/relics/frostSapphire.webp';
import dragonSigil from '../../src/art/relics/dragonSigil.webp';
import phoenix from '../../src/art/relics/phoenix.webp';
import hourglass from '../../src/art/relics/hourglass.webp';
import jewelCrown from '../../src/art/relics/jewelCrown.webp';
import doomHelm from '../../src/art/relics/doomHelm.webp';

const SHELF: [RelicRarity, string, string][] = [
  ['common', copperTorc, 'Copper Torc'],
  ['rare', frostSapphire, 'Frost Sapphire'],
  ['epic', dragonSigil, 'Dragon Sigil'],
  ['legendary', phoenix, 'Phoenix Feather'],
  ['unique', hourglass, "Karnok's Hourglass"],
  ['unique', doomHelm, "The Lich King's Phylactery"],
  ['unique', jewelCrown, 'Crown of the First King'],
  ['common', ashTooth, 'Ash Tooth'],
];

const css = `
html,body{margin:0;height:100%;background:#15121a;color:#ead9b0;font:13px/1.3 Georgia,serif;overflow:hidden}
#stage{position:relative;height:100%;display:flex;flex-direction:column;align-items:center;gap:18px;padding:18px 16px;box-sizing:border-box;
  background:radial-gradient(ellipse at 50% 30%,#2b2333,#120f16 70%)}
h1{margin:0;font-size:15px;letter-spacing:.12em;text-transform:uppercase;color:#d9b76a}
#deploy{position:relative;width:100%;height:178px}
#disc{position:absolute;left:50%;top:6px;width:76px;height:76px;margin:0 0 0 -38px;border-radius:50%;
  background:radial-gradient(circle,#6a5ab0 0,#2a2050 60%,transparent 72%);box-shadow:0 0 18px #7a68d0}
.medal{position:absolute;width:44px;height:44px;border-radius:50%;background:#1d1824 center/80% no-repeat}
.medal.sq{border-radius:6px}
#shelf{display:grid;grid-template-columns:repeat(4,1fr);gap:22px 14px;width:100%;max-width:400px;justify-items:center}
.slot{display:flex;flex-direction:column;align-items:center;gap:12px;width:100%}
.pic{width:56px;height:56px;background:#1d1824 center/86% no-repeat;border-radius:4px}
.pic.round{border-radius:50%}
.pic.locked{filter:brightness(0) opacity(.75)}
.slot span{font-size:10px;text-align:center;color:#bfae88;min-height:2.6em}
#acts{display:flex;flex-wrap:wrap;gap:6px;justify-content:center;max-width:400px}
#acts button{font:12px Georgia,serif;background:#2a2230;color:#ead9b0;border:1px solid #6b5636;border-radius:6px;padding:6px 9px}
`;
document.head.append(Object.assign(document.createElement('style'), { textContent: css }));
const stage = document.createElement('div');
stage.id = 'stage';
document.body.append(stage);
stage.append(Object.assign(document.createElement('h1'), { textContent: 'Relic frames' }));

// (the deploy: five medallions round the king's disc)
const deploy = document.createElement('div');
deploy.id = 'deploy';
deploy.append(Object.assign(document.createElement('div'), { id: 'disc' }));
const medals: HTMLElement[] = [];
SHELF.slice(0, 5).forEach(([r, pic], i) => {
  const m = document.createElement('div');
  m.className = 'medal' + (r === 'unique' ? '' : ' sq');
  m.style.backgroundImage = `url(${pic})`;
  // (a shallow arc under the disc, a medallion's frame apart)
  const k = i - 2;
  m.style.left = `calc(50% + ${k * 66}px - 22px)`;
  m.style.top = `${92 - (2 - Math.abs(k)) * 10}px`;
  deploy.append(m);
  relicFrame(m, r);
  medals.push(m);
});
stage.append(deploy);

const shelf = document.createElement('div');
shelf.id = 'shelf';
const pics: HTMLElement[] = [];
for (const [r, pic, name] of SHELF) {
  const s = document.createElement('div');
  s.className = 'slot';
  const p = document.createElement('div');
  p.className = 'pic' + (r === 'unique' ? ' round' : '');
  p.style.backgroundImage = `url(${pic})`;
  relicFrame(p, r);
  s.append(p, Object.assign(document.createElement('span'), { textContent: name }));
  shelf.append(s);
  pics.push(p);
}
stage.append(shelf);

const acts = document.createElement('div');
acts.id = 'acts';
const play = (kind: RelicMomentKind, at: HTMLElement, rarity: RelicRarity, rank?: number): Promise<void> => {
  if (kind === 'unlock') at.classList.add('locked');
  return relicMoment(kind, at, { rarity, rank, onReveal: () => at.classList.remove('locked') }).done;
};
const MOMENTS: [string, () => Promise<void>][] = [
  ['Set', () => play('set', pics[1], 'rare')],
  ['Trigger', () => play('trigger', medals[3], 'legendary')],
  ['Rank I', () => play('rankUp', pics[0], 'common', 1)],
  ['Rank III', () => play('rankUp', pics[2], 'epic', 3)],
  ['Rank V', () => play('rankUp', pics[3], 'legendary', 5)],
  ['Unlock', () => play('unlock', pics[2], 'epic')],
  ['Rewind', () => play('rewind', pics[4], 'unique')],
  ['Shade', () => play('shade', pics[5], 'unique')],
  ['Decree', () => play('decree', pics[6], 'unique')],
];
for (const [label, fn] of MOMENTS) {
  const b = document.createElement('button');
  b.textContent = label;
  b.onclick = () => void fn();
  acts.append(b);
}
stage.append(acts);
(window as unknown as { relicPreview: unknown }).relicPreview = { moments: Object.fromEntries(MOMENTS), pics, medals };
