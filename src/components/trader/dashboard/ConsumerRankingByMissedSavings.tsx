import { AlertCircle, TrendingUp, Zap, IndianRupee } from 'lucide-react';
import { EnhancedConsumerData } from '../types';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';

interface ConsumerRankingByMissedSavingsProps {
  consumers: EnhancedConsumerData[];
  onConsumerClick?: (consumer: EnhancedConsumerData) => void;
}

export const ConsumerRankingByMissedSavings = ({ 
  consumers, 
  onConsumerClick 
}: ConsumerRankingByMissedSavingsProps) => {
  // Sort by savings opportunity (descending)
  const rankedConsumers = [...consumers]
    .sort((a, b) => b.savingsOpportunity - a.savingsOpportunity)
    .slice(0, 10);

  const formatCurrency = (value: number) => {
    if (value >= 100000) return `₹${(value / 100000).toFixed(1)}L`;
    if (value >= 1000) return `₹${(value / 1000).toFixed(1)}K`;
    return `₹${value}`;
  };

  const getRiskBadge = (risk: EnhancedConsumerData['riskFlag']) => {
    switch (risk) {
      case 'high':
        return <Badge variant="destructive" className="text-xs">High Risk</Badge>;
      case 'medium':
        return <Badge variant="outline" className="text-xs border-warning text-warning">Medium</Badge>;
      case 'low':
        return <Badge variant="outline" className="text-xs border-success text-success">Low</Badge>;
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold text-foreground">Priority Focus List</h2>
          <p className="text-sm text-muted-foreground">Where am I losing the most money?</p>
        </div>
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <AlertCircle className="w-4 h-4" />
          <span>Ranked by missed savings</span>
        </div>
      </div>

      <div className="bg-card rounded-xl border border-border/50 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-border bg-muted/30">
                <th className="text-left text-xs font-medium text-muted-foreground p-3">#</th>
                <th className="text-left text-xs font-medium text-muted-foreground p-3">Consumer</th>
                <th className="text-right text-xs font-medium text-muted-foreground p-3">Load (MW)</th>
                <th className="text-right text-xs font-medium text-muted-foreground p-3">Monthly Bill</th>
                <th className="text-right text-xs font-medium text-muted-foreground p-3">Eff. Tariff</th>
                <th className="text-right text-xs font-medium text-muted-foreground p-3">OA %</th>
                <th className="text-right text-xs font-medium text-muted-foreground p-3">Savings Potential</th>
                <th className="text-center text-xs font-medium text-muted-foreground p-3">Risk</th>
              </tr>
            </thead>
            <tbody>
              {rankedConsumers.map((consumer, index) => (
                <tr
                  key={consumer.id}
                  className={cn(
                    "border-b border-border/50 hover:bg-muted/30 cursor-pointer transition-colors",
                    index < 3 && "bg-accent/5"
                  )}
                  onClick={() => onConsumerClick?.(consumer)}
                >
                  <td className="p-3">
                    <span className={cn(
                      "w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold",
                      index === 0 && "bg-accent text-accent-foreground",
                      index === 1 && "bg-secondary text-secondary-foreground",
                      index === 2 && "bg-warning text-warning-foreground",
                      index > 2 && "bg-muted text-muted-foreground"
                    )}>
                      {index + 1}
                    </span>
                  </td>
                  <td className="p-3">
                    <div>
                      <p className="font-medium text-foreground text-sm">{consumer.name}</p>
                      <p className="text-xs text-muted-foreground">{consumer.state} • {consumer.discom}</p>
                    </div>
                  </td>
                  <td className="p-3 text-right">
                    <span className="text-sm text-foreground">{consumer.connectedLoadMw.toFixed(1)}</span>
                  </td>
                  <td className="p-3 text-right">
                    <span className="text-sm text-foreground">{formatCurrency(consumer.monthlySpend)}</span>
                  </td>
                  <td className="p-3 text-right">
                    <span className={cn(
                      "text-sm font-medium",
                      consumer.effectiveTariff > 7 ? "text-destructive" : "text-foreground"
                    )}>
                      ₹{consumer.effectiveTariff.toFixed(2)}
                    </span>
                  </td>
                  <td className="p-3 text-right">
                    <div className="flex items-center justify-end gap-1">
                      <Zap className={cn(
                        "w-3 h-3",
                        consumer.oaPenetrationPercent > 30 ? "text-success" : "text-muted-foreground"
                      )} />
                      <span className={cn(
                        "text-sm",
                        consumer.oaPenetrationPercent > 30 ? "text-success" : 
                        consumer.oaEnabled ? "text-warning" : "text-muted-foreground"
                      )}>
                        {consumer.oaPenetrationPercent}%
                      </span>
                    </div>
                  </td>
                  <td className="p-3 text-right">
                    <div className="flex items-center justify-end gap-1">
                      <TrendingUp className="w-3 h-3 text-success" />
                      <span className="text-sm font-medium text-success">
                        {formatCurrency(consumer.savingsOpportunity)}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        ({consumer.savingsPercent}%)
                      </span>
                    </div>
                  </td>
                  <td className="p-3 text-center">
                    {getRiskBadge(consumer.riskFlag)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
