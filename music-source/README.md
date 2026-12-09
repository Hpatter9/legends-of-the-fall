# music-source

The new score's sources (MUSIC-REDO, docs/notes/music-redo.md): human-composed music under licences fit for a commercial game on Google
Play (CC0 first, then CC-BY or OGA-BY, credited; never NC, ND, share-alike or GPL).

- `sources.json`: the candidates for each track of `src/render/musicPlan.json`: title, composer, page, file, licence, licence URL, credit.
- `candidates-src/`: the candidates as downloaded by `node tools/music-redo/fetch.mjs` (not kept in git: fetched again on demand).
- `candidates/` and `candidates.json`: each candidate as the game would play it (its loop, or its sting), made by
  `node tools/music-redo/candidates.mjs`, for the listening page (`node tools/music-redo/listen.mjs`).
- `<track>.<ext>`: a chosen track's source, taken into the game by `node tools/music-redo/ingest.mjs <track>`.
