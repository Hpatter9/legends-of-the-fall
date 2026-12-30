# ROOKERY-SUMMONER: the Summoner taken out of the Rookery

The owner: "the old summoner feels out of place drawn in the rookery like this." The figure was bright, sharp pixel art standing in a soft
candlelit painting, and it covered the wall's left candle. A dark figure at the window was built and shown first; the owner then chose to
have no figure at all ("nevermind, lets remove the summoner").

- The Rookery's tab is the tower's room and its ravens alone; `src/summoner.ts` and `TowerRoom.behindDesk` are gone.
- The Summoner stays in the Eidolons' story: the chains' scenes, their films and the plaque on the tab while a chain waits.
- The old three-pose sheet is kept as a source, `art-source/rookery-tower/summoner.png`, for the Eidolon film tools
  (`tools/eidolon-film/prep.py`, `tools/eidolon-shadow/prep.py`); it is no longer bundled into game.js (about 3 MB less).
- Held by `test/rookery-tower.test.ts`.
