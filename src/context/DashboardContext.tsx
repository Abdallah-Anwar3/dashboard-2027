import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import { doc, getDoc, onSnapshot, setDoc } from 'firebase/firestore';
import { auth, db, googleProvider } from '../firebase';
import { translations, type Dictionary } from '../i18n';
import {
  getNotificationStatus,
  requestPushToken,
  type NotificationStatus,
} from '../messaging';
import {
  createInitialData,
  hasDashboardContent,
  loadDashboardData,
  loadOwnerUid,
  saveDashboardData,
  saveOwnerUid,
  stripRecoveryBackup,
  validateDashboardData,
} from '../storage';
import type {
  BudgetCategory,
  DashboardData,
  Goal,
  Habit,
  JournalEntry,
  KeepStopStartKey,
  ListItem,
  Review,
  Settings,
  StudyPlanBlock,
  Task,
  Transaction,
} from '../types';
import { notifyDueExamReminders } from '../utils/examNotifications';
import {
  mergeDashboardData,
  tombstoneKey,
  type TombstoneKind,
} from '../utils/merge';
import {
  applyHabitLog,
  createId,
  generateMonthlyRecurringTransactions,
  isTaskDone,
  todayKey,
} from '../utils/metrics';

function withTombstone(
  settings: Settings,
  kind: TombstoneKind,
  id: string,
  deletedAt: string
): Settings {
  return {
    ...settings,
    deleted: {
      ...(settings.deleted ?? {}),
      [tombstoneKey(kind, id)]: deletedAt,
    },
  };
}

function withoutTombstone(
  settings: Settings,
  kind: TombstoneKind,
  id: string
): Settings {
  const key = tombstoneKey(kind, id);
  if (!settings.deleted || !(key in settings.deleted)) {
    return settings;
  }
  const nextDeleted = { ...settings.deleted };
  delete nextDeleted[key];
  const nextSettings: Settings = { ...settings };
  if (Object.keys(nextDeleted).length > 0) {
    nextSettings.deleted = nextDeleted;
  } else {
    delete nextSettings.deleted;
  }
  return nextSettings;
}

export type SyncStatus = 'synced' | 'saving' | 'offline' | 'error';

interface DashboardContextValue {
  data: DashboardData;
  t: Dictionary;
  user: User | null;
  authLoading: boolean;
  authError: boolean;
  syncStatus: SyncStatus;
  notificationStatus: NotificationStatus;
  enablingNotifications: boolean;
  enableNotifications: () => Promise<void>;
  mergeToastVisible: boolean;
  dismissMergeToast: () => void;
  signInWithGoogle: () => Promise<void>;
  signOutUser: () => Promise<void>;
  addGoal: (goal: Omit<Goal, 'id'>) => void;
  updateGoal: (goal: Goal) => void;
  deleteGoal: (id: string) => void;
  addHabit: (habit: Omit<Habit, 'id'>) => void;
  updateHabit: (habit: Habit) => void;
  archiveHabit: (id: string) => void;
  restoreHabit: (id: string) => void;
  toggleHabitLog: (habitId: string, date: string) => void;
  addTask: (task: Omit<Task, 'id'>) => void;
  updateTask: (task: Task) => void;
  toggleTask: (id: string) => void;
  uncompleteTask: (id: string) => void;
  deleteTask: (id: string) => void;
  addStudyBlock: (block: Omit<StudyPlanBlock, 'id'>) => void;
  updateStudyBlock: (block: StudyPlanBlock) => void;
  deleteStudyBlock: (id: string) => void;
  addTransaction: (tx: Omit<Transaction, 'id'>) => void;
  updateTransaction: (tx: Transaction) => void;
  deleteTransaction: (id: string) => void;
  addBudgetCategory: (category: Omit<BudgetCategory, 'id'>) => void;
  updateBudgetCategory: (category: BudgetCategory) => void;
  deleteBudgetCategory: (id: string) => void;
  upsertJournalEntry: (entry: JournalEntry) => void;
  deleteJournalEntry: (date: string) => void;
  upsertReview: (review: Review) => void;
  addListItem: (item: Omit<ListItem, 'id'>) => void;
  toggleListItem: (id: string) => void;
  deleteListItem: (id: string) => void;
  addKeepStopStartItem: (column: KeepStopStartKey, text: string) => void;
  updateKeepStopStartItem: (
    column: KeepStopStartKey,
    index: number,
    text: string
  ) => void;
  removeKeepStopStartItem: (column: KeepStopStartKey, index: number) => void;
  updateSettings: (patch: Partial<Settings>) => void;
  importData: (raw: unknown) => boolean;
  restoreLastRecoveryBackup: () => boolean;
  clearAllData: () => void;
}

