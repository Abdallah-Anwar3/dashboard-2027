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
  createInitialData,
  loadDashboardData,
  saveDashboardData,
  validateDashboardData,
} from '../storage';
import type {
  DashboardData,
  Goal,
  Habit,
  JournalEntry,
  KeepStopStartKey,
  ListItem,
  Settings,
  Task,
  Transaction,
} from '../types';
import { createId, isTaskDone, todayKey } from '../utils/metrics';

export type SyncStatus = 'synced' | 'saving' | 'offline';

interface DashboardContextValue {
  data: DashboardData;
  t: Dictionary;
  user: User | null;
  authLoading: boolean;
  authError: boolean;
  syncStatus: SyncStatus;
  signInWithGoogle: () => Promise<void>;
  signOutUser: () => Promise<void>;
  addGoal: (goal: Omit<Goal, 'id'>) => void;
  updateGoal: (goal: Goal) => void;
  deleteGoal: (id: string) => void;
  addHabit: (habit: Omit<Habit, 'id'>) => void;
  deleteHabit: (id: string) => void;
  toggleHabitLog: (habitId: string, date: string) => void;
  addTask: (task: Omit<Task, 'id'>) => void;
  toggleTask: (id: string) => void;
  deleteTask: (id: string) => void;
  addTransaction: (tx: Omit<Transaction, 'id'>) => void;
  deleteTransaction: (id: string) => void;
  upsertJournalEntry: (entry: JournalEntry) => void;
  deleteJournalEntry: (date: string) => void;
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
  clearAllData: () => void;
}

const DashboardContext = createContext<DashboardContextValue | null>(null);

function getUserDocRef(uid: string) {
  return doc(db, 'users', uid, 'dashboard', 'main');
}

