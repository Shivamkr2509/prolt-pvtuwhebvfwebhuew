import { Info, Users, Zap, TrendingUp, Wallet } from 'lucide-react';
import { Card } from '@/components/ui/card';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { FintechPortfolioAnalytics } from '../types';

interface PortfolioKPIStripProps {
  analytics: FintechPortfolioAnalytics;
}

interface KPICardProps {
  title: string;
  value: string;
  delta?: string;
  deltaType?: 'positive' | 'negative' | 'neutral';
  tooltip: string;
  icon: React.ReactNode;
  highlight?: boolean;
}

const KPICard = ({ title, value, delta, deltaType = 'neutral', tooltip, icon, highlight }: KPICardProps) => {
  const deltaColor = deltaType === 'positive' 
    ? 'text-cockpit-profit' 
    : deltaType === 'negative' 
      ? 'text-destructive' 
      : 'text-muted-foreground';

  return (
    <Card className="bg-white dark:bg-card border border-border dark:border-border/60 p-4 hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between mb-2">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-lg bg-muted/50">
            {icon}
          </div>
          <span className="text-xs font-medium text-muted-foreground dark:text-muted-foreground uppercase tracking-wide">
            {title}
          </span>
        </div>
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <button className="text-muted-foreground hover:text-foreground transition-colors">
                <Info className="w-3.5 h-3.5" />
              </button>
            </TooltipTrigger>
            <TooltipContent side="top" className="max-w-[200px] text-xs">
              {tooltip}
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
      </div>
      <p className={`text-2xl font-bold font-outfit ${highlight ? 'text-cockpit-profit' : 'text-foreground dark:text-foreground'}`}>
        {value}
      </p>
      {delta && (
        <p className={`text-xs mt-1 ${deltaColor}`}>
          {delta}
        </p>
      )}
    </Card>
  );
};

export const PortfolioKPIStrip = ({ analytics }: PortfolioKPIStripProps) => {
  const formatCurrency = (value: number) => {
    if (value >= 10000000) return `₹${(value / 10000000).toFixed(2)} Cr`;
    if (value >= 100000) return `₹${(value / 100000).toFixed(1)} L`;
    if (value >= 1000) return `₹${(value / 1000).toFixed(1)} K`;
    return `₹${value}`;
  };

  const kpis: KPICardProps[] = [
    {
      title: 'Customers Managed',
      value: analytics.totalConsumers.toString(),
      delta: `${analytics.activeConsumersThisMonth} active this month`,
      deltaType: 'neutral',
      tooltip: 'Total active customers in your portfolio',
      icon: <Users className="w-4 h-4 text-muted-foreground" />,
    },
    {
      title: 'Energy Traded',
      value: `${analytics.totalEnergyTradedGwh} GWh`,
      delta: '↑ 8% vs last month',
      deltaType: 'positive',
      tooltip: 'Total energy facilitated through OA this month',
      icon: <Zap className="w-4 h-4 text-muted-foreground" />,
    },
    {
      title: 'Your Earnings',
      value: formatCurrency(analytics.traderEarnings),
      delta: '↑ 12% vs last month',
      deltaType: 'positive',
      tooltip: 'Your commission earned from trading activity on OA energy',
      icon: <Wallet className="w-4 h-4 text-cockpit-profit" />,
      highlight: true,
    },
    {
      title: 'Portfolio Savings',
      value: formatCurrency(analytics.monthlySavingsOpportunity),
      delta: `↑ ${analytics.monthlySavingsPercent}% savings rate`,
      deltaType: 'positive',
      tooltip: 'Total savings delivered to customers (DISCOM vs OA cost)',
      icon: <TrendingUp className="w-4 h-4 text-muted-foreground" />,
    },
  ];

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
      {kpis.map((kpi, index) => (
        <KPICard key={index} {...kpi} />
      ))}
    </div>
  );
};
