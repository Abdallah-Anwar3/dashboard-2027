import { CalendarCheck, LogIn } from 'lucide-react';
import { useDashboard } from '../context/DashboardContext';

export function AuthScreen() {
  const { t, authError, signInWithGoogle } = useDashboard();

  return (
    <div className="flex min-h-dvh items-center justify-center bg-[#f6f7f9] px-4 dark:bg-[#0b0f14]">
      <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-8 text-center dark:border-[#1e2836] dark:bg-[#121821]">
        <div className="mx-auto mb-5 flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
          <CalendarCheck className="h-6 w-6" />
        </div>

        <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100">
          {t.app.name}
        </h1>
        <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">
          {t.app.subtitle}
        </p>

        {authError ? (
          <p className="mt-5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs font-medium text-rose-600 dark:text-rose-400">
            {t.auth.signInError}
          </p>
        ) : null}

        <button
          type="button"
          onClick={() => void signInWithGoogle()}
          className="mt-6 inline-flex w-full items-center justify-center gap-2.5 rounded-xl bg-emerald-500 px-5 py-3 text-sm font-medium text-white transition hover:bg-emerald-600 active:scale-[0.99]"
        >
          <LogIn className="h-4 w-4" />
          <span>{t.auth.signInWithGoogle}</span>
        </button>
      </div>
    </div>
  );
}
