import { useState, useRef, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { format, addDays, subDays, isToday, isFuture, startOfDay, getDaysInMonth, startOfMonth, getDay } from "date-fns";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Zap, TrendingDown, Clock, DollarSign, TrendingUp, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, Download, FileImage, FileText, FileCode, CheckCircle2, XCircle, AlertCircle, MinusCircle } from "lucide-react";
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  ReferenceLine,
  Cell
} from "recharts";
import { 
  EnergyUsageTimeline as EnergyUsageTimelineData,
  SlotTimelineData,
  LiveMeterData
} from "./types";
import { cn } from "@/lib/utils";

type ViewMode = 'day' | 'month' | 'year' | 'lifetime';

interface EnergyUsageTimelineProps {
  data: EnergyUsageTimelineData;
  selectedDate: Date;
  onDateChange: (date: Date) => void;
  viewMode?: ViewMode;
  liveData?: LiveMeterData | null;
  usesOpenAccess?: boolean;
  compact?: boolean;
}

const MONTH_NAMES = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const DAY_LABELS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

type CalView = "days" | "months" | "decades";

function MultiViewCalendar({ selected, onSelect }: { selected: Date; onSelect: (d: Date) => void }) {
  const today = startOfDay(new Date());
  const [view, setView] = useState<CalView>("days");
  const [viewYear, setViewYear] = useState(selected.getFullYear());
  const [viewMonth, setViewMonth] = useState(selected.getMonth());

  const isFutureMonth = (y: number, m: number) => y > today.getFullYear() || (y === today.getFullYear() && m > today.getMonth());
  const isFutureYear = (y: number) => y > today.getFullYear();

  // --- Day View ---
  const renderDays = () => {
    const daysInMonth = getDaysInMonth(new Date(viewYear, viewMonth));
    const firstDow = getDay(startOfMonth(new Date(viewYear, viewMonth)));
    const cells: React.ReactNode[] = [];
    for (let i = 0; i < firstDow; i++) cells.push(<div key={`e${i}`} />);
    for (let d = 1; d <= daysInMonth; d++) {
      const date = new Date(viewYear, viewMonth, d);
      const future = isFuture(date);
      const isSelected = date.getTime() === startOfDay(selected).getTime();
      const isTodays = date.getTime() === today.getTime();
      cells.push(
        <button
          key={d}
          disabled={future}
          onClick={() => { if (!future) onSelect(date); }}
          className={cn(
            "h-8 w-8 rounded-md text-xs font-medium transition-colors",
            future && "opacity-30 cursor-not-allowed",
            !future && !isSelected && "hover:bg-accent",
            isSelected && "bg-primary text-primary-foreground",
            isTodays && !isSelected && "border border-primary text-primary"
          )}
        >
          {d}
        </button>
      );
    }

    const canNextMonth = !isFutureMonth(viewMonth === 11 ? viewYear + 1 : viewYear, viewMonth === 11 ? 0 : viewMonth + 1);
    const canNextYear = !isFutureYear(viewYear + 1);

    return (
      <>
        <div className="flex items-center justify-between mb-2">
          <div className="flex gap-0.5">
            <button onClick={() => setViewYear(y => y - 1)} className="h-7 w-7 flex items-center justify-center rounded hover:bg-accent"><ChevronsLeft className="h-4 w-4" /></button>
            <button onClick={() => { if (viewMonth === 0) { setViewMonth(11); setViewYear(y => y - 1); } else setViewMonth(m => m - 1); }} className="h-7 w-7 flex items-center justify-center rounded hover:bg-accent"><ChevronLeft className="h-4 w-4" /></button>
          </div>
          <div className="flex gap-1 text-sm font-medium">
            <button onClick={() => setView("decades")} className="hover:underline">{viewYear}</button>
            <button onClick={() => setView("months")} className="hover:underline">{MONTH_NAMES[viewMonth]}</button>
          </div>
          <div className="flex gap-0.5">
            <button disabled={!canNextMonth} onClick={() => { if (viewMonth === 11) { setViewMonth(0); setViewYear(y => y + 1); } else setViewMonth(m => m + 1); }} className={cn("h-7 w-7 flex items-center justify-center rounded hover:bg-accent", !canNextMonth && "opacity-30 cursor-not-allowed")}><ChevronRight className="h-4 w-4" /></button>
            <button disabled={!canNextYear} onClick={() => setViewYear(y => y + 1)} className={cn("h-7 w-7 flex items-center justify-center rounded hover:bg-accent", !canNextYear && "opacity-30 cursor-not-allowed")}><ChevronsRight className="h-4 w-4" /></button>
          </div>
        </div>
        <div className="grid grid-cols-7 gap-0.5 text-center mb-1">
          {DAY_LABELS.map(d => <div key={d} className="text-[0.7rem] text-muted-foreground font-medium h-8 flex items-center justify-center">{d}</div>)}
        </div>
        <div className="grid grid-cols-7 gap-0.5 text-center">{cells}</div>
      </>
    );
  };

  // --- Month View ---
  const renderMonths = () => {
    const canNextYear = !isFutureYear(viewYear + 1);
    return (
      <>
        <div className="flex items-center justify-between mb-3">
          <button onClick={() => setViewYear(y => y - 1)} className="h-7 w-7 flex items-center justify-center rounded hover:bg-accent"><ChevronLeft className="h-4 w-4" /></button>
          <button onClick={() => setView("decades")} className="text-sm font-medium hover:underline">{viewYear}</button>
          <button disabled={!canNextYear} onClick={() => setViewYear(y => y + 1)} className={cn("h-7 w-7 flex items-center justify-center rounded hover:bg-accent", !canNextYear && "opacity-30 cursor-not-allowed")}><ChevronRight className="h-4 w-4" /></button>
        </div>
        <div className="grid grid-cols-3 gap-2">
          {MONTH_NAMES.map((m, i) => {
            const future = isFutureMonth(viewYear, i);
            const isSel = viewYear === selected.getFullYear() && i === selected.getMonth();
            return (
              <button
                key={m}
                disabled={future}
                onClick={() => { setViewMonth(i); setView("days"); }}
                className={cn(
                  "h-9 rounded-md text-sm font-medium transition-colors",
                  future && "opacity-30 cursor-not-allowed",
                  !future && !isSel && "hover:bg-accent",
                  isSel && "bg-primary text-primary-foreground"
                )}
              >
                {m}
              </button>
            );
          })}
        </div>
      </>
    );
  };

  // --- Decade View ---
  const renderDecades = () => {
    const decadeStart = Math.floor(viewYear / 10) * 10;
    const years = Array.from({ length: 10 }, (_, i) => decadeStart + i);
    const canNext = !isFutureYear(decadeStart + 10);
    return (
      <>
        <div className="flex items-center justify-between mb-3">
          <button onClick={() => setViewYear(y => y - 10)} className="h-7 w-7 flex items-center justify-center rounded hover:bg-accent"><ChevronLeft className="h-4 w-4" /></button>
          <span className="text-sm font-medium">{decadeStart}–{decadeStart + 9}</span>
          <button disabled={!canNext} onClick={() => setViewYear(y => y + 10)} className={cn("h-7 w-7 flex items-center justify-center rounded hover:bg-accent", !canNext && "opacity-30 cursor-not-allowed")}><ChevronRight className="h-4 w-4" /></button>
        </div>
        <div className="grid grid-cols-5 gap-2">
          {years.map(y => {
            const future = isFutureYear(y);
            const isSel = y === selected.getFullYear();
            return (
              <button
                key={y}
                disabled={future}
                onClick={() => { setViewYear(y); setView("months"); }}
                className={cn(
                  "h-9 rounded-md text-sm font-medium transition-colors",
                  future && "opacity-30 cursor-not-allowed",
                  !future && !isSel && "hover:bg-accent",
                  isSel && "bg-primary text-primary-foreground"
                )}
              >
                {y}
              </button>
            );
          })}
        </div>
      </>
    );
  };

  return (
    <div className="p-3 w-[280px] pointer-events-auto">
      {view === "days" && renderDays()}
      {view === "months" && renderMonths()}
      {view === "decades" && renderDecades()}
    </div>
  );
}

