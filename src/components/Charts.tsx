import { useState } from 'react';
import { formatCurrency, type CurrencyCode } from '../types/finance';

export interface MonthlyMetricPoint {
  monthKey: string;
  label: string;
  income: number;
  expenses: number;
  balance: number;
  savings: number;
}

export function IncomeVsExpenseBarChart({
  data,
  currency,
}: {
  data: MonthlyMetricPoint[];
  currency: CurrencyCode;
}) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const maxVal = Math.max(100, ...data.flatMap((d) => [d.income, d.expenses]));

  if (data.length === 0) {
    return (
      <div className="h-56 flex items-center justify-center text-sm text-[#64746B]">
        Sem movimentações registradas neste período.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-end gap-5 text-xs text-[#4D5E55]">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-sm bg-[#14452F] inline-block" />
          Ganhos
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-sm bg-[#9DB5A8] inline-block" />
          Gastos
        </span>
      </div>

      <div className="relative h-52 flex items-end justify-between gap-2 pt-8 pb-2 border-b border-[#E4E8E5]">
        {data.map((point, idx) => {
          const incPct = Math.max(4, Math.round((point.income / maxVal) * 100));
          const expPct = Math.max(4, Math.round((point.expenses / maxVal) * 100));
          const isHovered = hoveredIdx === idx;
          return (
            <div
              key={point.monthKey}
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx(null)}
              className="relative flex-1 h-full flex flex-col justify-end items-center group"
            >
              {isHovered && (
                <div className="absolute -top-2 left-1/2 -translate-x-1/2 z-10 bg-[#132019] text-white text-[11px] rounded-lg px-2.5 py-1.5 whitespace-nowrap pointer-events-none shadow-sm">
                  <div className="font-medium mb-0.5">{point.label}</div>
                  <div className="font-mono-num">Ganhos: {formatCurrency(point.income, currency)}</div>
                  <div className="font-mono-num">Gastos: {formatCurrency(point.expenses, currency)}</div>
                </div>
              )}
              <div className="w-full max-w-[44px] h-40 flex items-end justify-center gap-1">
                <div
                  style={{ height: `${point.income > 0 ? incPct : 2}%` }}
                  className="flex-1 bg-[#14452F] rounded-t-sm transition-all duration-200 group-hover:bg-[#1E6F4E]"
                />
                <div
                  style={{ height: `${point.expenses > 0 ? expPct : 2}%` }}
                  className="flex-1 bg-[#9DB5A8] rounded-t-sm transition-all duration-200 group-hover:bg-[#7A9B89]"
                />
              </div>
            </div>
          );
        })}
      </div>

      <div className="flex items-center justify-between gap-2">
        {data.map((point) => (
          <span key={point.monthKey} className="flex-1 text-center text-[11px] text-[#64746B] truncate">
            {point.label}
          </span>
        ))}
      </div>
    </div>
  );
}

export function BalanceEvolutionLineChart({
  data,
  currency,
}: {
  data: MonthlyMetricPoint[];
  currency: CurrencyCode;
}) {
  const [activeIdx, setActiveIdx] = useState<number | null>(null);

  if (data.length === 0) {
    return (
      <div className="h-56 flex items-center justify-center text-sm text-[#64746B]">
        Sem histórico suficiente para exibir a evolução.
      </div>
    );
  }

  const values = data.map((d) => d.balance);
  const minVal = Math.min(0, ...values);
  const maxVal = Math.max(100, ...values);
  const range = Math.max(1, maxVal - minVal);

  const width = 540;
  const height = 180;
  const padX = 24;
  const padY = 20;
  const usableW = width - padX * 2;
  const usableH = height - padY * 2;

  const points = data.map((d, idx) => {
    const x = data.length === 1 ? width / 2 : padX + (idx / (data.length - 1)) * usableW;
    const y = padY + (1 - (d.balance - minVal) / range) * usableH;
    return { ...d, x, y };
  });

  const polylinePoints = points.map((p) => `${p.x},${p.y}`).join(' ');
  const zeroY = padY + (1 - (0 - minVal) / range) * usableH;
  const activePoint = activeIdx !== null ? points[activeIdx] : points[points.length - 1];

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between text-xs text-[#4D5E55]">
        <span>{activePoint ? `${activePoint.label}` : ''}</span>
        <span className="font-mono-num font-semibold text-[#132019]">
          {activePoint ? formatCurrency(activePoint.balance, currency) : ''}
        </span>
      </div>
      <div className="w-full overflow-hidden">
        <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-44 overflow-visible">
          <line
            x1={padX}
            y1={zeroY}
            x2={width - padX}
            y2={zeroY}
            stroke="#D6DDD8"
            strokeDasharray="4 4"
            strokeWidth="1"
          />
          {points.length > 1 && (
            <polyline
              fill="none"
              stroke="#14452F"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              points={polylinePoints}
            />
          )}
          {points.map((p, idx) => (
            <g key={p.monthKey}>
              <circle
                cx={p.x}
                cy={p.y}
                r={activeIdx === idx ? 5.5 : 4}
                fill={p.balance >= 0 ? '#14452F' : '#B91C1C'}
                stroke="#FFFFFF"
                strokeWidth="2"
                className="cursor-pointer transition-all"
                onMouseEnter={() => setActiveIdx(idx)}
                onMouseLeave={() => setActiveIdx(null)}
              />
            </g>
          ))}
        </svg>
      </div>
      <div className="flex items-center justify-between gap-2">
        {data.map((point) => (
          <span key={point.monthKey} className="flex-1 text-center text-[11px] text-[#64746B] truncate">
            {point.label}
          </span>
        ))}
      </div>
    </div>
  );
}

export function ExpenseCategoryBreakdown({
  items,
  currency,
}: {
  items: { category: string; amount: number; pct: number }[];
  currency: CurrencyCode;
}) {
  if (items.length === 0) {
    return (
      <div className="py-10 text-center text-sm text-[#64746B]">
        Nenhuma despesa registrada para o período selecionado.
      </div>
    );
  }

  const palette = ['#14452F', '#215F42', '#2E7D5B', '#4F9675', '#78B096', '#A1C7B5', '#C2D8CD'];

  return (
    <div className="space-y-3.5">
      {items.slice(0, 7).map((item, idx) => (
        <div key={item.category} className="space-y-1.5">
          <div className="flex items-center justify-between text-sm">
            <span className="font-medium text-[#132019] truncate pr-3">{item.category}</span>
            <span className="font-mono-num text-xs text-[#4D5E55] whitespace-nowrap shrink-0">
              {formatCurrency(item.amount, currency)} · {item.pct.toFixed(1)}%
            </span>
          </div>
          <div className="h-2 w-full bg-[#EFF2F0] rounded-full overflow-hidden">
            <div
              style={{
                width: `${Math.min(100, Math.max(2, item.pct))}%`,
                backgroundColor: palette[idx % palette.length],
              }}
              className="h-full rounded-full transition-all duration-300"
            />
          </div>
        </div>
      ))}
    </div>
  );
}

export function MonthlySavingsTrendChart({
  data,
  currency,
}: {
  data: MonthlyMetricPoint[];
  currency: CurrencyCode;
}) {
  const maxSav = Math.max(100, ...data.map((d) => Math.abs(d.savings)));

  if (data.length === 0) {
    return (
      <div className="h-44 flex items-center justify-center text-sm text-[#64746B]">
        Sem dados de economia mensal disponíveis.
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="h-40 flex items-end justify-between gap-2 border-b border-[#E4E8E5] pb-2 pt-4">
        {data.map((d) => {
          const pct = Math.max(5, Math.round((Math.abs(d.savings) / maxSav) * 100));
          const positive = d.savings >= 0;
          return (
            <div key={d.monthKey} className="flex-1 h-full flex flex-col justify-end items-center group relative">
              <div className="opacity-0 group-hover:opacity-100 transition-opacity absolute -top-2 bg-[#132019] text-white text-[11px] px-2 py-1 rounded whitespace-nowrap pointer-events-none font-mono-num z-10">
                {formatCurrency(d.savings, currency)}
              </div>
              <div
                style={{ height: `${d.savings === 0 ? 3 : pct}%` }}
                className={`w-full max-w-[30px] rounded-t-sm transition-all ${
                  positive ? 'bg-[#2E7D5B]' : 'bg-[#DC2626]'
                }`}
              />
            </div>
          );
        })}
      </div>
      <div className="flex items-center justify-between gap-2">
        {data.map((d) => (
          <span key={d.monthKey} className="flex-1 text-center text-[11px] text-[#64746B] truncate">
            {d.label}
          </span>
        ))}
      </div>
    </div>
  );
}

export function PlanVsActualChart({
  rows,
  currency,
}: {
  rows: { label: string; planned: number; actual: number }[];
  currency: CurrencyCode;
}) {
  if (rows.length === 0) {
    return (
      <div className="py-10 text-center text-sm text-[#64746B]">
        Defina um método de planejamento principal para comparar com seus gastos reais.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {rows.map((row) => {
        const pct = row.planned > 0 ? (row.actual / row.planned) * 100 : row.actual > 0 ? 100 : 0;
        const exceeded = row.planned > 0 && row.actual > row.planned;
        return (
          <div key={row.label} className="space-y-1.5">
            <div className="flex items-center justify-between gap-3 text-sm">
              <span className="font-medium text-[#132019] truncate">{row.label}</span>
              <span className="font-mono-num text-xs text-[#4D5E55] whitespace-nowrap shrink-0">
                {formatCurrency(row.actual, currency)} / {formatCurrency(row.planned, currency)}
              </span>
            </div>
            <div className="h-2.5 w-full bg-[#EFF2F0] rounded-full overflow-hidden">
              <div
                style={{ width: `${Math.min(100, Math.max(0, pct))}%` }}
                className={`h-full rounded-full transition-all duration-300 ${
                  exceeded ? 'bg-[#B91C1C]' : 'bg-[#14452F]'
                }`}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}
