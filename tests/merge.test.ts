import test from 'node:test';
import assert from 'node:assert/strict';
import { createInitialData, validateDashboardData } from '../src/storage.ts';
import { mergeDashboardData } from '../src/utils/merge.ts';
import {
  countTasksCompletedToday,
  getCompletedTasks,
  getOpenTasksWithoutDueDate,
  getTasksDueToday,
  searchDashboard,
} from '../src/utils/metrics.ts';
import type { DashboardData, Task } from '../src/types.ts';

function makeBase(overrides: Partial<DashboardData> = {}): DashboardData {
  return {
    ...createInitialData(),
    ...overrides,
  };
}

test('mergeDashboardData keeps all local-only and cloud-only records with zero loss', () => {
  const local = makeBase({
    goals: [
      {
        id: 'g-local',
        title: 'Local goal',
        category: 'Study',
        target: 10,
        current: 3,
        unit: 'books',
        nextStep: 'Read ch 4',
      },
    ],
    habits: [
      { id: 'h-local', name: 'Walk', color: '#10b981', cadence: 'daily' },
    ],
    habitLogs: [{ date: '2026-12-23', habitId: 'h-local' }],
    tasks: [
      { id: 't-local', title: 'Local task', recurrence: 'once', dueDate: '2026-12-25' },
    ],
    studyPlan: [
      {
        id: 's-local',
        subject: 'Stats',
        startDate: '2026-12-24',
        endDate: '2026-12-26',
        examDate: '2026-12-27',
        examStartTime: '09:00',
      },
    ],
    transactions: [
      {
        id: 'tx-local',
        date: '2026-12-24',
        amount: 120,
        type: 'expense',
        category: 'Food',
      },
    ],
    journal: [{ date: '2026-12-23', mood: 4, text: 'Local note' }],
    reviews: [
      { weekStart: '2026-12-18', moved: 'A', stalled: 'B', next: 'C' },
    ],
    listItems: [{ id: 'l-local', list: 'books', title: 'Dune', done: false }],
    keepStopStart: { keep: ['Sleep early'], stop: ['Scrolling'], start: ['Running'] },
  });

  const cloud = makeBase({
    goals: [
      {
        id: 'g-cloud',
        title: 'Cloud goal',
        category: 'Health',
        target: 20,
        current: 5,
        unit: 'runs',
        nextStep: 'Run 5k',
      },
    ],
    habits: [
      { id: 'h-cloud', name: 'Read', color: '#3b82f6', cadence: 'weekly', targetPerWeek: 3 },
    ],
    habitLogs: [{ date: '2026-12-24', habitId: 'h-cloud' }],
    tasks: [{ id: 't-cloud', title: 'Cloud task', recurrence: 'daily' }],
    studyPlan: [
      {
        id: 's-cloud',
        subject: 'Physics',
        startDate: '2026-12-28',
        endDate: '2026-12-30',
        examDate: '2026-12-31',
      },
    ],
    transactions: [
      {
        id: 'tx-cloud',
        date: '2026-12-24',
        amount: 2000,
        type: 'income',
        category: 'Work',
      },
    ],
    journal: [{ date: '2026-12-24', mood: 5, text: 'Cloud note' }],
    reviews: [
      { weekStart: '2026-12-25', moved: 'X', stalled: 'Y', next: 'Z' },
    ],
    listItems: [{ id: 'l-cloud', list: 'movies', title: 'Arrival', done: true }],
    keepStopStart: { keep: ['Hydrate'], stop: ['Late coffee'], start: ['Journal'] },
  });

  const merged = mergeDashboardData(local, cloud, '2026-12-24T04:00:00.000Z');

  assert.deepEqual(
    merged.goals.map((g) => g.id).sort(),
    ['g-cloud', 'g-local']
  );
  assert.deepEqual(
    merged.habits.map((h) => h.id).sort(),
    ['h-cloud', 'h-local']
  );
  assert.equal(merged.habitLogs.length, 2);
  assert.deepEqual(
    merged.tasks.map((t) => t.id).sort(),
    ['t-cloud', 't-local']
  );
  assert.deepEqual(
    (merged.studyPlan ?? []).map((s) => s.id).sort(),
    ['s-cloud', 's-local']
  );
  assert.deepEqual(
    merged.transactions.map((tx) => tx.id).sort(),
    ['tx-cloud', 'tx-local']
  );
  assert.deepEqual(
    merged.journal.map((j) => j.date),
    ['2026-12-24', '2026-12-23']
  );
  assert.deepEqual(
    merged.reviews.map((r) => r.weekStart),
    ['2026-12-25', '2026-12-18']
  );
  assert.deepEqual(
    merged.listItems.map((i) => i.id).sort(),
    ['l-cloud', 'l-local']
  );
  assert.deepEqual(merged.keepStopStart.keep, ['Hydrate', 'Sleep early']);
  assert.deepEqual(merged.keepStopStart.stop, ['Late coffee', 'Scrolling']);
  assert.deepEqual(merged.keepStopStart.start, ['Journal', 'Running']);
});

