import { CloudDownload, UploadCloud } from 'lucide-react';
import { useDashboard } from '../context/DashboardContext';

export function SyncConflictModal() {
  const { t, hasSyncConflict, resolvingConflict, resolveSyncConflict } =
    useDashboard();

  if (!hasSyncConflict) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-4 sm:items-center">
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t.auth.conflictTitle}
        className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl dark:border-[#1e2836] dark:bg-[#121821]"
      >
        <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
          {t.auth.conflictTitle}
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
          {t.auth.conflictMessage}
        </p>

        <div className="mt-6 flex flex-col gap-3">
          <button
            type="button"
            disabled={resolvingConflict}
            onClick={() => void resolveSyncConflict('cloud')}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 py-3 text-sm font-medium text-white transition hover:bg-emerald-600 disabled:opacity-60"
          >
            <CloudDownload className="h-4 w-4" />
            <span>{t.auth.useCloudButton}</span>
          </button>
          <button
            type="button"
            disabled={resolvingConflict}
            onClick={() => void resolveSyncConflict('local')}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-300 px-4 py-3 text-sm font-medium text-slate-700 transition hover:bg-slate-100 disabled:opacity-60 dark:border-[#253244] dark:text-slate-200 dark:hover:bg-[#1a2330]"
          >
            <UploadCloud className="h-4 w-4" />
            <span>{t.auth.uploadLocalButton}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
