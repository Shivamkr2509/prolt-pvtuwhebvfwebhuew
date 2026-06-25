import { useState, useMemo } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ChevronLeft, ChevronRight, Search, Download } from "lucide-react";
import { getUnifiedAuditFeed, getAvailableStates } from "@/lib/techMockData";

const PAGE_SIZE = 20;

const MODULES = ["All", "LandedCost", "TOD", "BillConstants", "FPPA", "IEX"] as const;
const TARIFFS = ["All", "HV-1", "HV-2"] as const;
const SUPPLIES = ["All", "11kV", "33kV", "66kV", "132kV", "Above 11kV"] as const;

const moduleColor = (m: string) => {
  if (m === "LandedCost") return "bg-blue-500/15 text-blue-500 border-blue-500/30";
  if (m === "TOD") return "bg-amber-500/15 text-amber-500 border-amber-500/30";
  if (m === "BillConstants") return "bg-emerald-500/15 text-emerald-500 border-emerald-500/30";
  if (m === "IEX") return "bg-purple-500/15 text-purple-500 border-purple-500/30";
  return "bg-muted text-muted-foreground border-border";
};

const TechAuditLog = () => {
  const states = ["All", ...getAvailableStates()];
  const [search, setSearch] = useState("");
  const [moduleF, setModuleF] = useState<string>("All");
  const [stateF, setStateF] = useState<string>("All");
  const [tariffF, setTariffF] = useState<string>("All");
  const [supplyF, setSupplyF] = useState<string>("All");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [page, setPage] = useState(0);

  const all = useMemo(() => getUnifiedAuditFeed(), []);

  const filtered = useMemo(() => all.filter((r) => {
    if (moduleF !== "All" && r.module !== moduleF) return false;
    if (stateF !== "All" && r.state !== stateF) return false;
    if (tariffF !== "All" && r.tariffType !== tariffF) return false;
    if (supplyF !== "All" && r.supplyType !== supplyF) return false;
    if (fromDate && r.effectiveFrom < fromDate) return false;
    if (toDate && r.effectiveFrom > toDate) return false;
    if (search) {
      const q = search.toLowerCase();
      const hay = `${r.parameter} ${r.changedBy} ${r.remarks ?? ""} ${r.module} ${r.state}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  }), [all, moduleF, stateF, tariffF, supplyF, fromDate, toDate, search]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const paged = filtered.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);

  const fmt = (iso: string) => {
    const d = new Date(iso);
    return `${String(d.getDate()).padStart(2, "0")}-${String(d.getMonth() + 1).padStart(2, "0")}-${d.getFullYear()} ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
  };

  const exportCSV = () => {
    const rows = [
      ["Module", "State", "Tariff", "Supply", "Parameter", "Previous", "Updated", "Changed By", "Changed At", "Effective From", "Remarks"],
      ...filtered.map((r) => [
        r.module, r.state, r.tariffType ?? "", r.supplyType ?? "",
        r.parameter, r.oldValue, r.newValue,
        r.changedBy, fmt(r.changedAt), r.effectiveFrom, r.remarks ?? "",
      ]),
    ];
    const csv = rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = `audit-logs-${todayISO()}.csv`; a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Audit Logs</h1>
          <p className="text-sm text-muted-foreground mt-1">Unified change history across landed cost, TOD, bill constants, FPPA, IEX and tariff revisions.</p>
        </div>
        <Button variant="outline" size="sm" onClick={exportCSV} className="gap-1.5">
          <Download className="w-3.5 h-3.5" /> Export CSV
        </Button>
      </div>

      {/* Filters */}
      <Card className="p-3 bg-card/80 border-border/40">
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-2">
          <div className="relative col-span-2">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
            <Input placeholder="Search…" value={search} onChange={(e) => { setSearch(e.target.value); setPage(0); }} className="pl-9 h-8 text-xs" />
          </div>
          <Select value={moduleF} onValueChange={(v) => { setModuleF(v); setPage(0); }}>
            <SelectTrigger className="h-8 text-xs"><SelectValue placeholder="Module" /></SelectTrigger>
            <SelectContent>{MODULES.map((m) => <SelectItem key={m} value={m}>{m === "All" ? "All Modules" : m}</SelectItem>)}</SelectContent>
          </Select>
          <Select value={stateF} onValueChange={(v) => { setStateF(v); setPage(0); }}>
            <SelectTrigger className="h-8 text-xs"><SelectValue placeholder="State" /></SelectTrigger>
            <SelectContent>{states.map((s) => <SelectItem key={s} value={s}>{s === "All" ? "All States" : s}</SelectItem>)}</SelectContent>
          </Select>
          <Select value={tariffF} onValueChange={(v) => { setTariffF(v); setPage(0); }}>
            <SelectTrigger className="h-8 text-xs"><SelectValue placeholder="Tariff" /></SelectTrigger>
            <SelectContent>{TARIFFS.map((t) => <SelectItem key={t} value={t}>{t === "All" ? "All Tariffs" : t}</SelectItem>)}</SelectContent>
          </Select>
          <Select value={supplyF} onValueChange={(v) => { setSupplyF(v); setPage(0); }}>
            <SelectTrigger className="h-8 text-xs"><SelectValue placeholder="Supply" /></SelectTrigger>
            <SelectContent>{SUPPLIES.map((s) => <SelectItem key={s} value={s}>{s === "All" ? "All Supplies" : s}</SelectItem>)}</SelectContent>
          </Select>
          <Input type="date" value={fromDate} onChange={(e) => { setFromDate(e.target.value); setPage(0); }} className="h-8 text-xs" placeholder="From" />
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-2 mt-2">
          <Input type="date" value={toDate} onChange={(e) => { setToDate(e.target.value); setPage(0); }} className="h-8 text-xs col-start-1 lg:col-start-7" placeholder="To" />
        </div>
      </Card>

      <Card className="bg-card/80 border-border/40 overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Module</TableHead>
              <TableHead>State</TableHead>
              <TableHead>Tariff</TableHead>
              <TableHead>Supply</TableHead>
              <TableHead>Parameter</TableHead>
              <TableHead>Previous</TableHead>
              <TableHead>Updated</TableHead>
              <TableHead>Changed By</TableHead>
              <TableHead>Changed At</TableHead>
              <TableHead>Effective</TableHead>
              <TableHead>Remarks</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {paged.length === 0 && (
              <TableRow>
                <TableCell colSpan={11} className="text-center text-muted-foreground py-8 text-xs">No records match your filters.</TableCell>
              </TableRow>
            )}
            {paged.map((r) => (
              <TableRow key={r.id}>
                <TableCell><Badge variant="outline" className={`text-[10px] ${moduleColor(r.module)}`}>{r.module}</Badge></TableCell>
                <TableCell className="text-xs">{r.state}</TableCell>
                <TableCell className="text-xs">{r.tariffType || "—"}</TableCell>
                <TableCell className="text-xs">{r.supplyType || "—"}</TableCell>
                <TableCell className="text-xs max-w-[200px] truncate">{r.parameter}</TableCell>
                <TableCell className="text-xs tabular-nums text-muted-foreground">{r.oldValue}</TableCell>
                <TableCell className="text-xs tabular-nums font-semibold">{r.newValue}</TableCell>
                <TableCell className="text-xs">{r.changedBy}</TableCell>
                <TableCell className="text-xs tabular-nums text-muted-foreground whitespace-nowrap">{fmt(r.changedAt)}</TableCell>
                <TableCell className="text-xs tabular-nums">{r.effectiveFrom}</TableCell>
                <TableCell className="text-xs text-muted-foreground max-w-[160px] truncate">{r.remarks || "—"}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        {filtered.length > PAGE_SIZE && (
          <div className="flex items-center justify-between px-4 py-2 border-t border-border/40">
            <span className="text-xs text-muted-foreground">
              {page * PAGE_SIZE + 1}–{Math.min((page + 1) * PAGE_SIZE, filtered.length)} of {filtered.length}
            </span>
            <div className="flex gap-1">
              <Button variant="ghost" size="icon" className="w-7 h-7" disabled={page === 0} onClick={() => setPage(page - 1)}>
                <ChevronLeft className="w-4 h-4" />
              </Button>
              <Button variant="ghost" size="icon" className="w-7 h-7" disabled={page >= totalPages - 1} onClick={() => setPage(page + 1)}>
                <ChevronRight className="w-4 h-4" />
              </Button>
            </div>
          </div>
        )}
      </Card>
    </div>
  );
};

const todayISO = () => new Date().toISOString().slice(0, 10);

export default TechAuditLog;