// Date selector toggle component
function DateSelectorToggle({ selectedDate, onDateChange }: { selectedDate: Date; onDateChange: (date: Date) => void }) {
  const [open, setOpen] = useState(false);
  const canGoForward = !isToday(selectedDate) && !isFuture(selectedDate);

  return (
    <div className="flex items-center gap-1">
      <Button
        variant="ghost"
        size="icon"
        className="h-7 w-7 rounded-full"
        onClick={() => onDateChange(subDays(selectedDate, 1))}
      >
        <ChevronLeft className="h-4 w-4" />
      </Button>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            variant="outline"
            className="h-7 px-3 text-xs font-mono rounded-full border-border/60"
          >
            {format(selectedDate, "dd/MM/yyyy")}
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-auto p-0" align="end">
          <MultiViewCalendar
            selected={selectedDate}
            onSelect={(date) => {
              onDateChange(date);
              setOpen(false);
            }}
          />
        </PopoverContent>
      </Popover>
      <Button
        variant="ghost"
        size="icon"
        className="h-7 w-7 rounded-full"
        disabled={!canGoForward}
        onClick={() => canGoForward && onDateChange(addDays(selectedDate, 1))}
      >
        <ChevronRight className="h-4 w-4" />
      </Button>
    </div>
  );
}

// Market color tokens for the trading tooltip
const MARKET_COLORS: Record<string, string> = {
  DAM: "hsl(207, 90%, 54%)",      // Blue
  RTM: "hsl(270, 70%, 60%)",      // Purple
  GDAM: "hsl(142, 71%, 45%)",     // Green
  DISCOM: "hsl(25, 95%, 53%)",    // Orange
};

