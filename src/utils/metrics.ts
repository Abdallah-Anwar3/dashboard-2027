import dayjs from 'dayjs';
import 'dayjs/locale/ar';
import 'dayjs/locale/en';
import type {
  BudgetCategory,
  DashboardData,
  Goal,
  Habit,
  HabitLog,
  JournalEntry,
  Language,
  ListKind,
  MoodScore,
  Review,
  SavingsGoal,
  ScreenId,
  StudyPlanBlock,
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

function mondayOfWeek(d: dayjs.Dayjs): string {
  const daysSinceMonday = (d.day() + 6) % 7;
  return d.startOf('day').subtract(daysSinceMonday, 'day').format('YYYY-MM-DD');
}

export function isTaskDone(task: Task, todayStr: string): boolean {
  if (!task.lastDoneDate) {
    return false;
  }
  switch (task.recurrence) {
    case 'once':
      return true;
    case 'daily':
      return task.lastDoneDate === todayStr;
    case 'weekly':
      return (
        mondayOfWeek(dayjs(task.lastDoneDate)) === mondayOfWeek(dayjs(todayStr))
      );
    case 'monthly': {
      const done = dayjs(task.lastDoneDate);
      const today = dayjs(todayStr);
      return done.year() === today.year() && done.month() === today.month();
    }
  }
}

export function isTaskOverdue(task: Task, todayStr: string): boolean {
  if (task.recurrence !== 'once' || task.lastDoneDate || !task.dueDate) {
    return false;
  }
  return dayjs(task.dueDate)
    .startOf('day')
    .isBefore(dayjs(todayStr).startOf('day'));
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

export function getHabitWeeklyTarget(habit: Habit): number {
  if (
    typeof habit.targetPerWeek === 'number' &&
    Number.isFinite(habit.targetPerWeek) &&
    habit.targetPerWeek >= 1
  ) {
    return Math.min(7, Math.floor(habit.targetPerWeek));
  }
  return 1;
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

  const target = getHabitWeeklyTarget(habit);
  const countsByWeek = new Map<string, number>();
  for (const dateStr of habitDates) {
    const weekKey = mondayOfWeek(dayjs(dateStr));
    countsByWeek.set(weekKey, (countsByWeek.get(weekKey) ?? 0) + 1);
  }

  const completedWeeks = new Set<string>();
  for (const [weekKey, count] of countsByWeek) {
    if (count >= target) {
      completedWeeks.add(weekKey);
    }
  }

  let cursor = dayjs().startOf('day');
  if (!completedWeeks.has(mondayOfWeek(cursor))) {
    cursor = cursor.subtract(7, 'day');
  }
  let streak = 0;
  while (completedWeeks.has(mondayOfWeek(cursor))) {
    streak += 1;
    cursor = cursor.subtract(7, 'day');
  }
  return streak;
}

export function computeDailyHabitCounts(
  dateStr: string,
  habits: Habit[],
  logs: HabitLog[]
): { completed: number; total: number } {
  // Only active (non-archived) daily-cadence habits apply to a single day's completion percentage; weekly habits are excluded.
  const applicableHabits = habits.filter(
    (h) => !h.archivedAt && h.cadence === 'daily'
  );
  if (applicableHabits.length === 0) {
    return { completed: 0, total: 0 };
  }
  const habitIds = new Set(applicableHabits.map((h) => h.id));
  const completed = new Set(
    logs
      .filter((log) => log.date === dateStr && habitIds.has(log.habitId))
      .map((log) => log.habitId)
  ).size;

  return { completed, total: applicableHabits.length };
}

export function computeDayCompletionPercent(
  dateStr: string,
  habits: Habit[],
  logs: HabitLog[]
): number {
  const { completed, total } = computeDailyHabitCounts(dateStr, habits, logs);
  if (total === 0) {
    return 0;
  }
  return Math.round((completed / total) * 100);
}

export function formatTaskTimeRange(
  startTime?: string,
  endTime?: string
): string | null {
  const start = startTime?.trim();
  const end = endTime?.trim();
  if (start && end) {
    return `${start} - ${end}`;
  }
  if (start) {
    return start;
  }
  if (end) {
    return end;
  }
  return null;
}

export function getCompletedTasks(tasks: Task[], todayStr: string): Task[] {
  return tasks
    .filter((task) => isTaskDone(task, todayStr))
    .sort((a, b) => {
      const doneCmp = (b.lastDoneDate ?? '').localeCompare(
        a.lastDoneDate ?? ''
      );
      if (doneCmp !== 0) {
        return doneCmp;
      }
      return a.title.localeCompare(b.title);
    });
}

export function countTasksCompletedToday(
  tasks: Task[],
  todayStr: string
): number {
  const uniqueIds = new Set<string>();
  for (const task of tasks) {
    if (task.lastDoneDate === todayStr) {
      uniqueIds.add(task.id);
    }
  }
  return uniqueIds.size;
}

export function getTasksDueToday(tasks: Task[], todayStr: string): Task[] {
  const due = tasks.filter((task) => {
    if (task.recurrence !== 'once') {
      return true;
    }
    if (!task.dueDate) {
      return false;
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
      const dateCmp = a.dueDate.localeCompare(b.dueDate);
      if (dateCmp !== 0) {
        return dateCmp;
      }
    }
    if (a.dueDate && !b.dueDate) {
      return -1;
    }
    if (!a.dueDate && b.dueDate) {
      return 1;
    }
    if (a.startTime && b.startTime) {
      return a.startTime.localeCompare(b.startTime);
    }
    if (a.startTime) {
      return -1;
    }
    if (b.startTime) {
      return 1;
    }
    return 0;
  });
}

export function getOpenTasksWithoutDueDate(
  tasks: Task[],
  todayStr: string
): Task[] {
  const open = tasks.filter(
    (task) => task.recurrence === 'once' && !task.dueDate
  );

  return [...open].sort((a, b) => {
    const aDone = isTaskDone(a, todayStr);
    const bDone = isTaskDone(b, todayStr);
    if (aDone !== bDone) {
      return aDone ? 1 : -1;
    }
    return 0;
  });
}

export function computeMonthFinancials(
  transactions: Transaction[],
  referenceMonth = dayjs().format('YYYY-MM')
): { income: number; expense: number; saved: number; balance: number } {
  let income = 0;
  let expense = 0;
  let saved = 0;

  for (const tx of transactions) {
    if (tx.date.slice(0, 7) !== referenceMonth) {
      continue;
    }
    if (tx.type === 'income') {
      income += tx.amount;
    } else if (tx.type === 'expense') {
      expense += tx.amount;
    } else if (tx.type === 'saving') {
      saved += tx.amount;
    }
  }

  return {
    income,
    expense,
    saved,
    balance: income - expense - saved,
  };
}

export function computeMonthlySaved(
  transactions: Transaction[],
  referenceMonth = dayjs().format('YYYY-MM')
): number {
  let saved = 0;
  for (const tx of transactions) {
    if (tx.type === 'saving' && tx.date.slice(0, 7) === referenceMonth) {
      saved += tx.amount;
    }
  }
  return saved;
}

export function computeTotalSaved(
  transactions: Transaction[],
  year?: number
): number {
  const yearPrefix = year !== undefined ? String(year) : null;
  let total = 0;
  for (const tx of transactions) {
    if (tx.type !== 'saving') {
      continue;
    }
    if (yearPrefix !== null && tx.date.slice(0, 4) !== yearPrefix) {
      continue;
    }
    total += tx.amount;
  }
  return total;
}

export type SavingsPaceStatus = 'ahead' | 'behind' | 'on_track';

export interface SavingsGoalProgress {
  year: number;
  target: number;
  monthlyTarget: number;
  totalSaved: number;
  remaining: number;
  percent: number;
  elapsedMonths: number;
  expectedByNow: number;
  paceDiff: number;
  paceStatus: SavingsPaceStatus;
}

export function computeSavingsGoalProgress(
  transactions: Transaction[],
  goal: SavingsGoal | undefined,
  referenceDateStr: string = todayKey()
): SavingsGoalProgress | null {
  if (!goal || !Number.isFinite(goal.target) || goal.target <= 0) {
    return null;
  }

  const totalSaved = computeTotalSaved(transactions, goal.year);
  const monthlyTarget = goal.target / 12;
  const remaining = Math.max(0, goal.target - totalSaved);
  const percent = Math.round((totalSaved / goal.target) * 100);

  const ref = dayjs(referenceDateStr);
  const refYear = ref.year();
  const refMonth = ref.month() + 1;
  const elapsedMonths =
    refYear < goal.year ? 0 : refYear > goal.year ? 12 : refMonth;

  const expectedByNow = monthlyTarget * elapsedMonths;
  const paceDiff = totalSaved - expectedByNow;
  const paceStatus: SavingsPaceStatus =
    Math.abs(paceDiff) < 0.01
      ? 'on_track'
      : paceDiff > 0
        ? 'ahead'
        : 'behind';

  return {
    year: goal.year,
    target: goal.target,
    monthlyTarget,
    totalSaved,
    remaining,
    percent,
    elapsedMonths,
    expectedByNow,
    paceDiff,
    paceStatus,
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
    } else if (tx.type === 'expense') {
      bucket.expense += tx.amount;
    }
  }

  return buckets;
}

export function isFriday(dateStr = todayKey()): boolean {
  return dayjs(dateStr).day() === 5;
}

export function getReviewWeekRange(referenceDate = dayjs()): {
  weekStart: string;
  weekEnd: string;
} {
  const day = referenceDate.startOf('day');
  const daysSinceFriday = (day.day() + 2) % 7;
  const friday = day.subtract(daysSinceFriday, 'day');
  const thursday = friday.add(6, 'day');
  return {
    weekStart: friday.format('YYYY-MM-DD'),
    weekEnd: thursday.format('YYYY-MM-DD'),
  };
}

export interface WeeklyReviewSummary {
  habitsCompleted: number;
  habitsPossible: number;
  habitsPercent: number;
  tasksDone: number;
  movedGoals: Goal[];
  expenses: number;
  saved: number;
}

export function computeWeeklyReviewSummary(
  habits: Habit[],
  habitLogs: HabitLog[],
  tasks: Task[],
  goals: Goal[],
  weekStart: string,
  weekEnd: string,
  transactions: Transaction[] = []
): WeeklyReviewSummary {
  let habitsCompleted = 0;
  let habitsPossible = 0;

  const activeHabits = habits.filter((habit) => !habit.archivedAt);

  for (const habit of activeHabits) {
    const weekDatesForHabit = new Set(
      habitLogs
        .filter(
          (log) =>
            log.habitId === habit.id &&
            log.date >= weekStart &&
            log.date <= weekEnd
        )
        .map((log) => log.date)
    );

    if (habit.cadence === 'daily') {
      habitsPossible += 7;
      habitsCompleted += weekDatesForHabit.size;
    } else {
      const target = getHabitWeeklyTarget(habit);
      habitsPossible += target;
      habitsCompleted += Math.min(weekDatesForHabit.size, target);
    }
  }

  const habitsPercent =
    habitsPossible > 0
      ? Math.round((habitsCompleted / habitsPossible) * 100)
      : 0;

  const tasksDone = tasks.filter(
    (task) =>
      Boolean(task.lastDoneDate) &&
      (task.lastDoneDate as string) >= weekStart &&
      (task.lastDoneDate as string) <= weekEnd
  ).length;

  const movedGoals = goals.filter(
    (goal) =>
      Boolean(goal.lastProgressDate) &&
      (goal.lastProgressDate as string) >= weekStart &&
      (goal.lastProgressDate as string) <= weekEnd
  );

  let expenses = 0;
  let saved = 0;
  for (const tx of transactions) {
    if (tx.date < weekStart || tx.date > weekEnd) {
      continue;
    }
    if (tx.type === 'expense') {
      expenses += tx.amount;
    } else if (tx.type === 'saving') {
      saved += tx.amount;
    }
  }

  return {
    habitsCompleted,
    habitsPossible,
    habitsPercent,
    tasksDone,
    movedGoals,
    expenses,
    saved,
  };
}

export interface CommitmentItem {
  id: string;
  kind: 'task' | 'goal';
  title: string;
  dueDate: string;
  daysLeft: number;
  startTime?: string;
  endTime?: string;
}

export function computeCommitments(
  tasks: Task[],
  goals: Goal[],
  todayStr: string
): CommitmentItem[] {
  const today = dayjs(todayStr).startOf('day');
  const items: CommitmentItem[] = [];

  for (const task of tasks) {
    if (task.recurrence !== 'once' || task.lastDoneDate || !task.dueDate) {
      continue;
    }
    const daysLeft = dayjs(task.dueDate).startOf('day').diff(today, 'day');
    if (daysLeft <= 7) {
      items.push({
        id: task.id,
        kind: 'task',
        title: task.title,
        dueDate: task.dueDate,
        daysLeft,
        startTime: task.startTime,
        endTime: task.endTime,
      });
    }
  }

  for (const goal of goals) {
    if (!goal.deadline || computeGoalPercent(goal) >= 100) {
      continue;
    }
    const daysLeft = dayjs(goal.deadline).startOf('day').diff(today, 'day');
    if (daysLeft <= 30) {
      items.push({
        id: goal.id,
        kind: 'goal',
        title: goal.title,
        dueDate: goal.deadline,
        daysLeft,
      });
    }
  }

  return items.sort((a, b) => a.dueDate.localeCompare(b.dueDate));
}

export function sortStudyPlan(
  studyPlan: StudyPlanBlock[] | undefined
): StudyPlanBlock[] {
  if (!studyPlan || studyPlan.length === 0) {
    return [];
  }
  return [...studyPlan].sort((a, b) => {
    const startCmp = a.startDate.localeCompare(b.startDate);
    if (startCmp !== 0) {
      return startCmp;
    }
    return a.examDate.localeCompare(b.examDate);
  });
}

export function getStudyBlockForDate(
  studyPlan: StudyPlanBlock[] | undefined,
  dateStr: string
): { block: StudyPlanBlock; daysUntilExam: number } | null {
  const sorted = sortStudyPlan(studyPlan);
  const block = sorted.find(
    (item) => item.startDate <= dateStr && dateStr <= item.endDate
  );
  if (!block) {
    return null;
  }
  const daysUntilExam = dayjs(block.examDate)
    .startOf('day')
    .diff(dayjs(dateStr).startOf('day'), 'day');
  return { block, daysUntilExam };
}

export interface NearestExamCountdown {
  block: StudyPlanBlock;
  daysLeft: number;
  days: number;
  hours: number;
  minutes: number;
  hasStartTime: boolean;
}

function getExamTargetDate(block: StudyPlanBlock): dayjs.Dayjs {
  const start = block.examStartTime?.trim();
  if (start && /^([01]?\d|2[0-3]):[0-5]\d$/.test(start)) {
    const normalized = start.length === 4 ? `0${start}` : start;
    return dayjs(`${block.examDate}T${normalized}:00`);
  }
  return dayjs(block.examDate).startOf('day');
}

export function getNearestUpcomingExam(
  studyPlan: StudyPlanBlock[] | undefined,
  nowInput: Date | string = new Date()
): NearestExamCountdown | null {
  if (!studyPlan || studyPlan.length === 0) {
    return null;
  }
  const now = dayjs(nowInput);
  const todayStr = now.format('YYYY-MM-DD');
  const todayStart = now.startOf('day');
  const nowMs = now.valueOf();

  const candidates = studyPlan
    .map((block) => {
      const target = getExamTargetDate(block);
      const calendarDaysLeft = dayjs(block.examDate)
        .startOf('day')
        .diff(todayStart, 'day');
      const hasStartTime = Boolean(
        block.examStartTime?.trim() &&
          /^([01]?\d|2[0-3]):[0-5]\d$/.test(block.examStartTime.trim())
      );
      return { block, target, calendarDaysLeft, hasStartTime };
    })
    .filter(({ calendarDaysLeft, hasStartTime, target }) => {
      if (calendarDaysLeft > 0) {
        return true;
      }
      if (calendarDaysLeft === 0) {
        return !hasStartTime || target.valueOf() > nowMs;
      }
      return false;
    })
    .sort((a, b) => {
      const diff = a.target.valueOf() - b.target.valueOf();
      if (diff !== 0) {
        return diff;
      }
      const dateCmp = a.block.examDate.localeCompare(b.block.examDate);
      if (dateCmp !== 0) {
        return dateCmp;
      }
      return (a.block.examStartTime ?? '').localeCompare(
        b.block.examStartTime ?? ''
      );
    });

  const nearest = candidates[0];
  if (!nearest) {
    return null;
  }

  const diffMs = Math.max(0, nearest.target.valueOf() - nowMs);
  const totalHours = Math.floor(diffMs / 3_600_000);
  const days = Math.floor(totalHours / 24);
  const hours = totalHours % 24;
  const minutes = Math.floor((diffMs % 3_600_000) / 60_000);

  return {
    block: nearest.block,
    daysLeft:
      nearest.block.examDate === todayStr ? 0 : nearest.calendarDaysLeft,
    days,
    hours,
    minutes,
    hasStartTime: nearest.hasStartTime,
  };
}

export interface UpcomingExamReminder {
  block: StudyPlanBlock;
  daysLeft: 1 | 2;
}

export function examReminderDedupeKey(
  blockId: string,
  daysLeft: 1 | 2,
  todayStr: string
): string {
  return `${blockId}_${daysLeft}_${todayStr}`;
}

export function getUpcomingExamReminders(
  studyPlan: StudyPlanBlock[] | undefined,
  todayStr: string
): UpcomingExamReminder[] {
  if (!studyPlan || studyPlan.length === 0) {
    return [];
  }
  const todayStart = dayjs(todayStr).startOf('day');
  const reminders: UpcomingExamReminder[] = [];

  for (const block of studyPlan) {
    const diff = dayjs(block.examDate).startOf('day').diff(todayStart, 'day');
    if (diff === 1 || diff === 2) {
      reminders.push({ block, daysLeft: diff });
    }
  }

  return reminders.sort((a, b) => {
    const dateCmp = a.block.examDate.localeCompare(b.block.examDate);
    if (dateCmp !== 0) {
      return dateCmp;
    }
    return (a.block.examStartTime ?? '').localeCompare(
      b.block.examStartTime ?? ''
    );
  });
}

export interface ReviewAutoFillSuggestions {
  moved: string;
  stalled: string;
  next: string;
}

export function computeReviewAutoFill(
  habits: Habit[],
  habitLogs: HabitLog[],
  tasks: Task[],
  summary: WeeklyReviewSummary,
  weekStart: string,
  weekEnd: string
): ReviewAutoFillSuggestions {
  const moved = summary.movedGoals.map((goal) => goal.title).join('\n');

  const stalledHabits = habits
    .filter((habit) => !habit.archivedAt)
    .filter((habit) => {
      const loggedDays = new Set(
        habitLogs
          .filter(
            (log) =>
              log.habitId === habit.id &&
              log.date >= weekStart &&
              log.date <= weekEnd
          )
          .map((log) => log.date)
      ).size;

      const possible =
        habit.cadence === 'daily' ? 7 : getHabitWeeklyTarget(habit);
      const completed = Math.min(loggedDays, possible);
      return completed / possible < 0.5;
    });
  const stalled = stalledHabits.map((habit) => habit.name).join('\n');

  const nextWeekStart = dayjs(weekEnd).add(1, 'day').format('YYYY-MM-DD');
  const nextWeekEnd = dayjs(weekEnd).add(7, 'day').format('YYYY-MM-DD');

  const openNextWeekTasks = tasks
    .filter((task) => {
      if (task.recurrence === 'once') {
        if (task.lastDoneDate) {
          return false;
        }
        return !task.dueDate || task.dueDate <= nextWeekEnd;
      }
      return !isTaskDone(task, nextWeekStart);
    })
    .sort((a, b) => {
      if (a.dueDate && b.dueDate) {
        return a.dueDate.localeCompare(b.dueDate);
      }
      if (a.dueDate) {
        return -1;
      }
      if (b.dueDate) {
        return 1;
      }
      if (a.recurrence === 'once' && b.recurrence !== 'once') {
        return -1;
      }
      if (a.recurrence !== 'once' && b.recurrence === 'once') {
        return 1;
      }
      return 0;
    })
    .slice(0, 3);

  const next = openNextWeekTasks.map((task) => task.title).join('\n');

  return { moved, stalled, next };
}

export const DAY_CLOSE_MARKER = 'قفل اليوم:';

export function extractDayCloseLine(journalText: string): string {
  const lines = journalText.split('\n');
  const match = lines.find((line) => line.startsWith(DAY_CLOSE_MARKER));
  if (!match) {
    return '';
  }
  return match.slice(DAY_CLOSE_MARKER.length).trim();
}

export function upsertDayCloseLine(
  existingText: string,
  closeText: string
): string {
  const trimmedClose = closeText.trim();
  if (!trimmedClose) {
    return existingText;
  }
  const formattedLine = `${DAY_CLOSE_MARKER} ${trimmedClose}`;
  if (!existingText.trim()) {
    return formattedLine;
  }

  const lines = existingText.split('\n');
  const existingIndex = lines.findIndex((line) =>
    line.startsWith(DAY_CLOSE_MARKER)
  );
  if (existingIndex !== -1) {
    lines[existingIndex] = formattedLine;
    return lines.join('\n');
  }

  return `${existingText.trimEnd()}\n${formattedLine}`;
}

export function getFirstOpenTaskForDate(
  tasks: Task[],
  dateStr: string
): Task | null {
  const due = getTasksDueToday(tasks, dateStr);
  return due.find((task) => !isTaskDone(task, dateStr)) ?? null;
}

export type SearchGroupKey =
  | 'tasks'
  | 'goals'
  | 'journal'
  | 'transactions'
  | 'listItems'
  | 'reviews';

export interface SearchResultItem {
  id: string;
  title: string;
  subtitle?: string;
  meta?: string;
  screen: ScreenId;
  listKind?: ListKind;
  reviewWeekStart?: string;
  journalDate?: string;
  taskDone?: boolean;
}

export interface SearchResultGroup {
  key: SearchGroupKey;
  items: SearchResultItem[];
}

export function searchDashboard(
  data: DashboardData,
  query: string,
  todayStr: string = todayKey()
): SearchResultGroup[] {
  const q = query.trim().toLowerCase();
  if (!q) {
    return [];
  }

  const lang = data.settings.lang;
  const matches = (value: string | undefined): boolean =>
    Boolean(value && value.toLowerCase().includes(q));

  const groups: SearchResultGroup[] = [];

  const taskItems: SearchResultItem[] = data.tasks
    .filter((task) => matches(task.title))
    .map((task) => {
      const timeRange = formatTaskTimeRange(task.startTime, task.endTime);
      const parts: string[] = [];
      if (task.dueDate) {
        parts.push(formatShortDate(task.dueDate, lang));
      }
      if (timeRange) {
        parts.push(timeRange);
      }
      return {
        id: task.id,
        title: task.title,
        meta: parts.length > 0 ? parts.join(' · ') : undefined,
        screen: 'today',
        taskDone: isTaskDone(task, todayStr),
      };
    });
  if (taskItems.length > 0) {
    groups.push({ key: 'tasks', items: taskItems });
  }

  const goalItems: SearchResultItem[] = data.goals
    .filter((goal) => matches(goal.title) || matches(goal.nextStep))
    .map((goal) => ({
      id: goal.id,
      title: goal.title,
      subtitle: goal.nextStep,
      meta: `${computeGoalPercent(goal)}%`,
      screen: 'year2027',
    }));
  if (goalItems.length > 0) {
    groups.push({ key: 'goals', items: goalItems });
  }

  const journalItems: SearchResultItem[] = data.journal
    .filter((entry) => matches(entry.text))
    .map((entry) => ({
      id: entry.date,
      title: entry.text,
      meta: formatShortDate(entry.date, lang),
      screen: 'journal',
      journalDate: entry.date,
    }));
  if (journalItems.length > 0) {
    groups.push({ key: 'journal', items: journalItems });
  }

  const transactionItems: SearchResultItem[] = data.transactions
    .filter((tx) => matches(tx.note) || matches(tx.category))
    .map((tx) => {
      const sign =
        tx.type === 'income' ? '+' : tx.type === 'expense' ? '-' : '';
      return {
        id: tx.id,
        title: tx.category,
        subtitle: tx.note,
        meta: `${sign}${formatAmount(tx.amount, lang)} · ${formatShortDate(tx.date, lang)}`,
        screen: 'money',
      };
    });
  if (transactionItems.length > 0) {
    groups.push({ key: 'transactions', items: transactionItems });
  }

  const listItems: SearchResultItem[] = data.listItems
    .filter((item) => matches(item.title))
    .map((item) => ({
      id: item.id,
      title: item.title,
      subtitle: item.note,
      screen: 'lists',
      listKind: item.list,
    }));
  if (listItems.length > 0) {
    groups.push({ key: 'listItems', items: listItems });
  }

  const reviewItems: SearchResultItem[] = data.reviews
    .filter(
      (review) =>
        matches(review.moved) ||
        matches(review.stalled) ||
        matches(review.next)
    )
    .map((review) => {
      const snippet = [review.moved, review.stalled, review.next].find((part) =>
        matches(part)
      );
      return {
        id: review.weekStart,
        title: formatShortDate(review.weekStart, lang),
        subtitle: snippet,
        screen: 'review',
        reviewWeekStart: review.weekStart,
      };
    });
  if (reviewItems.length > 0) {
    groups.push({ key: 'reviews', items: reviewItems });
  }

  return groups;
}

export interface CategoryBreakdownItem {
  category: string;
  amount: number;
  percent: number;
}

export function computeCategoryBreakdown(
  transactions: Transaction[],
  referenceMonth: string
): CategoryBreakdownItem[] {
  const totals = new Map<string, number>();
  let grandTotal = 0;

  for (const tx of transactions) {
    if (tx.type !== 'expense' || tx.date.slice(0, 7) !== referenceMonth) {
      continue;
    }
    const key = tx.category.trim();
    if (!key) {
      continue;
    }
    totals.set(key, (totals.get(key) ?? 0) + tx.amount);
    grandTotal += tx.amount;
  }

  if (grandTotal <= 0) {
    return [];
  }

  return Array.from(totals.entries())
    .map(([category, amount]) => ({
      category,
      amount,
      percent: Math.round((amount / grandTotal) * 100),
    }))
    .sort((a, b) => b.amount - a.amount);
}

export interface HabitHeatmapCell {
  date: string;
  day: number;
  completed: number;
  total: number;
  percent: number;
  isToday: boolean;
}

export function computeMonthlyHabitHeatmap(
  monthKey: string,
  habits: Habit[],
  logs: HabitLog[],
  todayStr: string
): { leadingBlankDays: number; cells: HabitHeatmapCell[] } {
  const firstDay = dayjs(`${monthKey}-01`).startOf('day');
  const daysInMonth = firstDay.daysInMonth();
  const leadingBlankDays = (firstDay.day() + 6) % 7;

  const cells: HabitHeatmapCell[] = [];
  for (let day = 1; day <= daysInMonth; day += 1) {
    const date = firstDay.date(day).format('YYYY-MM-DD');
    const { completed, total } = computeDailyHabitCounts(date, habits, logs);
    const percent = total > 0 ? Math.round((completed / total) * 100) : 0;
    cells.push({
      date,
      day,
      completed,
      total,
      percent,
      isToday: date === todayStr,
    });
  }

  return { leadingBlankDays, cells };
}

export interface MoodHeatmapCell {
  date: string;
  day: number;
  mood?: MoodScore;
  isToday: boolean;
}

export function computeMonthlyMoodHeatmap(
  monthKey: string,
  entries: JournalEntry[],
  todayStr: string
): { leadingBlankDays: number; cells: MoodHeatmapCell[] } {
  const firstDay = dayjs(`${monthKey}-01`).startOf('day');
  const daysInMonth = firstDay.daysInMonth();
  const leadingBlankDays = (firstDay.day() + 6) % 7;

  const entryMap = new Map(entries.map((entry) => [entry.date, entry.mood]));
  const cells: MoodHeatmapCell[] = [];
  for (let day = 1; day <= daysInMonth; day += 1) {
    const date = firstDay.date(day).format('YYYY-MM-DD');
    cells.push({
      date,
      day,
      mood: entryMap.get(date),
      isToday: date === todayStr,
    });
  }

  return { leadingBlankDays, cells };
}

export interface ReviewMarkdownLabels {
  title: string;
  habitsMetric: string;
  tasksMetric: string;
  movedGoals: string;
  expensesMetric: string;
  savedMetric: string;
  moved: string;
  stalled: string;
  next: string;
  emptyDash: string;
}

export function formatReviewMarkdown(
  review: Review,
  weekEnd: string,
  summary: WeeklyReviewSummary,
  lang: Language,
  labels: ReviewMarkdownLabels
): string {
  const headerRange = `${formatShortDate(review.weekStart, lang)} — ${formatShortDate(weekEnd, lang)}`;
  const movedGoalsList =
    summary.movedGoals.length > 0
      ? summary.movedGoals
          .map((goal) => `${goal.title} (${computeGoalPercent(goal)}%)`)
          .join('، ')
      : labels.emptyDash;

  return [
    `# ${labels.title} (${headerRange})`,
    '',
    `- **${labels.habitsMetric}:** ${summary.habitsCompleted}/${summary.habitsPossible} (${summary.habitsPercent}%)`,
    `- **${labels.tasksMetric}:** ${summary.tasksDone}`,
    `- **${labels.movedGoals}:** ${movedGoalsList}`,
    `- **${labels.expensesMetric}:** ${formatAmount(summary.expenses, lang)}`,
    `- **${labels.savedMetric}:** ${formatAmount(summary.saved, lang)}`,
    '',
    `## ${labels.moved}`,
    review.moved.trim() || labels.emptyDash,
    '',
    `## ${labels.stalled}`,
    review.stalled.trim() || labels.emptyDash,
    '',
    `## ${labels.next}`,
    review.next.trim() || labels.emptyDash,
  ].join('\n');
}

export type HabitLogAction = 'log' | 'unlog' | 'toggle';

export function applyHabitLog(
  habits: Habit[],
  habitLogs: HabitLog[],
  goals: Goal[],
  habitId: string,
  date: string,
  action: HabitLogAction = 'toggle',
  nowIso?: string
): {
  habitLogs: HabitLog[];
  goals: Goal[];
  added: boolean;
  removed: boolean;
} {
  const exists = habitLogs.some(
    (log) => log.habitId === habitId && log.date === date
  );

  const shouldAdd = action === 'log' ? !exists : action === 'toggle' && !exists;
  const shouldRemove =
    action === 'unlog' ? exists : action === 'toggle' && exists;

  if (!shouldAdd && !shouldRemove) {
    return { habitLogs, goals, added: false, removed: false };
  }

  const nextLogs = shouldAdd
    ? [...habitLogs, { habitId, date }]
    : habitLogs.filter(
        (log) => !(log.habitId === habitId && log.date === date)
      );

  const habit = habits.find((item) => item.id === habitId);
  const linkedGoalId = habit?.goalId;

  if (!linkedGoalId) {
    return {
      habitLogs: nextLogs,
      goals,
      added: shouldAdd,
      removed: shouldRemove,
    };
  }

  const linkedHabitIds = new Set(
    habits.filter((h) => h.goalId === linkedGoalId).map((h) => h.id)
  );

  const nextGoals = goals.map((goal) => {
    if (goal.id !== linkedGoalId) {
      return goal;
    }

    if (shouldAdd) {
      return {
        ...goal,
        current: goal.current + 1,
        lastProgressDate: date,
        ...(nowIso ? { updatedAt: nowIso } : {}),
      };
    }

    const nextCurrent = Math.max(0, goal.current - 1);
    const updated: Goal = {
      ...goal,
      current: nextCurrent,
      ...(nowIso ? { updatedAt: nowIso } : {}),
    };

    if (goal.lastProgressDate === date) {
      let latestRemainingDate: string | undefined;
      for (const log of nextLogs) {
        if (
          linkedHabitIds.has(log.habitId) &&
          (!latestRemainingDate || log.date > latestRemainingDate)
        ) {
          latestRemainingDate = log.date;
        }
      }
      if (latestRemainingDate) {
        updated.lastProgressDate = latestRemainingDate;
      } else {
        delete updated.lastProgressDate;
      }
    }

    return updated;
  });

  return {
    habitLogs: nextLogs,
    goals: nextGoals,
    added: shouldAdd,
    removed: shouldRemove,
  };
}

export interface BudgetCategorySpendingItem {
  category: BudgetCategory;
  spent: number;
  remaining: number;
  percent: number;
  exceeded: boolean;
}

export function computeBudgetCategorySpending(
  categories: BudgetCategory[] | undefined,
  transactions: Transaction[],
  referenceMonth: string
): BudgetCategorySpendingItem[] {
  if (!categories || categories.length === 0) {
    return [];
  }

  const spentByLabel = new Map<string, number>();
  for (const tx of transactions) {
    if (tx.type !== 'expense' || tx.date.slice(0, 7) !== referenceMonth) {
      continue;
    }
    const key = tx.category.trim().toLowerCase();
    if (!key) {
      continue;
    }
    spentByLabel.set(key, (spentByLabel.get(key) ?? 0) + tx.amount);
  }

  return categories.map((category) => {
    const spent = spentByLabel.get(category.label.trim().toLowerCase()) ?? 0;
    const remaining = category.amount - spent;
    const percent =
      category.amount > 0 ? Math.round((spent / category.amount) * 100) : 0;
    return {
      category,
      spent,
      remaining,
      percent,
      exceeded: spent > category.amount,
    };
  });
}

export function generateMonthlyRecurringTransactions(
  transactions: Transaction[],
  todayStr: string
): { transactions: Transaction[]; changed: boolean } {
  const currentMonth = todayStr.slice(0, 7);
  let changed = false;
  const generated: Transaction[] = [];

  const updated = transactions.map((tx) => {
    if (!tx.recurringMonthly) {
      return tx;
    }
    // Already belongs to the current (or a future) month — no copy needed yet.
    if (tx.date.slice(0, 7) >= currentMonth) {
      return tx;
    }
    // Already generated for this month (even if user later deleted that month's instance).
    if (tx.lastGeneratedMonth && tx.lastGeneratedMonth >= currentMonth) {
      return tx;
    }

    const alreadyExists = transactions.some(
      (other) =>
        other.recurringSourceId === tx.id &&
        (other.recurringMonth === currentMonth ||
          other.date.slice(0, 7) === currentMonth)
    );

    const nowIso = new Date().toISOString();
    changed = true;
    if (!alreadyExists) {
      generated.push({
        id: createId(),
        date: todayStr,
        amount: tx.amount,
        type: tx.type,
        category: tx.category,
        ...(tx.note ? { note: tx.note } : {}),
        recurringSourceId: tx.id,
        recurringMonth: currentMonth,
        updatedAt: nowIso,
      });
    }

    return {
      ...tx,
      lastGeneratedMonth: currentMonth,
      updatedAt: nowIso,
    };
  });

  if (!changed) {
    return { transactions, changed: false };
  }

  return {
    transactions: [...generated, ...updated],
    changed: true,
  };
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
