# CASTLE-GATES: art prompts

CASTLE-GATES (`docs/notes/castle-gates.md`) adds three buildings that open a feature: the **Summoning Sanctum** (a fixed spot west of the
keep, the Hall of Heroes' twin), the **Hall of Heroes** (now raised by the player) and the **Eidolon Shrine** (a plot).

**Until the art lands, the game shows stand-ins:**

- **On the Castle map:**
  - the Sanctum wears the Library's render;
  - the Shrine wears the Chapel's;
  - the Hall of Heroes keeps its own render.
- **At the head of each building's card:**
  - the Sanctum shows the Library's painting;
  - the Shrine shows the Chapel's;
  - the Hall shows the Hall of Legends' (`ART_STAND_IN` in `src/sim/keepMap.ts`, `lookPicture` in `src/castle.ts`).

**Two kinds of art are needed:**

1. **The cards' paintings (ChatGPT):** three building paintings like the other buildings' (`src/art/castle/` and `ui/castle/<name>.webp`,
   384 x 342 when cut), in one sheet. The prompt is below.
2. **The map's pieces (Blender, not ChatGPT):** the Castle map is rendered in Blender from code (`tools/keep-map/blender/build.py`, the
   gothic kit, KEEP-MAP 2 and 3). The Sanctum's and the Shrine's pieces (`b-sanctum-0`, `b-shrine-0`, by day and at dusk) are built
   there by a builder, from the kit, to match these paintings once they land. No prompt is needed for them.

## The prompt (one sheet, three buildings)

```text
Repo hpatter9/legends-of-the-fall, branch art/castle-gates. Paint ONE sheet of three castle buildings for Legends of the Last Keep, a dark gothic fantasy auto-battler played as an upright phone web app. Save it as art-source/castle-gates/gate-buildings.png: one RGBA PNG, exactly 1536 x 512 px, a fully transparent background, three cells of 512 x 512 px side by side, touching, with no gutter; each building stands centred in its cell, its foot on a line 470 px down the cell, about 400 px wide at most, drawn in the same three-quarter view from slightly above as the other buildings. Cell 1, the SUMMONING SANCTUM: a tall gothic temple of pale stone with a great rose window of green and gold stained glass, a stair up to bronze doors, braziers of green flame either side, a gilded dome or spire; it is where summoning stones call new heroes. Cell 2, the HALL OF HEROES: a broad hall of warm stone with tall arched windows, banners of many colours hanging along its front (one for each hero), heroic statues either side of its doors, a slate roof with gilded ridges. Cell 3, the EIDOLON SHRINE: a circular shrine of dark stone ringed by six tall standing stones, each crowned with a small flame of its own colour (orange fire, pale blue ice, brown-green stone, violet lightning, gold light, deep purple shadow), a great war horn hung on a carved stand at its heart, faint mist at its foot. REFERENCES (open these files in the repository and match them): the other buildings' paintings in src/art/castle/ (the Chapel, the Library, the Hall of Legends, the Treasury: their view, size on the canvas, light from the upper left, gilded trim and line), the Summoning Sanctum's hall as the Recruit page paints it (docs/samples/castle-gates/06-recruit-open-393.jpg) for the Sanctum's green and gold, and src/art/keep-map/heroes-hall.webp for the Hall of Heroes as it stands on the Castle map now. STYLE: dark gothic fantasy, hand-painted, gilded brass and gold trim, rich colour, clean silhouettes on the clear background, no ground plane beyond a little stone at each building's foot, no people, no text, no logos, no watermark. Original work.
```

## When it lands

A builder cuts the sheet into `src/art/castle/` (`sanctum.webp`, `heroHall.webp`, `shrine.webp`, as `tools/castle-remake/cut.py` cuts
the others), lists them among the castle's paintings, and drops their stand-ins from `ART_STAND_IN` for the cards. The Blender pieces
for the map follow.
