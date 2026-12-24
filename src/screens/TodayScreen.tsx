import { useEffect, useMemo, useState, type FormEvent } from 'react';
import dayjs from 'dayjs';
import {
  BellRing,
  BookOpen,
  Check,
  CheckSquare,
  ChevronDown,
  ChevronUp,
  ClipboardCheck,
  Clock,
  GraduationCap,
  ListChecks,
  Moon,
  Pencil,
  Plus,
  RotateCcw,
  Sparkles,
  Target,
  Trash2,
  X,
} from 'lucide-react';
import { Card } from '../components/Card';
import { EmptyState } from '../components/EmptyState';
import { Modal } from '../components/Modal';
import { StudyPlanForm } from '../components/StudyPlanForm';
import { TaskForm } from '../components/TaskForm';
import { useDashboard } from '../context/DashboardContext';
import {
  loadDismissedExamBanners,
  loadReviewBannerDismissedDate,
  saveDismissedExamBanners,
  saveReviewBannerDismissedDate,
} from '../storage';
import type { MoodScore, ScreenId, StudyPlanBlock, Task } from '../types';
import {
  computeCommitments,
  computeDailyHabitCounts,
  computeDayCompletionPercent,
  computeGoalPercent,
  countTasksCompletedToday,
  examReminderDedupeKey,
  extractDayCloseLine,
  formatLongDate,
  formatShortDate,
  formatTaskTimeRange,
  getCompletedTasks,
  getFirstOpenTaskForDate,
  getNearestUpcomingExam,
  getOpenTasksWithoutDueDate,
  getReviewWeekRange,
  getStudyBlockForDate,
  getTasksDueToday,
  getUpcomingExamReminders,
  isFriday,
  isTaskDone,
  isTaskOverdue,
  upsertDayCloseLine,
  type CommitmentItem,
} from '../utils/metrics';

interface TodayScreenProps {
  onNavigate: (screen: ScreenId) => void;
}

const MOOD_SCORES: MoodScore[] = [1, 2, 3, 4, 5];

