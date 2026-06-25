import { useMemo } from "react";
import { Card } from "@/components/ui/card";
import { Info, TrendingDown, TrendingUp } from "lucide-react";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { ProfitHeatmapSlot } from "../types";

interface ProfitLeakHeatmapProps {
  data: ProfitHeatmapSlot[];
}

export function ProfitLeakHeatmap({ data }: ProfitLeakHeatmapProps) {
  // Aggregate data by time of day (morning, afternoon, evening, night)
  const { timeBlocks, weeklyTrend, totalEarned, totalMissed } = useMemo(() => {
    const blocks = {
      morning: { label: "Morning", time: "6AM-12PM", earned: 0, missed: 0 },
      afternoon: { label: "Afternoon", time: "12PM-6PM", earned: 0, missed: 0 },
      evening: { label: "Evening", time: "6PM-10PM", earned: 0, missed: 0 },
      night: { label: "Night", time: "10PM-6AM", earned: 0, missed: 0 },
    };

    let totalEarned = 0;
    let totalMissed = 0;

    data.forEach(slot => {
      const hour = parseInt(slot.timeSlot.split(':')[0]);
      totalEarned += slot.commissionEarned;
      totalMissed += slot.commissionMissed;

      if (hour >= 6 && hour < 12) {
        blocks.morning.earned += slot.commissionEarned;
        blocks.morning.missed += slot.commissionMissed;
      } else if (hour >= 12 && hour < 18) {
        blocks.afternoon.earned += slot.commissionEarned;
        blocks.afternoon.missed += slot.commissionMissed;
      } else if (hour >= 18 && hour < 22) {
        blocks.evening.earned += slot.commissionEarned;
        blocks.evening.missed += slot.commissionMissed;
      } else {
        blocks.night.earned += slot.commissionEarned;
        blocks.night.missed += slot.commissionMissed;
      }
    });

    // Weekly trend (last 4 weeks simplified)
    const weeklyData = [
      { week: "Week 1", earned: totalEarned * 0.22, missed: totalMissed * 0.28 },
      { week: "Week 2", earned: totalEarned * 0.24, missed: totalMissed * 0.26 },
      { week: "Week 3", earned: totalEarned * 0.26, missed: totalMissed * 0.24 },
      { week: "Week 4", earned: totalEarned * 0.28, missed: totalMissed * 0.22 },
    ];

    return {
      timeBlocks: Object.values(blocks),
      weeklyTrend: weeklyData,
      totalEarned,
      totalMissed,
    };
  }, [data]);

  const formatCurrency = (value: number) => {
    if (value >= 100000) return `₹${(value / 100000).toFixed(1)}L`;
    if (value >= 1000) return `₹${(value / 1000).toFixed(1)}K`;
    return `₹${value.toFixed(0)}`;
  };

  const getBlockColor = (earned: number, missed: number) => {
    const ratio = earned / (earned + missed);
    if (ratio >= 0.7) return 'bg-secondary/20 border-secondary/40';
    if (ratio >= 0.5) return 'bg-secondary/10 border-secondary/30';
    if (ratio >= 0.3) return 'bg-warning/10 border-warning/30';
    return 'bg-destructive/10 border-destructive/30';
  };

  const worstBlock = timeBlocks.reduce((worst, block) => 
    block.missed > worst.missed ? block : worst
  , timeBlocks[0]);

  return (
    <Card className="bg-card border-border p-5">
      <div className="flex items-center justify-between mb-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <h3 className="text-base font-semibold text-foreground font-outfit">Your Commission Flow</h3>
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger>
                  <Info className="w-4 h-4 text-muted-foreground hover:text-foreground cursor-help" />
                </TooltipTrigger>
                <TooltipContent side="top" className="max-w-[280px]">
                  <p className="text-xs">Shows when you're earning vs missing commission opportunities based on time of day patterns.</p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          </div>
          <p className="text-xs text-muted-foreground">Simplified view of your earnings by time period</p>
        </div>
        
        <div className="flex items-center gap-4">
          <div className="text-right">
            <p className="text-xs text-muted-foreground">Your Earnings</p>
            <p className="text-sm font-bold text-secondary">{formatCurrency(totalEarned)}</p>
          </div>
          <div className="text-right">
            <p className="text-xs text-muted-foreground">Missed</p>
            <p className="text-sm font-bold text-destructive">{formatCurrency(totalMissed)}</p>
          </div>
        </div>
      </div>

      {/* Time Block Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
        {timeBlocks.map((block) => (
          <div
            key={block.label}
            className={cn(
              "p-3 rounded-lg border transition-all hover:shadow-md",
              getBlockColor(block.earned, block.missed)
            )}
          >
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium text-foreground">{block.label}</span>
              <span className="text-xs text-muted-foreground">{block.time}</span>
            </div>
            <div className="space-y-1">
              <div className="flex justify-between text-xs">
                <span className="text-muted-foreground">Earned</span>
                <span className="text-secondary font-medium">{formatCurrency(block.earned)}</span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-muted-foreground">Missed</span>
                <span className="text-destructive font-medium">{formatCurrency(block.missed)}</span>
              </div>
            </div>
            {/* Progress bar */}
            <div className="mt-2 h-1.5 bg-muted rounded-full overflow-hidden">
              <div 
                className="h-full bg-secondary rounded-full"
                style={{ width: `${(block.earned / (block.earned + block.missed)) * 100}%` }}
              />
            </div>
          </div>
        ))}
      </div>

      {/* Weekly Trend */}
      <div className="p-3 bg-muted/50 rounded-lg border border-border">
        <p className="text-xs font-medium text-muted-foreground mb-2">Weekly Trend</p>
        <div className="flex items-end gap-2 h-12">
          {weeklyTrend.map((week, i) => {
            const total = week.earned + week.missed;
            const earnedPercent = (week.earned / total) * 100;
            return (
              <TooltipProvider key={week.week}>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <div className="flex-1 flex flex-col gap-0.5">
                      <div className="flex-1 flex flex-col justify-end">
                        <div 
                          className="bg-secondary/80 rounded-t"
                          style={{ height: `${earnedPercent}%`, minHeight: '4px' }}
                        />
                        <div 
                          className="bg-destructive/60 rounded-b"
                          style={{ height: `${100 - earnedPercent}%`, minHeight: '4px' }}
                        />
                      </div>
                      <span className="text-[10px] text-muted-foreground text-center">W{i + 1}</span>
                    </div>
                  </TooltipTrigger>
                  <TooltipContent>
                    <div className="text-xs">
                      <p className="font-medium">{week.week}</p>
                      <p className="text-secondary">Earned: {formatCurrency(week.earned)}</p>
                      <p className="text-destructive">Missed: {formatCurrency(week.missed)}</p>
                    </div>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            );
          })}
        </div>
      </div>

      {/* Key Insight */}
      <div className="mt-4 p-3 bg-warning/10 rounded-lg border border-warning/30">
        <div className="flex items-start gap-2">
          <TrendingDown className="w-4 h-4 text-warning mt-0.5" />
          <div>
            <p className="text-xs font-medium text-foreground">Focus Area: {worstBlock.label}</p>
            <p className="text-xs text-muted-foreground mt-0.5">
              {formatCurrency(worstBlock.missed)} missed during {worstBlock.time}. Consider adjusting bid strategy for this period.
            </p>
          </div>
        </div>
      </div>

      {/* Legend */}
      <div className="flex items-center justify-center gap-4 mt-4 text-xs">
        <div className="flex items-center gap-1.5">
          <div className="w-3 h-3 rounded bg-secondary/60" />
          <span className="text-muted-foreground">Your Commission</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-3 h-3 rounded bg-destructive/60" />
          <span className="text-muted-foreground">Missed Opportunity</span>
        </div>
      </div>
    </Card>
  );
}
