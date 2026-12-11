import { useState, type FormEvent } from 'react';
import { FolderPlus, RotateCcw, Trash2 } from 'lucide-react';
import {
  createCustomCategory,
  deleteCustomCategory,
  updateUserProfile,
} from '../lib/firestoreService';
import { LOCAL_DEMO_UID, resetLocalStore } from '../lib/localStore';
import {
  type CategoryGroup,
  type CurrencyCode,
  type CustomCategory,
  DEFAULT_EXPENSE_CATEGORIES,
  type PeriodMode,
  type UserProfile,
  VALIDATION_LIMITS,
} from '../types/finance';

interface SettingsViewProps {
  uid: string;
  profile: UserProfile;
  customCategories: CustomCategory[];
  onNotify: (msg: string) => void;
}

export function SettingsView({
  uid,
  profile,
  customCategories,
  onNotify,
}: SettingsViewProps) {
  const [name, setName] = useState(profile.name);
  const [currency, setCurrency] = useState<CurrencyCode>(profile.currency);
  const [periodMode, setPeriodMode] = useState<PeriodMode>(profile.periodMode);
  const [cycleDay, setCycleDay] = useState(profile.cycleDay);
  const [alertsEnabled, setAlertsEnabled] = useState(profile.alertsEnabled);
  const [alertThresholdPct, setAlertThresholdPct] = useState(profile.alertThresholdPct);
  const [compactMode, setCompactMode] = useState(profile.compactMode);
  const [saving, setSaving] = useState(false);

  const [newCatName, setNewCatName] = useState('');
  const [newCatGroup, setNewCatGroup] = useState<CategoryGroup>('estilo_de_vida');

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await updateUserProfile(uid, {
        name,
        currency,
        periodMode,
        cycleDay,
        alertsEnabled,
        alertThresholdPct,
        compactMode,
      });
      onNotify('Configurações salvas com sucesso.');
    } finally {
      setSaving(false);
    }
  };

  const handleAddCategory = async (e: FormEvent) => {
    e.preventDefault();
    if (!newCatName.trim()) return;
    await createCustomCategory(uid, newCatName.trim(), newCatGroup);
    setNewCatName('');
    onNotify('Categoria personalizada adicionada.');
  };

  const handleResetDemo = () => {
    resetLocalStore();
    onNotify('Dados de demonstração restaurados.');
  };

  return (
    <div className="max-w-4xl space-y-6">
      <div>
        <h2 className="text-xl font-bold text-[#132019]">Configurações e personalização</h2>
        <p className="text-sm text-[#64746B]">
          Ajuste seus dados pessoais, moeda, período de acompanhamento, alertas e categorias.
        </p>
      </div>

      <form onSubmit={handleSaveProfile} className="bg-white border border-[#E4E8E5] rounded-xl p-6 space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-[#4D5E55] mb-1.5">Nome de exibição</label>
            <input
              type="text"
              required
              maxLength={VALIDATION_LIMITS.NAME_MAX}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3.5 py-2 text-sm border border-[#E4E8E5] rounded-lg focus:outline-none focus:border-[#14452F]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#4D5E55] mb-1.5">E-mail da conta</label>
            <input
              type="email"
              disabled
              value={profile.email}
              className="w-full px-3.5 py-2 text-sm border border-[#E4E8E5] rounded-lg bg-[#F7F8F7] text-[#64746B]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#4D5E55] mb-1.5">Moeda principal</label>
            <select
              value={currency}
              onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
              className="w-full px-3.5 py-2 text-sm border border-[#E4E8E5] rounded-lg bg-white"
            >
              <option value="BRL">Real brasileiro (R$)</option>
              <option value="USD">Dólar americano (US$)</option>
              <option value="EUR">Euro (€)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#4D5E55] mb-1.5">
              Período de acompanhamento
            </label>
            <select
              value={periodMode}
              onChange={(e) => setPeriodMode(e.target.value as PeriodMode)}
              className="w-full px-3.5 py-2 text-sm border border-[#E4E8E5] rounded-lg bg-white"
            >
              <option value="monthly">Mensal</option>
              <option value="biweekly">Quinzenal</option>
              <option value="annual">Anual</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#4D5E55] mb-1.5">
              Dia de início do ciclo financeiro (1 a 28)
            </label>
            <input
              type="number"
              min={1}
              max={28}
              value={cycleDay}
              onChange={(e) => setCycleDay(Number(e.target.value))}
              className="w-full px-3.5 py-2 text-sm border border-[#E4E8E5] rounded-lg font-mono-num"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#4D5E55] mb-1.5">
              Limite para alerta de orçamento (%)
            </label>
            <input
              type="number"
              min={50}
              max={100}
              value={alertThresholdPct}
              onChange={(e) => setAlertThresholdPct(Number(e.target.value))}
              className="w-full px-3.5 py-2 text-sm border border-[#E4E8E5] rounded-lg font-mono-num"
            />
          </div>
        </div>

        <div className="pt-4 border-t border-[#E4E8E5] space-y-3">
          <label className="flex items-center gap-3 text-sm text-[#132019] cursor-pointer">
            <input
              type="checkbox"
              checked={alertsEnabled}
              onChange={(e) => setAlertsEnabled(e.target.checked)}
              className="w-4 h-4 accent-[#14452F] rounded"
            />
            Exibir alertas discretos quando os gastos se aproximarem ou ultrapassarem o planejamento
          </label>

          <label className="flex items-center gap-3 text-sm text-[#132019] cursor-pointer">
            <input
              type="checkbox"
              checked={compactMode}
              onChange={(e) => setCompactMode(e.target.checked)}
              className="w-4 h-4 accent-[#14452F] rounded"
            />
            Usar espaçamento compacto na interface
          </label>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="px-5 py-2.5 bg-[#14452F] text-white text-sm font-medium rounded-lg hover:bg-[#0F3524] disabled:opacity-60 cursor-pointer"
          >
            {saving ? 'Salvando...' : 'Salvar preferências'}
          </button>
        </div>
      </form>

      {/* Categories Management */}
      <div className="bg-white border border-[#E4E8E5] rounded-xl p-6 space-y-5">
        <div>
          <h3 className="text-base font-semibold text-[#132019]">Personalizar categorias</h3>
          <p className="text-xs text-[#64746B]">
            Além das 10 categorias iniciais, adicione categorias específicas para sua rotina.
          </p>
        </div>

        <form onSubmit={handleAddCategory} className="flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            required
            maxLength={50}
            value={newCatName}
            onChange={(e) => setNewCatName(e.target.value)}
            placeholder="Nome da nova categoria"
            className="flex-1 px-3.5 py-2 text-sm border border-[#E4E8E5] rounded-lg"
          />
          <select
            value={newCatGroup}
            onChange={(e) => setNewCatGroup(e.target.value as CategoryGroup)}
            className="px-3.5 py-2 text-sm border border-[#E4E8E5] rounded-lg bg-white"
          >
            <option value="necessidades">Necessidades básicas</option>
            <option value="estilo_de_vida">Estilo de vida</option>
            <option value="investimentos">Investimentos</option>
          </select>
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-[#14452F] text-white text-sm font-medium rounded-lg hover:bg-[#0F3524] cursor-pointer whitespace-nowrap"
          >
            <FolderPlus className="w-4 h-4" />
            Adicionar
          </button>
        </form>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
          <div>
            <p className="text-xs font-medium text-[#64746B] mb-2">Categorias padrão</p>
            <div className="divide-y divide-[#F0F3F1] border border-[#E4E8E5] rounded-lg">
              {DEFAULT_EXPENSE_CATEGORIES.map((c) => (
                <div key={c.name} className="px-3.5 py-2 text-sm flex items-center justify-between">
                  <span className="text-[#132019]">{c.name}</span>
                  <span className="text-xs text-[#64746B]">Padrão</span>
                </div>
              ))}
            </div>
          </div>

          <div>
            <p className="text-xs font-medium text-[#64746B] mb-2">Suas categorias personalizadas</p>
            {customCategories.length === 0 ? (
              <div className="border border-dashed border-[#D6DDD8] rounded-lg p-6 text-center text-xs text-[#64746B]">
                Nenhuma categoria personalizada criada ainda.
              </div>
            ) : (
              <div className="divide-y divide-[#F0F3F1] border border-[#E4E8E5] rounded-lg">
                {customCategories.map((c) => (
                  <div key={c.id} className="px-3.5 py-2 text-sm flex items-center justify-between">
                    <span className="text-[#132019]">{c.name}</span>
                    <button
                      onClick={async () => {
                        await deleteCustomCategory(uid, c.id);
                        onNotify('Categoria removida.');
                      }}
                      className="p-1 text-[#64746B] hover:text-red-700 cursor-pointer"
                      title="Remover"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {uid === LOCAL_DEMO_UID && (
        <div className="bg-white border border-[#E4E8E5] rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="text-sm font-semibold text-[#132019]">Dados de apresentação</h3>
            <p className="text-xs text-[#64746B]">
              Restaure o conjunto inicial de receitas, despesas, planejamentos e metas deste navegador.
            </p>
          </div>
          <button
            type="button"
            onClick={handleResetDemo}
            className="inline-flex items-center gap-2 px-4 py-2 border border-[#E4E8E5] text-xs font-medium text-[#132019] rounded-lg hover:bg-[#F7F8F7] cursor-pointer whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5 text-[#14452F]" />
            Restaurar dados iniciais
          </button>
        </div>
      )}
    </div>
  );
}