export function TodayScreen({ onNavigate }: TodayScreenProps) {
  const {
    data,
    t,
    addTask,
    updateTask,
    toggleTask,
    uncompleteTask,
    deleteTask,
    addStudyBlock,
    updateStudyBlock,
    deleteStudyBlock,
    toggleHabitLog,
    upsertJournalEntry,
  } = useDashboard();

  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const timer = window.setInterval(() => {
      setNow(new Date());
    }, 60_000);
    return () => window.clearInterval(timer);
  }, []);

  const today = dayjs(now).format('YYYY-MM-DD');
  const lang = data.settings.lang;

  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [studyModalOpen, setStudyModalOpen] = useState(false);
  const [editingStudyBlock, setEditingStudyBlock] =
    useState<StudyPlanBlock | null>(null);
  const [showAllTasks, setShowAllTasks] = useState(false);
  const [openTasksExpanded, setOpenTasksExpanded] = useState(false);
  const [completedTasksExpanded, setCompletedTasksExpanded] = useState(false);
  const [showAllCommitments, setShowAllCommitments] = useState(false);
  const [dismissedDate, setDismissedDate] = useState<string | null>(() =>
    loadReviewBannerDismissedDate()
  );
  const [dismissedExamBanners, setDismissedExamBanners] = useState<string[]>(
    () => loadDismissedExamBanners()
  );

  const currentWeekStart = useMemo(() => getReviewWeekRange().weekStart, []);
  const hasCurrentWeekReview = useMemo(
    () => data.reviews.some((review) => review.weekStart === currentWeekStart),
    [data.reviews, currentWeekStart]
  );
  const showFridayBanner =
    isFriday(today) && !hasCurrentWeekReview && dismissedDate !== today;

  const handleDismissBanner = () => {
    saveReviewBannerDismissedDate(today);
    setDismissedDate(today);
  };

  const handleDismissExamBanner = (key: string) => {
    setDismissedExamBanners((prev) => {
      if (prev.includes(key)) {
        return prev;
      }
      const next = [...prev, key];
      saveDismissedExamBanners(next);
      return next;
    });
  };

  const hasStudyPlan = (data.studyPlan?.length ?? 0) > 0;

  const todayStudy = useMemo(
    () => getStudyBlockForDate(data.studyPlan, today),
    [data.studyPlan, today]
  );

  const nearestExam = useMemo(
    () => getNearestUpcomingExam(data.studyPlan, now),
    [data.studyPlan, now]
  );

  const visibleExamReminders = useMemo(
    () =>
      getUpcomingExamReminders(data.studyPlan, today).filter(
        ({ block, daysLeft }) =>
          !dismissedExamBanners.includes(
            examReminderDedupeKey(block.id, daysLeft, today)
          )
      ),
    [data.studyPlan, today, dismissedExamBanners]
  );

  const openCreateStudyModal = () => {
    setEditingStudyBlock(null);
    setStudyModalOpen(true);
  };

  const openEditStudyModal = (block: StudyPlanBlock) => {
    setEditingStudyBlock(block);
    setStudyModalOpen(true);
  };

  const existingTodayJournal = useMemo(
    () => data.journal.find((entry) => entry.date === today),
    [data.journal, today]
  );

  const [journalText, setJournalText] = useState(
    existingTodayJournal?.text ?? ''
  );
  const [journalMood, setJournalMood] = useState<MoodScore>(
    existingTodayJournal?.mood ?? 4
  );
  const [justSaved, setJustSaved] = useState(false);

  const [dayCloseText, setDayCloseText] = useState(() =>
    extractDayCloseLine(existingTodayJournal?.text ?? '')
  );
  const [dayCloseSaved, setDayCloseSaved] = useState(false);

  useEffect(() => {
    setJournalText(existingTodayJournal?.text ?? '');
    setJournalMood(existingTodayJournal?.mood ?? 4);
    setDayCloseText(extractDayCloseLine(existingTodayJournal?.text ?? ''));
  }, [existingTodayJournal]);

  const commitments = useMemo(
    () => computeCommitments(data.tasks, data.goals, today),
    [data.tasks, data.goals, today]
  );
  const visibleCommitments = showAllCommitments
    ? commitments
    : commitments.slice(0, 4);

  const formatCommitmentBadge = (item: CommitmentItem): string => {
    if (item.daysLeft < 0) {
      return `${t.today.commitmentsOverduePrefix} ${Math.abs(item.daysLeft)} ${t.today.commitmentsDayUnit}`;
    }
    if (item.daysLeft === 0) {
      return t.today.commitmentsDueToday;
    }
    return `${t.today.commitmentsDaysLeftPrefix} ${item.daysLeft} ${t.today.commitmentsDayUnit}`;
  };

  const dueTasks = useMemo(
    () => getTasksDueToday(data.tasks, today),
    [data.tasks, today]
  );
  const visibleTasks = showAllTasks ? dueTasks : dueTasks.slice(0, 3);

  const openUndatedTasks = useMemo(
    () => getOpenTasksWithoutDueDate(data.tasks, today),
    [data.tasks, today]
  );

  const completedTasks = useMemo(
    () => getCompletedTasks(data.tasks, today),
    [data.tasks, today]
  );

  const goalMap = useMemo(
    () => new Map(data.goals.map((goal) => [goal.id, goal])),
    [data.goals]
  );

  const openCreateTaskModal = () => {
    setEditingTask(null);
    setTaskModalOpen(true);
  };

  const openEditTaskModal = (task: Task) => {
    setEditingTask(task);
    setTaskModalOpen(true);
  };

  const activeHabits = useMemo(
    () => data.habits.filter((habit) => !habit.archivedAt),
    [data.habits]
  );

  const todayCompletedHabits = useMemo(() => {
    const logged = new Set(
      data.habitLogs
        .filter((log) => log.date === today)
        .map((log) => log.habitId)
    );
    return logged;
  }, [data.habitLogs, today]);

  const todayHabitPercent = useMemo(
    () => computeDayCompletionPercent(today, activeHabits, data.habitLogs),
    [today, activeHabits, data.habitLogs]
  );

  const dailyHabitCounts = useMemo(
    () => computeDailyHabitCounts(today, activeHabits, data.habitLogs),
    [today, activeHabits, data.habitLogs]
  );

  const tasksCompletedToday = useMemo(
    () => countTasksCompletedToday(data.tasks, today),
    [data.tasks, today]
  );

  const tomorrowFirstTask = useMemo(() => {
    const tomorrow = dayjs(today).add(1, 'day').format('YYYY-MM-DD');
    return getFirstOpenTaskForDate(data.tasks, tomorrow);
  }, [data.tasks, today]);

  const handleSaveJournal = (event: FormEvent) => {
    event.preventDefault();
    if (!journalText.trim()) {
      return;
    }
    const closeLine = extractDayCloseLine(existingTodayJournal?.text ?? '');
    const finalText = closeLine
      ? upsertDayCloseLine(journalText.trim(), closeLine)
      : journalText.trim();
    upsertJournalEntry({
      date: today,
      mood: journalMood,
      text: finalText,
    });
    setJustSaved(true);
    window.setTimeout(() => setJustSaved(false), 2000);
  };

  const handleSaveDayClose = (event: FormEvent) => {
    event.preventDefault();
    if (!dayCloseText.trim()) {
      return;
    }
    const baseText = journalText.trim()
      ? journalText.trim()
      : (existingTodayJournal?.text ?? '');
    const nextText = upsertDayCloseLine(baseText, dayCloseText);
    upsertJournalEntry({
      date: today,
      mood: existingTodayJournal?.mood ?? journalMood,
      text: nextText,
    });
    setJournalText(nextText);
    setDayCloseSaved(true);
    window.setTimeout(() => setDayCloseSaved(false), 2000);
  };

  return (
    <div className="space-y-6">
      {showFridayBanner ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3.5">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
              <ClipboardCheck className="h-4 w-4" />
            </div>
            <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
              {t.today.fridayBannerTitle}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onNavigate('review')}
              className="rounded-xl bg-emerald-500 px-3.5 py-2 text-xs font-medium text-white transition hover:bg-emerald-600"
            >
              {t.today.fridayBannerCta}
            </button>
            <button
              type="button"
              onClick={handleDismissBanner}
              aria-label={t.today.fridayBannerDismissAria}
              className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 transition hover:bg-emerald-500/15 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      ) : null}

      {visibleExamReminders.map(({ block, daysLeft }) => {
        const bannerKey = examReminderDedupeKey(block.id, daysLeft, today);
        const examTimeRange = formatTaskTimeRange(
          block.examStartTime,
          block.examEndTime
        );
        return (
          <div
            key={bannerKey}
            className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-500/35 bg-amber-500/10 px-4 py-3.5"
          >
            <div className="flex min-w-0 flex-1 items-center gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400">
                <BellRing className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-semibold text-amber-700 dark:text-amber-300">
                  {daysLeft === 1
                    ? t.studyPlan.examTomorrow
                    : t.studyPlan.examInTwoDays}
                </p>
                <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-sm font-medium text-slate-900 dark:text-slate-100">
                  <span>{block.subject}</span>
                  <span className="tabular-nums text-xs font-normal text-slate-600 dark:text-slate-300">
                    · {formatShortDate(block.examDate, lang)}
                  </span>
                  {examTimeRange ? (
                    <span
                      dir="ltr"
                      className="tabular-nums inline-flex items-center gap-1 rounded-md bg-amber-500/15 px-2 py-0.5 text-[11px] font-medium text-amber-800 dark:text-amber-200"
                    >
                      <Clock className="h-3 w-3" />
                      {examTimeRange}
                    </span>
                  ) : null}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => handleDismissExamBanner(bannerKey)}
              aria-label={t.studyPlan.dismissReminderAria}
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-500 transition hover:bg-amber-500/15 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        );
      })}

      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-emerald-600 dark:text-emerald-400">
            {formatLongDate(today, lang)}
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100 sm:text-3xl">
            {t.today.title}
          </h1>
        </div>

        <button
          type="button"
          onClick={openCreateTaskModal}
          className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-emerald-600"
        >
          <Plus className="h-4 w-4" />
          <span>{t.today.addTask}</span>
        </button>
      </header>

      {!hasStudyPlan ? (
        <Card className="flex flex-wrap items-center justify-between gap-3 py-4">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-500/12 text-emerald-600 dark:text-emerald-400">
              <BookOpen className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                {t.studyPlan.timelineTitle}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {t.studyPlan.todayEmptySubtitle}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={openCreateStudyModal}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-emerald-500 px-3.5 py-2 text-xs font-medium text-white transition hover:bg-emerald-600"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>{t.studyPlan.addFirstBlock}</span>
          </button>
        </Card>
      ) : null}

      {todayStudy ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
              <BookOpen className="h-4 w-4" />
            </div>
            <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
              {t.studyPlan.todayStripPrefix} {todayStudy.block.subject}
              {t.studyPlan.todayStripSeparator}{' '}
              {todayStudy.daysUntilExam <= 0
                ? t.studyPlan.examToday
                : [
                    t.studyPlan.daysRemainingPrefix,
                    String(todayStudy.daysUntilExam),
                    todayStudy.daysUntilExam === 1
                      ? t.studyPlan.daySingular
                      : t.studyPlan.daysPlural,
                    t.studyPlan.untilExamSuffix,
                  ]
                    .filter(Boolean)
                    .join(' ')}
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              onClick={() => openEditStudyModal(todayStudy.block)}
              aria-label={t.studyPlan.editBlockAria}
              className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-600 transition hover:bg-emerald-500/15 hover:text-slate-900 dark:text-slate-300 dark:hover:text-slate-100"
            >
              <Pencil className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={openCreateStudyModal}
              aria-label={t.studyPlan.addBlock}
              className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-600 transition hover:bg-emerald-500/15 hover:text-slate-900 dark:text-slate-300 dark:hover:text-slate-100"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>
        </div>
      ) : null}

      {nearestExam ? (
        <Card className="flex flex-wrap items-center justify-between gap-4 py-4">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500/12 text-emerald-600 dark:text-emerald-400">
              <GraduationCap className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                {t.studyPlan.nextExamTitle}
              </p>
              <p className="truncate text-base font-semibold text-slate-900 dark:text-slate-100">
                {nearestExam.block.subject}
              </p>
              <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                <span className="tabular-nums">
                  {formatShortDate(nearestExam.block.examDate, lang)}
                </span>
                {formatTaskTimeRange(
                  nearestExam.block.examStartTime,
                  nearestExam.block.examEndTime
                ) ? (
                  <span
                    dir="ltr"
                    className="tabular-nums inline-flex items-center gap-1 rounded-md bg-slate-200/80 px-2 py-0.5 text-[11px] font-medium text-slate-700 dark:bg-[#232f40] dark:text-slate-300"
                  >
                    <Clock className="h-3 w-3" />
                    {formatTaskTimeRange(
                      nearestExam.block.examStartTime,
                      nearestExam.block.examEndTime
                    )}
                  </span>
                ) : null}
              </div>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {nearestExam.daysLeft === 0 && !nearestExam.hasStartTime ? (
              <span className="rounded-xl bg-emerald-500/12 px-3 py-2 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                {t.studyPlan.examTodayShort}
              </span>
            ) : nearestExam.days === 0 && nearestExam.hours === 0 ? (
              <span className="rounded-xl bg-emerald-500/12 px-3 py-2 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                {t.studyPlan.lessThanHour}
              </span>
            ) : (
              <div className="flex items-center gap-2">
                <div className="rounded-xl bg-emerald-500/12 px-3 py-1.5 text-center">
                  <p className="tabular-nums text-base font-bold leading-tight text-emerald-600 dark:text-emerald-400">
                    {nearestExam.days}
                  </p>
                  <p className="text-[11px] font-medium text-emerald-700 dark:text-emerald-300">
                    {nearestExam.days === 1
                      ? t.studyPlan.daySingular
                      : t.studyPlan.daysPlural}
                  </p>
                </div>
                <div className="rounded-xl bg-slate-100 px-3 py-1.5 text-center dark:bg-[#171f2b]">
                  <p className="tabular-nums text-base font-bold leading-tight text-slate-900 dark:text-slate-100">
                    {nearestExam.hours}
                  </p>
                  <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    {nearestExam.hours === 1
                      ? t.studyPlan.hourSingular
                      : t.studyPlan.hoursPlural}
                  </p>
                </div>
              </div>
            )}
            <button
              type="button"
              onClick={() => openEditStudyModal(nearestExam.block)}
              aria-label={t.studyPlan.editBlockAria}
              className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-200 hover:text-slate-800 dark:hover:bg-[#232f40] dark:hover:text-slate-100"
            >
              <Pencil className="h-4 w-4" />
            </button>
          </div>
        </Card>
      ) : null}

      {commitments.length > 0 ? (
        <Card className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              {t.today.commitmentsTitle}
            </h2>
            {commitments.length > 4 ? (
              <button
                type="button"
                onClick={() => setShowAllCommitments((prev) => !prev)}
                className="text-xs font-medium text-emerald-600 transition hover:text-emerald-500 dark:text-emerald-400"
              >
                {showAllCommitments
                  ? t.today.commitmentsShowLess
                  : t.today.commitmentsShowAll}
              </button>
            ) : null}
          </div>

          <ul className="space-y-2.5">
            {visibleCommitments.map((item) => {
              const isOverdue = item.daysLeft < 0;
              const timeRange =
                item.kind === 'task'
                  ? formatTaskTimeRange(item.startTime, item.endTime)
                  : null;
              return (
                <li key={`${item.kind}-${item.id}`}>
                  <button
                    type="button"
                    onClick={() =>
                      item.kind === 'task'
                        ? toggleTask(item.id)
                        : onNavigate('year2027')
                    }
                    className="flex w-full items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3 text-start transition hover:border-slate-300 dark:border-[#1e2836] dark:bg-[#171f2b] dark:hover:border-[#2a384b]"
                  >
                    <div className="flex min-w-0 flex-1 items-center gap-3">
                      {item.kind === 'task' ? (
                        <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md border border-slate-400 dark:border-slate-500" />
                      ) : (
                        <Target className="h-4 w-4 shrink-0 text-emerald-500" />
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="truncate text-sm font-medium text-slate-900 dark:text-slate-100">
                            {item.title}
                          </p>
                          {timeRange ? (
                            <span
                              dir="ltr"
                              className="tabular-nums inline-flex shrink-0 items-center gap-1 rounded-md bg-slate-200/80 px-2 py-0.5 text-[11px] font-medium text-slate-700 dark:bg-[#232f40] dark:text-slate-300"
                            >
                              <Clock className="h-3 w-3" />
                              {timeRange}
                            </span>
                          ) : null}
                        </div>
                        <p className="tabular-nums mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                          {item.kind === 'task'
                            ? t.today.commitmentsTaskBadge
                            : t.today.commitmentsGoalBadge}{' '}
                          · {formatShortDate(item.dueDate, lang)}
                        </p>
                      </div>
                    </div>
                    <span
                      className={`tabular-nums shrink-0 rounded-lg px-2.5 py-1 text-xs font-medium ${
                        isOverdue
                          ? 'bg-rose-500/12 text-rose-600 dark:text-rose-400'
                          : 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-400'
                      }`}
                    >
                      {formatCommitmentBadge(item)}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </Card>
      ) : null}

      <Card className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              {t.today.topTasksTitle}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {t.today.topTasksSubtitle}
            </p>
          </div>
          {dueTasks.length > 3 ? (
            <button
              type="button"
              onClick={() => setShowAllTasks((prev) => !prev)}
              className="text-xs font-medium text-emerald-600 transition hover:text-emerald-500 dark:text-emerald-400"
            >
              {showAllTasks ? t.today.showLess : t.today.manageTasks}
            </button>
          ) : null}
        </div>

        {dueTasks.length === 0 ? (
          <EmptyState
            icon={<ListChecks className="h-5 w-5" />}
            title={t.today.emptyTasksTitle}
            description={t.today.emptyTasksDescription}
            actionLabel={t.today.emptyTasksCta}
            onAction={openCreateTaskModal}
          />
        ) : (
          <ul className="space-y-2.5">
            {visibleTasks.map((task) => {
              const done = isTaskDone(task, today);
              const overdue = isTaskOverdue(task, today);
              const linkedGoal = task.goalId
                ? goalMap.get(task.goalId)
                : undefined;
              const timeRange = formatTaskTimeRange(
                task.startTime,
                task.endTime
              );
              return (
                <li
                  key={task.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3 dark:border-[#1e2836] dark:bg-[#171f2b]"
                >
                  <div className="flex min-w-0 flex-1 items-center gap-3 text-start">
                    <button
                      type="button"
                      onClick={() => toggleTask(task.id)}
                      aria-label={`${t.today.toggleTaskAria}: ${task.title}`}
                      className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition ${
                        done
                          ? 'border-emerald-500 bg-emerald-500 text-white'
                          : 'border-slate-400 hover:border-emerald-500 dark:border-slate-500'
                      }`}
                    >
                      {done ? <Check className="h-3.5 w-3.5" /> : null}
                    </button>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p
                          className={`text-sm font-medium ${
                            done
                              ? 'text-slate-400 line-through dark:text-slate-500'
                              : 'text-slate-900 dark:text-slate-100'
                          }`}
                        >
                          {task.title}
                        </p>
                        {timeRange ? (
                          <span
                            dir="ltr"
                            className="tabular-nums inline-flex shrink-0 items-center gap-1 rounded-md bg-slate-200/80 px-2 py-0.5 text-[11px] font-medium text-slate-700 dark:bg-[#232f40] dark:text-slate-300"
                          >
                            <Clock className="h-3 w-3" />
                            {timeRange}
                          </span>
                        ) : null}
                        {overdue ? (
                          <span className="rounded-md bg-rose-500/12 px-2 py-0.5 text-[11px] font-medium text-rose-600 dark:text-rose-400">
                            {t.today.overdueBadge}
                          </span>
                        ) : null}
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                        <span>
                          {t.today.recurrence[task.recurrence]}
                          {task.dueDate
                            ? ` · ${formatShortDate(task.dueDate, lang)}`
                            : ''}
                        </span>
                        {linkedGoal ? (
                          <span className="inline-flex items-center gap-1 rounded-md bg-emerald-500/12 px-2 py-0.5 text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
                            <Target className="h-3 w-3" />
                            <span className="max-w-[160px] truncate">
                              {linkedGoal.title}
                            </span>
                          </span>
                        ) : null}
                      </div>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openEditTaskModal(task)}
                      aria-label={t.today.editTaskAria}
                      className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-200 hover:text-slate-800 dark:hover:bg-[#232f40] dark:hover:text-slate-100"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteTask(task.id)}
                      aria-label={t.common.delete}
                      className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-200 hover:text-rose-500 dark:hover:bg-[#232f40]"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </Card>

      {openUndatedTasks.length > 0 ? (
        <Card className="space-y-3">
          <button
            type="button"
            onClick={() => setOpenTasksExpanded((prev) => !prev)}
            className="flex w-full items-center justify-between gap-3 text-start"
          >
            <div className="flex items-center gap-2">
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                {t.today.openTasksTitle}
              </h2>
              <span className="tabular-nums rounded-md bg-emerald-500/12 px-2 py-0.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                {openUndatedTasks.length}
              </span>
            </div>
            <span className="text-slate-400">
              {openTasksExpanded ? (
                <ChevronUp className="h-4 w-4" />
              ) : (
                <ChevronDown className="h-4 w-4" />
              )}
            </span>
          </button>

          {openTasksExpanded ? (
            <ul className="space-y-2.5 pt-1">
              {openUndatedTasks.map((task) => {
                const done = isTaskDone(task, today);
                const linkedGoal = task.goalId
                  ? goalMap.get(task.goalId)
                  : undefined;
                const timeRange = formatTaskTimeRange(
                  task.startTime,
                  task.endTime
                );
                return (
                  <li
                    key={task.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3 dark:border-[#1e2836] dark:bg-[#171f2b]"
                  >
                    <div className="flex min-w-0 flex-1 items-center gap-3 text-start">
                      <button
                        type="button"
                        onClick={() => toggleTask(task.id)}
                        aria-label={`${t.today.toggleTaskAria}: ${task.title}`}
                        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition ${
                          done
                            ? 'border-emerald-500 bg-emerald-500 text-white'
                            : 'border-slate-400 hover:border-emerald-500 dark:border-slate-500'
                        }`}
                      >
                        {done ? <Check className="h-3.5 w-3.5" /> : null}
                      </button>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <p
                            className={`text-sm font-medium ${
                              done
                                ? 'text-slate-400 line-through dark:text-slate-500'
                                : 'text-slate-900 dark:text-slate-100'
                            }`}
                          >
                            {task.title}
                          </p>
                          {timeRange ? (
                            <span
                              dir="ltr"
                              className="tabular-nums inline-flex shrink-0 items-center gap-1 rounded-md bg-slate-200/80 px-2 py-0.5 text-[11px] font-medium text-slate-700 dark:bg-[#232f40] dark:text-slate-300"
                            >
                              <Clock className="h-3 w-3" />
                              {timeRange}
                            </span>
                          ) : null}
                        </div>
                        {linkedGoal ? (
                          <div className="mt-1 flex items-center">
                            <span className="inline-flex items-center gap-1 rounded-md bg-emerald-500/12 px-2 py-0.5 text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
                              <Target className="h-3 w-3" />
                              <span className="max-w-[160px] truncate">
                                {linkedGoal.title}
                              </span>
                            </span>
                          </div>
                        ) : null}
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openEditTaskModal(task)}
                        aria-label={t.today.editTaskAria}
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-200 hover:text-slate-800 dark:hover:bg-[#232f40] dark:hover:text-slate-100"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteTask(task.id)}
                        aria-label={t.common.delete}
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-200 hover:text-rose-500 dark:hover:bg-[#232f40]"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          ) : null}
        </Card>
      ) : null}

      {completedTasks.length > 0 ? (
        <Card className="space-y-3">
          <button
            type="button"
            onClick={() => setCompletedTasksExpanded((prev) => !prev)}
            className="flex w-full items-center justify-between gap-3 text-start"
          >
            <div className="flex items-center gap-2">
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                {t.today.completedTasksTitle}
              </h2>
              <span className="tabular-nums rounded-md bg-slate-200/80 px-2 py-0.5 text-xs font-semibold text-slate-700 dark:bg-[#232f40] dark:text-slate-300">
                {completedTasks.length}
              </span>
            </div>
            <span className="text-slate-400">
              {completedTasksExpanded ? (
                <ChevronUp className="h-4 w-4" />
              ) : (
                <ChevronDown className="h-4 w-4" />
              )}
            </span>
          </button>

          {completedTasksExpanded ? (
            <ul className="space-y-2.5 pt-1">
              {completedTasks.map((task) => {
                const linkedGoal = task.goalId
                  ? goalMap.get(task.goalId)
                  : undefined;
                const timeRange = formatTaskTimeRange(
                  task.startTime,
                  task.endTime
                );
                return (
                  <li
                    key={task.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3 dark:border-[#1e2836] dark:bg-[#171f2b]"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-medium text-slate-400 line-through dark:text-slate-500">
                          {task.title}
                        </p>
                        {timeRange ? (
                          <span
                            dir="ltr"
                            className="tabular-nums inline-flex shrink-0 items-center gap-1 rounded-md bg-slate-200/80 px-2 py-0.5 text-[11px] font-medium text-slate-600 dark:bg-[#232f40] dark:text-slate-400"
                          >
                            <Clock className="h-3 w-3" />
                            {timeRange}
                          </span>
                        ) : null}
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                        <span>
                          {t.today.recurrence[task.recurrence]}
                          {task.lastDoneDate
                            ? ` · ${formatShortDate(task.lastDoneDate, lang)}`
                            : ''}
                        </span>
                        {linkedGoal ? (
                          <span className="inline-flex items-center gap-1 rounded-md bg-emerald-500/12 px-2 py-0.5 text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
                            <Target className="h-3 w-3" />
                            <span className="max-w-[160px] truncate">
                              {linkedGoal.title}
                            </span>
                          </span>
                        ) : null}
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => uncompleteTask(task.id)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:border-emerald-500/50 hover:text-emerald-600 dark:border-[#253244] dark:text-slate-300 dark:hover:text-emerald-400"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        <span>{t.today.uncompleteTask}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteTask(task.id)}
                        className="inline-flex items-center gap-1 rounded-lg border border-rose-500/30 px-2.5 py-1.5 text-xs font-medium text-rose-600 transition hover:bg-rose-500/10 dark:text-rose-400"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>{t.common.delete}</span>
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          ) : null}
        </Card>
      ) : null}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              {t.today.habitsTitle}
            </h2>
            {activeHabits.length > 0 ? (
              <span className="tabular-nums rounded-lg bg-emerald-500/12 px-2.5 py-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                {todayHabitPercent}
                {t.common.percentSymbol}
              </span>
            ) : null}
          </div>

          {activeHabits.length === 0 ? (
            <EmptyState
              icon={<CheckSquare className="h-5 w-5" />}
              title={t.today.emptyHabitsTitle}
              description={t.today.emptyHabitsDescription}
              actionLabel={t.today.emptyHabitsCta}
              onAction={() => onNavigate('habits')}
            />
          ) : (
            <ul className="space-y-2.5">
              {activeHabits.map((habit) => {
                const checked = todayCompletedHabits.has(habit.id);
                return (
                  <li key={habit.id}>
                    <button
                      type="button"
                      onClick={() => toggleHabitLog(habit.id, today)}
                      className={`flex w-full items-center justify-between gap-3 rounded-xl border px-4 py-3 text-start transition ${
                        checked
                          ? 'border-emerald-500/40 bg-emerald-500/10'
                          : 'border-slate-200 bg-slate-50/70 hover:border-slate-300 dark:border-[#1e2836] dark:bg-[#171f2b] dark:hover:border-[#2a384b]'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <span
                          className="h-2.5 w-2.5 shrink-0 rounded-full"
                          style={{ backgroundColor: habit.color }}
                        />
                        <span className="text-sm font-medium text-slate-900 dark:text-slate-100">
                          {habit.name}
                        </span>
                      </div>
                      <span
                        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border transition ${
                          checked
                            ? 'border-emerald-500 bg-emerald-500 text-white'
                            : 'border-slate-400 dark:border-slate-500'
                        }`}
                      >
                        {checked ? <Check className="h-3.5 w-3.5" /> : null}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>

        <Card className="space-y-4">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            {t.today.goalsNextStepsTitle}
          </h2>

          {data.goals.length === 0 ? (
            <EmptyState
              icon={<Target className="h-5 w-5" />}
              title={t.today.emptyGoalsTitle}
              description={t.today.emptyGoalsDescription}
              actionLabel={t.today.emptyGoalsCta}
              onAction={() => onNavigate('year2027')}
            />
          ) : (
            <ul className="space-y-2.5">
              {data.goals.map((goal) => {
                const percent = computeGoalPercent(goal);
                return (
                  <li
                    key={goal.id}
                    className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-[#1e2836] dark:bg-[#171f2b]"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {goal.title}
                      </span>
                      <span className="tabular-nums text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                        {percent}
                        {t.common.percentSymbol}
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-300">
                      <span className="font-medium text-slate-500 dark:text-slate-400">
                        {t.today.nextStepPrefix}{' '}
                      </span>
                      {goal.nextStep}
                    </p>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
      </div>

      <Card>
        <form onSubmit={handleSaveJournal} className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-emerald-500" />
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                {t.today.journalPromptTitle}
              </h2>
            </div>
            {justSaved ? (
              <span className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
                {t.today.journalSaved}
              </span>
            ) : null}
          </div>

          <p className="text-sm text-slate-500 dark:text-slate-400">
            {t.today.journalPromptQuestion}
          </p>

          <div className="flex flex-wrap items-center gap-2">
            {MOOD_SCORES.map((score) => {
              const mood = t.journal.moods[score];
              const selected = journalMood === score;
              return (
                <button
                  key={score}
                  type="button"
                  onClick={() => setJournalMood(score)}
                  aria-label={mood.label}
                  className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium transition ${
                    selected
                      ? 'border-emerald-500 bg-emerald-500/12 text-emerald-600 dark:text-emerald-400'
                      : 'border-slate-200 bg-slate-50 text-slate-600 hover:border-slate-300 dark:border-[#243041] dark:bg-[#171f2b] dark:text-slate-300'
                  }`}
                >
                  <span>{mood.emoji}</span>
                  <span>{mood.label}</span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">
            <input
              type="text"
              value={journalText}
              onChange={(e) => setJournalText(e.target.value)}
              placeholder={t.today.journalPromptHint}
              className="flex-1 rounded-xl border border-slate-300 bg-slate-50 px-4 py-2.5 text-sm text-slate-900 outline-none transition focus:border-emerald-500 dark:border-[#253244] dark:bg-[#171f2b] dark:text-slate-100"
            />
            <button
              type="submit"
              className="rounded-xl bg-emerald-500 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-emerald-600"
            >
              {t.today.saveJournal}
            </button>
          </div>
        </form>
      </Card>

      <Card>
        <form onSubmit={handleSaveDayClose} className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Moon className="h-4 w-4 text-emerald-500" />
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                {t.today.dayCloseTitle}
              </h2>
            </div>
            {dayCloseSaved ? (
              <span className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
                {t.today.dayCloseSaved}
              </span>
            ) : null}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3 dark:border-[#1e2836] dark:bg-[#171f2b]">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {t.today.dayCloseHabitsLabel}
              </p>
              <p className="tabular-nums mt-1 text-lg font-semibold text-slate-900 dark:text-slate-100">
                {dailyHabitCounts.completed} / {dailyHabitCounts.total}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3 dark:border-[#1e2836] dark:bg-[#171f2b]">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {t.today.dayCloseTasksLabel}
              </p>
              <p className="tabular-nums mt-1 text-lg font-semibold text-slate-900 dark:text-slate-100">
                {tasksCompletedToday}
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3 dark:border-[#1e2836] dark:bg-[#171f2b]">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {t.today.dayCloseTomorrowLabel}
            </p>
            <div className="mt-1 flex flex-wrap items-center gap-2">
              <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                {tomorrowFirstTask
                  ? tomorrowFirstTask.title
                  : t.today.dayCloseNoTomorrowTask}
              </p>
              {tomorrowFirstTask &&
              formatTaskTimeRange(
                tomorrowFirstTask.startTime,
                tomorrowFirstTask.endTime
              ) ? (
                <span
                  dir="ltr"
                  className="tabular-nums inline-flex shrink-0 items-center gap-1 rounded-md bg-slate-200/80 px-2 py-0.5 text-[11px] font-medium text-slate-700 dark:bg-[#232f40] dark:text-slate-300"
                >
                  <Clock className="h-3 w-3" />
                  {formatTaskTimeRange(
                    tomorrowFirstTask.startTime,
                    tomorrowFirstTask.endTime
                  )}
                </span>
              ) : null}
            </div>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="day-close-input"
              className="block text-xs font-medium text-slate-600 dark:text-slate-300"
            >
              {t.today.dayCloseInputLabel}
            </label>
            <div className="flex flex-col gap-3 sm:flex-row">
              <input
                id="day-close-input"
                type="text"
                value={dayCloseText}
                onChange={(e) => setDayCloseText(e.target.value)}
                placeholder={t.today.dayCloseInputHint}
                className="flex-1 rounded-xl border border-slate-300 bg-slate-50 px-4 py-2.5 text-sm text-slate-900 outline-none transition focus:border-emerald-500 dark:border-[#253244] dark:bg-[#171f2b] dark:text-slate-100"
              />
              <button
                type="submit"
                className="rounded-xl bg-emerald-500 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-emerald-600"
              >
                {t.today.dayCloseSave}
              </button>
            </div>
          </div>
        </form>
      </Card>

      <Modal
        open={taskModalOpen}
        title={editingTask ? t.today.editTask : t.today.addTask}
        onClose={() => {
          setTaskModalOpen(false);
          setEditingTask(null);
        }}
      >
        <TaskForm
          key={editingTask?.id ?? 'new-task'}
          initial={editingTask ?? undefined}
          onSubmit={(taskData) => {
            if (editingTask) {
              updateTask({ ...taskData, id: editingTask.id });
            } else {
              addTask(taskData);
            }
            setTaskModalOpen(false);
            setEditingTask(null);
          }}
          onCancel={() => {
            setTaskModalOpen(false);
            setEditingTask(null);
          }}
        />
      </Modal>
      <Modal
        open={studyModalOpen}
        title={editingStudyBlock ? t.studyPlan.editBlock : t.studyPlan.addBlock}
        onClose={() => {
          setStudyModalOpen(false);
          setEditingStudyBlock(null);
        }}
      >
        <StudyPlanForm
          key={editingStudyBlock?.id ?? 'new-study-block'}
          initial={editingStudyBlock ?? undefined}
          onSubmit={(blockData) => {
            if (editingStudyBlock) {
              updateStudyBlock({ ...blockData, id: editingStudyBlock.id });
            } else {
              addStudyBlock(blockData);
            }
            setStudyModalOpen(false);
            setEditingStudyBlock(null);
          }}
          onCancel={() => {
            setStudyModalOpen(false);
            setEditingStudyBlock(null);
          }}
          onDelete={
            editingStudyBlock
              ? () => {
                  deleteStudyBlock(editingStudyBlock.id);
                  setStudyModalOpen(false);
                  setEditingStudyBlock(null);
                }
              : undefined
          }
        />
      </Modal>
    </div>
  );
}
