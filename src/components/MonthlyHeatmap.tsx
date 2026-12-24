import { useMemo } from 'react';
import dayjs from 'dayjs';
import 'dayjs/locale/ar';
import 'dayjs/locale/en';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { Language } from '../types';
import { Card } from './Card';

export type HeatmapTone = 'empty' | 'low' | 'mid' | 'high' | 'full';

export interface HeatmapDisplayCell {
  date: string;
  day: number;
  badge?: string;
  title: string;
  tone: HeatmapTone;
  isToday: boolean;
}

interface MonthlyHeatmapProps {
  title: string;
  monthKey: string;
  lang: Language;
  previousLabel: string;
  currentLabel: string;
  nextLabel: string;
  leadingBlankDays: number;
  cells: HeatmapDisplayCell[];
  onPrevMonth: () => void;
  onCurrentMonth: () => void;
  onNextMonth: () => void;
  onSelectDate?: (date: string) => void;
}

const TONE_CLASSES: Record<HeatmapTone, string> = {
  empty:
    'border-slate-200 bg-slate-50 text-slate-500 dark:border-[#1e2836] dark:bg-[#171f2b] dark:text-slate-400',
  low: 'border-emerald-500/20 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300',
  mid: 'border-emerald-500/35 bg-emerald-500/35 text-emerald-900 dark:text-emerald-100',
  high: 'border-emerald-500/60 bg-emerald-500/65 text-white',
  full: 'border-emerald-500 bg-emerald-500 text-white',
};

export function MonthlyHeatmap({
  title,
  monthKey,
  lang,
  previousLabel,
  currentLabel,
  nextLabel,
  leadingBlankDays,
  cells,
  onPrevMonth,
  onCurrentMonth,
  onNextMonth,
  onSelectDate,
}: MonthlyHeatmapProps) {
  const isRtl = lang === 'ar';
  const monthLabel = useMemo(
    () => dayjs(`${monthKey}-01`).locale(lang).format('MMMM YYYY'),
    [monthKey, lang]
  );

  const weekdayLabels = useMemo(() => {
    const monday = dayjs('2027-01-04');
    return Array.from({ length: 7 }, (_, idx) =>
      monday.add(idx, 'day').locale(lang).format('ddd')
    );
  }, [lang]);

  return (
    <Card className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            {title}
          </h2>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            {monthLabel}
          </p>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onPrevMonth}
            aria-label={previousLabel}
            className="flex h-8 w-8 items-center justify-center rounded-xl border border-slate-300 text-slate-600 transition hover:bg-slate-100 dark:border-[#253244] dark:text-slate-300 dark:hover:bg-[#1a2330]"
          >
            {isRtl ? (
              <ChevronRight className="h-4 w-4" />
            ) : (
              <ChevronLeft className="h-4 w-4" />
            )}
          </button>
          <button
            type="button"
            onClick={onCurrentMonth}
            className="rounded-xl border border-slate-300 px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-100 dark:border-[#253244] dark:text-slate-300 dark:hover:bg-[#1a2330]"
          >
            {currentLabel}
          </button>
          <button
            type="button"
            onClick={onNextMonth}
            aria-label={nextLabel}
            className="flex h-8 w-8 items-center justify-center rounded-xl border border-slate-300 text-slate-600 transition hover:bg-slate-100 dark:border-[#253244] dark:text-slate-300 dark:hover:bg-[#1a2330]"
          >
            {isRtl ? (
              <ChevronLeft className="h-4 w-4" />
            ) : (
              <ChevronRight className="h-4 w-4" />
            )}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-7 gap-1.5">
        {weekdayLabels.map((label) => (
          <div
            key={label}
            className="py-1 text-center text-[11px] font-medium text-slate-500 dark:text-slate-400"
          >
            {label}
          </div>
        ))}

        {Array.from({ length: leadingBlankDays }, (_, idx) => (
          <div key={`blank-${idx}`} className="h-10" />
        ))}

        {cells.map((cell) => {
          const baseClasses = `flex h-10 flex-col items-center justify-center rounded-xl border text-xs font-medium transition ${
            TONE_CLASSES[cell.tone]
          } ${
            cell.isToday
              ? 'ring-2 ring-emerald-500 ring-offset-1 ring-offset-white dark:ring-offset-[#121821]'
              : ''
          }`;

          if (onSelectDate) {
            return (
              <button
                key={cell.date}
                type="button"
                title={cell.title}
                aria-label={cell.title}
                onClick={() => onSelectDate(cell.date)}
                className={`${baseClasses} hover:border-emerald-500/60`}
              >
                {cell.badge ? (
                  <span className="text-sm leading-none">{cell.badge}</span>
                ) : (
                  <span className="tabular-nums">{cell.day}</span>
                )}
              </button>
            );
          }

          return (
            <div
              key={cell.date}
              title={cell.title}
              aria-label={cell.title}
              className={baseClasses}
            >
              {cell.badge ? (
                <span className="text-sm leading-none">{cell.badge}</span>
              ) : (
                <span className="tabular-nums">{cell.day}</span>
              )}
            </div>
          );
        })}
      </div>
    </Card>
  );
}
