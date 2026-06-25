import { useState, useMemo } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { ChevronLeft, ChevronRight, Search, CalendarIcon } from "lucide-react";
import { getHighValueActivityLogs, getEmployeeAuth, type ActivityLogEntry } from "@/lib/employeeAuth";
import { getSeedAuditLogs } from "@/lib/seedAuditData";
import DiffPopover from "@/components/employee/tech/DiffPopover";
import { format } from "date-fns";
import { cn } from "@/lib/utils";

const statusColor = (s: string) => {
  if (s === "success") return "bg-green-500/15 text-green-500 border-green-500/30";
  if (s === "failed") return "bg-destructive/15 text-destructive border-destructive/30";
  return "bg-warning/15 text-warning border-warning/30";
};

const ROLE_CATEGORIES: Record<string, string[]> = {
  "Sales CRM": ["All", "Ticket-Status", "Workflow", "Document", "Customer-Onboarding"],
  "State Head": ["All", "Assignment", "Approval", "Escalation", "Ticket-Status"],
  "Regional Head": ["All", "Monitoring", "Reassignment", "Override", "Escalation"],
  "Sales Head": ["All", "Global-Override", "Reassignment", "Priority-Change", "Escalation"],
};

const DEFAULT_CATEGORIES = ["All", "Tech-LandedCost", "Tech-TOD", "Tech-TOD-History", "Tech-BillCalc", "Tech-MCP", "Tech-Documents", "Tech-StateConfig", "Invoice-Overdue"] as const;

const PAGE_SIZE = 20;

