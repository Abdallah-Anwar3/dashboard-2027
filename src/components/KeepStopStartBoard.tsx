import { useState, type FormEvent } from 'react';
import { Check, Pencil, Plus, Trash2 } from 'lucide-react';
import { useDashboard } from '../context/DashboardContext';
import type { KeepStopStartKey } from '../types';
import { Card } from './Card';

const COLUMNS: KeepStopStartKey[] = ['keep', 'stop', 'start'];

export function KeepStopStartBoard() {
  const {
    data,
    t,
    addKeepStopStartItem,
    updateKeepStopStartItem,
    removeKeepStopStartItem,
  } = useDashboard();

  const [drafts, setDrafts] = useState<Record<KeepStopStartKey, string>>({
    keep: '',
    stop: '',
    start: '',
  });
  const [editing, setEditing] = useState<{
    column: KeepStopStartKey;
    index: number;
    value: string;
  } | null>(null);

  const handleAdd = (column: KeepStopStartKey) => (event: FormEvent) => {
    event.preventDefault();
    const text = drafts[column].trim();
    if (!text) {
      return;
    }
    addKeepStopStartItem(column, text);
    setDrafts((prev) => ({ ...prev, [column]: '' }));
  };

  const handleSaveEdit = () => {
    if (!editing) {
      return;
    }
    if (editing.value.trim()) {
      updateKeepStopStartItem(editing.column, editing.index, editing.value);
    }
    setEditing(null);
  };

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
          {t.lists.kssTitle}
        </h2>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          {t.lists.kssSubtitle}
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {COLUMNS.map((column) => {
          const items = data.keepStopStart[column];
          const copy = t.lists.kssColumns[column];
          return (
            <Card key={column} className="flex flex-col justify-between gap-4">
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                    {copy.title}
                  </h3>
                  <span className="tabular-nums rounded-lg bg-emerald-500/10 px-2.5 py-0.5 text-xs font-medium text-emerald-600 dark:text-emerald-400">
                    {items.length}
                  </span>
                </div>

                {items.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-slate-300 px-3.5 py-5 text-center text-xs text-slate-500 dark:border-[#243041] dark:text-slate-400">
                    {copy.empty}
                  </p>
                ) : (
                  <ul className="space-y-2">
                    {items.map((item, index) => {
                      const isEditing =
                        editing?.column === column && editing.index === index;
                      return (
                        <li
                          key={`${column}-${index}`}
                          className="flex items-center justify-between gap-2 rounded-xl bg-slate-50 px-3 py-2.5 text-sm dark:bg-[#171f2b]"
                        >
                          {isEditing ? (
                            <div className="flex flex-1 items-center gap-2">
                              <input
                                type="text"
                                value={editing.value}
                                onChange={(e) =>
                                  setEditing({
                                    ...editing,
                                    value: e.target.value,
                                  })
                                }
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') {
                                    e.preventDefault();
                                    handleSaveEdit();
                                  }
                                }}
                                autoFocus
                                className="w-full rounded-lg border border-emerald-500 bg-white px-2.5 py-1 text-sm text-slate-900 outline-none dark:bg-[#121821] dark:text-slate-100"
                              />
                              <button
                                type="button"
                                onClick={handleSaveEdit}
                                aria-label={t.common.save}
                                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-emerald-500 text-white"
                              >
                                <Check className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          ) : (
                            <>
                              <span className="flex-1 text-slate-800 dark:text-slate-200">
                                {item}
                              </span>
                              <div className="flex shrink-0 items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setEditing({
                                      column,
                                      index,
                                      value: item,
                                    })
                                  }
                                  aria-label={t.lists.kssEditItemAria}
                                  className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-200 hover:text-slate-700 dark:hover:bg-[#232f40] dark:hover:text-slate-200"
                                >
                                  <Pencil className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    removeKeepStopStartItem(column, index)
                                  }
                                  aria-label={t.lists.kssRemoveItemAria}
                                  className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-200 hover:text-rose-500 dark:hover:bg-[#232f40]"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            </>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>

              <form onSubmit={handleAdd(column)} className="flex gap-2">
                <input
                  type="text"
                  value={drafts[column]}
                  onChange={(e) =>
                    setDrafts((prev) => ({
                      ...prev,
                      [column]: e.target.value,
                    }))
                  }
                  placeholder={copy.hint}
                  className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-emerald-500 dark:border-[#253244] dark:bg-[#171f2b] dark:text-slate-100"
                />
                <button
                  type="submit"
                  aria-label={t.lists.kssAddItemAria}
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500 text-white transition hover:bg-emerald-600"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </form>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
