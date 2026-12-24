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

async function processUser(uid) {
  try {
    const mainSnap = await db.doc(`users/${uid}/dashboard/main`).get();
    if (!mainSnap.exists) {
      return;
    }

    const data = mainSnap.data() ?? {};
    const reminderHour = parseReminderHour(data.settings?.reminderTime ?? '09:00');
    if (reminderHour === null || reminderHour !== currentCairoHour) {
      return;
    }

    const habits = Array.isArray(data.habits) ? data.habits : [];
    const habitLogs = Array.isArray(data.habitLogs) ? data.habitLogs : [];
    const tasks = Array.isArray(data.tasks) ? data.tasks : [];

    const completedHabitIds = new Set(
      habitLogs
        .filter((log) => log && log.date === today)
        .map((log) => log.habitId)
    );

    const pendingHabits = habits.filter(
      (habit) => habit && !completedHabitIds.has(habit.id)
    );

    const pendingTasks = tasks.filter((task) => {
      if (!task) {
        return false;
      }
      if (task.recurrence === 'once') {
        return !task.lastDoneDate && (!task.dueDate || task.dueDate <= today);
      }
      return task.lastDoneDate !== today;
    });

    const pendingNames = [
      ...pendingTasks.map((task) => task.title),
      ...pendingHabits.map((habit) => habit.name),
    ].filter((name) => typeof name === 'string' && name.trim().length > 0);

    if (pendingNames.length === 0) {
      return;
    }

    const tokensSnap = await db.collection(`users/${uid}/pushTokens`).get();
    const tokens = tokensSnap.docs.map((doc) => doc.id);
    if (tokens.length === 0) {
      return;
    }

    const { title, body } = buildReminderMessage(pendingNames);

    const response = await messaging.sendEachForMulticast({
      tokens,
      notification: { title, body },
      data: { url: '/' },
      webpush: {
        fcmOptions: {
          link: '/',
        },
      },
    });

    console.log(
      `User ${uid}: sent ${response.successCount}/${tokens.length} notifications`
    );

    const staleDeletes = [];
    response.responses.forEach((res, index) => {
      if (
        !res.success &&
        res.error?.code === 'messaging/registration-token-not-registered'
      ) {
        const staleToken = tokens[index];
        staleDeletes.push(
          db.doc(`users/${uid}/pushTokens/${staleToken}`).delete()
        );
      }
    });

    if (staleDeletes.length > 0) {
      await Promise.all(staleDeletes);
      console.log(`User ${uid}: deleted ${staleDeletes.length} stale token(s)`);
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