const UnifiedAuditLog = () => {
  const [search, setSearch] = useState("");
  const [catFilter, setCatFilter] = useState("All");
  const [actionFilter, setActionFilter] = useState("All");
  const [dateFrom, setDateFrom] = useState<Date | undefined>(undefined);
  const [dateTo, setDateTo] = useState<Date | undefined>(undefined);
  const [page, setPage] = useState(0);

  const auth = getEmployeeAuth();
  const role = auth?.role || "";
  const categoryOptions = ROLE_CATEGORIES[role] || [...DEFAULT_CATEGORIES];

  const allLogs = useMemo(() => {
    if (!auth) return [];
    const realLogs = getHighValueActivityLogs().filter(l => l.employeeId === auth.id);
    const seedLogs = getSeedAuditLogs(auth.id);
    const merged = [...realLogs];
    const existingIds = new Set(realLogs.map(l => l.id));
    for (const s of seedLogs) {
      if (!existingIds.has(s.id)) merged.push(s);
    }
    return merged.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  }, []);

  // Derive unique action types for filter
  const actionOptions = useMemo(() => {
    const actions = new Set(allLogs.map(l => l.actionType));
    return ["All", ...Array.from(actions).sort()];
  }, [allLogs]);

  const filtered = useMemo(() =>
    allLogs.filter((l) => {
      if (catFilter !== "All" && l.category !== catFilter) return false;
      if (actionFilter !== "All" && l.actionType !== actionFilter) return false;
      if (dateFrom) {
        const logDate = new Date(l.timestamp);
        const from = new Date(dateFrom);
        from.setHours(0, 0, 0, 0);
        if (logDate < from) return false;
      }
      if (dateTo) {
        const logDate = new Date(l.timestamp);
        const to = new Date(dateTo);
        to.setHours(23, 59, 59, 999);
        if (logDate > to) return false;
      }
      if (search && !(l.actionType.toLowerCase().includes(search.toLowerCase()) || l.object.toLowerCase().includes(search.toLowerCase()))) return false;
      return true;
    }), [allLogs, search, catFilter, actionFilter, dateFrom, dateTo]
  );

  const totalPages = Math.ceil(filtered.length / PAGE_SIZE);
  const paged = filtered.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);

  const formatTime = (iso: string) => {
    const d = new Date(iso);
    return `${String(d.getDate()).padStart(2, "0")}-${String(d.getMonth() + 1).padStart(2, "0")}-${d.getFullYear()} ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}:${String(d.getSeconds()).padStart(2, "0")}`;
  };

  const clearDateFilters = () => {
    setDateFrom(undefined);
    setDateTo(undefined);
    setPage(0);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Audit Log</h1>
        <p className="text-sm text-muted-foreground mt-1">High-value ledger of all configuration changes, state edits, TOD/bill updates, and customer status transitions</p>
      </div>

      {/* Filters */}
      <div className="flex items-center gap-3 flex-wrap">
        <div className="relative flex-1 max-w-xs">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
          <Input placeholder="Search action or object..." value={search} onChange={(e) => { setSearch(e.target.value); setPage(0); }} className="pl-9 h-8 text-xs" />
        </div>
        <Select value={catFilter} onValueChange={(v) => { setCatFilter(v); setPage(0); }}>
          <SelectTrigger className="w-44 h-8 text-xs">
            <SelectValue placeholder="Category" />
          </SelectTrigger>
          <SelectContent>
            {categoryOptions.map((c) => (
              <SelectItem key={c} value={c}>{c === "All" ? "All Categories" : c}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={actionFilter} onValueChange={(v) => { setActionFilter(v); setPage(0); }}>
          <SelectTrigger className="w-48 h-8 text-xs">
            <SelectValue placeholder="Action" />
          </SelectTrigger>
          <SelectContent>
            {actionOptions.map((a) => (
              <SelectItem key={a} value={a}>{a === "All" ? "All Actions" : a}</SelectItem>
            ))}
          </SelectContent>
        </Select>

        {/* Date filters on right */}
        <div className="flex items-center gap-2 ml-auto">
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="outline" size="sm" className={cn("h-8 text-xs gap-1.5", !dateFrom && "text-muted-foreground")}>
                <CalendarIcon className="w-3.5 h-3.5" />
                {dateFrom ? format(dateFrom, "dd MMM yyyy") : "From"}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="end">
              <Calendar mode="single" selected={dateFrom} onSelect={(d) => { setDateFrom(d); setPage(0); }} className="p-3 pointer-events-auto" />
            </PopoverContent>
          </Popover>
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="outline" size="sm" className={cn("h-8 text-xs gap-1.5", !dateTo && "text-muted-foreground")}>
                <CalendarIcon className="w-3.5 h-3.5" />
                {dateTo ? format(dateTo, "dd MMM yyyy") : "To"}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="end">
              <Calendar mode="single" selected={dateTo} onSelect={(d) => { setDateTo(d); setPage(0); }} className="p-3 pointer-events-auto" />
            </PopoverContent>
          </Popover>
          {(dateFrom || dateTo) && (
            <Button variant="ghost" size="sm" className="h-8 text-xs" onClick={clearDateFilters}>Clear</Button>
          )}
        </div>
      </div>

      <Card className="bg-card/80 border-border/40 overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Timestamp</TableHead>
              <TableHead>Category</TableHead>
              <TableHead>Action</TableHead>
              <TableHead>Details</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-center">Diff</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {paged.map((log) => (
              <TableRow key={log.id}>
                <TableCell className="text-xs tabular-nums text-muted-foreground whitespace-nowrap">{formatTime(log.timestamp)}</TableCell>
                <TableCell>
                  {log.category ? (
                    <Badge variant="outline" className="text-[10px]">{log.category}</Badge>
                  ) : (
                    <span className="text-xs text-muted-foreground">—</span>
                  )}
                </TableCell>
                <TableCell className="text-sm font-medium">{log.actionType}</TableCell>
                <TableCell className="text-sm text-muted-foreground max-w-[300px] truncate">{log.object}</TableCell>
                <TableCell>
                  <Badge variant="outline" className={`text-xs capitalize ${statusColor(log.status)}`}>{log.status}</Badge>
                </TableCell>
                <TableCell className="text-center">
                  {(log.oldValue || log.newValue) ? (
                    <DiffPopover oldValue={log.oldValue} newValue={log.newValue} />
                  ) : (
                    <span className="text-xs text-muted-foreground">—</span>
                  )}
                </TableCell>
              </TableRow>
            ))}
            {paged.length === 0 && (
              <TableRow>
                <TableCell colSpan={6} className="text-center text-muted-foreground py-8">
                  No audit entries found matching your filters.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
        {totalPages > 1 && (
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

export default UnifiedAuditLog;
