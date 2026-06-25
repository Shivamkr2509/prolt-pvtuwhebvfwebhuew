import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Info, TrendingUp, TrendingDown } from "lucide-react";
import { cn } from "@/lib/utils";

interface YieldData {
  name: string;
  type: 'state' | 'discom';
  commissionPerKwh: number;
  volume: number;
  benchmark: number;
}

interface YieldComparisonChartProps {
  data: YieldData[];
  benchmarkRate: number;
}

export function YieldComparisonChart({ data, benchmarkRate }: YieldComparisonChartProps) {
  const maxCommission = Math.max(...data.map(d => d.commissionPerKwh));
  const avgCommission = data.reduce((sum, d) => sum + d.commissionPerKwh, 0) / data.length;

  return (
    <Card className="bg-card border-border overflow-hidden">
      <div className="p-4 border-b border-border">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <h3 className="text-base font-semibold text-foreground font-outfit">Yield Comparison</h3>
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger>
                  <Info className="w-4 h-4 text-muted-foreground hover:text-foreground cursor-help" />
                </TooltipTrigger>
                <TooltipContent side="top" className="max-w-[280px]">
                  <p className="text-xs">Commission per kWh across different States/DISCOMs. Higher yield indicates better trading efficiency.</p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          </div>
          <Badge variant="outline" className="text-xs border-primary/30 text-primary">
            Benchmark: ₹{benchmarkRate.toFixed(2)}/kWh
          </Badge>
        </div>
      </div>

      <div className="p-4 space-y-3">
        {data.map((item, index) => {
          const percentage = (item.commissionPerKwh / maxCommission) * 100;
          const isAboveBenchmark = item.commissionPerKwh >= benchmarkRate;
          const deviation = ((item.commissionPerKwh - benchmarkRate) / benchmarkRate) * 100;

          return (
            <TooltipProvider key={item.name}>
              <Tooltip>
                <TooltipTrigger asChild>
                  <div className="space-y-1.5 cursor-pointer group">
                    <div className="flex items-center justify-between text-sm">
                      <div className="flex items-center gap-2">
                        <span className="text-foreground font-medium">{item.name}</span>
                        <Badge 
                          variant="outline" 
                          className="text-[10px] h-4 px-1.5 bg-muted/50"
                        >
                          {item.type === 'state' ? 'State' : 'DISCOM'}
                        </Badge>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className={cn(
                          "font-semibold",
                          isAboveBenchmark ? "text-success" : "text-destructive"
                        )}>
                          ₹{item.commissionPerKwh.toFixed(3)}/kWh
                        </span>
                        {isAboveBenchmark ? (
                          <TrendingUp className="w-3.5 h-3.5 text-success" />
                        ) : (
                          <TrendingDown className="w-3.5 h-3.5 text-destructive" />
                        )}
                      </div>
                    </div>
                    <div className="relative h-2 bg-muted rounded-full overflow-hidden">
                      {/* Benchmark line */}
                      <div 
                        className="absolute top-0 bottom-0 w-px bg-primary z-10"
                        style={{ left: `${(benchmarkRate / maxCommission) * 100}%` }}
                      />
                      {/* Progress bar */}
                      <div
                        className={cn(
                          "absolute left-0 top-0 bottom-0 rounded-full transition-all duration-500 group-hover:opacity-80",
                          isAboveBenchmark ? "bg-success" : "bg-destructive"
                        )}
                        style={{ width: `${percentage}%` }}
                      />
                    </div>
                    <div className="flex items-center justify-between text-[10px] text-muted-foreground">
                      <span>{(item.volume / 1000).toFixed(1)} MWh traded</span>
                      <span className={isAboveBenchmark ? "text-success" : "text-destructive"}>
                        {deviation >= 0 ? '+' : ''}{deviation.toFixed(1)}% vs benchmark
                      </span>
                    </div>
                  </div>
                </TooltipTrigger>
                <TooltipContent side="left" className="max-w-[200px]">
                  <div className="space-y-1">
                    <p className="font-semibold">{item.name}</p>
                    <p className="text-xs text-muted-foreground">
                      Volume: {(item.volume / 1000).toFixed(1)} MWh
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Yield: ₹{item.commissionPerKwh.toFixed(3)}/kWh
                    </p>
                    <p className={cn(
                      "text-xs font-medium",
                      isAboveBenchmark ? "text-success" : "text-destructive"
                    )}>
                      {isAboveBenchmark ? 'Above' : 'Below'} benchmark by {Math.abs(deviation).toFixed(1)}%
                    </p>
                  </div>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          );
        })}

        {/* Average Indicator */}
        <div className="pt-3 mt-3 border-t border-border">
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">Portfolio Average Yield</span>
            <span className="font-bold text-primary">₹{avgCommission.toFixed(3)}/kWh</span>
          </div>
        </div>
      </div>
    </Card>
  );
}
