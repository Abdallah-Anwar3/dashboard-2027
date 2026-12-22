import { useMemo, useRef } from 'react';
import { Trash2, Wallet } from 'lucide-react';
import { Card } from '../components/Card';
import { EmptyState } from '../components/EmptyState';
import { MonthlyBarChart } from '../components/MonthlyBarChart';
import { TransactionForm } from '../components/TransactionForm';
import { useDashboard } from '../context/DashboardContext';
import {
  computeMonthFinancials,
  computeMonthlySeries,
  formatAmount,
  formatShortDate,
} from '../utils/metrics';

export function MoneyScreen() {
  const { data, t, addTransaction, deleteTransaction } = useDashboard();
  const formSectionRef = useRef<HTMLDivElement>(null);
  const lang = data.settings.lang;

  const monthStats = useMemo(
    () => computeMonthFinancials(data.transactions),
    [data.transactions]
  );

  const monthlySeries = useMemo(
    () => computeMonthlySeries(data.transactions, lang),
    [data.transactions, lang]
  );

  const sortedTransactions = useMemo(
    () => [...data.transactions].sort((a, b) => b.date.localeCompare(a.date)),
    [data.transactions]
  );

  const scrollToForm = () => {
    formSectionRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100 sm:text-3xl">
          {t.money.title}
        </h1>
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

      <Card className="space-y-4">
        <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
          {t.money.monthlyChartTitle}
        </h2>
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
