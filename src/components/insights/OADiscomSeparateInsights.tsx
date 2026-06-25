import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { TrendingUp, Zap, CalendarDays, IndianRupee, Info } from "lucide-react";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  Cell
} from "recharts";
import { getTodSlots } from "@/lib/todSeasonUtils";

interface OADiscomSeparateInsightsProps {
  discomTotalUnits: number;
  discomTotalCost: number;
  discomTod1: number;
  discomTod2: number;
  discomTod3: number;
  discomTod4: number;
  monthISO?: string;
  tariff?: 'HV-1' | 'HV-2';
  billingDays?: number;
  totalBillAmount?: number;
}

const DISCOM_COLORS = {
  tod1: 'hsl(217, 55%, 45%)',
  tod2: 'hsl(217, 55%, 55%)',
  tod3: 'hsl(217, 55%, 65%)',
  tod4: 'hsl(217, 55%, 75%)',
};

export function OADiscomSeparateInsights({
  discomTotalUnits,
  discomTotalCost,
  discomTod1,
  discomTod2,
  discomTod3,
  discomTod4,
  monthISO = '2025-04',
  tariff = 'HV-2',
  billingDays = 30,
  totalBillAmount = 0,
}: OADiscomSeparateInsightsProps) {
  const todSlots = getTodSlots(monthISO);

  const discomTodData = [
    { name: todSlots[0].chartLabel, units: discomTod1, fill: DISCOM_COLORS.tod1 },
    { name: todSlots[1].chartLabel, units: discomTod2, fill: DISCOM_COLORS.tod2 },
    { name: todSlots[2].chartLabel, units: discomTod3, fill: DISCOM_COLORS.tod3 },
    { name: todSlots[3].chartLabel, units: discomTod4, fill: DISCOM_COLORS.tod4 },
  ];

  const isHV1 = tariff === 'HV-1';
  const chartData = discomTodData;

  // HV-1 calculations
  const avgDailyConsumption = billingDays > 0 ? Math.round(discomTotalUnits / billingDays) : 0;
  const dailyCost = billingDays > 0 && totalBillAmount > 0 ? Math.round(totalBillAmount / billingDays) : 0;

  return (
    <Card className="border-0 shadow-lg">
      <CardHeader className="pb-2">
        <CardTitle className="text-lg flex items-center gap-2">
          <TrendingUp className="w-5 h-5 text-primary" />
          {isHV1 ? 'Average Daily Consumption' : 'DISCOM Consumption Breakdown'}
        </CardTitle>
        <p className="text-sm text-muted-foreground">
          {isHV1 ? 'Based on your current billing period consumption' : 'Where is consumption happening?'}
        </p>
      </CardHeader>
      <CardContent>
        {isHV1 ? (
          <div className="space-y-6">
            {/* Metrics Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="flex flex-col gap-1.5 p-4 rounded-xl border border-border/40 bg-muted/30">
                <div className="flex items-center gap-1.5 text-muted-foreground">
                  <Zap className="w-4 h-4" />
                  <span className="text-[11px] font-medium uppercase tracking-wide">Total Units Consumed</span>
                </div>
                <span className="text-xl font-bold text-foreground">
                  {discomTotalUnits.toLocaleString()} <span className="text-sm font-normal text-muted-foreground">kWh</span>
                </span>
              </div>
              <div className="flex flex-col gap-1.5 p-4 rounded-xl border border-border/40 bg-muted/30">
                <div className="flex items-center gap-1.5 text-muted-foreground">
                  <CalendarDays className="w-4 h-4" />
                  <span className="text-[11px] font-medium uppercase tracking-wide">Billing Period</span>
                </div>
                <span className="text-xl font-bold text-foreground">
                  {billingDays} <span className="text-sm font-normal text-muted-foreground">Days</span>
                </span>
              </div>
              <div className="flex flex-col gap-1.5 p-4 rounded-xl border border-primary/40 bg-primary/5">
                <div className="flex items-center gap-1.5 text-primary">
                  <TrendingUp className="w-4 h-4" />
                  <span className="text-[11px] font-medium uppercase tracking-wide">Avg Daily Consumption</span>
                </div>
                <span className="text-xl font-bold text-primary">
                  {avgDailyConsumption.toLocaleString()} <span className="text-sm font-normal text-primary/70">kWh/day</span>
                </span>
              </div>
            </div>

            {/* Horizontal Consumption Bar */}
            <div className="space-y-3">
              <div className="h-4 rounded-full bg-muted overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-700"
                  style={{
                    width: '100%',
                    background: 'linear-gradient(90deg, hsl(217 65% 50%) 0%, hsl(230 100% 59%) 100%)',
                  }}
                />
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-foreground">
                  {avgDailyConsumption.toLocaleString()} kWh/day
                </span>
                <span className="text-xs text-muted-foreground">
                  {discomTotalUnits.toLocaleString()} kWh ÷ {billingDays} days
                </span>
              </div>
            </div>

            {/* Daily Consumption Insight Card */}
            <div className="p-5 rounded-xl border border-border/40 bg-card/50 space-y-3">
              <div className="flex items-center gap-2">
                <Info className="w-4 h-4 text-primary" />
                <span className="text-sm font-semibold text-foreground">Daily Consumption Insight</span>
              </div>
              <div className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Average Energy Used Per Day</span>
                  <span className="font-medium text-foreground">{avgDailyConsumption.toLocaleString()} kWh</span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Approximate Daily Electricity Cost</span>
                  <span className="font-medium text-foreground flex items-center gap-1">
                    <IndianRupee className="w-3.5 h-3.5" />
                    {dailyCost.toLocaleString()}/day
                  </span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Billing Period</span>
                  <span className="font-medium text-foreground">{billingDays} Days</span>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <ResponsiveContainer width="100%" height={250}>
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis dataKey="name" stroke="hsl(var(--muted-foreground))" fontSize={11} />
              <YAxis stroke="hsl(var(--muted-foreground))" fontSize={11} />
              <Tooltip
                contentStyle={{
                  backgroundColor: 'hsl(var(--popover))',
                  border: '1px solid hsl(var(--border))',
                  borderRadius: '8px',
                }}
                formatter={(value: number) => [`${value.toLocaleString()} kWh`, 'Units']}
              />
              <Bar dataKey="units" radius={[4, 4, 0, 0]}>
                {chartData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.fill} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        )}
      </CardContent>
    </Card>
  );
}
