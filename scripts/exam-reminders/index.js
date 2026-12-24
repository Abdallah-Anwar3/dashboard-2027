import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { initializeApp, cert } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { getMessaging } from 'firebase-admin/messaging';

const MS_PER_DAY = 86_400_000;
const PRUNE_DAYS = 30;
const NOT_REGISTERED_CODE = 'messaging/registration-token-not-registered';

export function getCairoToday(now = new Date()) {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Africa/Cairo',
  }).format(now);
}

export function parseIsoDateUtc(dateStr) {
  if (typeof dateStr !== 'string') {
    return null;
  }
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(dateStr.trim());
  if (!match) {
    return null;
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const utcMs = Date.UTC(year, month - 1, day);
  const check = new Date(utcMs);
  if (
    check.getUTCFullYear() !== year ||
    check.getUTCMonth() !== month - 1 ||
    check.getUTCDate() !== day
  ) {
    return null;
  }
  return utcMs;
}

export function diffCalendarDays(targetDateStr, fromDateStr) {
  const targetMs = parseIsoDateUtc(targetDateStr);
  const fromMs = parseIsoDateUtc(fromDateStr);
  if (targetMs === null || fromMs === null) {
    return null;
  }
  return Math.round((targetMs - fromMs) / MS_PER_DAY);
}

export function examNotifiedKey(blockId, examDate, days) {
  return `${blockId}:${examDate}:${days}`;
}

export function buildExamNotification(block, days) {
  const subject = block.subject.trim();
  const title =
    days === 1
      ? `امتحان ${subject} بكرة`
      : `امتحان ${subject} بعد يومين`;

  const startTime =
    typeof block.examStartTime === 'string' ? block.examStartTime.trim() : '';
  const body = startTime
    ? `${block.examDate} · ${startTime}`
    : block.examDate;

  return { title, body };
}

export function pruneExamNotified(existingMap, todayStr) {
  const next = {};
  if (!existingMap || typeof existingMap !== 'object' || Array.isArray(existingMap)) {
    return next;
  }
  for (const [key, value] of Object.entries(existingMap)) {
    if (typeof value !== 'string' || !key) {
      continue;
    }
    const ageDays = diffCalendarDays(todayStr, value);
    if (ageDays === null || ageDays <= PRUNE_DAYS) {
      next[key] = value;
    }
  }
  return next;
}

export async function runExamReminders({ db, messaging, now = new Date() }) {
  const today = getCairoToday(now);
  let usersScanned = 0;
  let messagesSent = 0;
  let tokensRemoved = 0;

  const userDocRefs = await db.collection('users').listDocuments();

  for (const userRef of userDocRefs) {
    usersScanned += 1;

    try {
      const mainRef = userRef.collection('dashboard').doc('main');
      const mainSnap = await mainRef.get();
      if (!mainSnap.exists) {
        continue;
      }

      const data = mainSnap.data() ?? {};
      const studyPlan = Array.isArray(data.studyPlan) ? data.studyPlan : [];
      if (studyPlan.length === 0) {
        continue;
      }

      const rawExamNotified =
        data.settings &&
        typeof data.settings === 'object' &&
        !Array.isArray(data.settings) &&
        data.settings.examNotified &&
        typeof data.settings.examNotified === 'object' &&
        !Array.isArray(data.settings.examNotified)
          ? data.settings.examNotified
          : {};

      const dueBlocks = [];
      for (const block of studyPlan) {
        if (
          !block ||
          typeof block.id !== 'string' ||
          block.id.trim().length === 0 ||
          typeof block.subject !== 'string' ||
          block.subject.trim().length === 0 ||
          typeof block.examDate !== 'string' ||
          block.examDate.trim().length === 0
        ) {
          continue;
        }

        const days = diffCalendarDays(block.examDate, today);
        if (days !== 1 && days !== 2) {
          continue;
        }

        const key = examNotifiedKey(block.id.trim(), block.examDate.trim(), days);
        if (Object.prototype.hasOwnProperty.call(rawExamNotified, key)) {
          continue;
        }

        dueBlocks.push({ block, days, key });
      }

      if (dueBlocks.length === 0) {
        continue;
      }

      const tokensSnap = await userRef.collection('pushTokens').get();
      const tokenEntries = tokensSnap.docs
        .map((tokenDoc) => {
          const docData = tokenDoc.data();
          const token =
            docData &&
            typeof docData.token === 'string' &&
            docData.token.trim().length > 0
              ? docData.token.trim()
              : tokenDoc.id;
          return { docRef: tokenDoc.ref, token };
        })
        .filter((entry) => entry.token.length > 0);

      if (tokenEntries.length === 0) {
        continue;
      }

      const deadDocRefs = new Map();
      const sentKeys = [];

      for (const { block, days, key } of dueBlocks) {
        const activeEntries = tokenEntries.filter(
          (entry) => !deadDocRefs.has(entry.docRef.path)
        );
        if (activeEntries.length === 0) {
          break;
        }

        const { title, body } = buildExamNotification(block, days);
        let blockSent = 0;

        for (const entry of activeEntries) {
          try {
            await messaging.send({
              token: entry.token,
              notification: { title, body },
              data: { url: '/' },
              webpush: {
                fcmOptions: {
                  link: '/',
                },
              },
            });
            blockSent += 1;
            messagesSent += 1;
          } catch (sendError) {
            if (sendError?.code === NOT_REGISTERED_CODE) {
              deadDocRefs.set(entry.docRef.path, entry.docRef);
            }
          }
        }

        if (blockSent > 0) {
          sentKeys.push(key);
        }
      }

      if (deadDocRefs.size > 0) {
        for (const docRef of deadDocRefs.values()) {
          await docRef.delete();
          tokensRemoved += 1;
        }
      }

      if (sentKeys.length > 0) {
        const nextExamNotified = pruneExamNotified(rawExamNotified, today);
        for (const key of sentKeys) {
          nextExamNotified[key] = today;
        }
        await mainRef.update({
          'settings.examNotified': nextExamNotified,
        });
      }
    } catch {
      continue;
    }
  }

  return { usersScanned, messagesSent, tokensRemoved };
}

function initFirebaseFromEnv() {
  const rawServiceAccount = process.env.FIREBASE_SERVICE_ACCOUNT;
  if (!rawServiceAccount || rawServiceAccount.trim().length === 0) {
    throw new Error('Missing FIREBASE_SERVICE_ACCOUNT');
  }

  const serviceAccount = JSON.parse(rawServiceAccount);
  const app = initializeApp({
    credential: cert(serviceAccount),
  });

  return {
    db: getFirestore(app),
    messaging: getMessaging(app),
  };
}

async function main() {
  let services;
  try {
    services = initFirebaseFromEnv();
  } catch {
    console.error('Failed to initialize Firebase Admin SDK.');
    process.exit(1);
  }

  const summary = await runExamReminders(services);
  console.log(
    `Summary: users scanned=${summary.usersScanned}, messages sent=${summary.messagesSent}, tokens removed=${summary.tokensRemoved}`
  );
}

const isEntrypoint =
  typeof process.argv[1] === 'string' &&
  import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;

if (isEntrypoint) {
  main().catch(() => {
    console.error('Exam reminder job failed.');
    process.exit(1);
  });
}
