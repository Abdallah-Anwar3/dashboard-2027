import { useMemo, useRef, useState, type FormEvent } from 'react';
import dayjs from 'dayjs';
import 'dayjs/locale/ar';
import 'dayjs/locale/en';
import {
  ChevronLeft,
  ChevronRight,
  Layers,
  Pencil,
  PiggyBank,
  Plus,
  Repeat,
  Trash2,
  Wallet,
} from 'lucide-react';
import { BudgetCategoryForm } from '../components/BudgetCategoryForm';
import { Card } from '../components/Card';
import { EmptyState } from '../components/EmptyState';
import { Modal } from '../components/Modal';
import { MonthlyBarChart } from '../components/MonthlyBarChart';
import { SavingsGoalForm } from '../components/SavingsGoalForm';
import {
  TransactionForm,
  type TransactionFormPrefill,
} from '../components/TransactionForm';
import { useDashboard } from '../context/DashboardContext';
import type { BudgetCategory, Transaction } from '../types';
import {
  computeBudgetCategorySpending,
  computeCategoryBreakdown,
  computeMonthFinancials,
  computeMonthlySaved,
  computeMonthlySeries,
  computeSavingsGoalProgress,
  computeTotalSaved,
  formatAmount,
  formatShortDate,
  todayKey,
} from '../utils/metrics';

