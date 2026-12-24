import { stripRecoveryBackup } from '../storage';
import type {
  DashboardData,
  Goal,
  Habit,
  HabitLog,
  JournalEntry,
  ListItem,
  Review,
  Settings,
  StudyPlanBlock,
  Task,
  Transaction,
} from '../types';

export type TombstoneKind =
  | 'task'
  | 'goal'
  | 'habit'
  | 'journal'
  | 'review'
  | 'listItem'
  | 'studyPlan'
  | 'transaction'
  | 'habitLog'
  | 'budgetCategory';

export const TOMBSTONE_TTL_DAYS = 90;
const TOMBSTONE_TTL_MS = TOMBSTONE_TTL_DAYS * 24 * 60 * 60 * 1000;

export function tombstoneKey(kind: TombstoneKind, id: string): string {
  return `${kind}:${id}`;
}

function parseTimestampMs(iso: string | undefined): number | null {
  if (typeof iso !== 'string' || iso.trim().length === 0) {
    return null;
  }
  const ms = Date.parse(iso);
  return Number.isFinite(ms) ? ms : null;
}

function pickByUpdatedAt<T extends { updatedAt?: string }>(
  localItem: T,
  cloudItem: T,
  fallback: (localItem: T, cloudItem: T) => T
): T {
  const localMs = parseTimestampMs(localItem.updatedAt);
  const cloudMs = parseTimestampMs(cloudItem.updatedAt);

  if (localMs !== null && cloudMs !== null) {
    if (localMs > cloudMs) {
      return localItem;
    }
    if (cloudMs > localMs) {
      return cloudItem;
    }
  }

  return fallback(localItem, cloudItem);
}

function mergeTombstones(
  localDeleted: Record<string, string> | undefined,
  cloudDeleted: Record<string, string> | undefined,
  nowIso: string
): Record<string, string> | undefined {
  const combined: Record<string, string> = {};

  const insert = (source: Record<string, string> | undefined) => {
    if (!source) {
      return;
    }
    for (const [key, ts] of Object.entries(source)) {
      if (!key || typeof ts !== 'string' || ts.trim().length === 0) {
        continue;
      }
      const existing = combined[key];
      if (!existing) {
        combined[key] = ts;
        continue;
      }
      const existingMs = parseTimestampMs(existing);
      const nextMs = parseTimestampMs(ts);
      if (existingMs !== null && nextMs !== null) {
        if (nextMs > existingMs) {
          combined[key] = ts;
        }
      } else if (ts > existing) {
        combined[key] = ts;
      }
    }
  };

  insert(cloudDeleted);
  insert(localDeleted);

  const nowMs = parseTimestampMs(nowIso);
  const pruned: Record<string, string> = {};
  let count = 0;

  for (const [key, ts] of Object.entries(combined)) {
    const tsMs = parseTimestampMs(ts);
    if (nowMs !== null && tsMs !== null && nowMs - tsMs > TOMBSTONE_TTL_MS) {
      continue;
    }
    pruned[key] = ts;
    count += 1;
  }

  return count > 0 ? pruned : undefined;
}

function isDeletedByTombstone(
  updatedAt: string | undefined,
  tombstoneAt: string | undefined
): boolean {
  if (!tombstoneAt) {
    return false;
  }
  const tombMs = parseTimestampMs(tombstoneAt);
  if (tombMs === null) {
    return false;
  }
  const recordMs = parseTimestampMs(updatedAt);
  if (recordMs === null) {
    return true;
  }
  return tombMs > recordMs;
}

function mergeByKey<T>(
  localItems: T[],
  cloudItems: T[],
  getKey: (item: T) => string,
  pickConflict: (localItem: T, cloudItem: T) => T
): T[] {
  const map = new Map<string, T>();
  const order: string[] = [];

  for (const item of cloudItems) {
    const key = getKey(item);
    if (!map.has(key)) {
      order.push(key);
    }
    map.set(key, item);
  }

  for (const item of localItems) {
    const key = getKey(item);
    const existing = map.get(key);
    if (!existing) {
      order.push(key);
      map.set(key, item);
    } else {
      map.set(key, pickConflict(item, existing));
    }
  }

  return order.map((key) => map.get(key)!);
}

function pickTaskFallback(localTask: Task, cloudTask: Task): Task {
  const localDone = localTask.lastDoneDate ?? '';
  const cloudDone = cloudTask.lastDoneDate ?? '';
  if (localDone > cloudDone) {
    return localTask;
  }
  return cloudTask;
}

function pickGoalFallback(localGoal: Goal, cloudGoal: Goal): Goal {
  if (localGoal.current > cloudGoal.current) {
    return localGoal;
  }
  if (cloudGoal.current > localGoal.current) {
    return cloudGoal;
  }
  const localDate = localGoal.lastProgressDate ?? '';
  const cloudDate = cloudGoal.lastProgressDate ?? '';
  if (localDate > cloudDate) {
    return localGoal;
  }
  return cloudGoal;
}

function pickCloudFallback<T>(_localItem: T, cloudItem: T): T {
  return cloudItem;
}

