import { initializeApp, cert } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';
import { getMessaging } from 'firebase-admin/messaging';

const rawServiceAccount = process.env.FIREBASE_SERVICE_ACCOUNT;
if (!rawServiceAccount) {
  console.error('Missing FIREBASE_SERVICE_ACCOUNT environment variable.');
  process.exit(1);
}

const serviceAccount = JSON.parse(rawServiceAccount);
const app = initializeApp({
  credential: cert(serviceAccount),
});

const auth = getAuth(app);
const db = getFirestore(app);
const messaging = getMessaging(app);

const now = new Date();
const today = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Africa/Cairo',
}).format(now);
const currentCairoHour = Number(
  new Intl.DateTimeFormat('en-US', {
    timeZone: 'Africa/Cairo',
    hour: '2-digit',
    hourCycle: 'h23',
  }).format(now)
);

function parseReminderHour(reminderTime) {
  if (typeof reminderTime !== 'string') {
    return null;
  }
  const match = /^(\d{1,2}):\d{2}$/.exec(reminderTime.trim());
  if (!match) {
    return null;
  }
  const hour = Number(match[1]);
  return Number.isInteger(hour) && hour >= 0 && hour <= 23 ? hour : null;
}

function parseUtcDate(dateStr) {
  const parts = String(dateStr).split('-').map(Number);
  if (parts.length !== 3 || parts.some((n) => !Number.isInteger(n))) {
    return null;
  }
  const [year, month, day] = parts;
  return new Date(Date.UTC(year, month - 1, day));
}

function diffCalendarDays(targetDateStr, fromDateStr) {
  const target = parseUtcDate(targetDateStr);
  const from = parseUtcDate(fromDateStr);
  if (!target || !from) {
    return null;
  }
  return Math.round((target.getTime() - from.getTime()) / 86400000);
}

function mondayOfWeek(dateStr) {
  const date = parseUtcDate(dateStr);
  if (!date) {
    return '';
  }
  const daysSinceMonday = (date.getUTCDay() + 6) % 7;
  date.setUTCDate(date.getUTCDate() - daysSinceMonday);
  return date.toISOString().slice(0, 10);
}

function getHabitWeeklyTarget(habit) {
  if (
    typeof habit.targetPerWeek === 'number' &&
    Number.isFinite(habit.targetPerWeek) &&
    habit.targetPerWeek >= 1
  ) {
    return Math.min(7, Math.floor(habit.targetPerWeek));
  }
  return 1;
}

function isTaskDone(task, todayStr) {
  if (!task.lastDoneDate) {
    return false;
  }
  switch (task.recurrence) {
    case 'once':
      return true;
    case 'daily':
      return task.lastDoneDate === todayStr;
    case 'weekly':
      return mondayOfWeek(task.lastDoneDate) === mondayOfWeek(todayStr);
    case 'monthly':
      return (
        String(task.lastDoneDate).slice(0, 7) === String(todayStr).slice(0, 7)
      );
    default:
      return task.lastDoneDate === todayStr;
  }
}

function buildReminderMessage(pendingNames) {
  const total = pendingNames.length;
  const preview = pendingNames.slice(0, 3).join('، ');
  const extra = total - 3;
  const suffix = extra > 0 ? ` و${extra} كمان` : '';

  return {
    title: 'لوحة 2027',
    body: `عندك ${total} حاجة النهاردة: ${preview}${suffix}`,
  };
}

function buildExamReminderMessage(subject, daysAway) {
  return {
    title: 'لوحة 2027',
    body:
      daysAway === 1
        ? `تذكير: امتحان ${subject} بكرة`
        : `تذكير: امتحان ${subject} بعد يومين`,
  };
}

const PUSH_EXAM_NOTIFIED_RETENTION_DAYS = 30;

function sanitizePushExamNotified(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return {};
  }
  const map = {};
  for (const [key, value] of Object.entries(raw)) {
    if (key.trim().length > 0 && typeof value === 'string' && value.length > 0) {
      map[key] = value;
    }
  }
  return map;
}

function prunePushExamNotified(map, todayStr) {
  const pruned = {};
  for (const [key, sentDate] of Object.entries(map)) {
    const ageDays = diffCalendarDays(todayStr, sentDate.slice(0, 10));
    if (ageDays !== null && ageDays <= PUSH_EXAM_NOTIFIED_RETENTION_DAYS) {
      pruned[key] = sentDate;
    }
  }
  return pruned;
}

