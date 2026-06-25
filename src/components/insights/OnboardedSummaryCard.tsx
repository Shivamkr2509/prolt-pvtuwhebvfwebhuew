import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { BarChart3, TrendingDown } from "lucide-react";
import { formatCurrency } from "@/lib/calculatorUtils";

interface OnboardedSummaryCardProps {
  monthLabel: string;
  totalUnits: number;
  discomUnits: number;
  oaUnits: number;
  totalCost: number;
  savingsVsBaseline: number;
  blendedRate: number;
  contractDemandUtilization?: number;
}

export function OnboardedSummaryCard({
  monthLabel,
  totalUnits,
  discomUnits,
  oaUnits,
  totalCost,
  savingsVsBaseline,
  blendedRate,
  contractDemandUtilization = 84,
}: OnboardedSummaryCardProps) {
  // DISCOM Only Effective Rate = (Total Bill + Savings Achieved) / Total Units Procured
  const discomOnlyRate = totalUnits > 0 ? (totalCost + savingsVsBaseline) / totalUnits : 0;

  const metrics = [
    { label: "Total Units Procured", value: `${totalUnits.toLocaleString()} kWh`, accent: false },
    { label: "DISCOM Units", value: `${discomUnits.toLocaleString()} kWh`, accent: false },
    { label: "OA Units", value: `${oaUnits.toLocaleString()} kWh`, accent: false },
    { label: "Blended Effective Rate", value: `₹${blendedRate.toFixed(2)}/kWh`, accent: false },
    { label: "DISCOM Only Effective Rate", value: `₹${discomOnlyRate.toFixed(2)}/kWh`, accent: false },
    { label: "Total Cost", value: formatCurrency(totalCost), accent: false },
    { label: "Savings Achieved", value: formatCurrency(savingsVsBaseline), accent: true },
    { label: "Contract Demand Utilization", value: `${contractDemandUtilization}%`, accent: false },
  ];

  return (
    <Card className="border-0 shadow-lg bg-gradient-to-r from-accent/5 to-success/5">
      <CardHeader className="pb-2">
        <CardTitle className="text-xl flex items-center gap-2">
          <BarChart3 className="w-6 h-6 text-accent" />
          Monthly Performance Summary – {monthLabel}
        </CardTitle>
        <p className="text-sm text-muted-foreground">
          Procurement & cost performance for this month
        </p>
      </CardHeader>
      <CardContent className="pt-0">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {metrics.map((m, i) => (
            <div
              key={i}
              className={`p-3 rounded-xl border ${
                m.accent
                  ? "bg-success/10 border-success/20"
                  : "bg-muted/30 border-border/30"
              }`}
            >
              <p className="text-xs text-muted-foreground mb-1">{m.label}</p>
              <p className={`text-base font-bold tabular-nums ${m.accent ? "text-success" : "text-foreground"}`}>
                {m.value}
              </p>
            </div>
          ))}
          {/* Savings insight pill */}
          <div className="col-span-2 md:col-span-4 mt-1 flex items-center gap-2 p-2.5 bg-success/10 rounded-lg border border-success/20">
            <TrendingDown className="w-4 h-4 text-success flex-shrink-0" />
            <p className="text-xs text-success">
              Blended rate of <strong>₹{blendedRate.toFixed(2)}/kWh</strong> is{" "}
              {((savingsVsBaseline / totalCost) * 100).toFixed(1)}% lower than DISCOM-only baseline this month.
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