export function DashboardProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<DashboardData>(() => loadDashboardData());
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [authError, setAuthError] = useState(false);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>(() =>
    typeof navigator !== 'undefined' && !navigator.onLine ? 'offline' : 'synced'
  );
  const [hydrationVersion, setHydrationVersion] = useState(0);

  const latestDataRef = useRef<DashboardData>(data);
  const hydratedUidRef = useRef<string | null>(null);
  const lastSyncedJsonRef = useRef<string>('');
  const debounceTimerRef = useRef<number | null>(null);

  useEffect(() => {
    latestDataRef.current = data;
    saveDashboardData(data);
  }, [data]);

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
      if (debounceTimerRef.current !== null) {
        window.clearTimeout(debounceTimerRef.current);
        debounceTimerRef.current = null;
      }
      setSyncStatus(navigator.onLine ? 'synced' : 'offline');
      return;
    }

    let active = true;
    let unsubscribeSnapshot: (() => void) | null = null;
    const docRef = getUserDocRef(user.uid);

    const startSync = async () => {
      try {
        const snapshot = await getDoc(docRef);
        if (!active) {
          return;
        }
        if (snapshot.exists()) {
          const remote = validateDashboardData(snapshot.data());
          if (remote) {
            const remoteJson = JSON.stringify(remote);
            lastSyncedJsonRef.current = remoteJson;
            setData(remote);
            saveDashboardData(remote);
          }
        } else {
          const localJson = JSON.stringify(latestDataRef.current);
          lastSyncedJsonRef.current = localJson;
          setSyncStatus(navigator.onLine ? 'saving' : 'offline');
          await setDoc(docRef, JSON.parse(localJson));
        }
      } catch {
        if (active && !navigator.onLine) {
          setSyncStatus('offline');
        }
      }

      if (!active) {
        return;
      }

      hydratedUidRef.current = user.uid;
      setHydrationVersion((v) => v + 1);
      setSyncStatus(navigator.onLine ? 'synced' : 'offline');

      unsubscribeSnapshot = onSnapshot(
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
                lastSyncedJsonRef.current = remoteJson;
                setData(remote);
                saveDashboardData(remote);
              }
            }
          }
        },
        () => {
          if (active && !navigator.onLine) {
            setSyncStatus('offline');
          }
        }
      );
    };

    void startSync();

    return () => {
      active = false;
      hydratedUidRef.current = null;
      if (debounceTimerRef.current !== null) {
        window.clearTimeout(debounceTimerRef.current);
        debounceTimerRef.current = null;
      }
      unsubscribeSnapshot?.();
    };
  }, [user]);

  useEffect(() => {
    if (!user || hydratedUidRef.current !== user.uid) {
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
      lastSyncedJsonRef.current = serialized;
      void setDoc(docRef, JSON.parse(serialized))
        .then(() => {
          if (navigator.onLine && lastSyncedJsonRef.current === serialized) {
            setSyncStatus('synced');
          }
        })
        .catch(() => {
          if (!navigator.onLine) {
            setSyncStatus('offline');
          }
        });
    }, 1000);

    return () => {
      if (debounceTimerRef.current !== null) {
        window.clearTimeout(debounceTimerRef.current);
        debounceTimerRef.current = null;
      }
    };
  }, [data, user, hydrationVersion]);

  const value = useMemo<DashboardContextValue>(() => {
    const t = translations[data.settings.lang];

    return {
      data,
      t,
      user,
      authLoading,
      authError,
      syncStatus,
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
        hydratedUidRef.current = null;
        await signOut(auth);
      },
      addGoal: (goal) =>
        setData((prev) => ({
          ...prev,
          goals: [...prev.goals, { ...goal, id: createId() }],
        })),
      updateGoal: (goal) =>
        setData((prev) => ({
          ...prev,
          goals: prev.goals.map((item) => (item.id === goal.id ? goal : item)),
        })),
      deleteGoal: (id) =>
        setData((prev) => ({
          ...prev,
          goals: prev.goals.filter((item) => item.id !== id),
        })),
      addHabit: (habit) =>
        setData((prev) => ({
          ...prev,
          habits: [...prev.habits, { ...habit, id: createId() }],
        })),
      deleteHabit: (id) =>
        setData((prev) => ({
          ...prev,
          habits: prev.habits.filter((item) => item.id !== id),
          habitLogs: prev.habitLogs.filter((log) => log.habitId !== id),
        })),
      toggleHabitLog: (habitId, date) =>
        setData((prev) => {
          const exists = prev.habitLogs.some(
            (log) => log.habitId === habitId && log.date === date
          );
          return {
            ...prev,
            habitLogs: exists
              ? prev.habitLogs.filter(
                  (log) => !(log.habitId === habitId && log.date === date)
                )
              : [...prev.habitLogs, { habitId, date }],
          };
        }),
      addTask: (task) =>
        setData((prev) => ({
          ...prev,
          tasks: [{ ...task, id: createId() }, ...prev.tasks],
        })),
      toggleTask: (id) =>
        setData((prev) => {
          const today = todayKey();
          return {
            ...prev,
            tasks: prev.tasks.map((task) => {
              if (task.id !== id) {
                return task;
              }
              const done = isTaskDone(task, today);
              return {
                ...task,
                lastDoneDate: done ? undefined : today,
              };
            }),
          };
        }),
      deleteTask: (id) =>
        setData((prev) => ({
          ...prev,
          tasks: prev.tasks.filter((task) => task.id !== id),
        })),
      addTransaction: (tx) =>
        setData((prev) => ({
          ...prev,
          transactions: [{ ...tx, id: createId() }, ...prev.transactions],
        })),
      deleteTransaction: (id) =>
        setData((prev) => ({
          ...prev,
          transactions: prev.transactions.filter((tx) => tx.id !== id),
        })),
      upsertJournalEntry: (entry) =>
        setData((prev) => {
          const exists = prev.journal.some((item) => item.date === entry.date);
          const nextJournal = exists
            ? prev.journal.map((item) =>
                item.date === entry.date ? entry : item
              )
            : [entry, ...prev.journal];
          return {
            ...prev,
            journal: nextJournal.sort((a, b) => b.date.localeCompare(a.date)),
          };
        }),
      deleteJournalEntry: (date) =>
        setData((prev) => ({
          ...prev,
          journal: prev.journal.filter((item) => item.date !== date),
        })),
      addListItem: (item) =>
        setData((prev) => ({
          ...prev,
          listItems: [{ ...item, id: createId() }, ...prev.listItems],
        })),
      toggleListItem: (id) =>
        setData((prev) => ({
          ...prev,
          listItems: prev.listItems.map((item) =>
            item.id === id ? { ...item, done: !item.done } : item
          ),
        })),
      deleteListItem: (id) =>
        setData((prev) => ({
          ...prev,
          listItems: prev.listItems.filter((item) => item.id !== id),
        })),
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
        setData((prev) => ({
          ...prev,
          settings: { ...prev.settings, ...patch },
        })),
      importData: (raw) => {
        const validated = validateDashboardData(raw);
        if (!validated) {
          return false;
        }
        setData(validated);
        return true;
      },
      clearAllData: () => {
        setData((prev) => ({
          ...createInitialData(),
          settings: prev.settings,
        }));
      },
    };
  }, [data, user, authLoading, authError, syncStatus]);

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
