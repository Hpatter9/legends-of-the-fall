// REMINDERS (docs/notes/reminders.md): the page's part (`reminderRules.ts` has the rules). In the Android app alone: a web page cannot
// leave a notice with the phone for later. As the player leaves, what is due is handed to the phone's own alarms; as they come back it is
// all taken away again, so none shows over the game. Nothing goes to a server.

import { inApp } from './appUpdate';
import { noteFault } from './report';
import { REMINDER_WORDS, REMINDERS, remindersFor } from './reminderRules';
import { setSetting, settings } from './settings';
import type { Meta } from './sim/meta';

type Plugin = (typeof import('@capacitor/local-notifications'))['LocalNotifications'];
/** The plugin, loaded at the start: as the page is hidden there is only time for one call. */
let plugin: Plugin | null = null;
const CHANNEL = 'reminders';
const IDS = [REMINDERS.WORKS, REMINDERS.STAMINA].map((id) => ({ id }));

export const canRemind = (): boolean => inApp();

/** Load the plugin. It is never what a promise gives: it answers to every name, `then` too, so a promise of it would wait for ever. */
async function ready(): Promise<void> {
  plugin ??= (await import('@capacitor/local-notifications')).LocalNotifications;
}

/** Turn them on or off. On, the phone asks the player the first time; says whether they are on after it. */
export async function setReminders(on: boolean): Promise<boolean> {
  if (!on) {
    setSetting('reminders', false);
    return false;
  }
  let ok = false;
  try {
    await ready();
    ok = (await plugin!.requestPermissions()).display === 'granted';
    if (ok) await plugin!.createChannel({ id: CHANNEL, name: REMINDER_WORDS.channel, importance: 3 });
  } catch (e) {
    ok = false;
    noteFault(e, 'the reminders');
  }
  setSetting('reminders', ok);
  return ok;
}

/** From the page's start: leave the reminders as it is hidden, take them away as it is seen. `meta` is the player's own keep, or null
 *  while there is none to speak of. */
export function startReminders(meta: () => Meta | null): void {
  if (!canRemind()) return;
  const away = (): void => {
    const m = settings().reminders && plugin ? meta() : null;
    if (!m) return;
    const list = remindersFor(m, Date.now());
    if (!list.length) return;
    void plugin!
      .schedule({
        // (`allowWhileIdle`: a phone lying still shows it too. Not to the minute: that would ask for one more permission)
        notifications: list.map((r) => ({ id: r.id, title: r.title, body: r.body, channelId: CHANNEL, smallIcon: 'ic_reminder', iconColor: '#C9A85A', schedule: { at: new Date(r.at), allowWhileIdle: true } })),
      })
      .catch((e) => noteFault(e, 'the reminders'));
  };
  const back = (): void => {
    if (!plugin) return;
    void plugin.cancel({ notifications: IDS }).catch(() => undefined);
    void plugin.removeAllDeliveredNotifications().catch(() => undefined);
  };
  document.addEventListener('visibilitychange', () => (document.hidden ? away() : back()));
  void ready()
    .then(async () => {
      if (!document.hidden) back();
      // (turned off in the phone's settings since: the game's switch says so)
      if (settings().reminders && (await plugin!.checkPermissions()).display !== 'granted') setSetting('reminders', false);
    })
    .catch((e) => noteFault(e, 'the reminders'));
}
