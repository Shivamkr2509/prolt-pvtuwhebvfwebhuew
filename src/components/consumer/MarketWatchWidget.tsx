import { useState, useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  TrendingUp,
  TrendingDown,
  Activity,
  ChevronRight,
  BarChart3,
  AlertTriangle,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useNavigate } from "react-router-dom";
import { MarketOverrideModal } from "./MarketOverrideModal";
import { useIEXWebSocket } from "@/hooks/useIEXWebSocket";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from "recharts";

// ── Winter TOD definitions ──
const TOD_SLOTS = [
  { key: "tod1", label: "Normal Morning", range: "05:00–11:00", startHr: 5, endHr: 11 },
  { key: "tod2", label: "Solar Peak", range: "11:00–17:00", startHr: 11, endHr: 17 },
  { key: "tod3", label: "Evening Peak", range: "17:00–23:00", startHr: 17, endHr: 23 },
  { key: "tod4", label: "Off-Peak Night", range: "23:00–05:00", startHr: 23, endHr: 5 },
] as const;

const TOD_COLORS: Record<string, string> = {
  tod1: "hsl(var(--primary))",
  tod2: "hsl(142 55% 40%)",
  tod3: "hsl(0 72% 51%)",
  tod4: "hsl(var(--muted-foreground))",
};

type MarketType = "DAM" | "GDAM" | "RTM";

interface TODPricing {
  discomRate: number;
  marketAvg: number;
  trend: "up" | "down" | "flat";
  sparkline: number[];
  hasConflict?: boolean;
  userBid?: { price: number; volume: number };
  aiStrategy?: { price: number; volume: number };
}

// Base DISCOM rates
const DISCOM_RATES: Record<string, number> = { tod1: 6.5, tod2: 6.5, tod3: 8.2, tod4: 5.0 };

// Generate sparkline (24 points for 24 hours)
function genSparkline(base: number): number[] {
  const pts: number[] = [];
  let v = base;
  for (let i = 0; i < 24; i++) {
    v += (Math.random() - 0.48) * 0.3;
    pts.push(+v.toFixed(2));
  }
  return pts;
}

// Fallback mock data
function getFallbackData(): Record<MarketType, Record<string, TODPricing>> {
  return {
    DAM: {
      tod1: { discomRate: 6.5, marketAvg: 4.5, trend: "down", sparkline: genSparkline(4.5) },
      tod2: { discomRate: 6.5, marketAvg: 5.2, trend: "up", sparkline: genSparkline(5.2), hasConflict: true, userBid: { price: 5.4, volume: 1.2 }, aiStrategy: { price: 4.9, volume: 1.5 } },
      tod3: { discomRate: 8.2, marketAvg: 7.8, trend: "up", sparkline: genSparkline(7.8) },
      tod4: { discomRate: 5.0, marketAvg: 3.1, trend: "down", sparkline: genSparkline(3.1) },
    },
    GDAM: {
      tod1: { discomRate: 6.5, marketAvg: 4.8, trend: "flat", sparkline: genSparkline(4.8) },
      tod2: { discomRate: 6.5, marketAvg: 5.5, trend: "up", sparkline: genSparkline(5.5) },
      tod3: { discomRate: 8.2, marketAvg: 7.2, trend: "down", sparkline: genSparkline(7.2) },
      tod4: { discomRate: 5.0, marketAvg: 3.4, trend: "flat", sparkline: genSparkline(3.4) },
    },
    RTM: {
      tod1: { discomRate: 6.5, marketAvg: 4.3, trend: "down", sparkline: genSparkline(4.3) },
      tod2: { discomRate: 6.5, marketAvg: 5.0, trend: "down", sparkline: genSparkline(5.0), hasConflict: true, userBid: { price: 5.3, volume: 0.8 }, aiStrategy: { price: 4.7, volume: 1.0 } },
      tod3: { discomRate: 8.2, marketAvg: 8.1, trend: "up", sparkline: genSparkline(8.1) },
      tod4: { discomRate: 5.0, marketAvg: 2.9, trend: "down", sparkline: genSparkline(2.9) },
    },
  };
}

function generate7DayTrend(basePrice: number): { day: string; price: number }[] {
  return ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((day) => ({
    day,
    price: +(basePrice + (Math.random() - 0.4) * 2).toFixed(2),
  }));
}

