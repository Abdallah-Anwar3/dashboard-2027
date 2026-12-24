import { useMemo, useRef, useState, type ChangeEvent } from 'react';
import dayjs from 'dayjs';
import {
  AlertCircle,
  Bell,
  Cloud,
  CloudOff,
  Download,
  Loader2,
  LogOut,
  Moon,
  RotateCcw,
  Sun,
  Trash2,
  Upload,
} from 'lucide-react';
import { Card } from '../components/Card';
import { Modal } from '../components/Modal';
import { useDashboard } from '../context/DashboardContext';
import { isIosNotStandalone } from '../messaging';
import { formatShortDate, todayKey } from '../utils/metrics';

type SettingsStatusKey =
  | 'importSuccess'
  | 'importError'
  | 'restoreSuccess'
  | 'clearSuccess';

export function SettingsScreen() {
  const {
    data,
    t,
    user,
    syncStatus,
    notificationStatus,
    enablingNotifications,
    enableNotifications,
    signOutUser,
    updateSettings,
    importData,
    restoreLastRecoveryBackup,
    clearAllData,
  } = useDashboard();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [statusKey, setStatusKey] = useState<SettingsStatusKey | null>(null);
  const [clearModalOpen, setClearModalOpen] = useState(false);
  const [restoreModalOpen, setRestoreModalOpen] = useState(false);
  const iosNotStandalone = useMemo(() => isIosNotStandalone(), []);
  const recoveryBackup = data.settings.lastRecoveryBackup;
  const formattedBackupTime = useMemo(() => {
    if (!recoveryBackup?.savedAt) {
      return null;
    }
    const parsed = dayjs(recoveryBackup.savedAt);
    if (!parsed.isValid()) {
      return recoveryBackup.savedAt;
    }
    return `${formatShortDate(parsed.format('YYYY-MM-DD'), data.settings.lang)} · ${parsed.format('HH:mm')}`;
  }, [recoveryBackup, data.settings.lang]);

  const handleExport = () => {
    const json = JSON.stringify(data, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `life-dashboard-2027-${todayKey()}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleImportFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) {
      return;
    }
    try {
      const content = await file.text();
      const parsed: unknown = JSON.parse(content);
      const ok = importData(parsed);
      setStatusKey(ok ? 'importSuccess' : 'importError');
    } catch {
      setStatusKey('importError');
    }
  };

  const handleConfirmClear = () => {
    clearAllData();
    setClearModalOpen(false);
    setStatusKey('clearSuccess');
  };

  const renderSyncIcon = () => {
    if (syncStatus === 'saving') {
      return <Loader2 className="h-3.5 w-3.5 animate-spin text-emerald-500" />;
    }
    if (syncStatus === 'offline') {
      return <CloudOff className="h-3.5 w-3.5 text-slate-400" />;
    }
    if (syncStatus === 'error') {
      return <AlertCircle className="h-3.5 w-3.5 text-rose-500" />;
    }
    return <Cloud className="h-3.5 w-3.5 text-emerald-500" />;
  };

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100 sm:text-3xl">
          {t.settings.title}
        </h1>
      </header>

      {statusKey ? (
        <div
          className={`rounded-2xl border px-4 py-3 text-sm font-medium ${
            statusKey === 'importError'
              ? 'border-rose-500/30 bg-rose-500/10 text-rose-600 dark:text-rose-400'
              : 'border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
          }`}
        >
          {t.settings[statusKey]}
        </div>
      ) : null}

      {user ? (
        <Card className="divide-y divide-slate-200 dark:divide-[#1e2836]">
          <div className="pb-4">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              {t.settings.accountTitle}
            </h2>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 py-5">
            <div className="min-w-0">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {t.settings.signedInAs}
              </p>
              <p className="mt-0.5 truncate text-sm font-medium text-slate-900 dark:text-slate-100">
                {user.email}
              </p>
            </div>
            <button
              type="button"
              onClick={() => void signOutUser()}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100 dark:border-[#253244] dark:text-slate-200 dark:hover:bg-[#1a2330]"
            >
              <LogOut className="h-4 w-4" />
              <span>{t.settings.signOutButton}</span>
            </button>
          </div>

          <div className="flex items-center justify-between gap-4 pt-5">
            <span className="text-sm font-medium text-slate-900 dark:text-slate-100">
              {t.settings.syncStatusLabel}
            </span>
            <span
              className={`inline-flex items-center gap-1.5 text-sm font-medium ${
                syncStatus === 'error'
                  ? 'text-rose-600 dark:text-rose-400'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              {renderSyncIcon()}
              <span>{t.settings.syncStatus[syncStatus]}</span>
            </span>
          </div>
        </Card>
      ) : null}

      <Card className="divide-y divide-slate-200 dark:divide-[#1e2836]">
        <div className="pb-4">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            {t.settings.preferencesTitle}
          </h2>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 py-5">
          <div>
            <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
              {t.settings.languageLabel}
            </p>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              {t.settings.languageHint}
            </p>
          </div>
          <div className="inline-flex rounded-xl border border-slate-300 bg-slate-100 p-1 dark:border-[#253244] dark:bg-[#171f2b]">
            <button
              type="button"
              onClick={() => updateSettings({ lang: 'ar' })}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-medium transition ${
                data.settings.lang === 'ar'
                  ? 'bg-emerald-500 text-white'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              {t.settings.arabic}
            </button>
            <button
              type="button"
              onClick={() => updateSettings({ lang: 'en' })}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-medium transition ${
                data.settings.lang === 'en'
                  ? 'bg-emerald-500 text-white'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              {t.settings.english}
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 py-5">
          <div>
            <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
              {t.settings.themeLabel}
            </p>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              {t.settings.themeHint}
            </p>
          </div>
          <div className="inline-flex rounded-xl border border-slate-300 bg-slate-100 p-1 dark:border-[#253244] dark:bg-[#171f2b]">
            <button
              type="button"
              onClick={() => updateSettings({ theme: 'dark' })}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-medium transition ${
                data.settings.theme === 'dark'
                  ? 'bg-emerald-500 text-white'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              <Moon className="h-3.5 w-3.5" />
              <span>{t.settings.dark}</span>
            </button>
            <button
              type="button"
              onClick={() => updateSettings({ theme: 'light' })}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-medium transition ${
                data.settings.theme === 'light'
                  ? 'bg-emerald-500 text-white'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              <Sun className="h-3.5 w-3.5" />
              <span>{t.settings.light}</span>
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 py-5">
          <div>
            <label
              htmlFor="reminder-time"
              className="text-sm font-medium text-slate-900 dark:text-slate-100"
            >
              {t.settings.reminderLabel}
            </label>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              {t.settings.reminderHint}
            </p>
          </div>
          <input
            id="reminder-time"
            type="time"
            value={data.settings.reminderTime}
            onChange={(e) => updateSettings({ reminderTime: e.target.value })}
            className="tabular-nums rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-emerald-500 dark:border-[#253244] dark:bg-[#171f2b] dark:text-slate-100"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 pt-5">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                {t.settings.notificationsLabel}
              </p>
              {notificationStatus !== 'default' ? (
                <span
                  className={`rounded-md px-2 py-0.5 text-[11px] font-medium ${
                    notificationStatus === 'enabled'
                      ? 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-400'
                      : notificationStatus === 'denied'
                        ? 'bg-rose-500/12 text-rose-600 dark:text-rose-400'
                        : 'bg-slate-200/80 text-slate-600 dark:bg-[#1e2836] dark:text-slate-300'
                  }`}
                >
                  {t.settings.notificationsStatus[notificationStatus]}
                </span>
              ) : null}
            </div>
            {iosNotStandalone ? (
              <p className="mt-1 text-xs text-amber-600 dark:text-amber-400">
                {t.settings.notificationsIosHint}
              </p>
            ) : null}
            {notificationStatus === 'denied' ? (
              <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                {t.settings.notificationsDeniedHint}
              </p>
            ) : null}
          </div>

          <button
            type="button"
            disabled={
              enablingNotifications ||
              iosNotStandalone ||
              notificationStatus === 'unsupported' ||
              notificationStatus === 'denied'
            }
            onClick={() => void enableNotifications()}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2 text-sm font-medium text-white transition hover:bg-emerald-600 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Bell className="h-4 w-4" />
            <span>{t.settings.enableNotificationsButton}</span>
          </button>
        </div>
      </Card>

      <Card className="divide-y divide-slate-200 dark:divide-[#1e2836]">
        <div className="pb-4">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            {t.settings.dataTitle}
          </h2>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 py-5">
          <div>
            <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
              {t.settings.exportButton}
            </p>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              {t.settings.exportHint}
            </p>
          </div>
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100 dark:border-[#253244] dark:text-slate-200 dark:hover:bg-[#1a2330]"
          >
            <Download className="h-4 w-4" />
            <span>{t.settings.exportButton}</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 py-5">
          <div>
            <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
              {t.settings.importButton}
            </p>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              {t.settings.importHint}
            </p>
          </div>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleImportFile}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100 dark:border-[#253244] dark:text-slate-200 dark:hover:bg-[#1a2330]"
          >
            <Upload className="h-4 w-4" />
            <span>{t.settings.importButton}</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 py-5">
          <div>
            <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
              {t.settings.restoreBackupButton}
            </p>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              {t.settings.restoreBackupHint}
            </p>
            <p className="tabular-nums mt-1 text-xs text-slate-500 dark:text-slate-400">
              {formattedBackupTime
                ? `${t.settings.restoreBackupSavedAt} ${formattedBackupTime}`
                : t.settings.restoreBackupEmpty}
            </p>
          </div>
          <button
            type="button"
            disabled={!recoveryBackup}
            onClick={() => setRestoreModalOpen(true)}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50 dark:border-[#253244] dark:text-slate-200 dark:hover:bg-[#1a2330]"
          >
            <RotateCcw className="h-4 w-4" />
            <span>{t.settings.restoreBackupButton}</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 pt-5">
          <div>
            <p className="text-sm font-medium text-rose-600 dark:text-rose-400">
              {t.settings.clearButton}
            </p>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              {t.settings.clearHint}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setClearModalOpen(true)}
            className="inline-flex items-center gap-2 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-2 text-sm font-medium text-rose-600 transition hover:bg-rose-500/20 dark:text-rose-400"
          >
            <Trash2 className="h-4 w-4" />
            <span>{t.settings.clearButton}</span>
          </button>
        </div>
      </Card>

      <Modal
        open={restoreModalOpen}
        title={t.settings.restoreConfirmTitle}
        onClose={() => setRestoreModalOpen(false)}
      >
        <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
          {t.settings.restoreConfirmMessage}
        </p>
        {formattedBackupTime ? (
          <p className="tabular-nums mt-2 text-xs font-medium text-slate-500 dark:text-slate-400">
            {t.settings.restoreBackupSavedAt} {formattedBackupTime}
          </p>
        ) : null}
        <div className="mt-6 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={() => setRestoreModalOpen(false)}
            className="rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-100 dark:border-[#253244] dark:text-slate-300 dark:hover:bg-[#1a2330]"
          >
            {t.common.cancel}
          </button>
          <button
            type="button"
            onClick={() => {
              const ok = restoreLastRecoveryBackup();
              setRestoreModalOpen(false);
              if (ok) {
                setStatusKey('restoreSuccess');
              }
            }}
            className="rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-emerald-600"
          >
            {t.settings.restoreConfirmAction}
          </button>
        </div>
      </Modal>

      <Modal
        open={clearModalOpen}
        title={t.settings.clearConfirmTitle}
        onClose={() => setClearModalOpen(false)}
      >
        <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
          {t.settings.clearConfirmMessage}
        </p>
        <div className="mt-6 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={() => setClearModalOpen(false)}
            className="rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-100 dark:border-[#253244] dark:text-slate-300 dark:hover:bg-[#1a2330]"
          >
            {t.common.cancel}
          </button>
          <button
            type="button"
            onClick={handleConfirmClear}
            className="rounded-xl bg-rose-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-rose-700"
          >
            {t.settings.clearConfirmAction}
          </button>
        </div>
      </Modal>
    </div>
  );
}
