import { CheckCircle2, Download, X } from 'lucide-react';
import { useDashboard } from '../context/DashboardContext';
import { todayKey } from '../utils/metrics';

export function SyncMergeToast() {
  const { data, t, mergeToastVisible, dismissMergeToast } = useDashboard();

  if (!mergeToastVisible) {
    return null;
  }

  const handleDownloadBackup = () => {
    const payload = data.settings.lastRecoveryBackup?.data ?? data;
    const json = JSON.stringify(payload, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `life-dashboard-2027-backup-${todayKey()}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-20 inset-x-4 z-50 mx-auto flex max-w-md flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-500/35 bg-white px-4 py-3.5 shadow-xl dark:border-emerald-500/30 dark:bg-[#121821] md:bottom-6"
    >
      <div className="flex min-w-0 flex-1 items-center gap-2.5">
        <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />
        <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
          {t.auth.mergedToastMessage}
        </p>
      </div>
      <div className="flex shrink-0 items-center gap-2">
        <button
          type="button"
          onClick={handleDownloadBackup}
          className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-emerald-600"
        >
          <Download className="h-3.5 w-3.5" />
          <span>{t.auth.downloadBackupButton}</span>
        </button>
        <button
          type="button"
          onClick={dismissMergeToast}
          aria-label={t.common.close}
          className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-[#1a2330] dark:hover:text-slate-100"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
