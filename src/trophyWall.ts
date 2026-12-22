// Defeated Boss Trophy Wall: a decorative wooden plaque & trophy rack in the Tavern & Castle Hall
// with a token of each of the armies' defeated bosses, how it fell and what came after.

import { menuFoot, menuNote, menuWell, ornateMenu, type OrnateMenu } from './ornateMenu';
import type { Meta } from './sim/meta';
import { play } from './render/sound';
import { trophyPicture } from './trophyArt';

export interface BossTrophy {
  id: string;
  name: string;
  title: string;
  badgeIcon: string;
  accentColor: string;
  /** How it fell. */
  blurb: string;
  /** What came after. */
  after: string;
  defeatTag: string;
}

export const BOSS_TROPHIES: readonly BossTrophy[] = [
  // --- the armies' bosses ---
  {
    id: 'lichKing',
    name: 'The Lich King',
    title: 'Lord of Cold Tombs',
    badgeIcon: '💀❄️',
    accentColor: '#93c5fd',
    blurb: 'He raised his dead three times that day. When he fell, they all lay down together, as if somebody had told them they might.',
    after: 'The tombs were sealed with lead and salt. A guard still stands there, and no snow settles on the stones.',
    defeatTag: 'CROWN TAKEN',
  },
  {
    id: 'oniKing',
    name: 'The Oni King',
    title: 'Mountain Cleaver',
    badgeIcon: '👺🪓',
    accentColor: '#f43f5e',
    blurb: 'He split the ridge with his club to reach the gate. He died with one hand on it.',
    after: 'The mark of his hand is burned into the wood. The keep has chosen not to plane it away.',
    defeatTag: 'HORNS MOUNTED',
  },
  {
    id: 'demonLord',
    name: 'The Demon Lord',
    title: 'The Iron Horn',
    badgeIcon: '😈🔱',
    accentColor: '#ec4899',
    blurb: 'He offered the king a kingdom to stand aside. The king gave his answer with the whole line behind him.',
    after: 'Nothing has grown where he fell. The priests go there once a year and say the words again.',
    defeatTag: 'BANISHED',
  },
  {
    id: 'sapphireColossus',
    name: 'Sapphire Colossus',
    title: 'The Glacial Pillar',
    badgeIcon: '💎❄️',
    accentColor: '#38bdf8',
    blurb: 'It walked through two walls as if they were reeds. The third one held, and there it was broken.',
    after: 'The pieces are still cold. One is set over the chapel door, where the light comes through it at dawn.',
    defeatTag: 'SHATTERED',
  },
  {
    id: 'forgeTitan',
    name: 'Forge Titan',
    title: 'Furnace Heart',
    badgeIcon: '⚙️🔥',
    accentColor: '#d97706',
    blurb: 'Its furnace could be seen for a night\'s march before it came. It went out a little after noon.',
    after: 'The smiths would not melt it down. They say that the heart of it is warm in some weathers.',
    defeatTag: 'FIRE OUT',
  },
  {
    id: 'gorgonQueen',
    name: 'The Gorgon Queen',
    title: 'Serpent Matron',
    badgeIcon: '🐍👁️',
    accentColor: '#84cc16',
    blurb: 'Eleven of our own are stone because of her. The twelfth fought her with his eyes shut.',
    after: 'The eleven stand in the keep\'s garden, facing the road home. Somebody brings them flowers.',
    defeatTag: 'EYES CLOSED',
  },
  {
    id: 'orcWarlord',
    name: 'Orc Warlord',
    title: 'The Unbroken',
    badgeIcon: '⚔️🛡️',
    accentColor: '#e11d48',
    blurb: 'He swore on his father\'s bones that he would burn the tower. He got as far as the foot of it.',
    after: 'His war band carried him away under a white cloth. Nobody on the wall loosed an arrow.',
    defeatTag: 'HELM HUNG',
  },
  {
    id: 'minotaurChampion',
    name: 'Minotaur Champion',
    title: 'Labyrinth Brute',
    badgeIcon: '🐂🌀',
    accentColor: '#ca8a04',
    blurb: 'He had never lost a fight in the dark. We lit every torch we had.',
    after: 'The labyrinth\'s gate was pulled down behind him. Forty prisoners walked out into the sun.',
    defeatTag: 'RING TAKEN',
  },
  {
    id: 'nineTails',
    name: 'Nine-Tails Kitsune',
    title: 'Fox of the Eclipse',
    badgeIcon: '🦊✨',
    accentColor: '#a855f7',
    blurb: 'She wore the faces of our dead and called us by name. It took us a long night to stop answering.',
    after: 'Nine lanterns burn on the wall now, one for each tail, so that nobody need follow another.',
    defeatTag: 'LANTERNS LIT',
  },
  {
    id: 'boneCaptain',
    name: 'Bone Captain',
    title: 'Scourge of the Shallows',
    badgeIcon: '🏴‍☠️🦴',
    accentColor: '#94a3b8',
    blurb: 'He came up the river in a drowned ship, with a crew that had been dead a hundred years.',
    after: 'The ship was burned where it lay. On still nights the river smells of the sea.',
    defeatTag: 'SABRE TAKEN',
  },
  {
    id: 'hornedOgre',
    name: 'Horned Ogre',
    title: 'Tusker of the Crags',
    badgeIcon: '🧌🪵',
    accentColor: '#b45309',
    blurb: 'It took six of our guards to hold him, and four of them got up again.',
    after: 'A single tusk hangs in the hall, beside the names of the other two.',
    defeatTag: 'TUSK TAKEN',
  },
  {
    id: 'shamanKing',
    name: 'Shaman King',
    title: 'Void Whisperer',
    badgeIcon: '🔮🕯️',
    accentColor: '#6366f1',
    blurb: 'He called on his ancestors, and they came. They would not raise their hands against the wall.',
    after: 'His rattle lies in a locked chest. The guards say that it moves when it rains.',
    defeatTag: 'STAFF BROKEN',
  },
  // PIXELLAB-ART: the army bosses and mid-bosses who had no trophy (their keepsakes painted from the empty mount)
  {
    id: 'boarKing',
    name: 'Boar King',
    title: 'Lord of the Beast Packs',
    badgeIcon: '🐗👑',
    accentColor: '#a16207',
    blurb: 'He led the herd straight down the hill. The ground shook so hard that the bells rang by themselves.',
    after: 'The herd scattered into the hills without him. The farms below have not been trampled since.',
    defeatTag: 'TUSKS MOUNTED',
  },
  {
    id: 'alphaWolf',
    name: 'Alpha Werewolf',
    title: 'Leader of the Pack',
    badgeIcon: '🐺🌕',
    accentColor: '#64748b',
    blurb: 'It went for the wounded first. We stood in a ring with the wounded behind us, and it came to us instead.',
    after: 'The pack howled from the ridge until morning. No one on the wall tried to silence them.',
    defeatTag: 'CHAIN HUNG',
  },
  {
    id: 'orcChieftain',
    name: 'Orc Chieftain',
    title: 'Bearer of the Red Banner',
    badgeIcon: '🚩💀',
    accentColor: '#b91c1c',
    blurb: 'He carried the red banner himself, and would not let it fall while he could stand.',
    after: 'The banner hangs here with the blood still on it. He was brave, and the keep does not hide that.',
    defeatTag: 'BANNER TAKEN',
  },
  {
    id: 'forestBoss1',
    name: 'Thorn Warden',
    title: 'Keeper of the Bramble Gate',
    badgeIcon: '🍄🌿',
    accentColor: '#15803d',
    blurb: 'He grew out of the brambles at our backs. We cut a way to him, and it closed behind us.',
    after: 'The gate of thorns is dead wood now. Children walk through it to gather berries.',
    defeatTag: 'MASK TAKEN',
  },
  {
    id: 'forestBoss2',
    name: 'Wood Raider',
    title: 'Axe of the Wildwood',
    badgeIcon: '🪓🦌',
    accentColor: '#7c3aed',
    blurb: 'He struck only at night, and always at the last cart. We waited for him in the last cart.',
    after: 'The road through the wildwood is open. The carters still go through it quickly.',
    defeatTag: 'AXES TAKEN',
  },
  {
    id: 'forestBoss3',
    name: 'Grove Spearlord',
    title: 'Crown of Thorns',
    badgeIcon: '🌿🔱',
    accentColor: '#16a34a',
    blurb: 'He held the grove with one spear for a whole day. It broke before he did.',
    after: 'The grove was not burned. The king forbade it, and the trees seem to know.',
    defeatTag: 'SPEAR BROKEN',
  },
  {
    id: 'devilLeader',
    name: 'Devil Leader',
    title: 'Captain of the Infernal Host',
    badgeIcon: '😈🔥',
    accentColor: '#0d9488',
    blurb: 'He walked in front of his host with a brazier in his hand, to show that he was not afraid of us.',
    after: 'The brazier has never gone out. It stands at the end of the hall, and nobody warms their hands at it.',
    defeatTag: 'HORNS HUNG',
  },
];

