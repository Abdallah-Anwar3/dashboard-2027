import { useState, type FormEvent } from 'react';
import { Trash2 } from 'lucide-react';
import { useDashboard } from '../context/DashboardContext';
import type { SavingsGoal } from '../types';
import { formatAmount } from '../utils/metrics';

interface SavingsGoalFormProps {
  initial?: SavingsGoal;
  onSubmit: (goal: SavingsGoal) => void;
  onCancel: () => void;
  onClear?: () => void;
}

export function SavingsGoalForm({
  initial,
  onSubmit,
  onCancel,
  onClear,
}: SavingsGoalFormProps) {
  const { data, t } = useDashboard();
  const lang = data.settings.lang;
  const [year, setYear] = useState(initial ? String(initial.year) : '');
  const [target, setTarget] = useState(initial ? String(initial.target) : '');

  const parsedTarget = Number(target);
  const monthlyPreview =
    Number.isFinite(parsedTarget) && parsedTarget > 0
      ? parsedTarget / 12
      : null;

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const numericYear = Number(year);
    const numericTarget = Number(target);
    if (
      !Number.isInteger(numericYear) ||
      numericYear < 2000 ||
      numericYear > 2100 ||
      !Number.isFinite(numericTarget) ||
      numericTarget <= 0
    ) {
      return;
    }
    onSubmit({
      year: numericYear,
      target: numericTarget,
    });
  };

  const inputClass =
    'w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-emerald-500 dark:border-[#253244] dark:bg-[#171f2b] dark:text-slate-100';

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor="savings-goal-year"
            className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-300"
          >
            {t.money.savingsGoalYearLabel}
          </label>
          <input
            id="savings-goal-year"
            type="number"
            min={2000}
            max={2100}
            step={1}
            required
            value={year}
            onChange={(e) => setYear(e.target.value)}
            placeholder={t.money.savingsGoalYearHint}
            className={`${inputClass} tabular-nums`}
          />
        </div>

        <div>
          <label
            htmlFor="savings-goal-target"
            className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-300"
          >
            {t.money.savingsGoalTargetLabel}
          </label>
          <input
            id="savings-goal-target"
            type="number"
            min={0.01}
            step="any"
            required
            value={target}
            onChange={(e) => setTarget(e.target.value)}
            placeholder={t.money.savingsGoalTargetHint}
            className={`${inputClass} tabular-nums`}
          />
        </div>
      </div>

      {monthlyPreview !== null ? (
        <div className="rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-xs text-slate-600 dark:border-[#1e2836] dark:bg-[#171f2b] dark:text-slate-300">
          <span>{t.money.savingsMonthlyTargetLabel}: </span>
          <span className="tabular-nums font-semibold text-emerald-600 dark:text-emerald-400">
            {formatAmount(monthlyPreview, lang)}
          </span>
        </div>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
        {onClear ? (
          <button
            type="button"
            onClick={onClear}
            className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/30 px-3.5 py-2.5 text-sm font-medium text-rose-500 transition hover:bg-rose-500/10"
          >
            <Trash2 className="h-4 w-4" />
            <span>{t.common.delete}</span>
          </button>
        ) : (
          <span />
        )}
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-100 dark:border-[#253244] dark:text-slate-300 dark:hover:bg-[#1a2330]"
          >
            {t.common.cancel}
          </button>
          <button
            type="submit"
            className="rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-emerald-600"
          >
            {t.common.save}
          </button>
        </div>
      </div>
    </form>
  );
}
