// COOL-RUN (docs/notes/cool-run.md): the automatic cool mode on the page. The main board's loop tells it each second of frames it drew
// at the full rate (`coolFrames`); the battery is read where the browser has the Battery Status API. When the frames have run long
// for a sustained stretch (a phone that is throttling) or the battery is low and not charging, the battery saver's numbers come on by
// themselves (`setAutoCool`: every loop and budget asks `saverOn()`), noted in Settings, Diagnostics. The player's own
// Battery saver setting is never changed. The rules are `coolRules.ts`.
import { coolBattery, coolNote, coolOn, coolSecond, coolStart, type CoolState } from './coolRules';
import { setAutoCool } from './settings';
import { diagMark } from './diag';
import { toolsOn } from './toolHooks';

let state: CoolState = coolStart();

/** Under automation only (`toolsOn`): `?nocool` keeps the automatic mode off, so a tool on a software graphics card measures the full
 *  rate (`tools/cool-run/measure.mjs`); the tool measures the cool mode with `--saver`. */
const held = toolsOn() && typeof location !== 'undefined' && new URLSearchParams(location.search).has('nocool');

function apply(next: CoolState): void {
  if (next === state || held) return;
  const was = coolOn(state);
  state = next;
  const on = coolOn(state);
  if (on === was) return;
  setAutoCool(on);
  // (FIRST-HOUR-4: no toast says so: nothing the player must do. Settings, Diagnostics keeps it)
  if (on) diagMark(coolNote(state));
}

/** A second of the board's frames drawn at the full rate: how many, and the longest (ms). */
export function coolFrames(frames: number, worst: number): void {
  apply(coolSecond(state, { frames, worst }));
}

interface BatteryLike extends EventTarget {
  level: number;
  charging: boolean;
}

/** Start reading the battery, where the browser lets the page (Chrome and Android's WebView; not Safari or Firefox). */
export function watchBattery(): void {
  const nav = navigator as Navigator & { getBattery?: () => Promise<BatteryLike> };
  if (typeof nav.getBattery !== 'function') return;
  nav
    .getBattery()
    .then((b) => {
      const read = () => apply(coolBattery(state, b.level, b.charging));
      read();
      b.addEventListener('levelchange', read);
      b.addEventListener('chargingchange', read);
    })
    .catch(() => undefined);
}
