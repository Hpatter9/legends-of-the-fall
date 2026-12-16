# Art needed (the one list for ChatGPT)

This is the single place that lists every piece of art the game is still waiting for. The owner points ChatGPT (or Codex) at this file:
read it top to bottom, open each request's prompt and its references, paint, and open a pull request. Builders add new requests here
(see "Adding a request" at the end) and remove them once the art is wired in.

## How to work through this list (for ChatGPT / Codex)

1. Work in the repository `hpatter9/legends-of-the-fall`, from `main`.
2. Take the requests **in the order of the Priority column** (1 first). Within a request, do every image it lists.
3. For each image: copy its prompt from **The prompts** below (every open prompt is in this file, in full), attach or look at the **references** named there (they are files in this
   repository: open them), and paint exactly the canvas size, transparency and file name the prompt asks for.
4. Save each image under the `art-source/...` path the prompt names. Use **one branch per request** (the branch named in the table) and
   **one pull request per branch** ("Art: <request>"); add images to it in batches if you like. Change no other file.
5. The style is always the game's: dark gothic fantasy, hand-painted, gilded brass and gold trim, rich colour, clean silhouettes, no text,
   no logos, no watermark, original work. Match the reference pictures.
6. Never draw over or replace a file in `src/`; a builder wires the art in after the pull request is merged.

## The list

