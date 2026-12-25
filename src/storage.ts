import type {
  BudgetCategory,
  DashboardData,
  RecoveryBackup,
  Review,
  SavingsGoal,
  StudyPlanBlock,
  Task,
  Transaction,
} from './types';

export const STORAGE_KEY = 'life_dashboard_2027_v1';
export const OWNER_UID_STORAGE_KEY = 'life_dashboard_2027_uid';
export const REVIEW_BANNER_DISMISSED_KEY =
  'life_dashboard_2027_review_banner_dismissed';
export const EXAM_BANNER_DISMISSED_KEY =
  'life_dashboard_2027_exam_banners_dismissed';

export function hasDashboardContent(data: DashboardData): boolean {
  return (
    data.goals.length > 0 ||
    data.habits.length > 0 ||
    data.tasks.length > 0 ||
    data.transactions.length > 0 ||
    data.journal.length > 0 ||
    data.reviews.length > 0 ||
    data.listItems.length > 0 ||
    (data.studyPlan?.length ?? 0) > 0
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

export function loadDismissedExamBanners(): string[] {
  try {
    const raw = window.localStorage.getItem(EXAM_BANNER_DISMISSED_KEY);
    if (!raw) {
      return [];
    }
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return [];
    }
    return parsed.filter((item): item is string => typeof item === 'string');
  } catch {
    return [];
  }
}

export function saveDismissedExamBanners(keys: string[]): void {
  try {
    window.localStorage.setItem(
      EXAM_BANNER_DISMISSED_KEY,
      JSON.stringify(keys.slice(-30))
    );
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
    studyPlan: [],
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
      budgetCategories: [],
    },
  };
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

const TASK_TITLE_TIME_PATTERN =
  /(?<![\d:])([01]?\d|2[0-3]):([0-5]\d)(?:\s*[-–—]\s*([01]?\d|2[0-3]):([0-5]\d))?(?![\d:])/;

function padTwo(value: string): string {
  return value.length === 1 ? `0${value}` : value;
}

function extractTimeFromTaskTitle(title: string): {
  title: string;
  startTime: string;
  endTime?: string;
} | null {
  const match = TASK_TITLE_TIME_PATTERN.exec(title);
  if (!match) {
    return null;
  }

  const startTime = `${padTwo(match[1])}:${match[2]}`;
  const endTime =
    match[3] !== undefined && match[4] !== undefined
      ? `${padTwo(match[3])}:${match[4]}`
      : undefined;

  const before = title.slice(0, match.index);
  const after = title.slice(match.index + match[0].length);
  const stripped = `${before} ${after}`
    .replace(/\(\s*\)|\[\s*\]/g, ' ')
    .replace(/\s{2,}/g, ' ')
    .replace(/^[\s\-–—:|·،,]+|[\s\-–—:|·،,]+$/g, '')
    .trim();

  return {
    title: stripped.length > 0 ? stripped : title.trim(),
    startTime,
    endTime,
  };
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

  if (typeof raw.startTime === 'string' && raw.startTime.length > 0) {
    migrated.startTime = raw.startTime;
  }

  if (typeof raw.endTime === 'string' && raw.endTime.length > 0) {
    migrated.endTime = raw.endTime;
  }

  if (typeof raw.updatedAt === 'string' && raw.updatedAt.trim().length > 0) {
    migrated.updatedAt = raw.updatedAt.trim();
  }

  if (!migrated.startTime) {
    const extracted = extractTimeFromTaskTitle(migrated.title);
    if (extracted) {
      migrated.title = extracted.title;
      migrated.startTime = extracted.startTime;
      if (extracted.endTime && !migrated.endTime) {
        migrated.endTime = extracted.endTime;
      }
    }
  }

  return migrated;
}

function migrateTransaction(raw: unknown): Transaction | null {
  if (!isObject(raw)) {
    return null;
  }
  if (
    typeof raw.id !== 'string' ||
    raw.id.trim().length === 0 ||
    typeof raw.date !== 'string' ||
    raw.date.trim().length === 0 ||
    typeof raw.amount !== 'number' ||
    !Number.isFinite(raw.amount) ||
    raw.amount < 0 ||
    (raw.type !== 'income' &&
      raw.type !== 'expense' &&
      raw.type !== 'saving') ||
    typeof raw.category !== 'string'
  ) {
    return null;
  }

  const migrated: Transaction = {
    id: raw.id,
    date: raw.date,
    amount: raw.amount,
    type: raw.type,
    category: raw.category,
  };

  if (typeof raw.note === 'string' && raw.note.length > 0) {
    migrated.note = raw.note;
  }

  if (raw.recurringMonthly === true) {
    migrated.recurringMonthly = true;
  }

  if (
    typeof raw.recurringSourceId === 'string' &&
    raw.recurringSourceId.length > 0
  ) {
    migrated.recurringSourceId = raw.recurringSourceId;
  }

  if (typeof raw.recurringMonth === 'string' && raw.recurringMonth.length > 0) {
    migrated.recurringMonth = raw.recurringMonth;
  }

  if (
    typeof raw.lastGeneratedMonth === 'string' &&
    raw.lastGeneratedMonth.length > 0
  ) {
    migrated.lastGeneratedMonth = raw.lastGeneratedMonth;
  }

  if (typeof raw.updatedAt === 'string' && raw.updatedAt.trim().length > 0) {
    migrated.updatedAt = raw.updatedAt.trim();
  }

  return migrated;
}

function sanitizeBudgetCategory(raw: unknown): BudgetCategory | null {
  if (!isObject(raw)) {
    return null;
  }
  if (
    typeof raw.id !== 'string' ||
    raw.id.trim().length === 0 ||
    typeof raw.label !== 'string' ||
    raw.label.trim().length === 0 ||
    typeof raw.amount !== 'number' ||
    !Number.isFinite(raw.amount) ||
    raw.amount <= 0
  ) {
    return null;
  }
  return {
    id: raw.id,
    label: raw.label,
    amount: raw.amount,
  };
}

function sanitizeStudyPlanBlock(raw: unknown): StudyPlanBlock | null {
  if (!isObject(raw)) {
    return null;
  }
  if (
    typeof raw.id !== 'string' ||
    raw.id.trim().length === 0 ||
    typeof raw.subject !== 'string' ||
    raw.subject.trim().length === 0 ||
    typeof raw.startDate !== 'string' ||
    raw.startDate.trim().length === 0 ||
    typeof raw.endDate !== 'string' ||
    raw.endDate.trim().length === 0 ||
    typeof raw.examDate !== 'string' ||
    raw.examDate.trim().length === 0
  ) {
    return null;
  }
  const block: StudyPlanBlock = {
    id: raw.id,
    subject: raw.subject,
    startDate: raw.startDate,
    endDate: raw.endDate,
    examDate: raw.examDate,
  };
  if (typeof raw.examStartTime === 'string' && raw.examStartTime.trim().length > 0) {
    block.examStartTime = raw.examStartTime.trim();
  }
  if (typeof raw.examEndTime === 'string' && raw.examEndTime.trim().length > 0) {
    block.examEndTime = raw.examEndTime.trim();
  }
  if (typeof raw.updatedAt === 'string' && raw.updatedAt.trim().length > 0) {
    block.updatedAt = raw.updatedAt.trim();
  }
  return block;
}

function sanitizeStringRecord(
  raw: unknown
): Record<string, string> | undefined {
  if (!isObject(raw)) {
    return undefined;
  }
  const result: Record<string, string> = {};
  let count = 0;
  for (const [key, value] of Object.entries(raw)) {
    if (key.trim().length > 0 && typeof value === 'string' && value.length > 0) {
      result[key] = value;
      count += 1;
    }
  }
  return count > 0 ? result : undefined;
}

function sanitizeReview(raw: unknown): Review | null {
  if (!isObject(raw)) {
    return null;
  }
  if (typeof raw.weekStart !== 'string' || raw.weekStart.trim().length === 0) {
    return null;
  }
  const review: Review = {
    weekStart: raw.weekStart,
    moved: typeof raw.moved === 'string' ? raw.moved : '',
    stalled: typeof raw.stalled === 'string' ? raw.stalled : '',
    next: typeof raw.next === 'string' ? raw.next : '',
  };
  if (typeof raw.updatedAt === 'string' && raw.updatedAt.trim().length > 0) {
    review.updatedAt = raw.updatedAt.trim();
  }
  return review;
}

export function stripRecoveryBackup(data: DashboardData): DashboardData {
  if (!data.settings.lastRecoveryBackup) {
    return data;
  }
  const nextSettings = { ...data.settings };
  delete nextSettings.lastRecoveryBackup;
  return {
    ...data,
    settings: nextSettings,
  };
}

function sanitizeSavingsGoal(raw: unknown): SavingsGoal | undefined {
  if (!isObject(raw)) {
    return undefined;
  }
  if (
    typeof raw.year !== 'number' ||
    !Number.isInteger(raw.year) ||
    raw.year < 2000 ||
    raw.year > 2100 ||
    typeof raw.target !== 'number' ||
    !Number.isFinite(raw.target) ||
    raw.target <= 0
  ) {
    return undefined;
  }
  return {
    year: raw.year,
    target: raw.target,
  };
}

function sanitizeRecoveryBackup(raw: unknown): RecoveryBackup | undefined {
  if (!isObject(raw)) {
    return undefined;
  }
  if (typeof raw.savedAt !== 'string' || raw.savedAt.trim().length === 0) {
    return undefined;
  }
  const validatedData = validateDashboardDataInner(raw.data, false);
  if (!validatedData) {
    return undefined;
  }
  return {
    savedAt: raw.savedAt.trim(),
    data: stripRecoveryBackup(validatedData),
  };
}

export function validateDashboardData(raw: unknown): DashboardData | null {
  return validateDashboardDataInner(raw, true);
}

function validateDashboardDataInner(
  raw: unknown,
  includeRecoveryBackup: boolean
): DashboardData | null {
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
  const budgetCategories = Array.isArray(s.budgetCategories)
    ? s.budgetCategories
        .map(sanitizeBudgetCategory)
        .filter((cat): cat is BudgetCategory => cat !== null)
    : [];
  const savingsGoal = sanitizeSavingsGoal(s.savingsGoal);
  const examNotified = sanitizeStringRecord(s.examNotified);
  const pushDailyReminderDate =
    typeof s.pushDailyReminderDate === 'string' &&
    s.pushDailyReminderDate.trim().length > 0
      ? s.pushDailyReminderDate.trim()
      : undefined;
  const pushExamNotified = sanitizeStringRecord(s.pushExamNotified);
  const deleted = sanitizeStringRecord(s.deleted);
  const lastRecoveryBackup = includeRecoveryBackup
    ? sanitizeRecoveryBackup(s.lastRecoveryBackup)
    : undefined;

  const tasks = raw.tasks
    .map(migrateTask)
    .filter((task): task is Task => task !== null);

  const transactions = raw.transactions
    .map(migrateTransaction)
    .filter((tx): tx is Transaction => tx !== null);

  const studyPlan = Array.isArray(raw.studyPlan)
    ? raw.studyPlan
        .map(sanitizeStudyPlanBlock)
        .filter((block): block is StudyPlanBlock => block !== null)
    : [];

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
    studyPlan,
    transactions,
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
      budgetCategories,
      ...(savingsGoal ? { savingsGoal } : {}),
      ...(examNotified ? { examNotified } : {}),
      ...(pushDailyReminderDate ? { pushDailyReminderDate } : {}),
      ...(pushExamNotified ? { pushExamNotified } : {}),
      ...(deleted ? { deleted } : {}),
      ...(lastRecoveryBackup ? { lastRecoveryBackup } : {}),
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
