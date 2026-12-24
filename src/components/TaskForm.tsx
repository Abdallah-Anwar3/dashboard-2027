import { useState, type FormEvent } from 'react';
import { useDashboard } from '../context/DashboardContext';
import type { Task, TaskRecurrence } from '../types';
import { todayKey } from '../utils/metrics';

interface TaskFormProps {
  initial?: Task;
  defaultGoalId?: string;
  onSubmit: (task: Omit<Task, 'id'>) => void;
  onCancel: () => void;
}

const RECURRENCES: TaskRecurrence[] = ['once', 'daily', 'weekly', 'monthly'];

export function TaskForm({
  initial,
  defaultGoalId,
  onSubmit,
  onCancel,
}: TaskFormProps) {
  const { data, t } = useDashboard();
  const [title, setTitle] = useState(initial?.title ?? '');
  const [recurrence, setRecurrence] = useState<TaskRecurrence>(
    initial?.recurrence ?? 'once'
  );
  const [dueDate, setDueDate] = useState(
    initial ? (initial.dueDate ?? '') : todayKey()
  );
  const [startTime, setStartTime] = useState(initial?.startTime ?? '');
  const [endTime, setEndTime] = useState(initial?.endTime ?? '');
  const [goalId, setGoalId] = useState(
    initial?.goalId ?? defaultGoalId ?? ''
  );

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!title.trim()) {
      return;
    }
    onSubmit({
      title: title.trim(),
      recurrence,
      dueDate: recurrence === 'once' ? dueDate || undefined : undefined,
      startTime: recurrence === 'once' ? startTime || undefined : undefined,
      endTime: recurrence === 'once' ? endTime || undefined : undefined,
      goalId: goalId || undefined,
      ...(initial?.lastDoneDate ? { lastDoneDate: initial.lastDoneDate } : {}),
    });
  };

  const inputClass =
    'w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-emerald-500 dark:border-[#253244] dark:bg-[#171f2b] dark:text-slate-100';

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-300">
          {t.today.taskTitleLabel}
        </label>
        <input
          type="text"
          required
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder={t.today.taskTitleHint}
          className={inputClass}
        />
      </div>

      <div
        className={`grid grid-cols-1 gap-4 ${
          recurrence === 'once' ? 'sm:grid-cols-2' : ''
        }`}
      >
        <div>
          <label className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-300">
            {t.today.taskRecurrenceLabel}
          </label>
          <select
            value={recurrence}
            onChange={(e) => setRecurrence(e.target.value as TaskRecurrence)}
            className={inputClass}
          >
            {RECURRENCES.map((option) => (
              <option key={option} value={option}>
                {t.today.recurrence[option]}
              </option>
            ))}
          </select>
        </div>

        {recurrence === 'once' ? (
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-300">
              {t.today.taskDueDateLabel} ({t.common.optional})
            </label>
            <input
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className={`${inputClass} tabular-nums`}
            />
          </div>
        ) : null}
      </div>

      {recurrence === 'once' ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="task-start-time"
              className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-300"
            >
              {t.today.taskStartTimeLabel} ({t.common.optional})
            </label>
            <input
              id="task-start-time"
              type="time"
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
              className={`${inputClass} tabular-nums`}
            />
          </div>
          <div>
            <label
              htmlFor="task-end-time"
              className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-300"
            >
              {t.today.taskEndTimeLabel} ({t.common.optional})
            </label>
            <input
              id="task-end-time"
              type="time"
              value={endTime}
              onChange={(e) => setEndTime(e.target.value)}
              className={`${inputClass} tabular-nums`}
            />
          </div>
        </div>
      ) : null}

      <div>
        <label
          htmlFor="task-goal-select"
          className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-300"
        >
          {t.today.taskGoalLabel} ({t.common.optional})
        </label>
        <select
          id="task-goal-select"
          value={goalId}
          onChange={(e) => setGoalId(e.target.value)}
          className={inputClass}
        >
          <option value="">{t.today.taskNoGoal}</option>
          {data.goals.map((goal) => (
            <option key={goal.id} value={goal.id}>
              {goal.title}
            </option>
          ))}
        </select>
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