export function MoneyScreen() {
  const {
    data,
    t,
    addTransaction,
    updateTransaction,
    deleteTransaction,
    addBudgetCategory,
    updateBudgetCategory,
    deleteBudgetCategory,
    updateSettings,
  } = useDashboard();
  const formSectionRef = useRef<HTMLDivElement>(null);
  const lang = data.settings.lang;
  const isRtl = lang === 'ar';

  const [monthOffset, setMonthOffset] = useState(0);
  const [editingBudget, setEditingBudget] = useState(false);
  const [budgetInput, setBudgetInput] = useState(
    data.settings.monthlyBudget ? String(data.settings.monthlyBudget) : ''
  );
  const [savingsGoalModalOpen, setSavingsGoalModalOpen] = useState(false);
  const [categoryModalOpen, setCategoryModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<BudgetCategory | null>(
    null
  );
  const [editingTransaction, setEditingTransaction] =
    useState<Transaction | null>(null);
  const [formPrefill, setFormPrefill] =
    useState<TransactionFormPrefill | null>(null);

  const today = todayKey();
  const selectedMonthDate = useMemo(
    () => dayjs().startOf('month').add(monthOffset, 'month'),
    [monthOffset]
  );
  const selectedMonthKey = selectedMonthDate.format('YYYY-MM');
  const selectedYear = selectedMonthDate.year();
  const selectedMonthLabel = selectedMonthDate.locale(lang).format('MMMM YYYY');

  const monthStats = useMemo(
    () => computeMonthFinancials(data.transactions, selectedMonthKey),
    [data.transactions, selectedMonthKey]
  );

  const monthlySaved = useMemo(
    () => computeMonthlySaved(data.transactions, selectedMonthKey),
    [data.transactions, selectedMonthKey]
  );

  const totalSaved = useMemo(
    () => computeTotalSaved(data.transactions),
    [data.transactions]
  );

  const savingsGoalProgress = useMemo(
    () =>
      computeSavingsGoalProgress(
        data.transactions,
        data.settings.savingsGoal,
        today
      ),
    [data.transactions, data.settings.savingsGoal, today]
  );

  const budgetCategorySpending = useMemo(
    () =>
      computeBudgetCategorySpending(
        data.settings.budgetCategories,
        data.transactions,
        selectedMonthKey
      ),
    [data.settings.budgetCategories, data.transactions, selectedMonthKey]
  );

  const categoryBreakdown = useMemo(
    () => computeCategoryBreakdown(data.transactions, selectedMonthKey),
    [data.transactions, selectedMonthKey]
  );

  const monthlySeries = useMemo(
    () => computeMonthlySeries(data.transactions, lang, selectedYear),
    [data.transactions, lang, selectedYear]
  );

  const sortedTransactions = useMemo(
    () => [...data.transactions].sort((a, b) => b.date.localeCompare(a.date)),
    [data.transactions]
  );

  const monthlyBudget = data.settings.monthlyBudget;
  const budgetPercent =
    monthlyBudget && monthlyBudget > 0
      ? Math.round((monthStats.expense / monthlyBudget) * 100)
      : 0;
  const budgetExceeded = Boolean(
    monthlyBudget && monthStats.expense > monthlyBudget
  );

  const scrollToForm = () => {
    formSectionRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleQuickExpenseForCategory = (categoryLabel: string) => {
    setFormPrefill((prev) => ({
      category: categoryLabel,
      type: 'expense',
      seq: (prev?.seq ?? 0) + 1,
    }));
    scrollToForm();
  };

  const openCreateCategoryModal = () => {
    setEditingCategory(null);
    setCategoryModalOpen(true);
  };

  const openEditCategoryModal = (category: BudgetCategory) => {
    setEditingCategory(category);
    setCategoryModalOpen(true);
  };

  const handleSaveBudget = (event: FormEvent) => {
    event.preventDefault();
    const numeric = Number(budgetInput);
    if (!budgetInput.trim() || !Number.isFinite(numeric) || numeric <= 0) {
      updateSettings({ monthlyBudget: undefined });
    } else {
      updateSettings({ monthlyBudget: numeric });
    }
    setEditingBudget(false);
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100 sm:text-3xl">
            {t.money.title}
          </h1>
          <p className="mt-0.5 text-sm text-emerald-600 dark:text-emerald-400">
            {selectedMonthLabel}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setMonthOffset((prev) => prev - 1)}
            aria-label={t.money.previousMonth}
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-300 text-slate-600 transition hover:bg-slate-100 dark:border-[#253244] dark:text-slate-300 dark:hover:bg-[#1a2330]"
          >
            {isRtl ? (
              <ChevronRight className="h-4 w-4" />
            ) : (
              <ChevronLeft className="h-4 w-4" />
            )}
          </button>
          <button
            type="button"
            onClick={() => setMonthOffset(0)}
            className="rounded-xl border border-slate-300 px-3 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-100 dark:border-[#253244] dark:text-slate-300 dark:hover:bg-[#1a2330]"
          >
            {t.money.currentMonth}
          </button>
          <button
            type="button"
            onClick={() => setMonthOffset((prev) => prev + 1)}
            aria-label={t.money.nextMonth}
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-300 text-slate-600 transition hover:bg-slate-100 dark:border-[#253244] dark:text-slate-300 dark:hover:bg-[#1a2330]"
          >
            {isRtl ? (
              <ChevronLeft className="h-4 w-4" />
            ) : (
              <ChevronRight className="h-4 w-4" />
            )}
          </button>
        </div>
      </header>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Card>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {t.money.thisMonthIncome}
          </p>
          <p className="tabular-nums mt-2 text-2xl font-bold text-emerald-600 dark:text-emerald-400">
            +{formatAmount(monthStats.income, lang)}
          </p>
        </Card>

        <Card>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {t.money.thisMonthExpense}
          </p>
          <p className="tabular-nums mt-2 text-2xl font-bold text-rose-500 dark:text-rose-400">
            -{formatAmount(monthStats.expense, lang)}
          </p>
        </Card>

        <Card>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {t.money.thisMonthSaved}
          </p>
          <p className="tabular-nums mt-2 text-2xl font-bold text-sky-600 dark:text-sky-400">
            {formatAmount(monthStats.saved, lang)}
          </p>
        </Card>

        <Card>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {t.money.thisMonthBalance}
          </p>
          <p className="tabular-nums mt-2 text-2xl font-bold text-slate-900 dark:text-slate-100">
            {formatAmount(monthStats.balance, lang)}
          </p>
        </Card>
      </div>

      <Card className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <PiggyBank className="h-4 w-4 text-emerald-500" />
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              {t.money.savingsCardTitle}
            </h2>
          </div>
          {savingsGoalProgress ? (
            <button
              type="button"
              onClick={() => setSavingsGoalModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:border-emerald-500/50 hover:text-emerald-600 dark:border-[#253244] dark:text-slate-200 dark:hover:text-emerald-400"
            >
              <Pencil className="h-3.5 w-3.5" />
              <span>{t.money.savingsGoalEditButton}</span>
            </button>
          ) : null}
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3 dark:border-[#1e2836] dark:bg-[#171f2b]">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {t.money.savingsMonthLabel}
            </p>
            <p className="tabular-nums mt-1 text-xl font-bold text-emerald-600 dark:text-emerald-400">
              {formatAmount(monthlySaved, lang)}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3 dark:border-[#1e2836] dark:bg-[#171f2b]">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {t.money.savingsTotalLabel}
            </p>
            <p className="tabular-nums mt-1 text-xl font-bold text-slate-900 dark:text-slate-100">
              {formatAmount(totalSaved, lang)}
            </p>
          </div>
        </div>

        {savingsGoalProgress ? (
          <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-[#1e2836] dark:bg-[#171f2b]">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <span className="font-semibold text-slate-800 dark:text-slate-100">
                  {t.money.savingsGoalYearSavedLabel} {savingsGoalProgress.year}
                  :{' '}
                  <span className="tabular-nums text-emerald-600 dark:text-emerald-400">
                    {formatAmount(savingsGoalProgress.totalSaved, lang)}
                  </span>{' '}
                  /{' '}
                  <span className="tabular-nums">
                    {formatAmount(savingsGoalProgress.target, lang)}
                  </span>
                </span>
                <span className="tabular-nums text-slate-500 dark:text-slate-400">
                  {t.money.savingsMonthlyTargetLabel}:{' '}
                  {formatAmount(savingsGoalProgress.monthlyTarget, lang)}
                </span>
              </div>
              <span className="tabular-nums rounded-md bg-emerald-500/12 px-2 py-0.5 font-semibold text-emerald-600 dark:text-emerald-400">
                {savingsGoalProgress.percent}
                {t.common.percentSymbol}
              </span>
            </div>

            <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-[#1f2a38]">
              <div
                className="h-full rounded-full bg-emerald-500 transition-[width] duration-300"
                style={{
                  width: `${Math.min(100, Math.max(0, savingsGoalProgress.percent))}%`,
                }}
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="tabular-nums text-slate-600 dark:text-slate-300">
                {t.money.savingsRemainingLabel}:{' '}
                <strong className="font-semibold text-slate-900 dark:text-slate-100">
                  {formatAmount(savingsGoalProgress.remaining, lang)}
                </strong>
              </span>
              <span
                className={`tabular-nums font-medium ${
                  savingsGoalProgress.paceStatus === 'behind'
                    ? 'text-rose-500 dark:text-rose-400'
                    : 'text-emerald-600 dark:text-emerald-400'
                }`}
              >
                {savingsGoalProgress.paceStatus === 'on_track'
                  ? t.money.savingsPaceOnTrack
                  : savingsGoalProgress.paceStatus === 'ahead'
                    ? `${t.money.savingsPaceAheadPrefix} ${formatAmount(Math.abs(savingsGoalProgress.paceDiff), lang)}`
                    : `${t.money.savingsPaceBehindPrefix} ${formatAmount(Math.abs(savingsGoalProgress.paceDiff), lang)}`}
              </span>
            </div>
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-dashed border-slate-300 px-4 py-3.5 dark:border-[#253244]">
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                {t.money.savingsGoalEmptyTitle}
              </p>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                {t.money.savingsGoalEmptyDescription}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setSavingsGoalModalOpen(true)}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-emerald-500 px-3.5 py-2 text-xs font-medium text-white transition hover:bg-emerald-600"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>{t.money.savingsGoalSetButton}</span>
            </button>
          </div>
        )}
      </Card>

      {budgetCategorySpending.length > 0 ? (
        <Card className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Layers className="h-4 w-4 text-emerald-500" />
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                {t.money.budgetCategoriesTitle}
              </h2>
            </div>
            <button
              type="button"
              onClick={openCreateCategoryModal}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:border-emerald-500/50 hover:text-emerald-600 dark:border-[#253244] dark:text-slate-200 dark:hover:text-emerald-400"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>{t.money.addBudgetCategory}</span>
            </button>
          </div>

          <ul className="space-y-3">
            {budgetCategorySpending.map(
              ({ category, spent, remaining, percent, exceeded }) => (
                <li
                  key={category.id}
                  className="space-y-2 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 dark:border-[#1e2836] dark:bg-[#171f2b]"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {category.label}
                      </p>
                      <div className="tabular-nums mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs">
                        <span className="text-slate-500 dark:text-slate-400">
                          {t.money.categoryAllocatedLabel}:{' '}
                          <strong className="font-medium text-slate-800 dark:text-slate-200">
                            {formatAmount(category.amount, lang)}
                          </strong>
                        </span>
                        <span className="text-slate-500 dark:text-slate-400">
                          {t.money.categorySpentLabel}:{' '}
                          <strong className="font-medium text-slate-800 dark:text-slate-200">
                            {formatAmount(spent, lang)}
                          </strong>
                        </span>
                        <span
                          className={
                            exceeded
                              ? 'font-medium text-rose-500 dark:text-rose-400'
                              : 'font-medium text-emerald-600 dark:text-emerald-400'
                          }
                        >
                          {exceeded
                            ? `${t.money.categoryOverLabel} ${formatAmount(Math.abs(remaining), lang)}`
                            : `${t.money.categoryRemainingLabel}: ${formatAmount(remaining, lang)}`}
                        </span>
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        onClick={() =>
                          handleQuickExpenseForCategory(category.label)
                        }
                        aria-label={`${t.money.quickAddExpenseAria}: ${category.label}`}
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition hover:bg-emerald-500/15 hover:text-emerald-600 dark:hover:text-emerald-400"
                      >
                        <Plus className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => openEditCategoryModal(category)}
                        aria-label={t.money.editBudgetCategoryAria}
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-200 hover:text-slate-800 dark:hover:bg-[#232f40] dark:hover:text-slate-100"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteBudgetCategory(category.id)}
                        aria-label={t.money.deleteBudgetCategoryAria}
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-200 hover:text-rose-500 dark:hover:bg-[#232f40]"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-200 dark:bg-[#1f2a38]">
                      <div
                        className={`h-full rounded-full transition-[width] duration-300 ${
                          exceeded ? 'bg-rose-500' : 'bg-emerald-500'
                        }`}
                        style={{ width: `${Math.min(100, percent)}%` }}
                      />
                    </div>
                    <span className="tabular-nums text-[11px] font-medium text-slate-500 dark:text-slate-400">
                      {percent}
                      {t.common.percentSymbol}
                    </span>
                  </div>
                </li>
              )
            )}
          </ul>
        </Card>
      ) : null}

      <Card className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              {t.money.budgetTitle}
            </h2>
            {monthlyBudget ? (
              <p className="tabular-nums mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                {formatAmount(monthStats.expense, lang)} /{' '}
                {formatAmount(monthlyBudget, lang)} ({budgetPercent}
                {t.common.percentSymbol})
              </p>
            ) : (
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                {t.money.budgetUnsetHint}
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {budgetCategorySpending.length === 0 ? (
              <button
                type="button"
                onClick={openCreateCategoryModal}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:border-emerald-500/50 hover:text-emerald-600 dark:border-[#253244] dark:text-slate-200 dark:hover:text-emerald-400"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>{t.money.addBudgetCategory}</span>
              </button>
            ) : null}
            {!editingBudget ? (
              <button
                type="button"
                onClick={() => {
                  setBudgetInput(monthlyBudget ? String(monthlyBudget) : '');
                  setEditingBudget(true);
                }}
                className="rounded-xl border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-100 dark:border-[#253244] dark:text-slate-200 dark:hover:bg-[#1a2330]"
              >
                {monthlyBudget ? t.money.editBudget : t.money.setBudget}
              </button>
            ) : null}
          </div>
        </div>

        {editingBudget ? (
          <form
            onSubmit={handleSaveBudget}
            className="flex flex-wrap items-center gap-2"
          >
            <input
              type="number"
              min="0"
              step="any"
              value={budgetInput}
              onChange={(e) => setBudgetInput(e.target.value)}
              placeholder={t.money.budgetInputHint}
              aria-label={t.money.budgetTitle}
              className="tabular-nums min-w-[160px] flex-1 rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2 text-sm text-slate-900 outline-none transition focus:border-emerald-500 dark:border-[#253244] dark:bg-[#171f2b] dark:text-slate-100"
            />
            <button
              type="submit"
              className="rounded-xl bg-emerald-500 px-4 py-2 text-xs font-medium text-white transition hover:bg-emerald-600"
            >
              {t.common.save}
            </button>
            <button
              type="button"
              onClick={() => setEditingBudget(false)}
              className="rounded-xl border border-slate-300 px-3 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-100 dark:border-[#253244] dark:text-slate-300 dark:hover:bg-[#1a2330]"
            >
              {t.common.cancel}
            </button>
          </form>
        ) : monthlyBudget ? (
          <div className="space-y-1.5">
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-[#1f2a38]">
              <div
                className={`h-full rounded-full transition-[width] duration-300 ${
                  budgetExceeded ? 'bg-rose-500' : 'bg-emerald-500'
                }`}
                style={{ width: `${Math.min(100, budgetPercent)}%` }}
              />
            </div>
            {budgetExceeded ? (
              <p className="tabular-nums text-xs font-medium text-rose-500 dark:text-rose-400">
                {t.money.budgetExceededPrefix}{' '}
                {formatAmount(monthStats.expense - monthlyBudget, lang)}
              </p>
            ) : null}
          </div>
        ) : null}
      </Card>

      {categoryBreakdown.length > 0 ? (
        <Card className="space-y-4">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            {t.money.topCategoriesTitle}
          </h2>
          <ul className="space-y-3">
            {categoryBreakdown.slice(0, 6).map((item) => (
              <li key={item.category} className="space-y-1.5">
                <div className="flex items-center justify-between gap-2 text-sm">
                  <span className="truncate font-medium text-slate-800 dark:text-slate-200">
                    {item.category}
                  </span>
                  <span className="tabular-nums shrink-0 text-xs text-slate-500 dark:text-slate-400">
                    {formatAmount(item.amount, lang)} · {item.percent}
                    {t.common.percentSymbol}
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-[#1f2a38]">
                  <div
                    className="h-full rounded-full bg-emerald-500 transition-[width] duration-300"
                    style={{ width: `${item.percent}%` }}
                  />
                </div>
              </li>
            ))}
          </ul>
        </Card>
      ) : null}

      <Card className="space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            {t.money.monthlyChartTitle}
          </h2>
          <span className="tabular-nums text-xs text-slate-500 dark:text-slate-400">
            {selectedYear}
          </span>
        </div>
        <MonthlyBarChart series={monthlySeries} />
      </Card>

      <div ref={formSectionRef}>
        <Card className="space-y-4">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            {t.money.formTitle}
          </h2>
          <TransactionForm prefill={formPrefill} onSubmit={addTransaction} />
        </Card>
      </div>

      <Card className="space-y-4">
        <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
          {t.money.transactionsTitle}
        </h2>

        {sortedTransactions.length === 0 ? (
          <EmptyState
            icon={<Wallet className="h-5 w-5" />}
            title={t.money.emptyTitle}
            description={t.money.emptyDescription}
            actionLabel={t.money.emptyCta}
            onAction={scrollToForm}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[600px] border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs text-slate-500 dark:border-[#1e2836] dark:text-slate-400">
                  <th className="py-3 text-start font-medium">
                    {t.money.tableDate}
                  </th>
                  <th className="py-3 text-start font-medium">
                    {t.money.tableCategory}
                  </th>
                  <th className="py-3 text-start font-medium">
                    {t.money.tableNote}
                  </th>
                  <th className="py-3 text-start font-medium">
                    {t.money.tableType}
                  </th>
                  <th className="py-3 text-end font-medium">
                    {t.money.tableAmount}
                  </th>
                  <th className="py-3 text-center font-medium">
                    {t.money.tableActions}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-[#1e2836]">
                {sortedTransactions.map((tx) => {
                  const isRecurring = Boolean(
                    tx.recurringMonthly || tx.recurringSourceId
                  );
                  const typeLabel =
                    tx.type === 'income'
                      ? t.money.income
                      : tx.type === 'saving'
                        ? t.money.saving
                        : t.money.expense;
                  const typeBadgeClass =
                    tx.type === 'income'
                      ? 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-400'
                      : tx.type === 'saving'
                        ? 'bg-sky-500/12 text-sky-600 dark:text-sky-400'
                        : 'bg-slate-200/80 text-slate-700 dark:bg-[#1e2836] dark:text-slate-300';
                  const amountColorClass =
                    tx.type === 'income'
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : tx.type === 'saving'
                        ? 'text-sky-600 dark:text-sky-400'
                        : 'text-rose-500 dark:text-rose-400';
                  const amountPrefix =
                    tx.type === 'income'
                      ? '+'
                      : tx.type === 'expense'
                        ? '-'
                        : '';
                  return (
                    <tr key={tx.id}>
                      <td className="tabular-nums py-3.5 text-slate-600 dark:text-slate-300">
                        {formatShortDate(tx.date, lang)}
                      </td>
                      <td className="py-3.5 font-medium text-slate-900 dark:text-slate-100">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span>{tx.category}</span>
                          {isRecurring ? (
                            <span className="inline-flex items-center gap-1 rounded-md bg-emerald-500/12 px-1.5 py-0.5 text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
                              <Repeat className="h-3 w-3" />
                              <span>{t.money.recurringBadge}</span>
                            </span>
                          ) : null}
                        </div>
                      </td>
                      <td className="py-3.5 text-slate-500 dark:text-slate-400">
                        {tx.note ?? t.common.noNotes}
                      </td>
                      <td className="py-3.5">
                        <span
                          className={`inline-block rounded-lg px-2.5 py-0.5 text-xs font-medium ${typeBadgeClass}`}
                        >
                          {typeLabel}
                        </span>
                      </td>
                      <td
                        className={`tabular-nums py-3.5 text-end font-semibold ${amountColorClass}`}
                      >
                        {amountPrefix}
                        {formatAmount(tx.amount, lang)}
                      </td>
                      <td className="py-3.5 text-center">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => setEditingTransaction(tx)}
                            aria-label={t.money.editTransactionAria}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-800 dark:hover:bg-[#1a2330] dark:hover:text-slate-100"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteTransaction(tx.id)}
                            aria-label={t.money.deleteTransactionAria}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-rose-500 dark:hover:bg-[#1a2330]"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Modal
        open={savingsGoalModalOpen}
        title={t.money.savingsGoalModalTitle}
        onClose={() => setSavingsGoalModalOpen(false)}
      >
        <SavingsGoalForm
          key={
            data.settings.savingsGoal
              ? `${data.settings.savingsGoal.year}-${data.settings.savingsGoal.target}`
              : 'new-savings-goal'
          }
          initial={data.settings.savingsGoal}
          onSubmit={(goal) => {
            updateSettings({ savingsGoal: goal });
            setSavingsGoalModalOpen(false);
          }}
          onCancel={() => setSavingsGoalModalOpen(false)}
          onClear={
            data.settings.savingsGoal
              ? () => {
                  updateSettings({ savingsGoal: undefined });
                  setSavingsGoalModalOpen(false);
                }
              : undefined
          }
        />
      </Modal>

      <Modal
        open={categoryModalOpen}
        title={
          editingCategory
            ? t.money.editBudgetCategory
            : t.money.addBudgetCategory
        }
        onClose={() => {
          setCategoryModalOpen(false);
          setEditingCategory(null);
        }}
      >
        <BudgetCategoryForm
          key={editingCategory?.id ?? 'new-budget-category'}
          initial={editingCategory ?? undefined}
          onSubmit={(categoryData) => {
            if (editingCategory) {
              updateBudgetCategory({ ...categoryData, id: editingCategory.id });
            } else {
              addBudgetCategory(categoryData);
            }
            setCategoryModalOpen(false);
            setEditingCategory(null);
          }}
          onCancel={() => {
            setCategoryModalOpen(false);
            setEditingCategory(null);
          }}
          onDelete={
            editingCategory
              ? () => {
                  deleteBudgetCategory(editingCategory.id);
                  setCategoryModalOpen(false);
                  setEditingCategory(null);
                }
              : undefined
          }
        />
      </Modal>

      <Modal
        open={editingTransaction !== null}
        title={t.money.editTransaction}
        onClose={() => setEditingTransaction(null)}
      >
        {editingTransaction ? (
          <TransactionForm
            key={editingTransaction.id}
            initial={editingTransaction}
            onSubmit={(txData) => {
              updateTransaction({ ...txData, id: editingTransaction.id });
              setEditingTransaction(null);
            }}
            onCancel={() => setEditingTransaction(null)}
          />
        ) : null}
      </Modal>
    </div>
  );
}
