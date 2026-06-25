import React, { useMemo, useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { LineChart as LineIcon, Download, RefreshCw, BarChart3 } from "lucide-react";
import { LineChart, Line, XAxis, YAxis, Tooltip as RTooltip, Legend, ResponsiveContainer, CartesianGrid } from "recharts";
import { toast } from "sonner";
import {
  type MarketType, type IntervalType, type BlockRow, type AggRow,
  getMarketRows, filterByDateRange, presetRange,
  aggregateHourly, aggregateDaily, aggregateWeekly, aggregateMonthly, aggregateYearly,
  toCSV, downloadFile,
} from "@/lib/marketSnapshotMockData";

const INTERVAL_OPTIONS: { value: IntervalType; label: string }[] = [
  { value: "15min", label: "15-Min Block" },
  { value: "hourly", label: "Hourly" },
  { value: "daily", label: "Daily" },
  { value: "weekly", label: "Weekly" },
  { value: "monthly", label: "Monthly" },
  { value: "yearly", label: "Yearly" },
];

const PRESETS_BLOCK_HOURLY = ["Yesterday", "Today", "Tomorrow", "Last 8 Days", "Last 31 Days", "Select Range"];
const PRESETS_DAILY = ["Last 8 Days", "Last 31 Days", "Select Range"];
const MONTH_NAMES = ["January","February","March","April","May","June","July","August","September","October","November","December"];

const todayISO = () => new Date().toISOString().slice(0, 10);

type Snapshot = {
  market: MarketType;
  interval: IntervalType;
  rows: AggRow[] | BlockRow[];
};

const MarketSnapshot = () => {
  const [market, setMarket] = useState<MarketType>("DAM");
  const [interval, setInterval] = useState<IntervalType>("15min");
  const [preset, setPreset] = useState("Yesterday");
  const [fromDate, setFromDate] = useState(todayISO());
  const [toDate, setToDate] = useState(todayISO());
  const currentYear = new Date().getFullYear();
  const [year, setYear] = useState(String(currentYear));
  const [fromMonth, setFromMonth] = useState("1");
  const [toMonth, setToMonth] = useState("3");
  const [fromWeek, setFromWeek] = useState("1");
  const [toWeek, setToWeek] = useState("4");
  const [yearlyMode, setYearlyMode] = useState<"calendar" | "financial">("calendar");
  const [duration, setDuration] = useState(String(currentYear));
  const [showGraph, setShowGraph] = useState(false);

  const [snapshot, setSnapshot] = useState<Snapshot | null>(null);

  // Reset preset on interval change
  const handleIntervalChange = (v: IntervalType) => {
    setInterval(v);
    if (v === "15min" || v === "hourly") setPreset("Yesterday");
    else if (v === "daily") setPreset("Last 8 Days");
    else if (v === "yearly") setYearlyMode("calendar");
  };

  const handleMarketChange = (v: MarketType) => {
    setMarket(v);
    setSnapshot(null);
  };

  const presetOptions = useMemo(() => {
    if (interval === "15min" || interval === "hourly") return PRESETS_BLOCK_HOURLY;
    if (interval === "daily") return PRESETS_DAILY;
    return [];
  }, [interval]);

  const handleUpdate = () => {
    const all = getMarketRows(market);

    if (interval === "15min" || interval === "hourly") {
      let from: string, to: string;
      if (preset === "Select Range") {
        from = fromDate; to = toDate;
        if (!from || !to || from > to) { toast.error("Invalid date range"); return; }
        const days = (new Date(to).getTime() - new Date(from).getTime()) / 86400000;
        if (days > 31) { toast.error("Max range is 31 days"); return; }
      } else {
        const r = presetRange(preset)!;
        from = r.from; to = r.to;
      }
      const filtered = filterByDateRange(all, from, to);
      const rows = interval === "15min" ? filtered : aggregateHourly(filtered);
      setSnapshot({ market, interval, rows });
      return;
    }

    if (interval === "daily") {
      let from: string, to: string;
      if (preset === "Select Range") {
        from = fromDate; to = toDate;
        if (!from || !to || from > to) { toast.error("Invalid date range"); return; }
        const days = (new Date(to).getTime() - new Date(from).getTime()) / 86400000;
        if (days > 31) { toast.error("Max range is 31 days"); return; }
      } else {
        const r = presetRange(preset)!;
        from = r.from; to = r.to;
      }
      setSnapshot({ market, interval, rows: aggregateDaily(filterByDateRange(all, from, to)) });
      return;
    }

    if (interval === "weekly") {
      const wy = Number(year);
      const fw = Number(fromWeek), tw = Number(toWeek);
      if (fw > tw) { toast.error("From Week must be ≤ To Week"); return; }
      // ISO week 1 = week containing Jan 4
      const jan4 = new Date(Date.UTC(wy, 0, 4));
      const day = jan4.getUTCDay() || 7;
      const week1Mon = new Date(jan4); week1Mon.setUTCDate(jan4.getUTCDate() - (day - 1));
      const from = new Date(week1Mon); from.setUTCDate(from.getUTCDate() + (fw - 1) * 7);
      const to = new Date(week1Mon); to.setUTCDate(to.getUTCDate() + tw * 7 - 1);
      const filtered = filterByDateRange(all, from.toISOString().slice(0,10), to.toISOString().slice(0,10));
      setSnapshot({ market, interval, rows: aggregateWeekly(filtered) });
      return;
    }

    if (interval === "monthly") {
      const y = Number(year);
      const fm = Number(fromMonth), tm = Number(toMonth);
      if (fm > tm) { toast.error("From Month must be ≤ To Month"); return; }
      const from = `${y}-${String(fm).padStart(2,"0")}-01`;
      const lastDay = new Date(y, tm, 0).getDate();
      const to = `${y}-${String(tm).padStart(2,"0")}-${String(lastDay).padStart(2,"0")}`;
      setSnapshot({ market, interval, rows: aggregateMonthly(filterByDateRange(all, from, to)) });
      return;
    }

    if (interval === "yearly") {
      let from: string, to: string;
      if (yearlyMode === "calendar") {
        const y = Number(duration);
        from = `${y}-01-01`; to = `${y}-12-31`;
      } else {
        const [ya] = duration.split("-").map(Number);
        from = `${ya}-04-01`; to = `${ya + 1}-03-31`;
      }
      setSnapshot({ market, interval, rows: aggregateYearly(filterByDateRange(all, from, to), yearlyMode) });
      return;
    }
  };

  const handleExport = (kind: "csv" | "xls") => {
    if (!snapshot || snapshot.rows.length === 0) { toast.error("No data to export"); return; }
    const { headers, data } = buildExportPayload(snapshot);
    const csv = toCSV(headers, data);
    const ts = new Date().toISOString().slice(0, 19).replace(/[:T]/g, "-");
    const ext = kind === "csv" ? "csv" : "xls";
    downloadFile(`market-snapshot_${snapshot.market}_${snapshot.interval}_${ts}.${ext}`,
      csv, kind === "csv" ? "text/csv" : "application/vnd.ms-excel");
  };

  return (
    <Card className="bg-card/80 border-border/40 p-5 space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-2">
          <BarChart3 className="w-4 h-4 text-secondary" />
          <h3 className="text-sm font-semibold text-foreground">Market Snapshot</h3>
        </div>
        <div className="flex items-center gap-2">
          <Label className="text-xs text-muted-foreground">Market Type</Label>
          <Select value={market} onValueChange={(v) => handleMarketChange(v as MarketType)}>
            <SelectTrigger className="w-28 h-9 text-sm"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="DAM">DAM</SelectItem>
              <SelectItem value="RTM">RTM</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex items-end gap-2 flex-wrap p-3 rounded-md border border-border/40 bg-muted/20">
        <div className="space-y-1">
          <Label className="text-[11px] text-muted-foreground">Interval</Label>
          <Select value={interval} onValueChange={(v) => handleIntervalChange(v as IntervalType)}>
            <SelectTrigger className="w-36 h-9 text-sm"><SelectValue /></SelectTrigger>
            <SelectContent>
              {INTERVAL_OPTIONS.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>

        {presetOptions.length > 0 && (
          <div className="space-y-1">
            <Label className="text-[11px] text-muted-foreground">Delivery Period</Label>
            <Select value={preset} onValueChange={setPreset}>
              <SelectTrigger className="w-40 h-9 text-sm"><SelectValue /></SelectTrigger>
              <SelectContent>
                {presetOptions.map((o) => <SelectItem key={o} value={o}>{o}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
        )}

        {(interval === "15min" || interval === "hourly" || interval === "daily") && preset === "Select Range" && (
          <>
            <div className="space-y-1">
              <Label className="text-[11px] text-muted-foreground">From</Label>
              <Input type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} className="h-9 w-40" />
            </div>
            <div className="space-y-1">
              <Label className="text-[11px] text-muted-foreground">To</Label>
              <Input type="date" value={toDate} onChange={(e) => setToDate(e.target.value)} className="h-9 w-40" />
            </div>
          </>
        )}

        {interval === "weekly" && (
          <>
            <div className="space-y-1">
              <Label className="text-[11px] text-muted-foreground">Delivery Period</Label>
              <Select value={year} onValueChange={setYear}>
                <SelectTrigger className="w-28 h-9 text-sm"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {[2026, 2025, 2024, 2023, 2022, 2021, 2020].map((y) => <SelectItem key={y} value={String(y)}>{y}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label className="text-[11px] text-muted-foreground">From Week</Label>
              <Select value={fromWeek} onValueChange={setFromWeek}>
                <SelectTrigger className="w-28 h-9 text-sm"><SelectValue /></SelectTrigger>
                <SelectContent className="max-h-64">
                  {Array.from({ length: 53 }, (_, i) => i + 1).map((w) => <SelectItem key={w} value={String(w)}>Week {w}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label className="text-[11px] text-muted-foreground">To Week</Label>
              <Select value={toWeek} onValueChange={setToWeek}>
                <SelectTrigger className="w-28 h-9 text-sm"><SelectValue /></SelectTrigger>
                <SelectContent className="max-h-64">
                  {Array.from({ length: 53 }, (_, i) => i + 1).map((w) => <SelectItem key={w} value={String(w)}>Week {w}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </>
        )}

        {interval === "monthly" && (
          <>
            <div className="space-y-1">
              <Label className="text-[11px] text-muted-foreground">Year</Label>
              <Select value={year} onValueChange={setYear}>
                <SelectTrigger className="w-28 h-9 text-sm"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {Array.from({ length: 7 }, (_, i) => currentYear - i).map((y) => <SelectItem key={y} value={String(y)}>{y}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label className="text-[11px] text-muted-foreground">From Month</Label>
              <Select value={fromMonth} onValueChange={setFromMonth}>
                <SelectTrigger className="w-32 h-9 text-sm"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {MONTH_NAMES.map((m, i) => <SelectItem key={m} value={String(i + 1)}>{m}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label className="text-[11px] text-muted-foreground">To Month</Label>
              <Select value={toMonth} onValueChange={setToMonth}>
                <SelectTrigger className="w-32 h-9 text-sm"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {MONTH_NAMES.map((m, i) => <SelectItem key={m} value={String(i + 1)}>{m}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </>
        )}

        {interval === "yearly" && (
          <>
            <div className="space-y-1">
              <Label className="text-[11px] text-muted-foreground">Delivery Period</Label>
              <Select value={yearlyMode} onValueChange={(v) => { setYearlyMode(v as "calendar" | "financial"); setDuration(v === "financial" ? `${currentYear}-${currentYear+1}` : String(currentYear)); }}>
                <SelectTrigger className="w-40 h-9 text-sm"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="calendar">Calendar Year</SelectItem>
                  <SelectItem value="financial">Financial Year</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label className="text-[11px] text-muted-foreground">Duration</Label>
              <Select value={duration} onValueChange={setDuration}>
                <SelectTrigger className="w-36 h-9 text-sm"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {yearlyMode === "calendar"
                    ? Array.from({ length: 7 }, (_, i) => currentYear - i).map((y) => <SelectItem key={y} value={String(y)}>{y}</SelectItem>)
                    : Array.from({ length: 7 }, (_, i) => currentYear - i).map((y) => <SelectItem key={y} value={`${y}-${y+1}`}>{y}-{y+1}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </>
        )}

        <div className="flex items-end gap-2 ml-auto">
          <Button size="sm" onClick={handleUpdate} className="gap-1.5 bg-secondary hover:bg-secondary/90 text-secondary-foreground h-9">
            <RefreshCw className="w-3.5 h-3.5" /> Update Report
          </Button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button size="sm" variant="outline" className="gap-1.5 h-9"><Download className="w-3.5 h-3.5" /> Export</Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => handleExport("csv")}>Export as CSV</DropdownMenuItem>
              <DropdownMenuItem onClick={() => handleExport("xls")}>Export as Excel</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          <div className="flex items-center gap-2 h-9 px-2">
            <Checkbox id="view-graph" checked={showGraph} onCheckedChange={(v) => setShowGraph(!!v)} />
            <Label htmlFor="view-graph" className="text-xs cursor-pointer flex items-center gap-1"><LineIcon className="w-3.5 h-3.5" /> View Graph</Label>
          </div>
        </div>
      </div>

      {/* Empty / Result */}
      {!snapshot ? (
        <div className="text-center text-xs text-muted-foreground py-10">Set filters and click <span className="font-semibold">Update Report</span> to view data.</div>
      ) : snapshot.rows.length === 0 ? (
        <div className="text-center text-sm text-muted-foreground py-12 border border-dashed border-border/40 rounded-md">
          No Records Found
        </div>
      ) : (
        <>
          {showGraph && <SnapshotChart snapshot={snapshot} />}
          <SnapshotTable snapshot={snapshot} />
          <SummaryTable snapshot={snapshot} />
        </>
      )}
    </Card>
  );
};

// ---------- Sub-components ----------

const numFmt = (n: number) => n.toLocaleString("en-IN", { maximumFractionDigits: 2 });

const SnapshotTable = ({ snapshot }: { snapshot: Snapshot }) => {
  const { interval, rows } = snapshot;
  const headers = getColumnHeaders(interval);

  if (interval === "15min") {
    return <FifteenMinGroupedTable rows={rows as BlockRow[]} headers={headers} />;
  }

  return (
    <div className="overflow-auto max-h-[480px] rounded-md border border-border/40">
      <Table>
        <TableHeader className="sticky top-0 bg-card z-10">
          <TableRow>
            {headers.map((h) => <TableHead key={h} className="text-xs">{h}</TableHead>)}
          </TableRow>
        </TableHeader>
        <TableBody>
          {(rows as any[]).map((r, i) => (
            <TableRow key={i}>
              {renderRowCells(interval, r)}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
};

// Grouped 15-min table — rowspan by Date (per day) and Hour (per 4 blocks)
const FifteenMinGroupedTable = ({ rows, headers }: { rows: BlockRow[]; headers: string[] }) => {
  // Group by date → hour
  const byDate = new Map<string, BlockRow[]>();
  rows.forEach((r) => {
    if (!byDate.has(r.date)) byDate.set(r.date, []);
    byDate.get(r.date)!.push(r);
  });

  return (
    <div className="overflow-auto max-h-[480px] rounded-md border border-border/40">
      <Table>
        <TableHeader className="sticky top-0 bg-card z-10">
          <TableRow>
            {headers.map((h) => (
              <TableHead key={h} className="text-xs border-r border-border/40 last:border-r-0">{h}</TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {Array.from(byDate.entries()).map(([date, dayRows]) => {
            // group day rows by hour
            const byHour = new Map<number, BlockRow[]>();
            dayRows.forEach((r) => {
              if (!byHour.has(r.hour)) byHour.set(r.hour, []);
              byHour.get(r.hour)!.push(r);
            });
            const hourEntries = Array.from(byHour.entries()).sort((a, b) => a[0] - b[0]);
            let dateRendered = false;
            const dateRowSpan = dayRows.length;
            return hourEntries.flatMap(([hour, hourRows]) => {
              const sorted = hourRows.sort((a, b) => a.block - b.block);
              return sorted.map((r, idx) => {
                const cells: React.ReactNode[] = [];
                if (!dateRendered) {
                  cells.push(
                    <TableCell key="date" rowSpan={dateRowSpan}
                      className="text-xs font-medium border-r border-border/40 align-middle text-center bg-muted/20">
                      {r.date}
                    </TableCell>
                  );
                  dateRendered = true;
                }
                if (idx === 0) {
                  cells.push(
                    <TableCell key="hour" rowSpan={sorted.length}
                      className="text-xs font-semibold border-r border-border/40 align-middle text-center bg-muted/10">
                      {hour + 1}
                    </TableCell>
                  );
                }
                cells.push(<TableCell key="sid" className="text-xs border-r border-border/40">{r.sessionId}</TableCell>);
                cells.push(<TableCell key="tb" className="text-xs border-r border-border/40">{r.timeBlock}</TableCell>);
                cells.push(<TableCell key="pb" className="text-xs tabular-nums border-r border-border/40 text-right">{numFmt(r.purchaseBidMW)}</TableCell>);
                cells.push(<TableCell key="sb" className="text-xs tabular-nums border-r border-border/40 text-right">{numFmt(r.sellBidMW)}</TableCell>);
                cells.push(<TableCell key="mcv" className="text-xs tabular-nums border-r border-border/40 text-right">{numFmt(r.mcvMW)}</TableCell>);
                cells.push(<TableCell key="fs" className="text-xs tabular-nums border-r border-border/40 text-right">{numFmt(r.finalScheduledMW)}</TableCell>);
                cells.push(<TableCell key="mcp" className="text-xs tabular-nums text-right">{numFmt(r.mcpRsMWh)}</TableCell>);
                return (
                  <TableRow key={`${date}-${r.block}`} className={idx === sorted.length - 1 ? "border-b-2 border-border/60" : ""}>
                    {cells}
                  </TableRow>
                );
              });
            });
          })}
        </TableBody>
      </Table>
    </div>
  );
};

const SummaryTable = ({ snapshot }: { snapshot: Snapshot }) => {
  const { interval, rows } = snapshot;
  const numericKeys: (keyof AggRow & string)[] = interval === "15min"
    ? ["purchaseBidMW", "sellBidMW", "mcvMW", "finalScheduledMW", "mcpRsMWh"]
    : ["purchaseBidMW", "sellBidMW", "mcvMW", "finalScheduledMW", "mcpRsMWh", "weightedMcp"];
  const labelMap: Record<string, string> = {
    purchaseBidMW: "Purchase Bid (MW)",
    sellBidMW: "Sell Bid (MW)",
    mcvMW: "MCV (MW)",
    finalScheduledMW: "Final Scheduled (MW)",
    mcpRsMWh: "MCP (Rs/MWh)",
    weightedMcp: "Weighted MCP (Rs/MWh)",
  };

  const stats = (key: string) => {
    const vals = (rows as any[]).map((r) => Number(r[key] || 0));
    const total = vals.reduce((a, b) => a + b, 0);
    const max = vals.length ? Math.max(...vals) : 0;
    const min = vals.length ? Math.min(...vals) : 0;
    const avg = vals.length ? total / vals.length : 0;
    if (key === "mcpRsMWh" || key === "weightedMcp") {
      // Weighted total
      const totalMcv = (rows as any[]).reduce((a, r) => a + Number(r.mcvMW || 0), 0);
      const wnum = (rows as any[]).reduce((a, r) => a + Number(r[key] || 0) * Number(r.mcvMW || 0), 0);
      return { total: totalMcv > 0 ? wnum / totalMcv : 0, max, min, avg };
    }
    return { total, max, min, avg };
  };

  return (
    <div className="rounded-md border border-border/40 overflow-auto">
      <Table>
        <TableHeader className="bg-muted/40">
          <TableRow>
            <TableHead className="text-xs w-24">Summary</TableHead>
            {numericKeys.map((k) => <TableHead key={k} className="text-xs text-right">{labelMap[k]}</TableHead>)}
          </TableRow>
        </TableHeader>
        <TableBody>
          {(["total","max","min","avg"] as const).map((row) => (
            <TableRow key={row}>
              <TableCell className="text-xs font-semibold capitalize">{row === "total" ? (interval === "15min" ? "Sum" : "Total") : row}</TableCell>
              {numericKeys.map((k) => {
                const s = stats(k);
                return <TableCell key={k} className="text-xs tabular-nums text-right">{numFmt(s[row])}</TableCell>;
              })}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
};

const SnapshotChart = ({ snapshot }: { snapshot: Snapshot }) => {
  const data = (snapshot.rows as any[]).map((r) => ({
    label: chartLabel(snapshot.interval, r),
    Purchase: Number(r.purchaseBidMW || 0),
    Sell: Number(r.sellBidMW || 0),
    MCV: Number(r.mcvMW || 0),
    MCP: Number(r.mcpRsMWh || 0),
    "Weighted MCP": Number(r.weightedMcp || 0),
  }));
  return (
    <div className="h-72 w-full rounded-md border border-border/40 p-3 bg-card/60">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data}>
          <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
          <XAxis dataKey="label" tick={{ fontSize: 10 }} />
          <YAxis yAxisId="left" tick={{ fontSize: 10 }} />
          <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 10 }} />
          <RTooltip />
          <Legend wrapperStyle={{ fontSize: 11 }} />
          <Line yAxisId="left" dataKey="Purchase" stroke="#3b82f6" dot={false} />
          <Line yAxisId="left" dataKey="Sell" stroke="#10b981" dot={false} />
          <Line yAxisId="left" dataKey="MCV" stroke="#f59e0b" dot={false} />
          <Line yAxisId="right" dataKey="MCP" stroke="#ef4444" dot={false} />
          {snapshot.interval !== "15min" && <Line yAxisId="right" dataKey="Weighted MCP" stroke="#8b5cf6" dot={false} />}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
};

// ---------- Helpers ----------

function chartLabel(interval: IntervalType, r: any) {
  switch (interval) {
    case "15min": return `${r.date} ${r.timeBlock?.split(" - ")[0] || ""}`;
    case "hourly": return `${r.date} ${String(r.hour).padStart(2, "0")}h`;
    case "daily": return r.date;
    case "weekly": return `${r.year} W${r.week}`;
    case "monthly": return `${r.monthLabel} ${r.year}`;
    case "yearly": return r.yearLabel;
  }
}

function getColumnHeaders(interval: IntervalType): string[] {
  switch (interval) {
    case "15min":
      return ["Date","Hour","Session ID","Time Block","Purchase Bid (MW)","Sell Bid (MW)","MCV (MW)","Final Scheduled Volume (MW)","MCP (Rs/MWh)"];
    case "hourly":
      return ["Date","Hour","Purchase Bid (MWh)","Sell Bid (MWh)","MCV (MWh)","Final Scheduled Volume (MWh)","MCP (Rs/MWh)","Weighted MCP (Rs/MWh)"];
    case "daily":
      return ["Date","Purchase Bid (MWh)","Sell Bid (MWh)","MCV (MWh)","Final Scheduled Volume (MWh)","MCP (Rs/MWh)","Weighted MCP (Rs/MWh)"];
    case "weekly":
      return ["Year","Week","Purchase Bid (MWh)","Sell Bid (MWh)","MCV (MWh)","Final Scheduled Volume (MWh)","MCP (Rs/MWh)","Weighted MCP (Rs/MWh)"];
    case "monthly":
      return ["Year","Month","Purchase Bid (MWh)","Sell Bid (MWh)","MCV (MWh)","Final Scheduled Volume (MWh)","MCP (Rs/MWh)","Weighted MCP (Rs/MWh)"];
    case "yearly":
      return ["Year","Purchase Bid (MWh)","Sell Bid (MWh)","MCV (MWh)","Final Scheduled Volume (MWh)","MCP (Rs/MWh)","Weighted MCP (Rs/MWh)"];
  }
}

function renderRowCells(interval: IntervalType, r: any) {
  const values: any[] =
    interval === "15min" ? [r.date, (r.hour ?? 0) + 1, r.sessionId, r.timeBlock, r.purchaseBidMW, r.sellBidMW, r.mcvMW, r.finalScheduledMW, r.mcpRsMWh]
    : interval === "hourly" ? [r.date, (r.hour ?? 0) + 1, r.purchaseBidMW, r.sellBidMW, r.mcvMW, r.finalScheduledMW, r.mcpRsMWh, r.weightedMcp]
    : interval === "daily" ? [r.date, r.purchaseBidMW, r.sellBidMW, r.mcvMW, r.finalScheduledMW, r.mcpRsMWh, r.weightedMcp]
    : interval === "weekly" ? [r.year, r.week, r.purchaseBidMW, r.sellBidMW, r.mcvMW, r.finalScheduledMW, r.mcpRsMWh, r.weightedMcp]
    : interval === "monthly" ? [r.year, r.monthLabel, r.purchaseBidMW, r.sellBidMW, r.mcvMW, r.finalScheduledMW, r.mcpRsMWh, r.weightedMcp]
    : [r.yearLabel, r.purchaseBidMW, r.sellBidMW, r.mcvMW, r.finalScheduledMW, r.mcpRsMWh, r.weightedMcp];
  return values.map((v, i) => (
    <TableCell key={i} className="text-xs tabular-nums">{typeof v === "number" ? numFmt(v) : v}</TableCell>
  ));
}

function buildExportPayload(snapshot: Snapshot): { headers: string[]; data: (string | number)[][] } {
  const headers = getColumnHeaders(snapshot.interval);
  const data = (snapshot.rows as any[]).map((r) => {
    switch (snapshot.interval) {
      case "15min": return [r.date, (r.hour ?? 0) + 1, r.sessionId, r.timeBlock, r.purchaseBidMW, r.sellBidMW, r.mcvMW, r.finalScheduledMW, r.mcpRsMWh];
      case "hourly": return [r.date, (r.hour ?? 0) + 1, r.purchaseBidMW, r.sellBidMW, r.mcvMW, r.finalScheduledMW, r.mcpRsMWh, r.weightedMcp];
      case "daily": return [r.date, r.purchaseBidMW, r.sellBidMW, r.mcvMW, r.finalScheduledMW, r.mcpRsMWh, r.weightedMcp];
      case "weekly": return [r.year, r.week, r.purchaseBidMW, r.sellBidMW, r.mcvMW, r.finalScheduledMW, r.mcpRsMWh, r.weightedMcp];
      case "monthly": return [r.year, r.monthLabel, r.purchaseBidMW, r.sellBidMW, r.mcvMW, r.finalScheduledMW, r.mcpRsMWh, r.weightedMcp];
      case "yearly": return [r.yearLabel, r.purchaseBidMW, r.sellBidMW, r.mcvMW, r.finalScheduledMW, r.mcpRsMWh, r.weightedMcp];
    }
  });
  return { headers, data: data as (string | number)[][] };
}

export default MarketSnapshot;