test('mergeDashboardData resolves same-id conflicts deterministically', () => {
  const local = makeBase({
    tasks: [
      {
        id: 't-local-newer',
        title: 'Local newer title',
        recurrence: 'daily',
        lastDoneDate: '2026-12-24',
      },
      {
        id: 't-cloud-newer',
        title: 'Local older title',
        recurrence: 'daily',
        lastDoneDate: '2026-12-22',
      },
      {
        id: 't-equal-done',
        title: 'Local tie title',
        recurrence: 'once',
        lastDoneDate: '2026-12-24',
      },
    ],
    goals: [
      {
        id: 'g-local-higher',
        title: 'Local higher',
        category: 'Study',
        target: 10,
        current: 8,
        unit: 'ch',
        nextStep: 'ch 9',
        lastProgressDate: '2026-12-20',
      },
      {
        id: 'g-cloud-higher',
        title: 'Local lower',
        category: 'Study',
        target: 10,
        current: 4,
        unit: 'ch',
        nextStep: 'ch 5',
        lastProgressDate: '2026-12-24',
      },
      {
        id: 'g-tie-local-later',
        title: 'Local tie later',
        category: 'Study',
        target: 10,
        current: 5,
        unit: 'ch',
        nextStep: 'ch 6',
        lastProgressDate: '2026-12-24',
      },
    ],
    habits: [
      { id: 'h-same', name: 'Local habit', color: '#111111', cadence: 'daily' },
    ],
    transactions: [
      {
        id: 'tx-same',
        date: '2026-12-24',
        amount: 100,
        type: 'expense',
        category: 'Local cat',
      },
    ],
    journal: [{ date: '2026-12-24', mood: 2, text: 'Local journal' }],
    listItems: [{ id: 'l-same', list: 'books', title: 'Local book', done: false }],
  });

  const cloud = makeBase({
    tasks: [
      {
        id: 't-local-newer',
        title: 'Cloud older title',
        recurrence: 'daily',
        lastDoneDate: '2026-12-23',
      },
      {
        id: 't-cloud-newer',
        title: 'Cloud newer title',
        recurrence: 'daily',
        lastDoneDate: '2026-12-24',
      },
      {
        id: 't-equal-done',
        title: 'Cloud tie title',
        recurrence: 'once',
        lastDoneDate: '2026-12-24',
      },
    ],
    goals: [
      {
        id: 'g-local-higher',
        title: 'Cloud lower',
        category: 'Study',
        target: 10,
        current: 6,
        unit: 'ch',
        nextStep: 'ch 7',
        lastProgressDate: '2026-12-24',
      },
      {
        id: 'g-cloud-higher',
        title: 'Cloud higher',
        category: 'Study',
        target: 10,
        current: 9,
        unit: 'ch',
        nextStep: 'ch 10',
        lastProgressDate: '2026-12-21',
      },
      {
        id: 'g-tie-local-later',
        title: 'Cloud tie older',
        category: 'Study',
        target: 10,
        current: 5,
        unit: 'ch',
        nextStep: 'ch 6',
        lastProgressDate: '2026-12-22',
      },
    ],
    habits: [
      { id: 'h-same', name: 'Cloud habit', color: '#222222', cadence: 'weekly' },
    ],
    transactions: [
      {
        id: 'tx-same',
        date: '2026-12-24',
        amount: 250,
        type: 'expense',
        category: 'Cloud cat',
      },
    ],
    journal: [{ date: '2026-12-24', mood: 5, text: 'Cloud journal' }],
    listItems: [{ id: 'l-same', list: 'books', title: 'Cloud book', done: true }],
  });

  const merged = mergeDashboardData(local, cloud, '2026-12-24T04:10:00.000Z');

  const taskById = new Map(merged.tasks.map((t) => [t.id, t]));
  assert.equal(taskById.get('t-local-newer')?.title, 'Local newer title');
  assert.equal(taskById.get('t-cloud-newer')?.title, 'Cloud newer title');
  assert.equal(taskById.get('t-equal-done')?.title, 'Cloud tie title');

  const goalById = new Map(merged.goals.map((g) => [g.id, g]));
  assert.equal(goalById.get('g-local-higher')?.current, 8);
  assert.equal(goalById.get('g-cloud-higher')?.current, 9);
  assert.equal(goalById.get('g-tie-local-later')?.title, 'Local tie later');

  assert.equal(merged.habits[0].name, 'Cloud habit');
  assert.equal(merged.transactions[0].amount, 250);
  assert.equal(merged.journal[0].text, 'Cloud journal');
  assert.equal(merged.listItems[0].title, 'Cloud book');
});

