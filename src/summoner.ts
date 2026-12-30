// ROOKERY-SUMMONER (docs/notes/rookery-summoner.md): the Summoner on the Rookery's tab, a dark hooded figure at the tower's window with
// the moon behind, breathing, the staff's stone faintly alight. Its picture is served and cached with the room's others (`build.mjs`).
import { SUMMONER_BOX } from './rookeryTowerRules';
import { painting } from './rookeryTowerView';

export const SUMMONER_URL = 'ui/rookery-tower/summoner.webp';

export function summoner(): HTMLElement {
  const actor = document.createElement('div');
  actor.className = 'summonerActor';
  actor.setAttribute('aria-hidden', 'true');
  const { x, y, w, h } = SUMMONER_BOX;
  actor.style.cssText = `left:${x * 100}%;top:${y * 100}%;width:${w * 100}%;height:${h * 100}%`;
  actor.append(painting(SUMMONER_URL, 'summonerPic'), document.createElement('i'));
  return actor;
}
