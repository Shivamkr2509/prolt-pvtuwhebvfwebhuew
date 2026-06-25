import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { MOCK_TRADE_RECORDS, OPS_ALL_STATES, getDiscomsForState } from "@/lib/opsRBACData";
import { useOpsTickets } from "@/contexts/OpsTicketContext";
import { Globe, Search, Filter } from "lucide-react";

const TradeMonitorHub = () => {
  const [stateFilter, setStateFilter] = useState("all");
  const [discomFilter, setDiscomFilter] = useState("all");
  const [searchTerm, setSearchTerm] = useState("");
  const { oaTickets } = useOpsTickets();

  const discoms = stateFilter !== "all" ? getDiscomsForState(stateFilter) : [];

  // Merge trade + ticket data for full view
  const tradeRows = MOCK_TRADE_RECORDS.map(tr => {
    const ticket = oaTickets.find(t => t.customerName === tr.customerName);
    return { ...tr, activeTrades: ticket ? 1 : 0, loadMW: ticket?.sanctionedLoadMW || tr.volumeMW };
  });

  const filtered = tradeRows.filter(row => {
    if (stateFilter !== "all" && row.state !== stateFilter) return false;
    if (discomFilter !== "all" && row.discom !== discomFilter) return false;
    if (searchTerm && !row.customerName.toLowerCase().includes(searchTerm.toLowerCase())) return false;
    return true;
  });

  // State-level heatmap data
  const stateVolumes = new Map<string, number>();
  MOCK_TRADE_RECORDS.forEach(tr => {
    stateVolumes.set(tr.state, (stateVolumes.get(tr.state) || 0) + tr.volumeMW);
  });
  const maxVol = Math.max(...stateVolumes.values(), 1);
  const stateHeatData = Array.from(stateVolumes.entries()).map(([state, vol]) => ({
    state, vol, intensity: vol / maxVol,
  })).sort((a, b) => b.vol - a.vol);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground font-outfit">Trade Monitoring Hub</h1>
        <p className="text-sm text-muted-foreground">Geographical trade volume tracking & drill-down</p>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3 items-center">
        <div className="flex items-center gap-2">
          <Filter className="w-4 h-4 text-muted-foreground" />
          <Select value={stateFilter} onValueChange={(v) => { setStateFilter(v); setDiscomFilter("all"); }}>
            <SelectTrigger className="w-44 h-9 text-xs"><SelectValue placeholder="All States" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All States</SelectItem>
              {OPS_ALL_STATES.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        {discoms.length > 0 && (
          <Select value={discomFilter} onValueChange={setDiscomFilter}>
            <SelectTrigger className="w-36 h-9 text-xs"><SelectValue placeholder="All DISCOMs" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All DISCOMs</SelectItem>
              {discoms.map(d => <SelectItem key={d} value={d}>{d}</SelectItem>)}
            </SelectContent>
          </Select>
        )}
        <div className="relative flex-1 max-w-xs">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input value={searchTerm} onChange={e => setSearchTerm(e.target.value)} placeholder="Search customer..." className="pl-9 h-9 text-xs" />
        </div>
      </div>

      {/* State Heatmap */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base flex items-center gap-2"><Globe className="w-4 h-4" /> Trade Volume Heatmap (by State)</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {stateHeatData.map(sh => (
              <div
                key={sh.state}
                className="rounded-lg p-3 border border-border/60 cursor-pointer hover:border-secondary/50 transition-all"
                style={{ backgroundColor: `hsl(var(--secondary) / ${0.1 + sh.intensity * 0.4})` }}
                onClick={() => { setStateFilter(sh.state); setDiscomFilter("all"); }}
              >
                <p className="text-xs font-medium text-foreground truncate">{sh.state}</p>
                <p className="text-lg font-bold font-mono text-foreground">{sh.vol} MW</p>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Trade Table */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Trade Records ({filtered.length})</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="text-xs">Customer</TableHead>
                  <TableHead className="text-xs">DISCOM</TableHead>
                  <TableHead className="text-xs">State</TableHead>
                  <TableHead className="text-xs text-right">Volume (MW)</TableHead>
                  <TableHead className="text-xs text-right">Savings (₹L)</TableHead>
                  <TableHead className="text-xs text-center">Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map(row => (
                  <TableRow key={row.id} className="hover:bg-muted/50 cursor-pointer">
                    <TableCell className="text-sm font-medium">{row.customerName}</TableCell>
                    <TableCell className="text-xs font-mono text-muted-foreground">{row.discom}</TableCell>
                    <TableCell className="text-xs">{row.state}</TableCell>
                    <TableCell className="text-sm text-right font-mono">{row.volumeMW}</TableCell>
                    <TableCell className="text-sm text-right font-mono">{row.savingsLakhs > 0 ? `₹${row.savingsLakhs}` : "—"}</TableCell>
                    <TableCell className="text-center">
                      <Badge className={`text-[10px] ${
                        row.status === "Executed" ? "bg-emerald-500/15 text-emerald-700 border-emerald-500/30" :
                        row.status === "Pending" ? "bg-amber-500/15 text-amber-700 border-amber-500/30" :
                        "bg-destructive/15 text-destructive border-destructive/30"
                      }`}>{row.status}</Badge>
                    </TableCell>
                  </TableRow>
                ))}
                {filtered.length === 0 && (
                  <TableRow><TableCell colSpan={6} className="text-center text-sm text-muted-foreground py-8">No trades match filters</TableCell></TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default TradeMonitorHub;
