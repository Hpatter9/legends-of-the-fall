# Art needed (the one list for ChatGPT)

This is the single place that lists every piece of art the game is still waiting for. The owner points ChatGPT (or Codex) at this file:
read it top to bottom, open each request's prompt and its references, paint, and open a pull request. Builders add new requests here
(see "Adding a request" at the end) and remove them once the art is wired in.

## How to work through this list (for ChatGPT / Codex)

1. Work in the repository `hpatter9/legends-of-the-fall`, from `main`.
2. Take the requests **in the order of the Priority column** (1 first). Within a request, do every image it lists.
3. For each image: open its prompt (the linked section), attach or look at the **references** named there (they are files in this
   repository: open them), and paint exactly the canvas size, transparency and file name the prompt asks for.
4. Save each image under the `art-source/...` path the prompt names. Use **one branch per request** (the branch named in the table) and
   **one pull request per branch** ("Art: <request>"); add images to it in batches if you like. Change no other file.
5. The style is always the game's: dark gothic fantasy, hand-painted, gilded brass and gold trim, rich colour, clean silhouettes, no text,
   no logos, no watermark, original work. Match the reference pictures.
6. Never draw over or replace a file in `src/`; a builder wires the art in after the pull request is merged.

## The list

| Priority | Request | Images | Prompts (open these) | Branch | What it is for |
| --- | --- | --- | --- | --- | --- |
| 1 | **Coin and unit arrows** (ART-SWEEP A and B) | 2 sheets | [art-sweep A, B](notes/art-sweep-art-prompts.md) | `art/art-sweep` | The gold coin everywhere gold is shown; the army-weakness arrow on heroes, the high-ground arrow, the upgrade chevron |
| 1 | **Cutscene paintings, pilot** (CINE-PAINTED 1 to 4) | 4 | [cine-painted, Priority 1](notes/cine-painted-art-prompts.md) | `art/cine-painted` | The Orc Warband's land, Warlord, Grunt and Chieftain: the first story scenes to turn painted |
| 1 | **Awakened heroes, first three** (HERO-HIRES 6, 17, 33) | 3 | [hero-hires: Cleric, Knight, Samurai](notes/hero-hires-art-prompts.md) | `art/hero-hires` | The blocky awakened pictures repainted at twice the size; these three show the look before the rest |
| 2 | **Small icons** (ART-SWEEP C to G) | 5 sheets | [art-sweep C, D, E, F, G](notes/art-sweep-art-prompts.md) | `art/art-sweep` | Crowns, stones, shards and XP inline; rank stars and gems; locks, ticks, skulls, MVP crown; chests; XP tomes |
| 2 | **Cutscene paintings, most seen** (CINE-PAINTED 5 to 46) | 42 | [cine-painted, Priority 2](notes/cine-painted-art-prompts.md) | `art/cine-painted` | The rulers, the Last Keep title panel, and each army's land, warlord, first boss and escort |
| 2 | **Awakened heroes, the other 42** (HERO-HIRES) | 42 | [hero-hires, the rest](notes/hero-hires-art-prompts.md) | `art/hero-hires` | As above, every other blocky awakened picture |
| 2 | **The tutorial's pointing hand** (FS1) | 1 | [first-steps](notes/first-steps-art-prompts.md) | `art/first-steps` | The hand that points in the guided first run (a brass arrow stands in) |
| 2 | **King First: the five quest kings' faces** (KING-FIRST 7) | 5 | [king-first](notes/king-first-art-prompts.md#the-five-quest-kings-faces-king-first-7) | `art/king-first` | Each king won by a quest tells it in their own face (the tavern's card, the stories' dialogue box, the Quest complete card); cut from the pixel sheets for now |
| 3 | **King First: painted emblems and the King page's frames** (KING-FIRST) | 8 emblem sheets, 5 UI pieces | [king-first](notes/king-first-art-prompts.md) | `art/king-first` | The 45 new king's spells have Blender-rendered casts, hits, cells and icons now; a hand-painted emblem would replace each icon. The King page's tree band, node frames, king's plate, king card and group crests (plain stand-ins now) |
| 3 | **Cutscene paintings, the rest** (CINE-PAINTED 47 to 55) | 9 | [cine-painted, Priority 3](notes/cine-painted-art-prompts.md) | `art/cine-painted` | The remaining lands and the elite Gorrak |
| 3 | **Trait perks' summons** | 3 sheets | [trait-perks](notes/trait-perks-art-prompts.md) | `art/trait-perks` | The sentry turret, the ghost ship and the crown mark the trait perks raise (stand-ins today) |
| 3 | **Battlefield traps and life** (LAND-IDENTITY) | 3 sheets | [land-identity](notes/land-identity-art-prompts.md) | `art/land-identity` | Traps and hazards, the field's creatures, the lands' set pieces (stand-ins today) |
| 3 | **Nemesis temperaments** | 1 sheet | [nemesis-depth](notes/nemesis-depth-art-prompts.md) | `art/nemesis-depth` | The eight temperaments' icons |
| 3 | **Ground fire loop** | 1 | [battle-feel](notes/battle-feel-art-prompts.md) | `art/battle-feel` | Burning ground in fights |
| 3 | **Ilyra's guardian** | 1 | [ilyra](notes/ilyra-art-prompts.md) | `art/ilyra` | Ilyra's summoned guardian |
| 3 | **Stone golem** | 1 | [licence-replace](notes/licence-replace-art-prompts.md) | `art/licence-replace` | A foe sprite whose pack licence is unconfirmed |
| 3 | **Sort and filter buttons** | 4 | [heroes-filter](notes/heroes-filter-art-prompts.md) | `art/heroes-filter` | The painted Sort, Filter and pack-tab buttons |
| 3 | **The king's banner on the bar** (PL1) | 1 strip | [party-line](notes/party-line-art-prompts.md) | `art/party-line` | The banner the party lines up behind on the War Council (the castle's still banner stands in) |
| 3 | **Merge flair: fire and dark flame** (MERGE-FLAIR) | 2 strips | [merge flair, below](#merge-flair-fire-and-dark-flame-merge-flair) | `art/merge-flair` | The ring of fire a dragon's merge throws up and the dark flame round a dark hero's (Blender's spiky cones stand in) |

### Coming (being written tonight; their prompts land on `main` with their builds)

| Request | Where its prompts will be | What it is for |
| --- | --- | --- |
| Keep map fallback | `notes/keep-map-art-prompts.md` | Only if the Blender-rendered castle does not work out |

## Merge flair: fire and dark flame (MERGE-FLAIR)

Every merge plays a short reaction by the hero's kind (`src/mergeFlairRules.ts`, `docs/notes/thumb-hud.md`); its effect strips are
rendered in Blender (`tools/blender-fx/merge/merge.py`, packed into `src/art/fx/merge/atlas.png`). Seventeen of the nineteen read well;
two do not: the dragons' ring of fire and the dark heroes' flame are hard cones in Blender. Paint these two; a builder swaps them into
the atlas. References: `src/art/fx/merge/atlas.png` (the strips as they are: one row each, `flame` is row 17, `shadow` row 19, 96 px
cells; see `atlas.json`), `docs/samples/thumb-hud/flair-dragon.png` and `flair-dark.png` (how they play on the board), and the aura
atlas `src/art/fx/aura/atlas.png` for the soft, glowing finish the effects share.

```
Repository hpatter9/legends-of-the-fall, branch art/merge-flair. Save as art-source/merge-flair/flame.png.
A horizontal strip of 10 animation frames, each 192 x 192 px (the whole image 1920 x 192), on a fully transparent background.
A ring of fire bursting up round a small hero's feet (the hero is not drawn): seen a little from above, the ring lies flat as an ellipse
about 110 px wide at the bottom of each frame (its centre 154 px down), tongues of flame licking up from it, orange-gold at the roots
and white-yellow at the tips, rising to about 90 px high by frame 4 and falling back, thin embers drifting up; frame 1 a small flicker,
frame 10 a faint glowing ring. Soft-edged glowing flame (not cones, not cartoon spikes), as a painted fire effect in a dark gothic
fantasy game: rich colour, clean silhouette, no text, no logo, no watermark, original work. Match the soft glow of the effects in
src/art/fx/aura/atlas.png.
```

```
Repository hpatter9/legends-of-the-fall, branch art/merge-flair. Save as art-source/merge-flair/shadow.png.
A horizontal strip of 10 animation frames, each 192 x 192 px (the whole image 1920 x 192), on a fully transparent background.
Dark flame rising round a small hero standing at the middle (the hero is not drawn; leave a clear upright gap about 50 px wide and
100 px tall above the point 154 px down): wisps of deep violet and black fire curling up on both sides and behind, edged with a thin
magenta-violet glow, from a dark pool of light on the ground; rising to about 120 px by frame 5, thinning to drifting smoke by frame 10.
Soft-edged, smoky and alive (not cones or spikes), as a painted effect in a dark gothic fantasy game: rich colour, clean silhouette,
no text, no logo, no watermark, original work. Match the soft glow of the effects in src/art/fx/aura/atlas.png.
```

## Done (kept for reference, nothing to paint)

Earlier prompt files whose art has all landed: army war room, the assault holds, battle polish, the Bloodtusk structures, the castle tab,
the royal hall, cosmetics, crown terraces, expansion 2, the living screens, Inti and Minh, the pause medallion, quest complete, the release
audit, relics, the rune bench, the shattered crown, the twenty heroes, the Weekly Trial, the store screens and icon. The castle remake and
the Bloodtusk weathering prompts are retired (the castle tab becomes the Keep map; the Assault was withdrawn).

## Adding a request (for builders)

When a change needs art that the packs and `src/art/` don't have:

1. Write the prompts in `docs/notes/<topic>-art-prompts.md` as CLAUDE.md says (one fenced prompt per image or sheet: the repo, the
   `art/<topic>` branch, the file under `art-source/`, the canvas size, a transparent background, the game's style, and a line naming
   the reference files in the repo to look at).
2. Add one row to **The list** above: priority (1 = a player sees it all the time or a stand-in looks bad; 2 = often; 3 = rarely), the
   request's name, the image count, a link to the prompts, the branch, and one line on what it is for.
3. Use a plain stand-in in the game until the art lands, and say so in your note.
4. When the art is merged and wired in, move the row to **Done**.
