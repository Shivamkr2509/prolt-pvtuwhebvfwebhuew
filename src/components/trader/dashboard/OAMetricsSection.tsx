import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Zap, TrendingUp, AlertTriangle, Info } from "lucide-react";
import { FintechPortfolioAnalytics } from "../types";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Progress } from "@/components/ui/progress";

interface OAMetricsSectionProps {
  analytics: FintechPortfolioAnalytics;
}

export function OAMetricsSection({ analytics }: OAMetricsSectionProps) {
  const formatEnergy = (mwh: number) => {
    if (mwh >= 1000) return `${(mwh / 1000).toFixed(1)} GWh`;
    return `${mwh.toFixed(0)} MWh`;
  };

  // Calculate unutilized OA potential
  const potentialOaVolume = analytics.totalMonthlyConsumptionMwh * 0.6; // Assume 60% could be OA
  const unutilizedOaVolume = Math.max(0, potentialOaVolume - analytics.totalOaEnergyMwh);

  return (
    <Card className="bg-card border-border/60">
      <CardHeader className="pb-3">
        <CardTitle className="text-lg font-semibold text-foreground">Open Access Metrics</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
          {/* OA Penetration */}
          <div className="space-y-2">
            <div className="flex items-center gap-1">
              <span className="text-xs text-muted-foreground">OA Penetration</span>
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Info className="w-3 h-3 text-muted-foreground cursor-help" />
                  </TooltipTrigger>
                  <TooltipContent side="top" className="max-w-[200px]">
                    <p className="text-xs">Percentage of total energy sourced through Open Access</p>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            </div>
            <div className="flex items-center gap-3">
              <p className="text-2xl font-bold text-foreground">{analytics.oaPenetrationPercent}%</p>
              <Progress value={analytics.oaPenetrationPercent} className="h-2 flex-1" />
            </div>
            <p className="text-xs text-muted-foreground">{analytics.consumersWithOaEnabled}/{analytics.totalConsumers} consumers enabled</p>
          </div>

          {/* OA Energy */}
          <div className="space-y-2">
            <span className="text-xs text-muted-foreground">OA Energy (MTD)</span>
            <div className="flex items-center gap-2">
              <p className="text-2xl font-bold text-secondary">{formatEnergy(analytics.totalOaEnergyMwh)}</p>
              <Zap className="w-5 h-5 text-secondary" />
            </div>
            <p className="text-xs text-muted-foreground">traded this month</p>
          </div>

          {/* Unutilized OA */}
          <div className="space-y-2">
            <div className="flex items-center gap-1">
              <span className="text-xs text-muted-foreground">Unutilized OA Potential</span>
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Info className="w-3 h-3 text-muted-foreground cursor-help" />
                  </TooltipTrigger>
                  <TooltipContent side="top" className="max-w-[220px]">
                    <p className="text-xs">Volume that could be shifted to OA based on 60% OA potential assumption and state-specific banking limits</p>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            </div>
            <div className="flex items-center gap-2">
              <p className="text-2xl font-bold text-amber-600">{formatEnergy(unutilizedOaVolume)}</p>
              <AlertTriangle className="w-5 h-5 text-amber-500" />
            </div>
            <p className="text-xs text-muted-foreground">actionable opportunity</p>
          </div>

          {/* Under-utilized Consumers */}
          <div className="space-y-2">
            <span className="text-xs text-muted-foreground">Under-utilized OA</span>
            <p className="text-2xl font-bold text-foreground">{analytics.consumersUnderutilizingOa}</p>
            <p className="text-xs text-muted-foreground">
              consumers using &lt;30% OA
            </p>
          </div>
        </div>

        {/* Definition Clarity */}
        <div className="mt-4 p-3 bg-muted/30 rounded-lg">
          <p className="text-xs text-muted-foreground">
            <span className="font-medium text-foreground">Definition:</span> Under-utilized OA = Consumers with OA enabled but utilizing less than 30% of their consumption through OA. 
            Active Consumer = Consumer with at least one trade in the last 30 days.
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
