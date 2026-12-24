import type { DashboardData, Review, Task } from './types';

export const STORAGE_KEY = 'life_dashboard_2027_v1';
export const OWNER_UID_STORAGE_KEY = 'life_dashboard_2027_uid';
export const REVIEW_BANNER_DISMISSED_KEY =
  'life_dashboard_2027_review_banner_dismissed';

export function hasDashboardContent(data: DashboardData): boolean {
  return (
    data.goals.length > 0 ||
    data.habits.length > 0 ||
    data.tasks.length > 0 ||
    data.transactions.length > 0 ||
    data.journal.length > 0 ||
    data.reviews.length > 0 ||
    data.listItems.length > 0
  );
}

export function loadOwnerUid(): string | null {
  try {
    const uid = window.localStorage.getItem(OWNER_UID_STORAGE_KEY);
    return uid && uid.trim().length > 0 ? uid : null;
  } catch {
    return null;
  }
}

export function saveOwnerUid(uid: string | null): void {
  try {
    if (uid) {
      window.localStorage.setItem(OWNER_UID_STORAGE_KEY, uid);
    } else {
      window.localStorage.removeItem(OWNER_UID_STORAGE_KEY);
    }
  } catch {
    return;
  }
}

export function loadReviewBannerDismissedDate(): string | null {
  try {
    return window.localStorage.getItem(REVIEW_BANNER_DISMISSED_KEY);
  } catch {
    return null;
  }
}

export function saveReviewBannerDismissedDate(dateStr: string): void {
  try {
    window.localStorage.setItem(REVIEW_BANNER_DISMISSED_KEY, dateStr);
  } catch {
    return;
  }
}

export function createInitialData(): DashboardData {
  return {
    version: 1,
    goals: [],
    habits: [],
    habitLogs: [],
    tasks: [],
    transactions: [],
    journal: [],
    reviews: [],
    listItems: [],
    keepStopStart: {
      keep: [],
      stop: [],
      start: [],
    },
    settings: {
      lang: 'ar',
      theme: 'dark',
      reminderTime: '09:00',
    },
  };
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function migrateTask(raw: unknown): Task | null {
  if (!isObject(raw)) {
    return null;
  }
  if (
    typeof raw.id !== 'string' ||
    typeof raw.title !== 'string' ||
    (raw.recurrence !== 'once' &&
      raw.recurrence !== 'daily' &&
      raw.recurrence !== 'weekly' &&
      raw.recurrence !== 'monthly')
  ) {
    return null;
  }

  const migrated: Task = {
    id: raw.id,
    title: raw.title,
    recurrence: raw.recurrence,
  };

  if (typeof raw.dueDate === 'string' && raw.dueDate.length > 0) {
    migrated.dueDate = raw.dueDate;
  }

  if (typeof raw.lastDoneDate === 'string' && raw.lastDoneDate.length > 0) {
    migrated.lastDoneDate = raw.lastDoneDate;
  }

  if (typeof raw.goalId === 'string' && raw.goalId.length > 0) {
    migrated.goalId = raw.goalId;
  }

  return migrated;
}

function sanitizeReview(raw: unknown): Review | null {
  if (!isObject(raw)) {
    return null;
  }
  if (typeof raw.weekStart !== 'string' || raw.weekStart.trim().length === 0) {
    return null;
  }
  return {
    weekStart: raw.weekStart,
    moved: typeof raw.moved === 'string' ? raw.moved : '',
    stalled: typeof raw.stalled === 'string' ? raw.stalled : '',
    next: typeof raw.next === 'string' ? raw.next : '',
  };
}

export function validateDashboardData(raw: unknown): DashboardData | null {
  if (!isObject(raw) || raw.version !== 1) {
    return null;
  }

  const defaults = createInitialData();

  if (
    !Array.isArray(raw.goals) ||
    !Array.isArray(raw.habits) ||
    !Array.isArray(raw.habitLogs) ||
    !Array.isArray(raw.tasks) ||
    !Array.isArray(raw.transactions) ||
    !Array.isArray(raw.journal) ||
    !Array.isArray(raw.listItems) ||
    !isObject(raw.keepStopStart) ||
    !isObject(raw.settings)
  ) {
    return null;
  }

  const kss = raw.keepStopStart;
  if (
    !Array.isArray(kss.keep) ||
    !Array.isArray(kss.stop) ||
    !Array.isArray(kss.start)
  ) {
    return null;
  }

  const s = raw.settings;
  const lang = s.lang === 'en' ? 'en' : 'ar';
  const theme = s.theme === 'light' ? 'light' : 'dark';
  const reminderTime =
    typeof s.reminderTime === 'string' && s.reminderTime.trim().length > 0
      ? s.reminderTime
      : defaults.settings.reminderTime;
  const monthlyBudget =
    typeof s.monthlyBudget === 'number' &&
    Number.isFinite(s.monthlyBudget) &&
    s.monthlyBudget > 0
      ? s.monthlyBudget
      : undefined;

  const tasks = raw.tasks
    .map(migrateTask)
    .filter((task): task is Task => task !== null);

  const reviews = Array.isArray(raw.reviews)
    ? raw.reviews
        .map(sanitizeReview)
        .filter((review): review is Review => review !== null)
    : [];

  return {
    version: 1,
    goals: raw.goals,
    habits: raw.habits,
    habitLogs: raw.habitLogs,
    tasks,
    transactions: raw.transactions,
    journal: raw.journal,
    reviews,
    listItems: raw.listItems,
    keepStopStart: {
      keep: kss.keep.filter((item): item is string => typeof item === 'string'),
      stop: kss.stop.filter((item): item is string => typeof item === 'string'),
      start: kss.start.filter((item): item is string => typeof item === 'string'),
    },
    settings: {
      lang,
      theme,
      reminderTime,
      ...(monthlyBudget !== undefined ? { monthlyBudget } : {}),
    },
  };
}

export function loadDashboardData(): DashboardData {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return createInitialData();
    }
    const parsed: unknown = JSON.parse(raw);
    return validateDashboardData(parsed) ?? createInitialData();
  } catch {
    return createInitialData();
  }
}

export function saveDashboardData(data: DashboardData): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    return;
  }
}
