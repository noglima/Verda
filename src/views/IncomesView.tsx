import { useMemo, useState, type FormEvent } from 'react';
import { Pencil, Plus, Trash2, X } from 'lucide-react';
import { createIncome, deleteIncome, updateIncome } from '../lib/firestoreService';
import {
  type CurrencyCode,
  type FlowFrequency,
  type IncomeEntry,
  type IncomeOrigin,
  INCOME_ORIGIN_LABELS,
  VALIDATION_LIMITS,
  formatCurrency,
  formatDateBR,
  getTodayDateStr,
} from '../types/finance';

interface IncomesViewProps {
  uid: string;
  currency: CurrencyCode;
  incomes: IncomeEntry[];
  onNotify: (msg: string) => void;
}

export function IncomesView({ uid, currency, incomes, onNotify }: IncomesViewProps) {
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [source, setSource] = useState('');
  const [originType, setOriginType] = useState<IncomeOrigin>('salario');
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [incomeType, setIncomeType] = useState<FlowFrequency>('fixa');
  const [date, setDate] = useState(getTodayDateStr());
  const [notes, setNotes] = useState('');

  const [filterType, setFilterType] = useState<'all' | FlowFrequency>('all');
  const [filterOrigin, setFilterOrigin] = useState<'all' | IncomeOrigin>('all');

  const resetForm = () => {
    setEditingId(null);
    setSource('');
    setOriginType('salario');
    setDescription('');
    setAmount('');
    setIncomeType('fixa');
    setDate(getTodayDateStr());
    setNotes('');
    setFormError(null);
  };

  const openCreate = () => {
    resetForm();
    setShowForm(true);
  };

  const openEdit = (item: IncomeEntry) => {
    setEditingId(item.id);
    setSource(item.source);
    setOriginType(item.originType);
    setDescription(item.description);
    setAmount(String(item.amount));
    setIncomeType(item.incomeType);
    setDate(item.date);
    setNotes(item.notes);
    setFormError(null);
    setShowForm(true);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const parsedAmount = Number(amount.replace(',', '.'));
    if (!source.trim()) {
      setFormError('Informe a fonte ou nome da receita.');
      return;
    }
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      setFormError('Informe um valor válido maior que zero.');
      return;
    }
    if (!VALIDATION_LIMITS.DATE_PATTERN.test(date)) {
      setFormError('Data inválida.');
      return;
    }

    setSaving(true);
    setFormError(null);
    try {
      const payload = {
        source: source.trim(),
        originType,
        description: description.trim(),
        amount: parsedAmount,
        incomeType,
        date,
        notes: notes.trim(),
      };
      if (editingId) {
        await updateIncome(uid, editingId, payload);
        onNotify('Receita atualizada com sucesso.');
      } else {
        await createIncome(uid, payload);
        onNotify('Receita registrada com sucesso.');
      }
      setShowForm(false);
      resetForm();
    } catch {
      setFormError('Erro ao salvar receita. Tente novamente.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    await deleteIncome(uid, id);
    onNotify('Registro de receita excluído.');
  };

  const filtered = useMemo(() => {
    return incomes
      .filter((item) => (filterType === 'all' ? true : item.incomeType === filterType))
      .filter((item) => (filterOrigin === 'all' ? true : item.originType === filterOrigin))
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [incomes, filterType, filterOrigin]);

  const totalFixed = useMemo(
    () => filtered.filter((i) => i.incomeType === 'fixa').reduce((s, i) => s + i.amount, 0),
    [filtered]
  );
  const totalVariable = useMemo(
    () => filtered.filter((i) => i.incomeType === 'variavel').reduce((s, i) => s + i.amount, 0),
    [filtered]
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#132019]">Minhas receitas</h2>
          <p className="text-sm text-[#64746B]">
            Gerencie múltiplas fontes de renda fixa ou variável e acompanhe seu histórico de ganhos.
          </p>
        </div>
        <button
          onClick={openCreate}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-[#14452F] text-white text-sm font-medium rounded-lg hover:bg-[#0F3524] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Adicionar receita
        </button>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-[#E4E8E5] rounded-xl p-5">
          <p className="text-xs text-[#64746B] mb-1">Total listado</p>
          <p className="text-2xl font-bold text-[#14452F] font-mono-num">
            {formatCurrency(totalFixed + totalVariable, currency)}
          </p>
        </div>
        <div className="bg-white border border-[#E4E8E5] rounded-xl p-5">
          <p className="text-xs text-[#64746B] mb-1">Renda fixa</p>
          <p className="text-2xl font-bold text-[#132019] font-mono-num">
            {formatCurrency(totalFixed, currency)}
          </p>
        </div>
        <div className="bg-white border border-[#E4E8E5] rounded-xl p-5">
          <p className="text-xs text-[#64746B] mb-1">Renda variável</p>
          <p className="text-2xl font-bold text-[#132019] font-mono-num">
            {formatCurrency(totalVariable, currency)}
          </p>
        </div>
      </div>

      {/* Modal / Inline Drawer Form */}
      {showForm && (
        <div className="bg-white border border-[#14452F]/30 rounded-xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-semibold text-[#132019]">
              {editingId ? 'Editar receita' : 'Nova receita'}
            </h3>
            <button
              onClick={() => setShowForm(false)}
              className="p-1.5 text-[#64746B] hover:text-[#132019] rounded-lg cursor-pointer"
              aria-label="Fechar formulário"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {formError && (
            <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700">
              {formError}
            </div>
          )}

          <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#4D5E55] mb-1.5">Fonte da receita *</label>
              <input
                type="text"
                required
                maxLength={VALIDATION_LIMITS.SOURCE_MAX}
                value={source}
                onChange={(e) => setSource(e.target.value)}
                placeholder="Ex: Empresa ABC, Cliente X"
                className="w-full px-3.5 py-2 text-sm border border-[#E4E8E5] rounded-lg focus:outline-none focus:border-[#14452F]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#4D5E55] mb-1.5">Origem *</label>
              <select
                value={originType}
                onChange={(e) => setOriginType(e.target.value as IncomeOrigin)}
                className="w-full px-3.5 py-2 text-sm border border-[#E4E8E5] rounded-lg bg-white focus:outline-none focus:border-[#14452F]"
              >
                {Object.entries(INCOME_ORIGIN_LABELS).map(([k, label]) => (
                  <option key={k} value={k}>
                    {label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#4D5E55] mb-1.5">Valor *</label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                required
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0,00"
                className="w-full px-3.5 py-2 text-sm border border-[#E4E8E5] rounded-lg font-mono-num focus:outline-none focus:border-[#14452F]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#4D5E55] mb-1.5">Tipo de renda *</label>
              <select
                value={incomeType}
                onChange={(e) => setIncomeType(e.target.value as FlowFrequency)}
                className="w-full px-3.5 py-2 text-sm border border-[#E4E8E5] rounded-lg bg-white focus:outline-none focus:border-[#14452F]"
              >
                <option value="fixa">Fixa</option>
                <option value="variavel">Variável</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#4D5E55] mb-1.5">Data de recebimento *</label>
              <input
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3.5 py-2 text-sm border border-[#E4E8E5] rounded-lg font-mono-num focus:outline-none focus:border-[#14452F]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#4D5E55] mb-1.5">Descrição breve</label>
              <input
                type="text"
                maxLength={VALIDATION_LIMITS.DESCRIPTION_MAX}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Detalhes opcionais"
                className="w-full px-3.5 py-2 text-sm border border-[#E4E8E5] rounded-lg focus:outline-none focus:border-[#14452F]"
              />
            </div>

            <div className="md:col-span-3">
              <label className="block text-xs font-medium text-[#4D5E55] mb-1.5">Observações</label>
              <input
                type="text"
                maxLength={VALIDATION_LIMITS.NOTES_MAX}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Anotações extras (opcional)"
                className="w-full px-3.5 py-2 text-sm border border-[#E4E8E5] rounded-lg focus:outline-none focus:border-[#14452F]"
              />
            </div>

            <div className="md:col-span-3 flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="px-4 py-2 text-sm font-medium text-[#4D5E55] hover:text-[#132019] cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2 bg-[#14452F] text-white text-sm font-medium rounded-lg hover:bg-[#0F3524] disabled:opacity-60 cursor-pointer"
              >
                {saving ? 'Salvando...' : editingId ? 'Salvar alterações' : 'Registrar receita'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Filters & Table */}
      <div className="bg-white border border-[#E4E8E5] rounded-xl overflow-hidden">
        <div className="p-4 border-b border-[#E4E8E5] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1 p-1 bg-[#F2F4F2] rounded-lg">
            {(['all', 'fixa', 'variavel'] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => setFilterType(tab)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  filterType === tab ? 'bg-white text-[#132019] shadow-sm' : 'text-[#64746B] hover:text-[#132019]'
                }`}
              >
                {tab === 'all' ? 'Todas' : tab === 'fixa' ? 'Fixas' : 'Variáveis'}
              </button>
            ))}
          </div>

          <select
            value={filterOrigin}
            onChange={(e) => setFilterOrigin(e.target.value as 'all' | IncomeOrigin)}
            className="px-3 py-1.5 text-xs font-medium border border-[#E4E8E5] rounded-lg bg-white text-[#132019]"
          >
            <option value="all">Todas as origens</option>
            {Object.entries(INCOME_ORIGIN_LABELS).map(([k, label]) => (
              <option key={k} value={k}>
                {label}
              </option>
            ))}
          </select>
        </div>

        {filtered.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-sm font-medium text-[#132019] mb-1">Nenhuma receita encontrada</p>
            <p className="text-xs text-[#64746B] mb-4">
              Cadastre seu salário, ganhos como freelancer ou outras fontes de rendimento.
            </p>
            <button
              onClick={openCreate}
              className="px-4 py-2 text-xs font-medium bg-[#14452F] text-white rounded-lg hover:bg-[#0F3524] cursor-pointer"
            >
              Cadastrar primeira receita
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E4E8E5] text-xs font-medium text-[#64746B]">
                  <th className="py-3 px-4">Data</th>
                  <th className="py-3 px-4">Fonte</th>
                  <th className="py-3 px-4">Origem</th>
                  <th className="py-3 px-4">Tipo</th>
                  <th className="py-3 px-4 text-right">Valor</th>
                  <th className="py-3 px-4 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F0F3F1] text-sm">
                {filtered.map((item) => (
                  <tr key={item.id} className="hover:bg-[#F9FAF9]">
                    <td className="py-3 px-4 font-mono-num text-xs text-[#4D5E55] whitespace-nowrap">
                      {formatDateBR(item.date)}
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-medium text-[#132019]">{item.source}</div>
                      {item.description && (
                        <div className="text-xs text-[#64746B]">{item.description}</div>
                      )}
                    </td>
                    <td className="py-3 px-4 text-xs text-[#4D5E55]">
                      {INCOME_ORIGIN_LABELS[item.originType]}
                    </td>
                    <td className="py-3 px-4 text-xs text-[#4D5E55]">
                      {item.incomeType === 'fixa' ? 'Fixa' : 'Variável'}
                    </td>
                    <td className="py-3 px-4 text-right font-mono-num font-semibold text-[#14452F] whitespace-nowrap">
                      {formatCurrency(item.amount, currency)}
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <button
                        onClick={() => openEdit(item)}
                        className="p-1.5 text-[#64746B] hover:text-[#14452F] rounded cursor-pointer"
                        title="Editar"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(item.id)}
                        className="p-1.5 text-[#64746B] hover:text-red-700 rounded cursor-pointer ml-1"
                        title="Excluir"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
