// Defeated Boss Trophy Wall: a decorative wooden plaque & trophy rack in the Tavern & Castle Hall
// showcasing caricatures/tokens of the armies' defeated bosses with humorous defeat blurbs.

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
  blurb: string;
  humorousLore: string;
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
    blurb: 'Swore vengeance as soon as he located his spare phylactery, which he unfortunately left in the pocket of his other winter robe.',
    humorousLore: 'His chilling aura of despair was ruined when our cleric offered him a warm woollen scarf and a cup of chamomile tea.',
    defeatTag: 'SKELETON BAGGED',
  },
  {
    id: 'oniKing',
    name: 'The Oni King',
    title: 'Mountain Cleaver',
    badgeIcon: '👺🪓',
    accentColor: '#f43f5e',
    blurb: 'Admitted that challenging five heavily armed heroes at once was "perhaps overambitious on an empty stomach".',
    humorousLore: 'His giant spiked kanabo club proved entirely unwieldy once grease from a dropped meat pie made the grip slippery.',
    defeatTag: 'HORNS MOUNTED',
  },
  {
    id: 'demonLord',
    name: 'The Demon Lord',
    title: 'The Iron Horn',
    badgeIcon: '😈🔱',
    accentColor: '#ec4899',
    blurb: 'Demanded a refund on his brimstone guarantee after our paladin delivered an unscheduled 40-minute lecture on chivalric table manners.',
    humorousLore: 'Reportedly traumatised by the sheer quantity of holy water splashed on his freshly polished brimstone cuirass.',
    defeatTag: 'BANISHED & TAGGED',
  },
  {
    id: 'sapphireColossus',
    name: 'Sapphire Colossus',
    title: 'The Glacial Pillar',
    badgeIcon: '💎❄️',
    accentColor: '#38bdf8',
    blurb: 'Currently being utilised as a high-end decorative paperweight in the Keep\'s royal taxation and customs bureau.',
    humorousLore: 'The colossus shed three carats of sapphire during its defeat; the royal accountant immediately logged them under "unforeseen clerical gains".',
    defeatTag: 'CHIPPED & POLISHED',
  },
  {
    id: 'forgeTitan',
    name: 'Forge Titan',
    title: 'Furnace Heart',
    badgeIcon: '⚙️🔥',
    accentColor: '#d97706',
    blurb: 'Overheated when the wizard cast deepfreeze directly into its ventilation chute. Currently operating as the barracks waffle iron.',
    humorousLore: 'Produces sixty crisp golden waffles every morning, though its chimney still mutters muffled mechanical curses.',
    defeatTag: 'REPURPOSED IN BRASS',
  },
  {
    id: 'gorgonQueen',
    name: 'The Gorgon Queen',
    title: 'Serpent Matron',
    badgeIcon: '🐍👁️',
    accentColor: '#84cc16',
    blurb: 'Attempted to petrify our knight, but his shield was polished so mirror-bright that her snake-hair petrified itself into permanent curls.',
    humorousLore: 'Her petrified vipers are now marketed across local bazaars as avant-garde serpentine hat-pins.',
    defeatTag: 'PETRIFIED PLAQUE',
  },
  {
    id: 'orcWarlord',
    name: 'Orc Warlord',
    title: 'The Unbroken',
    badgeIcon: '⚔️🛡️',
    accentColor: '#e11d48',
    blurb: 'Retired from warlording to pursue competitive giant turnip farming. Reports significantly lower blood pressure and excellent harvest yields.',
    humorousLore: 'Frequently sends crates of artisanal root vegetables to the tavern as a gesture of grudging sporting respect.',
    defeatTag: 'HELM HUNG',
  },
  {
    id: 'minotaurChampion',
    name: 'Minotaur Champion',
    title: 'Labyrinth Brute',
    badgeIcon: '🐂🌀',
    accentColor: '#ca8a04',
    blurb: 'Still attempting to navigate his way out of the tavern pantry. Staff have pointed him toward the front exit on seven separate occasions.',
    humorousLore: 'Has eaten sixty-four wheels of smoked gouda while contemplating maze geography. The tavern master has opened a tab.',
    defeatTag: 'NOSE RING CLAIMED',
  },
  {
    id: 'nineTails',
    name: 'Nine-Tails Kitsune',
    title: 'Fox of the Eclipse',
    badgeIcon: '🦊✨',
    accentColor: '#a855f7',
    blurb: 'Tricked our peasant into trading her a plump chicken, only to realise forty miles down the road that it was a raw potato painted white.',
    humorousLore: 'Can still be heard barking indignantly from the ridge at sunset whenever someone bakes potato skins.',
    defeatTag: 'WHISKER DISPLAYED',
  },
  {
    id: 'boneCaptain',
    name: 'Bone Captain',
    title: 'Scourge of the Shallows',
    badgeIcon: '🏴‍☠️🦴',
    accentColor: '#94a3b8',
    blurb: 'Lost his spare peg-leg in the mud, then spent half an hour arguing salvage laws with a deeply unimpressed seagull.',
    humorousLore: 'His pirate hat was confiscated and now adorns the bust of the tavern founder behind the draft cider barrel.',
    defeatTag: 'SABRE CROSSED',
  },
  {
    id: 'hornedOgre',
    name: 'Horned Ogre',
    title: 'Tusker of the Crags',
    badgeIcon: '🧌🪵',
    accentColor: '#b45309',
    blurb: 'Bonked his skull on a low cave stalactite while trying to look terrifying. Decided to sit down and nurse an oversized bump instead.',
    humorousLore: 'The stalactite survived undamaged; the ogre was awarded a complimentary cold cabbage compress by the party cleric.',
    defeatTag: 'TUSK PAIRED',
  },
  {
    id: 'shamanKing',
    name: 'Shaman King',
    title: 'Void Whisperer',
    badgeIcon: '🔮🕯️',
    accentColor: '#6366f1',
    blurb: 'Consulted the great ancestral spirits about his battlefield odds. The spirits unanimously advised immediate surrender and hot mint tea.',
    humorousLore: 'His mystic bone rattle was swapped with Duchess\'s chew toy. The resulting divination prophesied seventy days of clover.',
    defeatTag: 'MASK CARVED',
  },
  // PIXELLAB-ART: the army bosses and mid-bosses who had no trophy (their keepsakes painted from the empty mount)
  {
    id: 'boarKing',
    name: 'Boar King',
    title: 'Lord of the Beast Packs',
    badgeIcon: '🐗👑',
    accentColor: '#a16207',
    blurb: 'Insisted his crown was a family heirloom. It was later identified as a tavern candle-holder bent into shape with his own tusks.',
    humorousLore: 'He now roots for truffles in the castle orchard and has found three, one acorn and the cook\'s missing ring.',
    defeatTag: 'TUSKS MOUNTED',
  },
  {
    id: 'alphaWolf',
    name: 'Alpha Werewolf',
    title: 'Leader of the Pack',
    badgeIcon: '🐺🌕',
    accentColor: '#64748b',
    blurb: 'Howled the pack to battle, then spent the rest of it chasing his own broken chain round a hay bale.',
    humorousLore: 'Still turns up at every full moon to ask whether anyone has seen a small, very important stick.',
    defeatTag: 'RUFF HUNG',
  },
  {
    id: 'orcChieftain',
    name: 'Orc Chieftain',
    title: 'Bearer of the Red Banner',
    badgeIcon: '🚩💀',
    accentColor: '#b91c1c',
    blurb: 'Waved his banner so hard at the charge that it wrapped round his helm. He fought the rest of the battle by ear.',
    humorousLore: 'The banner has since been laundered twice. It is still, somehow, mostly stew.',
    defeatTag: 'BANNER TAKEN',
  },
  {
    id: 'forestBoss1',
    name: 'Thorn Warden',
    title: 'Keeper of the Bramble Gate',
    badgeIcon: '🍄🌿',
    accentColor: '#15803d',
    blurb: 'Grew mushrooms out of his own brow to look wise. Our herbalist cooked one; nobody slept for two days.',
    humorousLore: 'His mask is watered on Sundays. It has grown four new mushrooms and, worryingly, an opinion.',
    defeatTag: 'MASK UPROOTED',
  },
  {
    id: 'forestBoss2',
    name: 'Wood Raider',
    title: 'Axe of the Wildwood',
    badgeIcon: '🪓🦌',
    accentColor: '#7c3aed',
    blurb: 'Painted his war mask violet to strike fear. It mostly struck the local butterflies, who followed him everywhere.',
    humorousLore: 'His two axes now split the tavern\'s firewood. They are noticeably keener than the woodcutter.',
    defeatTag: 'AXES CROSSED',
  },
  {
    id: 'forestBoss3',
    name: 'Grove Spearlord',
    title: 'Crown of Thorns',
    badgeIcon: '🌿🔱',
    accentColor: '#16a34a',
    blurb: 'Broke his spear on our tank\'s shield, then claimed the spear had been tired anyway and was due a rest.',
    humorousLore: 'His thorn crown keeps catching on the curtains. The maids have named it Gerald and refuse to dust it.',
    defeatTag: 'SPEAR BROKEN',
  },
  {
    id: 'devilLeader',
    name: 'Devil Leader',
    title: 'Captain of the Infernal Host',
    badgeIcon: '😈🔥',
    accentColor: '#0d9488',
    blurb: 'Brought his own brazier to the battle so his horns would look dramatic in the firelight. It set his cape alight instead.',
    humorousLore: 'The brazier on his plaque has never gone out. The cook uses it to warm the soup and does not ask questions.',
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
 *  at its foot; a plaque's account is a standard card of its own (`#trophyDetail`). `root` stays an empty, hidden holder the pages that
 *  host the wall still append (FIGHT-FIXES: it must never stand over them). */
export class TrophyWallModal {
  readonly root = el('div', 'twOverlay');
  private grid = el('div', 'twGrid');
  private meta: Meta | null = null;
  private menu: OrnateMenu | null = null;

  constructor() {
    this.root.hidden = true;
  }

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
    menuNote(menu.body, 'Tap a mounted trophy to read its defeat account.');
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
    const menu = ornateMenu({ id: 'trophyDetail', eyebrow: 'Trophy wall', title: unlocked ? trophy.name : 'Unconquered Adversary', sub: trophy.title, asked: true });
    menu.card.classList.add('twMenu', 'twDetailMenu');
    const top = el('div', 'twDetailTop');
    const badge = el('div', 'twDetailBadge');
    badge.append(trophyPicture(trophy.id, unlocked));
    badge.style.borderColor = trophy.accentColor;
    const tag = el('span', `twStamp ${unlocked ? 'mounted' : 'loose'}`, unlocked ? trophy.defeatTag : 'YET TO BE BAGGED');
    top.append(badge, tag);
    menu.body.append(top);
    const well = menuWell(menu.body);
    if (unlocked) {
      well.append(el('blockquote', 'twQuote', `"${trophy.blurb}"`), el('div', 'twLoreHead', 'Aftermath & incident report'), el('p', 'twLoreText', trophy.humorousLore));
    } else {
      well.append(el('p', 'twLockedMsg', 'This dread boss continues to roam unchallenged! Beat it in its army (its mid-boss or last wave) to hang its trophy here.'));
    }
    menuFoot(menu, { back: { word: 'close' } });
  }
}
