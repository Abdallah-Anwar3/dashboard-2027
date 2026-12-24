import { useMemo, useState } from 'react';
import dayjs from 'dayjs';
import 'dayjs/locale/ar';
import 'dayjs/locale/en';
import {
  Archive,
  Check,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  Flame,
  Pencil,
  Plus,
  RotateCcw,
  Target,
} from 'lucide-react';
import { Card } from '../components/Card';
import { EmptyState } from '../components/EmptyState';
import { HabitForm } from '../components/HabitForm';
import { Modal } from '../components/Modal';
import {
  MonthlyHeatmap,
  type HeatmapDisplayCell,
  type HeatmapTone,
} from '../components/MonthlyHeatmap';
import { useDashboard } from '../context/DashboardContext';
import type { Habit } from '../types';
import {
  computeDayCompletionPercent,
  computeHabitStreak,
  computeMonthlyHabitHeatmap,
  formatShortDate,
  getHabitWeeklyTarget,
  getWeekDates,
  todayKey,
} from '../utils/metrics';

function percentToTone(percent: number): HeatmapTone {
  if (percent <= 0) {
    return 'empty';
  }
  if (percent < 50) {
    return 'low';
  }
  if (percent < 80) {
    return 'mid';
  }
  if (percent < 100) {
    return 'high';
  }
  return 'full';
}

