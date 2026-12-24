import { useMemo, useRef, useState, type FormEvent } from 'react';
import dayjs from 'dayjs';
import 'dayjs/locale/ar';
import 'dayjs/locale/en';
import { ChevronLeft, ChevronRight, Trash2, Wallet } from 'lucide-react';
import { Card } from '../components/Card';
import { EmptyState } from '../components/EmptyState';
import { MonthlyBarChart } from '../components/MonthlyBarChart';
import { TransactionForm } from '../components/TransactionForm';
import { useDashboard } from '../context/DashboardContext';
import {
  computeCategoryBreakdown,
  computeMonthFinancials,
  computeMonthlySeries,
  formatAmount,
  formatShortDate,
} from '../utils/metrics';

export function MoneyScreen() {
  const { data, t, addTransaction, deleteTransaction, updateSettings } =
    useDashboard();
  const formSectionRef = useRef<HTMLDivElement>(null);
  const lang = data.settings.lang;
  const isRtl = lang === 'ar';

  const [monthOffset, setMonthOffset] = useState(0);
  const [editingBudget, setEditingBudget] = useState(false);
  const [budgetInput, setBudgetInput] = useState(
    data.settings.monthlyBudget ? String(data.settings.monthlyBudget) : ''
  );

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

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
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
            {t.money.thisMonthBalance}
          </p>
          <p className="tabular-nums mt-2 text-2xl font-bold text-slate-900 dark:text-slate-100">
            {formatAmount(monthStats.balance, lang)}
          </p>
        </Card>
      </div>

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
          <TransactionForm onSubmit={addTransaction} />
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
            <table className="w-full min-w-[560px] border-collapse text-sm">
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
                {sortedTransactions.map((tx) => (
                  <tr key={tx.id}>
                    <td className="tabular-nums py-3.5 text-slate-600 dark:text-slate-300">
                      {formatShortDate(tx.date, lang)}
                    </td>
                    <td className="py-3.5 font-medium text-slate-900 dark:text-slate-100">
                      {tx.category}
                    </td>
                    <td className="py-3.5 text-slate-500 dark:text-slate-400">
                      {tx.note ?? t.common.noNotes}
                    </td>
                    <td className="py-3.5">
                      <span
                        className={`inline-block rounded-lg px-2.5 py-0.5 text-xs font-medium ${
                          tx.type === 'income'
                            ? 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-400'
                            : 'bg-slate-200/80 text-slate-700 dark:bg-[#1e2836] dark:text-slate-300'
                        }`}
                      >
                        {tx.type === 'income'
                          ? t.money.income
                          : t.money.expense}
                      </span>
                    </td>
                    <td
                      className={`tabular-nums py-3.5 text-end font-semibold ${
                        tx.type === 'income'
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-rose-500 dark:text-rose-400'
                      }`}
                    >
                      {tx.type === 'income' ? '+' : '-'}
                      {formatAmount(tx.amount, lang)}
                    </td>
                    <td className="py-3.5 text-center">
                      <button
                        type="button"
                        onClick={() => deleteTransaction(tx.id)}
                        aria-label={t.money.deleteTransactionAria}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-rose-500 dark:hover:bg-[#1a2330]"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
