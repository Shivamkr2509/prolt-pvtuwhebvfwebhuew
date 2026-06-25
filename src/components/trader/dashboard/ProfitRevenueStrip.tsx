import { Info, TrendingUp, TrendingDown, AlertTriangle, Crown, DollarSign } from "lucide-react";
import { Card } from "@/components/ui/card";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { ProfitAnalytics } from "../types";

interface ProfitRevenueStripProps {
  analytics: ProfitAnalytics;
}

interface KPICardProps {
  title: string;
  value: string;
  subtext: string;
  tooltip: string;
  delta?: { value: number; isPositive: boolean };
  valueColor?: string;
  icon?: React.ReactNode;
}

const KPICard = ({ title, value, subtext, tooltip, delta, valueColor = "text-cockpit-profit", icon }: KPICardProps) => (
  <Card className="bg-cockpit-card border-cockpit-border p-5 hover:border-cockpit-hover transition-all duration-200">
    <div className="flex items-start justify-between mb-3">
      <div className="flex items-center gap-2">
        {icon && <div className="p-2 rounded-lg bg-cockpit-border">{icon}</div>}
        <span className="text-sm font-medium text-muted-foreground font-outfit">{title}</span>
      </div>
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger>
            <Info className="w-4 h-4 text-muted-foreground hover:text-foreground cursor-help" />
          </TooltipTrigger>
          <TooltipContent side="top" className="max-w-[280px] bg-cockpit-border border-cockpit-hover text-foreground">
            <p className="text-xs">{tooltip}</p>
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
    </div>
    
    <div className="space-y-2">
      <p className={cn("text-3xl font-bold font-outfit tracking-tight", valueColor)}>
        {value}
      </p>
      <div className="flex items-center justify-between">
        <p className="text-xs text-muted-foreground">{subtext}</p>
        {delta && (
          <div className={cn(
            "flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full",
            delta.isPositive 
              ? "bg-cockpit-profit/10 text-cockpit-profit" 
              : "bg-cockpit-loss/10 text-cockpit-loss"
          )}>
            {delta.isPositive ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
            <span>{delta.isPositive ? '+' : ''}{delta.value}%</span>
          </div>
        )}
      </div>
    </div>
  </Card>
);

export function ProfitRevenueStrip({ analytics }: ProfitRevenueStripProps) {
  const formatCurrency = (value: number) => {
    if (value >= 10000000) return `₹${(value / 10000000).toFixed(2)} Cr`;
    if (value >= 100000) return `₹${(value / 100000).toFixed(2)} L`;
    if (value >= 1000) return `₹${(value / 1000).toFixed(1)}K`;
    return `₹${value}`;
  };

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      <KPICard
        title="Your Total Commission"
        value={formatCurrency(analytics.totalCommissionEarned)}
        subtext="Earned from OA energy traded"
        tooltip="Your total earnings from successful OA trades based on commission per kWh on traded volume."
        delta={{ value: analytics.commissionGrowthPercent, isPositive: analytics.commissionGrowthPercent >= 0 }}
        valueColor="text-cockpit-profit"
        icon={<DollarSign className="w-4 h-4 text-cockpit-profit" />}
      />
      
      <KPICard
        title="Your Profit Gap"
        value={formatCurrency(analytics.profitGap)}
        subtext="Potential earnings missed"
        tooltip="Earnings you could have made if all recommended OA volume was traded instead of falling back to DISCOM."
        delta={{ value: -analytics.profitGapChangePercent, isPositive: analytics.profitGapChangePercent < 0 }}
        valueColor="text-warning"
        icon={<AlertTriangle className="w-4 h-4 text-warning" />}
      />
      
      <KPICard
        title="Your Bid Success Rate"
        value={`${analytics.portfolioBidSuccessRate.toFixed(1)}%`}
        subtext={`${analytics.successfulBidsCount} of ${analytics.totalBidsPlaced} bids executed`}
        tooltip="Percentage of your placed volume that turned into commission. Higher success = more predictable revenue."
        delta={{ value: analytics.bidSuccessChangePercent, isPositive: analytics.bidSuccessChangePercent >= 0 }}
        valueColor="text-cockpit-blue"
        icon={<TrendingUp className="w-4 h-4 text-cockpit-blue" />}
      />
      
      <KPICard
        title="Your Top Customer"
        value={analytics.mvcName}
        subtext={`${analytics.mvcEarningsShare.toFixed(1)}% of your earnings`}
        tooltip="The customer contributing the most to your commission. Key account for retention focus."
        valueColor="text-foreground"
        icon={<Crown className="w-4 h-4 text-warning" />}
      />
    </div>
  );
}