export function HabitsScreen() {
  const {
    data,
    t,
    addHabit,
    updateHabit,
    archiveHabit,
    restoreHabit,
    toggleHabitLog,
  } = useDashboard();
  const [modalOpen, setModalOpen] = useState(false);
  const [editingHabit, setEditingHabit] = useState<Habit | null>(null);
  const [weekOffset, setWeekOffset] = useState(0);
  const [heatmapMonthOffset, setHeatmapMonthOffset] = useState(0);

  const lang = data.settings.lang;
  const today = todayKey();
  const weekDates = useMemo(() => getWeekDates(weekOffset), [weekOffset]);

  const activeHabits = useMemo(
    () => data.habits.filter((habit) => !habit.archivedAt),
    [data.habits]
  );

  const archivedHabits = useMemo(
    () => data.habits.filter((habit) => Boolean(habit.archivedAt)),
    [data.habits]
  );

  const hasDailyHabits = useMemo(
    () => activeHabits.some((habit) => habit.cadence === 'daily'),
    [activeHabits]
  );

  const goalMap = useMemo(
    () => new Map(data.goals.map((goal) => [goal.id, goal])),
    [data.goals]
  );

  const logSet = useMemo(
    () => new Set(data.habitLogs.map((log) => `${log.habitId}:${log.date}`)),
    [data.habitLogs]
  );

  const heatmapMonthKey = useMemo(
    () => dayjs().startOf('month').add(heatmapMonthOffset, 'month').format('YYYY-MM'),
    [heatmapMonthOffset]
  );

  const heatmapData = useMemo(
    () =>
      computeMonthlyHabitHeatmap(
        heatmapMonthKey,
        activeHabits,
        data.habitLogs,
        today
      ),
    [heatmapMonthKey, activeHabits, data.habitLogs, today]
  );

  const heatmapCells = useMemo<HeatmapDisplayCell[]>(
    () =>
      heatmapData.cells.map((cell) => ({
        date: cell.date,
        day: cell.day,
        title: `${formatShortDate(cell.date, lang)} — ${cell.completed}/${cell.total} (${cell.percent}${t.common.percentSymbol})`,
        tone: percentToTone(cell.percent),
        isToday: cell.isToday,
      })),
    [heatmapData.cells, lang, t.common.percentSymbol]
  );

  const openCreateModal = () => {
    setEditingHabit(null);
    setModalOpen(true);
  };

  const openEditModal = (habit: Habit) => {
    setEditingHabit(habit);
    setModalOpen(true);
  };

  const isRtl = lang === 'ar';

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100 sm:text-3xl">
          {t.habits.title}
        </h1>
        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-emerald-600"
        >
          <Plus className="h-4 w-4" />
          <span>{t.habits.addHabit}</span>
        </button>
      </header>

      {activeHabits.length === 0 ? (
        <EmptyState
          icon={<CheckSquare className="h-5 w-5" />}
          title={t.habits.emptyTitle}
          description={t.habits.emptyDescription}
          actionLabel={t.habits.emptyCta}
          onAction={openCreateModal}
        />
      ) : (
        <Card className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setWeekOffset((prev) => prev - 1)}
                aria-label={t.habits.previousWeek}
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-300 text-slate-600 transition hover:bg-slate-100 dark:border-[#253244] dark:text-slate-300 dark:hover:bg-[#1a2330]"
              >
                {isRtl ? (
                  <ChevronRight className="h-4 w-4" />
                ) : (
                  <ChevronLeft className="h-4 w-4" />
                )}
              </button>
              <button
                type="button"
                onClick={() => setWeekOffset(0)}
                className="rounded-xl border border-slate-300 px-3 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-100 dark:border-[#253244] dark:text-slate-300 dark:hover:bg-[#1a2330]"
              >
                {t.habits.currentWeek}
              </button>
              <button
                type="button"
                onClick={() => setWeekOffset((prev) => prev + 1)}
                aria-label={t.habits.nextWeek}
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-300 text-slate-600 transition hover:bg-slate-100 dark:border-[#253244] dark:text-slate-300 dark:hover:bg-[#1a2330]"
              >
                {isRtl ? (
                  <ChevronLeft className="h-4 w-4" />
                ) : (
                  <ChevronRight className="h-4 w-4" />
                )}
              </button>
            </div>
            <p className="tabular-nums text-xs text-slate-500 dark:text-slate-400">
              {dayjs(weekDates[0]).locale(lang).format('D MMM')} —{' '}
              {dayjs(weekDates[6]).locale(lang).format('D MMM YYYY')}
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[650px] border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-[#1e2836]">
                  <th className="py-3 text-start text-xs font-medium text-slate-500 dark:text-slate-400">
                    {t.habits.habitColumn}
                  </th>
                  {weekDates.map((dateStr) => {
                    const parsed = dayjs(dateStr).locale(lang);
                    const isToday = dateStr === today;
                    return (
                      <th
                        key={dateStr}
                        className={`px-1.5 py-3 text-center text-xs font-medium ${
                          isToday ? 'rounded-t-xl bg-emerald-500/8' : ''
                        }`}
                      >
                        <div
                          className={`mx-auto flex w-11 flex-col items-center rounded-xl py-1.5 ${
                            isToday
                              ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                              : 'text-slate-500 dark:text-slate-400'
                          }`}
                        >
                          <span className="text-[11px] font-medium">
                            {parsed.format('ddd')}
                          </span>
                          <span className="tabular-nums text-xs font-semibold">
                            {parsed.format('D')}
                          </span>
                        </div>
                      </th>
                    );
                  })}
                  <th className="px-2 py-3 text-center text-xs font-medium text-slate-500 dark:text-slate-400">
                    {t.habits.streakColumn}
                  </th>
                  <th className="w-20 py-3" />
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-200 dark:divide-[#1e2836]">
                {activeHabits.map((habit) => {
                  const streak = computeHabitStreak(habit, data.habitLogs);
                  const streakUnit =
                    habit.cadence === 'daily'
                      ? t.habits.daysShort
                      : t.habits.weeksShort;
                  const weeklyTarget = getHabitWeeklyTarget(habit);
                  const weeklyLoggedCount =
                    habit.cadence === 'weekly'
                      ? weekDates.reduce(
                          (acc, dateStr) =>
                            acc + (logSet.has(`${habit.id}:${dateStr}`) ? 1 : 0),
                          0
                        )
                      : 0;
                  const weeklyGoalMet = weeklyLoggedCount >= weeklyTarget;
                  const linkedGoal = habit.goalId
                    ? goalMap.get(habit.goalId)
                    : undefined;

                  return (
                    <tr key={habit.id}>
                      <td className="py-3.5 pe-3">
                        <div className="flex items-center gap-2.5">
                          <span
                            className="h-2.5 w-2.5 shrink-0 rounded-full"
                            style={{ backgroundColor: habit.color }}
                          />
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                                {habit.name}
                              </p>
                              {habit.cadence === 'weekly' ? (
                                <span
                                  className={`tabular-nums rounded-md px-1.5 py-0.5 text-[11px] font-semibold ${
                                    weeklyGoalMet
                                      ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                                      : 'bg-slate-100 text-slate-600 dark:bg-[#171f2b] dark:text-slate-300'
                                  }`}
                                >
                                  {weeklyLoggedCount}/{weeklyTarget}
                                </span>
                              ) : null}
                            </div>
                            <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-slate-500 dark:text-slate-400">
                              <span className="tabular-nums">
                                {habit.cadence === 'daily'
                                  ? t.habits.cadenceDaily
                                  : `${t.habits.cadenceWeekly} · ${weeklyTarget} ${t.habits.perWeekShort}`}
                              </span>
                              {linkedGoal ? (
                                <span className="inline-flex items-center gap-1 rounded-md bg-emerald-500/12 px-1.5 py-0.5 text-[10px] font-medium text-emerald-600 dark:text-emerald-400">
                                  <Target className="h-2.5 w-2.5" />
                                  <span className="max-w-[130px] truncate">
                                    {linkedGoal.title}
                                  </span>
                                </span>
                              ) : null}
                            </div>
                          </div>
                        </div>
                      </td>

                      {weekDates.map((dateStr) => {
                        const completed = logSet.has(`${habit.id}:${dateStr}`);
                        const isToday = dateStr === today;
                        return (
                          <td
                            key={dateStr}
                            className={`px-1.5 py-3 text-center ${
                              isToday ? 'bg-emerald-500/8' : ''
                            }`}
                          >
                            <button
                              type="button"
                              onClick={() => toggleHabitLog(habit.id, dateStr)}
                              aria-label={`${t.habits.toggleCellAria}: ${habit.name} ${dateStr}`}
                              className={`mx-auto flex h-9 w-9 items-center justify-center rounded-xl border transition ${
                                completed
                                  ? 'border-transparent text-white'
                                  : 'border-slate-300 bg-slate-50 hover:border-emerald-500/50 dark:border-[#253244] dark:bg-[#171f2b]'
                              }`}
                              style={
                                completed
                                  ? { backgroundColor: habit.color }
                                  : undefined
                              }
                            >
                              {completed ? (
                                <Check className="h-4 w-4" />
                              ) : null}
                            </button>
                          </td>
                        );
                      })}

                      <td className="px-2 py-3 text-center">
                        <span className="tabular-nums inline-flex items-center gap-1 rounded-lg bg-emerald-500/12 px-2.5 py-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                          <Flame className="h-3.5 w-3.5" />
                          {streak}
                          {streakUnit}
                        </span>
                      </td>

                      <td className="py-3 text-center">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openEditModal(habit)}
                            aria-label={t.habits.editHabitAria}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-800 dark:hover:bg-[#1a2330] dark:hover:text-slate-100"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => archiveHabit(habit.id)}
                            aria-label={t.habits.archiveHabitAria}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-[#1a2330] dark:hover:text-slate-200"
                          >
                            <Archive className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>

              <tfoot>
                <tr className="border-t-2 border-slate-200 dark:border-[#1e2836]">
                  <td className="py-3.5 text-xs font-semibold text-slate-600 dark:text-slate-300">
                    {t.habits.dayCompletionRow}
                  </td>
                  {weekDates.map((dateStr) => {
                    const pct = computeDayCompletionPercent(
                      dateStr,
                      activeHabits,
                      data.habitLogs
                    );
                    const isToday = dateStr === today;
                    return (
                      <td
                        key={dateStr}
                        className={`tabular-nums px-1.5 py-3.5 text-center text-xs font-semibold text-emerald-600 dark:text-emerald-400 ${
                          isToday ? 'rounded-b-xl bg-emerald-500/8' : ''
                        }`}
                      >
                        {pct}
                        {t.common.percentSymbol}
                      </td>
                    );
                  })}
                  <td colSpan={2} />
                </tr>
              </tfoot>
            </table>
          </div>
        </Card>
      )}

      {hasDailyHabits ? (
        <MonthlyHeatmap
          title={t.habits.heatmapTitle}
          monthKey={heatmapMonthKey}
          lang={lang}
          previousLabel={t.money.previousMonth}
          currentLabel={t.money.currentMonth}
          nextLabel={t.money.nextMonth}
          leadingBlankDays={heatmapData.leadingBlankDays}
          cells={heatmapCells}
          onPrevMonth={() => setHeatmapMonthOffset((prev) => prev - 1)}
          onCurrentMonth={() => setHeatmapMonthOffset(0)}
          onNextMonth={() => setHeatmapMonthOffset((prev) => prev + 1)}
        />
      ) : null}

      {archivedHabits.length > 0 ? (
        <Card className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Archive className="h-4 w-4 text-slate-400" />
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                {t.habits.archivedSectionTitle}
              </h2>
            </div>
            <span className="tabular-nums rounded-lg bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600 dark:bg-[#171f2b] dark:text-slate-300">
              {archivedHabits.length}
            </span>
          </div>

          <ul className="space-y-2.5">
            {archivedHabits.map((habit) => (
              <li
                key={habit.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3 dark:border-[#1e2836] dark:bg-[#171f2b]"
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-full opacity-60"
                    style={{ backgroundColor: habit.color }}
                  />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-slate-700 dark:text-slate-200">
                      {habit.name}
                    </p>
                    <p className="tabular-nums text-xs text-slate-500 dark:text-slate-400">
                      {habit.cadence === 'daily'
                        ? t.habits.cadenceDaily
                        : `${t.habits.cadenceWeekly} · ${getHabitWeeklyTarget(habit)} ${t.habits.perWeekShort}`}
                      {habit.archivedAt
                        ? ` · ${t.habits.archivedOnPrefix} ${formatShortDate(habit.archivedAt, lang)}`
                        : ''}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => restoreHabit(habit.id)}
                  aria-label={`${t.habits.restoreHabitAria}: ${habit.name}`}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:border-emerald-500/50 hover:text-emerald-600 dark:border-[#253244] dark:text-slate-200 dark:hover:text-emerald-400"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>{t.habits.restoreHabit}</span>
                </button>
              </li>
            ))}
          </ul>
        </Card>
      ) : null}

      <Modal
        open={modalOpen}
        title={editingHabit ? t.habits.editHabit : t.habits.addHabit}
        onClose={() => {
          setModalOpen(false);
          setEditingHabit(null);
        }}
      >
        <HabitForm
          key={editingHabit?.id ?? 'new-habit'}
          initial={editingHabit ?? undefined}
          onSubmit={(habitData) => {
            if (editingHabit) {
              updateHabit({
                ...habitData,
                id: editingHabit.id,
                ...(editingHabit.archivedAt
                  ? { archivedAt: editingHabit.archivedAt }
                  : {}),
              });
            } else {
              addHabit(habitData);
            }
            setModalOpen(false);
            setEditingHabit(null);
          }}
          onCancel={() => {
            setModalOpen(false);
            setEditingHabit(null);
          }}
        />
      </Modal>
    </div>
  );
}
