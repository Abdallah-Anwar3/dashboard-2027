import { stripRecoveryBackup } from '../storage';
import type {
  DashboardData,
  Goal,
  HabitLog,
  JournalEntry,
  Review,
  Settings,
  Task,
} from '../types';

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

function pickTask(localTask: Task, cloudTask: Task): Task {
  const localDone = localTask.lastDoneDate ?? '';
  const cloudDone = cloudTask.lastDoneDate ?? '';
  if (localDone > cloudDone) {
    return localTask;
  }
  return cloudTask;
}

function pickGoal(localGoal: Goal, cloudGoal: Goal): Goal {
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
  const goals = mergeByKey(
    local.goals,
    cloud.goals,
    (item) => item.id,
    pickGoal
  );

  const habits = mergeByKey(
    local.habits,
    cloud.habits,
    (item) => item.id,
    (_localItem, cloudItem) => cloudItem
  );

  const habitLogs = mergeByKey<HabitLog>(
    local.habitLogs,
    cloud.habitLogs,
    (item) => `${item.date}::${item.habitId}`,
    (_localItem, cloudItem) => cloudItem
  );

  const tasks = mergeByKey(
    local.tasks,
    cloud.tasks,
    (item) => item.id,
    pickTask
  );

  const studyPlan = mergeByKey(
    local.studyPlan ?? [],
    cloud.studyPlan ?? [],
    (item) => item.id,
    (_localItem, cloudItem) => cloudItem
  );

  const transactions = mergeByKey(
    local.transactions,
    cloud.transactions,
    (item) => item.id,
    (_localItem, cloudItem) => cloudItem
  );

  const journal = mergeByKey<JournalEntry>(
    local.journal,
    cloud.journal,
    (item) => item.date,
    (_localItem, cloudItem) => cloudItem
  ).sort((a, b) => b.date.localeCompare(a.date));

  const reviews = mergeByKey<Review>(
    local.reviews,
    cloud.reviews,
    (item) => item.weekStart,
    (_localItem, cloudItem) => cloudItem
  ).sort((a, b) => b.weekStart.localeCompare(a.weekStart));

  const listItems = mergeByKey(
    local.listItems,
    cloud.listItems,
    (item) => item.id,
    (_localItem, cloudItem) => cloudItem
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
  const settings: Settings = {
    ...cloudSettings,
    lang: local.settings.lang,
    theme: local.settings.theme,
    lastRecoveryBackup: {
      savedAt,
      data: stripRecoveryBackup(local),
    },
  };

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
