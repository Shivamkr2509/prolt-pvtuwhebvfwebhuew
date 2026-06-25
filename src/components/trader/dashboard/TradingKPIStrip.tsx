import { Card, CardContent } from "@/components/ui/card";
import { 
  Zap, 
  CheckCircle2, 
  AlertTriangle, 
  TrendingUp,
  Battery,
  Gauge
} from "lucide-react";
import { FintechPortfolioAnalytics } from "../types";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

interface TradingKPIStripProps {
  analytics: FintechPortfolioAnalytics;
}

interface KPICardProps {
  title: string;
  value: string;
  subtext?: string;
  icon: React.ReactNode;
  trend?: { value: number; label: string };
  highlight?: 'success' | 'warning' | 'danger' | 'neutral';
  tooltip?: string;
}

function KPICard({ title, value, subtext, icon, trend, highlight = 'neutral', tooltip }: KPICardProps) {
  const highlightStyles = {
    success: 'border-l-4 border-l-[#00C853] bg-cockpit-profit/5',
    warning: 'border-l-4 border-l-amber-500 bg-amber-500/5',
    danger: 'border-l-4 border-l-destructive bg-destructive/5',
    neutral: '',
  };

  const valueStyles = {
    success: 'text-cockpit-profit',
    warning: 'text-amber-600',
    danger: 'text-destructive',
    neutral: 'text-foreground',
  };

  const content = (
    <Card className={`${highlightStyles[highlight]} hover:shadow-md transition-all`}>
      <CardContent className="p-4">
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <p className="text-xs text-muted-foreground font-medium mb-1">{title}</p>
            <p className={`text-2xl font-bold ${valueStyles[highlight]}`}>{value}</p>
            {subtext && <p className="text-xs text-muted-foreground mt-1">{subtext}</p>}
            {trend && (
              <div className={`flex items-center gap-1 mt-2 text-xs ${trend.value >= 0 ? 'text-cockpit-profit' : 'text-destructive'}`}>
                <TrendingUp className={`w-3 h-3 ${trend.value < 0 ? 'rotate-180' : ''}`} />
                <span>{trend.value >= 0 ? '+' : ''}{trend.value.toFixed(1)}% {trend.label}</span>
              </div>
            )}
          </div>
          <div className="p-2 rounded-lg bg-muted/50">
            {icon}
          </div>
        </div>
      </CardContent>
    </Card>
  );

  if (tooltip) {
    return (
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>{content}</TooltipTrigger>
          <TooltipContent side="bottom" className="max-w-[250px]">
            <p className="text-xs">{tooltip}</p>
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
    );
  }

  return content;
}

export function TradingKPIStrip({ analytics }: TradingKPIStripProps) {
  const formatEnergy = (mwh: number) => {
    if (mwh >= 1000) return `${(mwh / 1000).toFixed(1)} GWh`;
    return `${mwh.toFixed(0)} MWh`;
  };

  const formatCurrency = (value: number) => {
    if (value >= 10000000) return `₹${(value / 10000000).toFixed(2)} Cr`;
    if (value >= 100000) return `₹${(value / 100000).toFixed(1)} L`;
    if (value >= 1000) return `₹${(value / 1000).toFixed(1)} K`;
    return `₹${value}`;
  };

  // Determine deviation highlight based on severity
  const getDeviationHighlight = () => {
    if (analytics.deviationPercent > 10) return 'danger';
    if (analytics.deviationPercent > 5) return 'warning';
    return 'neutral';
  };

  // Demand utilization risk
  const getDemandHighlight = () => {
    if (analytics.avgDemandUtilization > 90) return 'danger';
    if (analytics.avgDemandUtilization > 80) return 'warning';
    return 'neutral';
  };

  return (
    <div className="space-y-4">
      {/* Row 1: Energy KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <KPICard
          title="Energy Scheduled"
          value={formatEnergy(analytics.energyScheduledMwh)}
          subtext="This month"
          icon={<Zap className="w-5 h-5 text-secondary" />}
          tooltip="Total energy scheduled for trading through OA this month"
        />
        <KPICard
          title="Energy Successfully Traded"
          value={formatEnergy(analytics.energySuccessfullyTradedMwh)}
          subtext={`${analytics.bidSuccessRate}% bid success`}
          icon={<CheckCircle2 className="w-5 h-5 text-cockpit-profit" />}
          highlight="success"
          tooltip="Energy successfully delivered through OA trading"
        />
        <KPICard
          title="Deviation Observed"
          value={formatEnergy(analytics.deviationObservedMwh)}
          subtext={`${analytics.deviationPercent.toFixed(1)}% of scheduled`}
          icon={<AlertTriangle className="w-5 h-5 text-amber-500" />}
          highlight={getDeviationHighlight()}
          tooltip="Difference between scheduled and actually traded energy. Higher deviation may lead to penalties."
        />
        <KPICard
          title="Demand Utilization"
          value={`${analytics.avgDemandUtilization}%`}
          subtext={`${analytics.consumersNearDemandLimit} near limit`}
          icon={<Gauge className="w-5 h-5 text-muted-foreground" />}
          highlight={getDemandHighlight()}
          tooltip="Average demand utilization across portfolio. High utilization increases penalty risk."
        />
      </div>

      {/* Row 2: Financial KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <KPICard
          title="Portfolio Spend (MTD)"
          value={formatCurrency(analytics.monthlySpend)}
          subtext={`${analytics.activeConsumersThisMonth} active consumers`}
          icon={<Battery className="w-5 h-5 text-muted-foreground" />}
          tooltip="Total energy spend across all consumers this month"
        />
        <KPICard
          title="Savings Opportunity"
          value={formatCurrency(analytics.monthlySavingsOpportunity)}
          subtext={`${analytics.monthlySavingsPercent.toFixed(1)}% of spend`}
          icon={<TrendingUp className="w-5 h-5 text-cockpit-profit" />}
          highlight="success"
          tooltip="Potential savings if optimal OA mix is achieved across portfolio"
        />
        <KPICard
          title="Penalty Exposure"
          value={formatCurrency(analytics.estimatedPenaltyExposure)}
          subtext="Estimated this month"
          icon={<AlertTriangle className="w-5 h-5 text-destructive" />}
          highlight={analytics.estimatedPenaltyExposure > 50000 ? 'danger' : analytics.estimatedPenaltyExposure > 10000 ? 'warning' : 'neutral'}
          tooltip="Estimated penalties from demand breaches and deviations. Includes demand charges and accuracy fines."
        />
        <KPICard
          title="OA Penetration"
          value={`${analytics.oaPenetrationPercent}%`}
          subtext={`${analytics.totalOaEnergyMwh} MWh via OA`}
          icon={<Zap className="w-5 h-5 text-secondary" />}
          tooltip="Percentage of total energy sourced through Open Access trading"
        />
      </div>
    </div>
  );
}
