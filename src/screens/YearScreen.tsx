import { useMemo, useState } from 'react';
import { Calendar, Minus, Pencil, Plus, Target, Trash2 } from 'lucide-react';
import { Card } from '../components/Card';
import { EmptyState } from '../components/EmptyState';
import { GoalForm } from '../components/GoalForm';
import { Modal } from '../components/Modal';
import { ProgressRing } from '../components/ProgressRing';
import { useDashboard } from '../context/DashboardContext';
import type { Goal } from '../types';
import {
  computeGoalPercent,
  computeYear2027Metrics,
  formatShortDate,
} from '../utils/metrics';

export function YearScreen() {
  const { data, t, addGoal, updateGoal, deleteGoal } = useDashboard();
  const [modalOpen, setModalOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState<Goal | null>(null);

  const metrics = useMemo(() => computeYear2027Metrics(), []);

  const openCreateModal = () => {
    setEditingGoal(null);
    setModalOpen(true);
  };

  const openEditModal = (goal: Goal) => {
    setEditingGoal(goal);
    setModalOpen(true);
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
        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-emerald-600"
        >
          <Plus className="h-4 w-4" />
          <span>{t.year2027.addGoal}</span>
        </button>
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
            return (
              <Card key={goal.id} className="flex flex-col justify-between gap-5">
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
                          {formatShortDate(goal.deadline, data.settings.lang)}
                        </span>
                      </span>
                    ) : null}
                  </div>

                  <div className="flex items-center gap-1">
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
    </div>
  );
}