test('mergeDashboardData keeps local lang/theme, uses cloud for other settings, and stores single-slot lastRecoveryBackup', () => {
  const olderBackup = makeBase();
  const local = makeBase({
    tasks: [{ id: 't1', title: 'Keep me', recurrence: 'once' }],
    settings: {
      lang: 'en',
      theme: 'light',
      reminderTime: '07:00',
      monthlyBudget: 1000,
      budgetCategories: [{ id: 'c1', label: 'LocalCat', amount: 100 }],
      lastRecoveryBackup: {
        savedAt: '2026-12-01T00:00:00.000Z',
        data: olderBackup,
      },
    },
  });

  const cloud = makeBase({
    settings: {
      lang: 'ar',
      theme: 'dark',
      reminderTime: '20:30',
      monthlyBudget: 5000,
      budgetCategories: [{ id: 'c2', label: 'CloudCat', amount: 500 }],
      examNotified: { exam1_2_2026: '2026-12-24' },
    },
  });

  const merged = mergeDashboardData(local, cloud, '2026-12-24T05:00:00.000Z');

  assert.equal(merged.settings.lang, 'en');
  assert.equal(merged.settings.theme, 'light');
  assert.equal(merged.settings.reminderTime, '20:30');
  assert.equal(merged.settings.monthlyBudget, 5000);
  assert.deepEqual(merged.settings.budgetCategories, [
    { id: 'c2', label: 'CloudCat', amount: 500 },
  ]);
  assert.deepEqual(merged.settings.examNotified, {
    exam1_2_2026: '2026-12-24',
  });
  assert.ok(merged.settings.lastRecoveryBackup);
  assert.equal(
    merged.settings.lastRecoveryBackup.savedAt,
    '2026-12-24T05:00:00.000Z'
  );
  assert.equal(merged.settings.lastRecoveryBackup.data.tasks[0].id, 't1');
  assert.equal(
    merged.settings.lastRecoveryBackup.data.settings.lastRecoveryBackup,
    undefined
  );

  const validated = validateDashboardData(JSON.parse(JSON.stringify(merged)));
  assert.ok(validated);
  assert.equal(
    validated.settings.lastRecoveryBackup?.savedAt,
    '2026-12-24T05:00:00.000Z'
  );
  assert.equal(
    validated.settings.lastRecoveryBackup?.data.settings.lastRecoveryBackup,
    undefined
  );
});

