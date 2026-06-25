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

interface MonthlyEarningsChartProps {
  data: ValueGapDataPoint[];
  commissionRate?: number; // Commission rate per kWh
}

export const MonthlyEarningsChart = ({ data, commissionRate = 0.07 }: MonthlyEarningsChartProps) => {
  const formatCurrency = (value: number) => {
    if (value >= 100000) return `₹${(value / 100000).toFixed(1)}L`;
    if (value >= 1000) return `₹${(value / 1000).toFixed(0)}K`;
    return `₹${value.toFixed(0)}`;
  };

  // Transform data to show daily earnings (commission based on savings)
  const earningsData = data.map(d => {
    const savings = d.discomCost - d.proltCost;
    // Commission is earned on the OA volume traded (approximated from proltCost)
    const dailyCommission = (d.proltCost * 0.1) * commissionRate; // Simplified commission calc
    return {
      day: d.day,
      earnings: Math.round(dailyCommission),
      potential: Math.round(dailyCommission * 1.3), // 30% more potential
    };
  });

  const totalEarnings = earningsData.reduce((sum, d) => sum + d.earnings, 0);
  const totalPotential = earningsData.reduce((sum, d) => sum + d.potential, 0);
  const captureRate = ((totalEarnings / totalPotential) * 100).toFixed(0);

  return (
    <Card className="bg-white dark:bg-card border border-border dark:border-border/60">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CardTitle className="text-base font-semibold text-foreground dark:text-foreground">
              Your Monthly Commission
            </CardTitle>
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <button className="text-muted-foreground hover:text-foreground transition-colors">
                    <Info className="w-3.5 h-3.5" />
                  </button>
                </TooltipTrigger>
                <TooltipContent side="top" className="max-w-[220px] text-xs">
                  Your daily commission earnings from OA trades. Green shows actual earnings, dashed line shows potential.
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          </div>
          <div className="text-right">
            <p className="text-xs text-muted-foreground">Your Earnings This Month</p>
            <p className="text-lg font-bold text-cockpit-profit">
              {formatCurrency(totalEarnings)} <span className="text-xs font-normal text-muted-foreground">({captureRate}% captured)</span>
            </p>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="h-[220px]">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={earningsData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="earningsGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#00C853" stopOpacity={0.4} />
                  <stop offset="95%" stopColor="#00C853" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="potentialGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#9CA3AF" stopOpacity={0.2} />
                  <stop offset="95%" stopColor="#9CA3AF" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" vertical={false} />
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
                width={50}
              />
              <RechartsTooltip
                content={({ active, payload, label }) => {
                  if (active && payload && payload.length) {
                    const earnings = payload[0]?.value as number;
                    const potential = payload[1]?.value as number;
                    const missed = potential - earnings;
                    return (
                      <div className="bg-white dark:bg-popover border border-border dark:border-border rounded-lg p-3 shadow-lg">
                        <p className="text-xs text-muted-foreground mb-2">Day {label}</p>
                        <div className="space-y-1 text-sm">
                          <div className="flex items-center gap-2">
                            <span className="w-2 h-2 rounded-full bg-cockpit-profit" />
                            <span className="text-muted-foreground">Your Earnings:</span>
                            <span className="font-medium text-cockpit-profit">{formatCurrency(earnings)}</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="w-2 h-2 rounded-full bg-muted-foreground" />
                            <span className="text-muted-foreground">Potential:</span>
                            <span className="font-medium">{formatCurrency(potential)}</span>
                          </div>
                          {missed > 0 && (
                            <div className="pt-1 border-t border-border mt-1">
                              <span className="text-amber-500 text-xs">Missed: {formatCurrency(missed)}</span>
                            </div>
                          )}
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
                dataKey="potential"
                name="Potential"
                stroke="#9CA3AF"
                strokeWidth={1}
                strokeDasharray="4 4"
                fill="url(#potentialGradient)"
              />
              <Area
                type="monotone"
                dataKey="earnings"
                name="Your Earnings"
                stroke="#00C853"
                strokeWidth={2}
                fill="url(#earningsGradient)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
};
