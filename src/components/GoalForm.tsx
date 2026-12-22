import { useState, type FormEvent } from 'react';
import { useDashboard } from '../context/DashboardContext';
import type { Goal } from '../types';

interface GoalFormProps {
  initial?: Goal;
  onSubmit: (goal: Omit<Goal, 'id'>) => void;
  onCancel: () => void;
}

export function GoalForm({ initial, onSubmit, onCancel }: GoalFormProps) {
  const { t } = useDashboard();
  const [title, setTitle] = useState(initial?.title ?? '');
  const [category, setCategory] = useState(initial?.category ?? '');
  const [target, setTarget] = useState(String(initial?.target ?? 10));
  const [current, setCurrent] = useState(String(initial?.current ?? 0));
  const [unit, setUnit] = useState(initial?.unit ?? '');
  const [nextStep, setNextStep] = useState(initial?.nextStep ?? '');
  const [deadline, setDeadline] = useState(initial?.deadline ?? '');

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const parsedTarget = Math.max(1, Number(target) || 1);
    const parsedCurrent = Math.max(0, Number(current) || 0);
    if (!title.trim() || !category.trim() || !unit.trim() || !nextStep.trim()) {
      return;
    }
    onSubmit({
      title: title.trim(),
      category: category.trim(),
      target: parsedTarget,
      current: parsedCurrent,
      unit: unit.trim(),
      nextStep: nextStep.trim(),
      deadline: deadline.trim() || undefined,
    });
  };

  const inputClass =
    'w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-emerald-500 dark:border-[#253244] dark:bg-[#171f2b] dark:text-slate-100 dark:focus:border-emerald-500';
  const labelClass =
    'mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-300';

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className={labelClass}>{t.year2027.form.titleLabel}</label>
        <input
          type="text"
          required
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder={t.year2027.form.titleHint}
          className={inputClass}
        />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label className={labelClass}>{t.year2027.form.categoryLabel}</label>
          <input
            type="text"
            required
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            placeholder={t.year2027.form.categoryHint}
            className={inputClass}
          />
        </div>
        <div>
          <label className={labelClass}>{t.year2027.form.unitLabel}</label>
          <input
            type="text"
            required
            value={unit}
            onChange={(e) => setUnit(e.target.value)}
            placeholder={t.year2027.form.unitHint}
            className={inputClass}
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className={labelClass}>{t.year2027.form.currentLabel}</label>
          <input
            type="number"
            min={0}
            step="any"
            required
            value={current}
            onChange={(e) => setCurrent(e.target.value)}
            className={`${inputClass} tabular-nums`}
          />
        </div>
        <div>
          <label className={labelClass}>{t.year2027.form.targetLabel}</label>
          <input
            type="number"
            min={1}
            step="any"
            required
            value={target}
            onChange={(e) => setTarget(e.target.value)}
            className={`${inputClass} tabular-nums`}
          />
        </div>
      </div>

      <div>
        <label className={labelClass}>{t.year2027.form.nextStepLabel}</label>
        <input
          type="text"
          required
          value={nextStep}
          onChange={(e) => setNextStep(e.target.value)}
          placeholder={t.year2027.form.nextStepHint}
          className={inputClass}
        />
      </div>

      <div>
        <label className={labelClass}>
          {t.year2027.form.deadlineLabel} ({t.common.optional})
        </label>
        <input
          type="date"
          value={deadline}
          onChange={(e) => setDeadline(e.target.value)}
          className={`${inputClass} tabular-nums`}
        />
      </div>

      <div className="flex items-center justify-end gap-3 pt-2">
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
    </form>
  );
}
