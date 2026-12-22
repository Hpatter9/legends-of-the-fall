// KING-FIRST 4 (docs/design/king-first.md section 9; docs/notes/king-first-4.md): the first thing a new save does is choose its king. A full
// sheet of the standard ornate menu: the three starting kings, each a gilded choice with their face, their school, a line on how
// their magic plays and their first two spells. The king chosen becomes the save's one king and the page's ruler; the rest are won by play.

import { useKingFrames } from './kingFrames';
import { menuChoice, menuFoot, menuNote, menuSection, ornateMenu } from './ornateMenu';
import { RULERS, type RulerId } from './rulerRules';
import { setSetting } from './settings';
import { spellIconHtml } from './spellIcons';
import { terraceArtUrl } from './crownTerrace';
import { chooseKing } from './sim/kingsOwned';
import { saveMeta, type Meta } from './sim/meta';
import { SCHOOLS, STARTING_SCHOOLS } from './sim/schools';
import { SPELLS } from './sim/spells';
// (ART-WIRE-7: the opening backdrop painted for the title, the king pick and the starter pick, art-source/first-hour-2/opening-backdrop.png)
import backdropUrl from './art/first-hour/opening-backdrop.webp';
import { DECREES } from './sim/decrees';
// (KING-FACES: each starting king's face in the frame, cut from the ruler's painting by `tools/king-faces/cut.py`; bundled, so offline)
import ironStagBust from './art/rulers/iron_stag-bust.webp';
import ashEmpressBust from './art/rulers/ash_empress-bust.webp';
import sunViperBust from './art/rulers/sun_viper-bust.webp';
import { playAll } from './render/sound';

/** KING-FACES: each starting king's face, for the pick's arched frame (the owner: "It should show the king's face, not the painted castle
 *  art"). A king without one shows its court's painting, as before. */
export const KING_BUSTS: Readonly<Record<string, string>> = { iron_stag: ironStagBust, ash_empress: ashEmpressBust, sun_viper: sunViperBust };

/** How each starting king's magic plays, in a line. */
export const KING_LINES: Readonly<Record<string, string>> = {
  iron_stag: 'Steel: shields, rallies and walls of pikes, to make the line hold.',
  ash_empress: 'Fire: meteors and burning ground, to break the crowd.',
  sun_viper: 'Sun: heals, beams and venom, to keep your heroes standing.',
};

const CSS = `
/* (INTRO-SHADOW: whole from its first frame: the title's card or the intro's last picture is over it, and the loading screen behind) */
#kingPick.omVeil { animation: none; background-color: #0b1513; background-position: center top; background-size: cover; background-repeat: no-repeat; }
#kingPick .om { max-height: 88%; }
#kingPick .kpKings { grid-template-columns: minmax(0, 1fr); gap: 8px; }
#kingPick .kpKing { display: grid; grid-template-columns: 76px minmax(0, 1fr); grid-template-rows: auto auto auto; column-gap: 10px; row-gap: 3px; align-items: center; padding: 8px 10px; text-align: left; cursor: pointer; }
#kingPick .kpKing > .kpFrame { grid-row: 1 / 4; position: relative; width: 76px; aspect-ratio: 320 / 345; }
#kingPick .kpFrame > img { position: absolute; left: 11%; top: 20%; width: 78%; height: 77%; object-fit: cover; object-position: 50% 30%; border-radius: 50% 50% 0 0 / 34% 34% 0 0; }
#kingPick .kpFrame::after { content: ''; position: absolute; inset: 0; background: var(--kg-arch) center / 100% 100% no-repeat; pointer-events: none; }
#kingPick .kpKing > b { font-size: 17px; }
#kingPick .kpKing > span { font: 400 12px/1.3 var(--body); color: #c4ba9f; }
#kingPick .kpSpells { display: flex; gap: 6px; align-items: center; font: 400 11px var(--body); color: #d8c08a; }
#kingPick .kpSpells .spIcon { transform: scale(0.42); margin: -18px; }
#kingPick .kpKing.on { box-shadow: 0 0 0 2px #ffd98a; }
#kingPick .omFoot .kpGo { flex: 1; }
@media (max-height: 800px) { #kingPick .om { max-height: 98%; } #kingPick .omCrest, #kingPick .omRule { display: none; } #kingPick .kpKings { gap: 5px; } #kingPick .kpKing { padding: 5px 10px; grid-template-columns: 60px minmax(0, 1fr); } #kingPick .kpKing > .kpFrame { width: 60px; } }
`;

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = ''): HTMLElementTagNameMap[K] => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text) e.textContent = text;
  return e;
};

