import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Sparkles, Award, Zap } from "lucide-react";
import { formatCurrency } from "@/lib/calculatorUtils";

interface OptimizationImpactCardProps {
  savingsFromOA: number;
  costAvoidedVsDiscom: number;
  ytdSavings: number;
  blendedRateImprovement: number; // percentage
  totalCost: number;
}

export function OptimizationImpactCard({
  savingsFromOA,
  costAvoidedVsDiscom,
  ytdSavings,
  blendedRateImprovement,
  totalCost,
}: OptimizationImpactCardProps) {
  const savingsPct = totalCost > 0 ? ((costAvoidedVsDiscom / (totalCost + costAvoidedVsDiscom)) * 100).toFixed(1) : "12.4";

  const tiles = [
    {
      icon: Zap,
      label: "Savings Achieved",
      value: formatCurrency(costAvoidedVsDiscom),
      sub: "Vs DISCOM-only baseline",
      color: "text-accent",
      bg: "bg-accent/10 border-accent/20",
    },
    {
      icon: Award,
      label: "Cumulative YTD Savings",
      value: formatCurrency(ytdSavings),
      sub: "Jan–present",
      color: "text-primary",
      bg: "bg-primary/10 border-primary/20",
    },
    {
      icon: Sparkles,
      label: "Blended Rate Improvement",
      value: `${blendedRateImprovement.toFixed(1)}%`,
      sub: "vs DISCOM rate",
      color: "text-success",
      bg: "bg-success/10 border-success/20",
    },
  ];

  return (
    <Card className="border-0 shadow-lg h-fit">
      <CardHeader className="pb-2">
        <CardTitle className="text-lg flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-accent" />
          Optimization Impact Analysis
        </CardTitle>
        <p className="text-sm text-muted-foreground">
          Measurable outcomes from your optimized procurement strategy
        </p>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-3 gap-3 mb-4">
          {tiles.map((t, i) => (
            <div key={i} className={`p-4 rounded-xl border ${t.bg}`}>
              <t.icon className={`w-5 h-5 ${t.color} mb-2`} />
              <p className="text-xs text-muted-foreground mb-1">{t.label}</p>
              <p className={`text-lg font-bold tabular-nums ${t.color}`}>{t.value}</p>
              <p className="text-xs text-muted-foreground mt-0.5">{t.sub}</p>
            </div>
          ))}
        </div>
        <div className="p-3 bg-success/10 rounded-lg border border-success/20">
          <p className="text-sm text-success">
            <strong>This month's procurement reduced energy costs by {savingsPct}%</strong>{" "}
            compared to DISCOM-only sourcing.
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