// Mini SVG sparkline component
function MiniSparkline({ data, className }: { data: number[]; className?: string }) {
  if (!data.length) return null;
  const min = Math.min(...data);
  const max = Math.max(...data);
  const range = max - min || 1;
  const w = 48;
  const h = 16;
  const points = data.map((v, i) => `${(i / (data.length - 1)) * w},${h - ((v - min) / range) * h}`).join(" ");
  const isUp = data[data.length - 1] >= data[0];

  return (
    <svg width={w} height={h} className={className} viewBox={`0 0 ${w} ${h}`}>
      <polyline
        points={points}
        fill="none"
        stroke={isUp ? "hsl(var(--destructive))" : "hsl(142 55% 40%)"}
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function MarketWatchWidget() {
  const navigate = useNavigate();
  const [activeMarket, setActiveMarket] = useState<MarketType>("DAM");
  const [expandedTod, setExpandedTod] = useState<string | null>(null);
  const [overrideSlot, setOverrideSlot] = useState<{ todKey: string; market: MarketType } | null>(null);

  // Live IEX data
  const { mcpHistory, latestMCP, isConnected } = useIEXWebSocket(true);

  // Build market data: merge live MCP into fallback
  const marketData = useMemo(() => {
    const fallback = getFallbackData();
    if (!latestMCP || mcpHistory.length < 2) return fallback;

    // Use live MCP price as RTM market avg for all TODs, derive DAM/GDAM with multipliers
    const livePrice = latestMCP.price;
    const multipliers: Record<MarketType, Record<string, number>> = {
      DAM: { tod1: 0.85, tod2: 1.0, tod3: 1.5, tod4: 0.6 },
      GDAM: { tod1: 0.9, tod2: 1.05, tod3: 1.35, tod4: 0.65 },
      RTM: { tod1: 0.82, tod2: 0.95, tod3: 1.55, tod4: 0.55 },
    };

    const histPrices = mcpHistory.map((p) => p.price);
    const recentSparkline = histPrices.slice(-24);

    for (const market of ["DAM", "GDAM", "RTM"] as MarketType[]) {
      for (const tod of TOD_SLOTS) {
        const avg = +(livePrice * multipliers[market][tod.key]).toFixed(2);
        const prev = fallback[market][tod.key];
        const prevAvg = prev.marketAvg;
        fallback[market][tod.key] = {
          ...prev,
          marketAvg: avg,
          trend: avg > prevAvg ? "up" : avg < prevAvg ? "down" : "flat",
          sparkline: recentSparkline.length >= 4 ? recentSparkline.map((p) => +(p * multipliers[market][tod.key]).toFixed(2)) : prev.sparkline,
        };
      }
    }
    return fallback;
  }, [latestMCP, mcpHistory]);

  const handleCardClick = (todKey: string) => {
    setExpandedTod(expandedTod === todKey ? null : todKey);
  };

  const handleConflictClick = (e: React.MouseEvent, todKey: string) => {
    e.stopPropagation();
    setOverrideSlot({ todKey, market: activeMarket });
  };

  const TrendIcon = ({ trend }: { trend: "up" | "down" | "flat" }) => {
    if (trend === "up") return <TrendingUp className="w-3 h-3 text-destructive" />;
    if (trend === "down") return <TrendingDown className="w-3 h-3 text-emerald-500" />;
    return <Activity className="w-3 h-3 text-muted-foreground" />;
  };

  return (
    <>
      <Card className="border-border/50 bg-card/80 backdrop-blur-sm shadow-sm">
        <CardHeader className="pb-2 px-4 pt-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-primary" />
              <span className="text-primary">Market Prices</span>
            </CardTitle>
            <div className="flex items-center gap-1.5">
              {isConnected && (
                <Badge variant="outline" className="text-[8px] px-1 py-0 border-emerald-500/50 text-emerald-500 gap-0.5">
                  <span className="w-1 h-1 rounded-full bg-emerald-500 animate-pulse" />
                  WS
                </Badge>
              )}
              {activeMarket === "RTM" && (
                <Badge variant="outline" className="text-[9px] px-1.5 py-0 border-emerald-500/50 text-emerald-500 gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  Live
                </Badge>
              )}
            </div>
          </div>
        </CardHeader>

        <CardContent className="px-3 pb-3">
          <Tabs value={activeMarket} onValueChange={(v) => { setActiveMarket(v as MarketType); setExpandedTod(null); }}>
            <TabsList className="w-full h-7 bg-muted/60 mb-2">
              <TabsTrigger value="DAM" className="text-[10px] h-5 flex-1 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">DAM</TabsTrigger>
              <TabsTrigger value="GDAM" className="text-[10px] h-5 flex-1 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">GDAM</TabsTrigger>
              <TabsTrigger value="RTM" className="text-[10px] h-5 flex-1 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">RTM</TabsTrigger>
            </TabsList>

            {(["DAM", "GDAM", "RTM"] as MarketType[]).map((market) => (
              <TabsContent key={market} value={market} className="mt-0">
                {/* Mobile: horizontal scroll strip */}
                <div className="flex lg:hidden gap-2 overflow-x-auto pb-2 snap-x snap-mandatory scrollbar-hide">
                  {TOD_SLOTS.map((tod) => {
                    const pricing = marketData[market][tod.key];
                    const savings = pricing.discomRate - pricing.marketAvg;
                    return (
                      <div
                        key={tod.key}
                        onClick={() => handleCardClick(tod.key)}
                        className={cn(
                          "snap-start shrink-0 w-[160px] rounded-md border p-2.5 cursor-pointer transition-all",
                          "bg-card border-border/40",
                          pricing.hasConflict && "border-amber-500/60",
                          expandedTod === tod.key && "border-primary/50"
                        )}
                        style={{ borderLeftWidth: 3, borderLeftColor: TOD_COLORS[tod.key] }}
                      >
                        <div className="flex items-center justify-between mb-1">
                          <p className="text-[10px] font-semibold text-foreground truncate">{tod.key.toUpperCase()}</p>
                          <div className="flex items-center gap-1">
                            {pricing.hasConflict && <AlertTriangle className="w-3 h-3 text-amber-500" />}
                            <TrendIcon trend={pricing.trend} />
                          </div>
                        </div>
                        <p className="text-[8px] text-muted-foreground font-mono mb-1">{tod.range}</p>
                        <div className="flex items-center justify-between">
                          <p className="text-xs font-bold text-primary font-mono tabular-nums">₹{pricing.marketAvg.toFixed(2)}</p>
                          <MiniSparkline data={pricing.sparkline} />
                        </div>
                        {savings > 0 && (
                          <Badge variant="secondary" className="text-[7px] px-1 py-0 mt-1 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-0">
                            Save ₹{savings.toFixed(2)}
                          </Badge>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Desktop: vertical stack */}
                <div className="hidden lg:flex flex-col gap-1.5">
                  {TOD_SLOTS.map((tod) => {
                    const pricing = marketData[market][tod.key];
                    const savings = pricing.discomRate - pricing.marketAvg;
                    const savingsPercent = ((savings / pricing.discomRate) * 100).toFixed(0);
                    const isExpanded = expandedTod === tod.key;

                    return (
                      <div key={tod.key}>
                        <div
                          onClick={() => handleCardClick(tod.key)}
                          className={cn(
                            "rounded-md border p-2.5 cursor-pointer transition-all hover:shadow-sm",
                            "bg-card border-border/40",
                            pricing.hasConflict && "border-amber-500/60 shadow-[0_0_8px_-2px_hsl(var(--warning)/0.3)]",
                            isExpanded && "border-primary/50"
                          )}
                          style={{ borderLeftWidth: 3, borderLeftColor: TOD_COLORS[tod.key] }}
                        >
                          <div className="flex items-center justify-between mb-1.5">
                            <p className="text-[10px] font-semibold text-foreground">{tod.key.toUpperCase()} {tod.label}</p>
                            <div className="flex items-center gap-1">
                              {pricing.hasConflict && (
                                <button
                                  onClick={(e) => handleConflictClick(e, tod.key)}
                                  className="flex items-center gap-0.5 text-[8px] font-medium text-amber-600 dark:text-amber-400 hover:text-amber-700 dark:hover:text-amber-300 transition-colors"
                                >
                                  <AlertTriangle className="w-3 h-3" />
                                  <span>Alert</span>
                                </button>
                              )}
                              <TrendIcon trend={pricing.trend} />
                            </div>
                          </div>
                          <p className="text-[9px] text-muted-foreground mb-1.5 font-mono">{tod.range}</p>

                          <div className="flex items-center justify-between gap-2">
                            <div className="flex-1">
                              <p className="text-[8px] text-muted-foreground uppercase tracking-wide">DISCOM</p>
                              <p className="text-xs font-bold text-foreground font-mono tabular-nums">₹{pricing.discomRate.toFixed(2)}</p>
                            </div>
                            <div className="text-[8px] text-muted-foreground">vs</div>
                            <div className="flex-1 text-right">
                              <p className="text-[8px] text-muted-foreground uppercase tracking-wide">{market} Avg</p>
                              <div className="flex items-center justify-end gap-1.5">
                                <p className="text-xs font-bold text-primary font-mono tabular-nums">₹{pricing.marketAvg.toFixed(2)}</p>
                                <MiniSparkline data={pricing.sparkline} />
                              </div>
                            </div>
                          </div>

                          {savings > 0 && (
                            <div className="mt-1.5 flex items-center gap-1">
                              <Badge variant="secondary" className="text-[8px] px-1 py-0 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-0">
                                Save {savingsPercent}%
                              </Badge>
                              <span className="text-[8px] text-muted-foreground font-mono">₹{savings.toFixed(2)}/unit</span>
                            </div>
                          )}

                          <div className="flex justify-center mt-1">
                            <ChevronRight className={cn("w-3 h-3 text-muted-foreground/40 transition-transform", isExpanded && "rotate-90")} />
                          </div>
                        </div>

                        {isExpanded && (
                          <div className="mt-1 rounded-md border border-border/40 bg-muted/30 p-2.5">
                            <p className="text-[9px] font-semibold text-foreground mb-2">7-Day Price Trend — {tod.key.toUpperCase()}</p>
                            <div className="h-[100px]">
                              <ResponsiveContainer width="100%" height="100%">
                                <LineChart data={generate7DayTrend(pricing.marketAvg)}>
                                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                                  <XAxis dataKey="day" tick={{ fontSize: 9 }} stroke="hsl(var(--muted-foreground))" />
                                  <YAxis tick={{ fontSize: 9 }} stroke="hsl(var(--muted-foreground))" width={30} domain={["auto", "auto"]} />
                                  <Tooltip
                                    contentStyle={{ fontSize: 10, backgroundColor: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 6 }}
                                    formatter={(val: number) => [`₹${val.toFixed(2)}`, "Price"]}
                                  />
                                  <Line type="monotone" dataKey="price" stroke="hsl(var(--primary))" strokeWidth={1.5} dot={{ r: 2 }} activeDot={{ r: 3 }} />
                                </LineChart>
                              </ResponsiveContainer>
                            </div>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="w-full mt-1 text-[9px] h-6 text-primary hover:text-primary hover:bg-primary/5"
                              onClick={(e) => { e.stopPropagation(); navigate("/market-intelligence"); }}
                            >
                              View Full Analysis →
                            </Button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </TabsContent>
            ))}
          </Tabs>

          <div className="mt-2 pt-2 border-t border-border/30">
            <Button
              variant="ghost"
              size="sm"
              className="w-full text-[10px] h-7 text-primary hover:text-primary hover:bg-primary/5 gap-1"
              onClick={() => navigate("/market-intelligence")}
            >
              <BarChart3 className="w-3 h-3" />
              Market Analysis & Bidding Strategy
              <ChevronRight className="w-3 h-3 ml-auto" />
            </Button>
          </div>
        </CardContent>
      </Card>

      {overrideSlot && (
        <MarketOverrideModal
          open={!!overrideSlot}
          onOpenChange={(open) => !open && setOverrideSlot(null)}
          todKey={overrideSlot.todKey}
          marketType={overrideSlot.market}
          todSlot={TOD_SLOTS.find((t) => t.key === overrideSlot.todKey)!}
          pricing={marketData[overrideSlot.market][overrideSlot.todKey]}
        />
      )}
    </>
  );
}
