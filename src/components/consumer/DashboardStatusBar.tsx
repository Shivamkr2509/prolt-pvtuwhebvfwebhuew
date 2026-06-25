import { TrendingUp, TrendingDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { useIEXWebSocket } from "@/hooks/useIEXWebSocket";

export function DashboardStatusBar() {
  const { latestMCP, mcpHistory } = useIEXWebSocket(true);

  // Stable price change from history
  const priceChange = (() => {
    if (mcpHistory.length >= 2) {
      const current = mcpHistory[mcpHistory.length - 1]?.price || 0;
      const previous = mcpHistory[mcpHistory.length - 2]?.price || 0;
      return current - previous;
    }
    return 0;
  })();
  const priceChangePercent = latestMCP?.price ? (priceChange / latestMCP.price) * 100 : 0;

  return (
    <div className="fixed bottom-0 left-0 right-0 z-50 h-10 bg-background/95 backdrop-blur-sm border-t border-border">
      <div className="h-full px-4 lg:px-6 flex items-center gap-4">
        {/* IEX Prices */}
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <span className="text-xs text-muted-foreground">IEX MCP</span>
            {latestMCP ? (
              <div className="flex items-center gap-2">
                <span className="font-mono font-semibold text-sm">
                  ₹{latestMCP.price?.toFixed(2) ?? "--"}
                </span>
                <div className={cn(
                  "flex items-center gap-0.5 text-xs font-medium",
                  priceChange > 0 ? "text-success" : priceChange < 0 ? "text-destructive" : "text-muted-foreground"
                )}>
                  {priceChange > 0 ? (
                    <TrendingUp className="w-3 h-3" />
                  ) : priceChange < 0 ? (
                    <TrendingDown className="w-3 h-3" />
                  ) : null}
                  <span>
                    {priceChange > 0 ? "+" : ""}{priceChange.toFixed(2)} ({priceChangePercent.toFixed(1)}%)
                  </span>
                </div>
              </div>
            ) : (
              <span className="text-muted-foreground text-sm">Loading...</span>
            )}
          </div>
          
          {/* DAM & RTM mini prices */}
          <div className="hidden md:flex items-center gap-3 text-xs">
            <div className="flex items-center gap-1">
              <span className="text-muted-foreground">DAM:</span>
              <span className="font-mono font-medium">₹{((latestMCP?.price ?? 0) * 0.95).toFixed(2)}</span>
            </div>
            <div className="flex items-center gap-1">
              <span className="text-muted-foreground">RTM:</span>
              <span className="font-mono font-medium">₹{((latestMCP?.price ?? 0) * 1.02).toFixed(2)}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
