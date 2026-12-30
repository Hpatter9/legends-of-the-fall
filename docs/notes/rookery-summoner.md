# ROOKERY-SUMMONER: the Summoner at the raven tower's window

The owner: "the old summoner feels out of place drawn in the rookery like this." The figure was bright, sharp pixel art standing in a soft
candlelit painting, and it covered the wall's left candle. Shown three ways (no figure, a dark figure at the window, the same figure relit),
the owner picked the dark figure at the window.

- **The picture.** `tools/rookery-tower/summoner.py` makes `src/art/rookery-tower/summoner.webp` from the old sheet's pose at rest
  (now `art-source/rookery-tower/summoner.png`): the pixel steps smoothed away, the colours sunk to night, the moon along the edges and
  the wall candle low on the right. No new drawing. It is served and cached with the room's other paintings, so it plays offline; the old
  sheet is no longer bundled into game.js.
- **Where.** `SUMMONER_BOX` (`src/rookeryTowerRules.ts`), shares of the room: right of the window's middle, clear of the moon and the raven on
  the sill, the robe's foot behind the desk. `TowerRoom.atWindow` lays it over the wall and under the lights, the ravens and the desk.
- **Life.** It breathes and the staff's stone glimmers (`rookeryTower.css`, transform and opacity only); still with reduced motion and while the
  tab is hidden.
- The figure stands on the tab only. While ravens fly for a draw the window is left open, so none of the flight is hidden.
- The casting and shielding poses had no use left in the game; the Eidolon film tools still read them from the source sheet.
- Held by `test/rookery-tower.test.ts`.
