import { Card } from "@/components/ui/card";
import { TrendingUp, Zap, Building2, Leaf, IndianRupee } from "lucide-react";
import { ConsumerKPIs } from "./types";

interface ConsumerKPIStripProps {
  kpis: ConsumerKPIs;
}

export function ConsumerKPIStrip({ kpis }: ConsumerKPIStripProps) {
  const formatNumber = (num: number) => {
    if (num >= 1000) {
      return `${(num / 1000).toFixed(1)}k`;
    }
    return num.toLocaleString();
  };

  const formatCurrency = (num: number) => {
    if (num >= 100000) {
      return `₹${(num / 100000).toFixed(1)}L`;
    }
    if (num >= 1000) {
      return `₹${(num / 1000).toFixed(1)}k`;
    }
    return `₹${num.toLocaleString()}`;
  };

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
      {/* Total Energy */}
      <Card className="p-4 bg-card border-border/40">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-xs text-muted-foreground font-medium uppercase tracking-wide">
              Total Energy
            </p>
            <p className="text-2xl font-bold text-foreground mt-1">
              {formatNumber(kpis.totalEnergyThisMonth)}
              <span className="text-sm font-normal text-muted-foreground ml-1">kWh</span>
            </p>
          </div>
          <div className="p-2 rounded-lg bg-primary/10">
            <Zap className="w-5 h-5 text-primary" />
          </div>
        </div>
        <div className="mt-2 flex items-center gap-2 text-xs">
          <span className="text-amber-500">DISCOM: {formatNumber(kpis.discomEnergy)}</span>
          <span className="text-muted-foreground">•</span>
          <span className="text-emerald-500">OA: {formatNumber(kpis.oaEnergy)}</span>
        </div>
      </Card>

      {/* OA Mix */}
      <Card className="p-4 bg-card border-border/40">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-xs text-muted-foreground font-medium uppercase tracking-wide">
              OA Mix
            </p>
            <p className="text-2xl font-bold text-emerald-500 mt-1">
              {kpis.oaPercentage}%
            </p>
          </div>
          <div className="p-2 rounded-lg bg-emerald-500/10">
            <Leaf className="w-5 h-5 text-emerald-500" />
          </div>
        </div>
        <p className="mt-2 text-xs text-muted-foreground">
          of total consumption from Open Access
        </p>
      </Card>

      {/* Savings Achieved */}
      <Card className="p-4 bg-card border-border/40">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-xs text-muted-foreground font-medium uppercase tracking-wide">
              Savings Achieved
            </p>
            <p className="text-2xl font-bold text-emerald-500 mt-1">
              {formatCurrency(kpis.savingsAchieved)}
            </p>
          </div>
          <div className="p-2 rounded-lg bg-emerald-500/10">
            <TrendingUp className="w-5 h-5 text-emerald-500" />
          </div>
        </div>
        <p className="mt-2 text-xs text-muted-foreground">
          Expected: {formatCurrency(kpis.expectedSavings)} this month
        </p>
      </Card>

      {/* Billing Estimate */}
      <Card className="p-4 bg-card border-border/40">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-xs text-muted-foreground font-medium uppercase tracking-wide">
              Billing Estimate
            </p>
            <p className="text-2xl font-bold text-foreground mt-1">
              {formatCurrency(kpis.billingEstimate)}
            </p>
          </div>
          <div className="p-2 rounded-lg bg-muted">
            <IndianRupee className="w-5 h-5 text-muted-foreground" />
          </div>
        </div>
        <p className="mt-2 text-xs text-muted-foreground">
          Projected for current month
        </p>
      </Card>
    </div>
  );
}
