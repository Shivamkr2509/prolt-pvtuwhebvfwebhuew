import { Card } from "@/components/ui/card";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Info, Target, TrendingUp, AlertTriangle } from "lucide-react";
import { cn } from "@/lib/utils";

interface MonetizationEfficiencyKPIProps {
  actualCommission: number;
  potentialMaxCommission: number;
  previousMonthEfficiency?: number;
}

export function MonetizationEfficiencyKPI({ 
  actualCommission, 
  potentialMaxCommission,
  previousMonthEfficiency = 75
}: MonetizationEfficiencyKPIProps) {
  const efficiency = (actualCommission / potentialMaxCommission) * 100;
  const change = efficiency - previousMonthEfficiency;
  
  const getEfficiencyColor = () => {
    if (efficiency >= 85) return 'text-success';
    if (efficiency >= 70) return 'text-warning';
    return 'text-destructive';
  };

  const getEfficiencyBg = () => {
    if (efficiency >= 85) return 'bg-success';
    if (efficiency >= 70) return 'bg-warning';
    return 'bg-destructive';
  };

  const getEfficiencyLabel = () => {
    if (efficiency >= 85) return 'Excellent';
    if (efficiency >= 70) return 'Good';
    if (efficiency >= 50) return 'Needs Improvement';
    return 'Critical';
  };

  const formatCurrency = (value: number) => {
    if (value >= 100000) return `₹${(value / 100000).toFixed(2)}L`;
    if (value >= 1000) return `₹${(value / 1000).toFixed(1)}K`;
    return `₹${value.toFixed(0)}`;
  };

  return (
    <Card className="bg-card border-border overflow-hidden group hover:border-primary/30 transition-all duration-300 hover:shadow-lg hover:shadow-primary/10">
      <div className="p-4 border-b border-border">
        <div className="flex items-center gap-2">
          <Target className="w-4 h-4 text-primary" />
          <h3 className="text-base font-semibold text-foreground font-outfit">Monetization Efficiency</h3>
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger>
                <Info className="w-4 h-4 text-muted-foreground hover:text-foreground cursor-help" />
              </TooltipTrigger>
              <TooltipContent side="top" className="max-w-[280px]">
                <p className="text-xs">Shows what % of maximum possible commission you've actually earned. Higher means you're capturing more of the available opportunity.</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        </div>
      </div>

      <div className="p-4 space-y-4">
        {/* Main Gauge */}
        <div className="relative flex flex-col items-center">
          {/* Circular Progress */}
          <div className="relative w-32 h-32">
            <svg className="w-full h-full transform -rotate-90">
              {/* Background circle */}
              <circle
                cx="64"
                cy="64"
                r="56"
                stroke="currentColor"
                strokeWidth="12"
                fill="none"
                className="text-muted"
              />
              {/* Progress circle with glow */}
              <circle
                cx="64"
                cy="64"
                r="56"
                stroke="currentColor"
                strokeWidth="12"
                fill="none"
                strokeLinecap="round"
                strokeDasharray={`${efficiency * 3.52} 352`}
                className={cn(getEfficiencyColor(), "drop-shadow-[0_0_8px_currentColor]")}
                style={{ filter: 'drop-shadow(0 0 6px currentColor)' }}
              />
            </svg>
            {/* Center text */}
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className={cn(
                "text-3xl font-bold transition-all",
                getEfficiencyColor(),
                efficiency < 50 && "animate-pulse"
              )}>
                {efficiency.toFixed(1)}%
              </span>
              <span className={cn(
                "text-xs mt-1",
                efficiency < 50 ? "text-destructive font-medium animate-pulse" : "text-muted-foreground"
              )}>
                {getEfficiencyLabel()}
              </span>
            </div>
          </div>

          {/* Change indicator */}
          <div className={cn(
            "flex items-center gap-1 mt-3 px-2 py-1 rounded-full text-xs font-medium transition-all duration-300",
            change >= 0 ? "bg-success/15 text-success border border-success/30" : "bg-destructive/15 text-destructive border border-destructive/30"
          )}>
            {change >= 0 ? <TrendingUp className="w-3 h-3" /> : <AlertTriangle className="w-3 h-3" />}
            <span>{change >= 0 ? '+' : ''}{change.toFixed(1)}% vs last month</span>
          </div>
        </div>

        {/* Breakdown */}
        <div className="space-y-3 pt-3 border-t border-border">
          <div className="flex items-center justify-between group/row hover:bg-muted/30 -mx-2 px-2 py-1 rounded transition-colors">
            <span className="text-sm text-muted-foreground">Actual Commission</span>
            <span className="text-sm font-semibold text-foreground">{formatCurrency(actualCommission)}</span>
          </div>
          <div className="flex items-center justify-between group/row hover:bg-muted/30 -mx-2 px-2 py-1 rounded transition-colors">
            <span className="text-sm text-muted-foreground">Potential Maximum</span>
            <span className="text-sm font-semibold text-primary">{formatCurrency(potentialMaxCommission)}</span>
          </div>
          <div className={cn(
            "flex items-center justify-between -mx-2 px-2 py-1 rounded transition-colors",
            efficiency < 50 ? "bg-destructive/10 border border-destructive/30 animate-pulse" : "group/row hover:bg-muted/30"
          )}>
            <span className={cn("text-sm", efficiency < 50 ? "text-destructive font-medium" : "text-muted-foreground")}>
              Unrealized Gap
            </span>
            <span className={cn(
              "text-sm font-semibold",
              efficiency < 50 ? "text-destructive" : "text-warning"
            )}>
              {formatCurrency(potentialMaxCommission - actualCommission)}
            </span>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="space-y-1">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>0%</span>
            <span>50%</span>
            <span>100%</span>
          </div>
          <div className="relative h-3 bg-muted rounded-full overflow-hidden">
            {/* Gradient zones */}
            <div className="absolute inset-0 flex">
              <div className="w-1/2 bg-destructive/15" />
              <div className="w-[20%] bg-warning/15" />
              <div className="w-[30%] bg-success/15" />
            </div>
            {/* Actual progress with glow */}
            <div 
              className={cn("absolute left-0 top-0 bottom-0 rounded-full transition-all duration-700", getEfficiencyBg())}
              style={{ 
                width: `${Math.min(efficiency, 100)}%`,
                boxShadow: '0 0 10px currentColor'
              }}
            />
          </div>
        </div>
      </div>
    </Card>
  );
}
