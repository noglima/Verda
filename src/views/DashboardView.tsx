import { AlertTriangle, ArrowDownRight, ArrowUpRight, Plus, Sparkles, TrendingUp, Wallet } from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  BalanceEvolutionLineChart,
  ExpenseCategoryBreakdown,
  IncomeVsExpenseBarChart,
  MonthlySavingsTrendChart,
  PlanVsActualChart,
} from '../components/Charts';
import { computeMonthKPIs, computeMonthlySeries, computePlanComparison } from '../lib/financeMath';
import {
  type ExpenseEntry,
  type FinancialPlan,
  type IncomeEntry,
  type InvestmentContribution,
  type NavSection,
  type UserProfile,
  formatCurrency,
} from '../types/finance';

interface DashboardViewProps {
  profile: UserProfile;
  incomes: IncomeEntry[];
  expenses: ExpenseEntry[];
  plans: FinancialPlan[];
  contributions: InvestmentContribution[];
  selectedYear: number;
  selectedMonth: number;
  onChangeYear: (y: number) => void;
  onChangeMonth: (m: number) => void;
  onQuickAdd: (kind: 'income' | 'expense') => void;
  onNavigate: (section: NavSection) => void;
  onSeedSample: () => Promise<void>;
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

export function DashboardView({
  profile,
  incomes,
  expenses,
  plans,
  contributions,
  selectedYear,
  selectedMonth,
  onChangeYear,
  onChangeMonth,
  onQuickAdd,
  onNavigate,
  onSeedSample,
}: DashboardViewProps) {
  const [seeding, setSeeding] = useState(false);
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
    [primaryPlan, kpis.totalIncome, kpis.mExpenses, kpis.mContribs]
  );

  const alerts = useMemo(() => {
    if (!profile.alertsEnabled) return [];
    return planRows.filter(
      (r) => r.planned > 0 && r.usagePct >= profile.alertThresholdPct
    );
  }, [planRows, profile.alertsEnabled, profile.alertThresholdPct]);

  const yearsAvailable = useMemo(() => {
    const currentY = new Date().getFullYear();
    const set = new Set<number>([currentY - 1, currentY, currentY + 1]);
    incomes.forEach((i) => set.add(Number(i.date.slice(0, 4))));
    expenses.forEach((e) => set.add(Number(e.date.slice(0, 4))));
    return Array.from(set).filter(Boolean).sort((a, b) => b - a);
  }, [incomes, expenses]);

  const hasAnyData = incomes.length > 0 || expenses.length > 0 || contributions.length > 0;

