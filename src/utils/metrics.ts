import dayjs from 'dayjs';
import 'dayjs/locale/ar';
import 'dayjs/locale/en';
import type {
  Goal,
  Habit,
  HabitLog,
  Language,
  Task,
  Transaction,
} from '../types';

export function todayKey(): string {
  return dayjs().format('YYYY-MM-DD');
}

export function formatLongDate(dateStr: string, lang: Language): string {
  return dayjs(dateStr)
    .locale(lang)
    .format(lang === 'ar' ? 'dddd، D MMMM YYYY' : 'dddd, MMMM D, YYYY');
}

export function formatShortDate(dateStr: string, lang: Language): string {
  return dayjs(dateStr).locale(lang).format('D MMM YYYY');
}

export function computeYear2027Metrics(referenceDate = dayjs()): {
  daysRemaining: number;
  daysUntilStart: number;
  progressPercent: number;
} {
  const start = dayjs('2027-01-01').startOf('day');
  const end = dayjs('2027-12-31').startOf('day');
  const today = referenceDate.startOf('day');
  const totalDays = end.diff(start, 'day') + 1;

  if (today.isBefore(start)) {
    return {
      daysRemaining: totalDays,
      daysUntilStart: start.diff(today, 'day'),
      progressPercent: 0,
    };
  }

  if (today.isAfter(end)) {
    return {
      daysRemaining: 0,
      daysUntilStart: 0,
      progressPercent: 100,
    };
  }

  const daysRemaining = end.diff(today, 'day');
  const elapsed = totalDays - daysRemaining;
  const progressPercent = Math.min(
    100,
    Math.max(0, Math.round((elapsed / totalDays) * 100))
  );

  return {
    daysRemaining,
    daysUntilStart: 0,
    progressPercent,
  };
}

export function computeGoalPercent(goal: Goal): number {
  if (goal.target <= 0) {
    return 0;
  }
  return Math.min(100, Math.max(0, Math.round((goal.current / goal.target) * 100)));
}

export function isTaskDone(task: Task, todayStr: string): boolean {
  if (task.recurrence === 'once') {
    return Boolean(task.lastDoneDate);
  }
  return task.lastDoneDate === todayStr;
}

export function getWeekDates(weekOffset: number): string[] {
  const today = dayjs().startOf('day');
  const daysSinceMonday = (today.day() + 6) % 7;
  const monday = today
    .subtract(daysSinceMonday, 'day')
    .add(weekOffset * 7, 'day');

  return Array.from({ length: 7 }, (_, index) =>
    monday.add(index, 'day').format('YYYY-MM-DD')
  );
}

export function computeHabitStreak(habit: Habit, logs: HabitLog[]): number {
  const habitDates = new Set(
    logs.filter((log) => log.habitId === habit.id).map((log) => log.date)
  );

  if (habitDates.size === 0) {
    return 0;
  }

  if (habit.cadence === 'daily') {
    let cursor = dayjs().startOf('day');
    if (!habitDates.has(cursor.format('YYYY-MM-DD'))) {
      cursor = cursor.subtract(1, 'day');
    }
    let streak = 0;
    while (habitDates.has(cursor.format('YYYY-MM-DD'))) {
      streak += 1;
      cursor = cursor.subtract(1, 'day');
    }
    return streak;
  }

  const weekKey = (d: dayjs.Dayjs): string => {
    const daysSinceMonday = (d.day() + 6) % 7;
    return d.startOf('day').subtract(daysSinceMonday, 'day').format('YYYY-MM-DD');
  };

  const completedWeeks = new Set(
    Array.from(habitDates).map((dateStr) => weekKey(dayjs(dateStr)))
  );

  let cursor = dayjs().startOf('day');
  if (!completedWeeks.has(weekKey(cursor))) {
    cursor = cursor.subtract(7, 'day');
  }
  let streak = 0;
  while (completedWeeks.has(weekKey(cursor))) {
    streak += 1;
    cursor = cursor.subtract(7, 'day');
  }
  return streak;
}

export function computeDayCompletionPercent(
  dateStr: string,
  habits: Habit[],
  logs: HabitLog[]
): number {
  if (habits.length === 0) {
    return 0;
  }
  const habitIds = new Set(habits.map((h) => h.id));
  const completedCount = new Set(
    logs
      .filter((log) => log.date === dateStr && habitIds.has(log.habitId))
      .map((log) => log.habitId)
  ).size;

  return Math.round((completedCount / habits.length) * 100);
}

export function getTasksDueToday(tasks: Task[], todayStr: string): Task[] {
  const due = tasks.filter((task) => {
    if (task.recurrence !== 'once') {
      return true;
    }
    if (!task.dueDate) {
      return true;
    }
    return task.dueDate <= todayStr;
  });

  return [...due].sort((a, b) => {
    const aDone = isTaskDone(a, todayStr);
    const bDone = isTaskDone(b, todayStr);
    if (aDone !== bDone) {
      return aDone ? 1 : -1;
    }
    if (a.dueDate && b.dueDate) {
      return a.dueDate.localeCompare(b.dueDate);
    }
    if (a.dueDate) {
      return -1;
    }
    if (b.dueDate) {
      return 1;
    }
    return 0;
  });
}

export function computeMonthFinancials(
  transactions: Transaction[],
  referenceMonth = dayjs().format('YYYY-MM')
): { income: number; expense: number; balance: number } {
  let income = 0;
  let expense = 0;

  for (const tx of transactions) {
    if (tx.date.slice(0, 7) !== referenceMonth) {
      continue;
    }
    if (tx.type === 'income') {
      income += tx.amount;
    } else {
      expense += tx.amount;
    }
  }

  return {
    income,
    expense,
    balance: income - expense,
  };
}

export interface MonthlyChartDatum {
  monthKey: string;
  label: string;
  income: number;
  expense: number;
}

export function computeMonthlySeries(
  transactions: Transaction[],
  lang: Language,
  year = dayjs().year()
): MonthlyChartDatum[] {
  const buckets = Array.from({ length: 12 }, (_, index) => {
    const monthDate = dayjs().year(year).month(index).date(1);
    return {
      monthKey: monthDate.format('YYYY-MM'),
      label: monthDate.locale(lang).format('MMM'),
      income: 0,
      expense: 0,
    };
  });

  const bucketMap = new Map(buckets.map((b) => [b.monthKey, b]));

  for (const tx of transactions) {
    const bucket = bucketMap.get(tx.date.slice(0, 7));
    if (!bucket) {
      continue;
    }
    if (tx.type === 'income') {
      bucket.income += tx.amount;
    } else {
      bucket.expense += tx.amount;
    }
  }

  return buckets;
}

export function formatAmount(amount: number, lang: Language): string {
  return new Intl.NumberFormat(lang === 'ar' ? 'ar-EG-u-nu-latn' : 'en-US', {
    maximumFractionDigits: 2,
  }).format(amount);
}

export function createId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}
