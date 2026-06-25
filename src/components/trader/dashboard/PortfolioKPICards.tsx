import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { TrendingUp, TrendingDown, Users, Calendar, AlertCircle } from "lucide-react";
import { PortfolioAnalytics } from "../types";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";

interface PortfolioKPICardsProps {
  analytics: PortfolioAnalytics;
  onMissingDataClick: () => void;
}

const formatCurrency = (value: number): string => {
  if (value >= 10000000) {
    return `₹${(value / 10000000).toFixed(2)} Cr`;
  } else if (value >= 100000) {
    return `₹${(value / 100000).toFixed(2)} L`;
  } else if (value >= 1000) {
    return `₹${(value / 1000).toFixed(1)} K`;
  }
  return `₹${value.toFixed(0)}`;
};

const getGroupingLabel = (mode: string): string => {
  switch (mode) {
    case 'state': return 'State';
    case 'discom': return 'DISCOM';
    case 'category': return 'Category';
    default: return 'Portfolio';
  }
};

export function PortfolioKPICards({ analytics, onMissingDataClick }: PortfolioKPICardsProps) {
  const kpis = [
    {
      label: "Total Portfolio Spend (Actual)",
      value: formatCurrency(analytics.totalActualSpend),
      icon: TrendingDown,
      color: "text-destructive",
      bgColor: "bg-destructive/10",
      tooltip: "Sum of all actual bills across all consumers and months"
    },
    {
      label: "Prolt Recommended Spend",
      value: formatCurrency(analytics.totalRecommendedSpend),
      icon: TrendingUp,
      color: "text-secondary",
      bgColor: "bg-secondary/10",
      tooltip: "Optimized spend based on Prolt's OA/DISCOM mix recommendations"
    },
    {
      label: "Total Savings Opportunity",
      value: formatCurrency(analytics.totalSavings),
      subValue: `${analytics.savingsPercent.toFixed(1)}%`,
      icon: TrendingUp,
      color: "text-emerald-500",
      bgColor: "bg-emerald-500/10",
      tooltip: "Potential savings if Prolt recommendations are followed"
    },
    {
      label: "Consumers & Months",
      value: `${analytics.totalConsumers}`,
      subValue: `${analytics.totalMonths} months`,
      icon: Users,
      color: "text-primary",
      bgColor: "bg-primary/10",
      tooltip: "Number of unique consumers and total months analyzed"
    },
  ];

  return (
    <div className="space-y-4">
      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {kpis.map((kpi, index) => (
          <Tooltip key={index}>
            <TooltipTrigger asChild>
              <Card className="p-5 bg-card border-border/40 hover:shadow-lg transition-all duration-200 cursor-help">
                <div className="flex items-start justify-between">
                  <div className="space-y-2">
                    <p className="text-sm text-muted-foreground font-medium">
                      {kpi.label}
                    </p>
                    <div className="flex items-baseline gap-2">
                      <span className={`text-2xl font-bold ${kpi.color}`}>
                        {kpi.value}
                      </span>
                      {kpi.subValue && (
                        <span className="text-sm text-muted-foreground">
                          {kpi.subValue}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className={`p-2.5 rounded-lg ${kpi.bgColor}`}>
                    <kpi.icon className={`w-5 h-5 ${kpi.color}`} />
                  </div>
                </div>
              </Card>
            </TooltipTrigger>
            <TooltipContent>
              <p className="max-w-xs">{kpi.tooltip}</p>
            </TooltipContent>
          </Tooltip>
        ))}
      </div>

      {/* Badges Row */}
      <div className="flex flex-wrap items-center gap-3">
        <Badge variant="secondary" className="px-3 py-1.5 text-sm">
          <Calendar className="w-3.5 h-3.5 mr-1.5" />
          Grouping Mode: {getGroupingLabel(analytics.groupingMode)}
        </Badge>
        
        {analytics.consumersWithMissingData > 0 && (
          <Badge 
            variant="outline" 
            className="px-3 py-1.5 text-sm cursor-pointer hover:bg-destructive/10 border-destructive/30 text-destructive"
            onClick={onMissingDataClick}
          >
            <AlertCircle className="w-3.5 h-3.5 mr-1.5" />
            Consumers with missing data: {analytics.consumersWithMissingData} (click to view)
          </Badge>
        )}
      </div>
    </div>
  );
}
