import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { TrendingUp, TrendingDown, DollarSign, Percent, Info } from "lucide-react";
import { FintechPortfolioAnalytics } from "../types";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Badge } from "@/components/ui/badge";

interface CostSavingsSectionProps {
  analytics: FintechPortfolioAnalytics;
}

export function CostSavingsSection({ analytics }: CostSavingsSectionProps) {
  const formatCurrency = (value: number) => {
    if (value >= 10000000) return `₹${(value / 10000000).toFixed(2)} Cr`;
    if (value >= 100000) return `₹${(value / 100000).toFixed(1)} L`;
    if (value >= 1000) return `₹${(value / 1000).toFixed(1)} K`;
    return `₹${value}`;
  };

  return (
    <Card className="bg-card border-border/60">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg font-semibold text-foreground">Cost & Savings Analysis</CardTitle>
          <Badge variant="outline" className="text-xs bg-cockpit-profit/10 text-cockpit-profit border-cockpit-profit/30">
            High Confidence
          </Badge>
        </div>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
          {/* Effective Tariff */}
          <div className="space-y-2">
            <div className="flex items-center gap-1">
              <span className="text-xs text-muted-foreground">Effective Tariff</span>
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Info className="w-3 h-3 text-muted-foreground cursor-help" />
                  </TooltipTrigger>
                  <TooltipContent side="top" className="max-w-[200px]">
                    <p className="text-xs">Weighted average tariff across all consumers including OA and DISCOM sources</p>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            </div>
            <p className="text-2xl font-bold text-foreground">₹{analytics.avgEffectiveTariff.toFixed(2)}</p>
            <p className="text-xs text-muted-foreground">per kWh</p>
          </div>

          {/* Optimized Spend */}
          <div className="space-y-2">
            <div className="flex items-center gap-1">
              <span className="text-xs text-muted-foreground">Optimized Spend</span>
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Info className="w-3 h-3 text-muted-foreground cursor-help" />
                  </TooltipTrigger>
                  <TooltipContent side="top" className="max-w-[220px]">
                    <p className="text-xs font-medium mb-1">Assumptions:</p>
                    <ul className="text-xs text-muted-foreground space-y-1">
                      <li>• OA mix optimized per TOD slot</li>
                      <li>• IEX prices from last 30 days avg</li>
                      <li>• State-specific charges applied</li>
                    </ul>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            </div>
            <p className="text-2xl font-bold text-cockpit-profit">{formatCurrency(analytics.optimizedSpend)}</p>
            <p className="text-xs text-muted-foreground">vs {formatCurrency(analytics.monthlySpend)} actual</p>
          </div>

          {/* Savings (₹) */}
          <div className="space-y-2">
            <span className="text-xs text-muted-foreground">Savings Opportunity</span>
            <div className="flex items-center gap-2">
              <p className="text-2xl font-bold text-cockpit-profit">{formatCurrency(analytics.savingsOpportunity)}</p>
              <TrendingUp className="w-5 h-5 text-cockpit-profit" />
            </div>
            <p className="text-xs text-muted-foreground">potential monthly savings</p>
          </div>

          {/* Savings (%) */}
          <div className="space-y-2">
            <span className="text-xs text-muted-foreground">Savings Rate</span>
            <div className="flex items-center gap-2">
              <p className="text-2xl font-bold text-cockpit-profit">{analytics.savingsPercent.toFixed(1)}%</p>
              <Percent className="w-5 h-5 text-cockpit-profit" />
            </div>
            <p className="text-xs text-muted-foreground">of total portfolio spend</p>
          </div>
        </div>

        {/* Tariff Range */}
        <div className="mt-6 pt-4 border-t border-border/40">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-muted-foreground mb-1">Highest Tariff Consumer</p>
              <p className="text-sm font-medium text-foreground">{analytics.highestTariff.consumer}</p>
              <p className="text-xs text-destructive">₹{analytics.highestTariff.tariff.toFixed(2)}/kWh</p>
            </div>
            <div className="text-right">
              <p className="text-xs text-muted-foreground mb-1">Lowest Tariff Consumer</p>
              <p className="text-sm font-medium text-foreground">{analytics.lowestTariff.consumer}</p>
              <p className="text-xs text-cockpit-profit">₹{analytics.lowestTariff.tariff.toFixed(2)}/kWh</p>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
