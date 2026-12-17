// The Rookery's hall: its floor plan, as plain data and pure functions (no Pixi, no DOM), so a test can check them. All numbers are in
// the room's own pixels. The hall is as wide as a phone at scale 2 (192 pixels, 384 css) and as tall as the page lets it be; the wall is
// a fixed picture and the floor takes whatever is left. (RAVENS 2b: the timing of the altar's summoning show went with it.)

export const ROOM_W = 192;
/** Where the back wall ends and the floor begins. */
export const WALL_H = 112;
/** The shortest room the layout works in (a 360x780 phone's page is about 310 pixels tall at scale 2). */
export const MIN_H = 280;

export interface HallLayout {
  h: number;
  /** The centre of the summoning circle. */
  circle: { x: number; y: number };
  /** Feet lines. */
  pillars: { x: number; y: number }[];
  braziers: { x: number; y: number }[];
  summoner: { x: number; y: number };
}

/** Where everything stands in a room `h` pixels tall. The circle sits in the upper middle of the floor, clear of the buttons at the bottom. */
export function hallLayout(h: number): HallLayout {
  const room = Math.max(MIN_H, Math.round(h));
  const cy = WALL_H + Math.round((room - WALL_H) * 0.4);
  return {
    h: room,
    circle: { x: ROOM_W / 2, y: cy },
    pillars: [
      { x: 12, y: WALL_H + 26 },
      { x: ROOM_W - 12, y: WALL_H + 26 },
    ],
    braziers: [
      { x: 56, y: WALL_H + 30 },
      { x: ROOM_W - 56, y: WALL_H + 30 },
    ],
    summoner: { x: 28, y: cy + 14 },
  };
}
