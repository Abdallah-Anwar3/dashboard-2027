import test from 'node:test';
import assert from 'node:assert/strict';
import { createInitialData, validateDashboardData } from '../src/storage.ts';
import {
  computeBudgetCategorySpending,
  computeCategoryBreakdown,
  computeMonthFinancials,
  computeMonthlySaved,
  computeMonthlySeries,
  computeSavingsGoalProgress,
  computeTotalSaved,
} from '../src/utils/metrics.ts';
import type { BudgetCategory, Transaction } from '../src/types.ts';

test('computeMonthlySaved and computeTotalSaved count only saving transactions', () => {
  const transactions: Transaction[] = [
    { id: '1', date: '2027-01-05', amount: 5000, type: 'income', category: 'Salary' },
    { id: '2', date: '2027-01-10', amount: 1200, type: 'expense', category: 'Food' },
    { id: '3', date: '2027-01-15', amount: 800, type: 'saving', category: 'Savings' },
    { id: '4', date: '2027-01-25', amount: 400, type: 'saving', category: 'Gold' },
    { id: '5', date: '2027-02-05', amount: 1000, type: 'saving', category: 'Savings' },
    { id: '6', date: '2027-02-07', amount: 300, type: 'expense', category: 'Food' },
  ];

  assert.equal(computeMonthlySaved(transactions, '2027-01'), 1200);
  assert.equal(computeMonthlySaved(transactions, '2027-02'), 1000);
  assert.equal(computeMonthlySaved(transactions, '2027-03'), 0);
  assert.equal(computeTotalSaved(transactions), 2200);
});

test('saving transactions never appear in income, expenses, monthly chart, or category spending', () => {
  const transactions: Transaction[] = [
    { id: 'i1', date: '2027-03-01', amount: 10000, type: 'income', category: 'Work' },
    { id: 'e1', date: '2027-03-05', amount: 2500, type: 'expense', category: 'Groceries' },
    { id: 's1', date: '2027-03-10', amount: 3000, type: 'saving', category: 'Groceries' },
  ];

  const month = computeMonthFinancials(transactions, '2027-03');
  assert.equal(month.income, 10000);
  assert.equal(month.expense, 2500);
  assert.equal(month.saved, 3000);
  assert.equal(month.balance, 4500); // income - expense - saved

  const series = computeMonthlySeries(transactions, 'en', 2027);
  const march = series.find((item) => item.monthKey === '2027-03');
  assert.ok(march);
  assert.equal(march.income, 10000);
  assert.equal(march.expense, 2500);

  const breakdown = computeCategoryBreakdown(transactions, '2027-03');
  assert.equal(breakdown.length, 1);
  assert.equal(breakdown[0].category, 'Groceries');
  assert.equal(breakdown[0].amount, 2500);

  const categories: BudgetCategory[] = [
    { id: 'cat1', label: 'Groceries', amount: 4000 },
  ];
  const catSpending = computeBudgetCategorySpending(
    categories,
    transactions,
    '2027-03'
  );
  assert.equal(catSpending[0].spent, 2500);
  assert.equal(catSpending[0].remaining, 1500);
  assert.equal(catSpending[0].exceeded, false);

  // Adding another expense updates remaining immediately
  const withNewExpense: Transaction[] = [
    ...transactions,
    { id: 'e2', date: '2027-03-12', amount: 2000, type: 'expense', category: 'Groceries' },
  ];
  const updatedCatSpending = computeBudgetCategorySpending(
    categories,
    withNewExpense,
    '2027-03'
  );
  assert.equal(updatedCatSpending[0].spent, 4500);
  assert.equal(updatedCatSpending[0].remaining, -500);
  assert.equal(updatedCatSpending[0].exceeded, true);
});

test('computeSavingsGoalProgress computes monthly target, remaining, percent, and pace accurately', () => {
  const goal = { year: 2027, target: 12000 }; // monthlyTarget = 1000

  // Unset goal returns null
  assert.equal(computeSavingsGoalProgress([], undefined, '2027-04-15'), null);

  // Month 4 (April): expectedByNow = 4000 -> ahead by 500
  const aheadTxs: Transaction[] = [
    { id: 's1', date: '2027-01-10', amount: 2000, type: 'saving', category: 'Savings' },
    { id: 's2', date: '2027-04-02', amount: 2500, type: 'saving', category: 'Savings' },
    { id: 'e1', date: '2027-04-03', amount: 9000, type: 'expense', category: 'Rent' },
  ];
  const ahead = computeSavingsGoalProgress(aheadTxs, goal, '2027-04-15');
  assert.ok(ahead);
  assert.equal(ahead.monthlyTarget, 1000);
  assert.equal(ahead.totalSaved, 4500);
  assert.equal(ahead.remaining, 7500);
  assert.equal(ahead.percent, 38);
  assert.equal(ahead.elapsedMonths, 4);
  assert.equal(ahead.expectedByNow, 4000);
  assert.equal(ahead.paceDiff, 500);
  assert.equal(ahead.paceStatus, 'ahead');

  // Month 4 (April): expectedByNow = 4000 -> behind by 800
  const behindTxs: Transaction[] = [
    { id: 's1', date: '2027-02-01', amount: 3200, type: 'saving', category: 'Savings' },
  ];
  const behind = computeSavingsGoalProgress(behindTxs, goal, '2027-04-15');
  assert.ok(behind);
  assert.equal(behind.paceDiff, -800);
  assert.equal(behind.paceStatus, 'behind');

  // Exact on-track pace
  const onTrackTxs: Transaction[] = [
    { id: 's1', date: '2027-03-01', amount: 3000, type: 'saving', category: 'Savings' },
  ];
  const onTrack = computeSavingsGoalProgress(onTrackTxs, goal, '2027-03-20');
  assert.ok(onTrack);
  assert.equal(onTrack.paceDiff, 0);
  assert.equal(onTrack.paceStatus, 'on_track');

  // Before target year starts -> elapsedMonths = 0
  const beforeYear = computeSavingsGoalProgress(onTrackTxs, goal, '2026-12-24');
  assert.ok(beforeYear);
  assert.equal(beforeYear.elapsedMonths, 0);
  assert.equal(beforeYear.expectedByNow, 0);
  assert.equal(beforeYear.paceStatus, 'ahead');
});