test('completed tasks counter drops by one on delete and uncomplete moves task back to open list', () => {
  const today = '2026-12-24';
  const tasks: Task[] = [
    {
      id: 'dup-1',
      title: 'مراجعة المحاضرة',
      recurrence: 'once',
      dueDate: today,
      lastDoneDate: today,
    },
    {
      id: 'dup-2',
      title: 'مراجعة المحاضرة',
      recurrence: 'once',
      dueDate: today,
      lastDoneDate: today,
    },
    {
      id: 'open-undated',
      title: 'قراءة فصل',
      recurrence: 'once',
      lastDoneDate: today,
    },
  ];

  // 3 unique completed tasks today (including two with identical title)
  assert.equal(countTasksCompletedToday(tasks, today), 3);
  assert.equal(getCompletedTasks(tasks, today).length, 3);

  // Deleting one of the two duplicate completed tasks drops counter by exactly 1
  const afterDelete = tasks.filter((task) => task.id !== 'dup-1');
  assert.equal(countTasksCompletedToday(afterDelete, today), 2);
  assert.equal(getCompletedTasks(afterDelete, today).length, 2);

  // Uncompleting 'open-undated' drops counter by 1 and moves it back to open undated tasks
  const afterUncomplete = afterDelete.map((task) => {
    if (task.id !== 'open-undated') {
      return task;
    }
    const next = { ...task };
    delete next.lastDoneDate;
    return next;
  });
  assert.equal(countTasksCompletedToday(afterUncomplete, today), 1);
  assert.equal(getCompletedTasks(afterUncomplete, today).length, 1);
  assert.deepEqual(
    getOpenTasksWithoutDueDate(afterUncomplete, today).map((t) => t.id),
    ['open-undated']
  );

  // Uncompleting 'dup-2' moves it back to due tasks open list
  const afterUncompleteDue = afterUncomplete.map((task) => {
    if (task.id !== 'dup-2') {
      return task;
    }
    const next = { ...task };
    delete next.lastDoneDate;
    return next;
  });
  assert.equal(countTasksCompletedToday(afterUncompleteDue, today), 0);
  assert.deepEqual(
    getTasksDueToday(afterUncompleteDue, today).map((t) => t.id),
    ['dup-2']
  );

  // Search includes completed tasks with taskDone: true
  const data = makeBase({ tasks: afterDelete });
  const results = searchDashboard(data, 'مراجعة', today);
  assert.equal(results.length, 1);
  assert.equal(results[0].key, 'tasks');
  assert.equal(results[0].items[0].id, 'dup-2');
  assert.equal(results[0].items[0].taskDone, true);
});

