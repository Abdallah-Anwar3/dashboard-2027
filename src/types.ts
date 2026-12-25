export type Language = 'ar' | 'en';
export type Theme = 'dark' | 'light';
export type HabitCadence = 'daily' | 'weekly';
export type TaskRecurrence = 'once' | 'daily' | 'weekly' | 'monthly';
export type TransactionType = 'income' | 'expense' | 'saving';
export type MoodScore = 1 | 2 | 3 | 4 | 5;
export type ListKind = 'books' | 'movies' | 'places' | 'gifts';
export type KeepStopStartKey = 'keep' | 'stop' | 'start';
export type ScreenId =
  | 'today'
  | 'year2027'
  | 'habits'
  | 'money'
  | 'journal'
  | 'review'
  | 'lists'
  | 'settings';

export interface Goal {
  id: string;
  title: string;
  category: string;
  target: number;
  current: number;
  unit: string;
  nextStep: string;
  deadline?: string;
  lastProgressDate?: string;
  updatedAt?: string;
}

export interface Habit {
  id: string;
  name: string;
  color: string;
  cadence: HabitCadence;
  targetPerWeek?: number;
  archivedAt?: string;
  goalId?: string;
  updatedAt?: string;
}

export interface HabitLog {
  date: string;
  habitId: string;
}

export interface Task {
  id: string;
  title: string;
  recurrence: TaskRecurrence;
  lastDoneDate?: string;
  dueDate?: string;
  startTime?: string;
  endTime?: string;
  goalId?: string;
  updatedAt?: string;
}

export interface StudyPlanBlock {
  id: string;
  subject: string;
  startDate: string;
  endDate: string;
  examDate: string;
  examStartTime?: string;
  examEndTime?: string;
  updatedAt?: string;
}

export interface Transaction {
  id: string;
  date: string;
  amount: number;
  type: TransactionType;
  category: string;
  note?: string;
  recurringMonthly?: boolean;
  recurringSourceId?: string;
  recurringMonth?: string;
  lastGeneratedMonth?: string;
  updatedAt?: string;
}

export interface BudgetCategory {
  id: string;
  label: string;
  amount: number;
}

export interface JournalEntry {
  date: string;
  mood: MoodScore;
  text: string;
  updatedAt?: string;
}

export interface Review {
  weekStart: string;
  moved: string;
  stalled: string;
  next: string;
  updatedAt?: string;
}

export interface ListItem {
  id: string;
  list: ListKind;
  title: string;
  done: boolean;
  note?: string;
  updatedAt?: string;
}

export interface KeepStopStart {
  keep: string[];
  stop: string[];
  start: string[];
}

export interface NavigationTarget {
  screen: ScreenId;
  listKind?: ListKind;
  reviewWeekStart?: string;
  journalDate?: string;
}

export interface SavingsGoal {
  year: number;
  target: number;
}

export interface RecoveryBackup {
  savedAt: string;
  data: DashboardData;
}

export interface Settings {
  lang: Language;
  theme: Theme;
  reminderTime: string;
  monthlyBudget?: number;
  budgetCategories?: BudgetCategory[];
  savingsGoal?: SavingsGoal;
  examNotified?: Record<string, string>;
  pushDailyReminderDate?: string;
  pushExamNotified?: Record<string, string>;
  deleted?: Record<string, string>;
  lastRecoveryBackup?: RecoveryBackup;
}

export interface DashboardData {
  version: 1;
  goals: Goal[];
  habits: Habit[];
  habitLogs: HabitLog[];
  tasks: Task[];
  studyPlan?: StudyPlanBlock[];
  transactions: Transaction[];
  journal: JournalEntry[];
  reviews: Review[];
  listItems: ListItem[];
  keepStopStart: KeepStopStart;
  settings: Settings;
}
