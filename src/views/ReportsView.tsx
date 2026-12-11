import { useMemo, useState } from 'react';
import { Download, FileText } from 'lucide-react';
import {
  ExpenseCategoryBreakdown,
  IncomeVsExpenseBarChart,
  MonthlySavingsTrendChart,
  PlanVsActualChart,
} from '../components/Charts';
import { exportFinancialReportPDF, exportTransactionsToCSV } from '../lib/exportUtils';
import { computeMonthKPIs, computeMonthlySeries, computePlanComparison } from '../lib/financeMath';
import {
  type ExpenseEntry,
  type FinancialPlan,
  type IncomeEntry,
  INCOME_ORIGIN_LABELS,
  type InvestmentContribution,
  type InvestmentGoal,
  type UserProfile,
  formatCurrency,
} from '../types/finance';

interface ReportsViewProps {
  profile: UserProfile;
  incomes: IncomeEntry[];
  expenses: ExpenseEntry[];
  plans: FinancialPlan[];
  goals: InvestmentGoal[];
  contributions: InvestmentContribution[];
  onNotify: (msg: string) => void;
}

const MONTHS_PT = [
  'Janeiro',
  'Fevereiro',
  'Março',
  'Abril',
  'Maio',
  'Junho',
  'Julho',
  'Agosto',
  'Setembro',
  'Outubro',
  'Novembro',
  'Dezembro',
];