/** Show the pick and wait for it: resolves once a king is chosen (the meta changed and saved, the ruler set). */
export function pickKing(meta: Meta): Promise<string> {
  useKingFrames();
  if (!document.getElementById('kingPickStyle')) {
    const st = el('style');
    st.id = 'kingPickStyle';
    st.textContent = CSS;
    document.head.append(st);
  }
  const menu = ornateMenu({
    id: 'kingPick',
    kind: 'sheet',
    eyebrow: 'The Last Keep',
    title: 'Choose your king',
    sub: 'Your king leads the fight with the magic of one school. Others will come to your banner as you win.',
    label: 'Choose your king',
  });
  menu.root.style.backgroundImage = `linear-gradient(#0b151300, #0b151366 60%, #0b1513aa), url(${backdropUrl})`;
  const holdEscape = (e: KeyboardEvent) => {
    if (e.key === 'Escape') e.stopPropagation();
  };
  window.addEventListener('keydown', holdEscape, true);
  let chosen: string | null = null;
  const list = menuSection(menu.body, 'Three crowns', 'tap one to choose', 2);
  list.classList.add('kpKings');
  const { primary: go } = menuFoot(menu, { primary: { label: 'Choose a king', disabled: true, onClick: () => undefined } });
  go!.classList.add('kpGo');
  const cards = STARTING_SCHOOLS.map((id) => {
    const r = RULERS.find((x) => x.id === id)!;
    const s = SCHOOLS[id];
    // (DECREE-EXPLAIN: each king's Decree, the once-a-fight call, by name)
    const card = menuChoice(list, { title: `${r.name}, ${r.role}`, lines: [KING_LINES[id] ?? s.name, `Decree: ${DECREES[s.decree].name}, once a fight`] });
    card.classList.add('kpKing');
    card.dataset.king = id;
    card.setAttribute('aria-pressed', 'false');
    const img = el('img');
    img.src = KING_BUSTS[id] ?? terraceArtUrl(id);
    img.alt = '';
    img.decoding = 'async';
    // (KING-FIRST art: the king card's arched window and crown round the picture)
    const frame = el('span', 'kpFrame');
    frame.append(img);
    card.prepend(frame);
    const spells = el('div', 'kpSpells');
    for (const sp of s.spells.slice(0, 2)) {
      const i = el('span');
      i.innerHTML = spellIconHtml(sp);
      spells.append(i, el('span', '', SPELLS[sp].name));
    }
    card.append(spells);
    card.addEventListener('click', () => {
      chosen = id;
      cards.forEach((c) => {
        const on = c.dataset.king === id;
        c.classList.toggle('on', on);
        c.setAttribute('aria-pressed', String(on));
      });
      go!.disabled = false;
      go!.textContent = `Rule as the ${r.name}`;
    });
    return card;
  });
  menuNote(menu.body, 'Every king is as strong as any other. They only fight differently.');
  return new Promise((done) => {
    go!.addEventListener('click', () => {
      if (!chosen || !chooseKing(meta, chosen)) return;
      // (FIX-SOUND: the one choice that lasts: the great horn, softly)
      playAll([{ cue: 'greatHorn', gain: 0.5 }]);
      setSetting('ruler', chosen as RulerId);
      setSetting('rulerPicked', true);
      saveMeta(meta);
      window.removeEventListener('keydown', holdEscape, true);
      menu.close();
      done(chosen);
    });
  });
}
