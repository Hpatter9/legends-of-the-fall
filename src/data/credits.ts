// STORE-CREDITS (docs/notes/store-credits.md): the in-app Credits page's list, written for players. One entry per creator or pack,
// grouped as the page shows them. CREDITS.md stays the developers' record (which file came from where); `test/store-credits.test.ts`
// checks that every third-party creator, pack and licence it names is covered here, so the two cannot drift apart.
// Pure data: no DOM.

export type CreditGroup = 'Art' | 'Characters and monsters' | 'Music' | 'Sound' | 'Fonts';

export interface PlayerCredit {
  /** The entry's name for `credits-map.json` (CREDITS-NOW: which entry covers which asset files); never shown. */
  id: string;
  /** The work or pack (or, for music, the composer's tracks). */
  work: string;
  /** Who made it; left out for the game's own work. */
  author?: string;
  /** The licence's name as players read it; left out for the game's own work. */
  licence?: string;
  /** The licence asks for its author's credit (or its notice) to be shown. */
  credit?: boolean;
  /** The licence has not been confirmed yet (CREDITS.md: "licence unconfirmed"). */
  unconfirmed?: boolean;
  /** Where the work comes from, given where the licence asks for credit or the author asks for a link. */
  link?: string;
  /** The packs or tracks the entry stands for, in a line under it. */
  includes?: string[];
}

export const CREDIT_GROUPS: readonly CreditGroup[] = ['Art', 'Characters and monsters', 'Music', 'Sound', 'Fonts'];

const CRAFTPIX_LICENCE = 'Craftpix free licence';
const CRAFTPIX_LINK = 'https://craftpix.net/file-licenses/';
const OFL = 'SIL Open Font Licence 1.1';
const OFL_LINK = 'https://openfontlicense.org';

