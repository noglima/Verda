import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { db, handleFirestoreError, OperationType } from './firebase';
import {
  type CategoryGroup,
  type CurrencyCode,
  type CustomCategory,
  type ExpenseEntry,
  type FinancialPlan,
  type FlowFrequency,
  type IncomeEntry,
  type IncomeOrigin,
  type InvestmentContribution,
  type InvestmentGoal,
  type LearningProgress,
  type PeriodMode,
  type PlanAllocation,
  type PlanMode,
  type UserProfile,
  VALIDATION_LIMITS,
  getTodayDateStr,
} from '../types/finance';

import {
  genLocalId,
  LOCAL_DEMO_UID,
  loadLocalStore,
  saveLocalStore,
  subscribeLocalStore,
} from './localStore';

function clampStr(val: string | undefined | null, max: number): string {
  return String(val ?? '').trim().slice(0, max);
}

function clampAmount(val: number): number {
  const num = Number(val);
  if (!Number.isFinite(num) || num <= 0) return 0.01;
  return Math.min(Math.round(num * 100) / 100, VALIDATION_LIMITS.MAX_AMOUNT);
}

export async function ensureUserProfile(user: User): Promise<UserProfile> {
  const path = `users/${user.uid}`;
  const ref = doc(db, 'users', user.uid);
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      return snap.data() as UserProfile;
    }

    const newProfile = {
      uid: user.uid,
      name: clampStr(user.displayName || user.email?.split('@')[0] || 'Usuário', VALIDATION_LIMITS.NAME_MAX),
      email: clampStr(user.email || 'usuario@verda.app', 160),
      currency: 'BRL' as CurrencyCode,
      cycleDay: 1,
      periodMode: 'monthly' as PeriodMode,
      compactMode: false,
      alertsEnabled: true,
      alertThresholdPct: 90,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    await setDoc(ref, newProfile);

    // Create default 50/30/20 primary plan for new user
    const defaultPlanRef = doc(collection(db, 'users', user.uid, 'plans'));
    await setDoc(defaultPlanRef, {
      userId: user.uid,
      name: 'Regra 50 / 30 / 20',
      mode: 'percentage' as PlanMode,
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
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    const freshSnap = await getDoc(ref);
    return (freshSnap.data() as UserProfile) || (newProfile as unknown as UserProfile);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateUserProfile(
  uid: string,
  updates: Partial<
    Pick<
      UserProfile,
      'name' | 'currency' | 'cycleDay' | 'periodMode' | 'compactMode' | 'alertsEnabled' | 'alertThresholdPct'
    >
  >
): Promise<void> {
  if (uid === LOCAL_DEMO_UID) {
    const store = loadLocalStore();
    store.profile = {
      ...store.profile,
      ...updates,
      name: updates.name !== undefined ? clampStr(updates.name, VALIDATION_LIMITS.NAME_MAX) || 'Visitante' : store.profile.name,
    };
    saveLocalStore(store);
    return;
  }

  const path = `users/${uid}`;
  try {
    const payload: Record<string, unknown> = { updatedAt: serverTimestamp() };
    if (updates.name !== undefined) payload.name = clampStr(updates.name, VALIDATION_LIMITS.NAME_MAX) || 'Usuário';
    if (updates.currency !== undefined) payload.currency = updates.currency;
    if (updates.cycleDay !== undefined) {
      payload.cycleDay = Math.max(1, Math.min(28, Math.round(updates.cycleDay)));
    }
    if (updates.periodMode !== undefined) payload.periodMode = updates.periodMode;
    if (updates.compactMode !== undefined) payload.compactMode = Boolean(updates.compactMode);
    if (updates.alertsEnabled !== undefined) payload.alertsEnabled = Boolean(updates.alertsEnabled);
    if (updates.alertThresholdPct !== undefined) {
      payload.alertThresholdPct = Math.max(50, Math.min(100, Math.round(updates.alertThresholdPct)));
    }
    await updateDoc(doc(db, 'users', uid), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export function subscribeUserCollection<T>(
  uid: string,
  subcollection: 'incomes' | 'expenses' | 'categories' | 'plans' | 'goals' | 'contributions' | 'learning',
  onData: (items: T[]) => void,
  orderField?: string,
  maxItems = 500
): Unsubscribe {
  if (uid === LOCAL_DEMO_UID) {
    const emit = () => {
      const store = loadLocalStore();
      onData((store[subcollection] as unknown as T[]) || []);
    };
    emit();
    return subscribeLocalStore(emit);
  }

  const path = `users/${uid}/${subcollection}`;
  const colRef = collection(db, 'users', uid, subcollection);
  const q = orderField
    ? query(colRef, where('userId', '==', uid), orderBy(orderField, 'desc'), limit(maxItems))
    : query(colRef, where('userId', '==', uid), limit(maxItems));

  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs.map((d) => ({
        id: d.id,
        ...d.data(),
      })) as T[];
      onData(items);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

// --- Incomes CRUD ---
export async function createIncome(
  uid: string,
  data: {
    source: string;
    originType: IncomeOrigin;
    description: string;
    amount: number;
    incomeType: FlowFrequency;
    date: string;
    notes: string;
  }
): Promise<void> {
  if (uid === LOCAL_DEMO_UID) {
    const store = loadLocalStore();
    store.incomes.unshift({
      id: genLocalId('inc'),
      userId: uid,
      source: clampStr(data.source, VALIDATION_LIMITS.SOURCE_MAX) || 'Receita',
      originType: data.originType,
      description: clampStr(data.description, VALIDATION_LIMITS.DESCRIPTION_MAX),
      amount: clampAmount(data.amount),
      incomeType: data.incomeType,
      date: VALIDATION_LIMITS.DATE_PATTERN.test(data.date) ? data.date : getTodayDateStr(),
      notes: clampStr(data.notes, VALIDATION_LIMITS.NOTES_MAX),
    });
    saveLocalStore(store);
    return;
  }

  const path = `users/${uid}/incomes`;
  try {
    await addDoc(collection(db, 'users', uid, 'incomes'), {
      userId: uid,
      source: clampStr(data.source, VALIDATION_LIMITS.SOURCE_MAX) || 'Receita',
      originType: data.originType,
      description: clampStr(data.description, VALIDATION_LIMITS.DESCRIPTION_MAX),
      amount: clampAmount(data.amount),
      incomeType: data.incomeType,
      date: VALIDATION_LIMITS.DATE_PATTERN.test(data.date) ? data.date : getTodayDateStr(),
      notes: clampStr(data.notes, VALIDATION_LIMITS.NOTES_MAX),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateIncome(
  uid: string,
  incomeId: string,
  data: {
    source: string;
    originType: IncomeOrigin;
    description: string;
    amount: number;
    incomeType: FlowFrequency;
    date: string;
    notes: string;
  }
): Promise<void> {
  if (uid === LOCAL_DEMO_UID) {
    const store = loadLocalStore();
    store.incomes = store.incomes.map((inc) =>
      inc.id === incomeId
        ? {
            ...inc,
            source: clampStr(data.source, VALIDATION_LIMITS.SOURCE_MAX) || 'Receita',
            originType: data.originType,
            description: clampStr(data.description, VALIDATION_LIMITS.DESCRIPTION_MAX),
            amount: clampAmount(data.amount),
            incomeType: data.incomeType,
            date: VALIDATION_LIMITS.DATE_PATTERN.test(data.date) ? data.date : getTodayDateStr(),
            notes: clampStr(data.notes, VALIDATION_LIMITS.NOTES_MAX),
          }
        : inc
    );
    saveLocalStore(store);
    return;
  }

  const path = `users/${uid}/incomes/${incomeId}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'incomes', incomeId), {
      source: clampStr(data.source, VALIDATION_LIMITS.SOURCE_MAX) || 'Receita',
      originType: data.originType,
      description: clampStr(data.description, VALIDATION_LIMITS.DESCRIPTION_MAX),
      amount: clampAmount(data.amount),
      incomeType: data.incomeType,
      date: VALIDATION_LIMITS.DATE_PATTERN.test(data.date) ? data.date : getTodayDateStr(),
      notes: clampStr(data.notes, VALIDATION_LIMITS.NOTES_MAX),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteIncome(uid: string, incomeId: string): Promise<void> {
  if (uid === LOCAL_DEMO_UID) {
    const store = loadLocalStore();
    store.incomes = store.incomes.filter((i) => i.id !== incomeId);
    saveLocalStore(store);
    return;
  }

  const path = `users/${uid}/incomes/${incomeId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'incomes', incomeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// --- Expenses CRUD ---
export async function createExpense(
  uid: string,
  data: {
    description: string;
    amount: number;
    category: string;
    date: string;
    expenseType: FlowFrequency;
    paymentMethod: string;
    notes: string;
  }
): Promise<void> {
  if (uid === LOCAL_DEMO_UID) {
    const store = loadLocalStore();
    store.expenses.unshift({
      id: genLocalId('exp'),
      userId: uid,
      description: clampStr(data.description, VALIDATION_LIMITS.DESCRIPTION_MAX) || 'Despesa',
      amount: clampAmount(data.amount),
      category: clampStr(data.category, VALIDATION_LIMITS.CATEGORY_MAX) || 'Outros',
      date: VALIDATION_LIMITS.DATE_PATTERN.test(data.date) ? data.date : getTodayDateStr(),
      expenseType: data.expenseType,
      paymentMethod: clampStr(data.paymentMethod, 50) || 'Pix',
      notes: clampStr(data.notes, VALIDATION_LIMITS.NOTES_MAX),
    });
    saveLocalStore(store);
    return;
  }

  const path = `users/${uid}/expenses`;
  try {
    await addDoc(collection(db, 'users', uid, 'expenses'), {
      userId: uid,
      description: clampStr(data.description, VALIDATION_LIMITS.DESCRIPTION_MAX) || 'Despesa',
      amount: clampAmount(data.amount),
      category: clampStr(data.category, VALIDATION_LIMITS.CATEGORY_MAX) || 'Outros',
      date: VALIDATION_LIMITS.DATE_PATTERN.test(data.date) ? data.date : getTodayDateStr(),
      expenseType: data.expenseType,
      paymentMethod: clampStr(data.paymentMethod, 50) || 'Pix',
      notes: clampStr(data.notes, VALIDATION_LIMITS.NOTES_MAX),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateExpense(
  uid: string,
  expenseId: string,
  data: {
    description: string;
    amount: number;
    category: string;
    date: string;
    expenseType: FlowFrequency;
    paymentMethod: string;
    notes: string;
  }
): Promise<void> {
  if (uid === LOCAL_DEMO_UID) {
    const store = loadLocalStore();
    store.expenses = store.expenses.map((exp) =>
      exp.id === expenseId
        ? {
            ...exp,
            description: clampStr(data.description, VALIDATION_LIMITS.DESCRIPTION_MAX) || 'Despesa',
            amount: clampAmount(data.amount),
            category: clampStr(data.category, VALIDATION_LIMITS.CATEGORY_MAX) || 'Outros',
            date: VALIDATION_LIMITS.DATE_PATTERN.test(data.date) ? data.date : getTodayDateStr(),
            expenseType: data.expenseType,
            paymentMethod: clampStr(data.paymentMethod, 50) || 'Pix',
            notes: clampStr(data.notes, VALIDATION_LIMITS.NOTES_MAX),
          }
        : exp
    );
    saveLocalStore(store);
    return;
  }

  const path = `users/${uid}/expenses/${expenseId}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'expenses', expenseId), {
      description: clampStr(data.description, VALIDATION_LIMITS.DESCRIPTION_MAX) || 'Despesa',
      amount: clampAmount(data.amount),
      category: clampStr(data.category, VALIDATION_LIMITS.CATEGORY_MAX) || 'Outros',
      date: VALIDATION_LIMITS.DATE_PATTERN.test(data.date) ? data.date : getTodayDateStr(),
      expenseType: data.expenseType,
      paymentMethod: clampStr(data.paymentMethod, 50) || 'Pix',
      notes: clampStr(data.notes, VALIDATION_LIMITS.NOTES_MAX),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteExpense(uid: string, expenseId: string): Promise<void> {
  if (uid === LOCAL_DEMO_UID) {
    const store = loadLocalStore();
    store.expenses = store.expenses.filter((e) => e.id !== expenseId);
    saveLocalStore(store);
    return;
  }

  const path = `users/${uid}/expenses/${expenseId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'expenses', expenseId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// --- Custom Categories ---
export async function createCustomCategory(
  uid: string,
  name: string,
  group: CategoryGroup
): Promise<void> {
  if (uid === LOCAL_DEMO_UID) {
    const store = loadLocalStore();
    store.categories.push({
      id: genLocalId('cat'),
      userId: uid,
      name: clampStr(name, 50) || 'Nova Categoria',
      group,
    });
    saveLocalStore(store);
    return;
  }

  const path = `users/${uid}/categories`;
  try {
    await addDoc(collection(db, 'users', uid, 'categories'), {
      userId: uid,
      name: clampStr(name, 50) || 'Nova Categoria',
      group,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteCustomCategory(uid: string, categoryId: string): Promise<void> {
  if (uid === LOCAL_DEMO_UID) {
    const store = loadLocalStore();
    store.categories = store.categories.filter((c) => c.id !== categoryId);
    saveLocalStore(store);
    return;
  }

  const path = `users/${uid}/categories/${categoryId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'categories', categoryId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// --- Financial Plans CRUD ---
function sanitizeAllocations(allocations: PlanAllocation[]): PlanAllocation[] {
  return allocations.slice(0, VALIDATION_LIMITS.ALLOCATIONS_MAX).map((a) => ({
    label: clampStr(a.label, 80) || 'Categoria',
    value: Math.max(0, Math.round(Number(a.value || 0) * 100) / 100),
    categories: Array.isArray(a.categories) ? a.categories.slice(0, 15) : [],
  }));
}

export async function createPlan(
  uid: string,
  data: { name: string; mode: PlanMode; isPrimary: boolean; allocations: PlanAllocation[] },
  existingPlans: FinancialPlan[]
): Promise<void> {
  if (uid === LOCAL_DEMO_UID) {
    const store = loadLocalStore();
    if (data.isPrimary) {
      store.plans = store.plans.map((p) => ({ ...p, isPrimary: false }));
    }
    store.plans.push({
      id: genLocalId('plan'),
      userId: uid,
      name: clampStr(data.name, VALIDATION_LIMITS.PLAN_NAME_MAX) || 'Meu Planejamento',
      mode: data.mode,
      isPrimary: Boolean(data.isPrimary),
      allocations: sanitizeAllocations(data.allocations),
    });
    saveLocalStore(store);
    return;
  }

  const path = `users/${uid}/plans`;
  try {
    const batch = writeBatch(db);
    if (data.isPrimary) {
      existingPlans.forEach((p) => {
        if (p.isPrimary) {
          batch.update(doc(db, 'users', uid, 'plans', p.id), {
            isPrimary: false,
            updatedAt: serverTimestamp(),
          });
        }
      });
    }
    const newRef = doc(collection(db, 'users', uid, 'plans'));
    batch.set(newRef, {
      userId: uid,
      name: clampStr(data.name, VALIDATION_LIMITS.PLAN_NAME_MAX) || 'Meu Planejamento',
      mode: data.mode,
      isPrimary: Boolean(data.isPrimary),
      allocations: sanitizeAllocations(data.allocations),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updatePlan(
  uid: string,
  planId: string,
  data: { name: string; mode: PlanMode; isPrimary: boolean; allocations: PlanAllocation[] },
  existingPlans: FinancialPlan[]
): Promise<void> {
  if (uid === LOCAL_DEMO_UID) {
    const store = loadLocalStore();
    store.plans = store.plans.map((p) => {
      if (p.id === planId) {
        return {
          ...p,
          name: clampStr(data.name, VALIDATION_LIMITS.PLAN_NAME_MAX) || 'Meu Planejamento',
          mode: data.mode,
          isPrimary: Boolean(data.isPrimary),
          allocations: sanitizeAllocations(data.allocations),
        };
      }
      return data.isPrimary ? { ...p, isPrimary: false } : p;
    });
    saveLocalStore(store);
    return;
  }

  const path = `users/${uid}/plans/${planId}`;
  try {
    const batch = writeBatch(db);
    if (data.isPrimary) {
      existingPlans.forEach((p) => {
        if (p.id !== planId && p.isPrimary) {
          batch.update(doc(db, 'users', uid, 'plans', p.id), {
            isPrimary: false,
            updatedAt: serverTimestamp(),
          });
        }
      });
    }
    batch.update(doc(db, 'users', uid, 'plans', planId), {
      name: clampStr(data.name, VALIDATION_LIMITS.PLAN_NAME_MAX) || 'Meu Planejamento',
      mode: data.mode,
      isPrimary: Boolean(data.isPrimary),
      allocations: sanitizeAllocations(data.allocations),
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function setPrimaryPlan(
  uid: string,
  planId: string,
  existingPlans: FinancialPlan[]
): Promise<void> {
  if (uid === LOCAL_DEMO_UID) {
    const store = loadLocalStore();
    store.plans = store.plans.map((p) => ({
      ...p,
      isPrimary: p.id === planId,
    }));
    saveLocalStore(store);
    return;
  }

  const path = `users/${uid}/plans/${planId}`;
  try {
    const batch = writeBatch(db);
    existingPlans.forEach((p) => {
      const shouldBePrimary = p.id === planId;
      if (p.isPrimary !== shouldBePrimary) {
        batch.update(doc(db, 'users', uid, 'plans', p.id), {
          isPrimary: shouldBePrimary,
          updatedAt: serverTimestamp(),
        });
      }
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deletePlan(uid: string, planId: string): Promise<void> {
  if (uid === LOCAL_DEMO_UID) {
    const store = loadLocalStore();
    store.plans = store.plans.filter((p) => p.id !== planId);
    saveLocalStore(store);
    return;
  }

  const path = `users/${uid}/plans/${planId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'plans', planId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// --- Investment Goals & Contributions CRUD ---
export async function createGoal(
  uid: string,
  data: {
    name: string;
    category: string;
    targetAmount: number;
    currentAmount: number;
    monthlyTarget: number;
    deadline: string;
    notes: string;
  }
): Promise<void> {
  if (uid === LOCAL_DEMO_UID) {
    const store = loadLocalStore();
    store.goals.push({
      id: genLocalId('goal'),
      userId: uid,
      name: clampStr(data.name, VALIDATION_LIMITS.GOAL_NAME_MAX) || 'Objetivo Financeiro',
      category: clampStr(data.category, VALIDATION_LIMITS.CATEGORY_MAX) || 'Patrimônio de longo prazo',
      targetAmount: clampAmount(data.targetAmount),
      currentAmount: Math.max(0, Math.round(Number(data.currentAmount || 0) * 100) / 100),
      monthlyTarget: Math.max(0, Math.round(Number(data.monthlyTarget || 0) * 100) / 100),
      deadline: VALIDATION_LIMITS.DATE_PATTERN.test(data.deadline) ? data.deadline : getTodayDateStr(),
      notes: clampStr(data.notes, VALIDATION_LIMITS.NOTES_MAX),
    });
    saveLocalStore(store);
    return;
  }

  const path = `users/${uid}/goals`;
  try {
    await addDoc(collection(db, 'users', uid, 'goals'), {
      userId: uid,
      name: clampStr(data.name, VALIDATION_LIMITS.GOAL_NAME_MAX) || 'Objetivo Financeiro',
      category: clampStr(data.category, VALIDATION_LIMITS.CATEGORY_MAX) || 'Patrimônio de longo prazo',
      targetAmount: clampAmount(data.targetAmount),
      currentAmount: Math.max(0, Math.round(Number(data.currentAmount || 0) * 100) / 100),
      monthlyTarget: Math.max(0, Math.round(Number(data.monthlyTarget || 0) * 100) / 100),
      deadline: VALIDATION_LIMITS.DATE_PATTERN.test(data.deadline) ? data.deadline : getTodayDateStr(),
      notes: clampStr(data.notes, VALIDATION_LIMITS.NOTES_MAX),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateGoal(
  uid: string,
  goalId: string,
  data: {
    name: string;
    category: string;
    targetAmount: number;
    currentAmount: number;
    monthlyTarget: number;
    deadline: string;
    notes: string;
  }
): Promise<void> {
  if (uid === LOCAL_DEMO_UID) {
    const store = loadLocalStore();
    store.goals = store.goals.map((g) =>
      g.id === goalId
        ? {
            ...g,
            name: clampStr(data.name, VALIDATION_LIMITS.GOAL_NAME_MAX) || 'Objetivo Financeiro',
            category: clampStr(data.category, VALIDATION_LIMITS.CATEGORY_MAX) || 'Patrimônio de longo prazo',
            targetAmount: clampAmount(data.targetAmount),
            currentAmount: Math.max(0, Math.round(Number(data.currentAmount || 0) * 100) / 100),
            monthlyTarget: Math.max(0, Math.round(Number(data.monthlyTarget || 0) * 100) / 100),
            deadline: VALIDATION_LIMITS.DATE_PATTERN.test(data.deadline) ? data.deadline : getTodayDateStr(),
            notes: clampStr(data.notes, VALIDATION_LIMITS.NOTES_MAX),
          }
        : g
    );
    saveLocalStore(store);
    return;
  }

  const path = `users/${uid}/goals/${goalId}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'goals', goalId), {
      name: clampStr(data.name, VALIDATION_LIMITS.GOAL_NAME_MAX) || 'Objetivo Financeiro',
      category: clampStr(data.category, VALIDATION_LIMITS.CATEGORY_MAX) || 'Patrimônio de longo prazo',
      targetAmount: clampAmount(data.targetAmount),
      currentAmount: Math.max(0, Math.round(Number(data.currentAmount || 0) * 100) / 100),
      monthlyTarget: Math.max(0, Math.round(Number(data.monthlyTarget || 0) * 100) / 100),
      deadline: VALIDATION_LIMITS.DATE_PATTERN.test(data.deadline) ? data.deadline : getTodayDateStr(),
      notes: clampStr(data.notes, VALIDATION_LIMITS.NOTES_MAX),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteGoal(
  uid: string,
  goalId: string,
  relatedContributions: InvestmentContribution[]
): Promise<void> {
  if (uid === LOCAL_DEMO_UID) {
    const store = loadLocalStore();
    store.goals = store.goals.filter((g) => g.id !== goalId);
    store.contributions = store.contributions.filter((c) => c.goalId !== goalId);
    saveLocalStore(store);
    return;
  }

  const path = `users/${uid}/goals/${goalId}`;
  try {
    const batch = writeBatch(db);
    relatedContributions
      .filter((c) => c.goalId === goalId)
      .forEach((c) => {
        batch.delete(doc(db, 'users', uid, 'contributions', c.id));
      });
    batch.delete(doc(db, 'users', uid, 'goals', goalId));
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function recordContribution(
  uid: string,
  goal: InvestmentGoal,
  data: { amount: number; date: string; notes: string }
): Promise<void> {
  const cleanAmount = clampAmount(data.amount);
  if (uid === LOCAL_DEMO_UID) {
    const store = loadLocalStore();
    store.contributions.unshift({
      id: genLocalId('contrib'),
      userId: uid,
      goalId: goal.id,
      goalName: clampStr(goal.name, VALIDATION_LIMITS.GOAL_NAME_MAX),
      amount: cleanAmount,
      date: VALIDATION_LIMITS.DATE_PATTERN.test(data.date) ? data.date : getTodayDateStr(),
      notes: clampStr(data.notes, VALIDATION_LIMITS.NOTES_MAX),
    });
    store.goals = store.goals.map((g) =>
      g.id === goal.id
        ? { ...g, currentAmount: Math.round((g.currentAmount + cleanAmount) * 100) / 100 }
        : g
    );
    saveLocalStore(store);
    return;
  }

  const path = `users/${uid}/contributions`;
  try {
    const batch = writeBatch(db);
    const contribRef = doc(collection(db, 'users', uid, 'contributions'));
    batch.set(contribRef, {
      userId: uid,
      goalId: goal.id,
      goalName: clampStr(goal.name, VALIDATION_LIMITS.GOAL_NAME_MAX),
      amount: cleanAmount,
      date: VALIDATION_LIMITS.DATE_PATTERN.test(data.date) ? data.date : getTodayDateStr(),
      notes: clampStr(data.notes, VALIDATION_LIMITS.NOTES_MAX),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch.update(doc(db, 'users', uid, 'goals', goal.id), {
      currentAmount: Math.round((goal.currentAmount + cleanAmount) * 100) / 100,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteContribution(
  uid: string,
  contribution: InvestmentContribution,
  goal?: InvestmentGoal
): Promise<void> {
  if (uid === LOCAL_DEMO_UID) {
    const store = loadLocalStore();
    store.contributions = store.contributions.filter((c) => c.id !== contribution.id);
    if (goal) {
      store.goals = store.goals.map((g) =>
        g.id === goal.id
          ? {
              ...g,
              currentAmount: Math.max(0, Math.round((g.currentAmount - contribution.amount) * 100) / 100),
            }
          : g
      );
    }
    saveLocalStore(store);
    return;
  }

  const path = `users/${uid}/contributions/${contribution.id}`;
  try {
    const batch = writeBatch(db);
    batch.delete(doc(db, 'users', uid, 'contributions', contribution.id));
    if (goal) {
      batch.update(doc(db, 'users', uid, 'goals', goal.id), {
        currentAmount: Math.max(0, Math.round((goal.currentAmount - contribution.amount) * 100) / 100),
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// --- Education Progress ---
export async function saveLearningProgress(
  uid: string,
  articleId: string,
  data: { isRead: boolean; isFavorite: boolean; progressPct: number; lastPosition: number }
): Promise<void> {
  if (uid === LOCAL_DEMO_UID) {
    const store = loadLocalStore();
    const existingIdx = store.learning.findIndex((l) => l.articleId === articleId);
    const updatedItem: LearningProgress = {
      id: articleId,
      userId: uid,
      articleId,
      isRead: Boolean(data.isRead),
      isFavorite: Boolean(data.isFavorite),
      progressPct: Math.max(0, Math.min(100, Math.round(data.progressPct))),
      lastPosition: Math.max(0, Math.round(data.lastPosition)),
    };
    if (existingIdx >= 0) {
      store.learning[existingIdx] = updatedItem;
    } else {
      store.learning.push(updatedItem);
    }
    saveLocalStore(store);
    return;
  }

  const path = `users/${uid}/learning/${articleId}`;
  try {
    await setDoc(doc(db, 'users', uid, 'learning', articleId), {
      userId: uid,
      articleId,
      isRead: Boolean(data.isRead),
      isFavorite: Boolean(data.isFavorite),
      progressPct: Math.max(0, Math.min(100, Math.round(data.progressPct))),
      lastPosition: Math.max(0, Math.round(data.lastPosition)),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// --- Optional Sample Data Seeder (strictly user-triggered, <= 10 docs) ---
export async function seedSampleMonthData(uid: string): Promise<void> {
  const path = `users/${uid}`;
  try {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const prevDate = new Date(y, now.getMonth() - 1, 1);
    const py = prevDate.getFullYear();
    const pm = String(prevDate.getMonth() + 1).padStart(2, '0');

    const batch = writeBatch(db);

    const sampleIncomes = [
      { source: 'Salário Principal', originType: 'salario', description: 'Pagamento mensal líquido', amount: 5200, incomeType: 'fixa', date: `${y}-${m}-05`, notes: '' },
      { source: 'Projeto Freelancer', originType: 'freelancer', description: 'Consultoria pontual', amount: 1150, incomeType: 'variavel', date: `${y}-${m}-12`, notes: '' },
      { source: 'Salário Principal', originType: 'salario', description: 'Mês anterior', amount: 5200, incomeType: 'fixa', date: `${py}-${pm}-05`, notes: '' },
    ];
    sampleIncomes.forEach((item) => {
      const ref = doc(collection(db, 'users', uid, 'incomes'));
      batch.set(ref, { userId: uid, ...item, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
    });

    const sampleExpenses = [
      { description: 'Aluguel e Condomínio', amount: 1650, category: 'Moradia', date: `${y}-${m}-06`, expenseType: 'fixa', paymentMethod: 'Pix', notes: '' },
      { description: 'Supermercado do Mês', amount: 890, category: 'Alimentação', date: `${y}-${m}-08`, expenseType: 'variavel', paymentMethod: 'Cartão de Débito', notes: '' },
      { description: 'Transporte e Combustível', amount: 420, category: 'Transporte', date: `${y}-${m}-10`, expenseType: 'variavel', paymentMethod: 'Cartão de Crédito', notes: '' },
      { description: 'Assinaturas Digitais', amount: 110, category: 'Assinaturas', date: `${y}-${m}-11`, expenseType: 'fixa', paymentMethod: 'Cartão de Crédito', notes: '' },
      { description: 'Aporte Reserva Mensal', amount: 900, category: 'Investimentos', date: `${y}-${m}-07`, expenseType: 'fixa', paymentMethod: 'Transferência', notes: '' },
    ];
    sampleExpenses.forEach((item) => {
      const ref = doc(collection(db, 'users', uid, 'expenses'));
      batch.set(ref, { userId: uid, ...item, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
    });

    const goalRef = doc(collection(db, 'users', uid, 'goals'));
    batch.set(goalRef, {
      userId: uid,
      name: 'Reserva de Emergência (6 meses)',
      category: 'Reserva de emergência',
      targetAmount: 24000,
      currentAmount: 9600,
      monthlyTarget: 900,
      deadline: `${y + 1}-12-31`,
      notes: 'Meta prioritária de segurança financeira.',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export type { CustomCategory, IncomeEntry, ExpenseEntry, FinancialPlan, InvestmentGoal, InvestmentContribution, LearningProgress };
