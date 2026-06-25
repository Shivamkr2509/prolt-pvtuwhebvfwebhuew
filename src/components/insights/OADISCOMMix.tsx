import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { TrendingUp, ArrowRight } from "lucide-react";
import { 
  PieChart as RechartsPieChart, Pie, Cell, ResponsiveContainer, Tooltip
} from "recharts";
import { formatCurrency } from "@/lib/calculatorUtils";

interface OADISCOMMixProps {
  actualOaPercent: number;
  actualDiscomPercent: number;
  recommendedOaPercent: number;
  maxOaAllowed: number;
  monthlyTrend?: { month: string; actual: number; recommended: number }[];
  discomTotalCost?: number;
  oaTotalCost?: number;
  optimizedTotalCost?: number;
  savings?: number;
}

const CustomTooltipContent = ({ active, payload, type, discomCost, oaCost, optimizedCost }: any) => {
  if (!active || !payload || payload.length === 0) return null;
  const entry = payload[0];
  return (
    <div className="bg-popover border border-border rounded-lg p-3 shadow-lg text-sm">
      <p className="font-medium">{entry.name}: {entry.value.toFixed(1)}%</p>
      {type === 'current' && (discomCost != null || oaCost != null) && (
        <div className="mt-1 pt-1 border-t border-border text-xs text-muted-foreground space-y-0.5">
          <p>DISCOM: {formatCurrency(discomCost ?? 0)}</p>
          <p>OA: {formatCurrency(oaCost ?? 0)}</p>
        </div>
      )}
      {type === 'optimized' && (
        <div className="mt-1 pt-1 border-t border-border text-xs text-muted-foreground space-y-0.5">
          {discomCost != null && <p>DISCOM: {formatCurrency(discomCost)}</p>}
          {oaCost != null && <p>OA: {formatCurrency(oaCost)}</p>}
          {optimizedCost != null && <p className="font-medium text-green-600">Optimized Total: {formatCurrency(optimizedCost)}</p>}
        </div>
      )}
    </div>
  );
};

export function OADISCOMMix({
  actualOaPercent,
  actualDiscomPercent,
  recommendedOaPercent,
  maxOaAllowed,
  monthlyTrend,
  discomTotalCost,
  oaTotalCost,
  optimizedTotalCost,
  savings = 0,
}: OADISCOMMixProps) {
  const currentPieData = [
    { name: 'OA', value: actualOaPercent },
    { name: 'DISCOM', value: actualDiscomPercent },
  ];
  
  const cappedRecommended = Math.min(recommendedOaPercent, maxOaAllowed);
  const recommendedPieData = [
    { name: 'OA', value: cappedRecommended },
    { name: 'DISCOM', value: 100 - cappedRecommended },
  ];
  
  const COLORS = ['hsl(142 55% 40%)', 'hsl(217 65% 50%)'];
  
  const oaDifference = cappedRecommended - actualOaPercent;

  return (
    <Card className="border-0 shadow-lg">
      <CardHeader className="pb-2">
        <CardTitle className="text-lg flex items-center gap-2">
          <TrendingUp className="w-5 h-5 text-accent" />
          Your Energy Mix (Actual vs Ideal)
        </CardTitle>
        <p className="text-sm text-muted-foreground">
          Compare your current OA usage with the optimal mix
        </p>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 gap-6">
          {/* Current Mix Donut Chart */}
          <div>
            <p className="text-sm text-muted-foreground mb-2 text-center">Current Mix (How You Pay)</p>
            <div className="h-40">
              <ResponsiveContainer width="100%" height="100%">
                <RechartsPieChart>
                  <Pie
                    data={currentPieData}
                    cx="50%"
                    cy="50%"
                    innerRadius={40}
                    outerRadius={60}
                    dataKey="value"
                    label={({ value }) => `${value}%`}
                    labelLine={false}
                  >
                    {currentPieData.map((_, index) => (
                      <Cell key={`cell-current-${index}`} fill={COLORS[index]} />
                    ))}
                  </Pie>
                  <Tooltip content={<CustomTooltipContent type="current" discomCost={discomTotalCost} oaCost={oaTotalCost} />} />
                </RechartsPieChart>
              </ResponsiveContainer>
            </div>
            <div className="flex justify-center gap-4 text-xs mt-2">
              <div className="flex items-center gap-1">
                <div className="w-3 h-3 rounded" style={{ backgroundColor: COLORS[0] }} />
                <span>OA ({actualOaPercent}%)</span>
              </div>
              <div className="flex items-center gap-1">
                <div className="w-3 h-3 rounded" style={{ backgroundColor: COLORS[1] }} />
                <span>DISCOM ({actualDiscomPercent}%)</span>
              </div>
            </div>
          </div>
          
          {/* Prolt Optimized Mix Donut Chart */}
          <div>
            <p className="text-sm text-muted-foreground mb-2 text-center">Prolt Optimized Mix</p>
            <div className="h-40">
              <ResponsiveContainer width="100%" height="100%">
                <RechartsPieChart>
                  <Pie
                    data={recommendedPieData}
                    cx="50%"
                    cy="50%"
                    innerRadius={40}
                    outerRadius={60}
                    dataKey="value"
                    label={({ value }) => `${value}%`}
                    labelLine={false}
                  >
                    {recommendedPieData.map((_, index) => (
                      <Cell key={`cell-rec-${index}`} fill={COLORS[index]} />
                    ))}
                  </Pie>
                  <Tooltip content={<CustomTooltipContent type="optimized" discomCost={discomTotalCost} oaCost={oaTotalCost} optimizedCost={optimizedTotalCost} />} />
                </RechartsPieChart>
              </ResponsiveContainer>
            </div>
            <div className="flex justify-center gap-4 text-xs mt-2">
              <div className="flex items-center gap-1">
                <div className="w-3 h-3 rounded" style={{ backgroundColor: COLORS[0] }} />
                <span className="text-green-600">OA ({cappedRecommended}%)</span>
              </div>
              <div className="flex items-center gap-1">
                <div className="w-3 h-3 rounded" style={{ backgroundColor: COLORS[1] }} />
                <span>DISCOM ({100 - cappedRecommended}%)</span>
              </div>
            </div>
          </div>
        </div>
        
        <p className="text-xs text-muted-foreground text-center mt-3">
          Prolt maximizes OA purchase in slots where OA is cheaper than DISCOM
        </p>
          
        {/* Insight */}
        <div className="mt-4 p-3 bg-accent/10 rounded-lg flex items-center gap-3">
          <ArrowRight className="w-5 h-5 text-accent flex-shrink-0" />
          <p className="text-sm">
            {actualOaPercent === 0 ? (
              <>You are currently <span className="font-semibold text-foreground">not using OA</span>. Adopting {cappedRecommended}% OA share would reduce costs by <span className="font-semibold text-green-600">{formatCurrency(savings)}</span>.</>
            ) : (
              <>You <span className="font-semibold text-foreground">under-utilized OA by {oaDifference.toFixed(0)}%</span>. Increasing OA share to {cappedRecommended}% would reduce costs by <span className="font-semibold text-green-600">{formatCurrency(savings)}</span>.</>
            )}
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
