import type { Dictionary } from '../i18n';
import type { Language, StudyPlanBlock } from '../types';
import {
  examReminderDedupeKey,
  formatShortDate,
  formatTaskTimeRange,
  getUpcomingExamReminders,
} from './metrics';

export interface NotificationRegistrationLike {
  showNotification: (
    title: string,
    options?: NotificationOptions
  ) => Promise<void> | void;
}

export interface NotifyDueExamRemindersParams {
  studyPlan: StudyPlanBlock[] | undefined;
  examNotified: Record<string, string> | undefined;
  today: string;
  lang: Language;
  t: Dictionary;
  inFlightKeys: Set<string>;
  permission?: NotificationPermission;
  getRegistration?: () => Promise<NotificationRegistrationLike | null>;
}

export async function notifyDueExamReminders({
  studyPlan,
  examNotified,
  today,
  lang,
  t,
  inFlightKeys,
  permission,
  getRegistration,
}: NotifyDueExamRemindersParams): Promise<string[]> {
  const effectivePermission =
    permission ??
    (typeof window !== 'undefined' && 'Notification' in window
      ? Notification.permission
      : 'denied');

  if (effectivePermission !== 'granted') {
    return [];
  }

  const dueReminders = getUpcomingExamReminders(studyPlan, today);
  const pending = dueReminders
    .map((reminder) => ({
      reminder,
      key: examReminderDedupeKey(reminder.block.id, reminder.daysLeft, today),
    }))
    .filter(({ key }) => !examNotified?.[key] && !inFlightKeys.has(key));

  if (pending.length === 0) {
    return [];
  }

  for (const { key } of pending) {
    inFlightKeys.add(key);
  }

  let registration: NotificationRegistrationLike | null = null;
  try {
    if (getRegistration) {
      registration = await getRegistration();
    } else if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
      registration = await navigator.serviceWorker.ready;
    }
  } catch {
    for (const { key } of pending) {
      inFlightKeys.delete(key);
    }
    return [];
  }

  if (!registration || typeof registration.showNotification !== 'function') {
    for (const { key } of pending) {
      inFlightKeys.delete(key);
    }
    return [];
  }

  const notifiedKeys: string[] = [];

  for (const { reminder, key } of pending) {
    const { block, daysLeft } = reminder;
    const whenLabel =
      daysLeft === 1 ? t.studyPlan.examTomorrow : t.studyPlan.examInTwoDays;
    const title = `${t.studyPlan.examReminderTitle}: ${block.subject}`;
    const timeRange = formatTaskTimeRange(
      block.examStartTime,
      block.examEndTime
    );
    const bodyParts = [
      whenLabel,
      formatShortDate(block.examDate, lang),
      ...(timeRange ? [timeRange] : []),
    ];

    try {
      await registration.showNotification(title, {
        body: bodyParts.join(' · '),
        icon: '/icons/icon-192.png',
        badge: '/icons/icon-192.png',
        tag: key,
        data: { url: '/' },
      });
      notifiedKeys.push(key);
    } catch {
      inFlightKeys.delete(key);
    }
  }

  return notifiedKeys;
}
