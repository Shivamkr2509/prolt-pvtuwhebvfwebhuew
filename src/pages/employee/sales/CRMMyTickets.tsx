import { useState, useMemo, useCallback } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Target, AlertTriangle, Clock, ArrowRight, Eye, Search, GitBranch, Headphones,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  getSalesRoleData, loadTickets, saveTickets, getVisibleTickets, advanceTicketStage,
  changeTicketStatus, addRemarkToTicket, MOCK_EMPLOYEES,
  isTATBreached, getDaysInCurrentStage, getHoursOverdue, getAvgOnboardingDays,
  getBreachedTickets, TICKET_STAGES, STAGE_TO_PIPELINE,
  loadSupportTickets, saveSupportTickets, getVisibleSupportTickets, updateSupportTicketStatus,
  SUPPORT_CATEGORY_LABELS, SUPPORT_STATUS_LABELS,
  type OnboardingTicket, type TicketStage, type SalesRole, type OnboardingTicketStatus,
  type CustomerSupportTicket, type SupportTicketStatus,
} from "@/lib/salesRBACData";
import { logEmployeeAction } from "@/lib/employeeAuth";
import MandatoryActionNoteModal from "@/components/employee/sales/MandatoryActionNoteModal";
import TicketStatusChangeModal from "@/components/employee/sales/TicketStatusChangeModal";
import CustomerProgressDialog from "@/components/employee/sales/OnboardingWorkflowManager";
import SupportTicketDetailDialog from "@/components/employee/sales/SupportTicketDetailDialog";
import { toast } from "sonner";
import { format } from "date-fns";

const STATUS_COLORS: Record<string, { bg: string; text: string }> = {
  Active: { bg: "bg-emerald-500/15", text: "text-emerald-600" },
  Parked: { bg: "bg-amber-500/15", text: "text-amber-600" },
  Escalated: { bg: "bg-destructive/15", text: "text-destructive" },
};

