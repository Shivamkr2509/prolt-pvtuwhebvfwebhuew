import { useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { MOCK_TODAY_TRADES } from "@/lib/salesMockData";
import { format } from "date-fns";
import { Activity, Zap } from "lucide-react";

const TodaysTrades = () => {
  const totalVolume = useMemo(() => MOCK_TODAY_TRADES.reduce((s, t) => s + t.tradeVolumeMWh, 0), []);
  const totalSavings = useMemo(() => MOCK_TODAY_TRADES.reduce((s, t) => s + t.savingsLakh, 0), []);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-3">
          <h1 className="text-2xl font-bold text-foreground">Today's Trades</h1>
          <Badge variant="outline" className="text-xs gap-1.5 px-2.5 py-1">
            {format(new Date(), "dd MMM yyyy")}
          </Badge>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
        <Card><CardContent className="p-4 text-center">
          <div className="text-xs text-muted-foreground mb-1">Total Trades</div>
          <div className="text-2xl font-bold tabular-nums">{MOCK_TODAY_TRADES.length}</div>
        </CardContent></Card>
        <Card><CardContent className="p-4 text-center">
          <div className="text-xs text-muted-foreground mb-1">Volume Traded</div>
          <div className="text-2xl font-bold tabular-nums">{totalVolume} MWh</div>
        </CardContent></Card>
        <Card><CardContent className="p-4 text-center">
          <div className="text-xs text-muted-foreground mb-1">Savings Generated</div>
          <div className="text-2xl font-bold tabular-nums text-emerald-500">₹{totalSavings.toFixed(1)}L</div>
        </CardContent></Card>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-medium flex items-center gap-2">
            <Activity className="w-4 h-4 text-secondary" /> Live Trade Activity
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/30">
                  <th className="text-left px-3 py-2.5 font-medium text-muted-foreground">Customer Name</th>
                  <th className="text-right px-3 py-2.5 font-medium text-muted-foreground">Trade Volume (MWh)</th>
                  <th className="text-right px-3 py-2.5 font-medium text-muted-foreground">Savings (₹L)</th>
                  <th className="text-left px-3 py-2.5 font-medium text-muted-foreground">Market Type</th>
                  <th className="text-left px-3 py-2.5 font-medium text-muted-foreground">Timestamp</th>
                </tr>
              </thead>
              <tbody>
                {MOCK_TODAY_TRADES.map((trade) => (
                  <tr key={trade.id} className="border-b border-border/50 hover:bg-muted/20 transition-colors">
                    <td className="px-3 py-2.5 font-medium text-foreground">{trade.customerName}</td>
                    <td className="px-3 py-2.5 text-right tabular-nums font-bold text-foreground">{trade.tradeVolumeMWh}</td>
                    <td className="px-3 py-2.5 text-right tabular-nums text-emerald-500">₹{trade.savingsLakh.toFixed(1)}L</td>
                    <td className="px-3 py-2.5">
                      <Badge variant="outline" className="text-xs">{trade.marketType}</Badge>
                    </td>
                    <td className="px-3 py-2.5 text-muted-foreground tabular-nums text-xs">
                      {format(new Date(trade.timestamp), "h:mm a")}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default TodaysTrades;
