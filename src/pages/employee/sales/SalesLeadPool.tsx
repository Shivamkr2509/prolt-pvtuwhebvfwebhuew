import { useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { getLeads, claimLead, getChecklistCompletionPercent, getLeadsNeedingNudge, LEAD_STATUS_LABELS, type SalesLead, type LeadStatus } from "@/lib/salesMockData";
import { getPriorityFromLoad } from "@/lib/salesMockData";
import {
  getSalesRoleData, loadTickets, getVisibleTickets,
  type SalesRole, type OnboardingTicket, REGIONS, MOCK_EMPLOYEES,
  CRM_PIPELINE_STAGES, STAGE_TO_PIPELINE, isDroppedAllowed, TICKET_STAGES,
} from "@/lib/salesRBACData";
import { Inbox, UserCheck, Eye, AlertTriangle, Clock, Filter, Send, ArrowRight } from "lucide-react";
import { format } from "date-fns";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Progress } from "@/components/ui/progress";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const PRIORITY_COLORS: Record<string, string> = {
  high: "bg-destructive/15 text-destructive",
  medium: "bg-amber-500/15 text-amber-600",
  low: "bg-muted text-muted-foreground",
};

const PIPELINE_COLORS: Record<string, string> = {
  "Customer Onboarding": "border-blue-500/30 bg-blue-500/5",
  "Contact Scheduled": "border-cyan-500/30 bg-cyan-500/5",
  "Demo Scheduled": "border-violet-500/30 bg-violet-500/5",
  "Document Collection": "border-amber-500/30 bg-amber-500/5",
  "Document Review": "border-orange-500/30 bg-orange-500/5",
  "Ready for Installation": "border-emerald-500/30 bg-emerald-500/5",
  "Installed": "border-teal-500/30 bg-teal-500/5",
  "Active": "border-green-500/30 bg-green-500/5",
};

