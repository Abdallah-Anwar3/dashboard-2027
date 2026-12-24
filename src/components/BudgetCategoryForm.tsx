import { useState, type FormEvent } from 'react';
import { Trash2 } from 'lucide-react';
import { useDashboard } from '../context/DashboardContext';
import type { BudgetCategory } from '../types';

interface BudgetCategoryFormProps {
  initial?: BudgetCategory;
  onSubmit: (category: Omit<BudgetCategory, 'id'>) => void;
  onCancel: () => void;
  onDelete?: () => void;
}

export function BudgetCategoryForm({
  initial,
  onSubmit,
  onCancel,
  onDelete,
}: BudgetCategoryFormProps) {
  const { t } = useDashboard();
  const [label, setLabel] = useState(initial?.label ?? '');
  const [amount, setAmount] = useState(initial ? String(initial.amount) : '');

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const numericAmount = Number(amount);
    if (
      !label.trim() ||
      !Number.isFinite(numericAmount) ||
      numericAmount <= 0
    ) {
      return;
    }
    onSubmit({
      label: label.trim(),
      amount: numericAmount,
    });
  };

  const inputClass =
    'w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-emerald-500 dark:border-[#253244] dark:bg-[#171f2b] dark:text-slate-100';

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label
          htmlFor="budget-category-label"
          className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-300"
        >
          {t.money.budgetCategoryLabel}
        </label>
        <input
          id="budget-category-label"
          type="text"
          required
          value={label}
          onChange={(e) => setLabel(e.target.value)}
          placeholder={t.money.budgetCategoryHint}
          className={inputClass}
        />
      </div>

      <div>
        <label
          htmlFor="budget-category-amount"
          className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-300"
        >
          {t.money.budgetCategoryAmountLabel}
        </label>
        <input
          id="budget-category-amount"
          type="number"
          min={1}
          step="any"
          required
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          className={`${inputClass} tabular-nums`}
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
        {onDelete ? (
          <button
            type="button"
            onClick={onDelete}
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