// Determine if a slot's start time is in the future relative to now (only meaningful for "today")
const isFutureSlot = (slotStart: string) => {
  const [h, m] = slotStart.split(":").map(Number);
  const now = new Date();
  const slot = new Date();
  slot.setHours(h, m, 0, 0);
  return slot.getTime() > now.getTime();
};

// Build a deterministic per-market split from a single slot's aggregate values.
// Splits Placed & Cleared across DAM/GDAM/RTM, then DISCOM picks up the remaining
// (Total Demand - Total Cleared) so that: Cleared (OA) + DISCOM = Total Demand.
const buildMarketRows = (data: SlotTimelineData) => {
  const basePrice = data.bidPricePerMwh || 0;
  const discomPrice = data.requiredLoadKwh > 0
    ? (data.costWithoutProlt / data.requiredLoadKwh) * 1000
    : 0;

  // Deterministic seed from slotStart so the split is stable per slot
  const seed = data.slotStart.split(":").reduce((a, c) => a + Number(c), 0);
  const damShare = 0.55 + ((seed % 7) * 0.01);   // ~55-61%
  const gdamShare = 0.25 + ((seed % 5) * 0.01);  // ~25-29%
  const rtmShare = Math.max(0, 1 - damShare - gdamShare);

  const placedTotal = data.bidPlacedKwh;
  const clearedTotal = data.confirmedLoadKwh;
  const totalDemand = data.requiredLoadKwh;

  // OA per-market split
  const oaMarkets = [
    { market: "DAM", share: damShare, price: basePrice },
    { market: "GDAM", share: gdamShare, price: basePrice * 1.08 },
    { market: "RTM", share: rtmShare, price: basePrice * 0.92 },
  ].map((m) => {
    const placedQty = placedTotal * m.share;
    const clearedQty = clearedTotal * m.share;
    let status: "cleared" | "partial" | "not-cleared";
    if (placedQty < 0.01) {
      status = "not-cleared";
    } else if (Math.abs(clearedQty - placedQty) < 0.5) {
      status = "cleared";
    } else if (clearedQty > 0.01) {
      status = "partial";
    } else {
      status = "not-cleared";
    }
    return {
      market: m.market,
      kind: "oa" as const,
      placedQty,
      clearedQty,
      price: m.price,
      status,
    };
  });

  // DISCOM fallback = remaining demand after OA cleared
  const discomQty = Math.max(0, totalDemand - clearedTotal);
  // Fully Cleared if OA covered all demand (within tolerance)
  const fullyClearedByOA = clearedTotal > 0 && Math.abs(totalDemand - clearedTotal) < 0.5;
  const notClearedByOA = clearedTotal < 0.01;
  const discomStatus: "not-used" | "used-remaining" | "fully-used" = fullyClearedByOA
    ? "not-used"
    : notClearedByOA
      ? "fully-used"
      : "used-remaining";

  return [
    ...oaMarkets,
    {
      market: "DISCOM",
      kind: "discom" as const,
      placedQty: 0,
      clearedQty: discomQty,
      price: discomPrice,
      status: discomStatus,
    },
  ];
};

type MarketRow = ReturnType<typeof buildMarketRows>[number];

// Status pill metadata for OA & DISCOM markets
const oaStatusMeta = (status: "cleared" | "partial" | "not-cleared") => {
  switch (status) {
    case "cleared":
      return { label: "Cleared", color: "text-emerald-300", icon: CheckCircle2, iconColor: "text-emerald-400" };
    case "partial":
      return { label: "Partially Cleared", color: "text-amber-300", icon: AlertCircle, iconColor: "text-amber-400" };
    case "not-cleared":
      return { label: "Not Cleared", color: "text-rose-300", icon: XCircle, iconColor: "text-rose-400" };
  }
};

// DISCOM is fallback supply, never an error state — never use red.
const discomStatusMeta = (status: "not-used" | "used-remaining" | "fully-used") => {
  switch (status) {
    case "not-used":
      return { label: "Not Used", color: "text-white/50", icon: MinusCircle, iconColor: "text-white/40" };
    case "used-remaining":
      return { label: "Partially Used", color: "text-amber-300", icon: AlertCircle, iconColor: "text-amber-400" };
    case "fully-used":
      return { label: "Fully Used", color: "text-emerald-300", icon: CheckCircle2, iconColor: "text-emerald-400" };
  }
};

