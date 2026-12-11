import { useEffect, useState, type FormEvent } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import {
  ArrowDownCircle,
  ArrowUpCircle,
  BarChart3,
  BookOpen,
  CheckCircle2,
  ClipboardList,
  Clock,
  LayoutDashboard,
  LogIn,
  LogOut,
  Menu,
  Plus,
  Settings,
  TrendingUp,
  X,
} from 'lucide-react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { auth, googleProvider } from './lib/firebase';
import {
  createExpense,
  createIncome,
  ensureUserProfile,
  seedSampleMonthData,
  subscribeUserCollection,
} from './lib/firestoreService';
import {
  LOCAL_DEMO_UID,
  loadLocalStore,
  subscribeLocalStore,
} from './lib/localStore';
import {
  type CustomCategory,
  DEFAULT_EXPENSE_CATEGORIES,
  type ExpenseEntry,
  type FinancialPlan,
  type FlowFrequency,
  type IncomeEntry,
  type IncomeOrigin,
  INCOME_ORIGIN_LABELS,
  type InvestmentContribution,
  type InvestmentGoal,
  type LearningProgress,
  type NavSection,
  PAYMENT_METHODS,
  type UserProfile,
  getTodayDateStr,
} from './types/finance';
import { DashboardView } from './views/DashboardView';
import { EducationView } from './views/EducationView';
import { ExpensesView } from './views/ExpensesView';
import { HistoryView } from './views/HistoryView';
import { IncomesView } from './views/IncomesView';
import { InvestmentsView } from './views/InvestmentsView';
import { PlanningView } from './views/PlanningView';
import { ReportsView } from './views/ReportsView';
import { SettingsView } from './views/SettingsView';

const NAV_ITEMS: { id: NavSection; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'incomes', label: 'Minhas receitas', icon: ArrowUpCircle },
  { id: 'expenses', label: 'Minhas despesas', icon: ArrowDownCircle },
  { id: 'planning', label: 'Planejamento financeiro', icon: ClipboardList },
  { id: 'investments', label: 'Investimentos', icon: TrendingUp },
  { id: 'education', label: 'Educação financeira', icon: BookOpen },
  { id: 'history', label: 'Histórico', icon: Clock },
  { id: 'reports', label: 'Relatórios', icon: BarChart3 },
  { id: 'settings', label: 'Configurações', icon: Settings },
];

