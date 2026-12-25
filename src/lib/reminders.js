import { Preferences } from '@capacitor/preferences';
import { isNative } from './platform.js';
import { STRINGS } from './strings.js';

/** За сколько дней до окончания срока напоминать. 0 — в сам день. */
export const REMIND_DAYS = [90, 60, 30, 7, 0];
const HOUR = 9;
const MAX_PENDING = 60;
const PREF_KEY = 'vital.reminders';

export async function remindersEnabled() {
  const { value } = await Preferences.get({ key: PREF_KEY });
  return value !== 'false';
}

export async function setRemindersEnabled(on) {
  await Preferences.set({ key: PREF_KEY, value: String(on) });
}

/** Будущие напоминания по всем документам, ближайшие первыми. */
export function buildReminders(db, lang = 'ru', now = Date.now()) {
  const s = STRINGS[lang] || STRINGS.ru;
  const names = new Map(db.people.map((p) => [p.id, p.name]));
  const list = [];
  for (const doc of db.documents) {
    const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(doc.expiryDate || '');
    if (!m) continue;
    const [, y, mo, d] = m;
    for (const before of REMIND_DAYS) {
      const at = new Date(Number(y), Number(mo) - 1, Number(d) - before, HOUR);
      if (at.getTime() <= now) continue;
      const left = before === 0 ? s.remindToday : s.remindDays.replace('{n}', before);
      list.push({
        title: [doc.title, names.get(doc.personId)].filter(Boolean).join(' · '),
        body: `${left} (${d}.${mo}.${y})`,
        at,
      });
    }
  }
  return list.sort((a, b) => a.at - b.at).slice(0, MAX_PENDING).map((r, i) => ({ id: i + 1, ...r }));
}

/** Переписать расписание уведомлений на телефоне под текущие документы. */
export async function syncReminders(db, lang) {
  if (!isNative()) return;
  const { LocalNotifications } = await import('@capacitor/local-notifications');
  const pending = await LocalNotifications.getPending();
  if (pending.notifications.length) await LocalNotifications.cancel({ notifications: pending.notifications });

  if (!(await remindersEnabled())) return;
  const list = buildReminders(db, lang);
  if (!list.length) return;

  let perm = await LocalNotifications.checkPermissions();
  if (perm.display !== 'granted') perm = await LocalNotifications.requestPermissions();
  if (perm.display !== 'granted') return;

  await LocalNotifications.createChannel({
    id: 'expiry', name: (STRINGS[lang] || STRINGS.ru).reminders, importance: 4, visibility: 0,
  });
  await LocalNotifications.schedule({
    notifications: list.map((r) => ({
      id: r.id, title: r.title, body: r.body, channelId: 'expiry',
      // Точные будильники не нужны: иначе плагин уводит в системные настройки.
      isExactNotification: false,
      schedule: { at: r.at, allowWhileIdle: true },
    })),
  });
}