  const handleSeed = async () => {
    setSeeding(true);
    try {
      await onSeedSample();
    } finally {
      setSeeding(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Period Filters & Quick Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white border border-[#E4E8E5] rounded-xl px-5 py-4">
        <div className="flex flex-wrap items-center gap-3">
          <div>
            <label htmlFor="dash-month" className="sr-only">
              Mês
            </label>
            <select
              id="dash-month"
              value={selectedMonth}
              onChange={(e) => onChangeMonth(Number(e.target.value))}
              className="px-3 py-2 text-sm font-medium bg-[#F7F8F7] border border-[#E4E8E5] rounded-lg text-[#132019] focus:outline-none focus:border-[#14452F]"
            >
              {MONTHS_PT.map((label, idx) => (
                <option key={label} value={idx + 1}>
                  {label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="dash-year" className="sr-only">
              Ano
            </label>
            <select
              id="dash-year"
              value={selectedYear}
              onChange={(e) => onChangeYear(Number(e.target.value))}
              className="px-3 py-2 text-sm font-medium bg-[#F7F8F7] border border-[#E4E8E5] rounded-lg text-[#132019] font-mono-num focus:outline-none focus:border-[#14452F]"
            >
              {yearsAvailable.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </div>
          <span className="text-xs text-[#64746B]">
            Planejamento ativo: <strong className="text-[#132019] font-medium">{primaryPlan ? primaryPlan.name : 'Nenhum'}</strong>
          </span>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={() => onQuickAdd('income')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium border border-[#14452F] text-[#14452F] bg-white rounded-lg hover:bg-[#E7F2EC] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Nova receita
          </button>
          <button
            onClick={() => onQuickAdd('expense')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-[#14452F] text-white rounded-lg hover:bg-[#0F3524] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Nova despesa
          </button>
        </div>
      </div>

      {/* Empty State Onboarding Banner */}
      {!hasAnyData && (
        <div className="bg-white border border-[#E4E8E5] rounded-xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-base font-semibold text-[#132019]">
              Comece registrando sua primeira movimentação
            </h2>
            <p className="text-sm text-[#64746B]">
              Adicione sua renda mensal e despesas do mês ou preencha um conjunto de exemplo para visualizar os gráficos imediatamente.
            </p>
          </div>
          <button
            onClick={handleSeed}
            disabled={seeding}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium bg-[#E7F2EC] text-[#14452F] rounded-lg hover:bg-[#D5E9DD] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Sparkles className="w-4 h-4" />
            {seeding ? 'Preenchendo...' : 'Preencher mês de exemplo'}
          </button>
        </div>
      )}

      {/* Discreet Budget Alerts */}
      {alerts.length > 0 && (
        <div className="bg-amber-50/70 border border-amber-200 rounded-xl px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-4 h-4 text-amber-700 mt-0.5 shrink-0" />
            <div className="text-sm text-[#132019]">
              <span className="font-medium">Atenção ao planejamento: </span>
              {alerts.map((a, i) => (
                <span key={a.label}>
                  {i > 0 ? ' · ' : ''}
                  {a.label} atingiu {a.usagePct.toFixed(0)}% do limite
                  {a.exceeded ? ' (acima do previsto)' : ''}
                </span>
              ))}
            </div>
          </div>
          <button
            onClick={() => onNavigate('planning')}
            className="text-xs font-medium text-[#14452F] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
          >
            Revisar planejamento
          </button>
        </div>
      )}

      {/* 6 Core Financial Indicators */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <div className="bg-white border border-[#E4E8E5] rounded-xl p-5">
          <div className="flex items-center justify-between text-xs text-[#64746B] mb-2">
            <span>Renda mensal total</span>
            <ArrowUpRight className="w-4 h-4 text-[#2E7D5B]" />
          </div>
          <div className="text-2xl font-bold text-[#132019] font-mono-num">
            {formatCurrency(kpis.totalIncome, currency)}
          </div>
          <p className="text-xs text-[#64746B] mt-1.5">
            {kpis.mIncomes.length} {kpis.mIncomes.length === 1 ? 'fonte registrada' : 'fontes registradas'} no mês
          </p>
        </div>

        <div className="bg-white border border-[#E4E8E5] rounded-xl p-5">
          <div className="flex items-center justify-between text-xs text-[#64746B] mb-2">
            <span>Total de despesas do mês</span>
            <ArrowDownRight className="w-4 h-4 text-[#4D5E55]" />
          </div>
          <div className="text-2xl font-bold text-[#132019] font-mono-num">
            {formatCurrency(kpis.totalExpenses, currency)}
          </div>
          <p className="text-xs text-[#64746B] mt-1.5">
            {kpis.mExpenses.length} {kpis.mExpenses.length === 1 ? 'lançamento' : 'lançamentos'} no mês
          </p>
        </div>

        <div className="bg-white border border-[#E4E8E5] rounded-xl p-5">
          <div className="flex items-center justify-between text-xs text-[#64746B] mb-2">
            <span>Saldo disponível</span>
            <Wallet className="w-4 h-4 text-[#14452F]" />
          </div>
          <div
            className={`text-2xl font-bold font-mono-num ${
              kpis.availableBalance >= 0 ? 'text-[#14452F]' : 'text-[#B91C1C]'
            }`}
          >
            {formatCurrency(kpis.availableBalance, currency)}
          </div>
          <p className="text-xs text-[#64746B] mt-1.5">
            {kpis.availableBalance >= 0 ? 'Saldo positivo no período' : 'Despesas superam a renda'}
          </p>
        </div>

        <div className="bg-white border border-[#E4E8E5] rounded-xl p-5">
          <div className="flex items-center justify-between text-xs text-[#64746B] mb-2">
            <span>Total economizado</span>
            <TrendingUp className="w-4 h-4 text-[#2E7D5B]" />
          </div>
          <div className="text-2xl font-bold text-[#132019] font-mono-num">
            {formatCurrency(kpis.totalSaved, currency)}
          </div>
          <p className="text-xs text-[#64746B] mt-1.5">
            Renda retida após despesas de consumo
          </p>
        </div>

        <div className="bg-white border border-[#E4E8E5] rounded-xl p-5">
          <div className="flex items-center justify-between text-xs text-[#64746B] mb-2">
            <span>Renda comprometida</span>
            <span className="font-mono-num text-[#132019] font-medium">
              {kpis.committedPct.toFixed(1)}%
            </span>
          </div>
          <div className="h-2 bg-[#EFF2F0] rounded-full overflow-hidden my-3">
            <div
              style={{ width: `${Math.min(100, Math.max(0, kpis.committedPct))}%` }}
              className={`h-full rounded-full ${
                kpis.committedPct > 90 ? 'bg-[#B91C1C]' : 'bg-[#14452F]'
              }`}
            />
          </div>
          <p className="text-xs text-[#64746B]">
            {kpis.committedPct > 85
              ? 'Margem mensal reduzida'
              : 'Proporção saudável entre renda e gastos'}
          </p>
        </div>

        <div className="bg-white border border-[#E4E8E5] rounded-xl p-5">
          <div className="flex items-center justify-between text-xs text-[#64746B] mb-2">
            <span>Destinado a investimentos</span>
            <span className="font-mono-num text-[#2E7D5B] font-medium">
              {kpis.investedPct.toFixed(1)}%
            </span>
          </div>
          <div className="text-2xl font-bold text-[#132019] font-mono-num">
            {formatCurrency(kpis.totalInvested, currency)}
          </div>
          <p className="text-xs text-[#64746B] mt-1.5">
            Soma de aportes em objetivos e despesas de investimento
          </p>
        </div>
      </div>

      {/* Primary Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-[#E4E8E5] rounded-xl p-6">
          <div className="mb-4">
            <h3 className="text-base font-semibold text-[#132019]">Ganhos e gastos em {selectedYear}</h3>
            <p className="text-xs text-[#64746B]">Comparação mensal entre receitas e despesas</p>
          </div>
          <IncomeVsExpenseBarChart data={series} currency={currency} />
        </div>

        <div className="bg-white border border-[#E4E8E5] rounded-xl p-6">
          <div className="mb-4">
            <h3 className="text-base font-semibold text-[#132019]">Evolução do saldo financeiro</h3>
            <p className="text-xs text-[#64746B]">Saldo líquido mês a mês ao longo de {selectedYear}</p>
          </div>
          <BalanceEvolutionLineChart data={series} currency={currency} />
        </div>
      </div>

      {/* Secondary Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-white border border-[#E4E8E5] rounded-xl p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base font-semibold text-[#132019]">Gastos por categoria</h3>
              <p className="text-xs text-[#64746B]">{MONTHS_PT[selectedMonth - 1]} de {selectedYear}</p>
            </div>
            <button
              onClick={() => onNavigate('expenses')}
              className="text-xs font-medium text-[#14452F] hover:underline cursor-pointer"
            >
              Ver despesas
            </button>
          </div>
          <ExpenseCategoryBreakdown items={kpis.categoryBreakdown} currency={currency} />
        </div>

        <div className="bg-white border border-[#E4E8E5] rounded-xl p-6">
          <div className="mb-4">
            <h3 className="text-base font-semibold text-[#132019]">Evolução da economia mensal</h3>
            <p className="text-xs text-[#64746B]">Capacidade de retenção ao longo do ano</p>
          </div>
          <MonthlySavingsTrendChart data={series} currency={currency} />
        </div>

        <div className="bg-white border border-[#E4E8E5] rounded-xl p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base font-semibold text-[#132019]">Planejado vs. Real</h3>
              <p className="text-xs text-[#64746B]">
                {primaryPlan ? primaryPlan.name : 'Sem plano principal'}
              </p>
            </div>
            <button
              onClick={() => onNavigate('planning')}
              className="text-xs font-medium text-[#14452F] hover:underline cursor-pointer"
            >
              Ajustar
            </button>
          </div>
          <PlanVsActualChart rows={planRows} currency={currency} />
        </div>
      </div>
    </div>
  );
}
