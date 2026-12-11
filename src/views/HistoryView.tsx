import { useMemo, useState } from 'react';
import { Download, FileText, Pencil, Search, Trash2, X } from 'lucide-react';
import {
  exportFinancialReportPDF,
  exportTransactionsToCSV,
  type UnifiedTransactionRow,
} from '../lib/exportUtils';
import {
  deleteContribution,
  deleteExpense,
  deleteIncome,
  updateExpense,
  updateIncome,
} from '../lib/firestoreService';
import { computeMonthlySeries } from '../lib/financeMath';
import {
  type CustomCategory,
  DEFAULT_EXPENSE_CATEGORIES,
  type ExpenseEntry,
  type FinancialPlan,
  type FlowFrequency,
  type IncomeEntry,
  INCOME_ORIGIN_LABELS,
  type InvestmentContribution,
  type InvestmentGoal,
  PAYMENT_METHODS,
  type UserProfile,
  formatCurrency,
  formatDateBR,
} from '../types/finance';

interface HistoryViewProps {
  uid: string;
  profile: UserProfile;
  incomes: IncomeEntry[];
  expenses: ExpenseEntry[];
  contributions: InvestmentContribution[];
  goals: InvestmentGoal[];
  plans: FinancialPlan[];
  customCategories: CustomCategory[];
  onNotify: (msg: string) => void;
}

