import { Zap, MapPin, TrendingUp, Activity } from 'lucide-react';
import { EnhancedConsumerData } from '../types';
import { cn } from '@/lib/utils';

interface ConsumerCardViewProps {
  consumers: EnhancedConsumerData[];
  onConsumerClick: (consumer: EnhancedConsumerData) => void;
}

export const ConsumerCardView = ({ consumers, onConsumerClick }: ConsumerCardViewProps) => {
  const formatCurrency = (value: number) => {
    if (value >= 100000) return `₹${(value / 100000).toFixed(1)}L`;
    if (value >= 1000) return `₹${(value / 1000).toFixed(1)}K`;
    return `₹${value}`;
  };

  const getStatusColor = (status: EnhancedConsumerData['status']) => {
    switch (status) {
      case 'online':
        return 'bg-success';
      case 'offline':
        return 'bg-muted-foreground';
      case 'alarm':
        return 'bg-destructive';
    }
  };

  const getStatusBg = (status: EnhancedConsumerData['status']) => {
    switch (status) {
      case 'online':
        return 'bg-success/10 border-success/30';
      case 'offline':
        return 'bg-muted border-border';
      case 'alarm':
        return 'bg-destructive/10 border-destructive/30';
    }
  };

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
      {consumers.map((consumer) => (
        <div
          key={consumer.id}
          className={cn(
            "rounded-xl p-4 border cursor-pointer transition-all hover:shadow-lg hover:-translate-y-0.5",
            getStatusBg(consumer.status)
          )}
          onClick={() => onConsumerClick(consumer)}
        >
          {/* Header */}
          <div className="flex items-start justify-between mb-3">
            <div className="flex items-center gap-2">
              <span className={cn(
                "w-3 h-3 rounded-full",
                getStatusColor(consumer.status),
                consumer.status !== 'offline' && "animate-pulse"
              )} />
              <span className="text-xs font-medium uppercase text-muted-foreground">
                {consumer.status}
              </span>
            </div>
            {consumer.riskFlag !== 'low' && (
              <span className={cn(
                "text-xs font-medium px-2 py-0.5 rounded-full",
                consumer.riskFlag === 'high' 
                  ? "bg-destructive text-destructive-foreground" 
                  : "bg-warning text-warning-foreground"
              )}>
                {consumer.riskFlag} risk
              </span>
            )}
          </div>

          {/* Consumer Name */}
          <h3 className="font-semibold text-foreground mb-1 line-clamp-1">
            {consumer.name}
          </h3>
          
          {/* Location */}
          <div className="flex items-center gap-1 text-xs text-muted-foreground mb-4">
            <MapPin className="w-3 h-3" />
            <span>{consumer.state} • {consumer.discom}</span>
          </div>

          {/* Stats Grid */}
          <div className="grid grid-cols-2 gap-3">
            {/* Load */}
            <div>
              <p className="text-xs text-muted-foreground mb-0.5">Connected Load</p>
              <p className="text-sm font-semibold text-foreground">
                {consumer.connectedLoadMw.toFixed(2)} MW
              </p>
            </div>

            {/* Real-time Power (simulated from daily consumption) */}
            <div>
              <p className="text-xs text-muted-foreground mb-0.5">Current Power</p>
              <div className="flex items-center gap-1">
                <Activity className="w-3 h-3 text-secondary" />
                <p className="text-sm font-semibold text-foreground">
                  {(consumer.dailyConsumptionKwh / 24).toFixed(0)} kW
                </p>
              </div>
            </div>

            {/* Daily Yield */}
            <div>
              <p className="text-xs text-muted-foreground mb-0.5">Daily Consumption</p>
              <p className="text-sm font-semibold text-foreground">
                {(consumer.dailyConsumptionKwh / 1000).toFixed(1)} MWh
              </p>
            </div>

            {/* OA Status */}
            <div>
              <p className="text-xs text-muted-foreground mb-0.5">OA Share</p>
              <div className="flex items-center gap-1">
                <Zap className={cn(
                  "w-3 h-3",
                  consumer.oaPenetrationPercent > 30 ? "text-success" : 
                  consumer.oaEnabled ? "text-warning" : "text-muted-foreground"
                )} />
                <p className={cn(
                  "text-sm font-semibold",
                  consumer.oaPenetrationPercent > 30 ? "text-success" : 
                  consumer.oaEnabled ? "text-warning" : "text-muted-foreground"
                )}>
                  {consumer.oaPenetrationPercent}%
                </p>
              </div>
            </div>
          </div>

          {/* Savings Footer */}
          <div className="mt-4 pt-3 border-t border-border/50 flex items-center justify-between">
            <div>
              <p className="text-xs text-muted-foreground">Monthly Bill</p>
              <p className="text-sm font-semibold text-foreground">
                {formatCurrency(consumer.monthlySpend)}
              </p>
            </div>
            <div className="text-right">
              <p className="text-xs text-muted-foreground">Savings Potential</p>
              <div className="flex items-center gap-1">
                <TrendingUp className="w-3 h-3 text-success" />
                <p className="text-sm font-bold text-success">
                  {formatCurrency(consumer.savingsOpportunity)}
                </p>
              </div>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
};