/** Check if a boss trophy is marked defeated in the player\'s save meta. */
export function isTrophyUnlocked(meta: Meta, trophy: BossTrophy): boolean {
  if (meta.bosses && meta.bosses.includes(trophy.id)) return true;
  if (meta.bossCards && meta.bossCards.some((c) => c.includes(trophy.id))) return true;
  return false;
}

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = ''): HTMLElementTagNameMap[K] => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text) e.textContent = text;
  return e;
};

/** The Defeated Boss Trophy Wall. LOOSE-ENDS: the standard ornate card (`ornateMenu`, `#trophyWall`), with its plaques in a well and Close
 *  at its foot; a plaque's account is a standard card of its own (`#trophyDetail`). Closed, it has nothing on
 *  the page (FIGHT-FIXES: an empty overlay of its own once stood over the castle). */
export class TrophyWallModal {
  private grid = el('div', 'twGrid');
  private meta: Meta | null = null;
  private menu: OrnateMenu | null = null;

  public open(meta: Meta): void {
    play('tap');
    this.meta = meta;
    const menu = ornateMenu({
      id: 'trophyWall',
      eyebrow: 'The Keep',
      title: 'Trophy wall',
      sub: 'The armies’ fallen bosses, mounted',
      onClose: () => {
        this.menu = null;
        document.getElementById('trophyDetail')?.dispatchEvent(new Event('omclose'));
      },
    });
    this.menu = menu;
    menu.card.classList.add('twMenu');
    const well = menuWell(menu.body);
    well.classList.add('twRackFrame');
    this.grid.className = 'twGrid';
    well.append(this.grid);
    menuNote(menu.body, 'Tap a mounted trophy to read how it was won.');
    menuFoot(menu, { back: { word: 'close' } });
    this.renderGrid();
  }

