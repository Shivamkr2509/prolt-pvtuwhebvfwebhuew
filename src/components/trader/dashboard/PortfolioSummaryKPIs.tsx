import { useState } from 'react';
import { 
  Users, 
  Zap, 
  Calendar,
  CalendarRange,
  ChevronRight,
  IndianRupee,
  TrendingUp,
  Wallet,
  PiggyBank
} from 'lucide-react';
import { EnhancedPortfolioAnalytics, EnhancedConsumerData } from '../types';
import { cn } from '@/lib/utils';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';

interface PortfolioSummaryKPIsProps {
  analytics: EnhancedPortfolioAnalytics;
  onConsumerClick?: (consumer: EnhancedConsumerData) => void;
}

interface KPICardProps {
  icon: React.ReactNode;
  label: string;
  value: string;
  subValue?: string;
  onClick?: () => void;
  clickable?: boolean;
  highlight?: boolean;
}

const KPICard = ({ icon, label, value, subValue, onClick, clickable, highlight }: KPICardProps) => {
  return (
    <div 
      className={cn(
        "bg-card rounded-xl p-6 border border-border/50 hover:shadow-lg transition-all",
        clickable && "cursor-pointer hover:border-secondary/50 hover:bg-accent/5",
        highlight && "border-success/30 bg-success/5"
      )}
      onClick={onClick}
    >
      <div className="flex items-center gap-3 mb-4">
        <div className={cn(
          "p-3 rounded-xl",
          highlight ? "bg-success/10" : "bg-secondary/10"
        )}>
          {icon}
        </div>
        <p className="text-sm text-muted-foreground font-medium uppercase tracking-wide">{label}</p>
      </div>
      <p className={cn(
        "text-3xl font-bold mb-1",
        highlight ? "text-success" : "text-foreground"
      )}>{value}</p>
      {subValue && (
        <p className="text-sm text-muted-foreground">{subValue}</p>
      )}
      {clickable && (
        <div className="flex items-center gap-1 text-secondary text-sm mt-3 font-medium">
          View List <ChevronRight className="w-4 h-4" />
        </div>
      )}
    </div>
  );
};

const StatusBadge = ({ status }: { status: 'online' | 'offline' | 'alarm' }) => {
  const colors = {
    online: 'bg-success/10 text-success border-success/20',
    offline: 'bg-muted text-muted-foreground border-border',
    alarm: 'bg-destructive/10 text-destructive border-destructive/20',
  };
  
  return (
    <Badge variant="outline" className={cn("text-xs", colors[status])}>
      <span className={cn(
        "w-2 h-2 rounded-full mr-1.5",
        status === 'online' && "bg-success",
        status === 'offline' && "bg-muted-foreground",
        status === 'alarm' && "bg-destructive"
      )} />
      {status.charAt(0).toUpperCase() + status.slice(1)}
    </Badge>
  );
};

