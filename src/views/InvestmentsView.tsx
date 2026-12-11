import { useMemo, useState, type FormEvent } from 'react';
import { Calculator, Info, Pencil, Plus, Target, Trash2, X } from 'lucide-react';
import {
  createGoal,
  deleteContribution,
  deleteGoal,
  recordContribution,
  updateGoal,
} from '../lib/firestoreService';
import {
  type CurrencyCode,
  GOAL_CATEGORIES,
  type InvestmentContribution,
  type InvestmentGoal,
  VALIDATION_LIMITS,
  formatCurrency,
  formatDateBR,
  getTodayDateStr,
} from '../types/finance';

interface InvestmentsViewProps {
  uid: string;
  currency: CurrencyCode;
  goals: InvestmentGoal[];
  contributions: InvestmentContribution[];
  onNotify: (msg: string) => void;
}

export function InvestmentsView({
  uid,
  currency,
  goals,
  contributions,
  onNotify,
}: InvestmentsViewProps) {
  const [showGoalForm, setShowGoalForm] = useState(false);
  const [editingGoalId, setEditingGoalId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [name, setName] = useState('');
  const [category, setCategory] = useState<string>(GOAL_CATEGORIES[0]);
  const [targetAmount, setTargetAmount] = useState('');
  const [currentAmount, setCurrentAmount] = useState('0');
  const [monthlyTarget, setMonthlyTarget] = useState('');
  const [deadline, setDeadline] = useState(`${new Date().getFullYear() + 2}-12-31`);
  const [notes, setNotes] = useState('');

  // Contribution modal state
  const [contribGoal, setContribGoal] = useState<InvestmentGoal | null>(null);
  const [contribAmount, setContribAmount] = useState('');
  const [contribDate, setContribDate] = useState(getTodayDateStr());
  const [contribNotes, setContribNotes] = useState('');

  // Simulator state
  const [simInitial, setSimInitial] = useState('2000');
  const [simMonthly, setSimMonthly] = useState('500');
  const [simAnnualRate, setSimAnnualRate] = useState('10');
  const [simMonths, setSimMonths] = useState('60');

  const totalAccumulated = useMemo(
    () => goals.reduce((s, g) => s + g.currentAmount, 0),
    [goals]
  );
  const totalTarget = useMemo(
    () => goals.reduce((s, g) => s + g.targetAmount, 0),
    [goals]
  );
  const totalMonthlyPlanned = useMemo(
    () => goals.reduce((s, g) => s + g.monthlyTarget, 0),
    [goals]
  );

  const openCreateGoal = () => {
    setEditingGoalId(null);
    setName('');
    setCategory(GOAL_CATEGORIES[0]);
    setTargetAmount('');
    setCurrentAmount('0');
    setMonthlyTarget('');
    setDeadline(`${new Date().getFullYear() + 2}-12-31`);
    setNotes('');
    setFormError(null);
    setShowGoalForm(true);
  };

  const openEditGoal = (g: InvestmentGoal) => {
    setEditingGoalId(g.id);
    setName(g.name);
    setCategory(g.category);
    setTargetAmount(String(g.targetAmount));
    setCurrentAmount(String(g.currentAmount));
    setMonthlyTarget(String(g.monthlyTarget));
    setDeadline(g.deadline);
    setNotes(g.notes);
    setFormError(null);
    setShowGoalForm(true);
  };

  const handleGoalSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const targetVal = Number(targetAmount.replace(',', '.'));
    const currentVal = Number(currentAmount.replace(',', '.')) || 0;
    const monthlyVal = Number(monthlyTarget.replace(',', '.')) || 0;

    if (!name.trim()) {
      setFormError('Informe o nome do objetivo.');
      return;
    }
    if (!Number.isFinite(targetVal) || targetVal <= 0) {
      setFormError('Informe um valor desejado válido.');
      return;
    }

    setSaving(true);
    setFormError(null);
    try {
      const payload = {
        name: name.trim(),
        category,
        targetAmount: targetVal,
        currentAmount: Math.max(0, currentVal),
        monthlyTarget: Math.max(0, monthlyVal),
        deadline,
        notes: notes.trim(),
      };
      if (editingGoalId) {
        await updateGoal(uid, editingGoalId, payload);
        onNotify('Objetivo atualizado com sucesso.');
      } else {
        await createGoal(uid, payload);
        onNotify('Novo objetivo de investimento criado.');
      }
      setShowGoalForm(false);
    } catch {
      setFormError('Não foi possível salvar o objetivo.');
    } finally {
      setSaving(false);
    }
  };

  const handleContributionSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!contribGoal) return;
    const val = Number(contribAmount.replace(',', '.'));
    if (!Number.isFinite(val) || val <= 0) return;
    await recordContribution(uid, contribGoal, {
      amount: val,
      date: contribDate,
      notes: contribNotes,
    });
    setContribGoal(null);
    setContribAmount('');
    setContribNotes('');
    onNotify('Aporte registrado e acumulado atualizado.');
  };

  const simulation = useMemo(() => {
    const initial = Math.max(0, Number(simInitial) || 0);
    const monthly = Math.max(0, Number(simMonthly) || 0);
    const annualRate = Math.max(0, Math.min(100, Number(simAnnualRate) || 0));
    const months = Math.max(1, Math.min(600, Math.round(Number(simMonths) || 1)));

    const monthlyRate = Math.pow(1 + annualRate / 100, 1 / 12) - 1;
    let balance = initial;
    for (let i = 0; i < months; i++) {
      balance = balance * (1 + monthlyRate) + monthly;
    }
    const totalInvested = initial + monthly * months;
    const estimatedInterest = Math.max(0, balance - totalInvested);

    return {
      projectedTotal: balance,
      totalInvested,
      estimatedInterest,
      investedPct: balance > 0 ? (totalInvested / balance) * 100 : 100,
    };
  }, [simInitial, simMonthly, simAnnualRate, simMonths]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#132019]">Planejamento de investimentos</h2>
          <p className="text-sm text-[#64746B]">
            Organize objetivos financeiros, registre aportes realizados e simule cenários futuros.
          </p>
        </div>
        <button
          onClick={openCreateGoal}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-[#14452F] text-white text-sm font-medium rounded-lg hover:bg-[#0F3524] whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Novo objetivo
        </button>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-[#E4E8E5] rounded-xl p-5">
          <p className="text-xs text-[#64746B] mb-1">Total acumulado em objetivos</p>
          <p className="text-2xl font-bold text-[#14452F] font-mono-num">
            {formatCurrency(totalAccumulated, currency)}
          </p>
        </div>
        <div className="bg-white border border-[#E4E8E5] rounded-xl p-5">
          <p className="text-xs text-[#64746B] mb-1">Meta total combinada</p>
          <p className="text-2xl font-bold text-[#132019] font-mono-num">
            {formatCurrency(totalTarget, currency)}
          </p>
        </div>
        <div className="bg-white border border-[#E4E8E5] rounded-xl p-5">
          <p className="text-xs text-[#64746B] mb-1">Aporte mensal planejado</p>
          <p className="text-2xl font-bold text-[#132019] font-mono-num">
            {formatCurrency(totalMonthlyPlanned, currency)}
          </p>
        </div>
      </div>

      {/* Goal Form */}
      {showGoalForm && (
        <div className="bg-white border border-[#14452F]/30 rounded-xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-semibold text-[#132019]">
              {editingGoalId ? 'Editar objetivo' : 'Novo objetivo financeiro'}
            </h3>
            <button
              onClick={() => setShowGoalForm(false)}
              className="p-1.5 text-[#64746B] hover:text-[#132019] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          {formError && (
            <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700">
              {formError}
            </div>
          )}
          <form onSubmit={handleGoalSubmit} className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#4D5E55] mb-1.5">
                Nome do objetivo *
              </label>
              <input
                type="text"
                required
                maxLength={VALIDATION_LIMITS.GOAL_NAME_MAX}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ex: Reserva de emergência, Entrada do imóvel"
                className="w-full px-3.5 py-2 text-sm border border-[#E4E8E5] rounded-lg focus:outline-none focus:border-[#14452F]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#4D5E55] mb-1.5">Categoria *</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3.5 py-2 text-sm border border-[#E4E8E5] rounded-lg bg-white"
              >
                {GOAL_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#4D5E55] mb-1.5">
                Valor desejado *
              </label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                required
                value={targetAmount}
                onChange={(e) => setTargetAmount(e.target.value)}
                placeholder="20000"
                className="w-full px-3.5 py-2 text-sm border border-[#E4E8E5] rounded-lg font-mono-num"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#4D5E55] mb-1.5">
                Valor já acumulado
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={currentAmount}
                onChange={(e) => setCurrentAmount(e.target.value)}
                className="w-full px-3.5 py-2 text-sm border border-[#E4E8E5] rounded-lg font-mono-num"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#4D5E55] mb-1.5">
                Aporte mensal pretendido
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={monthlyTarget}
                onChange={(e) => setMonthlyTarget(e.target.value)}
                placeholder="500"
                className="w-full px-3.5 py-2 text-sm border border-[#E4E8E5] rounded-lg font-mono-num"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#4D5E55] mb-1.5">
                Prazo desejado *
              </label>
              <input
                type="date"
                required
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
                className="w-full px-3.5 py-2 text-sm border border-[#E4E8E5] rounded-lg font-mono-num"
              />
            </div>

            <div className="md:col-span-3">
              <label className="block text-xs font-medium text-[#4D5E55] mb-1.5">Observações</label>
              <input
                type="text"
                maxLength={VALIDATION_LIMITS.NOTES_MAX}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Notas sobre o objetivo (opcional)"
                className="w-full px-3.5 py-2 text-sm border border-[#E4E8E5] rounded-lg"
              />
            </div>

            <div className="md:col-span-3 flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowGoalForm(false)}
                className="px-4 py-2 text-sm text-[#4D5E55] cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2 bg-[#14452F] text-white text-sm font-medium rounded-lg hover:bg-[#0F3524] cursor-pointer"
              >
                {saving ? 'Salvando...' : editingGoalId ? 'Salvar alterações' : 'Criar objetivo'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Contribution Form */}
      {contribGoal && (
        <div className="bg-white border border-[#14452F]/40 rounded-xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-semibold text-[#132019]">
              Registrar aporte em: {contribGoal.name}
            </h3>
            <button
              onClick={() => setContribGoal(null)}
              className="p-1.5 text-[#64746B] hover:text-[#132019] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <form onSubmit={handleContributionSubmit} className="grid grid-cols-1 sm:grid-cols-4 gap-4 items-end">
            <div>
              <label className="block text-xs font-medium text-[#4D5E55] mb-1.5">Valor do aporte *</label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                required
                value={contribAmount}
                onChange={(e) => setContribAmount(e.target.value)}
                placeholder="500,00"
                className="w-full px-3.5 py-2 text-sm border border-[#E4E8E5] rounded-lg font-mono-num"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4D5E55] mb-1.5">Data *</label>
              <input
                type="date"
                required
                value={contribDate}
                onChange={(e) => setContribDate(e.target.value)}
                className="w-full px-3.5 py-2 text-sm border border-[#E4E8E5] rounded-lg font-mono-num"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4D5E55] mb-1.5">Observação</label>
              <input
                type="text"
                maxLength={200}
                value={contribNotes}
                onChange={(e) => setContribNotes(e.target.value)}
                placeholder="Ex: Aporte mensal"
                className="w-full px-3.5 py-2 text-sm border border-[#E4E8E5] rounded-lg"
              />
            </div>
            <button
              type="submit"
              className="px-4 py-2 bg-[#14452F] text-white text-sm font-medium rounded-lg hover:bg-[#0F3524] cursor-pointer"
            >
              Confirmar aporte
            </button>
          </form>
        </div>
      )}

      {/* Goals Grid */}
      {goals.length === 0 ? (
        <div className="bg-white border border-[#E4E8E5] rounded-xl p-10 text-center">
          <Target className="w-8 h-8 text-[#2E7D5B] mx-auto mb-3" />
          <p className="text-sm font-medium text-[#132019] mb-1">Nenhum objetivo cadastrado</p>
          <p className="text-xs text-[#64746B] mb-4">
            Defina sua reserva de emergência ou metas futuras e acompanhe cada aporte realizado.
          </p>
          <button
            onClick={openCreateGoal}
            className="px-4 py-2 text-xs font-medium bg-[#14452F] text-white rounded-lg cursor-pointer"
          >
            Criar primeiro objetivo
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {goals.map((g) => {
            const pct = g.targetAmount > 0 ? Math.min(100, (g.currentAmount / g.targetAmount) * 100) : 0;
            return (
              <div key={g.id} className="bg-white border border-[#E4E8E5] rounded-xl p-5 space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs text-[#64746B]">
                      {g.category} · Prazo: {formatDateBR(g.deadline)}
                    </p>
                    <h3 className="text-base font-semibold text-[#132019] mt-0.5">{g.name}</h3>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => openEditGoal(g)}
                      className="p-1.5 text-[#64746B] hover:text-[#14452F] cursor-pointer"
                      title="Editar"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => deleteGoal(uid, g.id, contributions)}
                      className="p-1.5 text-[#64746B] hover:text-red-700 cursor-pointer"
                      title="Excluir"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-mono-num font-semibold text-[#14452F]">
                      {formatCurrency(g.currentAmount, currency)}
                    </span>
                    <span className="font-mono-num text-[#64746B]">
                      Meta: {formatCurrency(g.targetAmount, currency)} ({pct.toFixed(1)}%)
                    </span>
                  </div>
                  <div className="h-2.5 w-full bg-[#EFF2F0] rounded-full overflow-hidden">
                    <div
                      style={{ width: `${pct}%` }}
                      className="h-full bg-[#14452F] rounded-full transition-all duration-300"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-[#F0F3F1] text-xs">
                  <span className="text-[#64746B]">
                    Aporte mensal previsto:{' '}
                    <span className="font-mono-num font-medium text-[#132019]">
                      {formatCurrency(g.monthlyTarget, currency)}
                    </span>
                  </span>
                  <button
                    onClick={() => {
                      setContribGoal(g);
                      setContribAmount(g.monthlyTarget > 0 ? String(g.monthlyTarget) : '');
                      setContribDate(getTodayDateStr());
                    }}
                    className="px-3 py-1.5 bg-[#E7F2EC] text-[#14452F] font-medium rounded-lg hover:bg-[#D5E9DD] cursor-pointer"
                  >
                    + Registrar aporte
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Simulator + Contribution History */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 bg-white border border-[#E4E8E5] rounded-xl p-6 space-y-5">
          <div className="flex items-center gap-2">
            <Calculator className="w-5 h-5 text-[#14452F]" />
            <div>
              <h3 className="text-base font-semibold text-[#132019]">
                Calculadora de investimentos
              </h3>
              <p className="text-xs text-[#64746B]">
                Simule o crescimento estimado ao longo do tempo com juros compostos
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#4D5E55] mb-1.5">Valor inicial</label>
              <input
                type="number"
                min="0"
                value={simInitial}
                onChange={(e) => setSimInitial(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[#E4E8E5] rounded-lg font-mono-num"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4D5E55] mb-1.5">Aporte mensal</label>
              <input
                type="number"
                min="0"
                value={simMonthly}
                onChange={(e) => setSimMonthly(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[#E4E8E5] rounded-lg font-mono-num"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4D5E55] mb-1.5">
                Rentabilidade anual estimada (%)
              </label>
              <input
                type="number"
                step="0.5"
                min="0"
                max="100"
                value={simAnnualRate}
                onChange={(e) => setSimAnnualRate(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[#E4E8E5] rounded-lg font-mono-num"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4D5E55] mb-1.5">
                Período (meses)
              </label>
              <input
                type="number"
                min="1"
                max="600"
                value={simMonths}
                onChange={(e) => setSimMonths(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[#E4E8E5] rounded-lg font-mono-num"
              />
            </div>
          </div>

          <div className="p-4 rounded-xl bg-[#F7F8F7] border border-[#E4E8E5] space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs text-[#64746B]">Patrimônio projetado</span>
              <span className="text-xl font-bold text-[#14452F] font-mono-num">
                {formatCurrency(simulation.projectedTotal, currency)}
              </span>
            </div>
            <div className="h-2.5 w-full bg-[#D5E9DD] rounded-full overflow-hidden flex">
              <div
                style={{ width: `${simulation.investedPct}%` }}
                className="h-full bg-[#14452F]"
              />
            </div>
            <div className="flex items-center justify-between text-xs text-[#4D5E55]">
              <span>
                Total investido:{' '}
                <strong className="font-mono-num text-[#132019]">
                  {formatCurrency(simulation.totalInvested, currency)}
                </strong>
              </span>
              <span>
                Rendimento estimado:{' '}
                <strong className="font-mono-num text-[#2E7D5B]">
                  {formatCurrency(simulation.estimatedInterest, currency)}
                </strong>
              </span>
            </div>
          </div>

          <div className="flex items-start gap-2 text-xs text-[#64746B]">
            <Info className="w-4 h-4 shrink-0 mt-0.5 text-[#4D5E55]" />
            <p>
              As projeções apresentadas são estimativas matemáticas baseadas nos parâmetros informados e não representam garantia de rentabilidade ou recomendação de investimento.
            </p>
          </div>
        </div>

        {/* Contribution History */}
        <div className="lg:col-span-6 bg-white border border-[#E4E8E5] rounded-xl p-6 space-y-4">
          <div>
            <h3 className="text-base font-semibold text-[#132019]">Histórico de aportes</h3>
            <p className="text-xs text-[#64746B]">
              Registro de depósitos realizados nos seus objetivos
            </p>
          </div>

          {contributions.length === 0 ? (
            <div className="py-12 text-center text-sm text-[#64746B]">
              Nenhum aporte registrado até o momento.
            </div>
          ) : (
            <div className="divide-y divide-[#F0F3F1] max-h-80 overflow-y-auto">
              {contributions
                .slice()
                .sort((a, b) => b.date.localeCompare(a.date))
                .map((c) => {
                  const linkedGoal = goals.find((g) => g.id === c.goalId);
                  return (
                    <div key={c.id} className="py-3 flex items-center justify-between gap-3">
                      <div>
                        <p className="text-sm font-medium text-[#132019]">{c.goalName}</p>
                        <p className="text-xs text-[#64746B]">
                          {formatDateBR(c.date)}
                          {c.notes ? ` · ${c.notes}` : ''}
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="font-mono-num text-sm font-semibold text-[#14452F]">
                          {formatCurrency(c.amount, currency)}
                        </span>
                        <button
                          onClick={() => deleteContribution(uid, c, linkedGoal)}
                          className="p-1 text-[#64746B] hover:text-red-700 cursor-pointer"
                          title="Excluir aporte"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