  public close(): void {
    this.menu?.close();
  }

  private renderGrid(): void {
    if (!this.meta) return;
    this.grid.replaceChildren();

    let unlockedCount = 0;

    for (const trophy of BOSS_TROPHIES) {
      const unlocked = isTrophyUnlocked(this.meta, trophy);
      if (unlocked) unlockedCount++;

      const plaque = el('div', `twPlaque ${unlocked ? 'unlocked' : 'locked'}`);
      plaque.setAttribute('role', 'button');
      plaque.setAttribute('tabindex', '0');
      plaque.setAttribute('aria-label', unlocked ? `${trophy.name}: ${trophy.defeatTag}` : 'Unknown threat: still at large');

      // Decorative brass rivets in four corners
      const rTL = el('span', 'twRivet tl');
      const rTR = el('span', 'twRivet tr');
      const rBL = el('span', 'twRivet bl');
      const rBR = el('span', 'twRivet br');

      // Token Medallion / Caricature Badge
      const medallion = el('div', 'twMedallion');
      medallion.style.borderColor = unlocked ? trophy.accentColor : '#525252';

      const icon = trophyPicture(trophy.id, unlocked);
      medallion.append(icon);

      // Brass Nameplate
      const nameplate = el('div', 'twNameplate');
      const name = el('h4', 'twBossName', unlocked ? trophy.name : 'Unknown Threat');
      const title = el('span', 'twBossTitle', unlocked ? trophy.title : 'An army’s boss');
      const statusStamp = el('span', `twStamp ${unlocked ? 'mounted' : 'loose'}`, unlocked ? trophy.defeatTag : 'STILL AT LARGE');

      nameplate.append(name, title, statusStamp);
      plaque.append(rTL, rTR, rBL, rBR, medallion, nameplate);

      const trigger = () => {
        play('tap');
        this.showDetail(trophy, unlocked);
      };

      plaque.addEventListener('click', trigger);
      plaque.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          trigger();
        }
      });

      this.grid.append(plaque);
    }
  }

  private showDetail(trophy: BossTrophy, unlocked: boolean): void {
    const menu = ornateMenu({ id: 'trophyDetail', eyebrow: 'Trophy wall', title: unlocked ? trophy.name : 'Not yet beaten', sub: trophy.title, asked: true });
    menu.card.classList.add('twMenu', 'twDetailMenu');
    const top = el('div', 'twDetailTop');
    const badge = el('div', 'twDetailBadge');
    badge.append(trophyPicture(trophy.id, unlocked));
    badge.style.borderColor = trophy.accentColor;
    const tag = el('span', `twStamp ${unlocked ? 'mounted' : 'loose'}`, unlocked ? trophy.defeatTag : 'STILL AT LARGE');
    top.append(badge, tag);
    menu.body.append(top);
    const well = menuWell(menu.body);
    if (unlocked) {
      well.append(el('blockquote', 'twQuote', trophy.blurb), el('div', 'twLoreHead', 'After'), el('p', 'twLoreText', trophy.after));
    } else {
      well.append(el('p', 'twLockedMsg', 'This boss is still at large. Beat it in its army (its mid-boss or last wave) to hang its trophy here.'));
    }
    menuFoot(menu, { back: { word: 'close' } });
  }
}
