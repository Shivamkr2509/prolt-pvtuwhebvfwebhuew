import { Card } from "@/components/ui/card";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from "recharts";
import { EnhancedForecast } from "./types";
import { TrendingDown, Zap } from "lucide-react";
import { cn } from "@/lib/utils";

interface EnergyForecastChartProps {
  data: EnhancedForecast[];
  expectedSavings7Days?: number;
  usesOpenAccess?: boolean;
  compact?: boolean;
}

export function EnergyForecastChart({ 
  data, 
  expectedSavings7Days,
  usesOpenAccess = true,
  compact = false
}: EnergyForecastChartProps) {
  const totalExpectedSavings = expectedSavings7Days || data.reduce((sum, d) => sum + (d.expectedSavings || 0), 0);

  const formatCurrency = (num: number) => {
    if (num >= 100000) return `${(num / 100000).toFixed(1)}L`;
    if (num >= 1000) return `${(num / 1000).toFixed(1)}k`;
    return num.toLocaleString();
  };

  // For non-OA users, calculate potential savings if they switch to OA
  const potentialOASavings = data.reduce((sum, d) => sum + (d.forecastedKwh * 0.8), 0);

  const chartHeight = compact ? 140 : 200;

  return (
    <Card className={cn("bg-card border-border/40", compact ? "p-3" : "p-4")}>
      <div className={cn("flex items-start justify-between", compact ? "mb-2" : "mb-4")}>
        <div>
          <h3 className={cn("font-semibold text-foreground", compact ? "text-sm" : "text-base")}>Energy Forecast</h3>
          <p className={cn("text-muted-foreground", compact ? "text-[10px]" : "text-xs")}>Next 7 days prediction</p>
        </div>
      </div>

      <div style={{ height: chartHeight }}>
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" className="stroke-border/30" />
            <XAxis 
              dataKey="dayLabel" 
              tick={{ fontSize: compact ? 9 : 11 }} 
              className="text-muted-foreground"
              axisLine={{ className: "stroke-border" }}
            />
            <YAxis 
              tick={{ fontSize: compact ? 9 : 11 }} 
              className="text-muted-foreground"
              axisLine={{ className: "stroke-border" }}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: 'hsl(var(--card))',
                border: '1px solid hsl(var(--border))',
                borderRadius: '8px',
                fontSize: '12px'
              }}
              formatter={(value: number, name: string) => [
                `${value.toLocaleString()} kWh`,
                name === 'forecastedKwh' ? 'Forecast' : 'Historical Avg'
              ]}
            />
            {!compact && (
              <Legend 
                wrapperStyle={{ fontSize: '12px' }}
                formatter={(value) => value === 'forecastedKwh' ? 'Forecast' : 'Historical'}
              />
            )}
            <Line
              type="monotone"
              dataKey="historicalAverage"
              stroke="hsl(var(--muted-foreground))"
              strokeWidth={compact ? 1.5 : 2}
              strokeDasharray="5 5"
              dot={false}
            />
            <Line
              type="monotone"
              dataKey="forecastedKwh"
              stroke="hsl(var(--primary))"
              strokeWidth={compact ? 1.5 : 2}
              dot={compact ? false : { fill: 'hsl(var(--primary))', strokeWidth: 0, r: 4 }}
              activeDot={{ r: compact ? 4 : 6, fill: 'hsl(var(--primary))' }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>

      {/* Savings Banner - Different for OA vs Non-OA users */}
      {usesOpenAccess ? (
        <div className={cn(
          "rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center gap-2",
          compact ? "mt-2 p-2" : "mt-4 p-3"
        )}>
          <TrendingDown className={cn("text-emerald-500 shrink-0", compact ? "w-4 h-4" : "w-5 h-5")} />
          <div className="min-w-0">
            <p className={cn("font-medium text-foreground", compact ? "text-xs" : "text-sm")}>
              Expected savings: <span className="text-emerald-500">₹{formatCurrency(totalExpectedSavings)}</span>
            </p>
          </div>
        </div>
      ) : (
        <div className={cn(
          "rounded-lg bg-primary/10 border border-primary/20 flex items-center gap-2",
          compact ? "mt-2 p-2" : "mt-4 p-3"
        )}>
          <Zap className={cn("text-primary shrink-0", compact ? "w-4 h-4" : "w-5 h-5")} />
          <div className="min-w-0">
            <p className={cn("font-medium text-foreground", compact ? "text-xs" : "text-sm")}>
              Potential with OA: <span className="text-primary">₹{formatCurrency(potentialOASavings)}</span>
            </p>
          </div>
        </div>
      )}

      {!compact && (
        <p className="mt-3 text-xs text-muted-foreground text-center">
          Based on your past usage, production pattern, and weather conditions
        </p>
      )}
    </Card>
  );
}
