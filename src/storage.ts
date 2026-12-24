import dayjs from 'dayjs';
import type {
  BudgetCategory,
  DashboardData,
  Review,
  StudyPlanBlock,
  Task,
  Transaction,
} from './types';

export const STORAGE_KEY = 'life_dashboard_2027_v1';
export const OWNER_UID_STORAGE_KEY = 'life_dashboard_2027_uid';
export const REVIEW_BANNER_DISMISSED_KEY =
  'life_dashboard_2027_review_banner_dismissed';

export const DEFAULT_STUDY_PLAN: StudyPlanBlock[] = [
  {
    id: 'study-data-analysis',
    subject: 'تحليل البيانات',
    startDate: '2026-12-24',
    endDate: '2026-12-26',
    examDate: '2026-12-27',
  },
  {
    id: 'study-forecasting',
    subject: 'تقنيات التنبؤ',
    startDate: '2026-12-27',
    endDate: '2026-12-29',
    examDate: '2026-12-30',
  },
  {
    id: 'study-dynamical-systems',
    subject: 'النظم الديناميكية',
    startDate: '2026-12-30',
    endDate: '2027-01-02',
    examDate: '2027-01-03',
  },
  {
    id: 'study-computational-intelligence',
    subject: 'الذكاء الحسابي',
    startDate: '2027-01-03',
    endDate: '2027-01-09',
    examDate: '2027-01-10',
  },
  {
    id: 'study-stochastic-methods',
    subject: 'الطرق العشوائية',
    startDate: '2027-01-10',
    endDate: '2027-01-12',
    examDate: '2027-01-13',
  },
];

export const DEFAULT_BUDGET_CATEGORIES: BudgetCategory[] = [
  { id: 'budget-fixed', label: 'ثابت', amount: 700 },
  { id: 'budget-daily', label: 'مصاريف يومية', amount: 3000 },
  { id: 'budget-savings', label: 'توفير', amount: 1500 },
  { id: 'budget-emergency', label: 'طوارئ', amount: 800 },
];

const DEFAULT_RECURRING_IDS = new Set([
  'rec-salary',
  'rec-omega3',
  'rec-internet',
]);

export function createDefaultStudyPlan(): StudyPlanBlock[] {
  return DEFAULT_STUDY_PLAN.map((block) => ({ ...block }));
}

export function createDefaultBudgetCategories(): BudgetCategory[] {
  return DEFAULT_BUDGET_CATEGORIES.map((category) => ({ ...category }));
}

export function createDefaultRecurringTransactions(
  dateStr = dayjs().format('YYYY-MM-DD')
): Transaction[] {
  return [
    {
      id: 'rec-salary',
      date: dateStr,
      amount: 6000,
      type: 'income',
      category: 'راتب',
      note: 'دخل',
      recurringMonthly: true,
    },
    {
      id: 'rec-omega3',
      date: dateStr,
      amount: 300,
      type: 'expense',
      category: 'صحة',
      note: 'أوميجا ٣',
      recurringMonthly: true,
    },
    {
      id: 'rec-internet',
      date: dateStr,
      amount: 400,
      type: 'expense',
      category: 'فواتير',
      note: 'الإنترنت',
      recurringMonthly: true,
    },
  ];
}

export function hasDashboardContent(data: DashboardData): boolean {
  const hasUserTransactions = data.transactions.some(
    (tx) => !DEFAULT_RECURRING_IDS.has(tx.id)
  );
  return (
    data.goals.length > 0 ||
    data.habits.length > 0 ||
    data.tasks.length > 0 ||
    hasUserTransactions ||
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
    studyPlan: createDefaultStudyPlan(),
    transactions: createDefaultRecurringTransactions(),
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
      budgetCategories: createDefaultBudgetCategories(),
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

  if (typeof raw.startTime === 'string' && raw.startTime.length > 0) {
    migrated.startTime = raw.startTime;
  }

  if (typeof raw.endTime === 'string' && raw.endTime.length > 0) {
    migrated.endTime = raw.endTime;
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
    (raw.type !== 'income' && raw.type !== 'expense') ||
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
  return {
    id: raw.id,
    subject: raw.subject,
    startDate: raw.startDate,
    endDate: raw.endDate,
    examDate: raw.examDate,
  };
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
  const budgetCategories = Array.isArray(s.budgetCategories)
    ? s.budgetCategories
        .map(sanitizeBudgetCategory)
        .filter((cat): cat is BudgetCategory => cat !== null)
    : [];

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
