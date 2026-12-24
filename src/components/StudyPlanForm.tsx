import { useState, type FormEvent } from 'react';
import { Trash2 } from 'lucide-react';
import { useDashboard } from '../context/DashboardContext';
import type { StudyPlanBlock } from '../types';
import { todayKey } from '../utils/metrics';

interface StudyPlanFormProps {
  initial?: StudyPlanBlock;
  onSubmit: (block: Omit<StudyPlanBlock, 'id'>) => void;
  onCancel: () => void;
  onDelete?: () => void;
}

export function StudyPlanForm({
  initial,
  onSubmit,
  onCancel,
  onDelete,
}: StudyPlanFormProps) {
  const { t } = useDashboard();
  const today = todayKey();
  const [subject, setSubject] = useState(initial?.subject ?? '');
  const [startDate, setStartDate] = useState(initial?.startDate ?? today);
  const [endDate, setEndDate] = useState(initial?.endDate ?? today);
  const [examDate, setExamDate] = useState(initial?.examDate ?? today);
  const [examStartTime, setExamStartTime] = useState(
    initial?.examStartTime ?? ''
  );
  const [examEndTime, setExamEndTime] = useState(initial?.examEndTime ?? '');

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!subject.trim() || !startDate || !endDate || !examDate) {
      return;
    }
    onSubmit({
      subject: subject.trim(),
      startDate,
      endDate,
      examDate,
      ...(examStartTime ? { examStartTime } : {}),
      ...(examEndTime ? { examEndTime } : {}),
    });
  };

  const inputClass =
    'w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-emerald-500 dark:border-[#253244] dark:bg-[#171f2b] dark:text-slate-100';

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label
          htmlFor="study-subject"
          className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-300"
        >
          {t.studyPlan.subjectLabel}
        </label>
        <input
          id="study-subject"
          type="text"
          required
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          placeholder={t.studyPlan.subjectHint}
          className={inputClass}
        />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor="study-start-date"
            className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-300"
          >
            {t.studyPlan.startDateLabel}
          </label>
          <input
            id="study-start-date"
            type="date"
            required
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className={`${inputClass} tabular-nums`}
          />
        </div>

        <div>
          <label
            htmlFor="study-end-date"
            className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-300"
          >
            {t.studyPlan.endDateLabel}
          </label>
          <input
            id="study-end-date"
            type="date"
            required
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className={`${inputClass} tabular-nums`}
          />
        </div>
      </div>

      <div>
        <label
          htmlFor="study-exam-date"
          className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-300"
        >
          {t.studyPlan.examDateLabel}
        </label>
        <input
          id="study-exam-date"
          type="date"
          required
          value={examDate}
          onChange={(e) => setExamDate(e.target.value)}
          className={`${inputClass} tabular-nums`}
        />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor="study-exam-start-time"
            className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-300"
          >
            {t.studyPlan.examStartTimeLabel} ({t.common.optional})
          </label>
          <input
            id="study-exam-start-time"
            type="time"
            value={examStartTime}
            onChange={(e) => setExamStartTime(e.target.value)}
            className={`${inputClass} tabular-nums`}
          />
        </div>

        <div>
          <label
            htmlFor="study-exam-end-time"
            className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-300"
          >
            {t.studyPlan.examEndTimeLabel} ({t.common.optional})
          </label>
          <input
            id="study-exam-end-time"
            type="time"
            value={examEndTime}
            onChange={(e) => setExamEndTime(e.target.value)}
            className={`${inputClass} tabular-nums`}
          />
        </div>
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
