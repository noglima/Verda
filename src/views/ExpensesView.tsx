import { useMemo, useState, type FormEvent } from 'react';
import { FolderPlus, Pencil, Plus, Trash2, X } from 'lucide-react';
import {
  createCustomCategory,
  createExpense,
  deleteExpense,
  updateExpense,
} from '../lib/firestoreService';
import {
  type CategoryGroup,
  type CurrencyCode,
  type CustomCategory,
  DEFAULT_EXPENSE_CATEGORIES,
  type ExpenseEntry,
  type FlowFrequency,
  PAYMENT_METHODS,
  VALIDATION_LIMITS,
  formatCurrency,
  formatDateBR,
  getTodayDateStr,
} from '../types/finance';

interface ExpensesViewProps {
  uid: string;
  currency: CurrencyCode;
  expenses: ExpenseEntry[];
  customCategories: CustomCategory[];
  onNotify: (msg: string) => void;
}

export function ExpensesView({
  uid,
  currency,
  expenses,
  customCategories,
  onNotify,
}: ExpensesViewProps) {
  const [showForm, setShowForm] = useState(false);
  const [showCatForm, setShowCatForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('Moradia');
  const [date, setDate] = useState(getTodayDateStr());
  const [expenseType, setExpenseType] = useState<FlowFrequency>('variavel');
  const [paymentMethod, setPaymentMethod] = useState<string>('Pix');
  const [notes, setNotes] = useState('');

  const [newCatName, setNewCatName] = useState('');
  const [newCatGroup, setNewCatGroup] = useState<CategoryGroup>('estilo_de_vida');

  const [filterPeriod, setFilterPeriod] = useState<string>('all');
  const [filterCategory, setFilterCategory] = useState<string>('all');
  const [filterType, setFilterType] = useState<'all' | FlowFrequency>('all');

  const allCategoryNames = useMemo(() => {
    const names = new Set<string>(DEFAULT_EXPENSE_CATEGORIES.map((c) => c.name));
    customCategories.forEach((c) => names.add(c.name));
    return Array.from(names);
  }, [customCategories]);

  const monthOptions = useMemo(() => {
    const set = new Set<string>();
    expenses.forEach((e) => set.add(e.date.slice(0, 7)));
    return Array.from(set).sort((a, b) => b.localeCompare(a));
  }, [expenses]);

  const resetForm = () => {
    setEditingId(null);
    setDescription('');
    setAmount('');
    setCategory(allCategoryNames[0] || 'Moradia');
    setDate(getTodayDateStr());
    setExpenseType('variavel');
    setPaymentMethod('Pix');
    setNotes('');
    setFormError(null);
  };

  const openCreate = () => {
    resetForm();
    setShowForm(true);
  };

  const openEdit = (item: ExpenseEntry) => {
    setEditingId(item.id);
    setDescription(item.description);
    setAmount(String(item.amount));
    setCategory(item.category);
    setDate(item.date);
    setExpenseType(item.expenseType);
    setPaymentMethod(item.paymentMethod);
    setNotes(item.notes);
    setFormError(null);
    setShowForm(true);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const parsed = Number(amount.replace(',', '.'));
    if (!description.trim()) {
      setFormError('Informe a descrição da despesa.');
      return;
    }
    if (!Number.isFinite(parsed) || parsed <= 0) {
      setFormError('Informe um valor válido maior que zero.');
      return;
    }
    setSaving(true);
    setFormError(null);
    try {
      const payload = {
        description: description.trim(),
        amount: parsed,
        category,
        date,
        expenseType,
        paymentMethod,
        notes: notes.trim(),
      };
      if (editingId) {
        await updateExpense(uid, editingId, payload);
        onNotify('Despesa atualizada com sucesso.');
      } else {
        await createExpense(uid, payload);
        onNotify('Despesa registrada com sucesso.');
      }
      setShowForm(false);
      resetForm();
    } catch {
      setFormError('Erro ao salvar despesa.');
    } finally {
      setSaving(false);
    }
  };

  const handleCreateCategory = async (e: FormEvent) => {
    e.preventDefault();
    if (!newCatName.trim()) return;
    await createCustomCategory(uid, newCatName.trim(), newCatGroup);
    setCategory(newCatName.trim());
    setNewCatName('');
    setShowCatForm(false);
    onNotify('Nova categoria criada.');
  };

  const handleDelete = async (id: string) => {
    await deleteExpense(uid, id);
    onNotify('Despesa excluída.');
  };

  const filtered = useMemo(() => {
    return expenses
      .filter((e) => (filterPeriod === 'all' ? true : e.date.startsWith(filterPeriod)))
      .filter((e) => (filterCategory === 'all' ? true : e.category === filterCategory))
      .filter((e) => (filterType === 'all' ? true : e.expenseType === filterType))
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [expenses, filterPeriod, filterCategory, filterType]);

  const totalFiltered = useMemo(
    () => filtered.reduce((s, e) => s + e.amount, 0),
    [filtered]
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#132019]">Minhas despesas</h2>
          <p className="text-sm text-[#64746B]">
            Registre todos os gastos por categoria, modalidade e forma de pagamento.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            onClick={() => setShowCatForm((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 border border-[#E4E8E5] bg-white text-[#132019] text-sm font-medium rounded-lg hover:bg-[#F7F8F7] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <FolderPlus className="w-4 h-4 text-[#14452F]" />
            Nova categoria
          </button>
          <button
            onClick={openCreate}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-[#14452F] text-white text-sm font-medium rounded-lg hover:bg-[#0F3524] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Adicionar despesa
          </button>
        </div>
      </div>

      {showCatForm && (
        <form
          onSubmit={handleCreateCategory}
          className="bg-white border border-[#E4E8E5] rounded-xl p-5 flex flex-col sm:flex-row items-end gap-3"
        >
          <div className="flex-1 w-full">
            <label className="block text-xs font-medium text-[#4D5E55] mb-1.5">
              Nome da categoria
            </label>
            <input
              type="text"
              required
              maxLength={50}
              value={newCatName}
              onChange={(e) => setNewCatName(e.target.value)}
              placeholder="Ex: Pets, Impostos, Viagens"
              className="w-full px-3.5 py-2 text-sm border border-[#E4E8E5] rounded-lg focus:outline-none focus:border-[#14452F]"
            />
          </div>
          <div className="w-full sm:w-56">
            <label className="block text-xs font-medium text-[#4D5E55] mb-1.5">Grupo</label>
            <select
              value={newCatGroup}
              onChange={(e) => setNewCatGroup(e.target.value as CategoryGroup)}
              className="w-full px-3.5 py-2 text-sm border border-[#E4E8E5] rounded-lg bg-white"
            >
              <option value="necessidades">Necessidades básicas</option>
              <option value="estilo_de_vida">Estilo de vida</option>
              <option value="investimentos">Investimentos</option>
            </select>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowCatForm(false)}
              className="px-3 py-2 text-sm text-[#64746B] hover:text-[#132019] cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-sm font-medium bg-[#14452F] text-white rounded-lg hover:bg-[#0F3524] cursor-pointer"
            >
              Criar categoria
            </button>
          </div>
        </form>
      )}

      {showForm && (
        <div className="bg-white border border-[#14452F]/30 rounded-xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-semibold text-[#132019]">
              {editingId ? 'Editar despesa' : 'Nova despesa'}
            </h3>
            <button
              onClick={() => setShowForm(false)}
              className="p-1.5 text-[#64746B] hover:text-[#132019] rounded-lg cursor-pointer"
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
              <label className="block text-xs font-medium text-[#4D5E55] mb-1.5">Descrição *</label>
              <input
                type="text"
                required
                maxLength={VALIDATION_LIMITS.DESCRIPTION_MAX}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Ex: Conta de energia, Supermercado"
                className="w-full px-3.5 py-2 text-sm border border-[#E4E8E5] rounded-lg focus:outline-none focus:border-[#14452F]"
              />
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
              <label className="block text-xs font-medium text-[#4D5E55] mb-1.5">Categoria *</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3.5 py-2 text-sm border border-[#E4E8E5] rounded-lg bg-white focus:outline-none focus:border-[#14452F]"
              >
                {allCategoryNames.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#4D5E55] mb-1.5">Data *</label>
              <input
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3.5 py-2 text-sm border border-[#E4E8E5] rounded-lg font-mono-num focus:outline-none focus:border-[#14452F]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#4D5E55] mb-1.5">Tipo de despesa *</label>
              <select
                value={expenseType}
                onChange={(e) => setExpenseType(e.target.value as FlowFrequency)}
                className="w-full px-3.5 py-2 text-sm border border-[#E4E8E5] rounded-lg bg-white focus:outline-none focus:border-[#14452F]"
              >
                <option value="fixa">Fixa</option>
                <option value="variavel">Variável</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#4D5E55] mb-1.5">Forma de pagamento *</label>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
                className="w-full px-3.5 py-2 text-sm border border-[#E4E8E5] rounded-lg bg-white focus:outline-none focus:border-[#14452F]"
              >
                {PAYMENT_METHODS.map((pm) => (
                  <option key={pm} value={pm}>
                    {pm}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-3">
              <label className="block text-xs font-medium text-[#4D5E55] mb-1.5">
                Observações (opcional)
              </label>
              <input
                type="text"
                maxLength={VALIDATION_LIMITS.NOTES_MAX}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Detalhes adicionais sobre o gasto"
                className="w-full px-3.5 py-2 text-sm border border-[#E4E8E5] rounded-lg focus:outline-none focus:border-[#14452F]"
              />
            </div>

            <div className="md:col-span-3 flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="px-4 py-2 text-sm font-medium text-[#4D5E55] cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2 bg-[#14452F] text-white text-sm font-medium rounded-lg hover:bg-[#0F3524] disabled:opacity-60 cursor-pointer"
              >
                {saving ? 'Salvando...' : editingId ? 'Salvar alterações' : 'Registrar despesa'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Filters & Expenses Table */}
      <div className="bg-white border border-[#E4E8E5] rounded-xl overflow-hidden">
        <div className="p-4 border-b border-[#E4E8E5] flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <select
              value={filterPeriod}
              onChange={(e) => setFilterPeriod(e.target.value)}
              className="px-3 py-1.5 text-xs font-medium border border-[#E4E8E5] rounded-lg bg-white text-[#132019]"
            >
              <option value="all">Todos os períodos</option>
              {monthOptions.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>

            <select
              value={filterCategory}
              onChange={(e) => setFilterCategory(e.target.value)}
              className="px-3 py-1.5 text-xs font-medium border border-[#E4E8E5] rounded-lg bg-white text-[#132019]"
            >
              <option value="all">Todas as categorias</option>
              {allCategoryNames.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>

            <div className="flex items-center gap-1 p-1 bg-[#F2F4F2] rounded-lg">
              {(['all', 'fixa', 'variavel'] as const).map((t) => (
                <button
                  key={t}
                  onClick={() => setFilterType(t)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                    filterType === t ? 'bg-white text-[#132019] shadow-sm' : 'text-[#64746B]'
                  }`}
                >
                  {t === 'all' ? 'Todos' : t === 'fixa' ? 'Fixas' : 'Variáveis'}
                </button>
              ))}
            </div>
          </div>

          <div className="text-xs text-[#64746B]">
            Total filtrado:{' '}
            <span className="font-mono-num font-semibold text-[#132019]">
              {formatCurrency(totalFiltered, currency)}
            </span>
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-sm font-medium text-[#132019] mb-1">Nenhuma despesa registrada</p>
            <p className="text-xs text-[#64746B] mb-4">
              Adicione seus gastos fixos e variáveis para acompanhar suas categorias.
            </p>
            <button
              onClick={openCreate}
              className="px-4 py-2 text-xs font-medium bg-[#14452F] text-white rounded-lg hover:bg-[#0F3524] cursor-pointer"
            >
              Registrar primeira despesa
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E4E8E5] text-xs font-medium text-[#64746B]">
                  <th className="py-3 px-4">Data</th>
                  <th className="py-3 px-4">Descrição</th>
                  <th className="py-3 px-4">Categoria</th>
                  <th className="py-3 px-4">Tipo · Pagamento</th>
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
                      <div className="font-medium text-[#132019]">{item.description}</div>
                      {item.notes && <div className="text-xs text-[#64746B]">{item.notes}</div>}
                    </td>
                    <td className="py-3 px-4 text-xs font-medium text-[#14452F]">{item.category}</td>
                    <td className="py-3 px-4 text-xs text-[#4D5E55]">
                      {item.expenseType === 'fixa' ? 'Fixa' : 'Variável'} · {item.paymentMethod}
                    </td>
                    <td className="py-3 px-4 text-right font-mono-num font-semibold text-[#132019] whitespace-nowrap">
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
