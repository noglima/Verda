import { useMemo, useState, type FormEvent } from 'react';
import { AlertTriangle, CheckCircle2, Pencil, Plus, Star, Trash2, X } from 'lucide-react';
import { createPlan, deletePlan, setPrimaryPlan, updatePlan } from '../lib/firestoreService';
import { computeMonthKPIs, computePlanComparison } from '../lib/financeMath';
import {
  type CurrencyCode,
  type CustomCategory,
  DEFAULT_EXPENSE_CATEGORIES,
  type ExpenseEntry,
  type FinancialPlan,
  type IncomeEntry,
  type InvestmentContribution,
  type PlanAllocation,
  type PlanMode,
  VALIDATION_LIMITS,
  formatCurrency,
  getCurrentMonthKey,
} from '../types/finance';

interface PlanningViewProps {
  uid: string;
  currency: CurrencyCode;
  plans: FinancialPlan[];
  incomes: IncomeEntry[];
  expenses: ExpenseEntry[];
  contributions: InvestmentContribution[];
  customCategories: CustomCategory[];
  onNotify: (msg: string) => void;
}

const DEFAULT_PERCENTAGE_ALLOCS: PlanAllocation[] = [
  {
    label: 'Necessidades básicas',
    value: 50,
    categories: ['Moradia', 'Alimentação', 'Transporte', 'Saúde', 'Educação'],
  },
  {
    label: 'Estilo de vida e lazer',
    value: 30,
    categories: ['Lazer', 'Assinaturas', 'Compras', 'Outros'],
  },
  {
    label: 'Investimentos e reservas',
    value: 20,
    categories: ['Investimentos'],
  },
];

const DEFAULT_FIXED_ALLOCS: PlanAllocation[] = [
  { label: 'Moradia', value: 1500, categories: ['Moradia'] },
  { label: 'Alimentação', value: 800, categories: ['Alimentação'] },
  { label: 'Transporte', value: 400, categories: ['Transporte'] },
  { label: 'Lazer', value: 300, categories: ['Lazer'] },
  { label: 'Investimentos', value: 500, categories: ['Investimentos'] },
];

