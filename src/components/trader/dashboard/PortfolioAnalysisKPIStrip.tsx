import { Card, CardContent } from "@/components/ui/card";
import { 
  Crown, 
  Target, 
  Building2, 
  Zap,
  TrendingUp,
  DollarSign,
  Info
} from "lucide-react";
import { ProfitAnalytics, FintechPortfolioAnalytics } from "../types";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

interface PortfolioAnalysisKPIStripProps {
  analytics: ProfitAnalytics;
  fintechData: FintechPortfolioAnalytics;
}

interface KPICardProps {
  title: string;
  value: string;
  subtext?: string;
  icon: React.ReactNode;
  trend?: { value: number; label: string };
  highlight?: 'success' | 'warning' | 'neutral';
  tooltip?: string;
}

function KPICard({ title, value, subtext, icon, trend, highlight = 'neutral', tooltip }: KPICardProps) {
  const highlightStyles = {
    success: 'border-l-4 border-l-[#00C853] bg-cockpit-profit/5',
    warning: 'border-l-4 border-l-amber-500 bg-amber-500/5',
    neutral: '',
  };

  const content = (
    <Card className={`${highlightStyles[highlight]} hover:shadow-md transition-all`}>
      <CardContent className="p-4">
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <div className="flex items-center gap-1 mb-1">
              <p className="text-xs text-muted-foreground font-medium">{title}</p>
              {tooltip && (
                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Info className="w-3 h-3 text-muted-foreground cursor-help" />
                    </TooltipTrigger>
                    <TooltipContent side="top" className="max-w-[200px]">
                      <p className="text-xs">{tooltip}</p>
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
              )}
            </div>
            <p className="text-2xl font-bold text-foreground">{value}</p>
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

  return content;
}

export function PortfolioAnalysisKPIStrip({ analytics, fintechData }: PortfolioAnalysisKPIStripProps) {
  const formatCurrency = (value: number) => {
    if (value >= 10000000) return `₹${(value / 10000000).toFixed(2)} Cr`;
    if (value >= 100000) return `₹${(value / 100000).toFixed(1)} L`;
    if (value >= 1000) return `₹${(value / 1000).toFixed(1)} K`;
    return `₹${value}`;
  };

  const formatEnergy = (mwh: number) => {
    if (mwh >= 1000) return `${(mwh / 1000).toFixed(1)} GWh`;
    return `${mwh.toFixed(0)} MWh`;
  };

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
      <KPICard
        title="Top Customer (MVC)"
        value={analytics.mvcName.split(' ')[0]}
        subtext={`${analytics.mvcEarningsShare.toFixed(1)}% of volume`}
        icon={<Crown className="w-5 h-5 text-amber-500" />}
        highlight="success"
        tooltip="Most Valuable Customer by trading volume share"
      />
      <KPICard
        title="Bid Success Rate"
        value={`${analytics.portfolioBidSuccessRate}%`}
        subtext={`${analytics.successfulBidsCount}/${analytics.totalBidsPlaced} bids`}
        icon={<Target className="w-5 h-5 text-cockpit-profit" />}
        trend={{ value: analytics.bidSuccessChangePercent, label: 'MoM' }}
        tooltip="Percentage of bids that executed at target price"
      />
      <KPICard
        title="Top Sector"
        value={fintechData.topSectorTradedIn}
        subtext={formatEnergy(fintechData.topSectorVolume)}
        icon={<Building2 className="w-5 h-5 text-secondary" />}
        tooltip="Industry sector with highest trading volume"
      />
      <KPICard
        title="Connected Load"
        value={`${fintechData.totalConnectedLoadMw.toFixed(1)} MW`}
        subtext={`${fintechData.totalConsumers} consumers`}
        icon={<Zap className="w-5 h-5 text-muted-foreground" />}
        tooltip="Total connected load capacity across portfolio"
      />
      <KPICard
        title="Energy Consumed"
        value={formatEnergy(fintechData.totalMonthlyConsumptionMwh)}
        subtext="This month"
        icon={<TrendingUp className="w-5 h-5 text-muted-foreground" />}
        tooltip="Total energy consumption across all consumers"
      />
      <KPICard
        title="Portfolio Spend"
        value={formatCurrency(fintechData.monthlySpend)}
        subtext={`Avg ₹${fintechData.avgEffectiveTariff.toFixed(2)}/kWh`}
        icon={<DollarSign className="w-5 h-5 text-muted-foreground" />}
        tooltip="Total monthly energy spend across portfolio"
      />
    </div>
  );
}
