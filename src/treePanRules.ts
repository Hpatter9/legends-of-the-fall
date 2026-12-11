// LOOSE-ENDS (docs/notes/loose-ends.md): the Spells tree is wider than the phone, its bands side by side in a row that pans. Which of its
// two edge arrows show: one at an edge with more of the tree past it. Pure rules: no Pixi, no DOM.

/** The slack a pan may stop short of an edge and still count as there (a snap can land a pixel or two out). */
export const PAN_SLACK = 4;

/** The edge arrows for a row scrolled `left` px of `full` px, `shown` px wide: an arrow where more lies past that edge. */
export function panHints(left: number, full: number, shown: number): { left: boolean; right: boolean } {
  return { left: left > PAN_SLACK, right: left + shown < full - PAN_SLACK };
}
