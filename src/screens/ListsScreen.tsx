import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import {
  Book,
  Check,
  Film,
  Gift,
  MapPin,
  Plus,
  Trash2,
} from 'lucide-react';
import { Card } from '../components/Card';
import { EmptyState } from '../components/EmptyState';
import { KeepStopStartBoard } from '../components/KeepStopStartBoard';
import { useDashboard } from '../context/DashboardContext';
import type { ListKind } from '../types';

const LIST_TABS: { id: ListKind; icon: typeof Book }[] = [
  { id: 'books', icon: Book },
  { id: 'movies', icon: Film },
  { id: 'places', icon: MapPin },
  { id: 'gifts', icon: Gift },
];

interface ListsScreenProps {
  initialTab?: ListKind;
}

export function ListsScreen({ initialTab }: ListsScreenProps) {
  const { data, t, addListItem, toggleListItem, deleteListItem } =
    useDashboard();
  const [activeTab, setActiveTab] = useState<ListKind>(initialTab ?? 'books');
  const [title, setTitle] = useState('');
  const [note, setNote] = useState('');
  const titleInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (initialTab) {
      setActiveTab(initialTab);
    }
  }, [initialTab]);

  const itemsForTab = useMemo(
    () => data.listItems.filter((item) => item.list === activeTab),
    [data.listItems, activeTab]
  );

  const tabCounts = useMemo(() => {
    const counts: Record<ListKind, number> = {
      books: 0,
      movies: 0,
      places: 0,
      gifts: 0,
    };
    for (const item of data.listItems) {
      counts[item.list] += 1;
    }
    return counts;
  }, [data.listItems]);

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!title.trim()) {
      return;
    }
    addListItem({
      list: activeTab,
      title: title.trim(),
      done: false,
      note: note.trim() || undefined,
    });
    setTitle('');
    setNote('');
  };

  const ActiveIcon =
    LIST_TABS.find((tab) => tab.id === activeTab)?.icon ?? Book;

  return (
    <div className="space-y-8">
      <header>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100 sm:text-3xl">
          {t.lists.title}
        </h1>
      </header>

      <Card className="space-y-5">
        <div className="flex flex-wrap gap-2">
          {LIST_TABS.map(({ id, icon: Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2 text-sm font-medium transition ${
                  active
                    ? 'border-emerald-500 bg-emerald-500/12 text-emerald-600 dark:text-emerald-400'
                    : 'border-slate-200 bg-slate-50 text-slate-600 hover:border-slate-300 dark:border-[#243041] dark:bg-[#171f2b] dark:text-slate-300'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{t.lists.tabs[id]}</span>
                <span className="tabular-nums text-xs opacity-75">
                  {tabCounts[id]}
                </span>
              </button>
            );
          })}
        </div>

        <form
          onSubmit={handleSubmit}
          className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_1fr_auto]"
        >
          <input
            ref={titleInputRef}
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={t.lists.itemTitleHint}
            aria-label={t.lists.itemTitleLabel}
            className="rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-emerald-500 dark:border-[#253244] dark:bg-[#171f2b] dark:text-slate-100"
          />
          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder={t.lists.itemNoteHint}
            aria-label={t.lists.itemNoteLabel}
            className="rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-emerald-500 dark:border-[#253244] dark:bg-[#171f2b] dark:text-slate-100"
          />
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-emerald-600"
          >
            <Plus className="h-4 w-4" />
            <span>{t.lists.addItem}</span>
          </button>
        </form>

        {itemsForTab.length === 0 ? (
          <EmptyState
            icon={<ActiveIcon className="h-5 w-5" />}
            title={t.lists.emptyTitles[activeTab]}
            description={t.lists.emptyDescriptions[activeTab]}
            actionLabel={t.lists.emptyCta}
            onAction={() => titleInputRef.current?.focus()}
          />
        ) : (
          <ul className="space-y-2.5">
            {itemsForTab.map((item) => (
              <li
                key={item.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3 dark:border-[#1e2836] dark:bg-[#171f2b]"
              >
                <button
                  type="button"
                  onClick={() => toggleListItem(item.id)}
                  aria-label={t.lists.toggleItemAria}
                  className="flex flex-1 items-start gap-3 text-start"
                >
                  <span
                    className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition ${
                      item.done
                        ? 'border-emerald-500 bg-emerald-500 text-white'
                        : 'border-slate-400 dark:border-slate-500'
                    }`}
                  >
                    {item.done ? <Check className="h-3.5 w-3.5" /> : null}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p
                      className={`text-sm font-medium ${
                        item.done
                          ? 'text-slate-400 line-through dark:text-slate-500'
                          : 'text-slate-900 dark:text-slate-100'
                      }`}
                    >
                      {item.title}
                    </p>
                    {item.note ? (
                      <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                        {item.note}
                      </p>
                    ) : null}
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => deleteListItem(item.id)}
                  aria-label={t.lists.deleteItemAria}
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-200 hover:text-rose-500 dark:hover:bg-[#232f40]"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <KeepStopStartBoard />
    </div>
  );
}
