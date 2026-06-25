import { Card } from "@/components/ui/card";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { SavingsPotential } from "./types";
import { Coins, PiggyBank } from "lucide-react";

interface AnticipatedSavingsBarProps {
  data: SavingsPotential[];
  totalSavings?: number;
}

export function AnticipatedSavingsBar({ data, totalSavings }: AnticipatedSavingsBarProps) {
  const computedTotal = totalSavings ?? data.reduce((sum, d) => sum + d.savingsRs, 0);

  const formatCurrency = (num: number) => {
    if (num >= 100000) return `${(num / 100000).toFixed(1)}L`;
    if (num >= 1000) return `${(num / 1000).toFixed(0)}k`;
    return num.toLocaleString();
  };

  return (
    <Card className="p-6 bg-gradient-to-br from-emerald-500/10 via-card to-card border-emerald-500/20 dark:from-emerald-500/15 dark:border-emerald-500/30">
      <div className="flex items-center gap-2 mb-4">
        <div className="p-2 rounded-lg bg-emerald-500/20 dark:bg-emerald-500/30">
          <Coins className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
        </div>
        <h3 className="font-semibold text-foreground">Anticipated Savings</h3>
        <div className="flex items-center gap-1 px-2 py-1 rounded-full bg-emerald-500/10 dark:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 text-xs ml-auto">
          <PiggyBank className="w-3 h-3" />
          <span>Your Savings</span>
        </div>
      </div>

      {/* Large Value Display */}
      <div className="text-center py-6">
        <p className="text-4xl font-bold text-emerald-600 dark:text-emerald-400">
          ₹{formatCurrency(computedTotal)}
        </p>
        <p className="text-lg text-foreground mt-2">
          expected savings next 7 days
        </p>
        <p className="text-sm text-muted-foreground mt-2 max-w-xs mx-auto">
          Based on your forecasted load and PROLT recommendations
        </p>
      </div>

      {/* Day-wise Bar Chart - Savings in Rs */}
      <div className="h-[140px] mt-4">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" className="stroke-border/30" vertical={false} />
            <XAxis 
              dataKey="dayLabel" 
              tick={{ fontSize: 10 }} 
              className="text-muted-foreground"
              axisLine={{ className: "stroke-border" }}
            />
            <YAxis 
              tick={{ fontSize: 10 }} 
              className="text-muted-foreground"
              axisLine={{ className: "stroke-border" }}
              tickFormatter={(value) => `₹${(value / 1000).toFixed(0)}k`}
            />
            <Tooltip
              content={({ active, payload }) => {
                if (active && payload && payload.length) {
                  const d = payload[0].payload as SavingsPotential;
                  return (
                    <div className="bg-card border border-border rounded-lg p-3 shadow-lg">
                      <p className="font-medium text-foreground">{d.dayLabel}</p>
                      {d.scheduledMWh && (
                        <p className="text-sm text-muted-foreground mt-1">
                          {d.scheduledMWh} MWh scheduled
                        </p>
                      )}
                      <p className="text-lg font-semibold text-emerald-600 dark:text-emerald-400 mt-1">
                        ₹{d.savingsRs.toLocaleString()} saved
                      </p>
                      {d.bestSlots && d.bestSlots.length > 0 && (
                        <div className="mt-2">
                          <p className="text-xs text-muted-foreground">Best slots:</p>
                          <div className="flex gap-1 flex-wrap mt-1">
                            {d.bestSlots.map((slot, i) => (
                              <span key={i} className="px-1.5 py-0.5 rounded bg-muted text-xs">
                                {slot}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                }
                return null;
              }}
            />
            <Bar
              dataKey="savingsRs"
              fill="hsl(142 76% 36%)"
              radius={[4, 4, 0, 0]}
              className="fill-emerald-500 dark:fill-emerald-400"
            />
          </BarChart>
        </ResponsiveContainer>
      </div>

      <p className="text-xs text-center text-muted-foreground mt-4">
        Day-wise savings based on your DISCOM tariff and scheduled consumption
      </p>
    </Card>
  );
}
