// FIX-FINGERS (docs/notes/fix-fingers.md): a button that asks "Sure? Tap again" is asking for a second tap that is meant. A finger that
// bounces taps twice within a few hundredths of a second, and that answered the question before it could be read: a keep wiped, a hero
// sold, a run left. The answer counts only once the question has been up for a moment. Pure: no Pixi, no DOM.

/** How long a "Sure?" must have been up before a tap answers it (ms): over a bounce or an eager double tap, under a reader's own pace. */
export const SURE_READ_MS = 500;

/** Whether a tap at `now` answers a question put at `askedAt` (both ms on one clock). */
export const answersSure = (askedAt: number, now: number): boolean => now - askedAt >= SURE_READ_MS;
