import { useMemo, useState } from 'react';
import dayjs from 'dayjs';
import {
  BookOpen,
  Calendar,
  Clock,
  GraduationCap,
  ListPlus,
  Minus,
  Pencil,
  Plus,
  Target,
  Trash2,
} from 'lucide-react';
import { Card } from '../components/Card';
import { EmptyState } from '../components/EmptyState';
import { GoalForm } from '../components/GoalForm';
import { Modal } from '../components/Modal';
import { ProgressRing } from '../components/ProgressRing';
import { StudyPlanForm } from '../components/StudyPlanForm';
import { TaskForm } from '../components/TaskForm';
import { useDashboard } from '../context/DashboardContext';
import type { Goal, StudyPlanBlock, Task } from '../types';
import {
  computeGoalPercent,
  computeYear2027Metrics,
  formatShortDate,
  formatTaskTimeRange,
  isTaskDone,
  sortStudyPlan,
  todayKey,
} from '../utils/metrics';

export function YearScreen() {
  const {
    data,
    t,
    addGoal,
    updateGoal,
    deleteGoal,
    addTask,
    toggleTask,
    addStudyBlock,
    updateStudyBlock,
    deleteStudyBlock,
  } = useDashboard();
  const [modalOpen, setModalOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState<Goal | null>(null);
  const [taskModalGoalId, setTaskModalGoalId] = useState<string | null>(null);
  const [studyModalOpen, setStudyModalOpen] = useState(false);
  const [editingStudyBlock, setEditingStudyBlock] =
    useState<StudyPlanBlock | null>(null);

  const today = todayKey();
  const lang = data.settings.lang;
  const metrics = useMemo(() => computeYear2027Metrics(), []);

  const sortedStudyPlan = useMemo(
    () => sortStudyPlan(data.studyPlan),
    [data.studyPlan]
  );

  const openTasksByGoal = useMemo(() => {
    const map = new Map<string, Task[]>();
    for (const task of data.tasks) {
      if (!task.goalId || isTaskDone(task, today)) {
        continue;
      }
      const list = map.get(task.goalId);
      if (list) {
        list.push(task);
      } else {
        map.set(task.goalId, [task]);
      }
    }
    return map;
  }, [data.tasks, today]);

  const openCreateModal = () => {
    setEditingGoal(null);
    setModalOpen(true);
  };

  const openEditModal = (goal: Goal) => {
    setEditingGoal(goal);
    setModalOpen(true);
  };

  const openCreateStudyModal = () => {
    setEditingStudyBlock(null);
    setStudyModalOpen(true);
  };

  const openEditStudyModal = (block: StudyPlanBlock) => {
    setEditingStudyBlock(block);
    setStudyModalOpen(true);
  };

  const handleStep = (goal: Goal, delta: number) => {
    const nextCurrent = Math.max(0, goal.current + delta);
    updateGoal({ ...goal, current: nextCurrent });
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100 sm:text-3xl">
          {t.year2027.title}
        </h1>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={openCreateStudyModal}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-medium text-slate-700 transition hover:border-emerald-500/50 hover:text-emerald-600 dark:border-[#253244] dark:text-slate-200 dark:hover:text-emerald-400"
          >
            <BookOpen className="h-4 w-4" />
            <span>{t.studyPlan.addBlock}</span>
          </button>
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-emerald-600"
          >
            <Plus className="h-4 w-4" />
            <span>{t.year2027.addGoal}</span>
          </button>
        </div>
      </header>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {t.year2027.daysRemainingLabel}
          </p>
          <p className="tabular-nums mt-2 text-3xl font-bold text-slate-900 dark:text-slate-100">
            {metrics.daysRemaining}{' '}
            <span className="text-sm font-medium text-slate-500 dark:text-slate-400">
              {t.year2027.daysUnit}
            </span>
          </p>
          {metrics.daysUntilStart > 0 ? (
            <p className="tabular-nums mt-1 text-xs text-emerald-600 dark:text-emerald-400">
              {t.year2027.startsInLabel} {metrics.daysUntilStart}{' '}
              {t.year2027.daysUnit}
            </p>
          ) : null}
        </Card>

        <Card>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {t.year2027.yearProgressLabel}
          </p>
          <p className="tabular-nums mt-2 text-3xl font-bold text-slate-900 dark:text-slate-100">
            {metrics.progressPercent}
            {t.common.percentSymbol}
          </p>
          <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-[#1f2a38]">
            <div
              className="h-full rounded-full bg-emerald-500 transition-[width] duration-300"
              style={{ width: `${metrics.progressPercent}%` }}
            />
          </div>
        </Card>

        <Card>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {t.year2027.goalsCountLabel}
          </p>
          <p className="tabular-nums mt-2 text-3xl font-bold text-slate-900 dark:text-slate-100">
            {data.goals.length}
          </p>
        </Card>
      </div>

      <Card className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <BookOpen className="h-4 w-4 text-emerald-500" />
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              {t.studyPlan.timelineTitle}
            </h2>
            {sortedStudyPlan.length > 0 ? (
              <span className="tabular-nums rounded-md bg-emerald-500/12 px-2 py-0.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                {sortedStudyPlan.length}
              </span>
            ) : null}
          </div>

          {sortedStudyPlan.length > 0 ? (
            <button
              type="button"
              onClick={openCreateStudyModal}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:border-emerald-500/50 hover:text-emerald-600 dark:border-[#253244] dark:text-slate-200 dark:hover:text-emerald-400"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>{t.studyPlan.addBlock}</span>
            </button>
          ) : null}
        </div>

        {sortedStudyPlan.length === 0 ? (
          <EmptyState
            icon={<BookOpen className="h-5 w-5" />}
            title={t.studyPlan.emptyTitle}
            description={t.studyPlan.emptyDescription}
            actionLabel={t.studyPlan.addFirstBlock}
            onAction={openCreateStudyModal}
          />
        ) : (
          <ol className="relative space-y-3 border-s-2 border-slate-200 ps-5 dark:border-[#1e2836]">
            {sortedStudyPlan.map((block) => {
              const isCurrent =
                block.startDate <= today && today <= block.endDate;
              const isPast = block.examDate < today;
              const daysUntilExam = dayjs(block.examDate)
                .startOf('day')
                .diff(dayjs(today).startOf('day'), 'day');
              const examTimeRange = formatTaskTimeRange(
                block.examStartTime,
                block.examEndTime
              );

              return (
                <li
                  key={block.id}
                  className={`relative rounded-xl border px-4 py-3 transition ${
                    isCurrent
                      ? 'border-emerald-500/40 bg-emerald-500/8'
                      : 'border-slate-200 bg-slate-50/70 dark:border-[#1e2836] dark:bg-[#171f2b]'
                  }`}
                >
                  <span
                    className={`absolute -start-[27px] top-4 h-3 w-3 rounded-full border-2 ${
                      isCurrent
                        ? 'border-emerald-500 bg-emerald-500'
                        : isPast
                          ? 'border-slate-300 bg-slate-200 dark:border-[#2a384b] dark:bg-[#1e2836]'
                          : 'border-emerald-500 bg-white dark:bg-[#121821]'
                    }`}
                  />

                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p
                          className={`text-sm font-semibold ${
                            isPast
                              ? 'text-slate-400 line-through dark:text-slate-500'
                              : 'text-slate-900 dark:text-slate-100'
                          }`}
                        >
                          {block.subject}
                        </p>
                        {isCurrent ? (
                          <span className="rounded-md bg-emerald-500/15 px-2 py-0.5 text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
                            {t.studyPlan.activeBadge}
                          </span>
                        ) : null}
                      </div>

                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                        <span className="tabular-nums inline-flex items-center gap-1">
                          <Calendar className="h-3.5 w-3.5" />
                          {formatShortDate(block.startDate, lang)} —{' '}
                          {formatShortDate(block.endDate, lang)}
                        </span>
                        <span className="tabular-nums inline-flex items-center gap-1 font-medium text-slate-700 dark:text-slate-300">
                          <GraduationCap className="h-3.5 w-3.5 text-emerald-500" />
                          {t.studyPlan.examDateShort}:{' '}
                          {formatShortDate(block.examDate, lang)}
                          {!isPast ? (
                            <span className="text-emerald-600 dark:text-emerald-400">
                              (
                              {daysUntilExam === 0
                                ? t.studyPlan.examTodayShort
                                : `${daysUntilExam} ${t.today.commitmentsDayUnit}`}
                              )
                            </span>
                          ) : null}
                        </span>
                        {examTimeRange ? (
                          <span
                            dir="ltr"
                            className="tabular-nums inline-flex items-center gap-1 rounded-md bg-slate-200/80 px-2 py-0.5 text-[11px] font-medium text-slate-700 dark:bg-[#232f40] dark:text-slate-300"
                          >
                            <Clock className="h-3 w-3" />
                            {examTimeRange}
                          </span>
                        ) : null}
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openEditStudyModal(block)}
                        aria-label={t.studyPlan.editBlockAria}
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-200 hover:text-slate-800 dark:hover:bg-[#232f40] dark:hover:text-slate-100"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteStudyBlock(block.id)}
                        aria-label={t.studyPlan.deleteBlockAria}
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-200 hover:text-rose-500 dark:hover:bg-[#232f40]"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </li>
              );
            })}
          </ol>
        )}
      </Card>

      {data.goals.length === 0 ? (
        <EmptyState
          icon={<Target className="h-5 w-5" />}
          title={t.year2027.emptyTitle}
          description={t.year2027.emptyDescription}
          actionLabel={t.year2027.emptyCta}
          onAction={openCreateModal}
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {data.goals.map((goal) => {
            const percent = computeGoalPercent(goal);
            const openTasks = openTasksByGoal.get(goal.id) ?? [];
            const visibleTasks = openTasks.slice(0, 3);
            const extraTasksCount = openTasks.length - visibleTasks.length;

            return (
              <div key={goal.id} className="flex flex-col gap-2.5">
                <Card className="flex flex-1 flex-col justify-between gap-5">
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0 flex-1 space-y-2">
                      <span className="inline-block rounded-lg bg-emerald-500/12 px-2.5 py-1 text-xs font-medium text-emerald-600 dark:text-emerald-400">
                        {goal.category}
                      </span>
                      <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                        {goal.title}
                      </h2>
                      <p className="tabular-nums text-xs text-slate-500 dark:text-slate-400">
                        {goal.current} / {goal.target} {goal.unit}
                      </p>
                    </div>

                    <ProgressRing
                      percent={percent}
                      label={`${goal.current}/${goal.target}`}
                      sublabel={`${percent}${t.common.percentSymbol}`}
                    />
                  </div>

                  <div className="rounded-xl bg-slate-50 px-3.5 py-3 dark:bg-[#171f2b]">
                    <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                      {t.year2027.nextStepLabel}
                    </p>
                    <p className="mt-1 text-sm text-slate-800 dark:text-slate-200">
                      {goal.nextStep}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-4 dark:border-[#1e2836]">
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleStep(goal, -1)}
                        aria-label={t.year2027.decrementAria}
                        className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-300 text-slate-600 transition hover:bg-slate-100 dark:border-[#253244] dark:text-slate-300 dark:hover:bg-[#1a2330]"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleStep(goal, 1)}
                        aria-label={t.year2027.incrementAria}
                        className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-600 transition hover:bg-emerald-500/25 dark:text-emerald-400"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                      {goal.deadline ? (
                        <span className="ms-2 inline-flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400">
                          <Calendar className="h-3.5 w-3.5" />
                          <span className="tabular-nums">
                            {formatShortDate(goal.deadline, lang)}
                          </span>
                        </span>
                      ) : null}
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setTaskModalGoalId(goal.id)}
                        aria-label={t.year2027.addGoalTaskAria}
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-emerald-600 dark:hover:bg-[#1a2330] dark:hover:text-emerald-400"
                      >
                        <ListPlus className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => openEditModal(goal)}
                        aria-label={t.year2027.editGoalAria}
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-800 dark:hover:bg-[#1a2330] dark:hover:text-slate-100"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteGoal(goal.id)}
                        aria-label={t.year2027.deleteGoalAria}
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-rose-500 dark:hover:bg-[#1a2330]"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </Card>

                {openTasks.length > 0 ? (
                  <div className="rounded-2xl border border-slate-200 bg-white px-4 py-3 dark:border-[#1e2836] dark:bg-[#121821]">
                    <div className="mb-2 flex items-center justify-between gap-2">
                      <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                        {t.year2027.openTasksLabel}
                      </span>
                      <span className="tabular-nums rounded-md bg-emerald-500/12 px-2 py-0.5 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                        {openTasks.length}
                      </span>
                    </div>
                    <ul className="space-y-1.5">
                      {visibleTasks.map((task) => {
                        const timeRange = formatTaskTimeRange(
                          task.startTime,
                          task.endTime
                        );
                        return (
                          <li key={task.id}>
                            <button
                              type="button"
                              onClick={() => toggleTask(task.id)}
                              aria-label={`${t.year2027.toggleTaskAria}: ${task.title}`}
                              className="flex w-full items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-start text-xs font-medium text-slate-800 transition hover:border-emerald-500/40 dark:border-[#1e2836] dark:bg-[#171f2b] dark:text-slate-100"
                            >
                              <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded border border-slate-400 dark:border-slate-500" />
                              <span className="min-w-0 flex-1 truncate">
                                {task.title}
                              </span>
                              {timeRange ? (
                                <span
                                  dir="ltr"
                                  className="tabular-nums inline-flex shrink-0 items-center gap-1 rounded-md bg-slate-200/80 px-1.5 py-0.5 text-[10px] font-medium text-slate-700 dark:bg-[#232f40] dark:text-slate-300"
                                >
                                  <Clock className="h-2.5 w-2.5" />
                                  {timeRange}
                                </span>
                              ) : null}
                              {task.dueDate ? (
                                <span className="tabular-nums shrink-0 text-[11px] text-slate-500 dark:text-slate-400">
                                  {formatShortDate(task.dueDate, lang)}
                                </span>
                              ) : null}
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                    {extraTasksCount > 0 ? (
                      <p className="tabular-nums mt-2 text-xs text-slate-500 dark:text-slate-400">
                        +{extraTasksCount} {t.year2027.moreTasks}
                      </p>
                    ) : null}
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
      )}

      <Modal
        open={modalOpen}
        title={editingGoal ? t.year2027.editGoal : t.year2027.addGoal}
        onClose={() => setModalOpen(false)}
      >
        <GoalForm
          key={editingGoal?.id ?? 'new'}
          initial={editingGoal ?? undefined}
          onSubmit={(goalData) => {
            if (editingGoal) {
              updateGoal({ ...goalData, id: editingGoal.id });
            } else {
              addGoal(goalData);
            }
            setModalOpen(false);
          }}
          onCancel={() => setModalOpen(false)}
        />
      </Modal>

      <Modal
        open={taskModalGoalId !== null}
        title={t.today.addTask}
        onClose={() => setTaskModalGoalId(null)}
      >
        <TaskForm
          key={taskModalGoalId ?? 'goal-task'}
          defaultGoalId={taskModalGoalId ?? undefined}
          onSubmit={(task) => {
            addTask(task);
            setTaskModalGoalId(null);
          }}
          onCancel={() => setTaskModalGoalId(null)}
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
