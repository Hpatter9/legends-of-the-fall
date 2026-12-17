# INTRO-FILM

You are a builder on Legends of the Last Keep (this repo). Read CLAUDE.md first and follow it: your own branch, never push to main, no model names in code or docs, and no version bump or UPDATES entry (the director does those).

Background: the owner turned the old in-engine story films off as "terrible" (docs/notes/cine-off.md). Then they watched the EIDOLON-FILM prototype, branch claude/eidolon-film: tools/eidolon-film/ (Blender EEVEE), docs/notes/eidolon-film.md, the clips and contact sheets in docs/samples/eidolon-film/. Their verdict: "These are so much better." They want films in that style across the game, each with its own feel. Five builders are making the Eidolon sets, and another is wiring a shared film player into the game (EIDOLON-FILM-WIRE: a full-screen video with Skip, then the existing card; mp4 from src/films/, cached offline). So your job is the films themselves, not the wiring.

The house style, from Askel's films:
- the owner's paintings (src/art/..., art-source/...) as lit 2.5D cards in a real 3D set;
- moving cameras with depth of field, volumetric light and fog, simulated or shader fire, smoke, dust, embers and weather;
- a graded finish;
- few words, as captions in the game's fonts;
- the game's own music (src/audio) and cues (src/sfx);
- 720x1280 at 24 fps, mp4 (H.264) only, about 2.5 MB per 15 s.

No plain primitive shapes as story objects (Askel's binding's ball, ring and cone were its weakest shots). Where the game has no painting, use the closest painting it has or a convincing modelled object, textured and lit. Write a ChatGPT image prompt for each missing painting in docs/notes/intro-film-art-prompts.md, plus a row in docs/art-needed.md (see its "Adding a request"). No paid services.

Branch from origin/claude/eidolon-film so you have the kit. Put your scenes in tools/intro-film/ and don't edit the shared tools/eidolon-film/ files; copy or wrap what you need, and say what should go back into the kit. Samples go in docs/samples/intro-film/, with a contact sheet per film. Look at the sheets yourself and redo any shot that reads poorly before you report. Renders are CPU-only and slow, so use RESUME-style frame caching (as make.sh does), and keep background jobs under the 2-hour limit.

For each film, give the moment it plays in the game: the code path and the hook that would start it (read src/main.ts and the relevant sim), so the wiring builder can attach it. Say which existing card or screen follows it.

Write docs/notes/intro-film.md: each film's shots, render time, size and hook. Push, then report to the director session (session_01NDLKRsLZur627w2ZaVbFjf) with send_message: the branch, the head, the mp4 paths and the sheets. Report each film as it's done if that's sooner than the set.


YOUR TASK, INTRO-FILM: branch claude/intro-film. Make the game's intro: one film of 30–45 s, played on a new save's first launch, before the king is chosen (find the opening's current path: docs/notes/opening-v2.md and the first-run flow in src/main.ts). It is the first thing a new player sees and should hook them: the last keep standing alone, the armies of the dark closing in across the war-table lands, the fallen realm, the king's plea sent out by raven (the game's summoning is now the Rookery, ravens carrying the keep's plea to heroes: docs/design/ravens.md), heroes answering, the title LEGENDS OF THE LAST KEEP. Epic and grand, built like a game trailer, with the game's main theme (tools/epic-music/theme.mjs, src/audio). Also render a 1080x1920 cut, if render time allows, for a possible store video, and say how long it took.