// Refactored high-density trading tooltip with Past/Future awareness + market table
const CommandCenterTooltip = ({ active, payload }: any) => {
  if (!active || !payload || !payload.length) return null;

  const data = payload[0]?.payload as SlotTimelineData;
  if (!data) return null;

  const future = isFutureSlot(data.slotStart);
  const forecastKwh = data.bidPlacedKwh > 0 ? data.bidPlacedKwh : data.requiredLoadKwh;
  const actualKwh = data.requiredLoadKwh;

  const allRows = buildMarketRows(data);
  const rows: MarketRow[] = allRows.filter((r) => {
    if (future) {
      // For upcoming slots, only show OA markets where bids were placed
      if (r.kind === "discom") return false;
      return r.placedQty > 0.01;
    }
    // Past/Present: hide DISCOM if not used; hide OA rows with no placed & no cleared
    if (r.kind === "discom") return r.status !== "not-used" && r.clearedQty > 0.01;
    return r.placedQty > 0.01 || r.clearedQty > 0.01;
  });

  // Total Landed Cost: future = placed * price; past = cleared * price (incl. DISCOM)
  const totalLandedCost = rows.reduce((sum, r) => {
    const qtyKwh = future ? r.placedQty : r.clearedQty;
    return sum + (qtyKwh / 1000) * r.price;
  }, 0);

  return (
    <div
      className="rounded-lg border border-white/10 shadow-2xl px-3 py-2.5 min-w-[360px] text-xs backdrop-blur-md"
      style={{ backgroundColor: "hsla(222, 47%, 8%, 0.92)", color: "hsl(0, 0%, 95%)" }}
    >
      {/* Header */}
      <div className="flex items-center justify-between mb-2 pb-2 border-b border-white/10">
        <span className="font-mono text-[11px] font-semibold tracking-wider text-white/90">
          {data.slotStart} – {data.slotEnd}
        </span>
        <span
          className={cn(
            "text-[9px] font-semibold px-1.5 py-0.5 rounded uppercase tracking-wider",
            future ? "bg-white/10 text-white/70" : "bg-emerald-500/20 text-emerald-300"
          )}
        >
          {future ? "Upcoming" : "Settled"}
        </span>
      </div>

      {/* Demand Section */}
      <div className="space-y-1 mb-2">
        <div className="flex items-center justify-between gap-4">
          <span className="text-white/60 text-[11px]">Forecasted Demand</span>
          <span className="font-mono text-[11px] text-white/80">{(forecastKwh * 4).toFixed(1)} kW</span>
        </div>
        {!future && (
          <>
            <div className="flex items-center justify-between gap-4">
              <span className="text-white/80 text-[11px]">Actual Demand</span>
              <span className="font-mono text-[11px] font-bold text-white">
                {(actualKwh * 4).toFixed(1)} kW
              </span>
            </div>
            <div className="flex items-center justify-between gap-4">
              <span className="text-white/60 text-[11px]">Actual Energy</span>
              <span className="font-mono text-[11px] text-white/80">
                {actualKwh.toFixed(1)} kWh
              </span>
            </div>
          </>
        )}
      </div>

      {/* Market Table */}
      <div className="border-t border-white/10 pt-2">
        <div className="grid grid-cols-[48px_1fr_52px_52px_52px] gap-2 mb-1 text-[9px] uppercase tracking-wider text-white/40 font-semibold">
          <span>Market</span>
          <span>Status</span>
          <span className="text-right">₹/MWh</span>
          <span className="text-right" title="Quantity user requested">Placed</span>
          <span className="text-right" title="Quantity fulfilled">Cleared</span>
        </div>
        <div className="space-y-1">
          {rows.map((r) => {
            const isDiscom = r.kind === "discom";
            const meta = isDiscom
              ? discomStatusMeta(r.status as "not-used" | "used-remaining" | "fully-used")
              : oaStatusMeta(r.status as "cleared" | "partial" | "not-cleared");
            const Icon = meta.icon;

            // Cleared-cell color: OA uses status; DISCOM mirrors fallback severity (never red)
            const clearedColor = isDiscom
              ? r.status === "fully-used"
                ? "text-emerald-300"
                : r.status === "used-remaining"
                  ? "text-amber-300"
                  : "text-white/40"
              : r.status === "cleared"
                ? "text-emerald-300"
                : r.status === "partial"
                  ? "text-amber-300"
                  : "text-rose-300";

            return (
              <div
                key={r.market}
                className="grid grid-cols-[48px_1fr_52px_52px_52px] gap-2 items-center"
              >
                <span
                  className="font-mono text-[10px] font-semibold"
                  style={{ color: MARKET_COLORS[r.market] }}
                >
                  {r.market}
                </span>
                <span className="flex items-center gap-1 text-[10px] min-w-0">
                  <Icon className={cn("w-2.5 h-2.5 shrink-0", meta.iconColor)} />
                  <span className={cn("truncate", meta.color)}>{meta.label}</span>
                </span>
                <span className="font-mono text-[10px] text-white/70 text-right">
                  ₹{r.price.toFixed(0)}
                </span>
                <span className="font-mono text-[10px] text-right tabular-nums text-white/60">
                  {isDiscom ? <span className="text-white/30">—</span> : r.placedQty.toFixed(1)}
                </span>
                <span
                  className={cn(
                    "font-mono text-[10px] text-right tabular-nums font-bold",
                    clearedColor,
                  )}
                >
                  {r.clearedQty.toFixed(1)}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Total Landed Cost */}
      <div className="mt-2 pt-2 border-t border-white/10 flex items-center justify-between">
        <span className="text-[10px] uppercase tracking-wider text-white/50 font-semibold">
          {future ? "Est. Landed Cost" : "Total Landed Cost"}
        </span>
        <span className="font-mono text-[12px] font-bold text-emerald-300">
          ₹{totalLandedCost.toFixed(0)}
        </span>
      </div>
    </div>
  );
};

// Non-OA tooltip
const NonOATooltip = ({ active, payload }: any) => {
  if (!active || !payload || !payload.length) return null;
  const data = payload[0]?.payload as SlotTimelineData;
  if (!data) return null;
  const potentialSavings = data.costWithoutProlt * 0.20;

  return (
    <div className="bg-popover border border-border rounded-lg p-3 shadow-lg min-w-[200px] text-sm">
      <p className="font-semibold text-foreground mb-2 font-mono">{data.slotStart}–{data.slotEnd}</p>
      <div className="space-y-1.5">
        <div className="flex justify-between gap-4">
          <span className="text-muted-foreground">DISCOM Load:</span>
          <span className="font-medium font-mono">{data.requiredLoadKwh.toFixed(1)} kWh</span>
        </div>
        <div className="flex justify-between gap-4">
          <span className="text-muted-foreground">DISCOM Cost:</span>
          <span className="font-medium font-mono">₹{data.costWithoutProlt.toFixed(0)}</span>
        </div>
        <div className="pt-1.5 border-t border-border/50">
          <div className="flex justify-between text-success">
            <span>Potential OA Savings:</span>
            <span className="font-medium">₹{potentialSavings.toFixed(0)}</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export function EnergyUsageTimeline({ 
  data, 
  selectedDate, 
  onDateChange, 
  viewMode = 'day',
  liveData,
  usesOpenAccess = true,
  compact = false
}: EnergyUsageTimelineProps) {
  const navigate = useNavigate();
  const chartHeight = compact ? 220 : 320;

  // Render Day view: 96-bar grouped bar chart
  const renderDayChartOA = () => {
    return (
      <ResponsiveContainer width="100%" height={chartHeight}>
        <BarChart data={data.slotData} margin={{ top: 5, right: 10, left: 0, bottom: 0 }} barCategoryGap={0} barGap={0}>
          <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" opacity={0.3} />
          <XAxis 
            dataKey="slotStart" 
            stroke="hsl(var(--muted-foreground))"
            tick={{ fontSize: 9, fontFamily: 'Inconsolata, monospace' }}
            interval={11}
          />
          <YAxis 
            stroke="hsl(var(--muted-foreground))"
            tick={{ fontSize: 9, fontFamily: 'Inconsolata, monospace' }}
            width={40}
            label={{ value: 'kWh', angle: -90, position: 'insideLeft', style: { textAnchor: 'middle', fill: 'hsl(var(--muted-foreground))', fontSize: 10 } }}
          />
          <Tooltip content={<CommandCenterTooltip />} />
          <Bar dataKey="confirmedLoadKwh" name="Cleared Bid" stackId="slot" fill="hsl(207, 90%, 54%)" opacity={0.9} radius={[0, 0, 0, 0]} />
          <Bar dataKey="bidPlacedKwh" name="Bid Placed" stackId="slot" fill="hsl(45, 93%, 47%)" opacity={0.7} radius={[0, 0, 0, 0]} />
          <Bar dataKey="requiredLoadKwh" name="Consumed Load" stackId="slot" fill="hsl(25, 95%, 53%)" opacity={0.8} radius={[1, 1, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    );
  };

  const renderDayChartNonOA = () => {
    return (
      <ResponsiveContainer width="100%" height={chartHeight}>
        <BarChart data={data.slotData} margin={{ top: 5, right: 10, left: 0, bottom: 0 }} barCategoryGap={0}>
          <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" opacity={0.3} />
          <XAxis 
            dataKey="slotStart" 
            stroke="hsl(var(--muted-foreground))"
            tick={{ fontSize: 9, fontFamily: 'Inconsolata, monospace' }}
            interval={11}
          />
          <YAxis 
            stroke="hsl(var(--muted-foreground))"
            tick={{ fontSize: 9, fontFamily: 'Inconsolata, monospace' }}
            width={40}
          />
          <Tooltip content={<NonOATooltip />} />
          <Bar dataKey="requiredLoadKwh" name="DISCOM Consumption" fill="hsl(25, 95%, 53%)" opacity={0.8} radius={[1, 1, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    );
  };

  // Month/Year/Lifetime views remain the same pattern but with bar charts
  const renderMonthChart = () => (
    <ResponsiveContainer width="100%" height={chartHeight}>
      <BarChart data={data.dailyData} margin={{ top: 5, right: 10, left: 0, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" opacity={0.3} />
        <XAxis dataKey="dayLabel" stroke="hsl(var(--muted-foreground))" tick={{ fontSize: 10 }} interval={4} />
        <YAxis stroke="hsl(var(--muted-foreground))" tick={{ fontSize: 10 }} />
        <Tooltip />
        <Bar dataKey="totalLoadKwh" name="Daily Load" fill="hsl(25, 95%, 53%)" opacity={0.8} radius={[2, 2, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );

  const renderYearChart = () => (
    <ResponsiveContainer width="100%" height={chartHeight}>
      <BarChart data={data.monthlyData} margin={{ top: 5, right: 10, left: 0, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" opacity={0.3} />
        <XAxis dataKey="month" stroke="hsl(var(--muted-foreground))" tick={{ fontSize: 10 }} />
        <YAxis stroke="hsl(var(--muted-foreground))" tick={{ fontSize: 10 }} />
        <Tooltip />
        <Bar dataKey="totalLoadKwh" name="Monthly Load" fill="hsl(var(--primary))" opacity={0.8} radius={[2, 2, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );

  const renderLifetimeView = () => (
    <div className="flex flex-col items-center justify-center space-y-6" style={{ height: chartHeight }}>
      <div className="text-center">
        <p className="text-muted-foreground text-sm mb-2">Total Energy Consumed</p>
        <p className="text-4xl font-bold text-foreground tabular-nums">
          {(data.lifetime.totalLoadKwh / 1000).toFixed(1)}<span className="text-xl text-muted-foreground ml-1">MWh</span>
        </p>
      </div>
      <div className="text-center">
        <p className="text-muted-foreground text-sm mb-2">Total Savings Achieved</p>
        <p className="text-4xl font-bold text-success tabular-nums">
          ₹{(data.lifetime.totalSavingsRs / 100000).toFixed(2)}<span className="text-xl text-muted-foreground ml-1">L</span>
        </p>
      </div>
      <p className="text-muted-foreground text-sm">Active for {data.lifetime.monthsActive} months</p>
    </div>
  );

  // Legend strip with renamed metrics
  const renderLegendStrip = () => {
    if (viewMode === 'day') {
      if (usesOpenAccess) {
        return (
          <>
            <div className="flex items-center gap-2">
              <div className="p-1.5 rounded bg-[hsl(25,95%,53%)]/10">
                <Clock className="w-3.5 h-3.5 text-[hsl(25,95%,53%)]" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Peak Load Today</p>
                <p className="text-sm font-semibold tabular-nums">
                  {(data.peakSlotToday.kWh * 4).toFixed(1)} kW
                  <span className="text-xs font-normal text-muted-foreground ml-1.5">@ {data.peakSlotToday.time}</span>
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <div className="p-1.5 rounded bg-success/10">
                <DollarSign className="w-3.5 h-3.5 text-success" />
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <p className="text-xs text-muted-foreground">Cheapest Slot Today</p>
                  {data.cheapestSlotToday.market && (
                    <span
                      className="text-[9px] font-semibold px-1.5 py-0.5 rounded uppercase tracking-wider border"
                      style={{
                        color: MARKET_COLORS[data.cheapestSlotToday.market],
                        borderColor: MARKET_COLORS[data.cheapestSlotToday.market] + '66',
                        backgroundColor: MARKET_COLORS[data.cheapestSlotToday.market] + '1a',
                      }}
                    >
                      {data.cheapestSlotToday.market}
                    </span>
                  )}
                </div>
                <p className="text-sm font-semibold tabular-nums">
                  ₹{data.cheapestSlotToday.price.toLocaleString()}/MWh
                  <span className="text-xs font-normal text-muted-foreground ml-1.5">@ {data.cheapestSlotToday.time}</span>
                </p>
              </div>
            </div>
            {data.peakPowerToday && (
              <div className="flex items-center gap-2">
                <div className="p-1.5 rounded bg-destructive/10">
                  <Zap className="w-3.5 h-3.5 text-destructive" />
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Peak Power Consumed</p>
                  <p className="text-sm font-semibold tabular-nums">
                    {data.peakPowerToday.power.toFixed(1)} kWh
                    <span className="text-xs font-normal text-muted-foreground ml-1.5">
                      @ {data.peakPowerToday.startTime}–{data.peakPowerToday.endTime}
                    </span>
                  </p>
                </div>
              </div>
            )}
          </>
        );
      } else {
        const totalDiscomCost = data.slotData.reduce((sum, s) => sum + s.costWithoutProlt, 0);
        const potentialSavings = totalDiscomCost * 0.20;
        return (
          <>
            <div className="flex items-center gap-2">
              <div className="p-1.5 rounded bg-[hsl(25,95%,53%)]/10">
                <Clock className="w-3.5 h-3.5 text-[hsl(25,95%,53%)]" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Peak Load Today</p>
                <p className="text-sm font-semibold tabular-nums">
                  {(data.peakSlotToday.kWh * 4).toFixed(1)} kW
                  <span className="text-xs font-normal text-muted-foreground ml-1.5">@ {data.peakSlotToday.time}</span>
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <div className="p-1.5 rounded bg-success/10">
                <TrendingUp className="w-3.5 h-3.5 text-success" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">OA Savings Opportunity</p>
                <p className="text-sm font-medium text-success">Save ~₹{potentialSavings.toFixed(0)} with Open Access</p>
              </div>
            </div>
          </>
        );
      }
    }
    if (viewMode === 'month') {
      return (
        <>
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded bg-[hsl(25,95%,53%)]/10">
              <Zap className="w-3.5 h-3.5 text-[hsl(25,95%,53%)]" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Peak Day This Month</p>
              <p className="text-sm font-semibold tabular-nums">{data.peakDayThisMonth.date} • {data.peakDayThisMonth.kWh.toLocaleString()} kWh</p>
            </div>
          </div>
          {data.peakPowerThisMonth && (
            <div className="flex items-center gap-2">
              <div className="p-1.5 rounded bg-destructive/10">
                <Zap className="w-3.5 h-3.5 text-destructive" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Peak Power</p>
                <p className="text-sm font-semibold tabular-nums">
                  {data.peakPowerThisMonth.power.toFixed(1)} kW
                  <span className="text-xs font-normal text-muted-foreground ml-1">({data.peakPowerThisMonth.totalHours}h)</span>
                </p>
              </div>
            </div>
          )}
        </>
      );
    }
    if (viewMode === 'year') {
      return (
        <>
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded bg-[hsl(25,95%,53%)]/10">
              <Zap className="w-3.5 h-3.5 text-[hsl(25,95%,53%)]" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Peak Month This Year</p>
              <p className="text-sm font-semibold tabular-nums">{data.peakMonthThisYear.month} • {data.peakMonthThisYear.kWh.toLocaleString()} kWh</p>
            </div>
          </div>
          {data.peakPowerThisYear && (
            <div className="flex items-center gap-2">
              <div className="p-1.5 rounded bg-destructive/10">
                <Zap className="w-3.5 h-3.5 text-destructive" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Peak Power</p>
                <p className="text-sm font-semibold tabular-nums">
                  {data.peakPowerThisYear.power.toFixed(1)} kW
                  <span className="text-xs font-normal text-muted-foreground ml-1">({data.peakPowerThisYear.totalHours}h)</span>
                </p>
              </div>
            </div>
          )}
        </>
      );
    }
    return null;
  };

  const chartContainerRef = useRef<HTMLDivElement>(null);

  // CSV download handler
  const handleDownloadCSV = () => {
    let csvContent = "";
    let filename = "";

    if (viewMode === 'day') {
      if (usesOpenAccess) {
        csvContent = "Slot Start,Slot End,Required Demand (kW),Bid Placed (kW),Bid Cleared (kW),Actual Demand (kW),Actual Demand (kWh),Actual Drawl (kVAh),DAM Price (Rs/MWh),Discom Price (Rs/MWh)\n";
        data.slotData.forEach((s) => {
          const reqKw = s.requiredLoadKwh * 4;
          const bidKw = s.bidPlacedKwh * 4;
          const clrKw = s.confirmedLoadKwh * 4;
          const kvah = s.requiredLoadKwh * 1.05;
          const discom = s.requiredLoadKwh > 0 ? (s.costWithoutProlt / s.requiredLoadKwh) * 1000 : 0;
          csvContent += `${s.slotStart},${s.slotEnd},${reqKw.toFixed(1)},${bidKw.toFixed(1)},${clrKw.toFixed(1)},${reqKw.toFixed(1)},${s.requiredLoadKwh.toFixed(1)},${kvah.toFixed(1)},${s.bidPricePerMwh.toFixed(0)},${discom.toFixed(0)}\n`;
        });
      } else {
        csvContent = "Slot Start,Slot End,DISCOM Load (kWh),DISCOM Cost (Rs),Potential OA Savings (Rs)\n";
        data.slotData.forEach((s) => {
          csvContent += `${s.slotStart},${s.slotEnd},${s.requiredLoadKwh.toFixed(1)},${s.costWithoutProlt.toFixed(0)},${(s.costWithoutProlt * 0.20).toFixed(0)}\n`;
        });
      }
      filename = `Load_Consumed_${format(selectedDate, "yyyy-MM-dd")}.csv`;
    } else if (viewMode === 'month') {
      csvContent = "Date,Day,Total Load (kWh),Total Bid (kWh),Total Confirmed (kWh),Total Savings (Rs)\n";
      data.dailyData.forEach((d: any) => {
        csvContent += `${d.date || d.dayLabel},${d.dayLabel || ""},${d.totalLoadKwh?.toFixed(1) || 0},${d.totalBidKwh?.toFixed(1) || 0},${d.totalConfirmedKwh?.toFixed(1) || 0},${d.totalSavingsRs?.toFixed(0) || 0}\n`;
      });
      filename = `Load_Monthly_${format(selectedDate, "yyyy-MM")}.csv`;
    } else if (viewMode === 'year') {
      csvContent = "Month,Total Load (kWh)\n";
      data.monthlyData.forEach((m: any) => {
        csvContent += `${m.month},${m.totalLoadKwh?.toFixed(1) || 0}\n`;
      });
      filename = `Load_Yearly_${format(selectedDate, "yyyy")}.csv`;
    }

    if (!csvContent) return;
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    link.click();
    URL.revokeObjectURL(url);
  };

  const getChartSvgElement = useCallback(() => {
    return chartContainerRef.current?.querySelector("svg.recharts-surface") as SVGSVGElement | null;
  }, []);

  const handleDownloadSVG = useCallback(() => {
    const svg = getChartSvgElement();
    if (!svg) return;
    const serializer = new XMLSerializer();
    const svgStr = serializer.serializeToString(svg);
    const blob = new Blob([svgStr], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `Load_Chart_${format(selectedDate, "yyyy-MM-dd")}.svg`;
    link.click();
    URL.revokeObjectURL(url);
  }, [selectedDate, getChartSvgElement]);

  const handleDownloadPNG = useCallback(() => {
    const svg = getChartSvgElement();
    if (!svg) return;
    const serializer = new XMLSerializer();
    const svgStr = serializer.serializeToString(svg);
    const canvas = document.createElement("canvas");
    const rect = svg.getBoundingClientRect();
    const scale = 2;
    canvas.width = rect.width * scale;
    canvas.height = rect.height * scale;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.scale(scale, scale);
    const img = new Image();
    img.onload = () => {
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, rect.width, rect.height);
      canvas.toBlob((blob) => {
        if (!blob) return;
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = `Load_Chart_${format(selectedDate, "yyyy-MM-dd")}.png`;
        link.click();
        URL.revokeObjectURL(url);
      });
    };
    img.src = "data:image/svg+xml;base64," + btoa(unescape(encodeURIComponent(svgStr)));
  }, [selectedDate, getChartSvgElement]);

  const cardTitle = isToday(selectedDate)
    ? "Load Consumed Today"
    : `Load Consumed on ${format(selectedDate, "dd/MM/yyyy")}`;

  return (
    <Card className="border-border/50">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2 text-lg font-semibold">
            <Zap className="w-5 h-5 text-[hsl(var(--electric-blue))]" />
            {cardTitle}
          </CardTitle>
          <div className="flex items-center gap-2">
            <DateSelectorToggle selectedDate={selectedDate} onDateChange={onDateChange} />
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7 rounded-full"
                  title="Download"
                >
                  <Download className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="min-w-[160px]">
                <DropdownMenuItem onClick={handleDownloadSVG} className="gap-2 cursor-pointer">
                  <FileCode className="h-4 w-4" />
                  Download SVG
                </DropdownMenuItem>
                <DropdownMenuItem onClick={handleDownloadPNG} className="gap-2 cursor-pointer">
                  <FileImage className="h-4 w-4" />
                  Download PNG
                </DropdownMenuItem>
                <DropdownMenuItem onClick={handleDownloadCSV} className="gap-2 cursor-pointer">
                  <FileText className="h-4 w-4" />
                  Download CSV
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </CardHeader>
      
      <CardContent className="pt-0">
        {/* Chart */}
        <div ref={chartContainerRef}>
          {viewMode === 'day' && (usesOpenAccess ? renderDayChartOA() : renderDayChartNonOA())}
          {viewMode === 'month' && renderMonthChart()}
          {viewMode === 'year' && renderYearChart()}
          {viewMode === 'lifetime' && renderLifetimeView()}
        </div>

        {/* Legend Strip - bottom center */}
        {viewMode !== 'lifetime' && (
          <div className="mt-3 pt-3 border-t border-border/50 flex flex-wrap gap-6 justify-center">
            {renderLegendStrip()}
          </div>
        )}

        {/* OA Banner for Non-OA users */}
        {!usesOpenAccess && viewMode === 'day' && (
          <div className="mt-3 p-3 rounded-lg bg-primary/5 border border-primary/20 flex items-center gap-3">
            <TrendingDown className="w-5 h-5 text-primary shrink-0" />
            <div className="flex-1">
              <p className="text-sm font-medium text-foreground">Switch to Open Access to reduce costs by up to 20%</p>
              <p className="text-xs text-muted-foreground">Contact PROLT to learn about Open Access opportunities</p>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
