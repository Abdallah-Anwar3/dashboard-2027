import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import dayjs from 'dayjs';
import {
  Check,
  ClipboardCheck,
  Copy,
  Pencil,
  Sparkles,
  Target,
} from 'lucide-react';
import { Card } from '../components/Card';
import { EmptyState } from '../components/EmptyState';
import { useDashboard } from '../context/DashboardContext';
import type { Review } from '../types';
import {
  computeGoalPercent,
  computeReviewAutoFill,
  computeWeeklyReviewSummary,
  formatAmount,
  formatReviewMarkdown,
  formatShortDate,
  getReviewWeekRange,
} from '../utils/metrics';

function appendSuggestion(current: string, suggestion: string): string {
  if (!suggestion.trim()) {
    return current;
  }
  if (!current.trim()) {
    return suggestion;
  }
  return `${current.trimEnd()}\n${suggestion}`;
}

interface ReviewScreenProps {
  initialWeekStart?: string;
}

export function ReviewScreen({ initialWeekStart }: ReviewScreenProps) {
  const { data, t, upsertReview } = useDashboard();
  const lang = data.settings.lang;
  const movedRef = useRef<HTMLTextAreaElement>(null);

  const currentRange = useMemo(() => getReviewWeekRange(), []);
  const [activeWeekStart, setActiveWeekStart] = useState(
    initialWeekStart ?? currentRange.weekStart
  );

  useEffect(() => {
    if (initialWeekStart) {
      setActiveWeekStart(initialWeekStart);
    }
  }, [initialWeekStart]);

  const activeRange = useMemo(() => {
    const end = dayjs(activeWeekStart).add(6, 'day').format('YYYY-MM-DD');
    return { weekStart: activeWeekStart, weekEnd: end };
  }, [activeWeekStart]);

  const activeReview = useMemo(
    () => data.reviews.find((item) => item.weekStart === activeWeekStart),
    [data.reviews, activeWeekStart]
  );

  const [moved, setMoved] = useState(activeReview?.moved ?? '');
  const [stalled, setStalled] = useState(activeReview?.stalled ?? '');
  const [next, setNext] = useState(activeReview?.next ?? '');
  const [justSaved, setJustSaved] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  useEffect(() => {
    setMoved(activeReview?.moved ?? '');
    setStalled(activeReview?.stalled ?? '');
    setNext(activeReview?.next ?? '');
  }, [activeReview]);

  const summary = useMemo(
    () =>
      computeWeeklyReviewSummary(
        data.habits,
        data.habitLogs,
        data.tasks,
        data.goals,
        activeRange.weekStart,
        activeRange.weekEnd,
        data.transactions
      ),
    [
      data.habits,
      data.habitLogs,
      data.tasks,
      data.goals,
      activeRange.weekStart,
      activeRange.weekEnd,
      data.transactions,
    ]
  );

  const sortedReviews = useMemo(
    () =>
      [...data.reviews].sort((a, b) => b.weekStart.localeCompare(a.weekStart)),
    [data.reviews]
  );

  const handleAutoFill = () => {
    const suggestions = computeReviewAutoFill(
      data.habits,
      data.habitLogs,
      data.tasks,
      summary,
      activeRange.weekStart,
      activeRange.weekEnd
    );
    setMoved((prev) => appendSuggestion(prev, suggestions.moved));
    setStalled((prev) => appendSuggestion(prev, suggestions.stalled));
    setNext((prev) => appendSuggestion(prev, suggestions.next));
  };

  const handleCopyMarkdown = async (review: Review, key: string) => {
    const weekEnd = dayjs(review.weekStart).add(6, 'day').format('YYYY-MM-DD');
    const reviewSummary =
      review.weekStart === activeRange.weekStart
        ? summary
        : computeWeeklyReviewSummary(
            data.habits,
            data.habitLogs,
            data.tasks,
            data.goals,
            review.weekStart,
            weekEnd,
            data.transactions
          );
    const markdown = formatReviewMarkdown(
      review,
      weekEnd,
      reviewSummary,
      lang,
      {
        title: t.review.title,
        habitsMetric: t.review.habitsMetricLabel,
        tasksMetric: t.review.tasksMetricLabel,
        movedGoals: t.review.movedGoalsLabel,
        expensesMetric: t.review.expensesMetricLabel,
        savedMetric: t.review.savedMetricLabel,
        moved: t.review.movedLabel,
        stalled: t.review.stalledLabel,
        next: t.review.nextLabel,
        emptyDash: t.common.noNotes,
      }
    );
    try {
      await navigator.clipboard.writeText(markdown);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(null), 2000);
    } catch {
      return;
    }
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!moved.trim() && !stalled.trim() && !next.trim()) {
      return;
    }
    upsertReview({
      weekStart: activeWeekStart,
      moved: moved.trim(),
      stalled: stalled.trim(),
      next: next.trim(),
    });
    setJustSaved(true);
    window.setTimeout(() => setJustSaved(false), 2000);
  };

  const handleEditReview = (review: Review) => {
    setActiveWeekStart(review.weekStart);
    movedRef.current?.focus();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const focusForm = () => {
    setActiveWeekStart(currentRange.weekStart);
    movedRef.current?.focus();
  };

  const textareaClass =
    'w-full rounded-xl border border-slate-300 bg-slate-50 px-4 py-3 text-sm leading-relaxed text-slate-900 outline-none transition focus:border-emerald-500 dark:border-[#253244] dark:bg-[#171f2b] dark:text-slate-100';

  return (
    <div className="space-y-6">
      <header>
        <p className="tabular-nums text-sm font-medium text-emerald-600 dark:text-emerald-400">
          {formatShortDate(activeRange.weekStart, lang)} —{' '}
          {formatShortDate(activeRange.weekEnd, lang)}
        </p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100 sm:text-3xl">
          {t.review.title}
        </h1>
      </header>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
        <Card className="col-span-2 sm:col-span-1">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {t.review.habitsMetricLabel}
          </p>
          <div className="mt-2 flex items-baseline justify-between gap-2">
            <p className="tabular-nums text-2xl font-bold text-slate-900 dark:text-slate-100 sm:text-3xl">
              {summary.habitsCompleted} / {summary.habitsPossible}
            </p>
            <span className="tabular-nums rounded-lg bg-emerald-500/12 px-2.5 py-0.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
              {summary.habitsPercent}
              {t.common.percentSymbol}
            </span>
          </div>
        </Card>

        <Card>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {t.review.tasksMetricLabel}
          </p>
          <p className="tabular-nums mt-2 text-2xl font-bold text-slate-900 dark:text-slate-100 sm:text-3xl">
            {summary.tasksDone}
          </p>
        </Card>

        <Card>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {t.review.movedGoalsLabel}
          </p>
          <p className="tabular-nums mt-2 text-2xl font-bold text-slate-900 dark:text-slate-100 sm:text-3xl">
            {summary.movedGoals.length}
          </p>
        </Card>

        <Card>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {t.review.expensesMetricLabel}
          </p>
          <p className="tabular-nums mt-2 text-2xl font-bold text-rose-500 dark:text-rose-400 sm:text-3xl">
            {formatAmount(summary.expenses, lang)}
          </p>
        </Card>

        <Card>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {t.review.savedMetricLabel}
          </p>
          <p className="tabular-nums mt-2 text-2xl font-bold text-sky-600 dark:text-sky-400 sm:text-3xl">
            {formatAmount(summary.saved, lang)}
          </p>
        </Card>
      </div>

      <Card className="space-y-3">
        <div className="flex items-center gap-2">
          <Target className="h-4 w-4 text-emerald-500" />
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            {t.review.movedGoalsLabel}
          </h2>
        </div>

        {summary.movedGoals.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400">
            {t.review.noMovedGoals}
          </p>
        ) : (
          <ul className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {summary.movedGoals.map((goal) => {
              const percent = computeGoalPercent(goal);
              return (
                <li
                  key={goal.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3 dark:border-[#1e2836] dark:bg-[#171f2b]"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-slate-900 dark:text-slate-100">
                      {goal.title}
                    </p>
                    <p className="tabular-nums mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                      {goal.current} / {goal.target} {goal.unit}
                    </p>
                  </div>
                  <span className="tabular-nums shrink-0 rounded-lg bg-emerald-500/12 px-2.5 py-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                    {percent}
                    {t.common.percentSymbol}
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </Card>

      <Card>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                {activeWeekStart === currentRange.weekStart
                  ? t.review.formTitle
                  : `${t.review.editingWeekPrefix} ${formatShortDate(activeRange.weekStart, lang)}`}
              </h2>
              <p className="tabular-nums mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                {formatShortDate(activeRange.weekStart, lang)} —{' '}
                {formatShortDate(activeRange.weekEnd, lang)}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {justSaved ? (
                <span className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
                  {t.review.savedNotice}
                </span>
              ) : null}
              <button
                type="button"
                onClick={handleAutoFill}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-100 dark:border-[#253244] dark:text-slate-200 dark:hover:bg-[#1a2330]"
              >
                <Sparkles className="h-3.5 w-3.5 text-emerald-500" />
                <span>{t.review.autoFillButton}</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  void handleCopyMarkdown(
                    { weekStart: activeWeekStart, moved, stalled, next },
                    'form'
                  )
                }
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-100 dark:border-[#253244] dark:text-slate-200 dark:hover:bg-[#1a2330]"
              >
                {copiedKey === 'form' ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-500" />
                    <span>{t.review.copiedNotice}</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    <span>{t.review.copyButton}</span>
                  </>
                )}
              </button>
              {activeWeekStart !== currentRange.weekStart ? (
                <button
                  type="button"
                  onClick={() => setActiveWeekStart(currentRange.weekStart)}
                  className="text-xs font-medium text-emerald-600 hover:text-emerald-500 dark:text-emerald-400"
                >
                  {t.common.cancel}
                </button>
              ) : null}
            </div>
          </div>

          <div>
            <label
              htmlFor="review-moved"
              className="mb-1.5 block text-sm font-medium text-slate-800 dark:text-slate-200"
            >
              {t.review.movedLabel}
            </label>
            <textarea
              id="review-moved"
              ref={movedRef}
              rows={3}
              value={moved}
              onChange={(e) => setMoved(e.target.value)}
              className={textareaClass}
            />
          </div>

          <div>
            <label
              htmlFor="review-stalled"
              className="mb-1.5 block text-sm font-medium text-slate-800 dark:text-slate-200"
            >
              {t.review.stalledLabel}
            </label>
            <textarea
              id="review-stalled"
              rows={3}
              value={stalled}
              onChange={(e) => setStalled(e.target.value)}
              className={textareaClass}
            />
          </div>

          <div>
            <label
              htmlFor="review-next"
              className="mb-1.5 block text-sm font-medium text-slate-800 dark:text-slate-200"
            >
              {t.review.nextLabel}
            </label>
            <textarea
              id="review-next"
              rows={3}
              value={next}
              onChange={(e) => setNext(e.target.value)}
              className={textareaClass}
            />
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              className="rounded-xl bg-emerald-500 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-emerald-600"
            >
              {activeReview ? t.review.updateReview : t.review.saveReview}
            </button>
          </div>
        </form>
      </Card>

      <Card className="space-y-4">
        <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
          {t.review.pastReviewsTitle}
        </h2>

        {sortedReviews.length === 0 ? (
          <EmptyState
            icon={<ClipboardCheck className="h-5 w-5" />}
            title={t.review.emptyTitle}
            description={t.review.emptyDescription}
            actionLabel={t.review.emptyCta}
            onAction={focusForm}
          />
        ) : (
          <ul className="space-y-3">
            {sortedReviews.map((review) => {
              const weekEnd = dayjs(review.weekStart)
                .add(6, 'day')
                .format('YYYY-MM-DD');
              const isCurrent = review.weekStart === currentRange.weekStart;
              const isCopied = copiedKey === review.weekStart;
              return (
                <li
                  key={review.weekStart}
                  className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-[#1e2836] dark:bg-[#171f2b]"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="tabular-nums text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {formatShortDate(review.weekStart, lang)} —{' '}
                        {formatShortDate(weekEnd, lang)}
                      </span>
                      {isCurrent ? (
                        <span className="rounded-md bg-emerald-500/12 px-2 py-0.5 text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
                          {t.review.currentWeekBadge}
                        </span>
                      ) : null}
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        onClick={() =>
                          void handleCopyMarkdown(review, review.weekStart)
                        }
                        aria-label={t.review.copyButton}
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-200 hover:text-emerald-600 dark:hover:bg-[#232f40] dark:hover:text-emerald-400"
                      >
                        {isCopied ? (
                          <Check className="h-4 w-4 text-emerald-500" />
                        ) : (
                          <Copy className="h-4 w-4" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleEditReview(review)}
                        aria-label={t.review.editReviewAria}
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-200 hover:text-slate-800 dark:hover:bg-[#232f40] dark:hover:text-slate-100"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  <div className="mt-3 space-y-2.5 text-sm">
                    {review.moved ? (
                      <div>
                        <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                          {t.review.movedLabel}
                        </p>
                        <p className="mt-0.5 whitespace-pre-wrap text-slate-800 dark:text-slate-200">
                          {review.moved}
                        </p>
                      </div>
                    ) : null}
                    {review.stalled ? (
                      <div>
                        <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                          {t.review.stalledLabel}
                        </p>
                        <p className="mt-0.5 whitespace-pre-wrap text-slate-800 dark:text-slate-200">
                          {review.stalled}
                        </p>
                      </div>
                    ) : null}
                    {review.next ? (
                      <div>
                        <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                          {t.review.nextLabel}
                        </p>
                        <p className="mt-0.5 whitespace-pre-wrap text-slate-800 dark:text-slate-200">
                          {review.next}
                        </p>
                      </div>
                    ) : null}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </Card>
    </div>
  );
}
