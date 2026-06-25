import { TrendingUp, TrendingDown, Minus } from 'lucide-react';
import { AreaChart, Area, ResponsiveContainer, Tooltip } from 'recharts';
import { cn } from '@/lib/utils';

interface TrendData {
  month: string;
  value: number;
}

interface TrendChartProps {
  title: string;
  data: TrendData[];
  color: 'secondary' | 'accent' | 'success' | 'warning';
  format: 'currency' | 'percent' | 'number';
  unit?: string;
}

const TrendChart = ({ title, data, color, format, unit }: TrendChartProps) => {
  const firstValue = data[0]?.value || 0;
  const lastValue = data[data.length - 1]?.value || 0;
  const change = lastValue - firstValue;
  const changePercent = firstValue > 0 ? ((change / firstValue) * 100).toFixed(1) : 0;
  
  const trend = change > 0 ? 'up' : change < 0 ? 'down' : 'neutral';
  
  const colorClasses = {
    secondary: 'text-secondary fill-secondary/20 stroke-secondary',
    accent: 'text-accent fill-accent/20 stroke-accent',
    success: 'text-success fill-success/20 stroke-success',
    warning: 'text-warning fill-warning/20 stroke-warning',
  };

  const formatValue = (value: number) => {
    if (format === 'currency') {
      if (value >= 10000000) return `₹${(value / 10000000).toFixed(1)}Cr`;
      if (value >= 100000) return `₹${(value / 100000).toFixed(1)}L`;
      return `₹${(value / 1000).toFixed(0)}K`;
    }
    if (format === 'percent') return `${value}%`;
    if (unit) return `${value.toFixed(1)} ${unit}`;
    return value.toFixed(0);
  };

  return (
    <div className="bg-card rounded-xl p-4 border border-border/50">
      <div className="flex items-start justify-between mb-2">
        <p className="text-xs text-muted-foreground uppercase tracking-wide">{title}</p>
        <div className={cn(
          "flex items-center gap-1 text-xs font-medium",
          trend === 'up' && "text-success",
          trend === 'down' && "text-destructive",
          trend === 'neutral' && "text-muted-foreground"
        )}>
          {trend === 'up' && <TrendingUp className="w-3 h-3" />}
          {trend === 'down' && <TrendingDown className="w-3 h-3" />}
          {trend === 'neutral' && <Minus className="w-3 h-3" />}
          <span>{changePercent}%</span>
        </div>
      </div>
      
      <p className={cn("text-lg font-bold mb-2", colorClasses[color].split(' ')[0])}>
        {formatValue(lastValue)}
      </p>
      
      <div className="h-12">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data}>
            <defs>
              <linearGradient id={`gradient-${color}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={`hsl(var(--${color}))`} stopOpacity={0.3} />
                <stop offset="100%" stopColor={`hsl(var(--${color}))`} stopOpacity={0} />
              </linearGradient>
            </defs>
            <Tooltip
              content={({ active, payload }) => {
                if (active && payload && payload.length) {
                  return (
                    <div className="bg-popover border border-border rounded-lg px-2 py-1 text-xs shadow-md">
                      <p className="font-medium">{formatValue(payload[0].value as number)}</p>
                      <p className="text-muted-foreground">{payload[0].payload.month}</p>
                    </div>
                  );
                }
                return null;
              }}
            />
            <Area
              type="monotone"
              dataKey="value"
              stroke={`hsl(var(--${color}))`}
              strokeWidth={2}
              fill={`url(#gradient-${color})`}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};

interface TrendChartsProps {
  spendTrend: TrendData[];
  demandTrend: TrendData[];
  oaTrend: TrendData[];
  savingsTrend: TrendData[];
}

export const TrendCharts = ({ spendTrend, demandTrend, oaTrend, savingsTrend }: TrendChartsProps) => {
  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-lg font-semibold text-foreground">Month-on-Month Trends</h2>
        <p className="text-sm text-muted-foreground">Direction of key metrics over time</p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <TrendChart
          title="Portfolio Spend"
          data={spendTrend}
          color="accent"
          format="currency"
        />
        <TrendChart
          title="Peak Demand"
          data={demandTrend}
          color="warning"
          format="number"
          unit="kW"
        />
        <TrendChart
          title="OA Penetration"
          data={oaTrend}
          color="secondary"
          format="percent"
        />
        <TrendChart
          title="Savings Captured"
          data={savingsTrend}
          color="success"
          format="currency"
        />
      </div>
    </div>
  );
};