export const PLAYER_CREDITS: Readonly<Record<CreditGroup, readonly PlayerCredit[]>> = {
  Art: [
    {
      id: 'original-art',
      work: 'Original art made for Legends of the Last Keep.',
      // (RELEASE-ART: the release's pieces, named for players)
      includes: ['The opening backdrop and the loading poster', 'The castle’s buildings, the Rookery, the Hall of Heroes and the Eidolon Shrine among them', 'Hester and her visitors', 'The speech bubble, the battle panel, the class sigils and the menu icons', 'The daily chest, the achievement medals and the codex', 'The Orc Chieftain, the Bone Captain, the Minotaur Champion and the Gorgon Queen', 'The Golem Forge, the treant, the wraith, the decoy, the wolves and Duchess the goat', 'The king’s banner on the War Council', 'The war table: its map, its army miniatures and its pieces', 'The heroes’ stained-glass windows and the war table’s quest notes', 'The quest board and its papers', 'The gold coin, the chests, the XP tomes, the Rookery’s dais and the small icons', 'The battlefields’ traps, creatures and set pieces, the trait perks’ summons and Ilyra’s guardian',
        // (CREDITS-NOW: the art added since)
        'The heroes’ paintings, portraits and battle sprites, their awakened forms included',
        'The story films’ paintings and the views below each battlefield',
        'The intro’s shadow play',
        'The Long Road’s map, its waystones and its medals',
        'The king on the field, the King page and the quest kings’ faces',
        'The painted battle effects: meteors, lightning, frost, beams, walls, risings and spirits',
        'The Eidolons, the War Horn, the kept relics and the Shop’s pictures',
      ],
    },
    {
      // (CREDITS-NOW: Blender is a tool, as PixelLab is: what it rendered is the game's own, made from the game's code)
      id: 'blender',
      work: 'Effects and scenes rendered in Blender for Legends of the Last Keep',
      includes: [
        'The castle on the Castle map and its keep',
        'The king’s spells and casts, the heroes’ ultimates and the Eidolons’ strikes',
        'The auras, the runes, the merges, the ravens’ show and the relics’ frames',
        'The rulers’ magic discs and the war table’s ghostly flame',
      ],
    },
    {
      id: 'craftpix-scenery',
      work: 'Free pixel-art packs: backgrounds, tilesets, props and icons',
      author: 'Craftpix.net',
      licence: CRAFTPIX_LICENCE,
      link: CRAFTPIX_LINK,
      includes: [
        'Free Mountain Backgrounds',
        'Free Summer Pixel Art Backgrounds',
        'Free Autumn Pixel Backgrounds',
        'Free Winter Backgrounds',
        'Desert Oasis pixel backgrounds',
        'Forest and Trees pixel backgrounds',
        'Free Crystal Cave Pixel Art Backgrounds',
        'Free City Ruin Backgrounds',
        'Free Ancient Temple Pixel Game Backgrounds',
        'Free Steampunk Cityscape Pixel Backgrounds',
        'Free Post-Apocalyptic Pixel Art Game Backgrounds',
        'Free Moon Pixel Game Backgrounds',
        'Abandoned Places Background Collection',
        'Free Pixel Art Cloud and Sky Backgrounds',
        'Fantasy 2D Battlegrounds',
        'Free Undead Tileset Top-Down Pixel Art',
        'Free Fields Tileset',
        'Free Rocks pixel art pack',
        'Rocky Area Objects',
        'Village Tileset for top-down defence',
        'Crystal Caves 2D platformer tileset',
        'Free 2D Top-Down Pixel Dungeon Asset Pack',
        'Free Bridges Top-Down Pixel Art Asset Pack',
        'Free Platformer Game Tileset Pixel Art',
        'Free Medieval Field Work 2D Tileset for Platformer',
        'Free Underwater World 2D Game Objects',
        'Free Mining Pixel 32x32 Icons',
      ],
    },
    {
      id: 'dawnlike',
      work: 'DawnLike 16x16 tileset: item, relic and equipment icons, and the road’s birds',
      author: 'DragonDePlatino, on DawnBringer’s palette',
      licence: 'CC-BY 4.0',
      credit: true,
      link: 'https://opengameart.org/content/dawnlike-16x16-universal-rogue-like-tileset-v181',
    },
    { id: 'blueberry', work: '5000 Pixel Effects', author: 'blueberry', licence: 'Free for games, credit appreciated', link: 'https://blueberry-assets.itch.io' },
    {
      // (PIXELLAB-ART: PixelLab is a tool, not a pack: the pictures are the game's own, made with it from the game's art)
      id: 'pixellab',
      work: 'Pixel art made for the game with PixelLab',
      author: 'PixelLab (pixellab.ai)',
      licence: 'PixelLab terms: the output is ours to use',
      link: 'https://www.pixellab.ai',
      includes: ['The fuller attacks of the heroes and the summoned wolves and wraith, made between the game’s own painted poses', 'The class heroes, the remade heroes and many foes and bosses', 'The Alpha Werewolf, the Nine-Tailed Fox and the risen skeletons', 'The Boar King’s, the Grove Spearlord’s and five more trophies', 'The Wanted mark, the curse icon and the pause button'],
    },
  ],
  'Characters and monsters': [
    {
      id: 'craftpix-characters',
      work: 'Free character and monster sprite packs',
      author: 'Craftpix.net',
      licence: CRAFTPIX_LICENCE,
      link: CRAFTPIX_LINK,
      includes: [
        'Free Knight, Samurai, Ninja, Wizard and Skeleton Sprite Sheets',
        'Free Wizard Sprite Sheets',
        'Free Werewolf Sprite Sheets',
        'Free Gorgon Sprite Sheets',
        'Free Minotaur Sprite Sheets',
        'Free Satyr Sprite Sheets',
        'Free Yokai Character Sprites',
        'Free Forest Bosses',
        'Free Fantasy RPG Top-Down Boss Creatures',
        'Free Robot Pixel Art Sprite Sheets',
        'Fantasy RPG Pirate Boss Character Pack',
        'Free Enemy Pixel Pack for Top-Down Defense',
      ],
    },
    {
      id: 'himeko',
      work: 'Himeko Sutori sprite share',
      author: 'Rockwell Studios, LLC (Himeko Sutori and Septaroad Voyager); Half-Kaizer sprite template by Showkaizer; additional Half-Kaizer poses by Aleesa Tana',
      licence: 'Free to use with attribution',
      credit: true,
    },
    {
      id: 'lpc',
      work: 'Universal LPC Spritesheet: Gwen Tallow behind the tavern’s bar',
      author: 'The LPC artists (listed in the spritesheet’s AUTHORS file)',
      licence: 'CC-BY-SA 3.0 / GPL 3.0',
      credit: true,
      link: 'https://github.com/makrohn/Universal-LPC-spritesheet',
    },
  ],
  Music: [
    {
      id: 'pablo',
      work: 'Soliloquy and Enchanted Festival',
      author: 'Matthew Pablo',
      licence: 'CC-BY 3.0',
      credit: true,
      link: 'https://www.matthewpablo.com',
    },
    {
      id: 'zhelanov',
      work: 'Briefing Theme (from Unused Music), You won the battle but not the war, and Confrontation',
      author: 'Alexandr Zhelanov',
      licence: 'CC-BY 4.0',
      credit: true,
      link: 'https://opengameart.org/users/alexandr-zhelanov',
    },
    // (MUSIC-REDO: the new score's tracks)
    { id: 'zhelanov-3', work: 'Heroes Theme and Return', author: 'Alexandr Zhelanov', licence: 'CC-BY 3.0', credit: true, link: 'https://opengameart.org/users/alexandr-zhelanov' },
    { id: 'junkala', work: 'Boss Battle Music', author: 'Juhani Junkala (SubspaceAudio)', licence: 'CC0' },
    { id: 'randommind', work: 'Medieval: Victory Theme, Medieval: Defeat Theme, Fantasy: Lament for a Warrior’s Soul and Medieval: Minstrel Dance', author: 'RandomMind', licence: 'CC0' },
    { id: 'tad', work: 'Unexplored (short version)', author: 'TAD', licence: 'CC0' },
    { id: 'kauffman', work: 'No Hope', author: 'Cleyton Kauffman', licence: 'CC0' },
    { id: 'aureolus', work: 'Spooky Waltz (Music Box)', author: 'Aureolus_Omicron', licence: 'CC0' },
    { id: 'extenz', work: 'Emotional Piano Loop', author: 'Extenz', licence: 'CC0' },
    { id: 'oga-music', work: 'The Old Tower Inn and Battle March', author: 'OpenGameArt.org', licence: 'CC0' },
    // (CREDITS-NOW: the older camp, battle, boss, victory, triumph and War's end files are the game's own main theme, rendered by its own
    //  synthesiser, not the tracks once listed for them)
    { id: 'original-music', work: 'Original music made for Legends of the Last Keep.', includes: ['The main theme, in the camp, battle, boss, victory, triumph and War’s end tracks'] },
  ],
  Sound: [
    { id: 'original-sound', work: 'Original sound made for Legends of the Last Keep: the king’s spells, and the tuned chimes, stingers and blips.' },
    // (CC0-SOUNDS: the recorded sound effects, all from OpenGameArt.org; CC0 asks no credit, it is given anyway)
    { id: 'kenney', work: 'RPG Audio, and the Impact Sounds, RPG Audio and Sci-fi Sounds in 150 Combat Sound Effects', author: 'Kenney', licence: 'CC0' },
    { id: 'untamedpixels', work: '150 Combat Sound Effects (with sounds by Kronbits and lentikula)', author: 'untamedpixels', licence: 'CC0', includes: ['Kronbits: 200 Free SFX', 'lentikula: Basic, Druid and Healing Spell Impacts'] },
    {
      id: 'rubberduck',
      work: 'CC0 sound packs',
      author: 'rubberduck',
      licence: 'CC0',
      includes: ['80 CC0 RPG SFX', '100 CC0 SFX 2', '100 CC0 metal and wood SFX', '75 CC0 breaking, falling and hit SFX', '25 CC0 bang and firework SFX', '80 CC0 creature SFX'],
    },
    { id: 'starninjas', work: 'Sword attacks and clashes, impact and shield blocks, coins, metal dings, a cave-in and a shouting crowd', author: 'StarNinjas', licence: 'CC0',
      includes: ['20 sword sound effects', '10 impact and shield blocks', '12 coin sound effects', '4 metal dings', 'Cave-in', 'Crowd shouting'] },
    { id: 'qubodup', work: 'Punch, Impact, 20 rustles, 3 dark magic spells and Energy drain; the Independent.nu Ljudbank’s 35 wooden cracks, hits and destructions and 8 wet squish impacts', author: 'qubodup', licence: 'CC0' },
    { id: 'vehicle', work: 'Tinysized SFX library and Fantasy weapons and apparel SFX library', author: 'Vehicle (Jan Schupke)', licence: 'CC0' },
    { id: 'artisticdude', work: 'Swishes sound pack', author: 'artisticdude', licence: 'CC0' },
    {
      id: 'oga-sounds',
      work: 'Single sounds',
      author: 'Various OpenGameArt.org artists',
      licence: 'CC0',
      includes: [
        'Bones rattle by congusbongus', 'Skeleton SFX short pack by colodical', 'Ice breaking and shattering, and Wind, by IgnasD', 'Bell dings and chimes by pwl',
        'Bubble sound effects by bmaczero', 'They’re coming (a horn) by stumpystrust', 'Wolf monster sound by caveboytup', 'Deep monster roar by trazzz123',
        'Earthquake and open sesame by mieki256', 'Chunky explosion by Joth', 'Gunshots by Kurt', 'Catching fire and Breaking rock by TheMightyGlider',
        'Teleport spell by ogrebane', 'Air whoosh by pyranostudios', 'Dynamite sound effect by listener',
      ],
    },
  ],
  Fonts: [
    { id: 'font-cinzel', work: 'Cinzel Decorative', author: 'Natanael Gama', licence: OFL, credit: true, link: OFL_LINK },
    { id: 'font-alegreya', work: 'Alegreya Sans', author: 'Juan Pablo del Peral, Huerta Tipográfica', licence: OFL, credit: true, link: OFL_LINK },
    { id: 'font-press-start', work: 'Press Start 2P', author: 'CodeMan38', licence: OFL, credit: true, link: OFL_LINK },
    { id: 'font-pixelify', work: 'Pixelify Sans', author: 'Stefie Justprince', licence: OFL, credit: true, link: OFL_LINK },
    { id: 'font-im-fell', work: 'IM Fell English', author: 'Igino Marini', licence: OFL, credit: true, link: OFL_LINK },
  ],
};

/** Every word the page shows for an entry, for the test's search. */
export function creditText(c: PlayerCredit): string {
  return [c.work, c.author ?? '', c.licence ?? '', c.link ?? '', ...(c.includes ?? [])].join(' \n ');
}
