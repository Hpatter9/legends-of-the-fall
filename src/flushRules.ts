// IPHONE-SAVES 2 (docs/notes/iphone-saves-2.md): what is written as the page is hidden or put away (`visibilitychange` to hidden,
// `pagehide`: iOS gives no `beforeunload`, and a Safari tab in the background may be thrown away and loaded again from what was saved).
// Pure rules: no Pixi, no DOM.

/** What the page knows as it is hidden. */
export interface FlushState {
  /** The keep has been read and its first choices made (before that, nothing of the player's is held to write). */
  started: boolean;
  /** The fight's phase ('deploy', 'fight', 'won', 'lost'). */
  phase: string;
  /** The storage already holds this run, under its own key (a run never begun, the board shown behind the home screen, is not written). */
  runSaved: boolean;
  /** The Last Stand is up (it keeps its own save, written at each wave's start). */
  stand: boolean;
}

/** What to write: the keep (the meta) whenever the game has started; the run in progress only at a deploy, where what it holds is what the
 *  player would come back to. Mid-fight the run is not written: it was saved as the wave began and is fought again from there, so a
 *  half-fought wave's gains are never kept twice. */
export function flushPlan(s: FlushState): { meta: boolean; run: boolean } {
  return { meta: s.started, run: s.started && s.runSaved && !s.stand && s.phase === 'deploy' };
}
