import {
  type CustomCategory,
  type ExpenseEntry,
  type FinancialPlan,
  type IncomeEntry,
  type InvestmentContribution,
  type InvestmentGoal,
  type LearningProgress,
  type UserProfile,
} from '../types/finance';

export const LOCAL_DEMO_UID = 'local-demo-user';
const STORAGE_KEY = 'verda_local_finance_v1';

export interface LocalFinanceState {
  profile: UserProfile;
  incomes: IncomeEntry[];
  expenses: ExpenseEntry[];
  categories: CustomCategory[];
  plans: FinancialPlan[];
  goals: InvestmentGoal[];
  contributions: InvestmentContribution[];
  learning: LearningProgress[];
}

type Listener = () => void;
const listeners = new Set<Listener>();

export function subscribeLocalStore(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function notifyListeners() {
  listeners.forEach((fn) => fn());
}

function offsetMonth(monthsAgo: number): { y: number; m: string } {
  const now = new Date();
  const d = new Date(now.getFullYear(), now.getMonth() - monthsAgo, 1);
  return {
    y: d.getFullYear(),
    m: String(d.getMonth() + 1).padStart(2, '0'),
  };
}

export function buildInitialDemoState(): LocalFinanceState {
  const m0 = offsetMonth(0);
  const m1 = offsetMonth(1);
  const m2 = offsetMonth(2);
  const m3 = offsetMonth(3);

  return {
    profile: {
      uid: LOCAL_DEMO_UID,
      name: 'Conta Demonstração',
      email: 'apresentacao@verda.app',
      currency: 'BRL',
      cycleDay: 1,
      periodMode: 'monthly',
      compactMode: false,
      alertsEnabled: true,
      alertThresholdPct: 90,
    },
    incomes: [
      {
        id: 'inc-1',
        userId: LOCAL_DEMO_UID,
        source: 'Salário Principal',
        originType: 'salario',
        description: 'Remuneração mensal líquida',
        amount: 6200,
        incomeType: 'fixa',
        date: `${m0.y}-${m0.m}-05`,
        notes: '',
      },
      {
        id: 'inc-2',
        userId: LOCAL_DEMO_UID,
        source: 'Consultoria Freelancer',
        originType: 'freelancer',
        description: 'Projeto de design e planejamento',
        amount: 1450,
        incomeType: 'variavel',
        date: `${m0.y}-${m0.m}-14`,
        notes: '',
      },
      {
        id: 'inc-3',
        userId: LOCAL_DEMO_UID,
        source: 'Dividendos e Rendimentos',
        originType: 'investimentos',
        description: 'Proventos mensais',
        amount: 320,
        incomeType: 'variavel',
        date: `${m0.y}-${m0.m}-18`,
        notes: '',
      },
      {
        id: 'inc-4',
        userId: LOCAL_DEMO_UID,
        source: 'Salário Principal',
        originType: 'salario',
        description: 'Remuneração mensal líquida',
        amount: 6200,
        incomeType: 'fixa',
        date: `${m1.y}-${m1.m}-05`,
        notes: '',
      },
      {
        id: 'inc-5',
        userId: LOCAL_DEMO_UID,
        source: 'Consultoria Freelancer',
        originType: 'freelancer',
        description: 'Entrega mensal',
        amount: 980,
        incomeType: 'variavel',
        date: `${m1.y}-${m1.m}-16`,
        notes: '',
      },
      {
        id: 'inc-6',
        userId: LOCAL_DEMO_UID,
        source: 'Salário Principal',
        originType: 'salario',
        description: 'Remuneração mensal líquida',
        amount: 6200,
        incomeType: 'fixa',
        date: `${m2.y}-${m2.m}-05`,
        notes: '',
      },
      {
        id: 'inc-7',
        userId: LOCAL_DEMO_UID,
        source: 'Salário Principal',
        originType: 'salario',
        description: 'Remuneração mensal líquida',
        amount: 5900,
        incomeType: 'fixa',
        date: `${m3.y}-${m3.m}-05`,
        notes: '',
      },
    ],
    expenses: [
      {
        id: 'exp-1',
        userId: LOCAL_DEMO_UID,
        description: 'Aluguel e Condomínio',
        amount: 1850,
        category: 'Moradia',
        date: `${m0.y}-${m0.m}-06`,
        expenseType: 'fixa',
        paymentMethod: 'Pix',
        notes: '',
      },
      {
        id: 'exp-2',
        userId: LOCAL_DEMO_UID,
        description: 'Supermercado e Feira',
        amount: 980,
        category: 'Alimentação',
        date: `${m0.y}-${m0.m}-09`,
        expenseType: 'variavel',
        paymentMethod: 'Cartão de Débito',
        notes: '',
      },
      {
        id: 'exp-3',
        userId: LOCAL_DEMO_UID,
        description: 'Transporte e Combustível',
        amount: 460,
        category: 'Transporte',
        date: `${m0.y}-${m0.m}-11`,
        expenseType: 'variavel',
        paymentMethod: 'Cartão de Crédito',
        notes: '',
      },
      {
        id: 'exp-4',
        userId: LOCAL_DEMO_UID,
        description: 'Plano de Saúde e Farmácia',
        amount: 340,
        category: 'Saúde',
        date: `${m0.y}-${m0.m}-12`,
        expenseType: 'fixa',
        paymentMethod: 'Cartão de Crédito',
        notes: '',
      },
      {
        id: 'exp-5',
        userId: LOCAL_DEMO_UID,
        description: 'Curso de Especialização',
        amount: 280,
        category: 'Educação',
        date: `${m0.y}-${m0.m}-15`,
        expenseType: 'fixa',
        paymentMethod: 'Boleto',
        notes: '',
      },
      {
        id: 'exp-6',
        userId: LOCAL_DEMO_UID,
        description: 'Restaurantes e Cinema',
        amount: 490,
        category: 'Lazer',
        date: `${m0.y}-${m0.m}-17`,
        expenseType: 'variavel',
        paymentMethod: 'Cartão de Crédito',
        notes: '',
      },
      {
        id: 'exp-7',
        userId: LOCAL_DEMO_UID,
        description: 'Assinaturas Digitais e Internet',
        amount: 165,
        category: 'Assinaturas',
        date: `${m0.y}-${m0.m}-08`,
        expenseType: 'fixa',
        paymentMethod: 'Cartão de Crédito',
        notes: '',
      },
      {
        id: 'exp-8',
        userId: LOCAL_DEMO_UID,
        description: 'Moradia e Contas Básicas',
        amount: 1840,
        category: 'Moradia',
        date: `${m1.y}-${m1.m}-06`,
        expenseType: 'fixa',
        paymentMethod: 'Pix',
        notes: '',
      },
      {
        id: 'exp-9',
        userId: LOCAL_DEMO_UID,
        description: 'Supermercado Mensal',
        amount: 920,
        category: 'Alimentação',
        date: `${m1.y}-${m1.m}-10`,
        expenseType: 'variavel',
        paymentMethod: 'Cartão de Débito',
        notes: '',
      },
      {
        id: 'exp-10',
        userId: LOCAL_DEMO_UID,
        description: 'Lazer e Compras',
        amount: 680,
        category: 'Lazer',
        date: `${m1.y}-${m1.m}-19`,
        expenseType: 'variavel',
        paymentMethod: 'Cartão de Crédito',
        notes: '',
      },
      {
        id: 'exp-11',
        userId: LOCAL_DEMO_UID,
        description: 'Despesas Essenciais',
        amount: 3150,
        category: 'Moradia',
        date: `${m2.y}-${m2.m}-06`,
        expenseType: 'fixa',
        paymentMethod: 'Pix',
        notes: '',
      },
      {
        id: 'exp-12',
        userId: LOCAL_DEMO_UID,
        description: 'Despesas Gerais do Mês',
        amount: 3650,
        category: 'Alimentação',
        date: `${m3.y}-${m3.m}-08`,
        expenseType: 'variavel',
        paymentMethod: 'Cartão de Débito',
        notes: '',
      },
    ],
    categories: [],
    plans: [
      {
        id: 'plan-1',
        userId: LOCAL_DEMO_UID,
        name: 'Regra 50 / 30 / 20',
        mode: 'percentage',
        isPrimary: true,
        allocations: [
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
        ],
      },
      {
        id: 'plan-2',
        userId: LOCAL_DEMO_UID,
        name: 'Orçamento Mensal por Valor Fixo',
        mode: 'fixed',
        isPrimary: false,
        allocations: [
          { label: 'Moradia', value: 1900, categories: ['Moradia'] },
          { label: 'Alimentação', value: 1000, categories: ['Alimentação'] },
          { label: 'Transporte', value: 500, categories: ['Transporte'] },
          { label: 'Lazer', value: 450, categories: ['Lazer'] },
          { label: 'Investimentos', value: 1200, categories: ['Investimentos'] },
        ],
      },
    ],
    goals: [
      {
        id: 'goal-1',
        userId: LOCAL_DEMO_UID,
        name: 'Reserva de Emergência (6 meses)',
        category: 'Reserva de emergência',
        targetAmount: 24000,
        currentAmount: 14500,
        monthlyTarget: 1000,
        deadline: `${m0.y + 1}-10-31`,
        notes: 'Liquidez diária para segurança familiar.',
      },
      {
        id: 'goal-2',
        userId: LOCAL_DEMO_UID,
        name: 'Entrada do Imóvel',
        category: 'Compra de imóvel',
        targetAmount: 80000,
        currentAmount: 22400,
        monthlyTarget: 1500,
        deadline: `${m0.y + 3}-12-31`,
        notes: 'Fundo dedicado à aquisição do primeiro imóvel.',
      },
      {
        id: 'goal-3',
        userId: LOCAL_DEMO_UID,
        name: 'Viagem de Férias',
        category: 'Viagens',
        targetAmount: 12000,
        currentAmount: 4800,
        monthlyTarget: 500,
        deadline: `${m0.y + 1}-07-15`,
        notes: 'Planejamento sem parcelamentos.',
      },
    ],
    contributions: [
      {
        id: 'contrib-1',
        userId: LOCAL_DEMO_UID,
        goalId: 'goal-1',
        goalName: 'Reserva de Emergência (6 meses)',
        amount: 1000,
        date: `${m0.y}-${m0.m}-07`,
        notes: 'Aporte mensal programado',
      },
      {
        id: 'contrib-2',
        userId: LOCAL_DEMO_UID,
        goalId: 'goal-2',
        goalName: 'Entrada do Imóvel',
        amount: 600,
        date: `${m0.y}-${m0.m}-10`,
        notes: 'Aporte complementar',
      },
      {
        id: 'contrib-3',
        userId: LOCAL_DEMO_UID,
        goalId: 'goal-1',
        goalName: 'Reserva de Emergência (6 meses)',
        amount: 1000,
        date: `${m1.y}-${m1.m}-07`,
        notes: 'Aporte mensal',
      },
    ],
    learning: [
      {
        id: 'art-organizacao-pessoal',
        userId: LOCAL_DEMO_UID,
        articleId: 'art-organizacao-pessoal',
        isRead: true,
        isFavorite: true,
        progressPct: 100,
        lastPosition: 100,
      },
      {
        id: 'art-reserva-emergencia',
        userId: LOCAL_DEMO_UID,
        articleId: 'art-reserva-emergencia',
        isRead: true,
        isFavorite: false,
        progressPct: 100,
        lastPosition: 100,
      },
      {
        id: 'art-planejamento-financeiro',
        userId: LOCAL_DEMO_UID,
        articleId: 'art-planejamento-financeiro',
        isRead: false,
        isFavorite: true,
        progressPct: 60,
        lastPosition: 60,
      },
    ],
  };
}

export function loadLocalStore(): LocalFinanceState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      return JSON.parse(raw) as LocalFinanceState;
    }
  } catch {
    // fallback below
  }
  const initial = buildInitialDemoState();
  saveLocalStore(initial);
  return initial;
}

export function saveLocalStore(state: LocalFinanceState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage quota errors
  }
  notifyListeners();
}

export function resetLocalStore(): LocalFinanceState {
  const fresh = buildInitialDemoState();
  saveLocalStore(fresh);
  return fresh;
}

export function genLocalId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}
