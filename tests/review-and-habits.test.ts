import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyHabitLog,
  computeWeeklyReviewSummary,
  formatReviewMarkdown,
} from '../src/utils/metrics.ts';
import type { Goal, Habit, HabitLog, Review, Transaction } from '../src/types.ts';

test('computeWeeklyReviewSummary computes weekly expenses and saved within week bounds and formats markdown', () => {
  const weekStart = '2027-01-01'; // Friday
  const weekEnd = '2027-01-07'; // Thursday

  const transactions: Transaction[] = [
    { id: 't1', date: '2026-12-31', amount: 900, type: 'expense', category: 'Before' },
    { id: 't2', date: '2027-01-01', amount: 400, type: 'expense', category: 'Food' },
    { id: 't3', date: '2027-01-04', amount: 250, type: 'expense', category: 'Transport' },
    { id: 't4', date: '2027-01-05', amount: 1500, type: 'saving', category: 'Reserve' },
    { id: 't5', date: '2027-01-06', amount: 5000, type: 'income', category: 'Salary' },
    { id: 't6', date: '2027-01-07', amount: 500, type: 'saving', category: 'Gold' },
    { id: 't7', date: '2027-01-08', amount: 300, type: 'saving', category: 'After' },
  ];

  const summary = computeWeeklyReviewSummary(
    [],
    [],
    [],
    [],
    weekStart,
    weekEnd,
    transactions
  );

  assert.equal(summary.expenses, 650);
  assert.equal(summary.saved, 2000);

  const review: Review = {
    weekStart,
    moved: 'Progress',
    stalled: 'None',
    next: 'Keep going',
  };

  const md = formatReviewMarkdown(review, weekEnd, summary, 'en', {
    title: 'Review',
    habitsMetric: 'Habits completed',
    tasksMetric: 'Tasks done',
    movedGoals: 'Goals that moved',
    expensesMetric: 'Week expenses',
    savedMetric: 'Week saved',
    moved: 'What moved forward?',
    stalled: 'What stalled?',
    next: 'First priority next week',
    emptyDash: '—',
  });

  assert.match(md, /\*\*Week expenses:\*\* 650/);
  assert.match(md, /\*\*Week saved:\*\* 2,000/);
});

test('logging a habit linked to a goal advances current and sets lastProgressDate', () => {
  const habits: Habit[] = [
    { id: 'h1', name: 'Read 20 pages', color: '#10b981', cadence: 'daily', goalId: 'g1' },
    { id: 'h2', name: 'Stretch', color: '#3b82f6', cadence: 'daily' },
  ];
  const goals: Goal[] = [
    {
      id: 'g1',
      title: 'Read 12 books',
      category: 'Learning',
      target: 12,
      current: 2,
      unit: 'sessions',
      nextStep: 'Chapter 3',
    },
  ];

  const res = applyHabitLog(habits, [], goals, 'h1', '2027-02-10', 'log');
  assert.equal(res.added, true);
  assert.equal(res.removed, false);
  assert.equal(res.habitLogs.length, 1);
  assert.equal(res.goals[0].current, 3);
  assert.equal(res.goals[0].lastProgressDate, '2027-02-10');

  // Unlinked habit does not change any goal
  const resUnlinked = applyHabitLog(
    habits,
    res.habitLogs,
    res.goals,
    'h2',
    '2027-02-10',
    'log'
  );
  assert.equal(resUnlinked.added, true);
  assert.equal(resUnlinked.goals[0].current, 3);
});

test('unlogging a linked habit reverts goal current and lastProgressDate', () => {
  const habits: Habit[] = [
    { id: 'h1', name: 'Workout', color: '#10b981', cadence: 'daily', goalId: 'g1' },
  ];
  const initialGoals: Goal[] = [
    {
      id: 'g1',
      title: '100 workouts',
      category: 'Health',
      target: 100,
      current: 0,
      unit: 'sessions',
      nextStep: 'Go to gym',
    },
  ];

  // Log day 1 and day 2
  const day1 = applyHabitLog(habits, [], initialGoals, 'h1', '2027-02-10', 'log');
  assert.equal(day1.goals[0].current, 1);
  assert.equal(day1.goals[0].lastProgressDate, '2027-02-10');

  const day2 = applyHabitLog(
    habits,
    day1.habitLogs,
    day1.goals,
    'h1',
    '2027-02-11',
    'log'
  );
  assert.equal(day2.goals[0].current, 2);
  assert.equal(day2.goals[0].lastProgressDate, '2027-02-11');

  // Unlog day 2 -> reverts current to 1 and lastProgressDate to day 1
  const revertedDay2 = applyHabitLog(
    habits,
    day2.habitLogs,
    day2.goals,
    'h1',
    '2027-02-11',
    'unlog'
  );
  assert.equal(revertedDay2.removed, true);
  assert.equal(revertedDay2.habitLogs.length, 1);
  assert.equal(revertedDay2.goals[0].current, 1);
  assert.equal(revertedDay2.goals[0].lastProgressDate, '2027-02-10');

  // Toggle day 1 off -> reverts current to 0 and clears lastProgressDate
  const revertedDay1 = applyHabitLog(
    habits,
    revertedDay2.habitLogs,
    revertedDay2.goals,
    'h1',
    '2027-02-10',
    'toggle'
  );
  assert.equal(revertedDay1.removed, true);
  assert.equal(revertedDay1.habitLogs.length, 0);
  assert.equal(revertedDay1.goals[0].current, 0);
  assert.equal(revertedDay1.goals[0].lastProgressDate, undefined);
});

test('double logging the same habit on the same date is idempotent and never double counts', () => {
  const habits: Habit[] = [
    { id: 'h1', name: 'Practice', color: '#10b981', cadence: 'daily', goalId: 'g1' },
  ];
  const goals: Goal[] = [
    {
      id: 'g1',
      title: 'Practice 50 times',
      category: 'Skill',
      target: 50,
      current: 5,
      unit: 'days',
      nextStep: 'Daily drill',
    },
  ];

  const first = applyHabitLog(habits, [], goals, 'h1', '2027-03-01', 'log');
  assert.equal(first.added, true);
  assert.equal(first.habitLogs.length, 1);
  assert.equal(first.goals[0].current, 6);

  // Second explicit log on the exact same date is a complete no-op
  const second = applyHabitLog(
    habits,
    first.habitLogs,
    first.goals,
    'h1',
    '2027-03-01',
    'log'
  );
  assert.equal(second.added, false);
  assert.equal(second.removed, false);
  assert.equal(second.habitLogs.length, 1);
  assert.equal(second.goals[0].current, 6);
  assert.equal(second.goals[0].lastProgressDate, '2027-03-01');

  // Unlogging an absent date is also a no-op (never decrements below current)
  const logs: HabitLog[] = second.habitLogs;
  const absentUnlog = applyHabitLog(
    habits,
    logs,
    second.goals,
    'h1',
    '2027-03-02',
    'unlog'
  );
  assert.equal(absentUnlog.added, false);
  assert.equal(absentUnlog.removed, false);
  assert.equal(absentUnlog.goals[0].current, 6);
});