async function processUser(uid) {
  try {
    const mainRef = db.doc(`users/${uid}/dashboard/main`);
    const mainSnap = await mainRef.get();
    if (!mainSnap.exists) {
      return;
    }

    const data = mainSnap.data() ?? {};
    const settings =
      data.settings && typeof data.settings === 'object' ? data.settings : {};
    const reminderHour = parseReminderHour(settings.reminderTime ?? '09:00');
    if (reminderHour === null || currentCairoHour < reminderHour) {
      return;
    }

    const dailyAlreadySentToday = settings.pushDailyReminderDate === today;
    const existingPushExamNotified = sanitizePushExamNotified(
      settings.pushExamNotified
    );

    const habits = Array.isArray(data.habits) ? data.habits : [];
    const habitLogs = Array.isArray(data.habitLogs) ? data.habitLogs : [];
    const tasks = Array.isArray(data.tasks) ? data.tasks : [];
    const studyPlan = Array.isArray(data.studyPlan) ? data.studyPlan : [];

    const messagesToSend = [];

    if (!dailyAlreadySentToday) {
      const currentWeekMonday = mondayOfWeek(today);

      const completedHabitIds = new Set(
        habitLogs
          .filter((log) => log && log.date === today)
          .map((log) => log.habitId)
      );

      const weeklyDatesByHabit = new Map();
      for (const log of habitLogs) {
        if (!log || !log.habitId || !log.date) {
          continue;
        }
        if (mondayOfWeek(log.date) !== currentWeekMonday) {
          continue;
        }
        let set = weeklyDatesByHabit.get(log.habitId);
        if (!set) {
          set = new Set();
          weeklyDatesByHabit.set(log.habitId, set);
        }
        set.add(log.date);
      }

      const pendingHabits = habits.filter((habit) => {
        if (!habit || habit.archivedAt) {
          return false;
        }
        if (habit.cadence === 'weekly') {
          const weekCount = weeklyDatesByHabit.get(habit.id)?.size ?? 0;
          return weekCount < getHabitWeeklyTarget(habit);
        }
        return !completedHabitIds.has(habit.id);
      });

      const pendingTasks = tasks.filter((task) => {
        if (!task || isTaskDone(task, today)) {
          return false;
        }
        if (task.recurrence === 'once') {
          return Boolean(task.dueDate) && task.dueDate <= today;
        }
        return true;
      });

      const pendingNames = [
        ...pendingTasks.map((task) => task.title),
        ...pendingHabits.map((habit) => habit.name),
      ].filter((name) => typeof name === 'string' && name.trim().length > 0);

      if (pendingNames.length > 0) {
        messagesToSend.push({
          kind: 'daily',
          ...buildReminderMessage(pendingNames),
        });
      }
    }

    for (const block of studyPlan) {
      if (
        !block ||
        typeof block.id !== 'string' ||
        block.id.trim().length === 0 ||
        typeof block.subject !== 'string' ||
        block.subject.trim().length === 0 ||
        typeof block.examDate !== 'string'
      ) {
        continue;
      }
      const daysAway = diffCalendarDays(block.examDate, today);
      if (daysAway === 2 || daysAway === 1) {
        const examKey = `${block.id}:${block.examDate}:${daysAway}`;
        if (existingPushExamNotified[examKey]) {
          continue;
        }
        messagesToSend.push({
          kind: 'exam',
          examKey,
          ...buildExamReminderMessage(block.subject.trim(), daysAway),
        });
      }
    }

    if (messagesToSend.length === 0) {
      return;
    }

    const tokensSnap = await db.collection(`users/${uid}/pushTokens`).get();
    const tokens = tokensSnap.docs.map((doc) => doc.id);
    if (tokens.length === 0) {
      return;
    }

    const staleTokens = new Set();
    let dailySentSuccessfully = false;
    const sentExamKeys = [];
    let sentMessagesCount = 0;
    let totalDelivered = 0;
    let totalAttempts = 0;

    for (const item of messagesToSend) {
      const response = await messaging.sendEachForMulticast({
        tokens,
        notification: { title: item.title, body: item.body },
        data: { url: '/' },
        webpush: {
          headers: {
            Urgency: 'high',
            TTL: '14400',
          },
          fcmOptions: {
            link: '/',
          },
        },
      });

      totalAttempts += tokens.length;
      if (response.successCount > 0) {
        sentMessagesCount += 1;
        totalDelivered += response.successCount;
        if (item.kind === 'daily') {
          dailySentSuccessfully = true;
        } else if (item.kind === 'exam' && item.examKey) {
          sentExamKeys.push(item.examKey);
        }
      }

      response.responses.forEach((res, index) => {
        if (
          !res.success &&
          res.error?.code === 'messaging/registration-token-not-registered'
        ) {
          staleTokens.add(tokens[index]);
        }
      });
    }

    const settingsUpdates = {};
    if (dailySentSuccessfully) {
      settingsUpdates['settings.pushDailyReminderDate'] = today;
    }
    if (sentExamKeys.length > 0) {
      const nextPushExamNotified = prunePushExamNotified(
        existingPushExamNotified,
        today
      );
      for (const examKey of sentExamKeys) {
        nextPushExamNotified[examKey] = today;
      }
      settingsUpdates['settings.pushExamNotified'] = nextPushExamNotified;
    } else if (dailySentSuccessfully) {
      const pruned = prunePushExamNotified(existingPushExamNotified, today);
      if (
        Object.keys(pruned).length !==
        Object.keys(existingPushExamNotified).length
      ) {
        settingsUpdates['settings.pushExamNotified'] = pruned;
      }
    }

    if (Object.keys(settingsUpdates).length > 0) {
      await mainRef.update(settingsUpdates);
    }

    if (staleTokens.size > 0) {
      await Promise.all(
        Array.from(staleTokens).map((staleToken) =>
          db.doc(`users/${uid}/pushTokens/${staleToken}`).delete()
        )
      );
    }

    if (totalDelivered > 0) {
      const staleNote =
        staleTokens.size > 0
          ? `, deleted ${staleTokens.size} stale token(s)`
          : '';
      console.log(
        `User ${uid}: sent ${sentMessagesCount} notification(s) (${totalDelivered}/${totalAttempts} deliveries)${staleNote}`
      );
    }
  } catch (error) {
    console.error(`Failed processing user ${uid}:`, error);
  }
}

async function main() {
  console.log(`Running daily reminders for ${today} (Africa/Cairo)`);

  let pageToken;
  do {
    const result = await auth.listUsers(1000, pageToken);
    for (const user of result.users) {
      await processUser(user.uid);
    }
    pageToken = result.pageToken;
  } while (pageToken);
}

await main();
