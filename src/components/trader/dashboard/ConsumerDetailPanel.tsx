import { useState } from 'react';
import { X, MapPin, Zap, Battery, TrendingUp, AlertTriangle, Calendar, ChevronLeft, ChevronRight } from 'lucide-react';
import { EnhancedConsumerData } from '../types';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';

interface ConsumerDetailPanelProps {
  consumer: EnhancedConsumerData | null;
  open: boolean;
  onClose: () => void;
}

type TimePeriod = 'day' | 'week' | 'month' | 'year';

export const ConsumerDetailPanel = ({ consumer, open, onClose }: ConsumerDetailPanelProps) => {
  const [timePeriod, setTimePeriod] = useState<TimePeriod>('day');

  if (!consumer) return null;

  const getChartData = () => {
    switch (timePeriod) {
      case 'day':
        return consumer.hourlyData;
      case 'week':
        return consumer.dailyData.slice(-7);
      case 'month':
        return consumer.dailyData;
      case 'year':
        return consumer.monthlyData;
    }
  };

  const getXAxisKey = () => {
    switch (timePeriod) {
      case 'day':
        return 'hour';
      case 'week':
      case 'month':
        return 'date';
      case 'year':
        return 'month';
    }
  };

  const chartData = getChartData();
  const xAxisKey = getXAxisKey();

  // Calculate summary stats from current period
  const totalOa = chartData.reduce((sum, d) => sum + d.oa, 0);
  const totalDiscom = chartData.reduce((sum, d) => sum + d.discom, 0);
  const totalConsumed = chartData.reduce((sum, d) => sum + d.consumed, 0);
  const oaPercent = totalConsumed > 0 ? (totalOa / totalConsumed * 100).toFixed(0) : 0;
  const discomPercent = totalConsumed > 0 ? (totalDiscom / totalConsumed * 100).toFixed(0) : 0;

  const formatCurrency = (value: number) => {
    if (value >= 100000) return `₹${(value / 100000).toFixed(1)}L`;
    if (value >= 1000) return `₹${(value / 1000).toFixed(1)}K`;
    return `₹${value}`;
  };

  const formatEnergy = (value: number) => {
    if (value >= 1000) return `${(value / 1000).toFixed(1)} MWh`;
    return `${value.toFixed(0)} kWh`;
  };

  const getStatusColor = (status: EnhancedConsumerData['status']) => {
    switch (status) {
      case 'online':
        return 'bg-success';
      case 'offline':
        return 'bg-muted-foreground';
      case 'alarm':
        return 'bg-destructive';
    }
  };

  return (
    <Sheet open={open} onOpenChange={onClose}>
      <SheetContent className="w-full sm:max-w-2xl overflow-y-auto">
        <SheetHeader className="pb-4 border-b border-border">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <span className={cn(
                "w-3 h-3 rounded-full",
                getStatusColor(consumer.status),
                consumer.status !== 'offline' && "animate-pulse"
              )} />
              <SheetTitle className="text-xl">{consumer.name}</SheetTitle>
            </div>
            {consumer.riskFlag !== 'low' && (
              <Badge variant={consumer.riskFlag === 'high' ? 'destructive' : 'outline'}>
                {consumer.riskFlag} risk
              </Badge>
            )}
          </div>
          <div className="flex items-center gap-4 text-sm text-muted-foreground mt-2">
            <div className="flex items-center gap-1">
              <MapPin className="w-4 h-4" />
              <span>{consumer.state} • {consumer.discom}</span>
            </div>
            <span>•</span>
            <span>{consumer.category}</span>
            <span>•</span>
            <span>{consumer.connectedLoadMw.toFixed(2)} MW</span>
          </div>
        </SheetHeader>

        <div className="py-6 space-y-6">
          {/* Time Period Selector */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 bg-muted rounded-lg p-1">
              {(['day', 'week', 'month', 'year'] as TimePeriod[]).map((period) => (
                <Button
                  key={period}
                  variant={timePeriod === period ? 'secondary' : 'ghost'}
                  size="sm"
                  className="h-8 capitalize"
                  onClick={() => setTimePeriod(period)}
                >
                  {period}
                </Button>
              ))}
            </div>
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Button variant="ghost" size="icon" className="h-8 w-8">
                <ChevronLeft className="w-4 h-4" />
              </Button>
              <div className="flex items-center gap-1">
                <Calendar className="w-4 h-4" />
                <span>22/12/2025</span>
              </div>
              <Button variant="ghost" size="icon" className="h-8 w-8">
                <ChevronRight className="w-4 h-4" />
              </Button>
            </div>
          </div>

          {/* Summary Cards */}
          <div className="grid grid-cols-3 gap-4">
            <div className="bg-secondary/10 rounded-xl p-4 border border-secondary/30">
              <div className="flex items-center gap-2 mb-2">
                <Zap className="w-4 h-4 text-secondary" />
                <span className="text-xs text-muted-foreground">OA Energy</span>
              </div>
              <p className="text-xl font-bold text-secondary">{formatEnergy(totalOa)}</p>
              <p className="text-xs text-muted-foreground mt-1">{oaPercent}% of total</p>
            </div>

            <div className="bg-accent/10 rounded-xl p-4 border border-accent/30">
              <div className="flex items-center gap-2 mb-2">
                <Battery className="w-4 h-4 text-accent" />
                <span className="text-xs text-muted-foreground">DISCOM Import</span>
              </div>
              <p className="text-xl font-bold text-accent">{formatEnergy(totalDiscom)}</p>
              <p className="text-xs text-muted-foreground mt-1">{discomPercent}% of total</p>
            </div>

            <div className="bg-muted rounded-xl p-4 border border-border">
              <div className="flex items-center gap-2 mb-2">
                <TrendingUp className="w-4 h-4 text-foreground" />
                <span className="text-xs text-muted-foreground">Total Consumed</span>
              </div>
              <p className="text-xl font-bold text-foreground">{formatEnergy(totalConsumed)}</p>
              <p className="text-xs text-muted-foreground mt-1">Load factor: {((totalConsumed / (consumer.connectedLoadMw * 1000 * 24)) * 100).toFixed(0)}%</p>
            </div>
          </div>

          {/* Energy Chart */}
          <div className="bg-card rounded-xl border border-border p-4">
            <h3 className="text-sm font-medium text-foreground mb-4">Energy Flow</h3>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorOa" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="hsl(var(--secondary))" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="hsl(var(--secondary))" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="colorDiscom" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="hsl(var(--accent))" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="hsl(var(--accent))" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="colorConsumed" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="hsl(var(--warning))" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="hsl(var(--warning))" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                  <XAxis 
                    dataKey={xAxisKey} 
                    tick={{ fontSize: 10 }}
                    className="text-muted-foreground"
                    tickFormatter={(value) => {
                      if (timePeriod === 'day') return value;
                      if (timePeriod === 'year') return value;
                      return value.split('-').slice(-1)[0];
                    }}
                  />
                  <YAxis 
                    tick={{ fontSize: 10 }}
                    className="text-muted-foreground"
                    tickFormatter={(value) => `${value} kW`}
                  />
                  <Tooltip
                    content={({ active, payload, label }) => {
                      if (active && payload && payload.length) {
                        return (
                          <div className="bg-popover border border-border rounded-lg p-3 shadow-lg">
                            <p className="text-xs text-muted-foreground mb-2">{label}</p>
                            {payload.map((entry, index) => (
                              <div key={index} className="flex items-center gap-2 text-sm">
                                <span 
                                  className="w-2 h-2 rounded-full" 
                                  style={{ backgroundColor: entry.color }}
                                />
                                <span className="text-muted-foreground">{entry.name}:</span>
                                <span className="font-medium">{entry.value} kW</span>
                              </div>
                            ))}
                          </div>
                        );
                      }
                      return null;
                    }}
                  />
                  <Legend 
                    wrapperStyle={{ fontSize: '12px' }}
                    iconType="circle"
                  />
                  <Area
                    type="monotone"
                    dataKey="consumed"
                    name="Load"
                    stroke="hsl(var(--warning))"
                    strokeWidth={2}
                    fill="url(#colorConsumed)"
                  />
                  <Area
                    type="monotone"
                    dataKey="oa"
                    name="OA"
                    stroke="hsl(var(--secondary))"
                    strokeWidth={2}
                    fill="url(#colorOa)"
                  />
                  <Area
                    type="monotone"
                    dataKey="discom"
                    name="Grid"
                    stroke="hsl(var(--accent))"
                    strokeWidth={2}
                    fill="url(#colorDiscom)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Key Metrics */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-3">
              <h4 className="text-sm font-medium text-foreground">Financial Metrics</h4>
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Monthly Bill</span>
                  <span className="font-medium">{formatCurrency(consumer.monthlySpend)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Effective Tariff</span>
                  <span className="font-medium">₹{consumer.effectiveTariff.toFixed(2)}/kWh</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Optimized Spend</span>
                  <span className="font-medium text-success">{formatCurrency(consumer.optimizedSpend)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Savings Potential</span>
                  <span className="font-bold text-success">{formatCurrency(consumer.savingsOpportunity)} ({consumer.savingsPercent}%)</span>
                </div>
              </div>
            </div>

            <div className="space-y-3">
              <h4 className="text-sm font-medium text-foreground">Consumption Summary</h4>
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Daily</span>
                  <span className="font-medium">{(consumer.dailyConsumptionKwh / 1000).toFixed(1)} MWh</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Weekly</span>
                  <span className="font-medium">{consumer.weeklyConsumptionMwh} MWh</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Monthly</span>
                  <span className="font-medium">{consumer.monthlyConsumptionMwh} MWh</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Lifetime</span>
                  <span className="font-medium">{(consumer.lifetimeConsumptionMwh / 1000).toFixed(1)} GWh</span>
                </div>
              </div>
            </div>
          </div>

          {/* Risk Indicators */}
          {(consumer.demandLimitRisk !== 'safe' || consumer.arrearsAmount > 0 || consumer.missingBills || consumer.missingOaData) && (
            <div className="bg-warning/10 rounded-xl p-4 border border-warning/30">
              <div className="flex items-center gap-2 mb-3">
                <AlertTriangle className="w-4 h-4 text-warning" />
                <span className="text-sm font-medium text-warning">Attention Required</span>
              </div>
              <ul className="space-y-2 text-sm text-muted-foreground">
                {consumer.demandLimitRisk !== 'safe' && (
                  <li>• Demand utilization at {consumer.demandUtilizationPercent}% - {consumer.demandLimitRisk === 'critical' ? 'Exceeding' : 'Approaching'} limit</li>
                )}
                {consumer.arrearsAmount > 0 && (
                  <li>• Outstanding arrears: {formatCurrency(consumer.arrearsAmount)}</li>
                )}
                {consumer.missingBills && (
                  <li>• Missing DISCOM bill data</li>
                )}
                {consumer.missingOaData && (
                  <li>• Missing OA settlement data</li>
                )}
                {consumer.estimatedPenalty > 0 && (
                  <li>• Estimated penalty exposure: {formatCurrency(consumer.estimatedPenalty)}</li>
                )}
              </ul>
            </div>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
};