function FinanceWorkspace() {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile>(() => loadLocalStore().profile);

  const [incomes, setIncomes] = useState<IncomeEntry[]>([]);
  const [expenses, setExpenses] = useState<ExpenseEntry[]>([]);
  const [customCategories, setCustomCategories] = useState<CustomCategory[]>([]);
  const [plans, setPlans] = useState<FinancialPlan[]>([]);
  const [goals, setGoals] = useState<InvestmentGoal[]>([]);
  const [contributions, setContributions] = useState<InvestmentContribution[]>([]);
  const [learningProgress, setLearningProgress] = useState<LearningProgress[]>([]);

  const [activeNav, setActiveNav] = useState<NavSection>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const now = new Date();
  const [selectedYear, setSelectedYear] = useState(now.getFullYear());
  const [selectedMonth, setSelectedMonth] = useState(now.getMonth() + 1);

  // Quick Entry Modal
  const [quickModal, setQuickModal] = useState<'income' | 'expense' | null>(null);
  const [qDesc, setQDesc] = useState('');
  const [qAmount, setQAmount] = useState('');
  const [qCategory, setQCategory] = useState('Moradia');
  const [qOrigin, setQOrigin] = useState<IncomeOrigin>('salario');
  const [qFreq, setQFreq] = useState<FlowFrequency>('variavel');
  const [qPayment, setQPayment] = useState<string>('Pix');
  const [qDate, setQDate] = useState(getTodayDateStr());
  const [qSaving, setQSaving] = useState(false);

  const notify = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => {
      setToastMsg((current) => (current === msg ? null : current));
    }, 3500);
  };

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      if (currentUser) {
        const userProf = await ensureUserProfile(currentUser);
        setProfile(userProf);
      } else {
        setProfile(loadLocalStore().profile);
      }
    });
    return unsubscribe;
  }, []);

  const activeUid = user?.uid ?? LOCAL_DEMO_UID;

  useEffect(() => {
    if (activeUid === LOCAL_DEMO_UID) {
      setProfile(loadLocalStore().profile);
    }

    const unsubProfile =
      activeUid === LOCAL_DEMO_UID
        ? subscribeLocalStore(() => setProfile(loadLocalStore().profile))
        : () => {};

    const unsubIncomes = subscribeUserCollection<IncomeEntry>(activeUid, 'incomes', setIncomes, 'date', 500);
    const unsubExpenses = subscribeUserCollection<ExpenseEntry>(activeUid, 'expenses', setExpenses, 'date', 500);
    const unsubCats = subscribeUserCollection<CustomCategory>(activeUid, 'categories', setCustomCategories);
    const unsubPlans = subscribeUserCollection<FinancialPlan>(activeUid, 'plans', setPlans);
    const unsubGoals = subscribeUserCollection<InvestmentGoal>(activeUid, 'goals', setGoals);
    const unsubContribs = subscribeUserCollection<InvestmentContribution>(
      activeUid,
      'contributions',
      setContributions,
      'date',
      500
    );
    const unsubLearning = subscribeUserCollection<LearningProgress>(activeUid, 'learning', setLearningProgress);

    return () => {
      unsubProfile();
      unsubIncomes();
      unsubExpenses();
      unsubCats();
      unsubPlans();
      unsubGoals();
      unsubContribs();
      unsubLearning();
    };
  }, [activeUid]);

  const openQuickModal = (kind: 'income' | 'expense') => {
    setQuickModal(kind);
    setQDesc('');
    setQAmount('');
    setQDate(getTodayDateStr());
    setQFreq(kind === 'income' ? 'fixa' : 'variavel');
    setQCategory('Moradia');
    setQOrigin('salario');
    setQPayment('Pix');
  };

  const handleQuickSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const parsed = Number(qAmount.replace(',', '.'));
    if (!qDesc.trim() || !Number.isFinite(parsed) || parsed <= 0) return;
    setQSaving(true);
    try {
      if (quickModal === 'income') {
        await createIncome(activeUid, {
          source: qDesc.trim(),
          originType: qOrigin,
          description: '',
          amount: parsed,
          incomeType: qFreq,
          date: qDate,
          notes: '',
        });
        notify('Receita registrada com sucesso.');
      } else if (quickModal === 'expense') {
        await createExpense(activeUid, {
          description: qDesc.trim(),
          amount: parsed,
          category: qCategory,
          date: qDate,
          expenseType: qFreq,
          paymentMethod: qPayment,
          notes: '',
        });
        notify('Despesa registrada com sucesso.');
      }
      setQuickModal(null);
    } finally {
      setQSaving(false);
    }
  };

  const currentNavLabel = NAV_ITEMS.find((n) => n.id === activeNav)?.label || 'Dashboard';

  const handleSignIn = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
      notify('Conta Google conectada para sincronização.');
    } catch {
      notify('Não foi possível conectar a conta Google.');
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
    notify('Você voltou para o modo local.');
  };

  return (
    <div className="min-h-screen bg-[#F7F8F7] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col bg-white border-r border-[#E4E8E5] shrink-0">
        <div className="px-6 py-5 border-b border-[#E4E8E5]">
          <span className="text-xl font-bold tracking-tight text-[#14452F]">Verda</span>
          <p className="text-[11px] text-[#64746B] mt-0.5">Controle financeiro pessoal</p>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeNav === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveNav(item.id)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 text-sm rounded-lg transition-colors cursor-pointer text-left ${
                  active
                    ? 'bg-[#14452F] text-white font-medium'
                    : 'text-[#4D5E55] hover:bg-[#F2F5F3] hover:text-[#132019]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-[#E4E8E5] space-y-3">
          <div className="px-2">
            <p className="text-xs font-semibold text-[#132019] truncate">{profile.name}</p>
            <p className="text-[11px] text-[#64746B] truncate">
              {user ? profile.email : 'Acesso direto · Salvo no navegador'}
            </p>
          </div>
          {user ? (
            <button
              onClick={handleSignOut}
              className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-[#4D5E55] hover:text-red-700 hover:bg-red-50/70 rounded-lg transition-colors cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sair da conta Google
            </button>
          ) : (
            <button
              onClick={handleSignIn}
              className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-[#14452F] hover:bg-[#E7F2EC] rounded-lg transition-colors cursor-pointer"
            >
              <LogIn className="w-3.5 h-3.5" />
              Conectar Google (opcional)
            </button>
          )}
        </div>
      </aside>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/30"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative w-72 max-w-[85vw] bg-white h-full flex flex-col z-10 border-r border-[#E4E8E5]">
            <div className="px-5 py-4 border-b border-[#E4E8E5] flex items-center justify-between">
              <span className="text-lg font-bold text-[#14452F]">Verda</span>
              <button
                onClick={() => setMobileMenuOpen(false)}
                className="p-2 text-[#64746B] hover:text-[#132019]"
                aria-label="Fechar menu"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activeNav === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => {
                      setActiveNav(item.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`w-full flex items-center gap-3 px-3.5 py-3 text-sm rounded-lg text-left ${
                      active ? 'bg-[#14452F] text-white font-medium' : 'text-[#4D5E55]'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
            <div className="p-4 border-t border-[#E4E8E5]">
              {user ? (
                <button
                  onClick={handleSignOut}
                  className="w-full flex items-center gap-2 px-3 py-2.5 text-sm text-red-700"
                >
                  <LogOut className="w-4 h-4" />
                  Sair da conta Google
                </button>
              ) : (
                <button
                  onClick={handleSignIn}
                  className="w-full flex items-center gap-2 px-3 py-2.5 text-sm text-[#14452F]"
                >
                  <LogIn className="w-4 h-4" />
                  Conectar Google (opcional)
                </button>
              )}
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="bg-white border-b border-[#E4E8E5] px-4 sm:px-8 py-3.5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 -ml-2 text-[#132019] rounded-lg hover:bg-[#F2F5F3]"
              aria-label="Abrir menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="text-sm text-[#64746B] truncate">
              <span className="hidden sm:inline">Verda / </span>
              <span className="font-semibold text-[#132019]">{currentNavLabel}</span>
            </div>
          </div>

          <button
            onClick={() => openQuickModal('expense')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#14452F] text-white text-xs font-medium rounded-lg hover:bg-[#0F3524] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Lançamento rápido
          </button>
        </header>

        <main
          className={`flex-1 max-w-7xl w-full mx-auto px-4 sm:px-8 ${
            profile.compactMode ? 'py-5' : 'py-7'
          }`}
        >
          {activeNav === 'dashboard' && (
            <DashboardView
              profile={profile}
              incomes={incomes}
              expenses={expenses}
              plans={plans}
              contributions={contributions}
              selectedYear={selectedYear}
              selectedMonth={selectedMonth}
              onChangeYear={setSelectedYear}
              onChangeMonth={setSelectedMonth}
              onQuickAdd={openQuickModal}
              onNavigate={setActiveNav}
              onSeedSample={async () => {
                if (activeUid !== LOCAL_DEMO_UID) {
                  await seedSampleMonthData(activeUid);
                }
                notify('Dados ilustrativos adicionados ao seu painel.');
              }}
            />
          )}

          {activeNav === 'incomes' && (
            <IncomesView
              uid={activeUid}
              currency={profile.currency}
              incomes={incomes}
              onNotify={notify}
            />
          )}

          {activeNav === 'expenses' && (
            <ExpensesView
              uid={activeUid}
              currency={profile.currency}
              expenses={expenses}
              customCategories={customCategories}
              onNotify={notify}
            />
          )}

          {activeNav === 'planning' && (
            <PlanningView
              uid={activeUid}
              currency={profile.currency}
              plans={plans}
              incomes={incomes}
              expenses={expenses}
              contributions={contributions}
              customCategories={customCategories}
              onNotify={notify}
            />
          )}

          {activeNav === 'investments' && (
            <InvestmentsView
              uid={activeUid}
              currency={profile.currency}
              goals={goals}
              contributions={contributions}
              onNotify={notify}
            />
          )}

          {activeNav === 'education' && (
            <EducationView
              uid={activeUid}
              learningProgress={learningProgress}
              onNotify={notify}
            />
          )}

          {activeNav === 'history' && (
            <HistoryView
              uid={activeUid}
              profile={profile}
              incomes={incomes}
              expenses={expenses}
              contributions={contributions}
              goals={goals}
              plans={plans}
              customCategories={customCategories}
              onNotify={notify}
            />
          )}

          {activeNav === 'reports' && (
            <ReportsView
              profile={profile}
              incomes={incomes}
              expenses={expenses}
              plans={plans}
              goals={goals}
              contributions={contributions}
              onNotify={notify}
            />
          )}

          {activeNav === 'settings' && (
            <SettingsView
              uid={activeUid}
              profile={profile}
              customCategories={customCategories}
              onNotify={notify}
            />
          )}
        </main>
      </div>

      {/* Quick Entry Modal */}
      {quickModal && (
        <div className="fixed inset-0 z-50 bg-black/35 flex items-center justify-center p-4">
          <div className="bg-white border border-[#E4E8E5] rounded-2xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div className="inline-flex items-center gap-1 p-1 bg-[#F2F4F2] rounded-lg">
                <button
                  type="button"
                  onClick={() => setQuickModal('expense')}
                  className={`px-3 py-1 text-xs font-medium rounded-md cursor-pointer ${
                    quickModal === 'expense' ? 'bg-white text-[#132019] shadow-sm' : 'text-[#64746B]'
                  }`}
                >
                  Despesa
                </button>
                <button
                  type="button"
                  onClick={() => setQuickModal('income')}
                  className={`px-3 py-1 text-xs font-medium rounded-md cursor-pointer ${
                    quickModal === 'income' ? 'bg-white text-[#132019] shadow-sm' : 'text-[#64746B]'
                  }`}
                >
                  Receita
                </button>
              </div>
              <button
                onClick={() => setQuickModal(null)}
                className="p-1.5 text-[#64746B] hover:text-[#132019] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleQuickSubmit} className="space-y-3.5">
              <div>
                <label className="block text-xs font-medium text-[#4D5E55] mb-1">
                  {quickModal === 'income' ? 'Fonte da receita' : 'Descrição da despesa'}
                </label>
                <input
                  type="text"
                  required
                  value={qDesc}
                  onChange={(e) => setQDesc(e.target.value)}
                  placeholder={quickModal === 'income' ? 'Ex: Salário' : 'Ex: Supermercado'}
                  className="w-full px-3.5 py-2 text-sm border border-[#E4E8E5] rounded-lg"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#4D5E55] mb-1">Valor</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    required
                    value={qAmount}
                    onChange={(e) => setQAmount(e.target.value)}
                    placeholder="0,00"
                    className="w-full px-3.5 py-2 text-sm border border-[#E4E8E5] rounded-lg font-mono-num"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#4D5E55] mb-1">Data</label>
                  <input
                    type="date"
                    required
                    value={qDate}
                    onChange={(e) => setQDate(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-[#E4E8E5] rounded-lg font-mono-num"
                  />
                </div>
              </div>

              {quickModal === 'expense' ? (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-[#4D5E55] mb-1">Categoria</label>
                    <select
                      value={qCategory}
                      onChange={(e) => setQCategory(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-[#E4E8E5] rounded-lg bg-white"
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
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#4D5E55] mb-1">Pagamento</label>
                    <select
                      value={qPayment}
                      onChange={(e) => setQPayment(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-[#E4E8E5] rounded-lg bg-white"
                    >
                      {PAYMENT_METHODS.map((pm) => (
                        <option key={pm} value={pm}>
                          {pm}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-[#4D5E55] mb-1">Origem</label>
                    <select
                      value={qOrigin}
                      onChange={(e) => setQOrigin(e.target.value as IncomeOrigin)}
                      className="w-full px-3 py-2 text-sm border border-[#E4E8E5] rounded-lg bg-white"
                    >
                      {Object.entries(INCOME_ORIGIN_LABELS).map(([k, label]) => (
                        <option key={k} value={k}>
                          {label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#4D5E55] mb-1">Tipo</label>
                    <select
                      value={qFreq}
                      onChange={(e) => setQFreq(e.target.value as FlowFrequency)}
                      className="w-full px-3 py-2 text-sm border border-[#E4E8E5] rounded-lg bg-white"
                    >
                      <option value="fixa">Fixa</option>
                      <option value="variavel">Variável</option>
                    </select>
                  </div>
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setQuickModal(null)}
                  className="px-4 py-2 text-xs text-[#64746B] cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={qSaving}
                  className="px-5 py-2 bg-[#14452F] text-white text-xs font-medium rounded-lg hover:bg-[#0F3524] cursor-pointer"
                >
                  {qSaving ? 'Salvando...' : 'Confirmar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Confirmation Toast */}
      {toastMsg && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-50 bg-[#132019] text-white text-xs font-medium px-4 py-3 rounded-xl shadow-lg flex items-center gap-2"
        >
          <CheckCircle2 className="w-4 h-4 text-[#4ADE80]" />
          <span>{toastMsg}</span>
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <FinanceWorkspace />
    </ErrorBoundary>
  );
}