const SalesLeadPool = () => {
  const navigate = useNavigate();
  const [leads, setLeads] = useState<SalesLead[]>(() => getLeads());
  const nudges = getLeadsNeedingNudge();

  // Role context
  const roleData = useMemo(() => getSalesRoleData(), []);
  const { salesRole, assignedState, assignedRegion, employeeId } = roleData;
  const isMonitoringRole = salesRole === "state_head" || salesRole === "regional_head" || salesRole === "sales_head";
  const isCRM = salesRole === "sales_crm";
  const isSalesHead = salesRole === "sales_head";

  // RBAC tickets
  const allTickets = useMemo(() => loadTickets(), []);
  const rbacTickets = useMemo(() =>
    getVisibleTickets(allTickets, salesRole as SalesRole, employeeId, assignedState, assignedRegion),
    [allTickets, salesRole, employeeId, assignedState, assignedRegion]
  );

  // Filter state for monitoring roles
  const [regionFilter, setRegionFilter] = useState<string>("all");
  const [stateFilter, setStateFilter] = useState<string>("all");
  const [discomFilter, setDiscomFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [crmFilter, setCrmFilter] = useState<string>("all");
  const [shFilter, setShFilter] = useState<string>("all");

  // Derive available options from visible tickets
  const availableRegions = useMemo(() => [...new Set(rbacTickets.map(t => t.region))].sort(), [rbacTickets]);
  const availableStates = useMemo(() => {
    const base = regionFilter !== "all" ? rbacTickets.filter(t => t.region === regionFilter) : rbacTickets;
    return [...new Set(base.map(t => t.state))].sort();
  }, [rbacTickets, regionFilter]);
  const availableDiscoms = useMemo(() => {
    let base = rbacTickets;
    if (regionFilter !== "all") base = base.filter(t => t.region === regionFilter);
    if (stateFilter !== "all") base = base.filter(t => t.state === stateFilter);
    return [...new Set(base.map(t => t.discom))].sort();
  }, [rbacTickets, regionFilter, stateFilter]);
  const availableCRMs = useMemo(() => [...new Set(rbacTickets.map(t => t.assigneeName))].sort(), [rbacTickets]);
  const availableSHs = useMemo(() => {
    return MOCK_EMPLOYEES.filter(e => e.salesRole === "state_head").map(e => ({ id: e.id, name: e.name, state: e.assignedState }));
  }, []);

  // Filtered tickets
  const filteredTickets = useMemo(() => {
    let result = rbacTickets;
    if (regionFilter !== "all") result = result.filter(t => t.region === regionFilter);
    if (stateFilter !== "all") result = result.filter(t => t.state === stateFilter);
    if (discomFilter !== "all") result = result.filter(t => t.discom === discomFilter);
    if (statusFilter !== "all") result = result.filter(t => t.currentStage === statusFilter);
    if (crmFilter !== "all") result = result.filter(t => t.assigneeName === crmFilter);
    if (shFilter !== "all") {
      const sh = MOCK_EMPLOYEES.find(e => e.id === shFilter);
      if (sh) result = result.filter(t => t.state === sh.assignedState);
    }
    return result;
  }, [rbacTickets, regionFilter, stateFilter, discomFilter, statusFilter, crmFilter, shFilter]);

  const handleRegionChange = (val: string) => {
    setRegionFilter(val);
    setStateFilter("all");
    setDiscomFilter("all");
  };

  const handleStateChange = (val: string) => {
    setStateFilter(val);
    setDiscomFilter("all");
  };

  const unassigned = leads.filter(l => l.status === 'unassigned').sort((a, b) => b.sanctionedLoadMW - a.sanctionedLoadMW);
  const myLeads = leads.filter(l => l.status !== 'unassigned').sort((a, b) => b.sanctionedLoadMW - a.sanctionedLoadMW);

  const handleClaim = (leadId: string) => {
    const updated = claimLead(leadId, "EMP-S01");
    setLeads(updated);
    toast.success("Lead claimed successfully!");
  };

  // Get state head name for a ticket
  const getStateHeadForTicket = (ticket: OnboardingTicket) => {
    const sh = MOCK_EMPLOYEES.find(e => e.salesRole === "state_head" && e.assignedState === ticket.state);
    return sh?.name || "—";
  };

  // CRM pipeline data (top-level for hooks rules)
  const pipelineData = useMemo(() => {
    if (!isCRM) return [];
    return CRM_PIPELINE_STAGES.map(stage => {
      const stageTickets = rbacTickets.filter(t => {
        const mapped = STAGE_TO_PIPELINE[t.currentStage];
        return mapped === stage;
      });
      return { stage, tickets: stageTickets, count: stageTickets.length };
    });
  }, [rbacTickets, isCRM]);

  const handleSendToOps = (ticket: OnboardingTicket) => {
    toast.success(`Sent ${ticket.customerName} to Ops for verification`);
  };

  // ══════════════════════════════════════════════════════
  // CRM: Pipeline Board View
  // ══════════════════════════════════════════════════════
  if (isCRM) {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-bold text-foreground">Customer Pipeline</h1>

        {/* Pipeline Board */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
          {pipelineData.map(({ stage, tickets: stageTickets, count }) => (
            <Card key={stage} className={cn("border", PIPELINE_COLORS[stage] || "border-border")}>
              <CardHeader className="pb-2 px-3 pt-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-xs font-semibold text-foreground">{stage}</CardTitle>
                  <Badge variant="outline" className="text-[10px] h-5">{count}</Badge>
                </div>
              </CardHeader>
              <CardContent className="px-3 pb-3 space-y-2">
                {stageTickets.length === 0 ? (
                  <p className="text-[11px] text-muted-foreground text-center py-3">No customers</p>
                ) : (
                  stageTickets.map(t => (
                    <div key={t.id} className="p-2 rounded-md bg-background border border-border/60 space-y-1">
                      <p className="text-xs font-medium text-foreground truncate">{t.customerName}</p>
                      <div className="flex items-center gap-2 text-[10px] text-muted-foreground">
                        <span>{t.sanctionedLoadMW} MW</span>
                        <Badge className={cn("text-[9px] px-1",
                          t.status === "Active" && "bg-emerald-500/15 text-emerald-600",
                          t.status === "Parked" && "bg-amber-500/15 text-amber-600",
                          t.status === "Escalated" && "bg-destructive/15 text-destructive"
                        )}>{t.status}</Badge>
                      </div>
                      {/* Special: Document Review → Send to Ops */}
                      {stage === "Document Review" && (
                        <Button
                          size="sm"
                          variant="outline"
                          className="w-full h-6 text-[10px] gap-1 mt-1"
                          onClick={() => handleSendToOps(t)}
                        >
                          <Send className="w-3 h-3" /> Send to Ops for Verification
                        </Button>
                      )}
                      <div className="flex items-center gap-1 pt-0.5">
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-5 text-[10px] px-1.5 gap-0.5"
                          onClick={() => navigate(`/employee/sales/customer/${t.id}`)}
                        >
                          <Eye className="w-3 h-3" /> View
                        </Button>
                      </div>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  // ══════════════════════════════════════════════════════
  // Monitoring role: show RBAC ticket portfolio with filters
  // ══════════════════════════════════════════════════════
  if (isMonitoringRole) {
    const isStateHead = salesRole === "state_head";
    const isRegionalHead = salesRole === "regional_head";

    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <h1 className="text-2xl font-bold text-foreground">Customer Portfolios</h1>
          <div className="flex items-center gap-2 flex-wrap">
            <Filter className="w-4 h-4 text-muted-foreground" />
            {isSalesHead && (
              <Select value={regionFilter} onValueChange={handleRegionChange}>
                <SelectTrigger className="w-[140px] h-8 text-xs"><SelectValue placeholder="All Regions" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Regions</SelectItem>
                  {availableRegions.map(r => <SelectItem key={r} value={r}>{r}</SelectItem>)}
                </SelectContent>
              </Select>
            )}
            {(isRegionalHead || isSalesHead) && (
              <Select value={stateFilter} onValueChange={handleStateChange}>
                <SelectTrigger className="w-[160px] h-8 text-xs"><SelectValue placeholder="All States" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All States</SelectItem>
                  {availableStates.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                </SelectContent>
              </Select>
            )}
            <Select value={discomFilter} onValueChange={setDiscomFilter}>
              <SelectTrigger className="w-[140px] h-8 text-xs"><SelectValue placeholder="All DISCOMs" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All DISCOMs</SelectItem>
                {availableDiscoms.map(d => <SelectItem key={d} value={d}>{d}</SelectItem>)}
              </SelectContent>
            </Select>
            {isSalesHead && (
              <Select value={shFilter} onValueChange={setShFilter}>
                <SelectTrigger className="w-[150px] h-8 text-xs"><SelectValue placeholder="All State Heads" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All State Heads</SelectItem>
                  {availableSHs.map(s => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}
                </SelectContent>
              </Select>
            )}
            <Select value={crmFilter} onValueChange={setCrmFilter}>
              <SelectTrigger className="w-[140px] h-8 text-xs"><SelectValue placeholder="All CRMs" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All CRMs</SelectItem>
                {availableCRMs.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-[140px] h-8 text-xs"><SelectValue placeholder="All Stages" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Stages</SelectItem>
                {TICKET_STAGES.map(s => (
                  <SelectItem key={s} value={s}>{s}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Badge variant="outline" className="text-xs">
              {filteredTickets.length} customer{filteredTickets.length !== 1 ? "s" : ""}
            </Badge>
          </div>
        </div>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">
              {isStateHead ? `${assignedState} — Customer Portfolio` : isRegionalHead ? `${assignedRegion} Region — Customer Portfolio` : "National — Customer Portfolio"}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {filteredTickets.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-8">No customers match the selected filter.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border bg-muted/30">
                      <th className="text-left px-3 py-2.5 font-medium text-muted-foreground">Customer Name</th>
                      {(isRegionalHead || isSalesHead) && <th className="text-left px-3 py-2.5 font-medium text-muted-foreground">Region</th>}
                      {(isRegionalHead || isSalesHead) && <th className="text-left px-3 py-2.5 font-medium text-muted-foreground">State</th>}
                      {isStateHead && <th className="text-left px-3 py-2.5 font-medium text-muted-foreground">State</th>}
                      <th className="text-left px-3 py-2.5 font-medium text-muted-foreground">DISCOM</th>
                      <th className="text-right px-3 py-2.5 font-medium text-muted-foreground">Load (MW)</th>
                      <th className="text-left px-3 py-2.5 font-medium text-muted-foreground">Stage</th>
                      {isSalesHead && <th className="text-left px-3 py-2.5 font-medium text-muted-foreground">State Head</th>}
                      <th className="text-left px-3 py-2.5 font-medium text-muted-foreground">Sales CRM</th>
                      <th className="text-left px-3 py-2.5 font-medium text-muted-foreground">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredTickets.map(ticket => {
                      const priority = getPriorityFromLoad(ticket.sanctionedLoadMW);
                      return (
                        <tr key={ticket.id} className="border-b border-border/50 hover:bg-muted/20 transition-colors cursor-pointer" onClick={() => navigate(`/employee/sales/customer/${ticket.id}`)}>
                          <td className="px-3 py-2.5 font-medium text-foreground">{ticket.customerName}</td>
                          {(isRegionalHead || isSalesHead) && <td className="px-3 py-2.5 text-muted-foreground text-xs">{ticket.region}</td>}
                          {(isRegionalHead || isSalesHead) && <td className="px-3 py-2.5 text-muted-foreground">{ticket.state}</td>}
                          {isStateHead && <td className="px-3 py-2.5 text-muted-foreground">{ticket.state}</td>}
                          <td className="px-3 py-2.5 text-muted-foreground">{ticket.discom}</td>
                          <td className="px-3 py-2.5 text-right">
                            <span className="tabular-nums">{ticket.sanctionedLoadMW}</span>
                            <Badge className={cn("ml-2 text-[10px]", PRIORITY_COLORS[priority])}>{priority}</Badge>
                          </td>
                          <td className="px-3 py-2.5">
                            <Badge variant="outline" className="text-xs">{ticket.currentStage}</Badge>
                          </td>
                          {isSalesHead && <td className="px-3 py-2.5 text-muted-foreground text-xs">{getStateHeadForTicket(ticket)}</td>}
                          <td className="px-3 py-2.5 text-muted-foreground text-xs">{ticket.assigneeName}</td>
                          <td className="px-3 py-2.5">
                            <Badge variant={ticket.status === "Escalated" ? "destructive" : ticket.status === "Parked" ? "secondary" : "outline"} className="text-[10px]">
                              {ticket.status}
                            </Badge>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    );
  }

  // Fallback: original lead pool view
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-foreground">Lead Management</h1>

      {nudges.length > 0 && (
        <div className="space-y-2">
          {nudges.map(n => (
            <Alert key={n.leadId} variant="destructive" className="border-amber-500/30 bg-amber-500/5 text-foreground">
              <AlertTriangle className="w-4 h-4 text-amber-500" />
              <AlertDescription className="text-xs">{n.message}</AlertDescription>
            </Alert>
          ))}
        </div>
      )}

      <Tabs defaultValue="pool">
        <TabsList>
          <TabsTrigger value="pool" className="gap-1.5"><Inbox className="w-3.5 h-3.5" /> Lead Pool <Badge variant="secondary" className="ml-1 text-[10px] h-4">{unassigned.length}</Badge></TabsTrigger>
          <TabsTrigger value="workspace" className="gap-1.5"><UserCheck className="w-3.5 h-3.5" /> My Workspace <Badge variant="secondary" className="ml-1 text-[10px] h-4">{myLeads.length}</Badge></TabsTrigger>
        </TabsList>

        <TabsContent value="pool">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">Unassigned Requests</CardTitle>
            </CardHeader>
            <CardContent>
              {unassigned.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-8">All leads have been claimed.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-border bg-muted/30">
                        <th className="text-left px-3 py-2.5 font-medium text-muted-foreground">Company Name</th>
                        <th className="text-left px-3 py-2.5 font-medium text-muted-foreground">Region</th>
                        <th className="text-right px-3 py-2.5 font-medium text-muted-foreground">Load (MW)</th>
                        <th className="text-left px-3 py-2.5 font-medium text-muted-foreground">Request Type</th>
                        <th className="text-left px-3 py-2.5 font-medium text-muted-foreground">Submitted</th>
                        <th className="text-right px-3 py-2.5 font-medium text-muted-foreground">Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {unassigned.map(lead => {
                        const priority = getPriorityFromLoad(lead.sanctionedLoadMW);
                        return (
                          <tr key={lead.id} className="border-b border-border/50 hover:bg-muted/20 transition-colors">
                            <td className="px-3 py-2.5 font-medium text-foreground">{lead.companyName}</td>
                            <td className="px-3 py-2.5 text-muted-foreground">{lead.region}</td>
                            <td className="px-3 py-2.5 text-right">
                              <span className="tabular-nums">{lead.sanctionedLoadMW}</span>
                              <Badge className={cn("ml-2 text-[10px]", PRIORITY_COLORS[priority])}>{priority}</Badge>
                            </td>
                            <td className="px-3 py-2.5">
                              <Badge variant="outline" className="text-xs">{lead.requestType === 'forensic_audit' ? 'Forensic Audit' : 'Consultation'}</Badge>
                            </td>
                            <td className="px-3 py-2.5 text-muted-foreground text-xs">{format(new Date(lead.submittedAt), "dd MMM · h:mm a")}</td>
                            <td className="px-3 py-2.5 text-right">
                              <Button size="sm" className="text-xs h-7" onClick={() => handleClaim(lead.id)}>Claim Request</Button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="workspace">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">Active Leads</CardTitle>
            </CardHeader>
            <CardContent>
              {myLeads.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-8">No claimed leads yet. Claim one from the Lead Pool.</p>
              ) : (
                <div className="space-y-2">
                  {myLeads.map(lead => {
                    const completion = getChecklistCompletionPercent(lead.checklist);
                    const hasNudge = nudges.some(n => n.leadId === lead.id);
                    return (
                      <div key={lead.id} className={cn("flex items-center gap-3 p-3 rounded-lg bg-muted/20 border border-border/40 hover:bg-muted/40 transition-colors", hasNudge && "border-amber-500/40")}>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-medium text-foreground">{lead.companyName}</span>
                            <Badge variant="outline" className="text-[10px]">{LEAD_STATUS_LABELS[lead.status]}</Badge>
                            {hasNudge && <Clock className="w-3.5 h-3.5 text-amber-500" />}
                          </div>
                          <div className="flex items-center gap-3 mt-1">
                            <span className="text-xs text-muted-foreground">{lead.region} · {lead.sanctionedLoadMW} MW</span>
                            <div className="flex items-center gap-1.5 flex-1 max-w-[120px]">
                              <Progress value={completion} className="h-1" />
                              <span className="text-[10px] text-muted-foreground">{completion}%</span>
                            </div>
                          </div>
                        </div>
                        <Button size="sm" variant="outline" className="text-xs h-7 gap-1" onClick={() => navigate(`/employee/sales/lead/${lead.id}`)}>
                          <Eye className="w-3.5 h-3.5" /> Details
                        </Button>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default SalesLeadPool;