test('newer local edit beats older cloud copy across all entity types', () => {
  const older = '2026-12-24T08:00:00.000Z';
  const newer = '2026-12-24T12:00:00.000Z';

  const local = makeBase({
    tasks: [
      {
        id: 't1',
        title: 'Updated locally (incomplete)',
        recurrence: 'once',
        dueDate: '2026-12-26',
        updatedAt: newer,
      },
    ],
    goals: [
      {
        id: 'g1',
        title: 'Local revised goal',
        category: 'Study',
        target: 10,
        current: 2,
        unit: 'chapters',
        nextStep: 'Ch 3',
        updatedAt: newer,
      },
    ],
    habits: [
      {
        id: 'h1',
        name: 'Local renamed habit',
        color: '#10b981',
        cadence: 'daily',
        updatedAt: newer,
      },
    ],
    transactions: [
      {
        id: 'tx1',
        date: '2026-12-24',
        amount: 450,
        type: 'expense',
        category: 'Groceries',
        updatedAt: newer,
      },
    ],
    journal: [
      {
        date: '2026-12-24',
        mood: 5,
        text: 'Local newer reflection',
        updatedAt: newer,
      },
    ],
    reviews: [
      {
        weekStart: '2026-12-18',
        moved: 'Local newer moved',
        stalled: '',
        next: 'Local next',
        updatedAt: newer,
      },
    ],
    listItems: [
      {
        id: 'l1',
        list: 'books',
        title: 'Local renamed book',
        done: true,
        updatedAt: newer,
      },
    ],
    studyPlan: [
      {
        id: 'sp1',
        subject: 'Local updated exam',
        startDate: '2026-12-24',
        endDate: '2026-12-26',
        examDate: '2026-12-27',
        examStartTime: '10:00',
        updatedAt: newer,
      },
    ],
  });

  const cloud = makeBase({
    tasks: [
      {
        id: 't1',
        title: 'Older cloud title',
        recurrence: 'once',
        dueDate: '2026-12-26',
        updatedAt: older,
      },
    ],
    goals: [
      {
        id: 'g1',
        title: 'Cloud older goal',
        category: 'Study',
        target: 10,
        current: 5,
        unit: 'chapters',
        nextStep: 'Ch 6',
        updatedAt: older,
      },
    ],
    habits: [
      {
        id: 'h1',
        name: 'Cloud older habit',
        color: '#222222',
        cadence: 'daily',
        updatedAt: older,
      },
    ],
    transactions: [
      {
        id: 'tx1',
        date: '2026-12-24',
        amount: 100,
        type: 'expense',
        category: 'Food',
        updatedAt: older,
      },
    ],
    journal: [
      {
        date: '2026-12-24',
        mood: 3,
        text: 'Cloud older reflection',
        updatedAt: older,
      },
    ],
    reviews: [
      {
        weekStart: '2026-12-18',
        moved: 'Cloud older moved',
        stalled: '',
        next: 'Cloud next',
        updatedAt: older,
      },
    ],
    listItems: [
      {
        id: 'l1',
        list: 'books',
        title: 'Cloud older book',
        done: false,
        updatedAt: older,
      },
    ],
    studyPlan: [
      {
        id: 'sp1',
        subject: 'Cloud older exam',
        startDate: '2026-12-24',
        endDate: '2026-12-26',
        examDate: '2026-12-27',
        updatedAt: older,
      },
    ],
  });

  const merged = mergeDashboardData(local, cloud, '2026-12-24T13:00:00.000Z');

  assert.equal(merged.tasks[0].title, 'Updated locally (incomplete)');
  assert.equal(merged.goals[0].title, 'Local revised goal');
  assert.equal(merged.goals[0].current, 2);
  assert.equal(merged.habits[0].name, 'Local renamed habit');
  assert.equal(merged.transactions[0].amount, 450);
  assert.equal(merged.journal[0].text, 'Local newer reflection');
  assert.equal(merged.reviews[0].moved, 'Local newer moved');
  assert.equal(merged.listItems[0].title, 'Local renamed book');
  assert.equal(merged.studyPlan?.[0].subject, 'Local updated exam');

  // Validation preserves updatedAt across all rebuilt entities
  const validated = validateDashboardData(JSON.parse(JSON.stringify(merged)));
  assert.ok(validated);
  assert.equal(validated.tasks[0].updatedAt, newer);
  assert.equal(validated.transactions[0].updatedAt, newer);
  assert.equal(validated.studyPlan?.[0].updatedAt, newer);
  assert.equal(validated.reviews[0].updatedAt, newer);
});