test('empty initial data has no default savingsGoal and legacy docs load unchanged', () => {
  const initial = createInitialData();
  assert.deepEqual(initial.transactions, []);
  assert.deepEqual(initial.settings.budgetCategories, []);
  assert.equal(initial.settings.savingsGoal, undefined);

  // Legacy document with only income/expense and no savingsGoal
  const legacy = {
    ...initial,
    transactions: [
      { id: '1', date: '2026-12-01', amount: 100, type: 'income', category: 'Bonus' },
      { id: '2', date: '2026-12-02', amount: 50, type: 'expense', category: 'Coffee' },
    ],
  };
  const validatedLegacy = validateDashboardData(JSON.parse(JSON.stringify(legacy)));
  assert.ok(validatedLegacy);
  assert.equal(validatedLegacy.transactions.length, 2);
  assert.equal(validatedLegacy.settings.savingsGoal, undefined);

  // Document with saving transaction and savingsGoal
  const withSavings = {
    ...legacy,
    transactions: [
      ...legacy.transactions,
      { id: '3', date: '2026-12-03', amount: 200, type: 'saving', category: 'Reserve' },
    ],
    settings: {
      ...legacy.settings,
      savingsGoal: { year: 2027, target: 24000 },
    },
  };
  const validatedSavings = validateDashboardData(
    JSON.parse(JSON.stringify(withSavings))
  );
  assert.ok(validatedSavings);
  assert.equal(validatedSavings.transactions.length, 3);
  assert.equal(validatedSavings.transactions[2].type, 'saving');
  assert.deepEqual(validatedSavings.settings.savingsGoal, {
    year: 2027,
    target: 24000,
  });
});

test('computeTotalSaved and computeSavingsGoalProgress scope yearly goal to the goal year across multiple years', () => {
  const transactions: Transaction[] = [
    { id: 's26-1', date: '2026-06-15', amount: 3000, type: 'saving', category: 'Savings' },
    { id: 's26-2', date: '2026-11-20', amount: 2000, type: 'saving', category: 'Gold' },
    { id: 'e26-1', date: '2026-12-01', amount: 1500, type: 'expense', category: 'Rent' },
    { id: 's27-1', date: '2027-01-10', amount: 1500, type: 'saving', category: 'Savings' },
    { id: 's27-2', date: '2027-03-05', amount: 1000, type: 'saving', category: 'Savings' },
    { id: 'i27-1', date: '2027-03-01', amount: 8000, type: 'income', category: 'Salary' },
  ];

  // Year-scoped totals vs all-time total
  assert.equal(computeTotalSaved(transactions, 2026), 5000);
  assert.equal(computeTotalSaved(transactions, 2027), 2500);
  assert.equal(computeTotalSaved(transactions, 2028), 0);
  assert.equal(computeTotalSaved(transactions), 7500);

  // 2027 goal must ignore 2026 savings (expected by April = 4000; 2027 saved = 2500 -> behind by 1500)
  const progress2027 = computeSavingsGoalProgress(
    transactions,
    { year: 2027, target: 12000 },
    '2027-04-15'
  );
  assert.ok(progress2027);
  assert.equal(progress2027.totalSaved, 2500);
  assert.equal(progress2027.remaining, 9500);
  assert.equal(progress2027.percent, 21);
  assert.equal(progress2027.paceDiff, -1500);
  assert.equal(progress2027.paceStatus, 'behind');

  // 2026 goal counts only 2026 savings (5000 of 10000 = 50%)
  const progress2026 = computeSavingsGoalProgress(
    transactions,
    { year: 2026, target: 10000 },
    '2026-12-20'
  );
  assert.ok(progress2026);
  assert.equal(progress2026.totalSaved, 5000);
  assert.equal(progress2026.remaining, 5000);
  assert.equal(progress2026.percent, 50);
});

