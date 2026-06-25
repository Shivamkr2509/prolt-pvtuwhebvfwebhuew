import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { AlertTriangle, TrendingUp, Zap, Info } from "lucide-react";
import { SettlementKPIs } from "./types";
import { formatCurrency, isLowBalance } from "./utils";
import { format } from "date-fns";

interface SettlementAlertsProps {
  kpis: SettlementKPIs;
}

export const SettlementAlerts = ({ kpis }: SettlementAlertsProps) => {
  const lowBalance = isLowBalance(kpis.currentBalance, kpis.avgDailySpend);
  const criticalBalance = kpis.currentBalance <= 0;

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base flex items-center gap-2">
          <Zap className="w-4 h-4" />
          Alerts & Insights
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Critical Alert */}
        {criticalBalance && (
          <div className="p-3 rounded-lg bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800">
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
              <div>
                <p className="font-medium text-red-800 dark:text-red-200">Balance Exhausted</p>
                <p className="text-sm text-red-600 dark:text-red-400 mt-1">
                  Your balance with trader is exhausted. Please add funds immediately to continue energy procurement.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Low Balance Warning */}
        {lowBalance && !criticalBalance && (
          <div className="p-3 rounded-lg bg-orange-50 dark:bg-orange-950/30 border border-orange-200 dark:border-orange-800">
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-orange-600 dark:text-orange-400 shrink-0 mt-0.5" />
              <div>
                <p className="font-medium text-orange-800 dark:text-orange-200">Low Balance Alert</p>
                <p className="text-sm text-orange-600 dark:text-orange-400 mt-1">
                  Your balance with trader is running low. Consider adding funds soon.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Insights */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {/* Average Daily Spend */}
          <div className="p-3 rounded-lg bg-muted/50">
            <div className="flex items-center gap-2 mb-1">
              <TrendingUp className="w-4 h-4 text-muted-foreground" />
              <span className="text-xs text-muted-foreground">Avg Daily Utilization</span>
            </div>
            <p className="font-semibold">
              {kpis.avgDailySpend > 0 ? formatCurrency(kpis.avgDailySpend) : 'No data'}
            </p>
          </div>

          {/* Last Payment Date */}
          <div className="p-3 rounded-lg bg-muted/50">
            <div className="flex items-center gap-2 mb-1">
              <Info className="w-4 h-4 text-muted-foreground" />
              <span className="text-xs text-muted-foreground">Last Payment Made</span>
            </div>
            <p className="font-semibold">
              {kpis.lastPaymentDate 
                ? format(new Date(kpis.lastPaymentDate), 'dd MMM yyyy')
                : 'No payments yet'
              }
            </p>
          </div>

          {/* Last Transaction */}
          <div className="p-3 rounded-lg bg-muted/50">
            <div className="flex items-center gap-2 mb-1">
              <Info className="w-4 h-4 text-muted-foreground" />
              <span className="text-xs text-muted-foreground">Last Transaction</span>
            </div>
            <p className="font-semibold">
              {kpis.lastTransactionDate 
                ? format(new Date(kpis.lastTransactionDate), 'dd MMM yyyy')
                : 'No transactions yet'
              }
            </p>
          </div>
        </div>

        {/* Good standing message */}
        {!lowBalance && !criticalBalance && kpis.currentBalance > 0 && (
          <div className="p-3 rounded-lg bg-green-50 dark:bg-green-950/30 border border-green-200 dark:border-green-800">
            <div className="flex items-start gap-3">
              <Badge variant="outline" className="bg-green-100 text-green-700 border-green-300">
                Good Standing
              </Badge>
              <p className="text-sm text-green-700 dark:text-green-300">
                Your account balance is healthy.
              </p>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
};
