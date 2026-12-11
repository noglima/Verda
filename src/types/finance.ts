import type { Timestamp } from 'firebase/firestore';

export type CurrencyCode = 'BRL' | 'USD' | 'EUR';
export type PeriodMode = 'monthly' | 'biweekly' | 'annual';
export type IncomeOrigin = 'salario' | 'freelancer' | 'negocio' | 'aluguel' | 'investimentos' | 'outros';
export type FlowFrequency = 'fixa' | 'variavel';
export type PlanMode = 'percentage' | 'fixed';
export type CategoryGroup = 'necessidades' | 'estilo_de_vida' | 'investimentos';

export type NavSection =
  | 'dashboard'
  | 'incomes'
  | 'expenses'
  | 'planning'
  | 'investments'
  | 'education'
  | 'history'
  | 'reports'
  | 'settings';

export const VALIDATION_LIMITS = {
  ID_PATTERN: /^[a-zA-Z0-9_\-]+$/,
  DATE_PATTERN: /^\d{4}-\d{2}-\d{2}$/,
  NAME_MAX: 100,
  SOURCE_MAX: 120,
  DESCRIPTION_MAX: 200,
  CATEGORY_MAX: 60,
  NOTES_MAX: 500,
  PLAN_NAME_MAX: 100,
  GOAL_NAME_MAX: 120,
  ALLOCATIONS_MAX: 20,
  MAX_AMOUNT: 1000000000,
} as const;

export const DEFAULT_EXPENSE_CATEGORIES: { name: string; group: CategoryGroup }[] = [
  { name: 'Moradia', group: 'necessidades' },
  { name: 'Alimentação', group: 'necessidades' },
  { name: 'Transporte', group: 'necessidades' },
  { name: 'Saúde', group: 'necessidades' },
  { name: 'Educação', group: 'necessidades' },
  { name: 'Lazer', group: 'estilo_de_vida' },
  { name: 'Assinaturas', group: 'estilo_de_vida' },
  { name: 'Compras', group: 'estilo_de_vida' },
  { name: 'Investimentos', group: 'investimentos' },
  { name: 'Outros', group: 'estilo_de_vida' },
];

export const PAYMENT_METHODS = [
  'Pix',
  'Cartão de Crédito',
  'Cartão de Débito',
  'Dinheiro',
  'Transferência',
  'Boleto',
] as const;

export const INCOME_ORIGIN_LABELS: Record<IncomeOrigin, string> = {
  salario: 'Salário',
  freelancer: 'Freelancer',
  negocio: 'Negócio próprio',
  aluguel: 'Aluguel',
  investimentos: 'Rendimentos',
  outros: 'Outros',
};

export const GOAL_CATEGORIES = [
  'Reserva de emergência',
  'Compra de imóvel',
  'Compra de veículo',
  'Aposentadoria',
  'Independência financeira',
  'Viagens',
  'Patrimônio de longo prazo',
] as const;

export interface UserProfile {
  uid: string;
  name: string;
  email: string;
  currency: CurrencyCode;
  cycleDay: number;
  periodMode: PeriodMode;
  compactMode: boolean;
  alertsEnabled: boolean;
  alertThresholdPct: number;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface IncomeEntry {
  id: string;
  userId: string;
  source: string;
  originType: IncomeOrigin;
  description: string;
  amount: number;
  incomeType: FlowFrequency;
  date: string;
  notes: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface ExpenseEntry {
  id: string;
  userId: string;
  description: string;
  amount: number;
  category: string;
  date: string;
  expenseType: FlowFrequency;
  paymentMethod: string;
  notes: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface CustomCategory {
  id: string;
  userId: string;
  name: string;
  group: CategoryGroup;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface PlanAllocation {
  label: string;
  value: number;
  categories: string[];
}

export interface FinancialPlan {
  id: string;
  userId: string;
  name: string;
  mode: PlanMode;
  isPrimary: boolean;
  allocations: PlanAllocation[];
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface InvestmentGoal {
  id: string;
  userId: string;
  name: string;
  category: string;
  targetAmount: number;
  currentAmount: number;
  monthlyTarget: number;
  deadline: string;
  notes: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface InvestmentContribution {
  id: string;
  userId: string;
  goalId: string;
  goalName: string;
  amount: number;
  date: string;
  notes: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface LearningProgress {
  id: string;
  userId: string;
  articleId: string;
  isRead: boolean;
  isFavorite: boolean;
  progressPct: number;
  lastPosition: number;
  updatedAt?: Timestamp;
}

export function formatCurrency(value: number, currency: CurrencyCode = 'BRL'): string {
  const localeMap: Record<CurrencyCode, string> = {
    BRL: 'pt-BR',
    USD: 'en-US',
    EUR: 'de-DE',
  };
  return new Intl.NumberFormat(localeMap[currency], {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number.isFinite(value) ? value : 0);
}

export function formatDateBR(dateStr: string): string {
  if (!dateStr || !VALIDATION_LIMITS.DATE_PATTERN.test(dateStr)) return dateStr;
  const [y, m, d] = dateStr.split('-');
  return `${d}/${m}/${y}`;
}

export function getMonthLabel(yearMonth: string): string {
  const [y, m] = yearMonth.split('-').map(Number);
  if (!y || !m) return yearMonth;
  const date = new Date(y, m - 1, 1);
  return date.toLocaleDateString('pt-BR', { month: 'short', year: 'numeric' }).replace('.', '');
}

export function getCurrentMonthKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

export function getTodayDateStr(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}