export function HistoryView({
  uid,
  profile,
  incomes,
  expenses,
  contributions,
  goals,
  plans,
  customCategories,
  onNotify,
}: HistoryViewProps) {
  const currency = profile.currency;
  const [viewMode, setViewMode] = useState<'ledger' | 'summary' | 'plans'>('ledger');
  const [summaryScope, setSummaryScope] = useState<'monthly' | 'annual'>('monthly');
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());

  const [kindFilter, setKindFilter] = useState<'all' | 'Receita' | 'Despesa' | 'Aporte'>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [dateFrom, setDateFrom] = useState<string>('');
  const [dateTo, setDateTo] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Quick inline edit state
  const [editingIncome, setEditingIncome] = useState<IncomeEntry | null>(null);
  const [editingExpense, setEditingExpense] = useState<ExpenseEntry | null>(null);
  const [editAmount, setEditAmount] = useState('');
  const [editDesc, setEditDesc] = useState('');
  const [editDate, setEditDate] = useState('');
  const [editCatOrOrigin, setEditCatOrOrigin] = useState('');
  const [editFreq, setEditFreq] = useState<FlowFrequency>('variavel');
  const [editPayment, setEditPayment] = useState('Pix');

  const allCategories = useMemo(() => {
    const set = new Set<string>(DEFAULT_EXPENSE_CATEGORIES.map((c) => c.name));
    customCategories.forEach((c) => set.add(c.name));
    Object.values(INCOME_ORIGIN_LABELS).forEach((l) => set.add(l));
    return Array.from(set);
  }, [customCategories]);

  const unifiedRows = useMemo<UnifiedTransactionRow[]>(() => {
    const rows: UnifiedTransactionRow[] = [
      ...incomes.map((i) => ({
        id: i.id,
        kind: 'Receita' as const,
        date: i.date,
        description: i.source + (i.description ? ` — ${i.description}` : ''),
        categoryOrOrigin: INCOME_ORIGIN_LABELS[i.originType],
        paymentOrType: i.incomeType === 'fixa' ? 'Fixa' : 'Variável',
        amount: i.amount,
      })),
      ...expenses.map((e) => ({
        id: e.id,
        kind: 'Despesa' as const,
        date: e.date,
        description: e.description,
        categoryOrOrigin: e.category,
        paymentOrType: `${e.expenseType === 'fixa' ? 'Fixa' : 'Variável'} · ${e.paymentMethod}`,
        amount: e.amount,
      })),
      ...contributions.map((c) => ({
        id: c.id,
        kind: 'Aporte' as const,
        date: c.date,
        description: c.goalName,
        categoryOrOrigin: 'Investimentos',
        paymentOrType: 'Aporte em objetivo',
        amount: c.amount,
      })),
    ];

    return rows
      .filter((r) => (kindFilter === 'all' ? true : r.kind === kindFilter))
      .filter((r) => (categoryFilter === 'all' ? true : r.categoryOrOrigin === categoryFilter))
      .filter((r) => (dateFrom ? r.date >= dateFrom : true))
      .filter((r) => (dateTo ? r.date <= dateTo : true))
      .filter((r) => {
        if (!searchQuery.trim()) return true;
        const q = searchQuery.toLowerCase();
        return (
          r.description.toLowerCase().includes(q) ||
          r.categoryOrOrigin.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [incomes, expenses, contributions, kindFilter, categoryFilter, dateFrom, dateTo, searchQuery]);

  const monthlySeries = useMemo(
    () => computeMonthlySeries(incomes, expenses, contributions, selectedYear),
    [incomes, expenses, contributions, selectedYear]
  );

  const annualTotals = useMemo(() => {
    const map = new Map<number, { income: number; expenses: number; invested: number }>();
    incomes.forEach((i) => {
      const y = Number(i.date.slice(0, 4));
      const cur = map.get(y) || { income: 0, expenses: 0, invested: 0 };
      cur.income += i.amount;
      map.set(y, cur);
    });
    expenses.forEach((e) => {
      const y = Number(e.date.slice(0, 4));
      const cur = map.get(y) || { income: 0, expenses: 0, invested: 0 };
      cur.expenses += e.amount;
      if (e.category.toLowerCase() === 'investimentos') cur.invested += e.amount;
      map.set(y, cur);
    });
    contributions.forEach((c) => {
      const y = Number(c.date.slice(0, 4));
      const cur = map.get(y) || { income: 0, expenses: 0, invested: 0 };
      cur.invested += c.amount;
      map.set(y, cur);
    });
    return Array.from(map.entries()).sort((a, b) => b[0] - a[0]);
  }, [incomes, expenses, contributions]);

  const handleExportCSV = () => {
    exportTransactionsToCSV(unifiedRows, currency);
    onNotify('Histórico exportado em CSV.');
  };

  const handleExportPDF = () => {
    const totalIncome = unifiedRows
      .filter((r) => r.kind === 'Receita')
      .reduce((s, r) => s + r.amount, 0);
    const totalExpenses = unifiedRows
      .filter((r) => r.kind === 'Despesa')
      .reduce((s, r) => s + r.amount, 0);
    const totalInvested = unifiedRows
      .filter((r) => r.kind === 'Aporte')
      .reduce((s, r) => s + r.amount, 0);

    exportFinancialReportPDF({
      userName: profile.name,
      periodLabel: dateFrom || dateTo ? `${dateFrom || 'Início'} a ${dateTo || 'Hoje'}` : 'Histórico Geral',
      currency,
      totalIncome,
      totalExpenses,
      totalInvested,
      balance: totalIncome - totalExpenses,
      incomes: incomes.filter((i) => unifiedRows.some((r) => r.id === i.id && r.kind === 'Receita')),
      expenses: expenses.filter((e) => unifiedRows.some((r) => r.id === e.id && r.kind === 'Despesa')),
      contributions: contributions.filter((c) => unifiedRows.some((r) => r.id === c.id && r.kind === 'Aporte')),
    });
    onNotify('Relatório exportado em PDF.');
  };

  const startEditRow = (row: UnifiedTransactionRow) => {
    if (row.kind === 'Receita') {
      const inc = incomes.find((i) => i.id === row.id);
      if (!inc) return;
      setEditingExpense(null);
      setEditingIncome(inc);
      setEditDesc(inc.source);
      setEditAmount(String(inc.amount));
      setEditDate(inc.date);
      setEditFreq(inc.incomeType);
    } else if (row.kind === 'Despesa') {
      const exp = expenses.find((e) => e.id === row.id);
      if (!exp) return;
      setEditingIncome(null);
      setEditingExpense(exp);
      setEditDesc(exp.description);
      setEditAmount(String(exp.amount));
      setEditDate(exp.date);
      setEditCatOrOrigin(exp.category);
      setEditFreq(exp.expenseType);
      setEditPayment(exp.paymentMethod);
    }
  };

  const handleSaveEdit = async () => {
    const parsed = Number(editAmount.replace(',', '.'));
    if (!Number.isFinite(parsed) || parsed <= 0) return;
    if (editingIncome) {
      await updateIncome(uid, editingIncome.id, {
        source: editDesc,
        originType: editingIncome.originType,
        description: editingIncome.description,
        amount: parsed,
        incomeType: editFreq,
        date: editDate,
        notes: editingIncome.notes,
      });
      setEditingIncome(null);
      onNotify('Receita atualizada.');
    } else if (editingExpense) {
      await updateExpense(uid, editingExpense.id, {
        description: editDesc,
        amount: parsed,
        category: editCatOrOrigin,
        date: editDate,
        expenseType: editFreq,
        paymentMethod: editPayment,
        notes: editingExpense.notes,
      });
      setEditingExpense(null);
      onNotify('Despesa atualizada.');
    }
  };

  const handleDeleteRow = async (row: UnifiedTransactionRow) => {
    if (row.kind === 'Receita') {
      await deleteIncome(uid, row.id);
      onNotify('Receita excluída.');
    } else if (row.kind === 'Despesa') {
      await deleteExpense(uid, row.id);
      onNotify('Despesa excluída.');
    } else {
      const c = contributions.find((item) => item.id === row.id);
      if (c) {
        await deleteContribution(uid, c, goals.find((g) => g.id === c.goalId));
        onNotify('Aporte excluído.');
      }
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#132019]">Histórico financeiro</h2>
          <p className="text-sm text-[#64746B]">
            Consulte todas as receitas, despesas, aportes, evolução mensal e planejamentos anteriores.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={handleExportCSV}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-[#E4E8E5] bg-white text-xs font-medium text-[#132019] rounded-lg hover:bg-[#F7F8F7] cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5 text-[#14452F]" />
            Exportar CSV
          </button>
          <button
            onClick={handleExportPDF}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#14452F] text-white text-xs font-medium rounded-lg hover:bg-[#0F3524] cursor-pointer whitespace-nowrap"
          >
            <FileText className="w-3.5 h-3.5" />
            Exportar PDF
          </button>
        </div>
      </div>

      {/* Sub-navigation Tabs */}
      <div className="inline-flex items-center gap-1 p-1 bg-[#EAEFEA] rounded-lg">
        {[
          { key: 'ledger', label: 'Movimentações' },
          { key: 'summary', label: 'Evolução mensal e anual' },
          { key: 'plans', label: 'Planejamentos salvos' },
        ].map((tab) => (
          <button
            key={tab.key}
            onClick={() => setViewMode(tab.key as 'ledger' | 'summary' | 'plans')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
              viewMode === tab.key ? 'bg-white text-[#132019] shadow-sm' : 'text-[#4D5E55]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Inline Edit Box */}
      {(editingIncome || editingExpense) && (
        <div className="bg-white border border-[#14452F]/40 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-[#132019]">
              Editar {editingIncome ? 'receita' : 'despesa'}
            </h3>
            <button
              onClick={() => {
                setEditingIncome(null);
                setEditingExpense(null);
              }}
              className="p-1 text-[#64746B] hover:text-[#132019] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <input
              type="text"
              value={editDesc}
              onChange={(e) => setEditDesc(e.target.value)}
              className="px-3 py-2 text-sm border border-[#E4E8E5] rounded-lg"
            />
            <input
              type="number"
              step="0.01"
              value={editAmount}
              onChange={(e) => setEditAmount(e.target.value)}
              className="px-3 py-2 text-sm border border-[#E4E8E5] rounded-lg font-mono-num"
            />
            <input
              type="date"
              value={editDate}
              onChange={(e) => setEditDate(e.target.value)}
              className="px-3 py-2 text-sm border border-[#E4E8E5] rounded-lg font-mono-num"
            />
            {editingExpense && (
              <select
                value={editCatOrOrigin}
                onChange={(e) => setEditCatOrOrigin(e.target.value)}
                className="px-3 py-2 text-sm border border-[#E4E8E5] rounded-lg bg-white"
              >
                {DEFAULT_EXPENSE_CATEGORIES.map((c) => (
                  <option key={c.name} value={c.name}>
                    {c.name}
                  </option>
                ))}
                {customCategories.map((c) => (
                  <option key={c.id} value={c.name}>
                    {c.name}
                  </option>
                ))}
              </select>
            )}
          </div>
          <div className="flex justify-end gap-2">
            <button
              onClick={() => {
                setEditingIncome(null);
                setEditingExpense(null);
              }}
              className="px-3 py-1.5 text-xs text-[#64746B] cursor-pointer"
            >
              Cancelar
            </button>
            <button
              onClick={handleSaveEdit}
              className="px-4 py-1.5 text-xs font-medium bg-[#14452F] text-white rounded-lg cursor-pointer"
            >
              Salvar
            </button>
          </div>
        </div>
      )}

      {viewMode === 'ledger' && (
        <div className="bg-white border border-[#E4E8E5] rounded-xl overflow-hidden">
          <div className="p-4 border-b border-[#E4E8E5] grid grid-cols-1 md:grid-cols-12 gap-3">
            <div className="md:col-span-4 relative">
              <Search className="w-4 h-4 text-[#64746B] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Pesquisar por descrição ou categoria..."
                className="w-full pl-9 pr-3 py-2 text-xs border border-[#E4E8E5] rounded-lg focus:outline-none focus:border-[#14452F]"
              />
            </div>

            <select
              value={kindFilter}
              onChange={(e) =>
                setKindFilter(e.target.value as 'all' | 'Receita' | 'Despesa' | 'Aporte')
              }
              className="md:col-span-2 px-3 py-2 text-xs border border-[#E4E8E5] rounded-lg bg-white"
            >
              <option value="all">Todos os tipos</option>
              <option value="Receita">Receitas</option>
              <option value="Despesa">Despesas</option>
              <option value="Aporte">Aportes</option>
            </select>

            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="md:col-span-2 px-3 py-2 text-xs border border-[#E4E8E5] rounded-lg bg-white"
            >
              <option value="all">Todas categorias</option>
              {allCategories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>

            <input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              aria-label="Data inicial"
              className="md:col-span-2 px-2.5 py-2 text-xs border border-[#E4E8E5] rounded-lg font-mono-num"
            />

            <input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              aria-label="Data final"
              className="md:col-span-2 px-2.5 py-2 text-xs border border-[#E4E8E5] rounded-lg font-mono-num"
            />
          </div>

          {unifiedRows.length === 0 ? (
            <div className="p-10 text-center text-sm text-[#64746B]">
              Nenhum registro encontrado para os filtros aplicados.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#E4E8E5] text-xs font-medium text-[#64746B]">
                    <th className="py-3 px-4">Data</th>
                    <th className="py-3 px-4">Tipo</th>
                    <th className="py-3 px-4">Descrição</th>
                    <th className="py-3 px-4">Categoria / Origem</th>
                    <th className="py-3 px-4">Modalidade</th>
                    <th className="py-3 px-4 text-right">Valor</th>
                    <th className="py-3 px-4 text-right">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F0F3F1] text-sm">
                  {unifiedRows.map((row) => (
                    <tr key={`${row.kind}-${row.id}`} className="hover:bg-[#F9FAF9]">
                      <td className="py-3 px-4 font-mono-num text-xs text-[#4D5E55] whitespace-nowrap">
                        {formatDateBR(row.date)}
                      </td>
                      <td className="py-3 px-4 text-xs font-medium text-[#132019]">{row.kind}</td>
                      <td className="py-3 px-4 text-[#132019]">{row.description}</td>
                      <td className="py-3 px-4 text-xs text-[#4D5E55]">{row.categoryOrOrigin}</td>
                      <td className="py-3 px-4 text-xs text-[#64746B]">{row.paymentOrType}</td>
                      <td
                        className={`py-3 px-4 text-right font-mono-num font-semibold whitespace-nowrap ${
                          row.kind === 'Receita'
                            ? 'text-[#14452F]'
                            : row.kind === 'Aporte'
                            ? 'text-[#2E7D5B]'
                            : 'text-[#132019]'
                        }`}
                      >
                        {row.kind === 'Despesa' ? '- ' : '+ '}
                        {formatCurrency(row.amount, currency)}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        {row.kind !== 'Aporte' && (
                          <button
                            onClick={() => startEditRow(row)}
                            className="p-1.5 text-[#64746B] hover:text-[#14452F] cursor-pointer"
                            title="Editar"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <button
                          onClick={() => handleDeleteRow(row)}
                          className="p-1.5 text-[#64746B] hover:text-red-700 cursor-pointer ml-1"
                          title="Excluir"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {viewMode === 'summary' && (
        <div className="bg-white border border-[#E4E8E5] rounded-xl p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex items-center gap-1 p-1 bg-[#F2F4F2] rounded-lg">
              <button
                onClick={() => setSummaryScope('monthly')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                  summaryScope === 'monthly' ? 'bg-white text-[#132019] shadow-sm' : 'text-[#64746B]'
                }`}
              >
                Relatório mensal ({selectedYear})
              </button>
              <button
                onClick={() => setSummaryScope('annual')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                  summaryScope === 'annual' ? 'bg-white text-[#132019] shadow-sm' : 'text-[#64746B]'
                }`}
              >
                Consolidado anual
              </button>
            </div>

            {summaryScope === 'monthly' && (
              <select
                value={selectedYear}
                onChange={(e) => setSelectedYear(Number(e.target.value))}
                className="px-3 py-1.5 text-xs font-mono-num border border-[#E4E8E5] rounded-lg bg-white"
              >
                {[selectedYear - 1, selectedYear, selectedYear + 1].map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
            )}
          </div>

          {summaryScope === 'monthly' ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#E4E8E5] text-xs text-[#64746B]">
                    <th className="py-2.5 px-3">Mês</th>
                    <th className="py-2.5 px-3 text-right">Receitas</th>
                    <th className="py-2.5 px-3 text-right">Despesas</th>
                    <th className="py-2.5 px-3 text-right">Saldo mensal</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F0F3F1] text-sm">
                  {monthlySeries.map((m) => (
                    <tr key={m.monthKey}>
                      <td className="py-2.5 px-3 font-medium text-[#132019] capitalize">{m.label}</td>
                      <td className="py-2.5 px-3 text-right font-mono-num text-[#14452F]">
                        {formatCurrency(m.income, currency)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono-num text-[#132019]">
                        {formatCurrency(m.expenses, currency)}
                      </td>
                      <td
                        className={`py-2.5 px-3 text-right font-mono-num font-semibold ${
                          m.balance >= 0 ? 'text-[#2E7D5B]' : 'text-[#B91C1C]'
                        }`}
                      >
                        {formatCurrency(m.balance, currency)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#E4E8E5] text-xs text-[#64746B]">
                    <th className="py-2.5 px-3">Ano</th>
                    <th className="py-2.5 px-3 text-right">Receitas totais</th>
                    <th className="py-2.5 px-3 text-right">Despesas totais</th>
                    <th className="py-2.5 px-3 text-right">Investimentos</th>
                    <th className="py-2.5 px-3 text-right">Resultado anual</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F0F3F1] text-sm">
                  {annualTotals.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-8 text-center text-[#64746B]">
                        Sem registros anuais disponíveis.
                      </td>
                    </tr>
                  ) : (
                    annualTotals.map(([year, t]) => (
                      <tr key={year}>
                        <td className="py-2.5 px-3 font-mono-num font-semibold text-[#132019]">{year}</td>
                        <td className="py-2.5 px-3 text-right font-mono-num text-[#14452F]">
                          {formatCurrency(t.income, currency)}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono-num text-[#132019]">
                          {formatCurrency(t.expenses, currency)}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono-num text-[#2E7D5B]">
                          {formatCurrency(t.invested, currency)}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono-num font-semibold text-[#132019]">
                          {formatCurrency(t.income - t.expenses, currency)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {viewMode === 'plans' && (
        <div className="bg-white border border-[#E4E8E5] rounded-xl p-6 space-y-4">
          <h3 className="text-base font-semibold text-[#132019]">
            Histórico de métodos de planejamento
          </h3>
          {plans.length === 0 ? (
            <p className="text-sm text-[#64746B]">Nenhum planejamento registrado.</p>
          ) : (
            <div className="divide-y divide-[#F0F3F1]">
              {plans.map((p) => (
                <div key={p.id} className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold text-[#132019]">
                      {p.name} {p.isPrimary ? '· Principal' : ''}
                    </p>
                    <p className="text-xs text-[#64746B]">
                      {p.allocations
                        .map((a) =>
                          `${a.label}: ${
                            p.mode === 'percentage' ? `${a.value}%` : formatCurrency(a.value, currency)
                          }`
                        )
                        .join(' · ')}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
