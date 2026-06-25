import { useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import {
  BarChart3, Search, Trophy, Globe, Eye, TrendingUp, ChevronDown, ChevronRight, Filter,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  loadTickets, getAvgOnboardingDays, MOCK_EMPLOYEES, REGIONS,
  getRegionBreakdown, getStateBreakdown, getDiscomBreakdown,
  type OnboardingTicket, type RegionBreakdown,
} from "@/lib/salesRBACData";
import CustomerTimeline from "@/components/employee/sales/CustomerTimeline";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RTooltip, Cell,
} from "recharts";

const NationalAnalytics = () => {
  const tickets = useMemo(() => loadTickets(), []);
  const [globalSearch, setGlobalSearch] = useState("");
  const [selectedTicket, setSelectedTicket] = useState<OnboardingTicket | null>(null);
  const [expandedRegions, setExpandedRegions] = useState<Record<string, boolean>>({});
  const [regionFilter, setRegionFilter] = useState<string>("all");
  const [stateFilter, setStateFilter] = useState<string>("all");
  const [discomFilter, setDiscomFilter] = useState<string>("all");

  // Filtered tickets
  const filteredTickets = useMemo(() => {
    let result = tickets;
    if (regionFilter !== "all") result = result.filter(t => t.region === regionFilter);
    if (stateFilter !== "all") result = result.filter(t => t.state === stateFilter);
    if (discomFilter !== "all") result = result.filter(t => t.discom === discomFilter);
    return result;
  }, [tickets, regionFilter, stateFilter, discomFilter]);

  const availableStates = useMemo(() => {
    const base = regionFilter !== "all" ? tickets.filter(t => t.region === regionFilter) : tickets;
    return [...new Set(base.map(t => t.state))].sort();
  }, [tickets, regionFilter]);

  const availableDiscoms = useMemo(() => {
    let base = tickets;
    if (regionFilter !== "all") base = base.filter(t => t.region === regionFilter);
    if (stateFilter !== "all") base = base.filter(t => t.state === stateFilter);
    return [...new Set(base.map(t => t.discom))].sort();
  }, [tickets, regionFilter, stateFilter]);

  // Region breakdown with hierarchy
  const regionData = useMemo(() => getRegionBreakdown(filteredTickets), [filteredTickets]);
  const stateData = useMemo(() => getStateBreakdown(filteredTickets), [filteredTickets]);
  const discomData = useMemo(() => getDiscomBreakdown(filteredTickets), [filteredTickets]);

  // Global search results
  const searchResults = useMemo(() => {
    if (!globalSearch.trim()) return [];
    const q = globalSearch.toLowerCase();
    return tickets.filter(t =>
      t.customerName.toLowerCase().includes(q) ||
      t.id.toLowerCase().includes(q) ||
      t.assigneeName.toLowerCase().includes(q)
    );
  }, [tickets, globalSearch]);

  const chartData = regionData.map(r => ({ name: r.region, velocity: r.avgTAT || 0, onboarded: r.onboarded, total: r.total }));
  const stateLoadChart = stateData.map(s => ({ name: s.state.split(" ")[0], load: s.totalLoadMW, onbLoad: s.onboardedLoadMW }));

  const toggleRegion = (region: string) => {
    setExpandedRegions(prev => ({ ...prev, [region]: !prev[region] }));
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div>
          <h1 className="text-xl font-bold text-foreground">National Analytics</h1>
          <p className="text-xs text-muted-foreground">Sales Head — Full Visibility</p>
        </div>
        <div className="relative">
          <Globe className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
          <Input
            className="h-9 pl-8 text-xs w-64"
            placeholder="Global search: customer, ticket, CRM..."
            value={globalSearch}
            onChange={e => setGlobalSearch(e.target.value)}
          />
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex items-center gap-2 flex-wrap">
        <Filter className="w-4 h-4 text-muted-foreground" />
        <Select value={regionFilter} onValueChange={v => { setRegionFilter(v); setStateFilter("all"); setDiscomFilter("all"); }}>
          <SelectTrigger className="h-8 text-xs w-[140px]"><SelectValue placeholder="All Regions" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all" className="text-xs">All Regions</SelectItem>
            {Object.keys(REGIONS).map(r => <SelectItem key={r} value={r} className="text-xs">{r}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={stateFilter} onValueChange={v => { setStateFilter(v); setDiscomFilter("all"); }}>
          <SelectTrigger className="h-8 text-xs w-[160px]"><SelectValue placeholder="All States" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all" className="text-xs">All States</SelectItem>
            {availableStates.map(s => <SelectItem key={s} value={s} className="text-xs">{s}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={discomFilter} onValueChange={setDiscomFilter}>
          <SelectTrigger className="h-8 text-xs w-[140px]"><SelectValue placeholder="All DISCOMs" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all" className="text-xs">All DISCOMs</SelectItem>
            {availableDiscoms.map(d => <SelectItem key={d} value={d} className="text-xs">{d}</SelectItem>)}
          </SelectContent>
        </Select>
        <Badge variant="outline" className="text-xs">{filteredTickets.length} tickets</Badge>
      </div>

      {/* Global search results */}
      {globalSearch.trim() && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Search Results ({searchResults.length})</CardTitle>
          </CardHeader>
          <CardContent>
            {searchResults.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-4">No results found</p>
            ) : (
              <div className="max-h-[400px] overflow-y-auto overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="text-xs">ID</TableHead>
                      <TableHead className="text-xs">Customer</TableHead>
                      <TableHead className="text-xs">Stage</TableHead>
                      <TableHead className="text-xs">CRM</TableHead>
                      <TableHead className="text-xs">Region</TableHead>
                      <TableHead className="text-xs">State</TableHead>
                      <TableHead className="text-xs text-right">Action</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {searchResults.slice(0, 20).map(t => (
                      <TableRow key={t.id}>
                        <TableCell className="text-xs font-mono">{t.id}</TableCell>
                        <TableCell className="text-xs font-medium">{t.customerName}</TableCell>
                        <TableCell><Badge variant="outline" className="text-[10px]">{t.currentStage}</Badge></TableCell>
                        <TableCell className="text-xs">{t.assigneeName}</TableCell>
                        <TableCell className="text-xs">{t.region}</TableCell>
                        <TableCell className="text-xs">{t.state}</TableCell>
                        <TableCell className="text-right">
                          <Button size="sm" variant="ghost" className="h-7 text-xs gap-1" onClick={() => setSelectedTicket(t)}>
                            <Eye className="w-3 h-3" /> History
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Charts Row */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Region Comparison */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-secondary" /> Region Comparison (Avg TAT)
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} className="fill-muted-foreground" />
                <YAxis tick={{ fontSize: 11 }} className="fill-muted-foreground" label={{ value: "Days", angle: -90, position: "insideLeft", style: { fontSize: 10 } }} />
                <RTooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8, fontSize: 12 }} />
                <Bar dataKey="velocity" name="Avg TAT (d)" fill="hsl(var(--secondary))" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* State Load Contribution */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-secondary" /> State Load Contribution (MW)
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={stateLoadChart} layout="vertical" margin={{ left: 10, right: 20 }}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                <XAxis type="number" tick={{ fontSize: 11 }} />
                <YAxis type="category" dataKey="name" tick={{ fontSize: 11 }} width={70} />
                <RTooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8, fontSize: 12 }} />
                <Bar dataKey="load" name="Total Load" fill="hsl(var(--secondary) / 0.6)" stackId="a" />
                <Bar dataKey="onbLoad" name="Onboarded Load" fill="hsl(142 70% 45%)" stackId="b" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* 3-Level Hierarchy Table */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium flex items-center gap-2">
            <Globe className="w-4 h-4 text-secondary" /> Region → State → DISCOM Hierarchy
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="max-h-[400px] overflow-y-auto overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="text-xs w-8"></TableHead>
                  <TableHead className="text-xs">Level</TableHead>
                  <TableHead className="text-xs text-center">Total</TableHead>
                  <TableHead className="text-xs text-center">Onboarded</TableHead>
                  <TableHead className="text-xs text-center">In Progress</TableHead>
                  <TableHead className="text-xs text-center">Load (MW)</TableHead>
                  <TableHead className="text-xs text-center">Avg TAT</TableHead>
                  <TableHead className="text-xs text-center">Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {regionData.map(r => {
                  const isExpanded = expandedRegions[r.region];
                  return (
                    <>
                      <TableRow key={r.region} className="cursor-pointer hover:bg-muted/20" onClick={() => toggleRegion(r.region)}>
                        <TableCell className="px-2">
                          {isExpanded ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
                        </TableCell>
                        <TableCell className="text-xs font-semibold">{r.region}</TableCell>
                        <TableCell className="text-xs text-center tabular-nums">{r.total}</TableCell>
                        <TableCell className="text-xs text-center tabular-nums text-emerald-600 font-medium">{r.onboarded}</TableCell>
                        <TableCell className="text-xs text-center tabular-nums">{r.inProgress}</TableCell>
                        <TableCell className="text-xs text-center tabular-nums font-medium">{r.totalLoadMW}</TableCell>
                        <TableCell className="text-xs text-center tabular-nums">{r.avgTAT}d</TableCell>
                        <TableCell className="text-center">
                          <Badge className={cn("text-[10px]", r.status === "Good" ? "bg-emerald-500/15 text-emerald-600" : r.status === "Warning" ? "bg-amber-500/15 text-amber-600" : "bg-destructive/15 text-destructive")}>{r.status}</Badge>
                        </TableCell>
                      </TableRow>
                      {isExpanded && r.states.map(s => {
                        const stateDiscoms = getDiscomBreakdown(filteredTickets.filter(t => t.state === s.state));
                        return (
                          <>
                            <TableRow key={`s-${s.state}`} className="bg-muted/10">
                              <TableCell></TableCell>
                              <TableCell className="text-xs text-muted-foreground pl-6">↳ {s.state}</TableCell>
                              <TableCell className="text-xs text-center tabular-nums">{s.total}</TableCell>
                              <TableCell className="text-xs text-center tabular-nums text-emerald-600">{s.onboarded}</TableCell>
                              <TableCell className="text-xs text-center tabular-nums">{s.inProgress}</TableCell>
                              <TableCell className="text-xs text-center tabular-nums">{s.totalLoadMW}</TableCell>
                              <TableCell className="text-xs text-center tabular-nums">{s.avgTAT}d</TableCell>
                              <TableCell className="text-center">
                                <Badge className={cn("text-[9px]", s.status === "Good" ? "bg-emerald-500/15 text-emerald-600" : s.status === "Warning" ? "bg-amber-500/15 text-amber-600" : "bg-destructive/15 text-destructive")}>{s.status}</Badge>
                              </TableCell>
                            </TableRow>
                            {stateDiscoms.map(d => (
                              <TableRow key={`d-${d.discom}`} className="bg-muted/5">
                                <TableCell></TableCell>
                                <TableCell className="text-[11px] text-muted-foreground/70 pl-12">⤷ {d.discom}</TableCell>
                                <TableCell className="text-[11px] text-center tabular-nums">{d.total}</TableCell>
                                <TableCell className="text-[11px] text-center tabular-nums text-emerald-600">{d.onboarded}</TableCell>
                                <TableCell className="text-[11px] text-center tabular-nums">{d.inProgress}</TableCell>
                                <TableCell className="text-[11px] text-center tabular-nums">{d.loadMW}</TableCell>
                                <TableCell className="text-[11px] text-center">—</TableCell>
                                <TableCell></TableCell>
                              </TableRow>
                            ))}
                          </>
                        );
                      })}
                    </>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* Leaderboards */}
      <div className="grid md:grid-cols-2 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <Trophy className="w-4 h-4 text-amber-500" /> Region Leaderboard
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="text-xs">#</TableHead>
                  <TableHead className="text-xs">Region</TableHead>
                  <TableHead className="text-xs text-center">Active</TableHead>
                  <TableHead className="text-xs text-center">Onboarded</TableHead>
                  <TableHead className="text-xs text-center">Velocity</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {regionData.map((r, i) => (
                  <TableRow key={r.region}>
                    <TableCell className="text-xs font-bold">{i + 1}</TableCell>
                    <TableCell className="text-xs font-medium">{r.region}</TableCell>
                    <TableCell className="text-xs text-center tabular-nums">{r.inProgress}</TableCell>
                    <TableCell className="text-xs text-center tabular-nums">{r.onboarded}</TableCell>
                    <TableCell className="text-xs text-center tabular-nums font-bold">{r.avgTAT || "—"}d</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-secondary" /> State Leaderboard
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="text-xs">#</TableHead>
                  <TableHead className="text-xs">State</TableHead>
                  <TableHead className="text-xs text-center">Active</TableHead>
                  <TableHead className="text-xs text-center">Onboarded</TableHead>
                  <TableHead className="text-xs text-center">Velocity</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {stateData.map((s, i) => (
                  <TableRow key={s.state}>
                    <TableCell className="text-xs font-bold">{i + 1}</TableCell>
                    <TableCell className="text-xs font-medium">{s.state}</TableCell>
                    <TableCell className="text-xs text-center tabular-nums">{s.inProgress}</TableCell>
                    <TableCell className="text-xs text-center tabular-nums">{s.onboarded}</TableCell>
                    <TableCell className="text-xs text-center tabular-nums font-bold">{s.avgTAT || "—"}d</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>

      {/* Timeline Modal */}
      {selectedTicket && (
        <Dialog open={!!selectedTicket} onOpenChange={() => setSelectedTicket(null)}>
          <DialogContent className="max-w-lg max-h-[80vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="text-base">{selectedTicket.customerName} — Full Audit Trail</DialogTitle>
            </DialogHeader>
            <CustomerTimeline notes={selectedTicket.actionNotes} />
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
};

export default NationalAnalytics;