function mergeStringArray(localList: string[], cloudList: string[]): string[] {
  const seen = new Set<string>();
  const merged: string[] = [];
  for (const item of [...cloudList, ...localList]) {
    if (!seen.has(item)) {
      seen.add(item);
      merged.push(item);
    }
  }
  return merged;
}

export function mergeDashboardData(
  local: DashboardData,
  cloud: DashboardData,
  savedAt: string = new Date().toISOString()
): DashboardData {
  const deleted = mergeTombstones(
    local.settings.deleted,
    cloud.settings.deleted,
    savedAt
  );

  const filterAlive = <T extends { updatedAt?: string }>(
    items: T[],
    kind: TombstoneKind,
    getId: (item: T) => string
  ): T[] => {
    if (!deleted) {
      return items;
    }
    return items.filter(
      (item) =>
        !isDeletedByTombstone(item.updatedAt, deleted[tombstoneKey(kind, getId(item))])
    );
  };

  const goals = filterAlive(
    mergeByKey<Goal>(
      local.goals,
      cloud.goals,
      (item) => item.id,
      (l, c) => pickByUpdatedAt(l, c, pickGoalFallback)
    ),
    'goal',
    (item) => item.id
  );

  const habits = filterAlive(
    mergeByKey<Habit>(
      local.habits,
      cloud.habits,
      (item) => item.id,
      (l, c) => pickByUpdatedAt(l, c, pickCloudFallback)
    ),
    'habit',
    (item) => item.id
  );

  const habitLogs = mergeByKey<HabitLog>(
    local.habitLogs,
    cloud.habitLogs,
    (item) => `${item.date}::${item.habitId}`,
    pickCloudFallback
  ).filter((log) => {
    if (!deleted) {
      return true;
    }
    return !deleted[tombstoneKey('habitLog', `${log.date}::${log.habitId}`)];
  });

  const tasks = filterAlive(
    mergeByKey<Task>(
      local.tasks,
      cloud.tasks,
      (item) => item.id,
      (l, c) => pickByUpdatedAt(l, c, pickTaskFallback)
    ),
    'task',
    (item) => item.id
  );

  const studyPlan = filterAlive(
    mergeByKey<StudyPlanBlock>(
      local.studyPlan ?? [],
      cloud.studyPlan ?? [],
      (item) => item.id,
      (l, c) => pickByUpdatedAt(l, c, pickCloudFallback)
    ),
    'studyPlan',
    (item) => item.id
  );

  const transactions = filterAlive(
    mergeByKey<Transaction>(
      local.transactions,
      cloud.transactions,
      (item) => item.id,
      (l, c) => pickByUpdatedAt(l, c, pickCloudFallback)
    ),
    'transaction',
    (item) => item.id
  );

  const journal = filterAlive(
    mergeByKey<JournalEntry>(
      local.journal,
      cloud.journal,
      (item) => item.date,
      (l, c) => pickByUpdatedAt(l, c, pickCloudFallback)
    ),
    'journal',
    (item) => item.date
  ).sort((a, b) => b.date.localeCompare(a.date));

  const reviews = filterAlive(
    mergeByKey<Review>(
      local.reviews,
      cloud.reviews,
      (item) => item.weekStart,
      (l, c) => pickByUpdatedAt(l, c, pickCloudFallback)
    ),
    'review',
    (item) => item.weekStart
  ).sort((a, b) => b.weekStart.localeCompare(a.weekStart));

  const listItems = filterAlive(
    mergeByKey<ListItem>(
      local.listItems,
      cloud.listItems,
      (item) => item.id,
      (l, c) => pickByUpdatedAt(l, c, pickCloudFallback)
    ),
    'listItem',
    (item) => item.id
  );

  const keepStopStart = {
    keep: mergeStringArray(local.keepStopStart.keep, cloud.keepStopStart.keep),
    stop: mergeStringArray(local.keepStopStart.stop, cloud.keepStopStart.stop),
    start: mergeStringArray(
      local.keepStopStart.start,
      cloud.keepStopStart.start
    ),
  };

  const cloudSettings = stripRecoveryBackup(cloud).settings;
  const filteredBudgetCategories = cloudSettings.budgetCategories
    ? cloudSettings.budgetCategories.filter(
        (cat) => !deleted?.[tombstoneKey('budgetCategory', cat.id)]
      )
    : undefined;

  const settings: Settings = {
    ...cloudSettings,
    ...(filteredBudgetCategories
      ? { budgetCategories: filteredBudgetCategories }
      : {}),
    lang: local.settings.lang,
    theme: local.settings.theme,
    ...(deleted ? { deleted } : {}),
    lastRecoveryBackup: {
      savedAt,
      data: stripRecoveryBackup(local),
    },
  };
  if (!deleted) {
    delete settings.deleted;
  }

  return {
    version: 1,
    goals,
    habits,
    habitLogs,
    tasks,
    studyPlan,
    transactions,
    journal,
    reviews,
    listItems,
    keepStopStart,
    settings,
  };
}
