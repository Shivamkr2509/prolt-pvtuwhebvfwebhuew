import { useState, useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Download, TrendingUp, Users, Zap, FileText, MessageSquare, CalendarIcon, PieChart as PieChartIcon, AlertTriangle, Filter, BarChart3, MapPin, Crown, Trophy, Globe } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, CartesianGrid } from "recharts";
import {
  MOCK_SALES_EMPLOYEES, ONBOARDING_VELOCITY_DATA, MOCK_TICKETS, getInteractionNotes,
  MOCK_PORTFOLIO_TRADES, MOCK_DROPPED_REASONS,
  getLeads, LEAD_STATUS_LABELS, type LeadStatus,
} from "@/lib/salesMockData";
import { getInvoices } from "@/lib/employeeMockData";
import {
  loadTickets, getVisibleTickets, getVisibleEmployees, getSalesRoleData,
  getDaysInCurrentStage, isTATBreached, MOCK_EMPLOYEES,
  getStateBreakdown, getStateHeadPerformance,
  getRegionBreakdown, getCRMPerformanceAll, getRegionalHeadPerformance,
  loadSupportTickets, getVisibleSupportTickets,
  type SalesRole, type CRMPerformance,
} from "@/lib/salesRBACData";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { format, subMonths } from "date-fns";
import jsPDF from "jspdf";
import { cn } from "@/lib/utils";

const DONUT_COLORS = ["hsl(var(--secondary))", "hsl(210 80% 55%)", "hsl(0 70% 55%)", "hsl(142 70% 45%)"];
const REASON_COLORS = ["hsl(var(--secondary))", "hsl(0 70% 55%)", "hsl(210 80% 55%)", "hsl(45 90% 55%)", "hsl(280 70% 55%)", "hsl(142 70% 45%)"];
const FUNNEL_COLORS = ["hsl(210 80% 55%)", "hsl(var(--secondary))", "hsl(45 90% 55%)", "hsl(280 70% 55%)", "hsl(142 70% 45%)", "hsl(0 70% 55%)"];

// Generate period options: last 12 months + quarters
const generatePeriodOptions = () => {
  const now = new Date();
  const options: { label: string; value: string }[] = [];
  for (let i = 0; i < 12; i++) {
    const d = subMonths(now, i);
    options.push({ label: format(d, "MMM yyyy"), value: format(d, "yyyy-MM") });
  }
  const currentQ = Math.ceil((now.getMonth() + 1) / 3);
  const currentYear = now.getFullYear();
  for (let q = currentQ; q >= 1; q--) {
    options.push({ label: `Q${q} ${currentYear}`, value: `${currentYear}-Q${q}` });
  }
  if (currentQ < 4) {
    for (let q = 4; q > currentQ; q--) {
      options.push({ label: `Q${q} ${currentYear - 1}`, value: `${currentYear - 1}-Q${q}` });
    }
  }
  return options;
};

const PERIOD_OPTIONS = generatePeriodOptions();