const DashboardContext = createContext<DashboardContextValue | null>(null);

function getUserDocRef(uid: string) {
  return doc(db, 'users', uid, 'dashboard', 'main');
}

export function DashboardProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<DashboardData>(() => {
    const loaded = loadDashboardData();
    const res = generateMonthlyRecurringTransactions(
      loaded.transactions,
      todayKey()
    );
    return res.changed ? { ...loaded, transactions: res.transactions } : loaded;
  });
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [authError, setAuthError] = useState(false);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>(() =>
    typeof navigator !== 'undefined' && !navigator.onLine ? 'offline' : 'synced'
  );
  const [notificationStatus, setNotificationStatus] =
    useState<NotificationStatus>(() => getNotificationStatus());
  const [enablingNotifications, setEnablingNotifications] = useState(false);
  const [syncReadyUid, setSyncReadyUid] = useState<string | null>(null);
  const [mergeToastVisible, setMergeToastVisible] = useState(false);

  const latestDataRef = useRef<DashboardData>(data);
  const hydratedUidRef = useRef<string | null>(null);
  const lastSyncedJsonRef = useRef<string>('');
  const debounceTimerRef = useRef<number | null>(null);
  const notifiedExamKeysRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    if (
      !user ||
      syncReadyUid !== user.uid ||
      !data.studyPlan ||
      data.studyPlan.length === 0
    ) {
      return;
    }

    let cancelled = false;
    const today = todayKey();
    const lang = data.settings.lang;
    const t = translations[lang];

    void notifyDueExamReminders({
      studyPlan: data.studyPlan,
      examNotified: data.settings.examNotified,
      today,
      lang,
      t,
      inFlightKeys: notifiedExamKeysRef.current,
    }).then((newKeys) => {
      if (cancelled || newKeys.length === 0) {
        return;
      }
      setData((prev) => {
        const nextMap: Record<string, string> = {
          ...(prev.settings.examNotified ?? {}),
        };
        let changed = false;
        for (const key of newKeys) {
          if (!nextMap[key]) {
            nextMap[key] = today;
            changed = true;
          }
        }
        if (!changed) {
          return prev;
        }
        return {
          ...prev,
          settings: {
            ...prev.settings,
            examNotified: nextMap,
          },
        };
      });
    });

    return () => {
      cancelled = true;
    };
  }, [
    user,
    syncReadyUid,
    data.studyPlan,
    data.settings.examNotified,
    data.settings.lang,
  ]);

  useEffect(() => {
    const res = generateMonthlyRecurringTransactions(
      data.transactions,
      todayKey()
    );
    if (res.changed) {
      setData((prev) => {
        const next = generateMonthlyRecurringTransactions(
          prev.transactions,
          todayKey()
        );
        return next.changed ? { ...prev, transactions: next.transactions } : prev;
      });
    }
  }, [data.transactions]);

  useEffect(() => {
    latestDataRef.current = data;
    saveDashboardData(data);
    if (user && hydratedUidRef.current === user.uid) {
      saveOwnerUid(user.uid);
    }
  }, [data, user]);

  useEffect(() => {
    const root = document.documentElement;
    root.lang = data.settings.lang;
    root.dir = data.settings.lang === 'ar' ? 'rtl' : 'ltr';
    root.classList.toggle('dark', data.settings.theme === 'dark');
    document.title = translations[data.settings.lang].app.name;
  }, [data.settings.lang, data.settings.theme]);

  useEffect(() => {
    const handleOnline = () => {
      setSyncStatus((prev) => (prev === 'offline' ? 'synced' : prev));
    };
    const handleOffline = () => {
      setSyncStatus('offline');
    };
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthLoading(false);
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    if (!user) {
      hydratedUidRef.current = null;
      lastSyncedJsonRef.current = '';
      setSyncReadyUid(null);
      setMergeToastVisible(false);
      if (debounceTimerRef.current !== null) {
        window.clearTimeout(debounceTimerRef.current);
        debounceTimerRef.current = null;
      }
      setSyncStatus(navigator.onLine ? 'synced' : 'offline');
      return;
    }

    let active = true;
    const docRef = getUserDocRef(user.uid);
    const storedOwnerUid = loadOwnerUid();
    const isLocalOwnedByCurrentUser =
      !storedOwnerUid || storedOwnerUid === user.uid;

    const startSync = async () => {
      let hadError = false;

      try {
        const snapshot = await getDoc(docRef);
        if (!active) {
          return;
        }

        if (snapshot.exists()) {
          const remote = validateDashboardData(snapshot.data());
          if (remote) {
            const localData = latestDataRef.current;
            const localCoreJson = JSON.stringify(stripRecoveryBackup(localData));
            const remoteCoreJson = JSON.stringify(stripRecoveryBackup(remote));

            const localHasTombstones =
              Object.keys(localData.settings.deleted ?? {}).length > 0;

            if (
              isLocalOwnedByCurrentUser &&
              (hasDashboardContent(localData) || localHasTombstones) &&
              localCoreJson !== remoteCoreJson
            ) {
              const merged = mergeDashboardData(localData, remote);
              const mergedJson = JSON.stringify(merged);
              setData(merged);
              saveDashboardData(merged);
              saveOwnerUid(user.uid);
              setSyncStatus(navigator.onLine ? 'saving' : 'offline');
              await setDoc(docRef, JSON.parse(mergedJson));
              if (active) {
                lastSyncedJsonRef.current = mergedJson;
                setMergeToastVisible(true);
              }
            } else {
              const remoteJson = JSON.stringify(remote);
              lastSyncedJsonRef.current = remoteJson;
              setData(remote);
              saveDashboardData(remote);
              saveOwnerUid(user.uid);
            }
          }
        } else if (isLocalOwnedByCurrentUser) {
          const localJson = JSON.stringify(latestDataRef.current);
          saveOwnerUid(user.uid);
          setSyncStatus(navigator.onLine ? 'saving' : 'offline');
          await setDoc(docRef, JSON.parse(localJson));
          if (active) {
            lastSyncedJsonRef.current = localJson;
          }
        } else {
          const fresh = createInitialData();
          const freshJson = JSON.stringify(fresh);
          lastSyncedJsonRef.current = freshJson;
          setData(fresh);
          saveDashboardData(fresh);
          saveOwnerUid(user.uid);
        }
      } catch {
        hadError = true;
        if (active) {
          if (!isLocalOwnedByCurrentUser) {
            const fresh = createInitialData();
            lastSyncedJsonRef.current = JSON.stringify(fresh);
            setData(fresh);
            saveDashboardData(fresh);
            saveOwnerUid(user.uid);
          }
          setSyncStatus(navigator.onLine ? 'error' : 'offline');
        }
      }

      if (!active) {
        return;
      }

      hydratedUidRef.current = user.uid;
      setSyncReadyUid(user.uid);
      if (!hadError) {
        setSyncStatus(navigator.onLine ? 'synced' : 'offline');
      }
    };

    void startSync();

    return () => {
      active = false;
      hydratedUidRef.current = null;
      setSyncReadyUid(null);
      if (debounceTimerRef.current !== null) {
        window.clearTimeout(debounceTimerRef.current);
        debounceTimerRef.current = null;
      }
    };
  }, [user]);

  useEffect(() => {
    if (!syncReadyUid) {
      return;
    }

    let active = true;
    const docRef = getUserDocRef(syncReadyUid);

    const unsubscribeSnapshot = onSnapshot(
      docRef,
      { includeMetadataChanges: true },
      (snap) => {
        if (!active) {
          return;
        }
        if (!navigator.onLine) {
          setSyncStatus('offline');
        } else if (snap.metadata.hasPendingWrites) {
          setSyncStatus('saving');
        } else {
          setSyncStatus('synced');
        }

        if (snap.exists() && !snap.metadata.hasPendingWrites) {
          const remote = validateDashboardData(snap.data());
          if (remote) {
            const remoteJson = JSON.stringify(remote);
            if (remoteJson !== lastSyncedJsonRef.current) {
              const currentLocal = latestDataRef.current;
              const shouldBackupLocal =
                hasDashboardContent(currentLocal) &&
                JSON.stringify(stripRecoveryBackup(currentLocal)) !==
                  JSON.stringify(stripRecoveryBackup(remote));
              const nextData: DashboardData = shouldBackupLocal
                ? {
                    ...remote,
                    settings: {
                      ...remote.settings,
                      lastRecoveryBackup: {
                        savedAt: new Date().toISOString(),
                        data: stripRecoveryBackup(currentLocal),
                      },
                    },
                  }
                : remote;
              const nextJson = JSON.stringify(nextData);
              lastSyncedJsonRef.current = nextJson;
              setData(nextData);
              saveDashboardData(nextData);
              saveOwnerUid(syncReadyUid);
            }
          }
        }
      },
      () => {
        if (active) {
          setSyncStatus('error');
        }
      }
    );

    return () => {
      active = false;
      unsubscribeSnapshot();
    };
  }, [syncReadyUid]);

  useEffect(() => {
    if (
      !user ||
      hydratedUidRef.current !== user.uid ||
      syncReadyUid !== user.uid
    ) {
      return;
    }

    const serialized = JSON.stringify(data);
    if (serialized === lastSyncedJsonRef.current) {
      return;
    }

    setSyncStatus(navigator.onLine ? 'saving' : 'offline');

    if (debounceTimerRef.current !== null) {
      window.clearTimeout(debounceTimerRef.current);
    }

    const docRef = getUserDocRef(user.uid);
    debounceTimerRef.current = window.setTimeout(() => {
      debounceTimerRef.current = null;
      void setDoc(docRef, JSON.parse(serialized))
        .then(() => {
          lastSyncedJsonRef.current = serialized;
          if (
            navigator.onLine &&
            JSON.stringify(latestDataRef.current) === serialized
          ) {
            setSyncStatus('synced');
          }
        })
        .catch(() => {
          setSyncStatus(navigator.onLine ? 'error' : 'offline');
        });
    }, 1000);

    return () => {
      if (debounceTimerRef.current !== null) {
        window.clearTimeout(debounceTimerRef.current);
        debounceTimerRef.current = null;
      }
    };
  }, [data, user, syncReadyUid]);

  const value = useMemo<DashboardContextValue>(() => {
    const t = translations[data.settings.lang];

    return {
      data,
      t,
      user,
      authLoading,
      authError,
      syncStatus,
      notificationStatus,
      enablingNotifications,
      enableNotifications: async () => {
        if (!user || enablingNotifications) {
          return;
        }
        setEnablingNotifications(true);
        try {
          const result = await requestPushToken();
          if (result === 'unsupported') {
            setNotificationStatus('unsupported');
            return;
          }
          if (result === 'denied') {
            setNotificationStatus('denied');
            return;
          }
          const tokenRef = doc(db, 'users', user.uid, 'pushTokens', result);
          await setDoc(tokenRef, {
            token: result,
            createdAt: new Date().toISOString(),
            ua: navigator.userAgent,
          });
          setNotificationStatus('enabled');
        } catch {
          setNotificationStatus(getNotificationStatus());
        } finally {
          setEnablingNotifications(false);
        }
      },
      mergeToastVisible,
      dismissMergeToast: () => setMergeToastVisible(false),
      signInWithGoogle: async () => {
        setAuthError(false);
        try {
          await signInWithPopup(auth, googleProvider);
        } catch {
          setAuthError(true);
        }
      },
      signOutUser: async () => {
        if (debounceTimerRef.current !== null) {
          window.clearTimeout(debounceTimerRef.current);
          debounceTimerRef.current = null;
        }
        notifiedExamKeysRef.current.clear();
        hydratedUidRef.current = null;
        setSyncReadyUid(null);
        setMergeToastVisible(false);
        await signOut(auth);
      },
      addGoal: (goal) => {
        const nowIso = new Date().toISOString();
        setData((prev) => ({
          ...prev,
          goals: [
            ...prev.goals,
            {
              ...goal,
              id: createId(),
              lastProgressDate:
                goal.current > 0 ? todayKey() : goal.lastProgressDate,
              updatedAt: nowIso,
            },
          ],
        }));
      },
      updateGoal: (goal) => {
        const nowIso = new Date().toISOString();
        setData((prev) => ({
          ...prev,
          goals: prev.goals.map((item) => {
            if (item.id !== goal.id) {
              return item;
            }
            const currentChanged = item.current !== goal.current;
            return {
              ...goal,
              lastProgressDate: currentChanged
                ? todayKey()
                : item.lastProgressDate,
              updatedAt: nowIso,
            };
          }),
        }));
      },
      deleteGoal: (id) => {
        const nowIso = new Date().toISOString();
        setData((prev) => ({
          ...prev,
          goals: prev.goals.filter((item) => item.id !== id),
          tasks: prev.tasks.map((task) => {
            if (task.goalId !== id) {
              return task;
            }
            const next = { ...task, updatedAt: nowIso };
            delete next.goalId;
            return next;
          }),
          habits: prev.habits.map((habit) => {
            if (habit.goalId !== id) {
              return habit;
            }
            const next = { ...habit, updatedAt: nowIso };
            delete next.goalId;
            return next;
          }),
          settings: withTombstone(prev.settings, 'goal', id, nowIso),
        }));
      },
      addHabit: (habit) => {
        const nowIso = new Date().toISOString();
        setData((prev) => ({
          ...prev,
          habits: [
            ...prev.habits,
            { ...habit, id: createId(), updatedAt: nowIso },
          ],
        }));
      },
      updateHabit: (habit) => {
        const nowIso = new Date().toISOString();
        setData((prev) => ({
          ...prev,
          habits: prev.habits.map((item) =>
            item.id === habit.id ? { ...habit, updatedAt: nowIso } : item
          ),
        }));
      },
      archiveHabit: (id) => {
        const nowIso = new Date().toISOString();
        setData((prev) => ({
          ...prev,
          habits: prev.habits.map((item) =>
            item.id === id
              ? { ...item, archivedAt: todayKey(), updatedAt: nowIso }
              : item
          ),
        }));
      },
      restoreHabit: (id) => {
        const nowIso = new Date().toISOString();
        setData((prev) => ({
          ...prev,
          habits: prev.habits.map((item) => {
            if (item.id !== id) {
              return item;
            }
            const next = { ...item, updatedAt: nowIso };
            delete next.archivedAt;
            return next;
          }),
        }));
      },
      toggleHabitLog: (habitId, date) => {
        const nowIso = new Date().toISOString();
        const logKey = `${date}::${habitId}`;
        setData((prev) => {
          const result = applyHabitLog(
            prev.habits,
            prev.habitLogs,
            prev.goals,
            habitId,
            date,
            'toggle',
            nowIso
          );
          if (!result.added && !result.removed) {
            return prev;
          }
          return {
            ...prev,
            habitLogs: result.habitLogs,
            goals: result.goals,
            settings: result.removed
              ? withTombstone(prev.settings, 'habitLog', logKey, nowIso)
              : withoutTombstone(prev.settings, 'habitLog', logKey),
          };
        });
      },
      addTask: (task) => {
        const nowIso = new Date().toISOString();
        setData((prev) => ({
          ...prev,
          tasks: [{ ...task, id: createId(), updatedAt: nowIso }, ...prev.tasks],
        }));
      },
      updateTask: (task) => {
        const nowIso = new Date().toISOString();
        setData((prev) => ({
          ...prev,
          tasks: prev.tasks.map((item) =>
            item.id === task.id ? { ...task, updatedAt: nowIso } : item
          ),
        }));
      },
      toggleTask: (id) => {
        const nowIso = new Date().toISOString();
        setData((prev) => {
          const today = todayKey();
          return {
            ...prev,
            tasks: prev.tasks.map((task) => {
              if (task.id !== id) {
                return task;
              }
              const done = isTaskDone(task, today);
              if (done) {
                const next = { ...task, updatedAt: nowIso };
                delete next.lastDoneDate;
                return next;
              }
              return {
                ...task,
                lastDoneDate: today,
                updatedAt: nowIso,
              };
            }),
          };
        });
      },
      uncompleteTask: (id) => {
        const nowIso = new Date().toISOString();
        setData((prev) => ({
          ...prev,
          tasks: prev.tasks.map((task) => {
            if (task.id !== id) {
              return task;
            }
            const next = { ...task, updatedAt: nowIso };
            delete next.lastDoneDate;
            return next;
          }),
        }));
      },
      deleteTask: (id) => {
        const nowIso = new Date().toISOString();
        setData((prev) => ({
          ...prev,
          tasks: prev.tasks.filter((task) => task.id !== id),
          settings: withTombstone(prev.settings, 'task', id, nowIso),
        }));
      },
      addStudyBlock: (block) => {
        const nowIso = new Date().toISOString();
        setData((prev) => ({
          ...prev,
          studyPlan: [
            ...(prev.studyPlan ?? []),
            { ...block, id: createId(), updatedAt: nowIso },
          ],
        }));
      },
      updateStudyBlock: (block) => {
        const nowIso = new Date().toISOString();
        setData((prev) => ({
          ...prev,
          studyPlan: (prev.studyPlan ?? []).map((item) =>
            item.id === block.id ? { ...block, updatedAt: nowIso } : item
          ),
        }));
      },
      deleteStudyBlock: (id) => {
        const nowIso = new Date().toISOString();
        setData((prev) => ({
          ...prev,
          studyPlan: (prev.studyPlan ?? []).filter((item) => item.id !== id),
          settings: withTombstone(prev.settings, 'studyPlan', id, nowIso),
        }));
      },
      addTransaction: (tx) => {
        const nowIso = new Date().toISOString();
        setData((prev) => ({
          ...prev,
          transactions: [
            { ...tx, id: createId(), updatedAt: nowIso },
            ...prev.transactions,
          ],
        }));
      },
      updateTransaction: (tx) => {
        const nowIso = new Date().toISOString();
        setData((prev) => ({
          ...prev,
          transactions: prev.transactions.map((item) =>
            item.id === tx.id ? { ...tx, updatedAt: nowIso } : item
          ),
        }));
      },
      deleteTransaction: (id) => {
        const nowIso = new Date().toISOString();
        setData((prev) => ({
          ...prev,
          transactions: prev.transactions.filter((tx) => tx.id !== id),
          settings: withTombstone(prev.settings, 'transaction', id, nowIso),
        }));
      },
      addBudgetCategory: (category) =>
        setData((prev) => ({
          ...prev,
          settings: {
            ...prev.settings,
            budgetCategories: [
              ...(prev.settings.budgetCategories ?? []),
              { ...category, id: createId() },
            ],
          },
        })),
      updateBudgetCategory: (category) =>
        setData((prev) => ({
          ...prev,
          settings: {
            ...prev.settings,
            budgetCategories: (prev.settings.budgetCategories ?? []).map(
              (item) => (item.id === category.id ? category : item)
            ),
          },
        })),
      deleteBudgetCategory: (id) => {
        const nowIso = new Date().toISOString();
        setData((prev) => ({
          ...prev,
          settings: {
            ...withTombstone(prev.settings, 'budgetCategory', id, nowIso),
            budgetCategories: (prev.settings.budgetCategories ?? []).filter(
              (item) => item.id !== id
            ),
          },
        }));
      },
      upsertJournalEntry: (entry) => {
        const nowIso = new Date().toISOString();
        const stamped = { ...entry, updatedAt: nowIso };
        setData((prev) => {
          const exists = prev.journal.some(
            (item) => item.date === stamped.date
          );
          const nextJournal = exists
            ? prev.journal.map((item) =>
                item.date === stamped.date ? stamped : item
              )
            : [stamped, ...prev.journal];
          return {
            ...prev,
            journal: nextJournal.sort((a, b) => b.date.localeCompare(a.date)),
          };
        });
      },
      deleteJournalEntry: (date) => {
        const nowIso = new Date().toISOString();
        setData((prev) => ({
          ...prev,
          journal: prev.journal.filter((item) => item.date !== date),
          settings: withTombstone(prev.settings, 'journal', date, nowIso),
        }));
      },
      upsertReview: (review) => {
        const nowIso = new Date().toISOString();
        const stamped = { ...review, updatedAt: nowIso };
        setData((prev) => {
          const exists = prev.reviews.some(
            (item) => item.weekStart === stamped.weekStart
          );
          const nextReviews = exists
            ? prev.reviews.map((item) =>
                item.weekStart === stamped.weekStart ? stamped : item
              )
            : [stamped, ...prev.reviews];
          return {
            ...prev,
            reviews: nextReviews.sort((a, b) =>
              b.weekStart.localeCompare(a.weekStart)
            ),
          };
        });
      },
      addListItem: (item) => {
        const nowIso = new Date().toISOString();
        setData((prev) => ({
          ...prev,
          listItems: [
            { ...item, id: createId(), updatedAt: nowIso },
            ...prev.listItems,
          ],
        }));
      },
      toggleListItem: (id) => {
        const nowIso = new Date().toISOString();
        setData((prev) => ({
          ...prev,
          listItems: prev.listItems.map((item) =>
            item.id === id
              ? { ...item, done: !item.done, updatedAt: nowIso }
              : item
          ),
        }));
      },
      deleteListItem: (id) => {
        const nowIso = new Date().toISOString();
        setData((prev) => ({
          ...prev,
          listItems: prev.listItems.filter((item) => item.id !== id),
          settings: withTombstone(prev.settings, 'listItem', id, nowIso),
        }));
      },
      addKeepStopStartItem: (column, text) => {
        const trimmed = text.trim();
        if (!trimmed) {
          return;
        }
        setData((prev) => ({
          ...prev,
          keepStopStart: {
            ...prev.keepStopStart,
            [column]: [...prev.keepStopStart[column], trimmed],
          },
        }));
      },
      updateKeepStopStartItem: (column, index, text) => {
        const trimmed = text.trim();
        if (!trimmed) {
          return;
        }
        setData((prev) => ({
          ...prev,
          keepStopStart: {
            ...prev.keepStopStart,
            [column]: prev.keepStopStart[column].map((item, idx) =>
              idx === index ? trimmed : item
            ),
          },
        }));
      },
      removeKeepStopStartItem: (column, index) =>
        setData((prev) => ({
          ...prev,
          keepStopStart: {
            ...prev.keepStopStart,
            [column]: prev.keepStopStart[column].filter(
              (_, idx) => idx !== index
            ),
          },
        })),
      updateSettings: (patch) =>
        setData((prev) => {
          const nextSettings = { ...prev.settings, ...patch };
          if (
            'monthlyBudget' in patch &&
            (patch.monthlyBudget === undefined || patch.monthlyBudget <= 0)
          ) {
            delete nextSettings.monthlyBudget;
          }
          if ('savingsGoal' in patch && !patch.savingsGoal) {
            delete nextSettings.savingsGoal;
          }
          return {
            ...prev,
            settings: nextSettings,
          };
        }),
      importData: (raw) => {
        const validated = validateDashboardData(raw);
        if (!validated) {
          return false;
        }
        setData(validated);
        return true;
      },
      restoreLastRecoveryBackup: () => {
        const backup = latestDataRef.current.settings.lastRecoveryBackup;
        if (!backup) {
          return false;
        }
        const validated = validateDashboardData(backup.data);
        if (!validated) {
          return false;
        }
        setData((prev) => ({
          ...validated,
          settings: {
            ...validated.settings,
            lastRecoveryBackup: {
              savedAt: new Date().toISOString(),
              data: stripRecoveryBackup(prev),
            },
          },
        }));
        return true;
      },
      clearAllData: () => {
        notifiedExamKeysRef.current.clear();
        setData((prev) => {
          const nextSettings = {
            ...prev.settings,
            budgetCategories: [],
          };
          delete nextSettings.savingsGoal;
          delete nextSettings.examNotified;
          delete nextSettings.deleted;
          delete nextSettings.lastRecoveryBackup;
          return {
            ...createInitialData(),
            studyPlan: [],
            transactions: [],
            settings: nextSettings,
          };
        });
      },
    };
  }, [
    data,
    user,
    authLoading,
    authError,
    syncStatus,
    notificationStatus,
    enablingNotifications,
    mergeToastVisible,
  ]);

  return (
    <DashboardContext.Provider value={value}>
      {children}
    </DashboardContext.Provider>
  );
}

export function useDashboard(): DashboardContextValue {
  const ctx = useContext(DashboardContext);
  if (!ctx) {
    throw new Error('useDashboard must be used within DashboardProvider');
  }
  return ctx;
}
