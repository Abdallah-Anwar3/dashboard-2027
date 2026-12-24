import { useEffect, useState, type ReactNode } from 'react';
import {
  BookOpen,
  CalendarCheck,
  CheckSquare,
  ClipboardCheck,
  ListTodo,
  MoreHorizontal,
  Search,
  Settings,
  Sun,
  Target,
  Wallet,
  X,
} from 'lucide-react';
import { useDashboard } from '../context/DashboardContext';
import type { NavigationTarget, ScreenId } from '../types';
import { GlobalSearchModal } from './GlobalSearchModal';

interface LayoutProps {
  activeScreen: ScreenId;
  onNavigate: (target: NavigationTarget) => void;
  children: ReactNode;
}

const ALL_NAV_ITEMS: { id: ScreenId; icon: typeof Sun }[] = [
  { id: 'today', icon: Sun },
  { id: 'year2027', icon: Target },
  { id: 'habits', icon: CheckSquare },
  { id: 'money', icon: Wallet },
  { id: 'journal', icon: BookOpen },
  { id: 'review', icon: ClipboardCheck },
  { id: 'lists', icon: ListTodo },
  { id: 'settings', icon: Settings },
];

const MOBILE_PRIMARY_ITEMS: { id: ScreenId; icon: typeof Sun }[] = [
  { id: 'today', icon: Sun },
  { id: 'year2027', icon: Target },
  { id: 'habits', icon: CheckSquare },
  { id: 'money', icon: Wallet },
];

const MORE_ITEMS: { id: ScreenId; icon: typeof Sun }[] = [
  { id: 'journal', icon: BookOpen },
  { id: 'review', icon: ClipboardCheck },
  { id: 'lists', icon: ListTodo },
  { id: 'settings', icon: Settings },
];

export function Layout({ activeScreen, onNavigate, children }: LayoutProps) {
  const { t } = useDashboard();
  const [moreOpen, setMoreOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  const isMoreActive = MORE_ITEMS.some((item) => item.id === activeScreen);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleSelect = (screen: ScreenId) => {
    onNavigate({ screen });
    setMoreOpen(false);
  };

  const handleSearchNavigate = (target: NavigationTarget) => {
    onNavigate(target);
    setMoreOpen(false);
  };

  return (
    <div className="min-h-dvh bg-[#f6f7f9] text-slate-900 dark:bg-[#0b0f14] dark:text-slate-100 md:flex">
      <aside className="hidden md:sticky md:top-0 md:flex md:h-dvh md:w-64 md:shrink-0 md:flex-col md:border-e md:border-slate-200 md:bg-white md:px-4 md:py-6 dark:md:border-[#1e2836] dark:md:bg-[#0f151d]">
        <div className="mb-6 flex items-center gap-3 px-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
            <CalendarCheck className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-base font-bold text-slate-900 dark:text-slate-100">
              {t.app.name}
            </p>
            <p className="truncate text-xs text-slate-500 dark:text-slate-400">
              {t.app.subtitle}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setSearchOpen(true)}
          className="mb-4 flex w-full items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-500 transition hover:border-slate-300 hover:text-slate-900 dark:border-[#1e2836] dark:bg-[#171f2b] dark:text-slate-400 dark:hover:border-[#2a384b] dark:hover:text-slate-100"
        >
          <span className="inline-flex items-center gap-2.5">
            <Search className="h-4 w-4 shrink-0" />
            <span>{t.search.buttonLabel}</span>
          </span>
          <span className="tabular-nums rounded-md bg-slate-200/80 px-1.5 py-0.5 text-[10px] font-medium dark:bg-[#121821]">
            ⌘K
          </span>
        </button>

        <nav className="flex-1 space-y-1">
          {ALL_NAV_ITEMS.map(({ id, icon: Icon }) => {
            const active = activeScreen === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => handleSelect(id)}
                className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                  active
                    ? 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-400'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-[#171f2b] dark:hover:text-slate-100'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{t.nav[id]}</span>
              </button>
            );
          })}
        </nav>
      </aside>

      <div className="flex-1">
        <div className="sticky top-0 z-20 flex items-center justify-between border-b border-slate-200 bg-white/95 px-4 py-3 backdrop-blur dark:border-[#1e2836] dark:bg-[#0f151d]/95 md:hidden">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
              <CalendarCheck className="h-4 w-4" />
            </div>
            <span className="text-sm font-bold text-slate-900 dark:text-slate-100">
              {t.app.name}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            aria-label={t.search.buttonLabel}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-600 transition hover:text-slate-900 dark:border-[#1e2836] dark:bg-[#171f2b] dark:text-slate-300 dark:hover:text-slate-100"
          >
            <Search className="h-3.5 w-3.5" />
            <span>{t.search.buttonLabel}</span>
          </button>
        </div>

        <main className="mx-auto w-full max-w-5xl px-4 pb-28 pt-6 sm:px-6 md:px-8 md:pb-12 md:pt-8">
          {children}
        </main>
      </div>

      {moreOpen ? (
        <div
          className="fixed inset-0 z-40 bg-black/50 md:hidden"
          onClick={() => setMoreOpen(false)}
        >
          <div
            onClick={(event) => event.stopPropagation()}
            className="fixed inset-x-0 bottom-16 mx-3 mb-2 rounded-2xl border border-slate-200 bg-white p-4 shadow-xl dark:border-[#1e2836] dark:bg-[#121821]"
          >
            <div className="mb-3 flex items-center justify-between px-1">
              <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                {t.nav.moreTitle}
              </span>
              <button
                type="button"
                onClick={() => setMoreOpen(false)}
                aria-label={t.nav.closeMenu}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-[#1a2330]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-1">
              {MORE_ITEMS.map(({ id, icon: Icon }) => {
                const active = activeScreen === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => handleSelect(id)}
                    className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-3 text-sm font-medium transition ${
                      active
                        ? 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-400'
                        : 'text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-[#171f2b]'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    <span>{t.nav[id]}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      ) : null}

      <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 backdrop-blur dark:border-[#1e2836] dark:bg-[#0f151d]/95 md:hidden">
        <div className="grid h-16 grid-cols-5">
          {MOBILE_PRIMARY_ITEMS.map(({ id, icon: Icon }) => {
            const active = activeScreen === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => handleSelect(id)}
                className={`flex flex-col items-center justify-center gap-1 text-[11px] font-medium transition ${
                  active
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                <Icon className="h-5 w-5" />
                <span>{t.nav[id]}</span>
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => setMoreOpen((prev) => !prev)}
            className={`flex flex-col items-center justify-center gap-1 text-[11px] font-medium transition ${
              moreOpen || isMoreActive
                ? 'text-emerald-600 dark:text-emerald-400'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            <MoreHorizontal className="h-5 w-5" />
            <span>{t.nav.more}</span>
          </button>
        </div>
      </nav>

      <GlobalSearchModal
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        onNavigate={handleSearchNavigate}
      />
    </div>
  );
}