export function ReportsView({
  profile,
  incomes,
  expenses,
  plans,
  goals,
  contributions,
  onNotify,
}: ReportsViewProps) {
  const now = new Date();
  const [selectedYear, setSelectedYear] = useState(now.getFullYear());
  const [selectedMonth, setSelectedMonth] = useState(now.getMonth() + 1);
  const currency = profile.currency;
  const monthKey = `${selectedYear}-${String(selectedMonth).padStart(2, '0')}`;

  const kpis = useMemo(
    () => computeMonthKPIs(incomes, expenses, contributions, monthKey),
    [incomes, expenses, contributions, monthKey]
  );

  const series = useMemo(
    () => computeMonthlySeries(incomes, expenses, contributions, selectedYear),
    [incomes, expenses, contributions, selectedYear]
  );

  const primaryPlan = useMemo(
    () => plans.find((p) => p.isPrimary) || plans[0],
    [plans]
  );

  const planRows = useMemo(
    () =>
      computePlanComparison(
        primaryPlan,
        kpis.totalIncome,
        kpis.mExpenses,
        kpis.mContribs
      ),
    [primaryPlan, kpis]
  );

  const metrics = useMemo(() => {
    const activeMonths = series.filter((s) => s.expenses > 0 || s.income > 0);
    const avgMonthlySpend =
      activeMonths.length > 0
        ? activeMonths.reduce((s, m) => s + m.expenses, 0) / activeMonths.length
        : 0;
    const topCategory = kpis.categoryBreakdown[0] || null;
    const savedPct = kpis.totalIncome > 0 ? (kpis.totalSaved / kpis.totalIncome) * 100 : 0;
    const totalPatrimony = goals.reduce((s, g) => s + g.currentAmount, 0);

    const adherenceScores = planRows
      .filter((r) => r.planned > 0)
      .map((r) => (r.actual <= r.planned ? 100 : Math.max(0, 100 - (r.usagePct - 100))));
    const adherencePct =
      adherenceScores.length > 0
        ? adherenceScores.reduce((s, v) => s + v, 0) / adherenceScores.length
        : 0;

    return {
      avgMonthlySpend,
      topCategory,
      savedPct,
      totalPatrimony,
      adherencePct,
    };
  }, [series, kpis, goals, planRows]);

  const handleExportPDF = () => {
    exportFinancialReportPDF({
      userName: profile.name,
      periodLabel: `${MONTHS_PT[selectedMonth - 1]} ${selectedYear}`,
      currency,
      totalIncome: kpis.totalIncome,
      totalExpenses: kpis.totalExpenses,
      totalInvested: kpis.totalInvested,
      balance: kpis.availableBalance,
      incomes: kpis.mIncomes,
      expenses: kpis.mExpenses,
      contributions: kpis.mContribs,
    });
    onNotify('Relatório mensal exportado em PDF.');
  };

  const handleExportCSV = () => {
    const rows = [
      ...kpis.mIncomes.map((i) => ({
        id: i.id,
        kind: 'Receita' as const,
        date: i.date,
        description: i.source,
        categoryOrOrigin: INCOME_ORIGIN_LABELS[i.originType],
        paymentOrType: i.incomeType === 'fixa' ? 'Fixa' : 'Variável',
        amount: i.amount,
      })),
      ...kpis.mExpenses.map((e) => ({
        id: e.id,
        kind: 'Despesa' as const,
        date: e.date,
        description: e.description,
        categoryOrOrigin: e.category,
        paymentOrType: e.paymentMethod,
        amount: e.amount,
      })),
      ...kpis.mContribs.map((c) => ({
        id: c.id,
        kind: 'Aporte' as const,
        date: c.date,
        description: c.goalName,
        categoryOrOrigin: 'Investimentos',
        paymentOrType: 'Aporte',
        amount: c.amount,
      })),
    ];
    exportTransactionsToCSV(rows, currency, `verda-${monthKey}.csv`);
    onNotify('Relatório mensal exportado em CSV.');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#132019]">Relatórios e métricas</h2>
          <p className="text-sm text-[#64746B]">
            Indicadores consolidados, aderência ao planejamento e evolução patrimonial.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(Number(e.target.value))}
            className="px-3 py-2 text-xs font-medium border border-[#E4E8E5] rounded-lg bg-white"
          >
            {MONTHS_PT.map((label, idx) => (
              <option key={label} value={idx + 1}>
                {label}
              </option>
            ))}
          </select>
          <select
            value={selectedYear}
            onChange={(e) => setSelectedYear(Number(e.target.value))}
            className="px-3 py-2 text-xs font-mono-num border border-[#E4E8E5] rounded-lg bg-white"
          >
            {[selectedYear - 1, selectedYear, selectedYear + 1].map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
          <button
            onClick={handleExportCSV}
            className="inline-flex items-center gap-1.5 px-3 py-2 border border-[#E4E8E5] bg-white text-xs font-medium rounded-lg hover:bg-[#F7F8F7] cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-[#14452F]" />
            CSV
          </button>
          <button
            onClick={handleExportPDF}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#14452F] text-white text-xs font-medium rounded-lg hover:bg-[#0F3524] cursor-pointer"
          >
            <FileText className="w-3.5 h-3.5" />
            PDF
          </button>
        </div>
      </div>

      {/* 8 Key Report Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-[#E4E8E5] rounded-xl p-5">
          <p className="text-xs text-[#64746B] mb-1">Total recebido no mês</p>
          <p className="text-xl font-bold text-[#14452F] font-mono-num">
            {formatCurrency(kpis.totalIncome, currency)}
          </p>
        </div>
        <div className="bg-white border border-[#E4E8E5] rounded-xl p-5">
          <p className="text-xs text-[#64746B] mb-1">Total gasto no mês</p>
          <p className="text-xl font-bold text-[#132019] font-mono-num">
            {formatCurrency(kpis.totalExpenses, currency)}
          </p>
        </div>
        <div className="bg-white border border-[#E4E8E5] rounded-xl p-5">
          <p className="text-xs text-[#64746B] mb-1">Saldo mensal</p>
          <p
            className={`text-xl font-bold font-mono-num ${
              kpis.availableBalance >= 0 ? 'text-[#2E7D5B]' : 'text-[#B91C1C]'
            }`}
          >
            {formatCurrency(kpis.availableBalance, currency)}
          </p>
        </div>
        <div className="bg-white border border-[#E4E8E5] rounded-xl p-5">
          <p className="text-xs text-[#64746B] mb-1">Média mensal de gastos ({selectedYear})</p>
          <p className="text-xl font-bold text-[#132019] font-mono-num">
            {formatCurrency(metrics.avgMonthlySpend, currency)}
          </p>
        </div>
        <div className="bg-white border border-[#E4E8E5] rounded-xl p-5">
          <p className="text-xs text-[#64746B] mb-1">Maior categoria de despesa</p>
          <p className="text-lg font-bold text-[#132019] truncate">
            {metrics.topCategory ? metrics.topCategory.category : 'Sem registros'}
          </p>
          {metrics.topCategory && (
            <p className="text-xs text-[#64746B] font-mono-num mt-0.5">
              {formatCurrency(metrics.topCategory.amount, currency)} ({metrics.topCategory.pct.toFixed(1)}%)
            </p>
          )}
        </div>
        <div className="bg-white border border-[#E4E8E5] rounded-xl p-5">
          <p className="text-xs text-[#64746B] mb-1">Percentual economizado</p>
          <p className="text-xl font-bold text-[#2E7D5B] font-mono-num">
            {metrics.savedPct.toFixed(1)}%
          </p>
        </div>
        <div className="bg-white border border-[#E4E8E5] rounded-xl p-5">
          <p className="text-xs text-[#64746B] mb-1">Patrimônio em objetivos</p>
          <p className="text-xl font-bold text-[#14452F] font-mono-num">
            {formatCurrency(metrics.totalPatrimony, currency)}
          </p>
        </div>
        <div className="bg-white border border-[#E4E8E5] rounded-xl p-5">
          <p className="text-xs text-[#64746B] mb-1">Aderência ao planejamento</p>
          <p className="text-xl font-bold text-[#132019] font-mono-num">
            {planRows.length > 0 ? `${metrics.adherencePct.toFixed(0)}%` : '—'}
          </p>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-[#E4E8E5] rounded-xl p-6">
          <h3 className="text-base font-semibold text-[#132019] mb-1">Comparação entre meses ({selectedYear})</h3>
          <p className="text-xs text-[#64746B] mb-4">Receitas vs. despesas mensais</p>
          <IncomeVsExpenseBarChart data={series} currency={currency} />
        </div>

        <div className="bg-white border border-[#E4E8E5] rounded-xl p-6">
          <h3 className="text-base font-semibold text-[#132019] mb-1">Distribuição de despesas</h3>
          <p className="text-xs text-[#64746B] mb-4">{MONTHS_PT[selectedMonth - 1]} de {selectedYear}</p>
          <ExpenseCategoryBreakdown items={kpis.categoryBreakdown} currency={currency} />
        </div>

        <div className="bg-white border border-[#E4E8E5] rounded-xl p-6">
          <h3 className="text-base font-semibold text-[#132019] mb-1">Aderência ao planejamento</h3>
          <p className="text-xs text-[#64746B] mb-4">
            {primaryPlan ? primaryPlan.name : 'Sem método principal definido'}
          </p>
          <PlanVsActualChart rows={planRows} currency={currency} />
        </div>

        <div className="bg-white border border-[#E4E8E5] rounded-xl p-6">
          <h3 className="text-base font-semibold text-[#132019] mb-1">Economia ao longo dos meses</h3>
          <p className="text-xs text-[#64746B] mb-4">Evolução de retenção financeira</p>
          <MonthlySavingsTrendChart data={series} currency={currency} />
        </div>
      </div>
    </div>
  );
}