test('uncompleting a task on one device survives a merge against an older completed copy', () => {
  const local = makeBase({
    tasks: [
      {
        id: 't-uncomplete',
        title: 'Finish report',
        recurrence: 'once',
        dueDate: '2026-12-24',
        updatedAt: '2026-12-24T11:30:00.000Z',
      },
    ],
  });

  const cloud = makeBase({
    tasks: [
      {
        id: 't-uncomplete',
        title: 'Finish report',
        recurrence: 'once',
        dueDate: '2026-12-24',
        lastDoneDate: '2026-12-24',
        updatedAt: '2026-12-24T09:00:00.000Z',
      },
    ],
  });

  const merged = mergeDashboardData(local, cloud, '2026-12-24T12:00:00.000Z');
  assert.equal(merged.tasks.length, 1);
  assert.equal(merged.tasks[0].lastDoneDate, undefined);
  assert.equal(merged.tasks[0].updatedAt, '2026-12-24T11:30:00.000Z');
});

test('deleted record does not come back and tombstones older than 90 days are pruned', () => {
  const local = makeBase({
    tasks: [],
    transactions: [],
    settings: {
      ...createInitialData().settings,
      deleted: {
        'task:t-deleted': '2026-12-24T10:00:00.000Z',
        'transaction:tx-legacy': '2026-12-24T10:00:00.000Z',
        'task:t-ancient': '2026-08-01T00:00:00.000Z',
      },
    },
  });

  const cloud = makeBase({
    tasks: [
      {
        id: 't-deleted',
        title: 'Deleted on local',
        recurrence: 'once',
        updatedAt: '2026-12-24T08:00:00.000Z',
      },
      {
        id: 't-keep',
        title: 'Still alive',
        recurrence: 'daily',
        updatedAt: '2026-12-24T08:00:00.000Z',
      },
    ],
    transactions: [
      {
        id: 'tx-legacy',
        date: '2026-12-20',
        amount: 50,
        type: 'expense',
        category: 'Coffee',
      },
    ],
  });

  const merged = mergeDashboardData(local, cloud, '2026-12-24T12:00:00.000Z');

  assert.deepEqual(
    merged.tasks.map((t) => t.id),
    ['t-keep']
  );
  assert.deepEqual(merged.transactions, []);
  assert.equal(
    merged.settings.deleted?.['task:t-deleted'],
    '2026-12-24T10:00:00.000Z'
  );
  assert.equal(
    merged.settings.deleted?.['transaction:tx-legacy'],
    '2026-12-24T10:00:00.000Z'
  );
  // > 90 days old tombstone pruned
  assert.equal(merged.settings.deleted?.['task:t-ancient'], undefined);

  // Tombstones and lastRecoveryBackup survive validation round-trip
  const validated = validateDashboardData(JSON.parse(JSON.stringify(merged)));
  assert.ok(validated);
  assert.equal(
    validated.settings.deleted?.['task:t-deleted'],
    '2026-12-24T10:00:00.000Z'
  );
  assert.ok(validated.settings.lastRecoveryBackup);
});

test('record edited after its tombstone comes back after merge', () => {
  const local = makeBase({
    tasks: [
      {
        id: 't-revived',
        title: 'Edited after deletion',
        recurrence: 'once',
        updatedAt: '2026-12-24T12:00:00.000Z',
      },
    ],
    journal: [
      {
        date: '2026-12-24',
        mood: 4,
        text: 'Rewritten journal entry',
        updatedAt: '2026-12-24T12:30:00.000Z',
      },
    ],
  });

  const cloud = makeBase({
    tasks: [],
    journal: [],
    settings: {
      ...createInitialData().settings,
      deleted: {
        'task:t-revived': '2026-12-24T10:00:00.000Z',
        'journal:2026-12-24': '2026-12-24T11:00:00.000Z',
      },
    },
  });

  const merged = mergeDashboardData(local, cloud, '2026-12-24T13:00:00.000Z');
  assert.equal(merged.tasks.length, 1);
  assert.equal(merged.tasks[0].id, 't-revived');
  assert.equal(merged.tasks[0].title, 'Edited after deletion');
  assert.equal(merged.journal.length, 1);
  assert.equal(merged.journal[0].text, 'Rewritten journal entry');
});
