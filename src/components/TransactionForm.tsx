import { useState, type FormEvent } from 'react';
import { useDashboard } from '../context/DashboardContext';
import type { Transaction, TransactionType } from '../types';
import { todayKey } from '../utils/metrics';

interface TransactionFormProps {
  initial?: Transaction;
  onSubmit: (tx: Omit<Transaction, 'id'>) => void;
  onCancel?: () => void;
}

export function TransactionForm({
  initial,
  onSubmit,
  onCancel,
}: TransactionFormProps) {
  const { t } = useDashboard();
  const [date, setDate] = useState(initial?.date ?? todayKey());
  const [amount, setAmount] = useState(initial ? String(initial.amount) : '');
  const [type, setType] = useState<TransactionType>(initial?.type ?? 'expense');
  const [category, setCategory] = useState(initial?.category ?? '');
  const [note, setNote] = useState(initial?.note ?? '');
  const [recurringMonthly, setRecurringMonthly] = useState(
    Boolean(initial?.recurringMonthly)
  );

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const numericAmount = Number(amount);
    if (
      !Number.isFinite(numericAmount) ||
      numericAmount <= 0 ||
      !category.trim()
    ) {
      return;
    }
    onSubmit({
      date,
      amount: numericAmount,
      type,
      category: category.trim(),
      note: note.trim() || undefined,
      ...(recurringMonthly ? { recurringMonthly: true } : {}),
      ...(initial?.recurringSourceId
        ? { recurringSourceId: initial.recurringSourceId }
        : {}),
      ...(initial?.recurringMonth
        ? { recurringMonth: initial.recurringMonth }
        : {}),
      ...(recurringMonthly && initial?.lastGeneratedMonth
        ? { lastGeneratedMonth: initial.lastGeneratedMonth }
        : {}),
    });
    if (!initial) {
      setAmount('');
      setCategory('');
      setNote('');
      setRecurringMonthly(false);
    }
  };

  const inputClass =
    'w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-emerald-500 dark:border-[#253244] dark:bg-[#171f2b] dark:text-slate-100';

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-2 gap-2">
        {(['expense', 'income'] as const).map((option) => (
          <button
            key={option}
            type="button"
            onClick={() => setType(option)}
            className={`rounded-xl border px-3.5 py-2.5 text-sm font-medium transition ${
              type === option
                ? 'border-emerald-500 bg-emerald-500/12 text-emerald-600 dark:text-emerald-400'
                : 'border-slate-300 text-slate-600 hover:bg-slate-100 dark:border-[#253244] dark:text-slate-300 dark:hover:bg-[#1a2330]'
            }`}
          >
            {option === 'income' ? t.money.income : t.money.expense}
          </button>
        ))}
      </div>

      <div
        className={`grid grid-cols-1 gap-4 sm:grid-cols-2 ${
          initial ? '' : 'lg:grid-cols-4'
        }`}
      >
        <div>
          <label className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-300">
            {t.money.dateLabel}
          </label>
          <input
            type="date"
            required
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className={`${inputClass} tabular-nums`}
          />
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-300">
            {t.money.amountLabel}
          </label>
          <input
            type="number"
            min={0.01}
            step="any"
            required
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className={`${inputClass} tabular-nums`}
          />
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-300">
            {t.money.categoryLabel}
          </label>
          <input
            type="text"
            required
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            placeholder={t.money.categoryHint}
            className={inputClass}
          />
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-300">
            {t.money.noteLabel} ({t.common.optional})
          </label>
          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder={t.money.noteHint}
            className={inputClass}
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <label className="inline-flex cursor-pointer items-center gap-2.5 text-sm text-slate-700 dark:text-slate-200">
          <input
            type="checkbox"
            checked={recurringMonthly}
            onChange={(e) => setRecurringMonthly(e.target.checked)}
            className="h-4 w-4 rounded border-slate-300 accent-emerald-500 dark:border-[#253244]"
          />
          <span>{t.money.recurringMonthlyLabel}</span>
        </label>

        <div className="flex items-center gap-3">
          {onCancel ? (
            <button
              type="button"
              onClick={onCancel}
              className="rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-100 dark:border-[#253244] dark:text-slate-300 dark:hover:bg-[#1a2330]"
            >
              {t.common.cancel}
            </button>
          ) : null}
          <button
            type="submit"
            className="rounded-xl bg-emerald-500 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-emerald-600"
          >
            {initial ? t.common.save : t.money.addTransaction}
          </button>
        </div>
      </div>
    </form>
  );
}
