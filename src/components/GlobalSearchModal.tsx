import { useEffect, useMemo, useRef, useState } from 'react';
import { RotateCcw, Search, Trash2, X } from 'lucide-react';
import { useDashboard } from '../context/DashboardContext';
import type { NavigationTarget } from '../types';
import { searchDashboard, type SearchResultItem } from '../utils/metrics';

interface GlobalSearchModalProps {
  open: boolean;
  onClose: () => void;
  onNavigate: (target: NavigationTarget) => void;
}

export function GlobalSearchModal({
  open,
  onClose,
  onNavigate,
}: GlobalSearchModalProps) {
  const { data, t, uncompleteTask, deleteTask } = useDashboard();
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) {
      setQuery('');
      return;
    }
    const timer = window.setTimeout(() => {
      inputRef.current?.focus();
    }, 0);
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose]);

  const trimmedQuery = query.trim();
  const groups = useMemo(
    () => searchDashboard(data, trimmedQuery),
    [data, trimmedQuery]
  );

  if (!open) {
    return null;
  }

  const handleSelect = (item: SearchResultItem) => {
    onNavigate({
      screen: item.screen,
      listKind: item.listKind,
      reviewWeekStart: item.reviewWeekStart,
      journalDate: item.journalDate,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/60 p-4 pt-16 sm:pt-24"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t.search.modalTitle}
        onClick={(event) => event.stopPropagation()}
        className="w-full max-w-xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl dark:border-[#1e2836] dark:bg-[#121821]"
      >
        <div className="flex items-center gap-3 border-b border-slate-200 px-4 py-3.5 dark:border-[#1e2836]">
          <Search className="h-4 w-4 shrink-0 text-slate-400" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={t.search.placeholder}
            aria-label={t.search.modalTitle}
            className="flex-1 bg-transparent text-sm text-slate-900 outline-none placeholder:text-slate-400 dark:text-slate-100"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label={t.common.close}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-[#1a2330] dark:hover:text-slate-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {trimmedQuery.length > 0 ? (
          <div className="max-h-[65vh] overflow-y-auto p-4">
            {groups.length === 0 ? (
              <p className="py-8 text-center text-sm text-slate-500 dark:text-slate-400">
                {t.search.noResults}
              </p>
            ) : (
              <div className="space-y-5">
                {groups.map((group) => (
                  <div key={group.key} className="space-y-2">
                    <div className="flex items-center justify-between px-1">
                      <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                        {t.search.groups[group.key]}
                      </span>
                      <span className="tabular-nums rounded-md bg-emerald-500/12 px-2 py-0.5 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                        {group.items.length}
                      </span>
                    </div>
                    <ul className="space-y-1.5">
                      {group.items.map((item) => {
                        const isCompletedTask =
                          group.key === 'tasks' && Boolean(item.taskDone);
                        return (
                          <li
                            key={`${group.key}-${item.id}`}
                            className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 transition hover:border-emerald-500/40 dark:border-[#1e2836] dark:bg-[#171f2b] dark:hover:border-emerald-500/40"
                          >
                            <button
                              type="button"
                              onClick={() => handleSelect(item)}
                              className="flex min-w-0 flex-1 items-start justify-between gap-3 text-start"
                            >
                              <div className="min-w-0 flex-1">
                                <p
                                  className={`truncate text-sm font-medium ${
                                    isCompletedTask
                                      ? 'text-slate-400 line-through dark:text-slate-500'
                                      : 'text-slate-900 dark:text-slate-100'
                                  }`}
                                >
                                  {item.title}
                                </p>
                                {item.subtitle ? (
                                  <p className="mt-0.5 truncate text-xs text-slate-500 dark:text-slate-400">
                                    {item.subtitle}
                                  </p>
                                ) : null}
                              </div>
                              {item.meta ? (
                                <span
                                  dir="ltr"
                                  className="tabular-nums shrink-0 text-xs text-slate-500 dark:text-slate-400"
                                >
                                  {item.meta}
                                </span>
                              ) : null}
                            </button>
                            {isCompletedTask ? (
                              <div className="flex shrink-0 items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => uncompleteTask(item.id)}
                                  className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-2 py-1 text-[11px] font-medium text-slate-700 transition hover:border-emerald-500/50 hover:text-emerald-600 dark:border-[#253244] dark:text-slate-300 dark:hover:text-emerald-400"
                                >
                                  <RotateCcw className="h-3 w-3" />
                                  <span>{t.today.uncompleteTask}</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => deleteTask(item.id)}
                                  className="inline-flex items-center gap-1 rounded-lg border border-rose-500/30 px-2 py-1 text-[11px] font-medium text-rose-600 transition hover:bg-rose-500/10 dark:text-rose-400"
                                >
                                  <Trash2 className="h-3 w-3" />
                                  <span>{t.common.delete}</span>
                                </button>
                              </div>
                            ) : null}
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : null}
      </div>
    </div>
  );
}
