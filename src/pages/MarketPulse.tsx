import { useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { useBiddingEngine } from "@/contexts/BiddingEngineContext";
import { generateMCPHistory } from "@/lib/biddingEngineMockData";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { ArrowLeft, Activity, Bot, User, Settings } from "lucide-react";
import { ProltLogo } from "@/components/ProltLogo";
import { ThemeToggle } from "@/components/ThemeToggle";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import { format } from "date-fns";

const userIcon: Record<string, React.ElementType> = {
  System: Settings,
  Trader: User,
  Customer: User,
  AI: Bot,
};

export default function MarketPulse() {
  const navigate = useNavigate();
  const { auditLog } = useBiddingEngine();
  const mcpData = useMemo(() => generateMCPHistory(), []);

  // Show only every 4th tick label
  const tickFormatter = (val: string, i: number) => (i % 8 === 0 ? val : "");

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b bg-card/95 backdrop-blur">
        <div className="flex items-center justify-between px-4 py-3 max-w-[1400px] mx-auto">
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="icon" onClick={() => navigate("/trader-dashboard")}>
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <ProltLogo />
            <span className="text-lg font-semibold hidden sm:inline flex items-center gap-2">
              <Activity className="h-5 w-5 text-secondary" /> Market Pulse
            </span>
          </div>
          <ThemeToggle />
        </div>
      </header>

      <main className="max-w-[1400px] mx-auto p-4 space-y-6">
        {/* MCP vs AI Chart */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Live MCP vs AI Predicted Price (₹/MWh)</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-[350px]">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={mcpData} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis
                    dataKey="time"
                    tick={{ fontSize: 11 }}
                    tickFormatter={tickFormatter}
                    stroke="hsl(var(--muted-foreground))"
                  />
                  <YAxis
                    tick={{ fontSize: 11 }}
                    stroke="hsl(var(--muted-foreground))"
                    tickFormatter={(v) => `₹${v}`}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "hsl(var(--card))",
                      border: "1px solid hsl(var(--border))",
                      borderRadius: "var(--radius)",
                      fontSize: 12,
                    }}
                    formatter={(value: number, name: string) => [
                      `₹${value.toFixed(2)}/MWh`,
                      name === "mcp" ? "Live MCP" : "AI Predicted",
                    ]}
                  />
                  <Legend
                    formatter={(value) => (value === "mcp" ? "Live MCP" : "AI Predicted")}
                  />
                  <Line
                    type="monotone"
                    dataKey="mcp"
                    stroke="hsl(var(--accent))"
                    strokeWidth={2}
                    dot={false}
                    activeDot={{ r: 4 }}
                  />
                  <Line
                    type="monotone"
                    dataKey="ai"
                    stroke="hsl(var(--secondary))"
                    strokeWidth={2}
                    dot={false}
                    strokeDasharray="5 3"
                    activeDot={{ r: 4 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Audit Log */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Audit Log</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <ScrollArea className="max-h-[350px]">
              <div className="divide-y">
                {auditLog.length === 0 ? (
                  <p className="text-center text-muted-foreground py-8 text-sm">
                    No audit entries yet.
                  </p>
                ) : (
                  auditLog.map((entry) => {
                    const Icon = userIcon[entry.user] || Settings;
                    return (
                      <div
                        key={entry.id}
                        className="flex items-center gap-3 px-4 py-2.5 text-sm"
                      >
                        <span className="font-mono text-xs text-muted-foreground w-[110px] shrink-0">
                          {format(new Date(entry.timestamp), "HH:mm:ss")}
                        </span>
                        <Icon className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                        <span className="flex-1">{entry.action}</span>
                        <Badge variant="outline" className="text-[10px]">
                          {entry.user}
                        </Badge>
                      </div>
                    );
                  })
                )}
              </div>
            </ScrollArea>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
