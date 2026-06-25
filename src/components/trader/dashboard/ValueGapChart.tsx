import { Info } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';
import { ValueGapDataPoint } from '../types';

interface ValueGapChartProps {
  data: ValueGapDataPoint[];
}

export const ValueGapChart = ({ data }: ValueGapChartProps) => {
  const formatCurrency = (value: number) => {
    if (value >= 100000) return `₹${(value / 100000).toFixed(0)}L`;
    if (value >= 1000) return `₹${(value / 1000).toFixed(0)}K`;
    return `₹${value}`;
  };

  // Calculate total savings
  const totalDiscom = data.reduce((sum, d) => sum + d.discomCost, 0);
  const totalProlt = data.reduce((sum, d) => sum + d.proltCost, 0);
  const totalSavings = totalDiscom - totalProlt;
  const savingsPercent = ((totalSavings / totalDiscom) * 100).toFixed(1);

  return (
    <Card className="bg-white dark:bg-card border border-border dark:border-border/60">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CardTitle className="text-base font-semibold text-foreground dark:text-foreground">
              Value Gap Analysis
            </CardTitle>
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <button className="text-muted-foreground hover:text-foreground transition-colors">
                    <Info className="w-3.5 h-3.5" />
                  </button>
                </TooltipTrigger>
                <TooltipContent side="top" className="max-w-[220px] text-xs">
                  Compares DISCOM baseline cost vs Prolt optimized landed cost. The gap represents your savings opportunity.
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          </div>
          <div className="text-right">
            <p className="text-xs text-muted-foreground">Monthly Savings</p>
            <p className="text-lg font-bold text-cockpit-profit">
              {formatCurrency(totalSavings)} <span className="text-xs font-normal">({savingsPercent}%)</span>
            </p>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="h-[220px]">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="discomGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#9CA3AF" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#9CA3AF" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="proltGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#00C853" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#00C853" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
              <XAxis 
                dataKey="day" 
                tick={{ fontSize: 10, fill: '#6B7280' }}
                tickFormatter={(value) => `${value}`}
                axisLine={{ stroke: '#E5E7EB' }}
              />
              <YAxis 
                tick={{ fontSize: 10, fill: '#6B7280' }}
                tickFormatter={(value) => formatCurrency(value)}
                axisLine={{ stroke: '#E5E7EB' }}
                width={60}
              />
              <RechartsTooltip
                content={({ active, payload, label }) => {
                  if (active && payload && payload.length) {
                    const discom = payload[0]?.value as number;
                    const prolt = payload[1]?.value as number;
                    const gap = discom - prolt;
                    return (
                      <div className="bg-white dark:bg-popover border border-border dark:border-border rounded-lg p-3 shadow-lg">
                        <p className="text-xs text-muted-foreground mb-2">Day {label}</p>
                        <div className="space-y-1 text-sm">
                          <div className="flex items-center gap-2">
                            <span className="w-2 h-2 rounded-full bg-muted-foreground" />
                            <span className="text-muted-foreground">DISCOM Baseline:</span>
                            <span className="font-medium">{formatCurrency(discom)}</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="w-2 h-2 rounded-full bg-cockpit-profit" />
                            <span className="text-muted-foreground">Prolt Optimized:</span>
                            <span className="font-medium">{formatCurrency(prolt)}</span>
                          </div>
                          <div className="pt-1 border-t border-border mt-1">
                            <span className="text-cockpit-profit font-medium">Gap: {formatCurrency(gap)}</span>
                          </div>
                        </div>
                      </div>
                    );
                  }
                  return null;
                }}
              />
              <Legend 
                wrapperStyle={{ fontSize: '11px' }}
                iconType="circle"
                formatter={(value) => (
                  <span className="text-muted-foreground">{value}</span>
                )}
              />
              <Area
                type="monotone"
                dataKey="discomCost"
                name="DISCOM Baseline"
                stroke="#9CA3AF"
                strokeWidth={2}
                fill="url(#discomGradient)"
              />
              <Area
                type="monotone"
                dataKey="proltCost"
                name="Prolt Optimized"
                stroke="#00C853"
                strokeWidth={2}
                fill="url(#proltGradient)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
};
