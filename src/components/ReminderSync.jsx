import { useEffect } from 'react';
import { useDb } from '../state/DbContext.jsx';
import { useI18n } from '../lib/i18n.jsx';
import { syncReminders } from '../lib/reminders.js';

/** Держит расписание уведомлений в соответствии с документами и языком. */
export default function ReminderSync() {
  const { db } = useDb();
  const { lang } = useI18n();
  useEffect(() => {
    if (!db) return undefined;
    const timer = setTimeout(() => syncReminders(db, lang).catch(() => {}), 800);
    return () => clearTimeout(timer);
  }, [db, lang]);
  return null;
}