export const PortfolioSummaryKPIs = ({ analytics, onConsumerClick }: PortfolioSummaryKPIsProps) => {
  const [showConsumerList, setShowConsumerList] = useState(false);

  const formatPower = (kwh: number) => {
    if (kwh >= 1000000) return `${(kwh / 1000000).toFixed(2)} GWh`;
    if (kwh >= 1000) return `${(kwh / 1000).toFixed(1)} MWh`;
    return `${Math.round(kwh)} kWh`;
  };

  const formatPowerMwh = (mwh: number) => {
    if (mwh >= 1000) return `${(mwh / 1000).toFixed(2)} GWh`;
    return `${Math.round(mwh)} MWh`;
  };

  const formatMoney = (amount: number) => {
    if (amount >= 10000000) return `₹${(amount / 10000000).toFixed(2)} Cr`;
    if (amount >= 100000) return `₹${(amount / 100000).toFixed(1)} L`;
    if (amount >= 1000) return `₹${(amount / 1000).toFixed(1)} K`;
    return `₹${Math.round(amount)}`;
  };

  return (
    <div className="space-y-6">
      {/* Section Title */}
      <div>
        <h2 className="text-lg font-semibold text-foreground">Portfolio Overview</h2>
        <p className="text-sm text-muted-foreground">Power delivered & money spent across all consumers</p>
      </div>

      {/* Power Delivered Cards */}
      <div className="space-y-3">
        <h3 className="text-sm font-medium text-muted-foreground flex items-center gap-2">
          <Zap className="w-4 h-4" />
          Power Delivered
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Today's Power */}
          <KPICard
            icon={<Zap className="w-5 h-5 text-secondary" />}
            label="Today"
            value={formatPower(analytics.totalDailyPowerDeliveredKwh)}
            subValue="Power delivered today"
          />
          
          {/* This Week */}
          <KPICard
            icon={<Calendar className="w-5 h-5 text-secondary" />}
            label="This Week"
            value={formatPowerMwh(analytics.totalWeeklyPowerDeliveredMwh)}
            subValue="Power delivered this week"
          />
          
          {/* This Month */}
          <KPICard
            icon={<CalendarRange className="w-5 h-5 text-secondary" />}
            label="This Month"
            value={formatPowerMwh(analytics.totalMonthlyPowerDeliveredMwh)}
            subValue="Power delivered this month"
          />
          
          {/* Total Consumers */}
          <KPICard
            icon={<Users className="w-5 h-5 text-secondary" />}
            label="Consumers"
            value={analytics.totalConsumers.toString()}
            subValue={`${analytics.activeConsumersThisMonth} active this month`}
            onClick={() => setShowConsumerList(true)}
            clickable
          />
        </div>
      </div>

      {/* Money Spent Cards */}
      <div className="space-y-3">
        <h3 className="text-sm font-medium text-muted-foreground flex items-center gap-2">
          <Wallet className="w-4 h-4" />
          Money Spent
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Today's Spend */}
          <KPICard
            icon={<IndianRupee className="w-5 h-5 text-secondary" />}
            label="Today"
            value={formatMoney(analytics.dailySpend)}
            subValue="Money spent today"
          />
          
          {/* This Week Spend */}
          <KPICard
            icon={<TrendingUp className="w-5 h-5 text-secondary" />}
            label="This Week"
            value={formatMoney(analytics.weeklySpend)}
            subValue="Money spent this week"
          />
          
          {/* This Month Spend */}
          <KPICard
            icon={<Wallet className="w-5 h-5 text-secondary" />}
            label="This Month"
            value={formatMoney(analytics.monthlySpend)}
            subValue="Total spend this month"
          />
          
          {/* Savings Opportunity */}
          <KPICard
            icon={<PiggyBank className="w-5 h-5 text-success" />}
            label="Savings Opportunity"
            value={formatMoney(analytics.monthlySavingsOpportunity)}
            subValue={`${analytics.monthlySavingsPercent}% potential savings`}
            highlight
          />
        </div>
      </div>

      {/* Consumer List Dialog */}
      <Dialog open={showConsumerList} onOpenChange={setShowConsumerList}>
        <DialogContent className="max-w-2xl max-h-[80vh]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Users className="w-5 h-5 text-secondary" />
              Your Portfolio Consumers
            </DialogTitle>
          </DialogHeader>
          
          <ScrollArea className="max-h-[60vh] pr-4">
            <div className="space-y-2">
              {analytics.consumers.map((consumer) => (
                <div
                  key={consumer.id}
                  className={cn(
                    "p-4 rounded-lg border border-border/50 hover:border-secondary/50 transition-all",
                    onConsumerClick && "cursor-pointer hover:bg-accent/5"
                  )}
                  onClick={() => {
                    if (onConsumerClick) {
                      onConsumerClick(consumer);
                      setShowConsumerList(false);
                    }
                  }}
                >
                  <div className="flex items-start justify-between mb-2">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <h3 className="font-semibold text-foreground">{consumer.name}</h3>
                        <StatusBadge status={consumer.status} />
                      </div>
                      <p className="text-sm text-muted-foreground">
                        {consumer.state} • {consumer.discom} • {consumer.category}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-lg font-semibold text-foreground">
                        {consumer.connectedLoadMw.toFixed(2)} MW
                      </p>
                      <p className="text-xs text-muted-foreground">Connected Load</p>
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-3 gap-4 mt-3 pt-3 border-t border-border/30">
                    <div>
                      <p className="text-xs text-muted-foreground">Monthly Consumption</p>
                      <p className="text-sm font-medium text-foreground">{consumer.monthlyConsumptionMwh} MWh</p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Monthly Spend</p>
                      <p className="text-sm font-medium text-foreground">₹{(consumer.monthlySpend / 100000).toFixed(1)}L</p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">OA Penetration</p>
                      <p className="text-sm font-medium text-foreground">{consumer.oaPenetrationPercent}%</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </ScrollArea>
        </DialogContent>
      </Dialog>
    </div>
  );
};