| Priority | Request | Images | Prompts (open these) | Branch | What it is for |
| --- | --- | --- | --- | --- | --- |
| 1 | The Boon pick (LONG-ROAD 5) | 4 | [long-road-5-art-prompts.md](notes/long-road-5-art-prompts.md) | `art/long-road-5` | The Long Road's mid-boss Boon pick as a full-screen moment: two card frames (an Eidolon's hoard, a Storied Boon), the king's seal the chosen card is swept into, and the screen's backdrop (drawn in the stylesheet until then) |
| 2 | KING-FIRST's 45 royal spells, painted | 8 sheets | [painted-magic-art-prompts.md](notes/painted-magic-art-prompts.md#king-firsts-45-royal-spells-painted-magic-merge-docsnotespainted-magic-mergemd) | `art/painted-magic-kf` | The king's newer spells in the painted battle style of the first 35 (PR #904): one sheet a school, cut by `tools/painted-battle/pack-magic.mjs` |

Every other request has landed and is wired in (the last, PR #900, the Long Road's eight, by LONG-ROAD-ART). New rows go above. The kings' floating discs are made in Blender (the owner's call), not painted.

## The prompts (copy these)

Every open request's prompts, in full, in the list's order. Each fenced block is one image: paste it to ChatGPT as it is, with the reference
files it names attached. (The builders' notes keep the same prompts with their reasoning.)

### The Boon pick (`art/long-road-5`, files under `art-source/long-road/`; reasoning in `docs/notes/long-road-5-art-prompts.md`)

**1. A Boon card's frame, an Eidolon's hoard**

```
Paint an empty card frame for Legends of the Last Keep (hpatter9/legends-of-the-fall, branch art/long-road-5), for a Boon from an
Eidolon's hoard: a tall playing-card frame of dark aged bronze with fine engraved filigree, a narrow inner bevel, small rivets at the
four corners and a faint violet-silver sheen along the edges (the card is tinted to each Eidolon's colour in the game, so keep the metal
fairly neutral). The middle is fully transparent: only the frame is painted, about 28 px thick on every side, with the corners ornate and
the long edges plain enough to stretch. Look at src/art/ui/page.png and docs/samples/road-boons/pick-393.jpg for the game's look. Output
art-source/long-road/boon-frame-eidolon.png, 256 x 384, transparent background. Hand-painted, crisp edges, no text.
```

**2. A Boon card's frame, a Storied Boon**

```
Paint an empty card frame for Legends of the Last Keep (hpatter9/legends-of-the-fall, branch art/long-road-5), for a Storied Boon, the
rarest kind: the same shape and thickness as a hoard's frame (a tall playing card, about 28 px of frame on every side, the middle fully
transparent), but in bright polished gold with raised laurel and crown ornament at the corners, small set gems (one ruby at the top, one
sapphire at the foot) and a warm glow at its edges, so it stands out beside the bronze ones at a glance. The long edges plain enough to
stretch. Look at src/art/relics/stormRing.webp and src/art/relics/voidLens.webp for the gold and gems. Output
art-source/long-road/boon-frame-storied.png, 256 x 384, transparent background. Hand-painted, crisp edges, no text.
```

**3. The king's seal**

```
Paint the king's seal for Legends of the Last Keep (hpatter9/legends-of-the-fall, branch art/long-road-5): a round wax seal of deep
crimson red, its edge pooled and uneven as poured wax is, pressed with the keep's crest (a crowned shield with crossed swords, as in
src/art/ui/battle-crest.png) in relief, a little gold leaf caught in the wax, lit warmly from the top left with a soft shadow under it. Seen
straight on. The chosen Boon is swept into it, so it reads as the king's own mark. Output art-source/long-road/king-seal.png, 256 x 256,
transparent background outside the seal. Hand-painted, crisp edges, no text.
```

**4. The Boon pick's backdrop**

```
Paint a tall backdrop for the Boon pick in Legends of the Last Keep (hpatter9/legends-of-the-fall, branch art/long-road-5), a full
phone screen held upright: a dark war tent at night after a battle, seen from inside, a heavy table in the lower half lit by a single
lantern, spoils and a velvet cloth laid on it, banners and shadow above, the middle third left dim and empty so three cards and their words
read clearly over it. Deep browns, crimson and gold, low contrast in the middle. Output art-source/long-road/boon-backdrop.png, 1024 x
1792, opaque. Hand-painted, no text.
```

**KING-FIRST's 45 royal spells, painted** (eight sheets, one a school; references: `src/art/fx/painted-magic.webp`, `src/art/fx/painted-fields.webp`, `art-source/battle-effects/storm.png`).

#### Steel (the Iron Stag): Shield Bash, Spear Throw, Pike Wall, Iron Skin, Unbroken

```text
Legends of the Last Keep, hpatter9/legends-of-the-fall, art/painted-magic-kf. Deliver art-source/battle-effects/kf-iron-stag.png at 1536 × 1920 (5 rows of 4 square cells, each 384 × 384).
A high-end original hand-painted fantasy game VFX sprite atlas for the Steel (the Iron Stag) school of the king's royal spells. EXACTLY 20 separate illustrations, 4 equal columns by 5 equal rows, seamless TRANSPARENT background. 5 different animated effects, one per row, read left to right. No borders or lines, NO labels, NO text, no characters, objects, scenery or UI. Equal spacing. Each sprite is completely inside its square cell with a 7% clear inset, centred horizontally, consistent ground at 87% of cell height (a row that moves sideways or down keeps its own path inside each cell). Bold graphic silhouettes detailed with dry-brush painterly texture, rich dark coloured outer edges framing tiny bright white-hot cores and tapered spark trails, readable at 64px. No hazy outer glow, no soft airbrush, no diffuse fog. Animation keyframes show a progression from ignition, to dramatic maximum, to energetic break-up, to fading remnants. All cells used. The school's colours: cold steel grey, polished silver highlights, deep blue-black shadow, brass rivets and sparks of white. Match the look of the reference sheets in the repository: src/art/fx/painted-magic.webp, src/art/fx/painted-fields.webp and art-source/battle-effects/storm.png.
Row 1: SHIELD BASH. Four stages: a heavy round steel shield-shaped shockwave strikes from the left: a small bright clang spark, then a full crescent of white-steel impact with a star-shaped flash and flying rivets, then the crescent cracking into silver shards, then a few spinning brass flecks low by the ground. Row 2: SPEAR THROW. Four stages: a single long steel spear flying left to right with a pale wind streak behind it: first the spear blurred as it is thrown, then the spear sharp and level with its streak, then the spear point striking with a white star, then broken wooden haft pieces and a puff of grey dust. Row 3: PIKE WALL. Four stages: a short wall of iron-tipped pikes rising out of the ground, seen side-on and three pikes wide: points just breaking the earth with dust, pikes half up, the full bristling wall with a gleam on every point, then pikes sinking back with clods of earth. Row 4: IRON SKIN. Four stages: a protective sheen of interlocking steel scales, an EMPTY CENTRE for a character: a ring of silver scales forming at the feet, the scale-shell rising to full height with a bright edge, the shell holding with cold blue glints, then the scales flaking away as grey motes. Row 5: UNBROKEN. Four stages: a defiant upright banner of light with an anvil-shaped steel crest, an EMPTY CENTRE for a character: a small spark of white at the feet, a tall column of silver-blue light with an anvil crest and riveted edge, the column pulsing with a brass halo, then thin silver threads fading upward.
```

#### Fire (the Ash Empress): Ember, Hearthfire, Cinders, Flame Leap, Phoenix Ash, Inferno, Heat Haze

```text
Legends of the Last Keep, hpatter9/legends-of-the-fall, art/painted-magic-kf. Deliver art-source/battle-effects/kf-ash-empress.png at 1536 × 2688 (7 rows of 4 square cells, each 384 × 384).
A high-end original hand-painted fantasy game VFX sprite atlas for the Fire (the Ash Empress) school of the king's royal spells. EXACTLY 28 separate illustrations, 4 equal columns by 7 equal rows, seamless TRANSPARENT background. 7 different animated effects, one per row, read left to right. No borders or lines, NO labels, NO text, no characters, objects, scenery or UI. Equal spacing. Each sprite is completely inside its square cell with a 7% clear inset, centred horizontally, consistent ground at 87% of cell height (a row that moves sideways or down keeps its own path inside each cell). Bold graphic silhouettes detailed with dry-brush painterly texture, rich dark coloured outer edges framing tiny bright white-hot cores and tapered spark trails, readable at 64px. No hazy outer glow, no soft airbrush, no diffuse fog. Animation keyframes show a progression from ignition, to dramatic maximum, to energetic break-up, to fading remnants. All cells used. The school's colours: deep crimson, molten orange, white-gold cores, charcoal-black edges and grey ash. Match the look of the reference sheets in the repository: src/art/fx/painted-magic.webp, src/art/fx/painted-fields.webp and art-source/battle-effects/storm.png.
Row 1: EMBER. Four stages: a compact firebolt: a small spark igniting, a tight comet of white-gold flame with a short crimson tail, the bolt bursting into a cup of flame on the ground, then a few glowing embers and a curl of ash. Row 2: HEARTHFIRE. Four stages: a warm healing hearth-flame, an EMPTY CENTRE for a character: a ring of low golden flames at the feet, the flames rising softly with amber light and floating sparks, a gentle full glow with small heart-shaped embers, then the ring sinking to a soft orange glow. Row 3: CINDERS. Four stages: a cone of blown sparks spreading upward to the right: a tight spray of red sparks at the base, a wide fan of orange cinders with white-hot specks, the fan scattering into drifting glowing ash, then a few last cinders fading. Row 4: FLAME LEAP. Four stages: a ring of fire where a hero lands, seen side-on: a small flare at the centre, a full ring of tall flame erupting outward from the landing with a white-gold core, the ring collapsing into curling flame tongues, then scorched embers on the ground. Row 5: PHOENIX ASH. Four stages: a small phoenix of flame rising from a pile of ash, an EMPTY CENTRE for a character: glowing ash with a single spark, a fiery bird with spread wings of orange and crimson lifting upward, the bird bursting into a shower of golden feathers of flame, then drifting gold feathers and smoke. Row 6: INFERNO. Four stages: a great eruption from cracked ground: glowing cracks splitting the earth, a towering wall of fire with a molten white core and black smoke edges, the eruption breaking into flying lava drops and flame, then smouldering ground with thin smoke. Row 7: HEAT HAZE. Four stages: a shimmering shroud of heat, an EMPTY CENTRE for a character: wavy orange ripples rising at the feet, a tall shimmering column of rippling amber air with pale gold edges, the ripples distorting and spiralling, then a few faint heat wisps.
```

#### Sun (the Sun Viper): Sunspark, Viper Strike, Radiance, Dawn

```text
Legends of the Last Keep, hpatter9/legends-of-the-fall, art/painted-magic-kf. Deliver art-source/battle-effects/kf-sun-viper.png at 1536 × 1536 (4 rows of 4 square cells, each 384 × 384).
A high-end original hand-painted fantasy game VFX sprite atlas for the Sun (the Sun Viper) school of the king's royal spells. EXACTLY 16 separate illustrations, 4 equal columns by 4 equal rows, seamless TRANSPARENT background. 4 different animated effects, one per row, read left to right. No borders or lines, NO labels, NO text, no characters, objects, scenery or UI. Equal spacing. Each sprite is completely inside its square cell with a 7% clear inset, centred horizontally, consistent ground at 87% of cell height (a row that moves sideways or down keeps its own path inside each cell). Bold graphic silhouettes detailed with dry-brush painterly texture, rich dark coloured outer edges framing tiny bright white-hot cores and tapered spark trails, readable at 64px. No hazy outer glow, no soft airbrush, no diffuse fog. Animation keyframes show a progression from ignition, to dramatic maximum, to energetic break-up, to fading remnants. All cells used. The school's colours: gold and ivory light, amber, warm white cores and emerald-green venom accents. Match the look of the reference sheets in the repository: src/art/fx/painted-magic.webp, src/art/fx/painted-fields.webp and art-source/battle-effects/storm.png.
Row 1: SUNSPARK. Four stages: a falling mote of sunlight: a tiny four-pointed star high up, the star diving with a short golden trail, a bright starburst on the ground with ivory rays, then scattered gold motes. Row 2: VIPER STRIKE. Four stages: a striking serpent of light: a coiled golden snake shape glowing on the ground, the serpent lunging upward with fangs of white light and green venom drops, the strike splashing into emerald venom and gold sparks, then a few green drops and gold flecks. Row 3: RADIANCE. Four stages: a gentle healing radiance, an EMPTY CENTRE for a character: soft golden rays opening at the feet, a tall halo of ivory light with warm amber rays, the halo shimmering with drifting gold petals of light, then fading sparkles rising. Row 4: DAWN. Four stages: a sunrise of resurrection: a thin line of gold on the horizon at the ground, a great half sun rising with long ivory rays fanning upward, the rays breaking into golden birds of light flying up, then fading warm motes.
```

#### Ice (the Frost Witch): Ice Shard, Frost Armour, Hail, Mending Frost, Glacier, Absolute Zero

```text
Legends of the Last Keep, hpatter9/legends-of-the-fall, art/painted-magic-kf. Deliver art-source/battle-effects/kf-frost-witch.png at 1536 × 2304 (6 rows of 4 square cells, each 384 × 384).
A high-end original hand-painted fantasy game VFX sprite atlas for the Ice (the Frost Witch) school of the king's royal spells. EXACTLY 24 separate illustrations, 4 equal columns by 6 equal rows, seamless TRANSPARENT background. 6 different animated effects, one per row, read left to right. No borders or lines, NO labels, NO text, no characters, objects, scenery or UI. Equal spacing. Each sprite is completely inside its square cell with a 7% clear inset, centred horizontally, consistent ground at 87% of cell height (a row that moves sideways or down keeps its own path inside each cell). Bold graphic silhouettes detailed with dry-brush painterly texture, rich dark coloured outer edges framing tiny bright white-hot cores and tapered spark trails, readable at 64px. No hazy outer glow, no soft airbrush, no diffuse fog. Animation keyframes show a progression from ignition, to dramatic maximum, to energetic break-up, to fading remnants. All cells used. The school's colours: pale turquoise, icy white, deep navy edges and diamond glints. Match the look of the reference sheets in the repository: src/art/fx/painted-magic.webp, src/art/fx/painted-fields.webp and art-source/battle-effects/storm.png.
Row 1: ICE SHARD. Four stages: a single flying shard of ice: a small frost spark, a long sharp crystal shard with a white edge in flight, the shard shattering on the ground into a star of ice splinters, then tiny diamond flecks. Row 2: FROST ARMOUR. Four stages: a shell of ice armour, an EMPTY CENTRE for a character: frost spreading on the ground, tall translucent ice plates forming a shell with white cutting edges, the shell gleaming with a cold blue glint, then plates cracking and falling as ice flakes. Row 3: HAIL. Four stages: a shower of hailstones from above over a wide area: a few hailstones falling, a dense shower of white hailstones with short streaks, the stones bouncing and shattering into ice chips on the ground, then scattered melting chips. Row 4: MENDING FROST. Four stages: a healing frost bloom, an EMPTY CENTRE for a character: a snowflake glyph glowing at the feet, soft turquoise frost flowers rising round the figure, the flowers releasing a gentle drift of glowing snow, then a few snowflakes fading. Row 5: GLACIER. Four stages: a sheet of glacier ice sweeping sideways along the ground from left to right: thin frost lines, a long low ridge of jagged turquoise ice, the ridge at full height with white crests and mist, then the ice crumbling into slush and glints. Row 6: ABSOLUTE ZERO. Four stages: a deep freeze from the sky: a cold white star overhead, a falling column of pale blue frost light with crystals, a great frost-burst on the ground with radiating ice spikes, then a hanging veil of frozen mist and diamonds.
```

#### Storm (the Storm Corsair): Spark, Squall, Static, Sea Spray, Ball Lightning, Eye of the Storm

```text
Legends of the Last Keep, hpatter9/legends-of-the-fall, art/painted-magic-kf. Deliver art-source/battle-effects/kf-storm-corsair.png at 1536 × 2304 (6 rows of 4 square cells, each 384 × 384).
A high-end original hand-painted fantasy game VFX sprite atlas for the Storm (the Storm Corsair) school of the king's royal spells. EXACTLY 24 separate illustrations, 4 equal columns by 6 equal rows, seamless TRANSPARENT background. 6 different animated effects, one per row, read left to right. No borders or lines, NO labels, NO text, no characters, objects, scenery or UI. Equal spacing. Each sprite is completely inside its square cell with a 7% clear inset, centred horizontally, consistent ground at 87% of cell height (a row that moves sideways or down keeps its own path inside each cell). Bold graphic silhouettes detailed with dry-brush painterly texture, rich dark coloured outer edges framing tiny bright white-hot cores and tapered spark trails, readable at 64px. No hazy outer glow, no soft airbrush, no diffuse fog. Animation keyframes show a progression from ignition, to dramatic maximum, to energetic break-up, to fading remnants. All cells used. The school's colours: electric sapphire, sea-green, white-blue cores, indigo edges and spray. Match the look of the reference sheets in the repository: src/art/fx/painted-magic.webp, src/art/fx/painted-fields.webp and art-source/battle-effects/storm.png.
Row 1: SPARK. Four stages: a small jumping spark: a blue-white point, a crackling zigzag spark leaping down to the ground, a bright star of fine filaments at the contact, then tiny blue forks fading. Row 2: SQUALL. Four stages: a healing rain squall over a wide area: a small dark-blue cloud, the cloud raining soft silver-blue drops with a sea-green glow, the rain splashing in gentle rings on the ground, then a few last drops and mist. Row 3: STATIC. Four stages: a cross-shaped crackle of static along the ground: a spark at the centre, four zigzag arms of static running out in a plus shape, the arms branching and flickering, then fading blue threads. Row 4: SEA SPRAY. Four stages: a protective wave of sea spray, an EMPTY CENTRE for a character: a curl of sea-green water at the feet, a tall wave arching round with white foam and a shimmering shield edge, the wave breaking into spray and droplets, then mist and foam flecks. Row 5: BALL LIGHTNING. Four stages: a rolling ball of lightning moving downward: a crackling small orb, a large bright orb of blue-white energy with arcs whipping round it and a trail, the orb bursting into a web of arcs, then scattered sparks. Row 6: EYE OF THE STORM. Four stages: a lightning strike from a small storm eye above: a tiny swirling indigo cloud eye, a jagged white-blue bolt from the eye to the ground with a burst at its foot, the bolt branching and fading into after-images, then wisps of cloud and sparks.
```

#### Thorns (the Rose Duchess): Thorn Dart, Rosewater, Briar Lash, Thorn Mantle, Wilt, The Garden's Due

```text
Legends of the Last Keep, hpatter9/legends-of-the-fall, art/painted-magic-kf. Deliver art-source/battle-effects/kf-rose-duchess.png at 1536 × 2304 (6 rows of 4 square cells, each 384 × 384).
A high-end original hand-painted fantasy game VFX sprite atlas for the Thorns (the Rose Duchess) school of the king's royal spells. EXACTLY 24 separate illustrations, 4 equal columns by 6 equal rows, seamless TRANSPARENT background. 6 different animated effects, one per row, read left to right. No borders or lines, NO labels, NO text, no characters, objects, scenery or UI. Equal spacing. Each sprite is completely inside its square cell with a 7% clear inset, centred horizontally, consistent ground at 87% of cell height (a row that moves sideways or down keeps its own path inside each cell). Bold graphic silhouettes detailed with dry-brush painterly texture, rich dark coloured outer edges framing tiny bright white-hot cores and tapered spark trails, readable at 64px. No hazy outer glow, no soft airbrush, no diffuse fog. Animation keyframes show a progression from ignition, to dramatic maximum, to energetic break-up, to fading remnants. All cells used. The school's colours: deep crimson rose, dark thorny green, gold pollen and violet shadow. Match the look of the reference sheets in the repository: src/art/fx/painted-magic.webp, src/art/fx/painted-fields.webp and art-source/battle-effects/storm.png.
Row 1: THORN DART. Four stages: a flying thorn dart: a small green sparkle, a long sharp curved thorn flying with a red-tipped point and a short leaf trail, the dart striking with a burst of green poison and red petals, then a few falling petals. Row 2: ROSEWATER. Four stages: a healing spring of rosewater, an EMPTY CENTRE for a character: a ring of pink water at the feet, a fountain of rose-pink water with floating petals rising round the figure, the fountain shimmering with gold pollen, then petals drifting down. Row 3: BRIAR LASH. Four stages: a lash of thorny briars along the ground from left to right: a sprouting tendril, a long whipping briar with sharp thorns and dark leaves cracking across, the briar curling back with flying leaves, then a few thorns and leaves on the ground. Row 4: THORN MANTLE. Four stages: a protective mantle of thorny vines, an EMPTY CENTRE for a character: vines sprouting at the feet, a tall woven shell of thorny vines with crimson roses blooming, the shell glowing with gold pollen, then the vines withering into falling leaves. Row 5: WILT. Four stages: a wave of withering in a diamond shape on the ground: dark violet cracks spreading, a ring of shrivelled black thorns and grey dust rising, petals turning to ash and blowing outward, then faint grey ash. Row 6: THE GARDEN'S DUE. Four stages: a giant rose blooming then snapping shut on its prey: a tight crimson bud rising from the ground, a huge open rose with gleaming thorns and gold light at its heart, the petals snapping closed with a burst of thorns, then scattered petals and thorns.
```

#### Stars (the Moon Oracle): Moonbeam, Falling Star, Gravity Well, Comet, Time Slip, Eclipse

```text
Legends of the Last Keep, hpatter9/legends-of-the-fall, art/painted-magic-kf. Deliver art-source/battle-effects/kf-moon-oracle.png at 1536 × 2304 (6 rows of 4 square cells, each 384 × 384).
A high-end original hand-painted fantasy game VFX sprite atlas for the Stars (the Moon Oracle) school of the king's royal spells. EXACTLY 24 separate illustrations, 4 equal columns by 6 equal rows, seamless TRANSPARENT background. 6 different animated effects, one per row, read left to right. No borders or lines, NO labels, NO text, no characters, objects, scenery or UI. Equal spacing. Each sprite is completely inside its square cell with a 7% clear inset, centred horizontally, consistent ground at 87% of cell height (a row that moves sideways or down keeps its own path inside each cell). Bold graphic silhouettes detailed with dry-brush painterly texture, rich dark coloured outer edges framing tiny bright white-hot cores and tapered spark trails, readable at 64px. No hazy outer glow, no soft airbrush, no diffuse fog. Animation keyframes show a progression from ignition, to dramatic maximum, to energetic break-up, to fading remnants. All cells used. The school's colours: deep indigo night, silver moonlight, pale violet, starlight white and soft cyan. Match the look of the reference sheets in the repository: src/art/fx/painted-magic.webp, src/art/fx/painted-fields.webp and art-source/battle-effects/storm.png.
Row 1: MOONBEAM. Four stages: a slender beam of moonlight from above: a crescent moon spark overhead, a narrow silver beam falling to the ground with a pale violet edge, a moon-shaped impact flare with star flecks, then silver motes. Row 2: FALLING STAR. Four stages: a small falling star landing: a twinkling star high up, the star streaking down with a long silver-cyan trail, a cross-shaped starburst on the ground, then tiny stars scattering. Row 3: GRAVITY WELL. Four stages: a swirling well of gravity on the ground: a small dark point, a spiralling indigo vortex with silver streaks pulled inward and floating debris, the vortex collapsing into a bright point, then a faint ring ripple. Row 4: COMET. Four stages: a comet crossing sideways from left to right: a bright head appearing, a blazing comet with a long silver-violet tail streaking across, the comet passing with sparkling debris, then a fading trail of stardust. Row 5: TIME SLIP. Four stages: a clockwork ripple of time, an EMPTY CENTRE for a character: a small silver clock-face glyph at the feet, a ring of glowing roman-numeral runes turning round the figure, the ring spinning faster with streaks of cyan light, then fading rune sparks. Row 6: ECLIPSE. Four stages: a dark eclipse overhead: a black disc beginning to cover a silver moon, a full eclipse with a blazing violet-white corona and dark rays reaching down, the corona flaring and dimming, then a faint ring of light in the dark.
```

#### Death (the Gilded Necromancer): Grave Bolt, Bone Spear, Death Mark, Corpse Burst, Army of the Dead

```text
Legends of the Last Keep, hpatter9/legends-of-the-fall, art/painted-magic-kf. Deliver art-source/battle-effects/kf-gilded-necromancer.png at 1536 × 1920 (5 rows of 4 square cells, each 384 × 384).
A high-end original hand-painted fantasy game VFX sprite atlas for the Death (the Gilded Necromancer) school of the king's royal spells. EXACTLY 20 separate illustrations, 4 equal columns by 5 equal rows, seamless TRANSPARENT background. 5 different animated effects, one per row, read left to right. No borders or lines, NO labels, NO text, no characters, objects, scenery or UI. Equal spacing. Each sprite is completely inside its square cell with a 7% clear inset, centred horizontally, consistent ground at 87% of cell height (a row that moves sideways or down keeps its own path inside each cell). Bold graphic silhouettes detailed with dry-brush painterly texture, rich dark coloured outer edges framing tiny bright white-hot cores and tapered spark trails, readable at 64px. No hazy outer glow, no soft airbrush, no diffuse fog. Animation keyframes show a progression from ignition, to dramatic maximum, to energetic break-up, to fading remnants. All cells used. The school's colours: bone ivory, sickly green soul-fire, black and gold, deep violet shadow. Match the look of the reference sheets in the repository: src/art/fx/painted-magic.webp, src/art/fx/painted-fields.webp and art-source/battle-effects/storm.png.
Row 1: GRAVE BOLT. Four stages: a bolt of grave magic: a small green soul-spark, a skull-headed bolt of green fire with a black-gold trail, the bolt bursting into green flame with a faint skull face, then wisps of green smoke. Row 2: BONE SPEAR. Four stages: a spear of bone erupting along the ground downward: bone splinters breaking the earth, a long jagged spear of ivory bone thrusting through with gold rings and green fire, the spear cracking apart, then bone chips and dust. Row 3: DEATH MARK. Four stages: a cursed death mark over a foe: a small gold sigil glowing, a large hovering skull sigil of gold and green fire, the sigil slamming down as a burst of black and green flame, then a faint glowing rune on the ground. Row 4: CORPSE BURST. Four stages: a corpse bursting in green soul-fire: a crack of green light on the ground, an explosion of green flame with bone fragments and black smoke, the burst spreading as rings of sickly fire, then smouldering green embers and bones. Row 5: ARMY OF THE DEAD. Four stages: wraiths rising from the ground: a green rune circle opening, a ghostly hooded wraith of green-white smoke rising from the circle with gold eyes, the wraith fully risen with trailing tatters, then the circle closing in green sparks.
```


## Done (kept for reference, nothing to paint)

**The Long Road's eight (PR #900), wired in (LONG-ROAD-ART, `docs/notes/long-road-art.md`):** the signpost on the Battle Overlook and on
the road's way to start from a waystone; the road map's parchment scroll, its waystones unreached and reached and its three stage pins; the
four waystone medals and the road's achievement medal; the waystone's moment over its card; Gravesong's glow behind its relic. The prompts
stay in `docs/notes/long-road-art-prompts.md`.

**The Gloaming Dealer, the achievement medals, the castle gates' three buildings, the opening backdrop, the summoning's dais and the White
Werewolf's sheet (PR #884, #883, #882, #869), wired in (ART-WIRE-7, `docs/notes/art-wire-7b.md`):** the Dealer at Hester's stall; eight
themed medals, one for each achievement; the Summoning Sanctum, the Hall of Heroes and the Eidolon Shrine on their cards and on the Castle
map; the backdrop behind the title card, the king pick and the starter pick; the dais under the new hero on the summoning's reveal; the
White Werewolf at twice the density on the board (its third try, passed by `tools/foe-hires/check.py`). The prompts stay in the notes.

**The kept relics, the Burning Boons, the relic pieces, the last calm idles and the last rear strip (PR #862, #873, #863, #872, #871), wired in
(ART-WIRE-6b, `docs/notes/art-wire-6b.md`):** the 17 kept relics' icons with their glow layers (no stand-in left; the glow breathes behind
each), the Hall's Bellows and the Fire Warden's Bucket, the Reliquary's painting (its building card), the Relic Altar (its card's head) and
the Unique frame's painted base; Ayame's and Edmund's calm idles (off the calmed list); the awakened Demon Swordsman's rear attack
in-betweens. The prompts stay in the notes.

**The rest of rear art 2 and the calm idles (PR #849, #850), wired in (ART-WIRE heroes 2, `docs/notes/art-wire-heroes.md`):** three
rear in-between strips (the Dhampir's attack, the Vampire Lord's attack2, the Werewolf red look's attack) and 17 calm idles, Bataar's and
Astrax's rears among them on their second try; off the calmed list. The prompts stay in the notes.

**Boss entrance: the title card's banner (BOSS-ENTRANCE, PR #851), wired in:** the torn crimson war banner behind a boss's name as it
arrives, packed to `src/art/ui/boss-banner.webp` and laid 9-sliced behind the card's words (`docs/notes/boss-entrance.md`). The prompt
stays in `docs/notes/boss-entrance-art-prompts.md`.

**Rear art 2 and the calm idles (REAR-ART 2, PR #836; CALM-IDLES, PR #837), wired in (ART-WIRE heroes, `docs/notes/art-wire-heroes.md`):** the
Arc Blade's rears (both forms), the awakened Astral Sphinx's and Astrax's, 28 cels each, laid by `tools/rear-audit/pack.py`; 46 rear attack
in-between strips (`pack-hero-inbetweens.py`, laid as drawn, then `register-inbetweens.py`); and 38 calm standing idles laid into their
sheets' idle rows (`tools/art-wire-heroes/lay-idles.py`), Kian and Itzel among them, off the calmed list. The prompts stay in
`docs/notes/rear-art-prompts.md` and `docs/notes/calm-idles-art-prompts.md`.

**Hero Field statues (HERO-ROW), painted (PR #842) and wired in (`docs/notes/hero-row.md`):** the plinth, the stone and the veiled statue in
`art-source/hero-row/`, packed by `tools/hero-row/pack.py` into `src/art/hero-field/statue-*.webp`.
**Foe sheets sharpened (FOE-HIRES), painted (PRs #839, #840, #841, and the second tries #847, #848) and wired in (FOE-HIRES-WIRE, `docs/notes/foe-hires-wire.md`):** 25 of the 26 sheets in `art-source/foe-hires/` checked by `tools/foe-hires/check.py` and packed by `tools/foe-hires/pack.py` into `src/art/units/hires/`: the Orc Grunt, Orc Archer, Orc Brute, Skeleton, Bone Archer, Skeleton Spearman, Black and Red Werewolves, the three Grove Satyrs, the Imp, the Alpha Werewolf, Boar King, Bone Captain, Devil Leader, Gorgon Queen, Nine-Tails, Orc Warlord, Minotaur Champion and Orc Chieftain, the three Golems and Vaelkhar. The White Werewolf is sent back again (above).

**Rear views drawn again and the side-on rears (REAR-AUDIT), painted (PR #803) and wired in (REAR-ART, `docs/notes/rear-art.md`):** the 925
cels in `art-source/rear-views/` laid into 37 rear sheets by `tools/rear-audit/pack.py` (the base Strigoi's with #771's by
`tools/attack-redraw/pack-vampire-wings.py`), each set scaled as one to its sheet's body height about its feet, as most came back drawn
smaller than asked; the Inquisitor's walk 7 and 8; and Orrun's rear alternate in-betweens (`art-source/hero-attack-inbetweens/orrun-rear-alternate.png`,
packed by `tools/attack-redraw/pack-hero-inbetweens.py`). The rear attack in-betweens drawn for the old rear attacks were taken out. The
prompts stay in `docs/notes/rear-views-art-prompts.md` and `docs/notes/rear-audit-art-prompts.md`.

**Blinded, the new ailment (EIDOLON-RIDERS), painted (PR #815) and wired in:** the glare and the eye icon from `art-source/eidolon-riders/blind.png`, cut by `tools/status-fx/import-status-art.py` and laid in the status atlas's blind row in place of the gold stand-ins (`docs/notes/eidolon-riders.md`). The prompt stays in `docs/notes/eidolon-riders-art-prompts.md`.

**Landed and wired in (QUEST-BOARD-ART, `docs/notes/quest-board.md`):** the quest board's 18 paintings (PR #816): the village notice board, the six papers open and sealed (swapped in place as a paper is read), the seal (whole, cracked, broken), the nail and its flag, the stamp's frame (COMPLETE written over it in the game's letters) and the scraps, packed by `tools/quest-board/pack.py` to `src/art/quest-board/`. The prompts stay in `docs/notes/quest-board-art-prompts.md`.

**Painted on 3 December, being wired in:** Nivra's coil and spring (PR #792). Its prompts stay in `docs/notes/eidolon-epic-art-prompts.md`.

**Landed and wired in (BATTLE-VISTA, `docs/notes/battle-vista.md`):** the 17 views below the battlefield (PR #798), packed to `src/art/vista/` by `tools/battle-vista/pack.py` and laid locked to the board, each plateau measured (`tools/battle-vista/plateau.py`) and fitted under the board's tiles. Their prompts stay in `docs/notes/battle-vista-art-prompts.md`.

**The Hero Field's spirit plain and the quest notes (HERO-FIELD), painted (PR #799) and wired in:** the plain packed by
`tools/hero-field/pack.py` to `src/art/hero-field/field.webp`, the Heroes tab's background, with ALIVE life laid over it (its shafts
breathing, its rune ring's stars glowing in turn round the ring, its far stones glinting, mist and motes drifting); the note, its seal and
the board's bundle to `src/art/war-table/quest-*.webp`, pinned on the war table's map (`docs/notes/hero-field.md`). The prompts stay in
`docs/notes/hero-field-art-prompts.md`.

**Landed and wired in (ART-WIRE-5, `docs/notes/art-wire-5b.md`):** the kings' fuller sheets (PR #782, 60 sheets: cut by
`tools/combat-king/cut-art.py`, the 16-frame idles breathing slower and mirrored for the west views, each cast's light leaving the painted
hand), and the nine defeated armies' toppled war-table pieces (PR #787: packed by `tools/war-table/pack.py`, the topple ending on them).
**Landed, not used (REAR-AUDIT):** the Strigoi's seven rear cels facing away (PR #783) and Orrun's rear alternate (PR #784) came back
off-model; both were drawn again in PR #803 (below), and those are wired in. **Landed, being wired in (EIDOLON-EPIC 4):** the four Eidolon redraws with Askel's
in-breath and howl (PR #785).

**The six Eidolons' painted motions (EIDOLON-EPIC), landed (PR #775) and wired in:** the 30 strips, packed by `tools/eidolon-epic/pack_strips.py` to `src/art/eidolons/fx/motion-<id>-<beat>.webp` (6.2 MB) and played by `src/eidolonEpic.ts` from the beats in `src/eidolonEpicRules.ts` `MOTIONS` (`docs/notes/eidolon-epic.md`).

**Landed on 3 December, being wired in now:** the King First quest kings' five faces
and the three groups' crests (PR #767, wired: the faces on the quest cards, the stories and the Quest complete card, the crests on the group pick;
`tools/king-first/faces_crests.py`), and the king on the field's 80 sheets for ten rulers (PR #768, COMBAT-KING; wired by COMBAT-KING-ART: cut and lined up by
`tools/combat-king/cut-art.py`, each ruler on its own magic disc rendered in Blender, `docs/notes/combat-king-art.md`). The keep map
needs no fallback painting: its Blender castle stands.

**Landed and wired in (ART-WIRE-FINAL):** the last 24 alternate attack in-betweens (PR #770, ATTACK-INBETWEENS: 23 strips packed; Orrun's rear alternate left out, as its first cel turns the stag's head side-on, so that row keeps the shared lean) and the Blood Gargoyle's rear wings (PR #771, every cel). The Strigoi's rear sheet keeps its old art until seven cels are redrawn facing away (priority 2 above). See `docs/notes/attack-animation-review.md`, "Final alternates and rear wings".

### Merge flair: fire and dark flame (MERGE-FLAIR): landed and wired in

Every merge plays a short reaction by the hero's kind (`src/mergeFlairRules.ts`, `docs/notes/thumb-hud.md`); its effect strips are
rendered in Blender (`tools/blender-fx/merge/merge.py`, packed into `src/art/fx/merge/atlas.png`). Seventeen of the nineteen read well;
two do not: the dragons' ring of fire and the dark heroes' flame are hard cones in Blender. They were painted (`art-source/merge-flair/`, PR #731) and
are packed into the atlas in place of the renders (`PAINTED` in `tools/blender-fx/merge/pack.py`); the prompts are kept for reference. References: `src/art/fx/merge/atlas.png` (the strips as they are: one row each, `flame` is row 17, `shadow` row 19, 96 px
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

Earlier prompt files whose art has all landed: army war room, the assault holds, battle polish, the Bloodtusk structures, the castle tab,
the royal hall, cosmetics, crown terraces, expansion 2, the living screens, Inti and Minh, the pause medallion, quest complete, the release
audit, relics, the rune bench, the shattered crown, the twenty heroes, the Weekly Trial, the store screens and icon, the party line's
king's banner (PL1, PR #734), King First's eight emblem sheets, tree band, node frames, king's plate and king card (PR #732; wired in
KING-FIRST 7), and the 45 awakened heroes repainted at twice the size (HERO-HIRES, wired as HERO-HIRES-WIRE:
`docs/notes/hero-hires.md`). The castle remake and
the royal hall, cosmetics, crown terraces, the art sweep's coin, arrows, small icons, chests and tomes (ART-SWEEP A to G, wired in:
`notes/art-sweep.md`), expansion 2, the living screens, Inti and Minh, the pause medallion, quest complete, the release
audit, relics, the rune bench, the shattered crown, the twenty heroes, the Weekly Trial, the store screens and icon, the party line's king's banner (PL1, PR #734), the war table (WAR-TABLE, PR #766: wired in by WAR-TABLE-ART). The castle remake and
the Bloodtusk weathering prompts are retired (the castle tab becomes the Keep map; the Assault was withdrawn).
- **Cutscene paintings** (CINE-PAINTED 1 to 55, [cine-painted](notes/cine-painted-art-prompts.md), the owner's PR #725): the 16 lands,
  the 28 foes, the 10 rulers and the Last Keep's title panel, wired by CINE-WIRE (`src/art/cine/`, `src/render/paintedArt.ts`); every
  story film now plays painted.

Wired by ART-WIRE-SMALL (`notes/art-wire-small.md`): the tutorial's pointing hand (FS1), the trait perks' summons, the battlefield
traps, life and set pieces (LAND-IDENTITY; its sheet 3's last row, the small creatures' frames, came back as specks and is not used),
the nemesis temperaments, the ground fire loop, Ilyra's guardian (frames 3 and 4 are cut by their cell's edge and are left out), the
stone golem and the Sort, Filter and pack-tab buttons.
## Adding a request (for builders)

When a change needs art that the packs and `src/art/` don't have:

1. Write the prompts in `docs/notes/<topic>-art-prompts.md` as CLAUDE.md says (one fenced prompt per image or sheet: the repo, the
   `art/<topic>` branch, the file under `art-source/`, the canvas size, a transparent background, the game's style, and a line naming
   the reference files in the repo to look at), and **copy each prompt in full into The prompts section of this file** too: the
   owner pastes from this one file.
2. Add one row to **The list** above: priority (1 = a player sees it all the time or a stand-in looks bad; 2 = often; 3 = rarely), the
   request's name, the image count, a link to the prompts, the branch, and one line on what it is for.
3. Use a plain stand-in in the game until the art lands, and say so in your note.
4. When the art is merged and wired in, move the row to **Done** and take its prompts out of **The prompts**.
