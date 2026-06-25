import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { TrendingUp, TrendingDown, Wallet, AlertTriangle, Zap } from "lucide-react";
import { SettlementKPIs } from "./types";
import { formatCurrency, isLowBalance } from "./utils";
import { format } from "date-fns";

interface SettlementKPICardsProps {
  kpis: SettlementKPIs;
}

export const SettlementKPICards = ({ kpis }: SettlementKPICardsProps) => {
  const lowBalance = isLowBalance(kpis.currentBalance, kpis.avgDailySpend);
  const criticalBalance = kpis.currentBalance <= 0;
  
  // Convert kWh to MU (Million Units = 1,000,000 kWh)
  const unitsMU = kpis.unitsBoughtMTD / 1000000;
  const formattedMU = unitsMU.toFixed(3);

  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
      {/* Total Paid */}
      <Card className="border-green-500/20 bg-green-50/50 dark:bg-green-950/20">
        <CardContent className="p-4">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs text-muted-foreground mb-1">Total Paid to Trader</p>
              <p className="text-lg font-bold text-green-600 dark:text-green-400">
                {formatCurrency(kpis.totalPaid)}
              </p>
            </div>
            <div className="p-2 rounded-lg bg-green-100 dark:bg-green-900/30">
              <TrendingUp className="w-4 h-4 text-green-600 dark:text-green-400" />
            </div>
          </div>
          {kpis.lastPaymentDate && (
            <p className="text-xs text-muted-foreground mt-2">
              Last: {format(new Date(kpis.lastPaymentDate), 'dd MMM yyyy')}
            </p>
          )}
        </CardContent>
      </Card>

      {/* Total Utilized */}
      <Card className="border-amber-500/20 bg-amber-50/50 dark:bg-amber-950/20">
        <CardContent className="p-4">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs text-muted-foreground mb-1">Total Utilized</p>
              <p className="text-lg font-bold text-amber-600 dark:text-amber-400">
                {formatCurrency(kpis.totalUtilized)}
              </p>
            </div>
            <div className="p-2 rounded-lg bg-amber-100 dark:bg-amber-900/30">
              <TrendingDown className="w-4 h-4 text-amber-600 dark:text-amber-400" />
            </div>
          </div>
          <p className="text-xs text-muted-foreground mt-2">
            Avg: {formatCurrency(kpis.avgDailySpend)}/day
          </p>
        </CardContent>
      </Card>

      {/* Current Balance */}
      <Card className={`${
        criticalBalance 
          ? 'border-red-500/30 bg-red-50/50 dark:bg-red-950/20' 
          : lowBalance 
            ? 'border-orange-500/30 bg-orange-50/50 dark:bg-orange-950/20'
            : 'border-primary/20 bg-primary/5'
      }`}>
        <CardContent className="p-4">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs text-muted-foreground mb-1">Current Balance</p>
              <p className={`text-lg font-bold ${
                criticalBalance 
                  ? 'text-red-600 dark:text-red-400' 
                  : lowBalance 
                    ? 'text-orange-600 dark:text-orange-400'
                    : 'text-primary'
              }`}>
                {formatCurrency(kpis.currentBalance)}
              </p>
            </div>
            <div className={`p-2 rounded-lg ${
              criticalBalance || lowBalance 
                ? 'bg-red-100 dark:bg-red-900/30' 
                : 'bg-primary/10'
            }`}>
              <Wallet className={`w-4 h-4 ${
                criticalBalance || lowBalance 
                  ? 'text-red-600 dark:text-red-400' 
                  : 'text-primary'
              }`} />
            </div>
          </div>
          {(criticalBalance || lowBalance) && (
            <Badge variant="destructive" className="mt-2 text-xs">
              <AlertTriangle className="w-3 h-3 mr-1" />
              {criticalBalance ? 'Exhausted' : 'Low Balance'}
            </Badge>
          )}
        </CardContent>
      </Card>

      {/* Units Bought MTD */}
      <Card className="border-blue-500/20 bg-blue-50/50 dark:bg-blue-950/20">
        <CardContent className="p-4">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs text-muted-foreground mb-1">Units Bought (MTD)</p>
              <p className="text-lg font-bold text-blue-600 dark:text-blue-400">
                {formattedMU} MU
              </p>
            </div>
            <div className="p-2 rounded-lg bg-blue-100 dark:bg-blue-900/30">
              <Zap className="w-4 h-4 text-blue-600 dark:text-blue-400" />
            </div>
          </div>
          <p className="text-xs text-muted-foreground mt-2">
            {kpis.unitsBoughtMTD.toLocaleString()} kWh
          </p>
        </CardContent>
      </Card>
    </div>
  );
};