const ManagementInsights = () => {
  const [selectedPeriod, setSelectedPeriod] = useState(PERIOD_OPTIONS[0].value);
  const selectedPeriodLabel = PERIOD_OPTIONS.find(p => p.value === selectedPeriod)?.label || selectedPeriod;
  const invoices = useMemo(() => getInvoices(), []);
  const recentNotes = useMemo(() => getInteractionNotes().slice(0, 10), []);
  const [analyticsTab, setAnalyticsTab] = useState("region");

  // Role context
  const roleData = useMemo(() => getSalesRoleData(), []);
  const isRegionalPlus = roleData.salesRole === "regional_head" || roleData.salesRole === "sales_head";
  const isSalesHead = roleData.salesRole === "sales_head";

  // CRM Contribution data from RBAC tickets
  const crmContribution = useMemo(() => {
    const { salesRole, assignedState, assignedRegion, employeeId } = roleData;
    const rbacTickets = loadTickets();
    const visible = getVisibleTickets(rbacTickets, salesRole as SalesRole, employeeId, assignedState, assignedRegion);
    const employees = getVisibleEmployees(MOCK_EMPLOYEES, salesRole as SalesRole, assignedState, assignedRegion);
    const crms = employees.filter(e => e.salesRole === "sales_crm");

    return crms.map(crm => {
      const crmTickets = visible.filter(t => t.assigneeId === crm.id);
      const onboarded = crmTickets.filter(t => t.currentStage === "Active");
      const pipeline = crmTickets.filter(t => t.currentStage !== "Active" && !isTATBreached(t));
      const stuck = crmTickets.filter(t => t.currentStage !== "Active" && isTATBreached(t));
      const totalLoad = crmTickets.reduce((s, t) => s + t.sanctionedLoadMW, 0);
      const activeTATs = crmTickets.filter(t => t.currentStage !== "Active");
      const avgTAT = activeTATs.length > 0
        ? Math.round(activeTATs.reduce((s, t) => s + getDaysInCurrentStage(t), 0) / activeTATs.length)
        : 0;
      const conversionPct = crmTickets.length > 0 ? Math.round((onboarded.length / crmTickets.length) * 100) : 0;

      return {
        name: crm.name,
        id: crm.id,
        state: crm.assignedState,
        region: crm.assignedRegion,
        onboarded: onboarded.length,
        pipeline: pipeline.length,
        stuck: stuck.length,
        totalLoad,
        avgTAT,
        conversionPct,
      };
    });
  }, [roleData]);

  // State-level analytics
  const stateBreakdown = useMemo(() => {
    if (!isRegionalPlus) return [];
    const rbacTickets = loadTickets();
    const visible = getVisibleTickets(rbacTickets, roleData.salesRole as SalesRole, roleData.employeeId, roleData.assignedState, roleData.assignedRegion);
    return getStateBreakdown(visible);
  }, [isRegionalPlus, roleData]);

  const stateHeadPerf = useMemo(() => {
    if (!isRegionalPlus) return [];
    const rbacTickets = loadTickets();
    const visible = getVisibleTickets(rbacTickets, roleData.salesRole as SalesRole, roleData.employeeId, roleData.assignedState, roleData.assignedRegion);
    return getStateHeadPerformance(visible, MOCK_EMPLOYEES);
  }, [isRegionalPlus, roleData]);

  // Sales Head specific
  const regionBreakdown = useMemo(() => {
    if (!isSalesHead) return [];
    return getRegionBreakdown(loadTickets());
  }, [isSalesHead]);

  const allCRMPerformance = useMemo(() => {
    if (!isSalesHead) return [];
    return getCRMPerformanceAll(loadTickets());
  }, [isSalesHead]);

  const regionalHeadPerf = useMemo(() => {
    if (!isSalesHead) return [];
    return getRegionalHeadPerformance(loadTickets());
  }, [isSalesHead]);

  const [leaderboardMetric, setLeaderboardMetric] = useState<string>("onboardedLoadMW");

  const stateLeaderboard = useMemo(() => {
    if (!isRegionalPlus || stateBreakdown.length === 0) return [];
    return [...stateBreakdown].sort((a, b) => {
      if (leaderboardMetric === "onboardedLoadMW") return b.onboardedLoadMW - a.onboardedLoadMW;
      if (leaderboardMetric === "conversionPct") {
        const aPct = a.total > 0 ? a.onboarded / a.total : 0;
        const bPct = b.total > 0 ? b.onboarded / b.total : 0;
        return bPct - aPct;
      }
      return a.avgTAT - b.avgTAT;
    });
  }, [stateBreakdown, leaderboardMetric, isRegionalPlus]);

  const problemStates = useMemo(() => {
    if (!isRegionalPlus) return [];
    return stateBreakdown.filter(s => s.status === "Critical" || s.status === "Warning");
  }, [stateBreakdown, isRegionalPlus]);

  const stateBarData = useMemo(() => {
    if (!isRegionalPlus) return [];
    return stateBreakdown.map(s => ({
      name: s.state.split(" ")[0],
      onboarded: s.onboarded,
      pipeline: s.inProgress,
      stuck: s.stuck,
    }));
  }, [stateBreakdown, isRegionalPlus]);

  // Lead conversion funnel data
  const funnelData = useMemo(() => {
    const leads = getLeads();
    const statusCounts: Record<string, number> = {
      unassigned: 0, claimed: 0, contact_initiated: 0,
      awaiting_documents: 0, data_verified: 0, proposal_ready: 0,
    };
    leads.forEach(l => { statusCounts[l.status] = (statusCounts[l.status] || 0) + 1; });
    const stages: LeadStatus[] = ['unassigned', 'claimed', 'contact_initiated', 'awaiting_documents', 'data_verified', 'proposal_ready'];
    let cumulative = leads.length;
    return stages.map((s, i) => {
      const val = i === 0 ? cumulative : (cumulative -= statusCounts[stages[i - 1]]);
      return { name: LEAD_STATUS_LABELS[s], value: Math.max(val, statusCounts[s]), fill: FUNNEL_COLORS[i] };
    });
  }, []);

  const invoiceHealth = useMemo(() => {
    const counts = { generated: 0, due: 0, overdue: 0, paid: 0 };
    invoices.forEach(i => { counts[i.status]++; });
    return [
      { name: "Generated", value: counts.generated },
      { name: "Due", value: counts.due },
      { name: "Overdue", value: counts.overdue },
      { name: "Paid", value: counts.paid },
    ];
  }, [invoices]);

  const overdueCount = invoices.filter(i => i.status === "overdue").length;
  const totalTickets = MOCK_TICKETS.length;
  const closedTickets = MOCK_TICKETS.filter(t => t.status === "done").length;
  const engagementScore = totalTickets > 0 ? ((closedTickets / totalTickets) * 100).toFixed(0) : "0";
  const droppedCount = MOCK_DROPPED_REASONS.reduce((s, r) => s + r.count, 0);
  const totalActionables = totalTickets + droppedCount;
  const leakageRate = totalActionables > 0 ? ((droppedCount / totalActionables) * 100).toFixed(1) : "0";

  // Support ticket KPIs
  const supportTicketStats = useMemo(() => {
    const { salesRole, employeeId, assignedState, assignedRegion } = roleData;
    const allSupport = loadSupportTickets();
    const visible = getVisibleSupportTickets(allSupport, salesRole as SalesRole, employeeId, assignedState, assignedRegion);
    const open = visible.filter(t => t.status === "open" || t.status === "in_progress" || t.status === "awaiting_customer");
    const highPriority = open.filter(t => t.priority === "high");
    return { total: visible.length, open: open.length, highPriority: highPriority.length };
  }, [roleData]);

  const handleDownloadPDF = () => {
    const doc = new jsPDF();
    doc.setFontSize(18);
    doc.text("Prolt Monthly Sales Performance", 20, 25);
    doc.setFontSize(10);
    doc.text(`Generated: ${format(new Date(), "dd MMM yyyy · h:mm a")}`, 20, 33);
    doc.text(`Period: ${selectedPeriodLabel}`, 20, 40);
    doc.setFontSize(13);
    doc.text("Executive Summary", 20, 55);
    doc.setFontSize(10);
    const totalLoad = MOCK_SALES_EMPLOYEES.reduce((s, e) => s + e.totalLoadOnboarded, 0);
    const totalCustomers = MOCK_SALES_EMPLOYEES.reduce((s, e) => s + e.customersOnboarded, 0);
    doc.text(`Total Customers Onboarded: ${totalCustomers}`, 25, 63);
    doc.text(`Total Sanctioned Load Added: ${totalLoad} MW`, 25, 70);
    doc.text(`Lead Leakage Rate: ${leakageRate}%`, 25, 77);
    doc.save("Prolt_Monthly_Sales_Report.pdf");
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-3">
          <h1 className="text-2xl font-bold text-foreground">Management Insights</h1>
          <Badge variant="outline" className="text-xs gap-1.5 px-2.5 py-1">
            <CalendarIcon className="w-3 h-3" /> Period: {selectedPeriodLabel}
          </Badge>
        </div>
        <div className="flex items-center gap-3">
          <Select value={selectedPeriod} onValueChange={setSelectedPeriod}>
            <SelectTrigger className="w-[160px] h-9 text-sm">
              <SelectValue placeholder="Select period" />
            </SelectTrigger>
            <SelectContent>
              {PERIOD_OPTIONS.map(p => (
                <SelectItem key={p.value} value={p.value}>{p.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button onClick={handleDownloadPDF} variant="secondary" className="gap-2">
            <Download className="w-4 h-4" /> Download Report
          </Button>
        </div>
      </div>

      {/* Top KPI strip */}
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-4">
        <Card><CardContent className="p-4 text-center">
          <div className="text-xs text-muted-foreground mb-1">Total Load Onboarded</div>
          <div className="text-2xl font-bold tabular-nums">{MOCK_SALES_EMPLOYEES.reduce((s, e) => s + e.totalLoadOnboarded, 0)} MW</div>
        </CardContent></Card>
        <Card><CardContent className="p-4 text-center">
          <div className="text-xs text-muted-foreground mb-1">Customers Onboarded</div>
          <div className="text-2xl font-bold tabular-nums">{MOCK_SALES_EMPLOYEES.reduce((s, e) => s + e.customersOnboarded, 0)}</div>
        </CardContent></Card>
        <Card><CardContent className="p-4 text-center">
          <div className="text-xs text-muted-foreground mb-1">Engagement Score</div>
          <div className="text-2xl font-bold tabular-nums">{engagementScore}%</div>
        </CardContent></Card>
        <Card><CardContent className="p-4 text-center">
          <div className="text-xs text-muted-foreground mb-1">Lead Leakage Rate</div>
          <div className="text-2xl font-bold tabular-nums text-destructive">{leakageRate}%</div>
        </CardContent></Card>
        <Card><CardContent className="p-4 text-center">
          <div className="text-xs text-muted-foreground mb-1">Overdue Invoices</div>
          <div className="text-2xl font-bold tabular-nums text-destructive">{overdueCount}</div>
        </CardContent></Card>
        <Card><CardContent className="p-4 text-center">
          <div className="text-xs text-muted-foreground mb-1">Support Tickets (Open)</div>
          <div className="text-2xl font-bold tabular-nums">{supportTicketStats.open}
            <span className="text-xs font-normal text-muted-foreground ml-1">/ {supportTicketStats.total}</span>
          </div>
        </CardContent></Card>
        <Card><CardContent className="p-4 text-center">
          <div className="text-xs text-muted-foreground mb-1">High Priority Support</div>
          <div className={cn("text-2xl font-bold tabular-nums", supportTicketStats.highPriority > 0 ? "text-destructive" : "text-foreground")}>{supportTicketStats.highPriority}</div>
        </CardContent></Card>
      </div>

      {/* ═══ Sales Head: 3-Tab Hierarchy Analytics ═══ */}
      {isSalesHead && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <Globe className="w-4 h-4 text-secondary" /> Hierarchical Team Analytics
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Tabs value={analyticsTab} onValueChange={setAnalyticsTab}>
              <TabsList className="mb-4">
                <TabsTrigger value="region" className="text-xs gap-1.5"><Globe className="w-3 h-3" /> Region</TabsTrigger>
                <TabsTrigger value="state" className="text-xs gap-1.5"><MapPin className="w-3 h-3" /> State</TabsTrigger>
                <TabsTrigger value="crm" className="text-xs gap-1.5"><Users className="w-3 h-3" /> CRM</TabsTrigger>
              </TabsList>

              <TabsContent value="region">
                <div className="max-h-[400px] overflow-y-auto overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="text-xs">#</TableHead>
                        <TableHead className="text-xs">Region</TableHead>
                        <TableHead className="text-xs">Head</TableHead>
                        <TableHead className="text-xs text-center">Total</TableHead>
                        <TableHead className="text-xs text-center">Onboarded</TableHead>
                        <TableHead className="text-xs text-center">Stuck</TableHead>
                        <TableHead className="text-xs text-center">Load (MW)</TableHead>
                        <TableHead className="text-xs text-center">Conv %</TableHead>
                        <TableHead className="text-xs text-center">Avg TAT</TableHead>
                        <TableHead className="text-xs text-center">Status</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {regionBreakdown.map((r, i) => {
                        const rh = regionalHeadPerf.find(h => h.region === r.region);
                        const conv = r.total > 0 ? Math.round((r.onboarded / r.total) * 100) : 0;
                        return (
                          <TableRow key={r.region} className={cn(i === 0 && "bg-emerald-500/5")}>
                            <TableCell className="text-xs font-bold">{i + 1}</TableCell>
                            <TableCell className="text-xs font-medium">{r.region}</TableCell>
                            <TableCell className="text-xs text-muted-foreground">{rh?.name || "—"}</TableCell>
                            <TableCell className="text-xs text-center tabular-nums">{r.total}</TableCell>
                            <TableCell className="text-xs text-center tabular-nums text-emerald-600 font-medium">{r.onboarded}</TableCell>
                            <TableCell className="text-xs text-center tabular-nums">{r.stuck > 0 ? <span className="text-destructive font-bold">{r.stuck}</span> : "0"}</TableCell>
                            <TableCell className="text-xs text-center tabular-nums font-medium">{r.totalLoadMW}</TableCell>
                            <TableCell className="text-center">
                              <Badge className={cn("text-[10px]", conv >= 60 ? "bg-emerald-500/15 text-emerald-600" : conv >= 40 ? "bg-amber-500/15 text-amber-600" : "bg-destructive/15 text-destructive")}>{conv}%</Badge>
                            </TableCell>
                            <TableCell className="text-xs text-center tabular-nums">{r.avgTAT}d</TableCell>
                            <TableCell className="text-center">
                              <Badge className={cn("text-[10px]", r.status === "Good" ? "bg-emerald-500/15 text-emerald-600" : r.status === "Warning" ? "bg-amber-500/15 text-amber-600" : "bg-destructive/15 text-destructive")}>{r.status}</Badge>
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </div>
              </TabsContent>

              <TabsContent value="state">
                <div className="max-h-[400px] overflow-y-auto overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="text-xs">#</TableHead>
                        <TableHead className="text-xs">State</TableHead>
                        <TableHead className="text-xs text-center">Total</TableHead>
                        <TableHead className="text-xs text-center">Onboarded</TableHead>
                        <TableHead className="text-xs text-center">In Progress</TableHead>
                        <TableHead className="text-xs text-center">Stuck</TableHead>
                        <TableHead className="text-xs text-center">Load (MW)</TableHead>
                        <TableHead className="text-xs text-center">Onb. Load</TableHead>
                        <TableHead className="text-xs text-center">Avg TAT</TableHead>
                        <TableHead className="text-xs text-center">Status</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {stateBreakdown.map((s, i) => (
                        <TableRow key={s.state} className={cn(i === 0 && "bg-emerald-500/5", s.status === "Critical" && "bg-destructive/5")}>
                          <TableCell className="text-xs font-bold">{i + 1}</TableCell>
                          <TableCell className="text-xs font-medium">{s.state}</TableCell>
                          <TableCell className="text-xs text-center tabular-nums">{s.total}</TableCell>
                          <TableCell className="text-xs text-center tabular-nums text-emerald-600 font-medium">{s.onboarded}</TableCell>
                          <TableCell className="text-xs text-center tabular-nums">{s.inProgress}</TableCell>
                          <TableCell className="text-xs text-center tabular-nums">{s.stuck > 0 ? <span className="text-destructive font-bold">{s.stuck}</span> : "0"}</TableCell>
                          <TableCell className="text-xs text-center tabular-nums font-medium">{s.totalLoadMW}</TableCell>
                          <TableCell className="text-xs text-center tabular-nums text-emerald-600">{s.onboardedLoadMW}</TableCell>
                          <TableCell className="text-xs text-center tabular-nums">{s.avgTAT}d</TableCell>
                          <TableCell className="text-center">
                            <Badge className={cn("text-[10px]", s.status === "Good" ? "bg-emerald-500/15 text-emerald-600" : s.status === "Warning" ? "bg-amber-500/15 text-amber-600" : "bg-destructive/15 text-destructive")}>{s.status}</Badge>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </TabsContent>

              <TabsContent value="crm">
                <div className="max-h-[400px] overflow-y-auto overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="text-xs">#</TableHead>
                        <TableHead className="text-xs">CRM</TableHead>
                        <TableHead className="text-xs">State</TableHead>
                        <TableHead className="text-xs text-center">Assigned</TableHead>
                        <TableHead className="text-xs text-center">Onboarded</TableHead>
                        <TableHead className="text-xs text-center">Pipeline</TableHead>
                        <TableHead className="text-xs text-center">Stuck</TableHead>
                        <TableHead className="text-xs text-center">Load (MW)</TableHead>
                        <TableHead className="text-xs text-center">Avg TAT</TableHead>
                        <TableHead className="text-xs text-center">Conv %</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {allCRMPerformance.map((crm, i) => (
                        <TableRow key={crm.id} className={cn(i === 0 && "bg-emerald-500/5", crm.conversionPct < 30 && "bg-destructive/5")}>
                          <TableCell className="text-xs font-bold">{i + 1}</TableCell>
                          <TableCell className="text-xs font-medium">{crm.name}</TableCell>
                          <TableCell className="text-xs text-muted-foreground">{crm.state}</TableCell>
                          <TableCell className="text-xs text-center tabular-nums">{crm.assignedCustomers}</TableCell>
                          <TableCell className="text-xs text-center tabular-nums text-emerald-600 font-medium">{crm.onboarded}</TableCell>
                          <TableCell className="text-xs text-center tabular-nums">{crm.pipeline}</TableCell>
                          <TableCell className="text-xs text-center tabular-nums">{crm.stuck > 0 ? <span className="text-destructive font-bold">{crm.stuck}</span> : "0"}</TableCell>
                          <TableCell className="text-xs text-center tabular-nums font-medium">{crm.totalLoadMW}</TableCell>
                          <TableCell className="text-xs text-center tabular-nums">{crm.avgTAT}d</TableCell>
                          <TableCell className="text-center">
                            <Badge className={cn("text-[10px]", crm.conversionPct >= 70 ? "bg-emerald-500/15 text-emerald-600" : crm.conversionPct >= 40 ? "bg-amber-500/15 text-amber-600" : "bg-destructive/15 text-destructive")}>{crm.conversionPct}%</Badge>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
                {/* Underperformers */}
                {allCRMPerformance.filter(c => c.conversionPct < 40 || c.avgTAT > 3 || c.stuck > 1).length > 0 && (
                  <div className="mt-4 p-3 rounded-lg border border-destructive/30 bg-destructive/5">
                    <div className="text-xs font-medium text-destructive mb-2 flex items-center gap-1.5">
                      <AlertTriangle className="w-3.5 h-3.5" /> Underperformers
                    </div>
                    <div className="space-y-1">
                      {allCRMPerformance.filter(c => c.conversionPct < 40 || c.avgTAT > 3 || c.stuck > 1).map(c => (
                        <div key={c.id} className="flex items-center justify-between text-xs">
                          <span className="text-muted-foreground">{c.name} ({c.state})</span>
                          <div className="flex items-center gap-2">
                            {c.conversionPct < 40 && <Badge className="text-[9px] bg-destructive/15 text-destructive">Conv {c.conversionPct}%</Badge>}
                            {c.avgTAT > 3 && <Badge className="text-[9px] bg-amber-500/15 text-amber-600">TAT {c.avgTAT}d</Badge>}
                            {c.stuck > 1 && <Badge className="text-[9px] bg-destructive/15 text-destructive">{c.stuck} stuck</Badge>}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>
      )}

      {/* Lead Conversion Funnel */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-medium flex items-center gap-2">
            <Filter className="w-4 h-4 text-secondary" /> Lead Conversion Funnel
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-6">
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={funnelData} layout="vertical" margin={{ left: 20, right: 30 }}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-border/30" horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 11 }} />
                <YAxis type="category" dataKey="name" tick={{ fontSize: 11 }} width={130} />
                <Tooltip formatter={(value: number) => [`${value} leads`, 'Count']} />
                <Bar dataKey="value" radius={[0, 4, 4, 0]} fill="#14B8A6" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Onboarding Velocity */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium flex items-center gap-2"><TrendingUp className="w-4 h-4 text-secondary" /> Onboarding Velocity</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={ONBOARDING_VELOCITY_DATA}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-border/30" />
                <XAxis dataKey="stage" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} unit=" d" />
                <Tooltip />
                <Bar dataKey="avgDays" fill="hsl(var(--secondary))" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Reason Summary Chart */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <PieChartIcon className="w-4 h-4 text-secondary" /> Reason for Dropped / On-Hold
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-6">
              <ResponsiveContainer width={180} height={180}>
                <PieChart>
                  <Pie data={MOCK_DROPPED_REASONS} cx="50%" cy="50%" innerRadius={50} outerRadius={75} paddingAngle={3} dataKey="count" nameKey="reason">
                    {MOCK_DROPPED_REASONS.map((_, i) => <Cell key={i} fill={REASON_COLORS[i % REASON_COLORS.length]} />)}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
              <div className="space-y-2">
                {MOCK_DROPPED_REASONS.map((d, i) => (
                  <div key={d.reason} className="flex items-center gap-2 text-sm">
                    <div className="w-3 h-3 rounded-full" style={{ backgroundColor: REASON_COLORS[i % REASON_COLORS.length] }} />
                    <span className="text-muted-foreground">{d.reason}</span>
                    <span className="font-medium ml-auto tabular-nums">{d.count}</span>
                  </div>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Invoice Health Donut */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium flex items-center gap-2"><FileText className="w-4 h-4 text-secondary" /> Invoice Health</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-6">
              <ResponsiveContainer width={180} height={180}>
                <PieChart>
                  <Pie data={invoiceHealth} cx="50%" cy="50%" innerRadius={50} outerRadius={75} paddingAngle={3} dataKey="value">
                    {invoiceHealth.map((_, i) => <Cell key={i} fill={DONUT_COLORS[i]} />)}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
              <div className="space-y-2">
                {invoiceHealth.map((d, i) => (
                  <div key={d.name} className="flex items-center gap-2 text-sm">
                    <div className="w-3 h-3 rounded-full" style={{ backgroundColor: DONUT_COLORS[i] }} />
                    <span className="text-muted-foreground">{d.name}</span>
                    <span className="font-medium ml-auto tabular-nums">{d.value}</span>
                  </div>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Load Leadership */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium flex items-center gap-2"><Zap className="w-4 h-4 text-secondary" /> Load Leadership — Top 5</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="max-h-[400px] overflow-y-auto overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border">
                    <th className="text-left px-3 py-2 text-muted-foreground font-medium">Rank</th>
                    <th className="text-left px-3 py-2 text-muted-foreground font-medium">Employee</th>
                    <th className="text-right px-3 py-2 text-muted-foreground font-medium">Load (MW)</th>
                    <th className="text-right px-3 py-2 text-muted-foreground font-medium">Customers</th>
                  </tr>
                </thead>
                <tbody>
                  {MOCK_SALES_EMPLOYEES.map((emp, i) => (
                    <tr key={emp.id} className="border-b border-border/40 hover:bg-muted/20">
                      <td className="px-3 py-2 font-medium">{i + 1}</td>
                      <td className="px-3 py-2">{emp.name}</td>
                      <td className="px-3 py-2 text-right font-bold tabular-nums">{emp.totalLoadOnboarded}</td>
                      <td className="px-3 py-2 text-right tabular-nums">{emp.customersOnboarded}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* CRM Contribution Section */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-medium flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-secondary" /> CRM Contribution
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="max-h-[400px] overflow-y-auto overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="text-xs">CRM</TableHead>
                  <TableHead className="text-xs text-center">Customers Onboarded</TableHead>
                  <TableHead className="text-xs text-center">Total Load (MW)</TableHead>
                  <TableHead className="text-xs text-center">Avg TAT (days)</TableHead>
                  <TableHead className="text-xs text-center">Conversion %</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {crmContribution.map(crm => (
                  <TableRow key={crm.id}>
                    <TableCell className="text-xs font-medium">{crm.name}</TableCell>
                    <TableCell className="text-xs text-center tabular-nums text-emerald-600 font-medium">{crm.onboarded}</TableCell>
                    <TableCell className="text-xs text-center tabular-nums font-medium">{crm.totalLoad}</TableCell>
                    <TableCell className="text-xs text-center tabular-nums">{crm.avgTAT}d</TableCell>
                    <TableCell className="text-center">
                      <Badge className={`text-[10px] ${crm.conversionPct >= 70 ? "bg-emerald-500/15 text-emerald-600" : crm.conversionPct >= 40 ? "bg-amber-500/15 text-amber-600" : "bg-destructive/15 text-destructive"}`}>
                        {crm.conversionPct}%
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))}
                {crmContribution.length === 0 && (
                  <TableRow><TableCell colSpan={5} className="text-center text-sm text-muted-foreground py-4">No CRM data available</TableCell></TableRow>
                )}
              </TableBody>
            </Table>
          </div>

          {crmContribution.length > 0 && (
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={crmContribution} layout="vertical" margin={{ left: 10, right: 20 }}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-border/30" horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 11 }} />
                <YAxis type="category" dataKey="name" tick={{ fontSize: 11 }} width={100} />
                <Tooltip />
                <Bar dataKey="onboarded" stackId="a" fill="hsl(142 70% 45%)" name="Onboarded" radius={[0, 0, 0, 0]} />
                <Bar dataKey="pipeline" stackId="a" fill="hsl(210 80% 55%)" name="Pipeline" radius={[0, 0, 0, 0]} />
                <Bar dataKey="stuck" stackId="a" fill="hsl(0 70% 55%)" name="Stuck" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </CardContent>
      </Card>

      {/* Regional Head Analytics */}
      {isRegionalPlus && stateBreakdown.length > 0 && (<>
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <MapPin className="w-4 h-4 text-secondary" /> State Comparison
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {stateBreakdown.map(s => (
                <div key={s.state} className={cn("p-3 rounded-lg border", s.status === "Good" ? "border-emerald-500/30 bg-emerald-500/5" : s.status === "Warning" ? "border-amber-500/30 bg-amber-500/5" : "border-destructive/30 bg-destructive/5")}>
                  <div className="text-xs font-medium text-foreground">{s.state}</div>
                  <div className="text-lg font-bold tabular-nums mt-1">{s.onboarded}/{s.total}</div>
                  <div className="text-[10px] text-muted-foreground space-y-0.5 mt-1">
                    <div>Load: {s.totalLoadMW} MW</div>
                    <div>Avg TAT: {s.avgTAT}d</div>
                    <div>Conv: {s.total > 0 ? Math.round((s.onboarded / s.total) * 100) : 0}%</div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-medium flex items-center gap-2">
                  <Trophy className="w-4 h-4 text-secondary" /> State Leaderboard
                </CardTitle>
                <Select value={leaderboardMetric} onValueChange={setLeaderboardMetric}>
                  <SelectTrigger className="h-7 text-xs w-[140px]"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="onboardedLoadMW" className="text-xs">Onboarded Load</SelectItem>
                    <SelectItem value="conversionPct" className="text-xs">Conversion %</SelectItem>
                    <SelectItem value="lowestTAT" className="text-xs">Lowest TAT</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {stateLeaderboard.map((s, i) => (
                  <div key={s.state} className="flex items-center justify-between p-2 rounded-md bg-muted/20">
                    <div className="flex items-center gap-2">
                      <span className={cn("text-xs font-bold w-5 text-center", i === 0 ? "text-amber-500" : "text-muted-foreground")}>#{i + 1}</span>
                      <span className="text-xs font-medium">{s.state}</span>
                    </div>
                    <div className="text-xs tabular-nums font-medium">
                      {leaderboardMetric === "onboardedLoadMW" && `${s.onboardedLoadMW} MW`}
                      {leaderboardMetric === "conversionPct" && `${s.total > 0 ? Math.round((s.onboarded / s.total) * 100) : 0}%`}
                      {leaderboardMetric === "lowestTAT" && `${s.avgTAT}d`}
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium flex items-center gap-2 text-destructive">
                <AlertTriangle className="w-4 h-4" /> Problem States
              </CardTitle>
            </CardHeader>
            <CardContent>
              {problemStates.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-6">All states performing well 🎉</p>
              ) : (
                <div className="space-y-2">
                  {problemStates.map(s => (
                    <div key={s.state} className={cn("p-3 rounded-lg border", s.status === "Critical" ? "border-destructive/30 bg-destructive/5" : "border-amber-500/30 bg-amber-500/5")}>
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-medium">{s.state}</span>
                        <Badge className={cn("text-[10px]", s.status === "Critical" ? "bg-destructive/15 text-destructive" : "bg-amber-500/15 text-amber-600")}>{s.status}</Badge>
                      </div>
                      <div className="text-[10px] text-muted-foreground mt-1 space-x-3">
                        <span>TAT: {s.avgTAT}d</span>
                        <span>Stuck: {s.stuck}</span>
                        <span>Conv: {s.total > 0 ? Math.round((s.onboarded / s.total) * 100) : 0}%</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-secondary" /> State-wise Onboarding Breakdown
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={stateBarData} layout="vertical" margin={{ left: 10, right: 20 }}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-border/30" horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 11 }} />
                <YAxis type="category" dataKey="name" tick={{ fontSize: 11 }} width={80} />
                <Tooltip />
                <Bar dataKey="onboarded" stackId="a" fill="hsl(142 70% 45%)" name="Onboarded" />
                <Bar dataKey="pipeline" stackId="a" fill="hsl(210 80% 55%)" name="Pipeline" />
                <Bar dataKey="stuck" stackId="a" fill="hsl(0 70% 55%)" name="Stuck" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </>)}

      {/* Recent Interaction Notes */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-medium flex items-center gap-2"><MessageSquare className="w-4 h-4 text-secondary" /> Recent Interaction Notes</CardTitle>
        </CardHeader>
        <CardContent>
          {recentNotes.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-4">No interaction notes yet.</p>
          ) : (
            <div className="space-y-2 max-h-[280px] overflow-y-auto">
              {recentNotes.map(note => (
                <div key={note.id} className="flex items-start gap-3 p-2 rounded-lg bg-muted/20">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 text-xs">
                      <span className="font-medium text-foreground">{note.employeeName}</span>
                      <span className="text-muted-foreground">→ Customer {note.customerId}</span>
                      <span className="text-muted-foreground ml-auto">{format(new Date(note.timestamp), "dd MMM · h:mm a")}</span>
                    </div>
                    <p className="text-sm text-muted-foreground mt-0.5">{note.text}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default ManagementInsights;
