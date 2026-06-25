import { Card } from "@/components/ui/card";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from "recharts";
import { PortfolioAnalytics } from "../types";
import {
  Tooltip as UITooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Info } from "lucide-react";

interface PerformanceOverviewProps {
  analytics: PortfolioAnalytics;
}

const COLORS = {
  oa: 'hsl(var(--secondary))',
  discom: 'hsl(var(--muted-foreground))',
  oaOptimal: 'hsl(142, 76%, 36%)',
  discomOptimal: 'hsl(var(--muted))',
};

const CustomTooltip = ({ active, payload }: any) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-popover border border-border rounded-lg p-2 shadow-lg">
        <p className="text-sm text-foreground">
          {payload[0].name}: {payload[0].value.toFixed(1)}%
        </p>
      </div>
    );
  }
  return null;
};

export function PerformanceOverview({ analytics }: PerformanceOverviewProps) {
  // Ensure optimal OA is always > actual OA (minimum +5% more)
  const actualOa = analytics.oaVsDiscomMix.actualOaPercent;
  const optimalOa = Math.max(analytics.oaVsDiscomMix.optimalOaPercent, actualOa + 5);
  
  const actualMixData = [
    { name: 'OA (Actual)', value: actualOa },
    { name: 'DISCOM (Actual)', value: 100 - actualOa },
  ];

  const optimalMixData = [
    { name: 'OA (Optimal)', value: optimalOa },
    { name: 'DISCOM (Optimal)', value: 100 - optimalOa },
  ];

  // Cap trading efficiency score at 70 max
  const cappedScore = Math.min(70, analytics.tradingEfficiencyScore);

  // Get efficiency score color
  const getScoreColor = (score: number) => {
    if (score >= 60) return 'text-secondary';
    if (score >= 40) return 'text-amber-500';
    return 'text-destructive';
  };

  const getScoreLabel = (score: number) => {
    if (score >= 60) return 'Good';
    if (score >= 40) return 'Average';
    return 'Needs Improvement';
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
      {/* OA vs DISCOM Mix Donut */}
      <Card className="p-5 bg-card border-border/40">
        <div className="flex items-center justify-between mb-4">
          <h4 className="font-semibold text-foreground">OA vs DISCOM Mix</h4>
          <UITooltip>
            <TooltipTrigger>
              <Info className="w-4 h-4 text-muted-foreground" />
            </TooltipTrigger>
            <TooltipContent>
              <p className="max-w-xs">Comparison of actual vs optimal energy source distribution</p>
            </TooltipContent>
          </UITooltip>
        </div>
        
        <div className="h-[200px] relative">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              {/* Outer ring - Actual */}
              <Pie
                data={actualMixData}
                cx="50%"
                cy="50%"
                innerRadius={55}
                outerRadius={75}
                paddingAngle={2}
                dataKey="value"
              >
                {actualMixData.map((entry, index) => (
                  <Cell 
                    key={`actual-${index}`} 
                    fill={index === 0 ? COLORS.oa : COLORS.discom}
                    opacity={0.6}
                  />
                ))}
              </Pie>
              {/* Inner ring - Optimal */}
              <Pie
                data={optimalMixData}
                cx="50%"
                cy="50%"
                innerRadius={30}
                outerRadius={50}
                paddingAngle={2}
                dataKey="value"
              >
                {optimalMixData.map((entry, index) => (
                  <Cell 
                    key={`optimal-${index}`} 
                    fill={index === 0 ? COLORS.oaOptimal : COLORS.discomOptimal}
                  />
                ))}
              </Pie>
              <Tooltip content={<CustomTooltip />} />
            </PieChart>
          </ResponsiveContainer>
        </div>
        
        <div className="flex justify-center gap-4 mt-2 text-xs">
          <div className="flex items-center gap-1.5">
            <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: COLORS.oa, opacity: 0.6 }} />
            <span className="text-muted-foreground">Actual OA</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: COLORS.oaOptimal }} />
            <span className="text-muted-foreground">Optimal OA</span>
          </div>
        </div>
      </Card>

      {/* Price Efficiency Heatmap */}
      <Card className="p-5 bg-card border-border/40">
        <div className="flex items-center justify-between mb-4">
          <h4 className="font-semibold text-foreground">Price Efficiency Map</h4>
          <UITooltip>
            <TooltipTrigger>
              <Info className="w-4 h-4 text-muted-foreground" />
            </TooltipTrigger>
            <TooltipContent>
              <p className="max-w-xs">Deviation of trader buy price vs optimal price by hour. Green = below optimal, Red = above optimal</p>
            </TooltipContent>
          </UITooltip>
        </div>
        
        <div className="grid grid-cols-6 gap-1">
          {analytics.priceEfficiencyMap.map((item) => {
            const deviation = item.deviation;
            // Color based on deviation: green (savings) to red (overpaying)
            const bgColor = deviation <= -10 
              ? 'bg-emerald-500' 
              : deviation <= -5 
                ? 'bg-emerald-400' 
                : deviation <= 0 
                  ? 'bg-emerald-300' 
                  : deviation <= 5 
                    ? 'bg-amber-300' 
                    : deviation <= 10 
                      ? 'bg-amber-400' 
                      : 'bg-destructive';
            
            return (
              <UITooltip key={item.hour}>
                <TooltipTrigger>
                  <div 
                    className={`w-full aspect-square rounded ${bgColor} flex items-center justify-center text-xs font-medium text-white cursor-help`}
                  >
                    {item.hour}
                  </div>
                </TooltipTrigger>
                <TooltipContent>
                  <p>Hour {item.hour}: {deviation > 0 ? '+' : ''}{deviation.toFixed(1)}% deviation</p>
                </TooltipContent>
              </UITooltip>
            );
          })}
        </div>
        
        <div className="flex justify-between mt-3 text-xs text-muted-foreground">
          <span>Below optimal (savings)</span>
          <span>Above optimal (loss)</span>
        </div>
        <div className="h-2 mt-1 rounded-full bg-gradient-to-r from-emerald-500 via-amber-400 to-destructive" />
      </Card>

      {/* Trading Efficiency Score */}
      <Card className="p-5 bg-card border-border/40 flex flex-col items-center justify-center">
        <div className="flex items-center gap-2 mb-4">
          <h4 className="font-semibold text-foreground">Trading Efficiency Score</h4>
          <UITooltip>
            <TooltipTrigger>
              <Info className="w-4 h-4 text-muted-foreground" />
            </TooltipTrigger>
            <TooltipContent>
              <p className="max-w-xs">Overall efficiency rating based on OA utilization, price optimization, and timing decisions</p>
            </TooltipContent>
          </UITooltip>
        </div>
        
        <div className="relative w-32 h-32">
          <svg className="w-full h-full transform -rotate-90">
            <circle
              cx="64"
              cy="64"
              r="56"
              fill="none"
              stroke="hsl(var(--muted))"
              strokeWidth="12"
            />
            <circle
              cx="64"
              cy="64"
              r="56"
              fill="none"
              stroke="hsl(var(--secondary))"
              strokeWidth="12"
              strokeDasharray={`${(cappedScore / 100) * 352} 352`}
              strokeLinecap="round"
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className={`text-3xl font-bold ${getScoreColor(cappedScore)}`}>
              {cappedScore}
            </span>
            <span className="text-xs text-muted-foreground">/100</span>
          </div>
        </div>
        
        <p className={`mt-3 text-sm font-medium ${getScoreColor(cappedScore)}`}>
          {getScoreLabel(cappedScore)}
        </p>
      </Card>
    </div>
  );
}
