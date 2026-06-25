import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { TrendingDown, Wallet, Calendar, TrendingUp, Info } from "lucide-react";
import { SavingsAchievedData } from "./types";
import { cn } from "@/lib/utils";
import { Progress } from "@/components/ui/progress";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

interface SavingsAchievedCardProps {
  data: SavingsAchievedData;
  compact?: boolean;
}

export function SavingsAchievedCard({ data, compact = false }: SavingsAchievedCardProps) {
  const formatCurrency = (amount: number): string => {
    if (amount >= 100000) {
      return `₹${(amount / 100000).toFixed(2)}L`;
    }
    if (amount >= 1000) {
      return `₹${(amount / 1000).toFixed(1)}k`;
    }
    return `₹${amount.toFixed(0)}`;
  };

  // Calculate progress percentage through the month
  const monthProgress = Math.round((data.dayOfMonth / data.daysInMonth) * 100);
  
  // Calculate savings progress (how much of projected monthly savings achieved)
  const savingsProgress = data.savingsThisMonth > 0 
    ? Math.round((data.savingsTillToday / data.savingsThisMonth) * 100) 
    : 0;

  return (
    <Card className={cn(
      "border-border/50 bg-gradient-to-br from-chart-2/5 via-card to-card hover:shadow-lg transition-shadow",
      compact && "h-full"
    )}>
      <CardHeader className={cn("pb-2", compact && "pb-1 pt-3 px-3")}>
        <CardTitle className={cn(
          "flex items-center gap-2 font-semibold",
          compact ? "text-sm" : "text-base"
        )}>
          <div className={cn("rounded-lg bg-chart-2/10", compact ? "p-1.5" : "p-2")}>
            <Wallet className={cn("text-chart-2", compact ? "w-3.5 h-3.5" : "w-4 h-4")} />
          </div>
          Savings Achieved
        </CardTitle>
      </CardHeader>
      <CardContent className={cn("space-y-4", compact && "space-y-2 px-3 pb-3")}>
        {/* Main savings amount - Till previous completed day */}
        <div>
          <p className={cn("font-bold text-chart-2", compact ? "text-2xl" : "text-3xl")}>
            {data.dayOfMonth > 0 ? formatCurrency(data.savingsTillToday) : "—"}
          </p>
          <p className={cn("text-muted-foreground flex items-center gap-1", compact ? "text-xs mt-0.5" : "text-sm mt-1")}>
            <Calendar className="w-3 h-3" />
            {data.dayOfMonth > 0
              ? `saved till Day ${data.dayOfMonth}`
              : "No savings recorded yet"}
          </p>
        </div>

        {/* Month Progress Bar (completed days only) */}
        <div className="space-y-1">
          <div className="flex justify-between text-xs">
            <span className="text-muted-foreground">Month Progress</span>
            <span className="text-foreground font-medium">{monthProgress}%</span>
          </div>
          <Progress value={monthProgress} className="h-1.5 bg-muted" />
          <div className="flex justify-between text-xs text-muted-foreground">
            <span>Day {data.dayOfMonth}</span>
            <span>{data.daysInMonth} days</span>
          </div>
        </div>

        {/* Percent badge */}
        <div className="flex items-center gap-2">
          <TrendingDown className={cn("text-chart-2", compact ? "w-3.5 h-3.5" : "w-4 h-4")} />
          <span className={cn("font-medium text-chart-2", compact ? "text-xs" : "text-sm")}>
            {data.percentLower}% lower
          </span>
          <span className={cn("text-muted-foreground", compact ? "text-xs" : "text-sm")}>vs usual cost</span>
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <Info className="w-3 h-3 text-muted-foreground cursor-help" />
              </TooltipTrigger>
              <TooltipContent>
                <p className="text-xs">DISCOM only cost</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        </div>

        {/* Cumulative Breakdown - hide in compact mode */}
        {!compact && (
          <div className="pt-3 border-t border-border space-y-2">
            <p className="text-xs font-medium text-muted-foreground flex items-center gap-1">
              <TrendingUp className="w-3 h-3" />
              Cumulative Savings
            </p>
            <div className="grid grid-cols-2 gap-2 text-sm">
              <div className="bg-muted/30 rounded-lg p-2">
                <p className="text-xs text-muted-foreground">This Month</p>
                <p className="font-semibold text-foreground">{formatCurrency(data.savingsThisMonth)}</p>
                <p className="text-xs text-muted-foreground">(projected)</p>
              </div>
              <div className="bg-muted/30 rounded-lg p-2">
                <p className="text-xs text-muted-foreground">This Year</p>
                <p className="font-semibold text-foreground">{formatCurrency(data.savingsThisYear)}</p>
              </div>
            </div>
            <div className="bg-chart-2/10 rounded-lg p-2 text-center">
              <p className="text-xs text-muted-foreground">Lifetime Savings</p>
              <p className="font-bold text-chart-2 text-lg">{formatCurrency(data.lifetimeSavings)}</p>
            </div>
            
            {/* Comparison */}
            <div className="pt-2 space-y-1">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Without PROLT:</span>
                <span className="font-medium text-foreground line-through opacity-70">
                  {formatCurrency(data.withoutProlt)}
                </span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">With PROLT:</span>
                <span className="font-medium text-foreground">
                  {formatCurrency(data.withProlt)}
                </span>
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
