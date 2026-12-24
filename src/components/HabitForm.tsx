import { useState, type FormEvent } from 'react';
import { useDashboard } from '../context/DashboardContext';
import type { Habit, HabitCadence } from '../types';

const HABIT_COLORS = [
  '#10b981',
  '#0ea5e9',
  '#f59e0b',
  '#ef4444',
  '#14b8a6',
  '#64748b',
];

interface HabitFormProps {
  initial?: Habit;
  onSubmit: (habit: Omit<Habit, 'id'>) => void;
  onCancel: () => void;
}

export function HabitForm({ initial, onSubmit, onCancel }: HabitFormProps) {
  const { data, t } = useDashboard();
  const [name, setName] = useState(initial?.name ?? '');
  const [color, setColor] = useState(initial?.color ?? HABIT_COLORS[0]);
  const [cadence, setCadence] = useState<HabitCadence>(
    initial?.cadence ?? 'daily'
  );
  const [targetPerWeek, setTargetPerWeek] = useState(
    String(initial?.targetPerWeek ?? 3)
  );
  const [goalId, setGoalId] = useState(initial?.goalId ?? '');

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!name.trim()) {
      return;
    }
    const parsedTarget = Math.min(
      7,
      Math.max(1, Math.round(Number(targetPerWeek) || 3))
    );
    onSubmit({
      name: name.trim(),
      color,
      cadence,
      ...(cadence === 'weekly' ? { targetPerWeek: parsedTarget } : {}),
      ...(goalId ? { goalId } : {}),
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-300">
          {t.habits.habitNameLabel}
        </label>
        <input
          type="text"
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder={t.habits.habitNameHint}
          className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-emerald-500 dark:border-[#253244] dark:bg-[#171f2b] dark:text-slate-100"
        />
      </div>

      <div>
        <label className="mb-2 block text-xs font-medium text-slate-600 dark:text-slate-300">
          {t.habits.cadenceLabel}
        </label>
        <div className="grid grid-cols-2 gap-2">
          {(['daily', 'weekly'] as const).map((option) => (
            <button
              key={option}
              type="button"
              onClick={() => setCadence(option)}
              className={`rounded-xl border px-3.5 py-2.5 text-sm font-medium transition ${
                cadence === option
                  ? 'border-emerald-500 bg-emerald-500/12 text-emerald-600 dark:text-emerald-400'
                  : 'border-slate-300 text-slate-600 hover:bg-slate-100 dark:border-[#253244] dark:text-slate-300 dark:hover:bg-[#1a2330]'
              }`}
            >
              {option === 'daily'
                ? t.habits.cadenceDaily
                : t.habits.cadenceWeekly}
            </button>
          ))}
        </div>
      </div>

      {cadence === 'weekly' ? (
        <div>
          <label
            htmlFor="habit-target-per-week"
            className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-300"
          >
            {t.habits.targetPerWeekLabel}
          </label>
          <input
            id="habit-target-per-week"
            type="number"
            min={1}
            max={7}
            step={1}
            required
            value={targetPerWeek}
            onChange={(e) => setTargetPerWeek(e.target.value)}
            className="tabular-nums w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-emerald-500 dark:border-[#253244] dark:bg-[#171f2b] dark:text-slate-100"
          />
        </div>
      ) : null}

      <div>
        <label
          htmlFor="habit-goal-select"
          className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-300"
        >
          {t.habits.goalLabel} ({t.common.optional})
        </label>
        <select
          id="habit-goal-select"
          value={goalId}
          onChange={(e) => setGoalId(e.target.value)}
          className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-emerald-500 dark:border-[#253244] dark:bg-[#171f2b] dark:text-slate-100"
        >
          <option value="">{t.habits.noGoal}</option>
          {data.goals.map((goal) => (
            <option key={goal.id} value={goal.id}>
              {goal.title}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="mb-2 block text-xs font-medium text-slate-600 dark:text-slate-300">
          {t.habits.colorLabel}
        </label>
        <div className="flex items-center gap-3">
          {HABIT_COLORS.map((swatch, index) => (
            <button
              key={swatch}
              type="button"
              onClick={() => setColor(swatch)}
              aria-label={`${t.habits.colorLabel} ${index + 1}`}
              className={`h-8 w-8 rounded-full transition ${
                color === swatch
                  ? 'scale-110 ring-2 ring-emerald-500 ring-offset-2 ring-offset-white dark:ring-offset-[#121821]'
                  : 'opacity-80 hover:opacity-100'
              }`}
              style={{ backgroundColor: swatch }}
            />
          ))}
        </div>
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
