import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  CurrencyCode,
  ExpenseEntry,
  IncomeEntry,
  InvestmentContribution,
  formatCurrency,
  formatDateBR,
} from '../types/finance';

export interface UnifiedTransactionRow {
  id: string;
  kind: 'Receita' | 'Despesa' | 'Aporte';
  date: string;
  description: string;
  categoryOrOrigin: string;
  paymentOrType: string;
  amount: number;
}

export function exportTransactionsToCSV(
  rows: UnifiedTransactionRow[],
  currency: CurrencyCode,
  filename = 'verda-relatorio-financeiro.csv'
) {
  const headers = ['Data', 'Tipo', 'Descrição', 'Categoria / Origem', 'Modalidade / Pagamento', 'Valor'];
  const csvLines = [
    headers.join(';'),
    ...rows.map((row) =>
      [
        formatDateBR(row.date),
        row.kind,
        `"${row.description.replace(/"/g, '""')}"`,
        `"${row.categoryOrOrigin.replace(/"/g, '""')}"`,
        `"${row.paymentOrType.replace(/"/g, '""')}"`,
        `"${formatCurrency(row.amount, currency)}"`,
      ].join(';')
    ),
  ];

  const bom = '\uFEFF';
  const blob = new Blob([bom + csvLines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportFinancialReportPDF(params: {
  userName: string;
  periodLabel: string;
  currency: CurrencyCode;
  totalIncome: number;
  totalExpenses: number;
  totalInvested: number;
  balance: number;
  incomes: IncomeEntry[];
  expenses: ExpenseEntry[];
  contributions: InvestmentContribution[];
}) {
  const {
    userName,
    periodLabel,
    currency,
    totalIncome,
    totalExpenses,
    totalInvested,
    balance,
    incomes,
    expenses,
    contributions,
  } = params;

  const doc = new jsPDF();

  doc.setFillColor(20, 69, 47);
  doc.rect(0, 0, 210, 28, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(16);
  doc.text('Verda — Relatório Financeiro Pessoal', 14, 13);
  doc.setFontSize(10);
  doc.text(`${userName} · Período: ${periodLabel}`, 14, 21);

  doc.setTextColor(19, 32, 25);
  doc.setFontSize(11);
  doc.text('Resumo Consolidado', 14, 38);

  autoTable(doc, {
    startY: 42,
    head: [['Indicador', 'Valor']],
    body: [
      ['Renda Total no Período', formatCurrency(totalIncome, currency)],
      ['Despesas Totais', formatCurrency(totalExpenses, currency)],
      ['Aportes em Investimentos', formatCurrency(totalInvested, currency)],
      ['Saldo Disponível', formatCurrency(balance, currency)],
    ],
    theme: 'grid',
    headStyles: { fillColor: [20, 69, 47] },
    styles: { fontSize: 9 },
  });

  const rows: string[][] = [
    ...incomes.map((inc) => [
      formatDateBR(inc.date),
      'Receita',
      inc.source,
      inc.incomeType === 'fixa' ? 'Fixa' : 'Variável',
      formatCurrency(inc.amount, currency),
    ]),
    ...expenses.map((exp) => [
      formatDateBR(exp.date),
      'Despesa',
      `${exp.description} (${exp.category})`,
      exp.paymentMethod,
      `- ${formatCurrency(exp.amount, currency)}`,
    ]),
    ...contributions.map((c) => [
      formatDateBR(c.date),
      'Aporte',
      c.goalName,
      'Investimento',
      formatCurrency(c.amount, currency),
    ]),
  ].sort((a, b) => b[0].localeCompare(a[0]));

  const lastY = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 85;
  doc.setFontSize(11);
  doc.text('Movimentações Registradas', 14, lastY + 12);

  autoTable(doc, {
    startY: lastY + 16,
    head: [['Data', 'Tipo', 'Descrição / Categoria', 'Meio / Modalidade', 'Valor']],
    body: rows.length > 0 ? rows : [['—', '—', 'Nenhuma movimentação no período', '—', '—']],
    theme: 'striped',
    headStyles: { fillColor: [20, 69, 47] },
    styles: { fontSize: 8.5 },
  });

  doc.save(`verda-relatorio-${periodLabel.toLowerCase().replace(/\s+/g, '-')}.pdf`);
}
