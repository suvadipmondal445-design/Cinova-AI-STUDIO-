import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { FinancialPoint } from '../../types/cinova';

interface FinancialChartProps {
  points: FinancialPoint[];
  unit: string;
}

export function FinancialChart({ points, unit }: FinancialChartProps) {
  const validPoints = points.filter((p) => p.revenueCr !== null || p.netProfitCr !== null);
  if (validPoints.length === 0) return null;

  const data = validPoints.map((p) => ({
    period: p.period,
    Revenue: p.revenueCr ?? 0,
    'Net Profit': p.netProfitCr ?? 0,
    basis: p.basis ?? 'Unspecified',
  }));

  return (
    <div className="border-3 border-ink bg-background p-4 shadow-panel">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h4 className="font-display text-xl text-foreground">
          Reported Revenue & Net Profit ({unit})
        </h4>
        <span className="text-xs font-semibold text-muted-foreground">
          Plotted strictly from retrieved figures
        </span>
      </div>
      <div className="h-64 w-full min-w-0">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 8, right: 12, left: 4, bottom: 4 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border) / 0.25)" />
            <XAxis
              dataKey="period"
              tick={{ fill: 'hsl(var(--foreground))', fontSize: 12, fontWeight: 600 }}
              axisLine={{ stroke: 'hsl(var(--ink-black))', strokeWidth: 2 }}
            />
            <YAxis
              tick={{ fill: 'hsl(var(--foreground))', fontSize: 11 }}
              axisLine={{ stroke: 'hsl(var(--ink-black))', strokeWidth: 2 }}
              tickFormatter={(val: number) =>
                Math.abs(val) >= 1000 ? `${(val / 1000).toFixed(0)}k` : String(val)
              }
            />
            <Tooltip
              contentStyle={{
                backgroundColor: 'hsl(var(--card))',
                border: '3px solid hsl(var(--ink-black))',
                color: 'hsl(var(--foreground))',
                fontSize: '12px',
              }}
              formatter={(value: unknown, name: unknown) => [
                typeof value === 'number'
                  ? `${value.toLocaleString('en-IN')} ${unit}`
                  : 'Not available',
                String(name),
              ]}
            />
            <Legend wrapperStyle={{ fontSize: '12px', fontWeight: 600 }} />
            <Bar dataKey="Revenue" fill="hsl(var(--hero-blue))" stroke="hsl(var(--ink-black))" strokeWidth={1.5} />
            <Bar dataKey="Net Profit" fill="hsl(var(--gamma-green))" stroke="hsl(var(--ink-black))" strokeWidth={1.5} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
