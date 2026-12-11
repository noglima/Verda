import type { MonthlyMetricPoint } from '../components/Charts';
import {
  type ExpenseEntry,
  type FinancialPlan,
  type IncomeEntry,
  type InvestmentContribution,
  getMonthLabel,
} from '../types/finance';

export function computeMonthlySeries(
  incomes: IncomeEntry[],
  expenses: ExpenseEntry[],
  contributions: InvestmentContribution[],
  selectedYear: number
): MonthlyMetricPoint[] {
  const months: MonthlyMetricPoint[] = [];
  for (let m = 1; m <= 12; m++) {
    const monthStr = String(m).padStart(2, '0');
    const key = `${selectedYear}-${monthStr}`;
    const mInc = incomes
      .filter((i) => i.date.startsWith(key))
      .reduce((acc, cur) => acc + cur.amount, 0);
    const mExp = expenses
      .filter((e) => e.date.startsWith(key))
      .reduce((acc, cur) => acc + cur.amount, 0);
    const mContrib = contributions
      .filter((c) => c.date.startsWith(key))
      .reduce((acc, cur) => acc + cur.amount, 0);

    const mInvestExpense = expenses
      .filter((e) => e.date.startsWith(key) && e.category.toLowerCase() === 'investimentos')
      .reduce((acc, cur) => acc + cur.amount, 0);

    const balance = mInc - mExp;
    const savings = Math.max(0, mInc - (mExp - mInvestExpense)) + mContrib;

    months.push({
      monthKey: key,
      label: getMonthLabel(key).split(' ')[0],
      income: mInc,
      expenses: mExp,
      balance,
      savings: mInc > 0 || mExp > 0 ? mInc - mExp + mInvestExpense + mContrib : 0,
    });
  }
  return months;
}

export function computePlanComparison(
  plan: FinancialPlan | undefined,
  monthIncome: number,
  monthExpenses: ExpenseEntry[],
  monthContributions: InvestmentContribution[]
): { label: string; planned: number; actual: number; exceeded: boolean; usagePct: number }[] {
  if (!plan) return [];

  return plan.allocations.map((alloc) => {
    const planned =
      plan.mode === 'percentage' ? (monthIncome * alloc.value) / 100 : alloc.value;

    const matchedCategories = new Set(alloc.categories.map((c) => c.toLowerCase()));
    const labelLower = alloc.label.toLowerCase();

    let actual = 0;
    if (matchedCategories.size > 0) {
      actual = monthExpenses
        .filter((e) => matchedCategories.has(e.category.toLowerCase()))
        .reduce((sum, e) => sum + e.amount, 0);

      if (matchedCategories.has('investimentos')) {
        actual += monthContributions.reduce((sum, c) => sum + c.amount, 0);
      }
    } else {
      actual = monthExpenses
        .filter((e) => e.category.toLowerCase() === labelLower)
        .reduce((sum, e) => sum + e.amount, 0);

      if (labelLower.includes('invest')) {
        actual += monthContributions.reduce((sum, c) => sum + c.amount, 0);
      }
    }

    const usagePct = planned > 0 ? (actual / planned) * 100 : actual > 0 ? 100 : 0;
    return {
      label: alloc.label,
      planned,
      actual,
      exceeded: planned > 0 && actual > planned,
      usagePct,
    };
  });
}

export function computeMonthKPIs(
  incomes: IncomeEntry[],
  expenses: ExpenseEntry[],
  contributions: InvestmentContribution[],
  monthKey: string
) {
  const mIncomes = incomes.filter((i) => i.date.startsWith(monthKey));
  const mExpenses = expenses.filter((e) => e.date.startsWith(monthKey));
  const mContribs = contributions.filter((c) => c.date.startsWith(monthKey));

  const totalIncome = mIncomes.reduce((s, i) => s + i.amount, 0);
  const totalExpenses = mExpenses.reduce((s, e) => s + e.amount, 0);
  const investExpenses = mExpenses
    .filter((e) => e.category.toLowerCase() === 'investimentos')
    .reduce((s, e) => s + e.amount, 0);
  const totalContrib = mContribs.reduce((s, c) => s + c.amount, 0);

  const totalInvested = investExpenses + totalContrib;
  const availableBalance = totalIncome - totalExpenses;
  const nonInvestExpenses = totalExpenses - investExpenses;
  const totalSaved = Math.max(0, totalIncome - nonInvestExpenses);
  const committedPct = totalIncome > 0 ? (nonInvestExpenses / totalIncome) * 100 : 0;
  const investedPct = totalIncome > 0 ? (totalInvested / totalIncome) * 100 : 0;

  const byCategoryMap = new Map<string, number>();
  mExpenses.forEach((e) => {
    byCategoryMap.set(e.category, (byCategoryMap.get(e.category) || 0) + e.amount);
  });

  const categoryBreakdown = Array.from(byCategoryMap.entries())
    .map(([category, amount]) => ({
      category,
      amount,
      pct: totalExpenses > 0 ? (amount / totalExpenses) * 100 : 0,
    }))
    .sort((a, b) => b.amount - a.amount);

  return {
    mIncomes,
    mExpenses,
    mContribs,
    totalIncome,
    totalExpenses,
    availableBalance,
    totalSaved,
    totalInvested,
    committedPct,
    investedPct,
    categoryBreakdown,
  };
}
