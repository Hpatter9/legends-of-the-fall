# WARLORD-FILMS-3

You are a builder on Legends of the Last Keep (this repo). Read CLAUDE.md first and follow it: your own branch, never push to main, no model names in code or docs, and no version bump or UPDATES entry (the director does those).

Background: the owner turned the old in-engine story films off as "terrible" (docs/notes/cine-off.md). Then they watched the EIDOLON-FILM prototype, branch claude/eidolon-film: tools/eidolon-film/ (Blender EEVEE), docs/notes/eidolon-film.md, the clips and contact sheets in docs/samples/eidolon-film/. Their verdict: "These are so much better." They want films in that style across the game, each with its own feel. Five builders are making the Eidolon sets, and another is wiring a shared film player into the game (EIDOLON-FILM-WIRE: a full-screen video with Skip, then the existing card; mp4 from src/films/, cached offline). So your job is the films themselves, not the wiring.

The house style, from Askel's films:
- the owner's paintings (src/art/..., art-source/...) as lit 2.5D cards in a real 3D set;
- moving cameras with depth of field, volumetric light and fog, simulated or shader fire, smoke, dust, embers and weather;
- a graded finish;
- few words, as captions in the game's fonts;
- the game's own music (src/audio) and cues (src/sfx);
- 720x1280 at 24 fps, mp4 (H.264) only, about 2.5 MB per 15 s.

No plain primitive shapes as story objects (Askel's binding's ball, ring and cone were its weakest shots). Where the game has no painting, use the closest painting it has or a convincing modelled object, textured and lit. Write a ChatGPT image prompt for each missing painting in docs/notes/warlord-films-3-art-prompts.md, plus a row in docs/art-needed.md (see its "Adding a request"). No paid services.

Branch from origin/claude/eidolon-film so you have the kit. Put your scenes in tools/warlord-films-3/ and don't edit the shared tools/eidolon-film/ files; copy or wrap what you need, and say what should go back into the kit. Samples go in docs/samples/warlord-films-3/, with a contact sheet per film. Look at the sheets yourself and redo any shot that reads poorly before you report. Renders are CPU-only and slow, so use RESUME-style frame caching (as make.sh does), and keep background jobs under the 2-hour limit.

For each film, give the moment it plays in the game: the code path and the hook that would start it (read src/main.ts and the relevant sim), so the wiring builder can attach it. Say which existing card or screen follows it.

Write docs/notes/warlord-films-3.md: each film's shots, render time, size and hook. Push, then report to the director session (session_01NDLKRsLZur627w2ZaVbFjf) with send_message: the branch, the head, the mp4 paths and the sheets. Report each film as it's done if that's sooner than the set.


YOUR TASK, WARLORD-FILMS-3: branch claude/warlord-films-3. Make the warlord's arrival for three armies, the first time the player meets each army's boss: the Infernal Host, the Yokai Night Parade and the Golem Forge (src/sim/armies.ts: their bosses, foes and lands; docs/notes/boss-entrance.md for today's boss card). One film each, 10–15 s. Each army gets its own feel: the Infernal Host hellish, with volcano and desert, rivers of lava, ash storms, a red sky and a demon lord; the Yokai Night Parade uncanny and beautiful, with a shrine, lanterns, a moonlit procession of spirits and masks, and cherry petals turning dark; the Golem Forge industrial, with a forge and crystals, molten metal, gears, sparks, crystal light and a colossus waking. The boss is revealed with its name and title. Two other builders take the other six armies (WARLORD-FILMS-1 and 2), so make yours distinct from each other and from the Eidolons' films.
