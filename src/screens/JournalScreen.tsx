import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import dayjs from 'dayjs';
import { BookOpen, Pencil, Trash2 } from 'lucide-react';
import { Card } from '../components/Card';
import { EmptyState } from '../components/EmptyState';
import {
  MonthlyHeatmap,
  type HeatmapDisplayCell,
  type HeatmapTone,
} from '../components/MonthlyHeatmap';
import { useDashboard } from '../context/DashboardContext';
import type { JournalEntry, MoodScore } from '../types';
import {
  computeMonthlyMoodHeatmap,
  formatLongDate,
  formatShortDate,
  todayKey,
} from '../utils/metrics';

const MOOD_SCORES: MoodScore[] = [1, 2, 3, 4, 5];

function moodToTone(mood?: MoodScore): HeatmapTone {
  if (!mood) {
    return 'empty';
  }
  if (mood <= 2) {
    return 'low';
  }
  if (mood === 3) {
    return 'mid';
  }
  if (mood === 4) {
    return 'high';
  }
  return 'full';
}

interface JournalScreenProps {
  initialDate?: string;
}

export function JournalScreen({ initialDate }: JournalScreenProps) {
  const { data, t, upsertJournalEntry, deleteJournalEntry } = useDashboard();
  const lang = data.settings.lang;
  const today = todayKey();
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const [activeDate, setActiveDate] = useState(initialDate ?? today);
  const [moodFilter, setMoodFilter] = useState<MoodScore | 'all'>('all');
  const [heatmapMonthOffset, setHeatmapMonthOffset] = useState(0);

  useEffect(() => {
    if (initialDate) {
      setActiveDate(initialDate);
    }
  }, [initialDate]);

  const activeEntry = useMemo(
    () => data.journal.find((entry) => entry.date === activeDate),
    [data.journal, activeDate]
  );

  const [mood, setMood] = useState<MoodScore>(activeEntry?.mood ?? 4);
  const [text, setText] = useState(activeEntry?.text ?? '');

  useEffect(() => {
    setMood(activeEntry?.mood ?? 4);
    setText(activeEntry?.text ?? '');
  }, [activeEntry]);

  const sortedEntries = useMemo(
    () => [...data.journal].sort((a, b) => b.date.localeCompare(a.date)),
    [data.journal]
  );

  const moodCounts = useMemo(() => {
    const counts: Record<MoodScore, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    for (const entry of data.journal) {
      counts[entry.mood] += 1;
    }
    return counts;
  }, [data.journal]);

  const filteredEntries = useMemo(
    () =>
      moodFilter === 'all'
        ? sortedEntries
        : sortedEntries.filter((entry) => entry.mood === moodFilter),
    [sortedEntries, moodFilter]
  );

  const heatmapMonthKey = useMemo(
    () =>
      dayjs()
        .startOf('month')
        .add(heatmapMonthOffset, 'month')
        .format('YYYY-MM'),
    [heatmapMonthOffset]
  );

  const moodHeatmap = useMemo(
    () => computeMonthlyMoodHeatmap(heatmapMonthKey, data.journal, today),
    [heatmapMonthKey, data.journal, today]
  );

  const moodHeatmapCells = useMemo<HeatmapDisplayCell[]>(
    () =>
      moodHeatmap.cells.map((cell) => {
        const moodCopy = cell.mood ? t.journal.moods[cell.mood] : undefined;
        return {
          date: cell.date,
          day: cell.day,
          badge: moodCopy?.emoji,
          title: moodCopy
            ? `${formatShortDate(cell.date, lang)} — ${moodCopy.label}`
            : formatShortDate(cell.date, lang),
          tone: moodToTone(cell.mood),
          isToday: cell.isToday,
        };
      }),
    [moodHeatmap.cells, lang, t.journal.moods]
  );

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!text.trim()) {
      return;
    }
    upsertJournalEntry({
      date: activeDate,
      mood,
      text: text.trim(),
    });
    if (activeDate !== today) {
      setActiveDate(today);
    }
  };

  const handleEdit = (entry: JournalEntry) => {
    setActiveDate(entry.date);
    textareaRef.current?.focus();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectHeatmapDate = (date: string) => {
    setActiveDate(date);
    textareaRef.current?.focus();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const focusEditor = () => {
    setActiveDate(today);
    textareaRef.current?.focus();
  };

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100 sm:text-3xl">
          {t.journal.title}
        </h1>
      </header>

      <Card>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                {activeDate === today
                  ? t.journal.todaySectionTitle
                  : `${t.journal.editingDatePrefix} ${formatLongDate(activeDate, lang)}`}
              </h2>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                {formatLongDate(activeDate, lang)}
              </p>
            </div>
            {activeDate !== today ? (
              <button
                type="button"
                onClick={() => setActiveDate(today)}
                className="text-xs font-medium text-emerald-600 hover:text-emerald-500 dark:text-emerald-400"
              >
                {t.common.cancel}
              </button>
            ) : null}
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
              {t.journal.moodLabel}
            </label>
            <div className="flex flex-wrap gap-2">
              {MOOD_SCORES.map((score) => {
                const moodCopy = t.journal.moods[score];
                const selected = mood === score;
                return (
                  <button
                    key={score}
                    type="button"
                    onClick={() => setMood(score)}
                    className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-sm font-medium transition ${
                      selected
                        ? 'border-emerald-500 bg-emerald-500/12 text-emerald-600 dark:text-emerald-400'
                        : 'border-slate-200 bg-slate-50 text-slate-600 hover:border-slate-300 dark:border-[#243041] dark:bg-[#171f2b] dark:text-slate-300'
                    }`}
                  >
                    <span className="text-base">{moodCopy.emoji}</span>
                    <span>{moodCopy.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-300">
              {t.journal.entryLabel}
            </label>
            <textarea
              ref={textareaRef}
              rows={4}
              required
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder={t.journal.entryHint}
              className="w-full rounded-xl border border-slate-300 bg-slate-50 px-4 py-3 text-sm leading-relaxed text-slate-900 outline-none transition focus:border-emerald-500 dark:border-[#253244] dark:bg-[#171f2b] dark:text-slate-100"
            />
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              className="rounded-xl bg-emerald-500 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-emerald-600"
            >
              {activeEntry ? t.journal.updateEntry : t.journal.saveEntry}
            </button>
          </div>
        </form>
      </Card>

      {data.journal.length > 0 ? (
        <MonthlyHeatmap
          title={t.journal.moodHeatmapTitle}
          monthKey={heatmapMonthKey}
          lang={lang}
          previousLabel={t.money.previousMonth}
          currentLabel={t.money.currentMonth}
          nextLabel={t.money.nextMonth}
          leadingBlankDays={moodHeatmap.leadingBlankDays}
          cells={moodHeatmapCells}
          onPrevMonth={() => setHeatmapMonthOffset((prev) => prev - 1)}
          onCurrentMonth={() => setHeatmapMonthOffset(0)}
          onNextMonth={() => setHeatmapMonthOffset((prev) => prev + 1)}
          onSelectDate={handleSelectHeatmapDate}
        />
      ) : null}

      <Card className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            {t.journal.entriesTitle}
          </h2>
          {sortedEntries.length > 0 ? (
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setMoodFilter('all')}
                className={`rounded-xl border px-2.5 py-1 text-xs font-medium transition ${
                  moodFilter === 'all'
                    ? 'border-emerald-500 bg-emerald-500/12 text-emerald-600 dark:text-emerald-400'
                    : 'border-slate-200 bg-slate-50 text-slate-600 hover:border-slate-300 dark:border-[#243041] dark:bg-[#171f2b] dark:text-slate-300'
                }`}
              >
                {t.journal.filterAll} ({sortedEntries.length})
              </button>
              {MOOD_SCORES.map((score) => {
                const moodCopy = t.journal.moods[score];
                const active = moodFilter === score;
                return (
                  <button
                    key={score}
                    type="button"
                    onClick={() => setMoodFilter(score)}
                    aria-label={moodCopy.label}
                    className={`tabular-nums inline-flex items-center gap-1 rounded-xl border px-2.5 py-1 text-xs font-medium transition ${
                      active
                        ? 'border-emerald-500 bg-emerald-500/12 text-emerald-600 dark:text-emerald-400'
                        : 'border-slate-200 bg-slate-50 text-slate-600 hover:border-slate-300 dark:border-[#243041] dark:bg-[#171f2b] dark:text-slate-300'
                    }`}
                  >
                    <span>{moodCopy.emoji}</span>
                    <span>{moodCounts[score]}</span>
                  </button>
                );
              })}
            </div>
          ) : null}
        </div>

        {sortedEntries.length === 0 ? (
          <EmptyState
            icon={<BookOpen className="h-5 w-5" />}
            title={t.journal.emptyTitle}
            description={t.journal.emptyDescription}
            actionLabel={t.journal.emptyCta}
            onAction={focusEditor}
          />
        ) : filteredEntries.length === 0 ? (
          <p className="py-6 text-center text-sm text-slate-500 dark:text-slate-400">
            {t.journal.filterEmpty}
          </p>
        ) : (
          <ul className="space-y-3">
            {filteredEntries.map((entry) => {
              const moodCopy = t.journal.moods[entry.mood];
              return (
                <li
                  key={entry.date}
                  className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-[#1e2836] dark:bg-[#171f2b]"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className="text-xl"
                        role="img"
                        aria-label={moodCopy.label}
                      >
                        {moodCopy.emoji}
                      </span>
                      <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {formatLongDate(entry.date, lang)}
                      </span>
                      {entry.date === today ? (
                        <span className="rounded-md bg-emerald-500/12 px-2 py-0.5 text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
                          {t.journal.todayBadge}
                        </span>
                      ) : null}
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => handleEdit(entry)}
                        aria-label={t.journal.editEntryAria}
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-200 hover:text-slate-800 dark:hover:bg-[#232f40] dark:hover:text-slate-100"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteJournalEntry(entry.date)}
                        aria-label={t.journal.deleteEntryAria}
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-200 hover:text-rose-500 dark:hover:bg-[#232f40]"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                  <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-slate-700 dark:text-slate-200">
                    {entry.text}
                  </p>
                </li>
              );
            })}
          </ul>
        )}
      </Card>
    </div>
  );
}