export function PlanningView({
  uid,
  currency,
  plans,
  incomes,
  expenses,
  contributions,
  customCategories,
  onNotify,
}: PlanningViewProps) {
  const [selectedPlanId, setSelectedPlanId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [name, setName] = useState('');
  const [mode, setMode] = useState<PlanMode>('percentage');
  const [isPrimary, setIsPrimary] = useState(false);
  const [allocations, setAllocations] = useState<PlanAllocation[]>(DEFAULT_PERCENTAGE_ALLOCS);

  const monthKey = getCurrentMonthKey();
  const kpis = useMemo(
    () => computeMonthKPIs(incomes, expenses, contributions, monthKey),
    [incomes, expenses, contributions, monthKey]
  );

  const allCategories = useMemo(() => {
    const names = new Set<string>(DEFAULT_EXPENSE_CATEGORIES.map((c) => c.name));
    customCategories.forEach((c) => names.add(c.name));
    return Array.from(names);
  }, [customCategories]);

  const activePlan = useMemo(() => {
    if (selectedPlanId) {
      const found = plans.find((p) => p.id === selectedPlanId);
      if (found) return found;
    }
    return plans.find((p) => p.isPrimary) || plans[0];
  }, [plans, selectedPlanId]);

  const comparison = useMemo(
    () =>
      computePlanComparison(
        activePlan,
        kpis.totalIncome,
        kpis.mExpenses,
        kpis.mContribs
      ),
    [activePlan, kpis]
  );

  const totalPercentage = useMemo(
    () => allocations.reduce((s, a) => s + Number(a.value || 0), 0),
    [allocations]
  );

  const totalFixedPlanned = useMemo(
    () => allocations.reduce((s, a) => s + Number(a.value || 0), 0),
    [allocations]
  );

  const openCreate = (initialMode: PlanMode = 'percentage') => {
    setEditingId(null);
    setName(initialMode === 'percentage' ? 'Meu Plano Percentual' : 'Orçamento por Valor Fixo');
    setMode(initialMode);
    setIsPrimary(plans.length === 0);
    setAllocations(
      initialMode === 'percentage'
        ? DEFAULT_PERCENTAGE_ALLOCS.map((a) => ({ ...a, categories: [...a.categories] }))
        : DEFAULT_FIXED_ALLOCS.map((a) => ({ ...a, categories: [...a.categories] }))
    );
    setFormError(null);
    setShowForm(true);
  };

  const openEdit = (plan: FinancialPlan) => {
    setEditingId(plan.id);
    setName(plan.name);
    setMode(plan.mode);
    setIsPrimary(plan.isPrimary);
    setAllocations(plan.allocations.map((a) => ({ ...a, categories: [...a.categories] })));
    setFormError(null);
    setShowForm(true);
  };

  const handleModeSwitch = (nextMode: PlanMode) => {
    setMode(nextMode);
    if (!editingId) {
      setAllocations(
        nextMode === 'percentage'
          ? DEFAULT_PERCENTAGE_ALLOCS.map((a) => ({ ...a, categories: [...a.categories] }))
          : DEFAULT_FIXED_ALLOCS.map((a) => ({ ...a, categories: [...a.categories] }))
      );
    }
  };

  const addAllocationRow = () => {
    if (allocations.length >= VALIDATION_LIMITS.ALLOCATIONS_MAX) return;
    setAllocations((prev) => [...prev, { label: 'Nova categoria', value: 0, categories: [] }]);
  };

  const removeAllocationRow = (idx: number) => {
    if (allocations.length <= 1) return;
    setAllocations((prev) => prev.filter((_, i) => i !== idx));
  };

  const updateAllocationField = (idx: number, field: 'label' | 'value', val: string) => {
    setAllocations((prev) =>
      prev.map((item, i) => {
        if (i !== idx) return item;
        if (field === 'label') return { ...item, label: val };
        return { ...item, value: Math.max(0, Number(val) || 0) };
      })
    );
  };

  const toggleCategoryInAllocation = (idx: number, catName: string) => {
    setAllocations((prev) =>
      prev.map((item, i) => {
        if (i !== idx) return item;
        const exists = item.categories.includes(catName);
        return {
          ...item,
          categories: exists
            ? item.categories.filter((c) => c !== catName)
            : [...item.categories, catName],
        };
      })
    );
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setFormError('Informe um nome para este método de planejamento.');
      return;
    }
    if (allocations.some((a) => !a.label.trim())) {
      setFormError('Todas as divisões precisam de um nome.');
      return;
    }
    if (mode === 'percentage' && Math.abs(totalPercentage - 100) > 0.01) {
      setFormError(
        `A soma dos percentuais está em ${totalPercentage.toFixed(1)}%. Ajuste para totalizar exatamente 100%.`
      );
      return;
    }

    setSaving(true);
    setFormError(null);
    try {
      const payload = {
        name: name.trim(),
        mode,
        isPrimary,
        allocations,
      };
      if (editingId) {
        await updatePlan(uid, editingId, payload, plans);
        onNotify('Planejamento atualizado com sucesso.');
      } else {
        await createPlan(uid, payload, plans);
        onNotify('Novo método de planejamento criado.');
      }
      setShowForm(false);
    } catch {
      setFormError('Não foi possível salvar o planejamento.');
    } finally {
      setSaving(false);
    }
  };

  const handleSetPrimary = async (planId: string) => {
    await setPrimaryPlan(uid, planId, plans);
    setSelectedPlanId(planId);
    onNotify('Planejamento principal atualizado.');
  };

  const handleDelete = async (planId: string) => {
    await deletePlan(uid, planId);
    if (selectedPlanId === planId) setSelectedPlanId(null);
    onNotify('Planejamento excluído.');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#132019]">Planejamento financeiro</h2>
          <p className="text-sm text-[#64746B]">
            Crie métodos personalizados por porcentagem ou valores fixos e compare com seus gastos reais do mês.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            onClick={() => openCreate('fixed')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 border border-[#E4E8E5] bg-white text-[#132019] text-sm font-medium rounded-lg hover:bg-[#F7F8F7] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4 text-[#14452F]" />
            Por valor fixo
          </button>
          <button
            onClick={() => openCreate('percentage')}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-[#14452F] text-white text-sm font-medium rounded-lg hover:bg-[#0F3524] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Por porcentagem
          </button>
        </div>
      </div>

      {/* Create / Edit Plan Form */}
      {showForm && (
        <div className="bg-white border border-[#14452F]/30 rounded-xl p-6 space-y-5">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-semibold text-[#132019]">
              {editingId ? 'Editar método de planejamento' : 'Novo método de planejamento'}
            </h3>
            <button
              onClick={() => setShowForm(false)}
              className="p-1.5 text-[#64746B] hover:text-[#132019] rounded-lg cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {formError && (
            <div className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#4D5E55] mb-1.5">
                  Nome do método *
                </label>
                <input
                  type="text"
                  required
                  maxLength={VALIDATION_LIMITS.PLAN_NAME_MAX}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ex: Plano 50-30-20, Orçamento Essencial"
                  className="w-full px-3.5 py-2 text-sm border border-[#E4E8E5] rounded-lg focus:outline-none focus:border-[#14452F]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#4D5E55] mb-1.5">
                  Modelo de distribuição
                </label>
                <div className="flex items-center gap-1 p-1 bg-[#F2F4F2] rounded-lg">
                  <button
                    type="button"
                    onClick={() => handleModeSwitch('percentage')}
                    className={`flex-1 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                      mode === 'percentage' ? 'bg-white text-[#132019] shadow-sm' : 'text-[#64746B]'
                    }`}
                  >
                    Porcentagem (%)
                  </button>
                  <button
                    type="button"
                    onClick={() => handleModeSwitch('fixed')}
                    className={`flex-1 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                      mode === 'fixed' ? 'bg-white text-[#132019] shadow-sm' : 'text-[#64746B]'
                    }`}
                  >
                    Valores fixos
                  </button>
                </div>
              </div>

              <div className="flex items-end pb-1.5">
                <label className="inline-flex items-center gap-2 text-sm text-[#132019] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isPrimary}
                    onChange={(e) => setIsPrimary(e.target.checked)}
                    className="w-4 h-4 accent-[#14452F] rounded"
                  />
                  Definir como planejamento principal
                </label>
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-[#4D5E55]">
                  Divisões e categorias vinculadas
                </span>
                {mode === 'percentage' ? (
                  <span
                    className={`text-xs font-mono-num font-semibold ${
                      Math.abs(totalPercentage - 100) < 0.01 ? 'text-[#2E7D5B]' : 'text-[#B91C1C]'
                    }`}
                  >
                    Soma atual: {totalPercentage.toFixed(1)}% (meta: 100%)
                  </span>
                ) : (
                  <span className="text-xs font-mono-num font-semibold text-[#132019]">
                    Total planejado: {formatCurrency(totalFixedPlanned, currency)}
                  </span>
                )}
              </div>

              {allocations.map((alloc, idx) => (
                <div
                  key={idx}
                  className="p-4 border border-[#E4E8E5] rounded-xl bg-[#FAFBF9] space-y-3"
                >
                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                    <input
                      type="text"
                      required
                      maxLength={80}
                      value={alloc.label}
                      onChange={(e) => updateAllocationField(idx, 'label', e.target.value)}
                      placeholder="Nome do bloco ou categoria"
                      className="flex-1 px-3 py-2 text-sm bg-white border border-[#E4E8E5] rounded-lg focus:outline-none focus:border-[#14452F]"
                    />
                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        step={mode === 'percentage' ? '0.5' : '1'}
                        min="0"
                        value={alloc.value}
                        onChange={(e) => updateAllocationField(idx, 'value', e.target.value)}
                        className="w-32 px-3 py-2 text-sm bg-white border border-[#E4E8E5] rounded-lg font-mono-num text-right focus:outline-none focus:border-[#14452F]"
                      />
                      <span className="text-xs font-mono-num text-[#64746B] w-8">
                        {mode === 'percentage' ? '%' : currency}
                      </span>
                      <button
                        type="button"
                        onClick={() => removeAllocationRow(idx)}
                        disabled={allocations.length <= 1}
                        className="p-1.5 text-[#64746B] hover:text-red-700 disabled:opacity-30 cursor-pointer"
                        title="Remover divisão"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[11px] text-[#64746B] mr-1">Vincular despesas:</span>
                    {allCategories.map((cat) => {
                      const active = alloc.categories.includes(cat);
                      return (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => toggleCategoryInAllocation(idx, cat)}
                          className={`px-2 py-1 text-[11px] rounded-md border transition-colors cursor-pointer ${
                            active
                              ? 'bg-[#14452F] text-white border-[#14452F]'
                              : 'bg-white text-[#4D5E55] border-[#E4E8E5] hover:border-[#14452F]/40'
                          }`}
                        >
                          {cat}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}

              <button
                type="button"
                onClick={addAllocationRow}
                disabled={allocations.length >= VALIDATION_LIMITS.ALLOCATIONS_MAX}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#14452F] hover:underline cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Adicionar divisão
              </button>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2 border-t border-[#E4E8E5]">
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="px-4 py-2 text-sm text-[#4D5E55] cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2 bg-[#14452F] text-white text-sm font-medium rounded-lg hover:bg-[#0F3524] disabled:opacity-60 cursor-pointer"
              >
                {saving ? 'Salvando...' : editingId ? 'Salvar alterações' : 'Criar planejamento'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Plans List + Comparison */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 space-y-3">
          <h3 className="text-sm font-semibold text-[#132019]">Métodos cadastrados</h3>
          {plans.length === 0 ? (
            <div className="bg-white border border-[#E4E8E5] rounded-xl p-6 text-center">
              <p className="text-sm font-medium text-[#132019] mb-1">Nenhum método criado</p>
              <p className="text-xs text-[#64746B] mb-4">
                Crie um planejamento por porcentagem ou valores fixos para acompanhar seus limites.
              </p>
              <button
                onClick={() => openCreate('percentage')}
                className="px-4 py-2 text-xs font-medium bg-[#14452F] text-white rounded-lg cursor-pointer"
              >
                Criar primeiro planejamento
              </button>
            </div>
          ) : (
            plans.map((plan) => {
              const selected = activePlan?.id === plan.id;
              return (
                <div
                  key={plan.id}
                  onClick={() => setSelectedPlanId(plan.id)}
                  className={`bg-white border rounded-xl p-4 transition-colors cursor-pointer ${
                    selected ? 'border-[#14452F]' : 'border-[#E4E8E5] hover:border-[#B9C4BC]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-sm text-[#132019]">{plan.name}</span>
                        {plan.isPrimary && (
                          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#14452F]">
                            <Star className="w-3 h-3 fill-[#14452F]" />
                            Principal
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-[#64746B] mt-0.5">
                        {plan.mode === 'percentage' ? 'Distribuição percentual' : 'Valores fixos'} ·{' '}
                        {plan.allocations.length} divisões
                      </p>
                    </div>

                    <div
                      className="flex items-center gap-1"
                      onClick={(e) => e.stopPropagation()}
                    >
                      {!plan.isPrimary && (
                        <button
                          onClick={() => handleSetPrimary(plan.id)}
                          className="px-2 py-1 text-[11px] font-medium text-[#14452F] hover:bg-[#E7F2EC] rounded cursor-pointer"
                        >
                          Tornar principal
                        </button>
                      )}
                      <button
                        onClick={() => openEdit(plan)}
                        className="p-1.5 text-[#64746B] hover:text-[#14452F] rounded cursor-pointer"
                        title="Editar"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleDelete(plan.id)}
                        className="p-1.5 text-[#64746B] hover:text-red-700 rounded cursor-pointer"
                        title="Excluir"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Plan vs Actual Comparison Panel */}
        <div className="lg:col-span-7 bg-white border border-[#E4E8E5] rounded-xl p-6">
          {activePlan ? (
            <div className="space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-[#E4E8E5]">
                <div>
                  <h3 className="text-base font-semibold text-[#132019]">
                    Acompanhamento do mês atual · {activePlan.name}
                  </h3>
                  <p className="text-xs text-[#64746B]">
                    Baseado na renda registrada este mês:{' '}
                    <span className="font-mono-num font-medium text-[#132019]">
                      {formatCurrency(kpis.totalIncome, currency)}
                    </span>
                  </p>
                </div>
                {activePlan.mode === 'percentage' && kpis.totalIncome === 0 && (
                  <span className="text-xs text-amber-700">
                    Registre sua renda do mês para calcular os valores em {currency}.
                  </span>
                )}
              </div>

              <div className="space-y-4">
                {comparison.map((row) => (
                  <div key={row.label} className="space-y-2">
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <span className="text-sm font-medium text-[#132019]">{row.label}</span>
                        <div className="flex items-center gap-2 text-xs text-[#64746B]">
                          {row.exceeded ? (
                            <span className="inline-flex items-center gap-1 text-[#B91C1C] font-medium">
                              <AlertTriangle className="w-3.5 h-3.5" />
                              Acima do limite em {formatCurrency(row.actual - row.planned, currency)}
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-[#2E7D5B]">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              Dentro do planejado ({row.usagePct.toFixed(0)}%)
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="text-right font-mono-num text-xs">
                        <div className="font-semibold text-[#132019]">
                          {formatCurrency(row.actual, currency)}
                        </div>
                        <div className="text-[#64746B]">
                          de {formatCurrency(row.planned, currency)}
                        </div>
                      </div>
                    </div>

                    <div className="h-2.5 w-full bg-[#EFF2F0] rounded-full overflow-hidden">
                      <div
                        style={{ width: `${Math.min(100, Math.max(0, row.usagePct))}%` }}
                        className={`h-full rounded-full transition-all duration-300 ${
                          row.exceeded ? 'bg-[#B91C1C]' : 'bg-[#14452F]'
                        }`}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="py-12 text-center text-sm text-[#64746B]">
              Selecione ou crie um planejamento para comparar seus limites com os gastos reais.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
