# music-source

The owner's new music, made in Suno (MUSIC-REDO). Upload each track here under its file name from `docs/music-needed.md` (`camp.wav`,
`battle.wav`, ...), on a branch `music/<name>`, in a pull request "Music: <name>". Change nothing else.

A builder takes them into the game with `node tools/music-redo/ingest.mjs` (see `docs/notes/music-redo.md`). The files here are the
sources and are not shipped: the game plays the loops made from them in `src/audio/redo/`.