const CRMMyTickets = () => {
  const { salesRole, employeeId, assignedState, assignedRegion } = getSalesRoleData();
  const [tickets, setTickets] = useState<OnboardingTicket[]>(() => loadTickets());
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [stageFilter, setStageFilter] = useState("all");
  const [selectedTicket, setSelectedTicket] = useState<OnboardingTicket | null>(null);
  const [targetStage, setTargetStage] = useState<TicketStage>("Document Collection");
  const [noteModalOpen, setNoteModalOpen] = useState(false);
  const [progressTicket, setProgressTicket] = useState<OnboardingTicket | null>(null);
  const [statusChangeTicket, setStatusChangeTicket] = useState<OnboardingTicket | null>(null);

  // Support tickets
  const [supportTickets, setSupportTickets] = useState<CustomerSupportTicket[]>(() => loadSupportTickets());
  const [supportSearch, setSupportSearch] = useState("");
  const [supportStatusFilter, setSupportStatusFilter] = useState("all");
  const [supportDetailTicket, setSupportDetailTicket] = useState<CustomerSupportTicket | null>(null);

  const myTickets = useMemo(() =>
    getVisibleTickets(tickets, salesRole as SalesRole, employeeId, assignedState, assignedRegion)
      .filter(t => t.currentStage !== "Active"),
    [tickets, salesRole, employeeId, assignedState, assignedRegion]
  );

  const breachedCount = useMemo(() => getBreachedTickets(myTickets).length, [myTickets]);
  const avgDays = useMemo(() => getAvgOnboardingDays(
    getVisibleTickets(tickets, salesRole as SalesRole, employeeId, assignedState, assignedRegion)
  ), [tickets, salesRole, employeeId, assignedState, assignedRegion]);

  const filteredTickets = useMemo(() => {
    let list = myTickets;
    if (search) {
      const q = search.toLowerCase();
      list = list.filter(t => t.customerName.toLowerCase().includes(q) || t.id.toLowerCase().includes(q));
    }
    if (statusFilter !== "all") list = list.filter(t => t.status === statusFilter);
    if (stageFilter !== "all") list = list.filter(t => t.currentStage === stageFilter);
    return list;
  }, [myTickets, search, statusFilter, stageFilter]);

  // Support ticket computed data
  const visibleSupportTickets = useMemo(() =>
    getVisibleSupportTickets(supportTickets, salesRole as SalesRole, employeeId, assignedState, assignedRegion),
    [supportTickets, salesRole, employeeId, assignedState, assignedRegion]
  );
  const activeSupportCount = useMemo(() =>
    visibleSupportTickets.filter(t => t.status !== "resolved" && t.status !== "closed").length,
    [visibleSupportTickets]
  );
  const filteredSupportTickets = useMemo(() => {
    let list = visibleSupportTickets;
    if (supportSearch) {
      const q = supportSearch.toLowerCase();
      list = list.filter(t => t.customerName.toLowerCase().includes(q) || t.subject.toLowerCase().includes(q) || t.ticketNumber.toLowerCase().includes(q));
    }
    if (supportStatusFilter !== "all") list = list.filter(t => t.status === supportStatusFilter);
    return list;
  }, [visibleSupportTickets, supportSearch, supportStatusFilter]);

  const handleStageAdvance = (ticket: OnboardingTicket) => {
    const idx = TICKET_STAGES.indexOf(ticket.currentStage);
    if (idx >= TICKET_STAGES.length - 1) return;
    setSelectedTicket(ticket);
    setTargetStage(TICKET_STAGES[idx + 1]);
    setNoteModalOpen(true);
  };

  const handleNoteConfirm = (note: string, followUpDate?: string) => {
    if (!selectedTicket) return;
    const emp = { id: employeeId, name: "CRM" };
    const updated = advanceTicketStage(tickets, selectedTicket.id, targetStage, note, emp.id, emp.name, followUpDate);
    setTickets(updated);
    saveTickets(updated);
    logEmployeeAction("Stage Advance", `${selectedTicket.customerName}: ${selectedTicket.currentStage} → ${targetStage}`, "success", { category: "Sales-Tickets" });
    toast.success(`Advanced to ${targetStage}`);
  };

  const handleTicketStatusChange = (ticketId: string, newStatus: OnboardingTicketStatus, reason: string) => {
    const ticket = tickets.find(t => t.id === ticketId);
    const emp = { id: employeeId, name: "CRM" };
    const updated = changeTicketStatus(tickets, ticketId, newStatus, reason, emp.id, emp.name);
    setTickets(updated);
    saveTickets(updated);
    logEmployeeAction("Ticket Status Change", `${ticket?.customerName}: ${ticket?.status} → ${newStatus}`, "success", { category: "Sales-Tickets" });
    toast.success(`Ticket status changed to ${newStatus}`);
  };

  const handleSupportStatusChange = useCallback((ticketId: string, newStatus: SupportTicketStatus, remark?: string) => {
    const ticket = supportTickets.find(t => t.id === ticketId);
    const updated = updateSupportTicketStatus(supportTickets, ticketId, newStatus, remark);
    setSupportTickets(updated);
    saveSupportTickets(updated);
    logEmployeeAction("Support Status Change", `${ticket?.customerName}: ${SUPPORT_STATUS_LABELS[ticket?.status || "open"]} → ${SUPPORT_STATUS_LABELS[newStatus]}`, "success", { category: "Sales-Support" });
    toast.success(`Support ticket updated to ${SUPPORT_STATUS_LABELS[newStatus]}`);
    // Update the detail dialog ticket if open
    const refreshed = updated.find(t => t.id === ticketId);
    if (refreshed && supportDetailTicket?.id === ticketId) {
      setSupportDetailTicket(refreshed);
    }
  }, [supportTickets, supportDetailTicket]);

  return (
    <div className="space-y-5">
      <h1 className="text-xl font-bold text-foreground">My Tickets</h1>

      {/* KPI Strip */}
      <div className="grid grid-cols-4 gap-3">
        <Card className="border-border bg-card/80">
          <CardContent className="p-3 space-y-0.5">
            <div className="flex items-center gap-1.5">
              <Target className="w-3.5 h-3.5 text-secondary" />
              <span className="text-[13px] text-muted-foreground">Onboarding Tickets</span>
            </div>
            <div className="text-2xl font-bold tabular-nums">{myTickets.length}</div>
          </CardContent>
        </Card>
        <Card className="border-border bg-card/80">
          <CardContent className="p-3 space-y-0.5">
            <div className="flex items-center gap-1.5">
              <Headphones className="w-3.5 h-3.5 text-secondary" />
              <span className="text-[13px] text-muted-foreground">Support Tickets</span>
            </div>
            <div className="text-2xl font-bold tabular-nums">{activeSupportCount}</div>
          </CardContent>
        </Card>
        <Card className="border-border bg-card/80">
          <CardContent className="p-3 space-y-0.5">
            <div className="flex items-center gap-1.5">
              <AlertTriangle className="w-3.5 h-3.5 text-destructive" />
              <span className="text-[13px] text-muted-foreground">Red Flags</span>
            </div>
            <div className="text-2xl font-bold tabular-nums text-destructive">{breachedCount}</div>
          </CardContent>
        </Card>
        <Card className="border-border bg-card/80">
          <CardContent className="p-3 space-y-0.5">
            <div className="flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-blue-500" />
              <span className="text-[13px] text-muted-foreground">Avg Days to Onboard</span>
            </div>
            <div className="text-2xl font-bold tabular-nums">{avgDays}d</div>
          </CardContent>
        </Card>
      </div>

      {/* Tabbed Worklist */}
      <Tabs defaultValue="onboarding" className="space-y-3">
        <TabsList>
          <TabsTrigger value="onboarding" className="text-sm gap-1.5">
            <Target className="w-3.5 h-3.5" /> Onboarding ({myTickets.length})
          </TabsTrigger>
          <TabsTrigger value="support" className="text-sm gap-1.5">
            <Headphones className="w-3.5 h-3.5" /> Customer Support ({activeSupportCount})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="onboarding">
          <Card>
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <CardTitle className="text-base font-semibold">Onboarding Worklist</CardTitle>
                <div className="flex items-center gap-2 flex-wrap">
                  <div className="relative">
                    <Search className="absolute left-2 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
                    <Input className="h-8 pl-7 text-sm w-40" placeholder="Search customer..." value={search} onChange={e => setSearch(e.target.value)} />
                  </div>
                  <Select value={statusFilter} onValueChange={setStatusFilter}>
                    <SelectTrigger className="h-8 w-[110px] text-sm">
                      <SelectValue placeholder="Status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Status</SelectItem>
                      <SelectItem value="Active">Active</SelectItem>
                      <SelectItem value="Parked">Parked</SelectItem>
                      <SelectItem value="Escalated">Escalated</SelectItem>
                    </SelectContent>
                  </Select>
                  <Select value={stageFilter} onValueChange={setStageFilter}>
                    <SelectTrigger className="h-8 w-[130px] text-sm">
                      <SelectValue placeholder="Stage" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Stages</SelectItem>
                      {TICKET_STAGES.filter(s => s !== "Active").map(s => (
                        <SelectItem key={s} value={s}>{s}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="max-h-[400px] overflow-y-auto overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="text-[13px]">Customer</TableHead>
                      <TableHead className="text-[13px]">Stage</TableHead>
                      <TableHead className="text-[13px] text-center">Days</TableHead>
                      <TableHead className="text-[13px]">Status</TableHead>
                      <TableHead className="text-[13px] text-center">Progress</TableHead>
                      <TableHead className="text-[13px]">Load (MW)</TableHead>
                      <TableHead className="text-[13px]">Last Updated</TableHead>
                      <TableHead className="text-[13px] text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredTickets.length === 0 ? (
                      <TableRow><TableCell colSpan={8} className="text-center text-sm text-muted-foreground py-6">No tickets match filters</TableCell></TableRow>
                    ) : filteredTickets.map(t => {
                      const days = getDaysInCurrentStage(t);
                      const breached = isTATBreached(t);
                      const lastNote = t.actionNotes[t.actionNotes.length - 1];
                      const stageIdx = TICKET_STAGES.indexOf(t.currentStage);
                      const progressPct = Math.round(((stageIdx) / (TICKET_STAGES.length - 1)) * 100);
                      const colors = STATUS_COLORS[t.status] || { bg: "bg-muted", text: "text-foreground" };

                      return (
                        <TableRow key={t.id} className={cn(breached && "bg-destructive/5")}>
                          <TableCell className="text-[13px] font-medium">{t.customerName}</TableCell>
                          <TableCell>
                            <Badge variant="outline" className={cn("text-[13px]", breached && "border-destructive/30 text-destructive")}>{t.currentStage}</Badge>
                          </TableCell>
                          <TableCell className="text-center">
                            <span className={cn("text-[13px] font-bold tabular-nums", days > 2 ? "text-destructive" : "text-foreground")}>{days}d</span>
                          </TableCell>
                          <TableCell>
                            <Badge className={cn("text-[13px] px-1.5", colors.bg, colors.text)}>{t.status}</Badge>
                          </TableCell>
                          <TableCell className="text-center">
                            <button
                              className="group flex items-center gap-1.5 mx-auto cursor-pointer hover:opacity-80 transition-opacity"
                              onClick={() => setProgressTicket(t)}
                              title="View full journey"
                            >
                              <div className="w-14 h-1.5 rounded-full bg-muted overflow-hidden">
                                <div
                                  className={cn(
                                    "h-full rounded-full transition-all",
                                    progressPct >= 80 ? "bg-emerald-500" : progressPct >= 40 ? "bg-secondary" : "bg-blue-500"
                                  )}
                                  style={{ width: `${progressPct}%` }}
                                />
                              </div>
                              <span className="text-[13px] text-muted-foreground group-hover:text-secondary tabular-nums">{progressPct}%</span>
                            </button>
                          </TableCell>
                          <TableCell className="text-[13px] tabular-nums">{t.sanctionedLoadMW}</TableCell>
                          <TableCell className="text-[13px] text-muted-foreground">
                            {lastNote ? format(new Date(lastNote.timestamp), "dd MMM, h:mm a") : "—"}
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="flex items-center justify-end gap-1">
                              <Button size="sm" variant="ghost" className="h-7 text-[13px] gap-1" onClick={() => handleStageAdvance(t)}>
                                <ArrowRight className="w-3 h-3" /> Advance
                              </Button>
                              <Button size="sm" variant="ghost" className="h-7 text-[13px] gap-1" onClick={() => setProgressTicket(t)}>
                                <Eye className="w-3 h-3" /> View History
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="support">
          <Card>
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <CardTitle className="text-base font-semibold">Customer Support Worklist</CardTitle>
                <div className="flex items-center gap-2 flex-wrap">
                  <div className="relative">
                    <Search className="absolute left-2 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
                    <Input className="h-8 pl-7 text-sm w-40" placeholder="Search tickets..." value={supportSearch} onChange={e => setSupportSearch(e.target.value)} />
                  </div>
                  <Select value={supportStatusFilter} onValueChange={setSupportStatusFilter}>
                    <SelectTrigger className="h-8 w-[140px] text-sm">
                      <SelectValue placeholder="All Status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Status</SelectItem>
                      {(Object.entries(SUPPORT_STATUS_LABELS) as [SupportTicketStatus, string][]).map(([k, v]) => (
                        <SelectItem key={k} value={k}>{v}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="max-h-[400px] overflow-y-auto overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="text-[13px]">Ticket #</TableHead>
                      <TableHead className="text-[13px]">Customer</TableHead>
                      <TableHead className="text-[13px]">Category</TableHead>
                      <TableHead className="text-[13px]">Subject</TableHead>
                      <TableHead className="text-[13px] text-center">Priority</TableHead>
                      <TableHead className="text-[13px] text-center">Status</TableHead>
                      <TableHead className="text-[13px]">Created</TableHead>
                      <TableHead className="text-[13px] text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredSupportTickets.length === 0 ? (
                      <TableRow><TableCell colSpan={8} className="text-center text-sm text-muted-foreground py-6">No support tickets match filters</TableCell></TableRow>
                    ) : filteredSupportTickets.map(t => {
                      const priorityColors: Record<string, string> = {
                        high: "bg-destructive/15 text-destructive",
                        medium: "bg-amber-500/15 text-amber-600",
                        low: "bg-muted text-muted-foreground",
                      };
                      const statusColors: Record<string, string> = {
                        open: "bg-blue-500/15 text-blue-600",
                        in_progress: "bg-amber-500/15 text-amber-600",
                        awaiting_customer: "bg-orange-500/15 text-orange-600",
                        resolved: "bg-emerald-500/15 text-emerald-600",
                        closed: "bg-muted text-muted-foreground",
                      };
                      const isActive = t.status !== "resolved" && t.status !== "closed";
                      return (
                        <TableRow key={t.id} className={cn(t.priority === "high" && isActive && "bg-destructive/5")}>
                          <TableCell className="text-[13px] font-mono text-muted-foreground">{t.ticketNumber}</TableCell>
                          <TableCell className="text-[13px] font-medium">{t.customerName}</TableCell>
                          <TableCell>
                            <Badge variant="outline" className="text-[13px]">{SUPPORT_CATEGORY_LABELS[t.category]}</Badge>
                          </TableCell>
                          <TableCell>
                            <span className="text-[13px] text-muted-foreground line-clamp-1 max-w-[200px]">{t.subject}</span>
                          </TableCell>
                          <TableCell className="text-center">
                            <Badge className={cn("text-[13px] px-1.5", priorityColors[t.priority])}>{t.priority}</Badge>
                          </TableCell>
                          <TableCell className="text-center">
                            <Badge className={cn("text-[13px] px-1.5", statusColors[t.status])}>{SUPPORT_STATUS_LABELS[t.status]}</Badge>
                          </TableCell>
                          <TableCell className="text-[13px] text-muted-foreground">
                            {format(new Date(t.createdAt), "dd MMM, h:mm a")}
                          </TableCell>
                          <TableCell className="text-right">
                              <Button size="sm" variant="ghost" className="h-6 text-[13px] px-2 gap-1" onClick={() => setSupportDetailTicket(t)}>
                                <Eye className="w-3 h-3" /> View Details
                              </Button>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Customer Progress Dialog */}
      <CustomerProgressDialog
        ticket={progressTicket}
        open={!!progressTicket}
        onClose={() => setProgressTicket(null)}
        onAddRemark={(ticketId, remarkText) => {
          const emp = MOCK_EMPLOYEES.find(e => e.id === employeeId);
          const updated = addRemarkToTicket(tickets, ticketId, remarkText, employeeId, emp?.name || "CRM");
          setTickets(updated);
          saveTickets(updated);
          setProgressTicket(updated.find(t => t.id === ticketId) || null);
          logEmployeeAction("Onboarding Remark Added", `Remark added to ${progressTicket?.customerName}`, "success", { category: "Sales-Tickets" });
          toast.success("Remark added successfully");
        }}
      />

      <MandatoryActionNoteModal
        open={noteModalOpen}
        onClose={() => setNoteModalOpen(false)}
        ticket={selectedTicket}
        targetStage={targetStage}
        onConfirm={handleNoteConfirm}
      />

      <TicketStatusChangeModal
        ticket={statusChangeTicket}
        open={!!statusChangeTicket}
        onClose={() => setStatusChangeTicket(null)}
        onConfirm={handleTicketStatusChange}
      />

      <SupportTicketDetailDialog
        ticket={supportDetailTicket}
        open={!!supportDetailTicket}
        onClose={() => setSupportDetailTicket(null)}
        onStatusChange={(ticketId, newStatus, remark) => handleSupportStatusChange(ticketId, newStatus as SupportTicketStatus, remark)}
        onAddRemark={(ticketId, remarkText) => {
          const updated = updateSupportTicketStatus(supportTickets, ticketId, supportTickets.find(t => t.id === ticketId)?.status || "open", remarkText);
          setSupportTickets(updated);
          saveSupportTickets(updated);
          setSupportDetailTicket(updated.find(t => t.id === ticketId) || null);
          logEmployeeAction("Support Remark Added", `Remark added to ${supportDetailTicket?.customerName}`, "success", { category: "Sales-Support" });
          toast.success("Remark added to support ticket");
        }}
      />
    </div>
  );
};

export default CRMMyTickets;
