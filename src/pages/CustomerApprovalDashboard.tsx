import { useRef, useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { useBiddingEngine } from "@/contexts/BiddingEngineContext";
import type { SlotDay } from "@/components/trader/types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  ArrowLeft,
  CheckCircle,
  ShieldCheck,
  AlertTriangle,
  PenLine,
  RotateCcw,
  Download,
  Info,
  TrendingUp,
  Zap,
} from "lucide-react";
import { ProltLogo } from "@/components/ProltLogo";
import { ThemeToggle } from "@/components/ThemeToggle";
import { EditableSlotRow } from "@/components/consumer/EditableSlotRow";
import { cn } from "@/lib/utils";

const PENALTY_RATE_PER_MWH = 150;
const PROJECTED_SAVINGS = 12400;

export default function CustomerApprovalDashboard() {
  const navigate = useNavigate();
  const { slots, allSlots, customerApproved, approveCustomer, updateSlot, revertToAI, unit, setUnit } =
    useBiddingEngine();
  const gridRef = useRef<HTMLDivElement>(null);
  const [showApprovalConfirm, setShowApprovalConfirm] = useState(false);
  const [activeDay, setActiveDay] = useState<SlotDay>("today");

  const multiplier = unit === "kW" ? 1000 : 1;
  const unitLabel = unit;

  // ── Date helpers ─────────────────────────────────────────────────────────
  const now = new Date();
  const todayDate = new Date(now);
  const yesterdayDate = new Date(now); yesterdayDate.setDate(now.getDate() - 1);
  const tomorrowDate = new Date(now); tomorrowDate.setDate(now.getDate() + 1);

  const fmtDate = (d: Date) =>
    d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });

  // ── CORRECT MARKET LOGIC ──────────────────────────────────────────────────
  // Yesterday → Historical view of 2 days ago delivery
  // Today     → RTM procurement for TODAY's delivery
  //             (DAM was placed YESTERDAY; buy remaining unmet demand today via RTM)
  // Tomorrow  → DAM bidding for TOMORROW's delivery
  //             (place bids today before 10:30 AM cutoff)
  const deliveryDateLabel: Record<SlotDay, string> = {
    yesterday: fmtDate(yesterdayDate),
    today: fmtDate(todayDate),       // RTM delivery = today
    tomorrow: fmtDate(tomorrowDate), // DAM delivery = tomorrow
  };

  const deliveryDateSubLabel: Record<SlotDay, string> = {
    yesterday: "Historical",
    today: "Today's delivery (RTM)",
    tomorrow: "Tomorrow's delivery (DAM)",
  };

  const marketTypeLabel: Record<SlotDay, string> = {
    yesterday: "Historical",
    today: "RTM",
    tomorrow: "DAM",
  };

  // RTM gate: current slot index + 16 (minimum 4-hr lead time for RTM)
  // Applied on the TODAY tab (RTM procurement)
  const rtmEarliestSlot = Math.floor((now.getHours() * 60 + now.getMinutes()) / 15) + 16;

  // Block-sync wrapper: editing any slot on the TODAY (RTM) tab also updates its
  // 2-slot block partner (slot i ↔ slot i^1, i.e. even↔odd within each 30-min block)
  const updateSlotWithBlockSync = (
    day: SlotDay,
    index: number,
    field: "proposed_bid_vol" | "proposed_bid_price",
    value: number
  ) => {
    updateSlot(day, index, field, value);
    if (day === "today") {
      const partner = index % 2 === 0 ? index + 1 : index - 1;
      updateSlot(day, partner, field, value);
    }
  };

  // Active tab slots for sidebar stats
  const activeSidebarSlots = slots[activeDay];

  const totalBidVol = +(activeSidebarSlots.reduce((s, sl) => s + sl.proposed_bid_vol, 0) * multiplier).toFixed(
    unit === "kW" ? 0 : 1
  );
  const avgPrice = (
    activeSidebarSlots.reduce((s, sl) => s + sl.proposed_bid_price, 0) / activeSidebarSlots.length
  ).toFixed(2);
  const totalEnergy = (activeSidebarSlots.reduce((s, sl) => s + sl.load_forecast_mw * 0.25, 0)).toFixed(1); // MWh
  const estimatedCost = Math.round(
    activeSidebarSlots.reduce((s, sl) => s + sl.proposed_bid_price * sl.proposed_bid_vol * 0.25, 0)
  );

  // ── Time-gating for TOMORROW (DAM) tab ───────────────────────────────────
  const currentHour = now.getHours() + now.getMinutes() / 60;
  const marketPhase =
    currentHour < 10.5
      ? "pre-market"
      : currentHour < 14
      ? "market-closed"
      : "post-results";

  // Header badge references Tomorrow's DAM market phase
  const marketPhaseLabel =
    marketPhase === "pre-market"
      ? `DAM Open · ${fmtDate(tomorrowDate)} Delivery`
      : marketPhase === "market-closed"
      ? "DAM Closed · Awaiting Results"
      : `DAM Results In · RTM Window Open`;

  const marketPhaseBadgeClass =
    marketPhase === "pre-market"
      ? "border-secondary/60 text-secondary bg-secondary/10"
      : marketPhase === "market-closed"
      ? "border-amber-500/60 text-amber-600 bg-amber-500/10"
      : "border-accent/60 text-accent bg-accent/10";

  // Manual overrides (today RTM tab — for penalty calc)
  const todaySlots = slots.today;
  const manualOverrides = todaySlots.filter((s) => s.is_manual_override);
  const manualCount = manualOverrides.length;
  const aggregatePenalty = manualOverrides.reduce((sum, s) => {
    const dev = s.proposed_bid_price - s.ai_price_forecast;
    if (dev < 0) {
      return sum + Math.round((Math.abs(dev) * s.proposed_bid_vol * PENALTY_RATE_PER_MWH) / 100);
    }
    return sum;
  }, 0);

  // RTM slot counts for today tab (using today's RTM delivery day data)
  const executedCount = todaySlots.filter((s) => s.status === "Executed" || s.status === "Confirmed").length;
  const partiallyExcludedCount = todaySlots.filter((s) => s.status === "Partially Excluded" || s.status === "Partially Cleared").length;
  const excludedCount = todaySlots.filter((s) => s.status === "Excluded" || s.status === "RTM Eligible" || s.status === "Not Cleared").length;
  const rtmCount = excludedCount + partiallyExcludedCount;
  const confirmedCount = executedCount;
  // Tomorrow DAM slot counts (for sidebar when Tomorrow tab is active)
  const tomorrowSlots = slots.tomorrow;
  const tmrExecutedCount = tomorrowSlots.filter((s) => s.status === "Executed" || s.status === "Confirmed").length;
  const tmrPartialCount = tomorrowSlots.filter((s) => s.status === "Partially Excluded" || s.status === "Partially Cleared").length;
  const tmrExcludedCount = tomorrowSlots.filter((s) => s.status === "Excluded" || s.status === "RTM Eligible" || s.status === "Not Cleared").length;

  const handleRevertAll = () => {
    manualOverrides.forEach((s) => revertToAI("today", s.index));
  };

  const handleAuthorize = () => {
    if (manualCount > 0 && aggregatePenalty > 0) {
      setShowApprovalConfirm(true);
    } else {
      approveCustomer();
    }
  };

  const handleDownloadCSV = () => {
    const headers = [
      "Day,Slot,Time,Load (MW),Prolt Price (₹/MWh),Bid Units (MW),Bid Price (₹/MWh),Cleared Bid Units (MW),Cleared Price (₹/MWh),Market Type,Status",
    ];
    const rows = allSlots.map(
      (s) =>
        `${s.day},${s.index},${s.time_window},${s.load_forecast_mw},${s.ai_price_forecast},${s.proposed_bid_vol},${s.proposed_bid_price},${s.cleared_bid_units ?? ""},${s.cleared_price ?? ""},${s.market_type ?? "DAM"},${s.is_manual_override ? "Manual" : s.status}`
    );
    const csv = [...headers, ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `bid-schedule-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b bg-card/95 backdrop-blur">
        <div className="flex items-center justify-between px-4 py-3 max-w-[1500px] mx-auto">
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="icon" onClick={() => navigate("/consumer-home")}>
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <ProltLogo />
            <span className="text-lg font-semibold hidden sm:inline">Daily Bid Approval</span>
            <Badge className={cn("text-xs border hidden sm:inline-flex", marketPhaseBadgeClass)}>
              {marketPhaseLabel}
            </Badge>
          </div>
          <ThemeToggle />
        </div>
      </header>

      <main className="max-w-[1500px] mx-auto p-4">
        {/* Two-column layout: 72% left / 28% right */}
        <div className="flex gap-4 items-start">

          {/* ── LEFT COLUMN: 96-slot table ── */}
          <div className="flex-1 min-w-0 space-y-3" ref={gridRef}>

            {/* Manual override alert bar */}
            {manualCount > 0 && (
              <Alert
                variant={aggregatePenalty > 0 ? "destructive" : "default"}
                className="flex items-center gap-4 py-2"
              >
                <div className="flex items-center gap-6 w-full flex-wrap">
                  <div className="flex items-center gap-2">
                    <PenLine className="h-4 w-4" />
                    <span className="text-sm font-medium">
                      {manualCount} manual override{manualCount > 1 ? "s" : ""} on today's schedule
                    </span>
                  </div>
                  {aggregatePenalty > 0 && (
                    <div className="flex items-center gap-2">
                      <AlertTriangle className="h-4 w-4" />
                      <AlertDescription className="text-sm">
                        Aggregate projected penalty:{" "}
                        <span className="font-bold font-mono">
                          ₹{aggregatePenalty.toLocaleString("en-IN")}
                        </span>
                      </AlertDescription>
                    </div>
                  )}
                  {!customerApproved && (
                    <Button
                      variant="outline"
                      size="sm"
                      className="ml-auto gap-1.5"
                      onClick={handleRevertAll}
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      Revert All to Prolt
                    </Button>
                  )}
                </div>
              </Alert>
            )}

            {/* Energy Bid Schedule Grid */}
            <Card>
              <CardHeader className="py-2 px-4">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <CardTitle className="text-base flex items-center gap-2">
                    Energy Bid Schedule
                    {customerApproved && (
                      <Badge variant="secondary" className="text-xs ml-1">
                        Locked
                      </Badge>
                    )}
                  </CardTitle>
                  <div className="flex items-center gap-2">
                    {/* MW / kW toggle */}
                    <ToggleGroup
                      type="single"
                      value={unit}
                      onValueChange={(v) => v && setUnit(v as "MW" | "kW")}
                      size="sm"
                      className="border rounded-md"
                    >
                      <ToggleGroupItem value="MW" className="text-xs h-7 px-2.5">
                        MW
                      </ToggleGroupItem>
                      <ToggleGroupItem value="kW" className="text-xs h-7 px-2.5">
                        kW
                      </ToggleGroupItem>
                    </ToggleGroup>
                    <Button variant="outline" size="sm" className="gap-1.5" onClick={handleDownloadCSV}>
                      <Download className="h-3.5 w-3.5" />
                      CSV
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="p-0">
                {/* Day tabs */}
                <Tabs
                  value={activeDay}
                  onValueChange={(v) => setActiveDay(v as SlotDay)}
                  className="w-full"
                >
                  <div className="px-4 pt-1 pb-0 border-b">
                    <TabsList className="h-8 bg-transparent p-0 gap-0">
                      <TabsTrigger
                        value="yesterday"
                        className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent h-8 text-xs px-4"
                      >
                        Yesterday
                        <Badge className="ml-1.5 text-[10px] border-muted text-muted-foreground bg-muted/40 border h-4 px-1">
                          Read-only
                        </Badge>
                      </TabsTrigger>
                      <TabsTrigger
                        value="today"
                        className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent h-8 text-xs px-4"
                      >
                       Today
                        {/* Today = RTM procurement for today's delivery */}
                        <Badge className="ml-1.5 text-[10px] border h-4 px-1 border-accent/60 text-accent bg-accent/10">
                          RTM
                        </Badge>
                      </TabsTrigger>
                      <TabsTrigger
                        value="tomorrow"
                        className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent h-8 text-xs px-4"
                      >
                        Tomorrow
                        {/* Tomorrow = DAM bidding for tomorrow's delivery */}
                        <Badge className={cn("ml-1.5 text-[10px] border h-4 px-1", marketPhaseBadgeClass)}>
                          {marketPhase === "pre-market"
                            ? "Draft"
                            : marketPhase === "market-closed"
                            ? "Frozen"
                            : "Results In"}
                        </Badge>
                      </TabsTrigger>
                    </TabsList>
                  </div>

                  {(["yesterday", "today", "tomorrow"] as SlotDay[]).map((day) => (
                    <TabsContent key={day} value={day} className="mt-0">
                      {/* ── Info strips per tab × market phase ── */}
                      {day === "yesterday" && (
                        <div className="px-4 py-1.5 text-xs text-muted-foreground bg-muted/20 border-b flex items-center gap-2">
                          <Info className="h-3.5 w-3.5 shrink-0" />
                          Historical reference — read-only. Final DAM/RTM execution results for {fmtDate(yesterdayDate)}.
                        </div>
                      )}
                      {/* TODAY = RTM procurement for TODAY's delivery
                          DAM bids for today were placed yesterday. Buy remaining unmet demand via RTM. */}
                      {day === "today" && (
                        <div className="px-4 py-1.5 text-xs text-accent bg-accent/10 border-b flex items-center gap-2 flex-wrap">
                          <Zap className="h-3.5 w-3.5 shrink-0" />
                          <span>
                            RTM bidding is executed in 30-min delivery blocks (2 slots) ·{" "}
                            Bids must be placed at least{" "}
                            <span className="font-semibold">4 hours before the delivery block</span> ·
                            Editing one slot automatically applies the bid to the entire block
                            {(partiallyExcludedCount + excludedCount) > 0 && (
                              <> · <span className="font-semibold">{partiallyExcludedCount + excludedCount} blocks open for RTM</span></>
                            )}
                          </span>
                        </div>
                      )}
                      {/* TOMORROW = DAM bidding for TOMORROW's delivery */}
                      {day === "tomorrow" && marketPhase === "pre-market" && (
                        <div className="px-4 py-1.5 text-xs text-secondary bg-secondary/5 border-b flex items-center gap-2">
                          <PenLine className="h-3.5 w-3.5 shrink-0" />
                          DAM Bidding Open — Submit bids for{" "}
                          <span className="font-semibold">{fmtDate(tomorrowDate)}</span> delivery before 10:30 AM.
                        </div>
                      )}
                      {day === "tomorrow" && marketPhase === "market-closed" && (
                        <div className="px-4 py-1.5 text-xs text-amber-600 bg-amber-500/10 border-b flex items-center gap-2 flex-wrap">
                          <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                          DAM market closed (10:30 AM – 2:00 PM). Results expected at 2:00 PM.
                          Any uncleared demand can be procured in RTM on the delivery day (
                          <span className="font-semibold">{fmtDate(tomorrowDate)}</span>).
                        </div>
                      )}
                      {day === "tomorrow" && marketPhase === "post-results" && (
                        <div className="px-4 py-1.5 text-xs text-accent bg-accent/10 border-b flex items-center gap-2 flex-wrap">
                          <Info className="h-3.5 w-3.5 shrink-0" />
                          DAM Results In for{" "}
                          <span className="font-semibold">{fmtDate(tomorrowDate)}</span> delivery —{" "}
                          {tmrExecutedCount} executed, {tmrPartialCount} partial, {tmrExcludedCount} excluded.
                          Uncleared demand will move to RTM on the delivery day.
                        </div>
                      )}

                      {/* Dual-axis scroll per table-design pattern */}
                      <div className="overflow-x-auto">
                        <div className="max-h-[calc(100vh-240px)] overflow-y-auto scrollbar-thin scrollbar-thumb-muted-foreground/20 scrollbar-track-transparent">
                          <Table>
                            <TableHeader className="sticky top-0 z-10 bg-card shadow-[0_1px_0_0_hsl(var(--border))]">
                              <TableRow>
                                <TableHead className="w-10 text-center">#</TableHead>
                                <TableHead className="w-12 text-center whitespace-nowrap">Block</TableHead>
                                <TableHead className="whitespace-nowrap min-w-[108px]">Delivery Period</TableHead>
                                <TableHead className="text-right whitespace-nowrap">Load ({unitLabel})</TableHead>
                                <TableHead className="text-right whitespace-nowrap">Prolt Price (₹/MWh)</TableHead>
                                <TableHead className="text-center whitespace-nowrap">Source</TableHead>
                                <TableHead className="text-right whitespace-nowrap">Traded Qty ({unitLabel})</TableHead>
                                <TableHead className="text-right whitespace-nowrap">Bid Price (₹/MWh)</TableHead>
                                <TableHead className="text-right text-muted-foreground whitespace-nowrap">
                                  Cleared Qty ({unitLabel})
                                </TableHead>
                                <TableHead className="text-right text-muted-foreground whitespace-nowrap">
                                  Cleared Price
                                </TableHead>
                                <TableHead className="text-center whitespace-nowrap">Status</TableHead>
                                <TableHead className="w-10 text-center">Revert</TableHead>
                              </TableRow>
                            </TableHeader>
                            <TableBody>
                              {slots[day].map((slot) => (
                                <EditableSlotRow
                                  key={`${day}-${slot.index}`}
                                  slot={slot}
                                  day={day}
                                  unit={unit}
                                  onUpdateSlot={updateSlotWithBlockSync}
                                  onRevertToAI={revertToAI}
                                   isLocked={
                                    customerApproved ||
                                    day === "yesterday" ||
                                    // Tomorrow (DAM) is locked during 10:30–2PM market-closed phase
                                    (day === "tomorrow" && marketPhase === "market-closed")
                                  }
                                   // RTM gate applies to TODAY tab (4-hr minimum lead time)
                                   rtmEarliestSlot={day === "today" ? rtmEarliestSlot : undefined}
                                   // Block ID for RTM tab only (B1–B48); undefined on other tabs
                                   blockId={day === "today" ? Math.floor(slot.index / 2) + 1 : undefined}
                                />
                              ))}
                            </TableBody>
                          </Table>
                        </div>
                      </div>
                    </TabsContent>
                  ))}
                </Tabs>
              </CardContent>
            </Card>
          </div>

          {/* ── RIGHT COLUMN: sticky sidebar ── */}
          <div className="w-[300px] xl:w-[320px] shrink-0 sticky top-[65px] max-h-[calc(100vh-80px)] overflow-y-auto space-y-3">

            {/* Request Summary Card */}
            <Card>
              <CardHeader className="pb-2 pt-4">
                <CardTitle className="text-sm flex items-center gap-2">
                  <TrendingUp className="h-4 w-4 text-secondary" />
                  Request Summary
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 pb-4">
                {/* Primary fields — delivery date and market type change per active tab */}
                <div className="grid grid-cols-2 gap-x-3 gap-y-2.5 text-sm">
                  <div>
                    <p className="text-muted-foreground text-[11px] leading-tight">Market Type</p>
                    <p className="font-semibold text-sm">{marketTypeLabel[activeDay]}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground text-[11px] leading-tight">Delivery Date</p>
                    <p className="font-semibold text-sm font-mono leading-tight">
                      {deliveryDateLabel[activeDay]}
                    </p>
                    <p className="text-muted-foreground text-[10px] mt-0.5">
                      {deliveryDateSubLabel[activeDay]}
                    </p>
                  </div>
                  <div>
                    <p className="text-muted-foreground text-[11px] leading-tight">Duration</p>
                    <p className="font-semibold text-sm">1 Day</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground text-[11px] leading-tight">Total Load</p>
                    <p className="font-semibold text-sm font-mono">
                      {totalBidVol} {unitLabel}
                    </p>
                  </div>
                  <div>
                    <p className="text-muted-foreground text-[11px] leading-tight">Total Energy</p>
                    <p className="font-semibold text-sm font-mono">{totalEnergy} MWh</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground text-[11px] leading-tight">Est. Energy Cost</p>
                    <p className="font-semibold text-sm font-mono">₹{estimatedCost.toLocaleString("en-IN")}</p>
                  </div>
                </div>

                {/* Projected Savings highlight */}
                <div className="rounded-lg border border-secondary/30 bg-secondary/5 px-3 py-2.5 flex items-center justify-between">
                  <div>
                    <p className="text-[10px] text-muted-foreground font-medium uppercase tracking-wide">
                      Projected Savings
                    </p>
                    <p className="text-lg font-bold font-mono text-secondary leading-tight">
                      ₹{PROJECTED_SAVINGS.toLocaleString("en-IN")}
                      <span className="text-xs font-normal text-muted-foreground ml-1">Today</span>
                    </p>
                  </div>
                  <TrendingUp className="h-7 w-7 text-secondary/40" />
                </div>

                {/* Supporting metrics */}
                <div className="flex items-center gap-2 text-sm">
                  <div className="text-center flex-1 border rounded-md py-1.5">
                    <p className="text-muted-foreground text-[10px]">Total Bid Vol</p>
                    <p className="font-semibold font-mono text-xs">
                      {totalBidVol} {unitLabel}
                    </p>
                  </div>
                  <div className="text-center flex-1 border rounded-md py-1.5">
                    <p className="text-muted-foreground text-[10px]">Avg Bid Price</p>
                    <p className="font-semibold font-mono text-xs">₹{avgPrice}/MWh</p>
                  </div>
                </div>

                {/* RTM slot counts — Today tab (RTM delivery day) */}
                {activeDay === "today" && (confirmedCount > 0 || rtmCount > 0) && (
                  <div className="flex gap-1.5 flex-wrap text-xs">
                    {confirmedCount > 0 && (
                      <Badge className="border-secondary/60 text-secondary bg-secondary/10 border text-[10px]">
                        {confirmedCount} Executed
                      </Badge>
                    )}
                    {partiallyExcludedCount > 0 && (
                      <Badge className="border-orange-500/60 text-orange-600 bg-orange-500/10 border text-[10px]">
                        {partiallyExcludedCount} Partial
                      </Badge>
                    )}
                    {excludedCount > 0 && (
                      <Badge className="border-destructive/60 text-destructive bg-destructive/10 border text-[10px]">
                        {excludedCount} Excl.
                      </Badge>
                    )}
                  </div>
                )}

                {/* RTM gate info — Today tab only */}
                {activeDay === "today" && (
                  <div className="rounded-lg border border-accent/20 bg-accent/5 px-3 py-2 text-xs space-y-1">
                    <p className="font-medium text-accent flex items-center gap-1">
                      <Zap className="h-3 w-3" /> RTM Procurement Window
                    </p>
                    <p className="text-muted-foreground">
                      Delivery date:{" "}
                      <span className="font-semibold text-foreground">{deliveryDateLabel.today}</span>
                    </p>
                    <p className="text-muted-foreground">
                      Earliest RTM block: B{Math.floor(rtmEarliestSlot / 2) + 1} ({Math.floor(rtmEarliestSlot / 4).toString().padStart(2, "0")}:{((rtmEarliestSlot % 4) * 15).toString().padStart(2, "0")})
                    </p>
                    <p className="text-muted-foreground">Min lead time: 16 slots (4 hrs)</p>
                  </div>
                )}

                {/* DAM slot counts — Tomorrow tab post-results */}
                {activeDay === "tomorrow" && marketPhase === "post-results" && (tmrExecutedCount > 0 || tmrPartialCount > 0 || tmrExcludedCount > 0) && (
                  <div className="flex gap-1.5 flex-wrap text-xs">
                    {tmrExecutedCount > 0 && (
                      <Badge className="border-secondary/60 text-secondary bg-secondary/10 border text-[10px]">
                        {tmrExecutedCount} Executed
                      </Badge>
                    )}
                    {tmrPartialCount > 0 && (
                      <Badge className="border-orange-500/60 text-orange-600 bg-orange-500/10 border text-[10px]">
                        {tmrPartialCount} Partial
                      </Badge>
                    )}
                    {tmrExcludedCount > 0 && (
                      <Badge className="border-destructive/60 text-destructive bg-destructive/10 border text-[10px]">
                        {tmrExcludedCount} Excl.
                      </Badge>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Authorization Card */}
            <Card>
              <CardContent className="pt-4 pb-4 space-y-3">
                {customerApproved ? (
                  <div className="text-center space-y-2.5 py-2">
                    <CheckCircle className="h-10 w-10 text-secondary mx-auto" />
                    <Badge variant="default" className="text-xs gap-1">
                      <ShieldCheck className="h-3 w-3" /> Authorized
                    </Badge>
                    <p className="text-muted-foreground text-xs leading-relaxed">
                      You have authorized execution of the 96-slot optimized DAM bid for{" "}
                      {deliveryDateLabel.tomorrow} delivery.
                    </p>
                  </div>
                ) : activeDay === "yesterday" ? (
                  <div className="text-center py-4 space-y-1.5">
                    <Info className="h-8 w-8 text-muted-foreground/40 mx-auto" />
                    <p className="text-muted-foreground text-xs">
                      Historical data — authorization is not applicable for past schedules.
                    </p>
                  </div>
                ) : activeDay === "today" ? (
                  /* TODAY = RTM procurement — no global auth button; block-level edits */
                  <div className="rounded-lg border border-accent/20 bg-accent/5 p-3">
                    <div className="flex items-start gap-2">
                      <Zap className="h-4 w-4 text-accent mt-0.5 shrink-0" />
                      <p className="text-xs leading-relaxed text-foreground">
                        DAM bids for{" "}
                        <span className="font-bold text-accent">{deliveryDateLabel.today}</span>{" "}
                        delivery were placed yesterday. Edit delivery blocks above to set RTM bid
                        quantities for remaining unmet demand. Editing one slot auto-syncs both
                        slots in the block. Each block is authorized on save within the{" "}
                        <span className="font-semibold">4-hour gate window</span>.
                      </p>
                    </div>
                  </div>
                ) : (
                  /* TOMORROW = DAM bidding — global authorize button */
                  <>
                    <div className="rounded-lg border border-secondary/20 bg-secondary/5 p-3">
                      <div className="flex items-start gap-2">
                        <Zap className="h-4 w-4 text-secondary mt-0.5 shrink-0" />
                        <p className="text-xs leading-relaxed text-foreground">
                          Prolt has optimized your 96-slot DAM bid for{" "}
                          <span className="font-bold text-secondary">{deliveryDateLabel.tomorrow}</span>{" "}
                          delivery. Projected savings:{" "}
                          <span className="font-bold text-secondary font-mono">
                            ₹{PROJECTED_SAVINGS.toLocaleString("en-IN")}
                          </span>
                          . Authorize submission before the{" "}
                          <span className="font-semibold">10:30 AM market closure</span>.
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-col gap-2">
                      <Button onClick={handleAuthorize} className="w-full" size="sm">
                        <ShieldCheck className="h-3.5 w-3.5 mr-1.5" />
                        Authorize DAM Execution
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => gridRef.current?.scrollIntoView({ behavior: "smooth" })}
                        className="w-full"
                      >
                        Review Schedule
                      </Button>
                    </div>
                  </>
                )}
              </CardContent>
            </Card>

          </div>{/* end right column */}
        </div>{/* end two-col flex */}
      </main>

      {/* Confirmation dialog for authorize with penalties */}
      <AlertDialog open={showApprovalConfirm} onOpenChange={setShowApprovalConfirm}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-destructive" />
              Confirm Authorization with Overrides
            </AlertDialogTitle>
            <AlertDialogDescription className="space-y-2">
              <p>
                You have{" "}
                <span className="font-semibold">
                  {manualCount} manual override{manualCount > 1 ? "s" : ""}
                </span>{" "}
                with an aggregate projected penalty of{" "}
                <span className="font-bold font-mono text-destructive">
                  ₹{aggregatePenalty.toLocaleString("en-IN")}
                </span>
                .
              </p>
              <p>
                Lowered bid prices may result in non-clearance. Are you sure you want to authorize
                execution with these overrides?
              </p>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={approveCustomer}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Authorize Anyway
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
