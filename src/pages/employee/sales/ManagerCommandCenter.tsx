import { useState, useMemo } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  BarChart3, Users, AlertTriangle, Clock, TrendingUp, Search, Eye, ArrowRight,
  UserCheck, UserX, Send, Repeat2, Filter, Target, CheckCircle2, Layers,
  Zap, Building2, FileWarning, ShieldAlert, MapPin, Crown,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { format } from "date-fns";
import {
  getSalesRoleData, loadTickets, saveTickets, getVisibleTickets, getVisibleEmployees,
  getBreachedTickets, isTATBreached, getHoursOverdue, getDaysInCurrentStage,
  getStageFunnelCounts, getAvgOnboardingDays, getUnavailableCRMWarnings,
  advanceTicketStage, reassignTicket, setTATBreachReason, MOCK_EMPLOYEES, TICKET_STAGES,
  getOnboardingOverview, getLoadMetrics, getDiscomBreakdown,
  getStateBreakdown, getStateHeadPerformance, getStateReallocationAlerts,
  getCriticalAlerts,
  REASSIGNMENT_REASONS, TAT_BREACH_REASONS,
  type OnboardingTicket, type SalesRole, type TicketStage, type SalesEmployee,
  SALES_ROLE_LABELS,
} from "@/lib/salesRBACData";
import MandatoryActionNoteModal from "@/components/employee/sales/MandatoryActionNoteModal";
import ReassignConfirmationModal from "@/components/employee/sales/ReassignConfirmationModal";
import { Sparkline } from "@/components/trader/dashboard/Sparkline";
import { useSalesNotifications, computeTargets } from "@/contexts/SalesNotificationContext";
import CustomerTimeline from "@/components/employee/sales/CustomerTimeline";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RTooltip, Cell, PieChart, Pie,
} from "recharts";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { toast } from "sonner";
import { logEmployeeAction } from "@/lib/employeeAuth";

// ── Chart Colors — distinct solid colors ──
const STAGE_COLORS = [
  "#2E51FF",   // Brand blue
  "#4A9B8E",   // Teal
  "#D4874D",   // Orange
  "#7B5EA7",   // Purple
  "#5B9A6F",   // Green
  "#C46B8A",   // Pink
];

const ManagerCommandCenter = () => {
  const { addNotification } = useSalesNotifications();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const activeTab = searchParams.get("tab") === "escalations" ? "escalations" : "actionables";
  const { salesRole, assignedState, assignedRegion, employeeId } = getSalesRoleData();
  const [tickets, setTickets] = useState<OnboardingTicket[]>(() => loadTickets());
  const [search, setSearch] = useState("");
  const [stageFilter, setStageFilter] = useState<string>("all");
  const [selectedTicket, setSelectedTicket] = useState<OnboardingTicket | null>(null);
  const [targetStage, setTargetStage] = useState<TicketStage>("Document Collection");
  const [noteModalOpen, setNoteModalOpen] = useState(false);
  const [timelineTicket, setTimelineTicket] = useState<OnboardingTicket | null>(null);
  const [reassignModalOpen, setReassignModalOpen] = useState(false);
  const [reassignTicketId, setReassignTicketId] = useState("");
  const [reassignTarget, setReassignTarget] = useState("");
  const [reassignReason, setReassignReason] = useState("");
  const [reassignReasonOther, setReassignReasonOther] = useState("");
  const [reassignLevel, setReassignLevel] = useState<"crm" | "state_head" | "cross_region">("crm");
  const [reassignNote, setReassignNote] = useState("");
  const [selectedCRMFilter, setSelectedCRMFilter] = useState<string>("all");
  const [tatBreachModalOpen, setTatBreachModalOpen] = useState(false);
  const [tatBreachTicketId, setTatBreachTicketId] = useState("");
  const [tatBreachReasonVal, setTatBreachReasonVal] = useState("");
  const [tatBreachReasonOther, setTatBreachReasonOther] = useState("");
  const [ticketFilterChip, setTicketFilterChip] = useState<string>("all");
  const [escalationStateFilter, setEscalationStateFilter] = useState<string>("all");
  const [escalationDiscomFilter, setEscalationDiscomFilter] = useState<string>("all");
  const [escalationSHFilter, setEscalationSHFilter] = useState<string>("all");
  // Escalation override states
  const [overrideModalOpen, setOverrideModalOpen] = useState(false);
  const [overrideTicketId, setOverrideTicketId] = useState("");
  const [overrideAction, setOverrideAction] = useState<"force_escalation" | "override_delay" | "assign_priority">("force_escalation");
  const [overrideReason, setOverrideReason] = useState("");
  const [overrideNote, setOverrideNote] = useState("");
  const isSalesHead = salesRole === "sales_head";
  const [reassignConfirmOpen, setReassignConfirmOpen] = useState(false);

  // RBAC-filtered data
  const visibleTickets = useMemo(() =>
    getVisibleTickets(tickets, salesRole as SalesRole, employeeId, assignedState, assignedRegion),
    [tickets, salesRole, employeeId, assignedState, assignedRegion]
  );

  const visibleEmployees = useMemo(() =>
    getVisibleEmployees(MOCK_EMPLOYEES, salesRole as SalesRole, assignedState, assignedRegion),
    [salesRole, assignedState, assignedRegion]
  );

  const breachedTickets = useMemo(() => getBreachedTickets(visibleTickets), [visibleTickets]);
  const unavailableWarnings = useMemo(() => getUnavailableCRMWarnings(visibleEmployees, visibleTickets), [visibleEmployees, visibleTickets]);
  const funnelCounts = useMemo(() => getStageFunnelCounts(visibleTickets), [visibleTickets]);
  const avgOnboardingDays = useMemo(() => getAvgOnboardingDays(visibleTickets), [visibleTickets]);
  const onboardingOverview = useMemo(() => getOnboardingOverview(visibleTickets), [visibleTickets]);
  const loadMetrics = useMemo(() => getLoadMetrics(visibleTickets), [visibleTickets]);
  const discomBreakdown = useMemo(() => getDiscomBreakdown(visibleTickets), [visibleTickets]);

  const isRegionalPlus = salesRole === "regional_head" || salesRole === "sales_head";

  const stateBreakdown = useMemo(() => isRegionalPlus ? getStateBreakdown(visibleTickets) : [], [visibleTickets, isRegionalPlus]);
  const stateHeadPerf = useMemo(() => isRegionalPlus ? getStateHeadPerformance(visibleTickets, MOCK_EMPLOYEES) : [], [visibleTickets, isRegionalPlus]);
  const criticalAlerts = useMemo(() => isSalesHead ? getCriticalAlerts(visibleTickets) : [], [visibleTickets, isSalesHead]);
  const stateAlerts = useMemo(() => isRegionalPlus ? getStateReallocationAlerts(visibleTickets, MOCK_EMPLOYEES) : [], [visibleTickets, isRegionalPlus]);

  // State-wise KPI sub-text for onboarded card
  const onboardedByState = useMemo(() => {
    if (!isRegionalPlus) return "";
    return stateBreakdown.filter(s => s.onboarded > 0).map(s => `${s.state.split(" ")[0]}: ${s.onboarded}`).join(", ");
  }, [stateBreakdown, isRegionalPlus]);

  // Escalation filters for regional
  const filteredBreachedTickets = useMemo(() => {
    let filtered = breachedTickets;
    if (escalationStateFilter !== "all") filtered = filtered.filter(t => t.state === escalationStateFilter);
    if (escalationDiscomFilter !== "all") filtered = filtered.filter(t => t.discom === escalationDiscomFilter);
    if (escalationSHFilter !== "all") {
      const sh = MOCK_EMPLOYEES.find(e => e.id === escalationSHFilter);
      if (sh) filtered = filtered.filter(t => t.state === sh.assignedState);
    }
    return filtered;
  }, [breachedTickets, escalationStateFilter, escalationDiscomFilter, escalationSHFilter]);

  const uniqueStates = useMemo(() => [...new Set(visibleTickets.map(t => t.state))].sort(), [visibleTickets]);
  const uniqueDiscoms = useMemo(() => [...new Set(visibleTickets.map(t => t.discom))].sort(), [visibleTickets]);
  const stateHeadEmployees = useMemo(() => MOCK_EMPLOYEES.filter(e => e.salesRole === "state_head" && (salesRole === "sales_head" || e.assignedRegion === assignedRegion)), [salesRole, assignedRegion]);

  const activeTickets = visibleTickets.filter(t => t.currentStage !== "Active");
  const onboardedTickets = visibleTickets.filter(t => t.currentStage === "Active");
  const stuckTickets = activeTickets.filter(t => getDaysInCurrentStage(t) > 2);

  // Team performance data per CRM
  const teamPerformance = useMemo(() => {
    return visibleEmployees
      .filter(e => e.salesRole === "sales_crm")
      .map(emp => {
        const empTickets = visibleTickets.filter(t => t.assigneeId === emp.id);
        const empActive = empTickets.filter(t => t.currentStage !== "Active");
        const empOnboarded = empTickets.filter(t => t.currentStage === "Active");
        const empStuck = empActive.filter(t => getDaysInCurrentStage(t) > 2);
        const empBreached = empActive.filter(isTATBreached);
        const avgTAT = empActive.length > 0
          ? Math.round(empActive.reduce((s, t) => s + getDaysInCurrentStage(t), 0) / empActive.length)
          : 0;
        const seed = emp.id.charCodeAt(0) + emp.id.charCodeAt(emp.id.length - 1);
        const weeklyVelocity = Array.from({ length: 6 }, (_, i) => {
          const base = empOnboarded.length > 0 ? empOnboarded.length : 1;
          return Math.max(0, Math.round(base * (0.5 + Math.sin(seed + i) * 0.4 + i * 0.08)));
        });
        const totalLoadMW = empTickets.reduce((s, t) => s + t.sanctionedLoadMW, 0);
        const onboardedLoadMW = empOnboarded.reduce((s, t) => s + t.sanctionedLoadMW, 0);
        return {
          ...emp,
          totalAssigned: empTickets.length,
          activeCount: empActive.length,
          onboardedCount: empOnboarded.length,
          stuckCount: empStuck.length,
          breachedCount: empBreached.length,
          avgTAT,
          completionRate: empTickets.length > 0 ? Math.round((empOnboarded.length / empTickets.length) * 100) : 0,
          weeklyVelocity,
          totalLoadMW,
          onboardedLoadMW,
        };
      });
  }, [visibleEmployees, visibleTickets]);

  // Stage-wise customer distribution for pie chart
  const stageDistribution = useMemo(() => {
    return TICKET_STAGES.map((stage, i) => ({
      name: stage,
      value: funnelCounts[stage],
      fill: STAGE_COLORS[i],
    })).filter(d => d.value > 0);
  }, [funnelCounts]);

  const funnelData = TICKET_STAGES.map((stage, i) => ({
    name: stage,
    value: funnelCounts[stage],
    fill: STAGE_COLORS[i],
  }));

  const handleStageAdvance = (ticket: OnboardingTicket) => {
    const idx = TICKET_STAGES.indexOf(ticket.currentStage);
    if (idx >= TICKET_STAGES.length - 1) return;
    setSelectedTicket(ticket);
    setTargetStage(TICKET_STAGES[idx + 1]);
    setNoteModalOpen(true);
  };

  const handleNoteConfirm = (note: string, followUpDate?: string) => {
    if (!selectedTicket) return;
    const updated = advanceTicketStage(tickets, selectedTicket.id, targetStage, note, employeeId, "Manager", followUpDate);
    setTickets(updated);
    saveTickets(updated);
    // Fire notification for stage advance
    const targets = computeTargets(salesRole as SalesRole, selectedTicket.state, selectedTicket.region);
    addNotification({
      type: "update",
      priority: "info",
      title: "Stage Advanced",
      message: `${selectedTicket.customerName} (${selectedTicket.sanctionedLoadMW} MW) moved to ${targetStage} by ${SALES_ROLE_LABELS[salesRole as SalesRole]}`,
      sourceRole: salesRole as SalesRole,
      sourceEmployeeId: employeeId,
      sourceName: SALES_ROLE_LABELS[salesRole as SalesRole],
      ...targets,
      ticketId: selectedTicket.id,
      customerName: selectedTicket.customerName,
      loadMW: selectedTicket.sanctionedLoadMW,
      currentStage: targetStage,
      responseRequired: false,
    });
    logEmployeeAction(
      "Stage Advanced",
      `${selectedTicket.customerName}: ${selectedTicket.currentStage} → ${targetStage}`,
      "success",
      { category: "Sales-CommandCenter", oldValue: selectedTicket.currentStage, newValue: targetStage }
    );
    toast.success(`Ticket ${selectedTicket.id} advanced to ${targetStage}`);
  };

  const handleReassign = () => {
    if (!reassignTicketId || !reassignTarget || !reassignReason) return;
    const emp = MOCK_EMPLOYEES.find(e => e.id === reassignTarget);
    if (!emp) return;
    // Show confirmation modal first
    setReassignConfirmOpen(true);
  };

  const handleReassignConfirmed = () => {
    const emp = MOCK_EMPLOYEES.find(e => e.id === reassignTarget);
    if (!emp) return;
    const ticket = tickets.find(t => t.id === reassignTicketId);
    const finalReason = reassignReason === "Other" ? reassignReasonOther.trim() || "Other" : reassignReason;
    const levelLabel = reassignLevel === "crm" ? "CRM" : reassignLevel === "state_head" ? "State Head" : "Cross-Region";
    const updated = reassignTicket(tickets, reassignTicketId, emp.id, emp.name, `[${levelLabel}] ${finalReason}`, employeeId);
    setTickets(updated);
    saveTickets(updated);
    // Fire notification to assigned CRM with accept/decline/forward
    addNotification({
      type: "reassign",
      priority: "action",
      title: "New Customer Assigned",
      message: `You have been assigned '${ticket?.customerName || reassignTicketId}' (${ticket?.sanctionedLoadMW || 0} MW) — Stage: ${ticket?.currentStage || "Unknown"} by ${SALES_ROLE_LABELS[salesRole as SalesRole]}`,
      sourceRole: salesRole as SalesRole,
      sourceEmployeeId: employeeId,
      sourceName: SALES_ROLE_LABELS[salesRole as SalesRole],
      targetRoles: [],
      targetEmployeeIds: [emp.id],
      targetStates: [],
      targetRegions: [],
      ticketId: reassignTicketId,
      customerName: ticket?.customerName,
      loadMW: ticket?.sanctionedLoadMW,
      currentStage: ticket?.currentStage,
      responseRequired: true,
    });
    setReassignModalOpen(false);
    setReassignTicketId("");
    setReassignTarget("");
    setReassignReason("");
    setReassignReasonOther("");
    setReassignNote("");
    setReassignLevel("crm");
    logEmployeeAction(
      "Ticket Reassigned",
      `${ticket?.customerName || reassignTicketId}: → ${emp.name} [${levelLabel}] Reason: ${finalReason}`,
      "success",
      { category: "Sales-CommandCenter", oldValue: ticket?.assigneeName || "", newValue: emp.name }
    );
    toast.success(`Ticket reassigned to ${emp.name} (${levelLabel})`);
  };

  const handleEscalationOverride = () => {
    if (!overrideTicketId || !overrideReason || !overrideNote.trim()) return;
    const actionLabel = overrideAction === "force_escalation" ? "Force Escalation" : overrideAction === "override_delay" ? "Override Delay" : "Priority Assigned";
    const ticket = tickets.find(t => t.id === overrideTicketId);
    const updated = setTATBreachReason(tickets, overrideTicketId, `[${actionLabel}] ${overrideReason}`, employeeId, "Sales Head");
    setTickets(updated);
    saveTickets(updated);
    // Fire escalation notification to all below
    if (ticket) {
      const targets = computeTargets(salesRole as SalesRole, ticket.state, ticket.region);
      addNotification({
        type: "escalation",
        priority: "critical",
        title: `${actionLabel} — ${ticket.customerName}`,
        message: `Sales Head applied ${actionLabel}: ${overrideReason}. ${overrideNote}`,
        sourceRole: salesRole as SalesRole,
        sourceEmployeeId: employeeId,
        sourceName: "Sales Head",
        ...targets,
        ticketId: overrideTicketId,
        customerName: ticket.customerName,
        loadMW: ticket.sanctionedLoadMW,
        currentStage: ticket.currentStage,
        responseRequired: false,
      });
    }
    setOverrideModalOpen(false);
    setOverrideTicketId("");
    setOverrideAction("force_escalation");
    setOverrideReason("");
    setOverrideNote("");
    logEmployeeAction(
      `Escalation Override: ${actionLabel}`,
      `${ticket?.customerName || overrideTicketId}: ${overrideReason} — "${overrideNote}"`,
      "success",
      { category: "Sales-CommandCenter" }
    );
    toast.success(`${actionLabel} applied to ticket`);
  };

  const openOverride = (ticketId: string, action: "force_escalation" | "override_delay" | "assign_priority") => {
    setOverrideTicketId(ticketId);
    setOverrideAction(action);
    setOverrideModalOpen(true);
  };

  const handleTATBreachReasonSubmit = () => {
    if (!tatBreachTicketId || !tatBreachReasonVal) return;
    const finalReason = tatBreachReasonVal === "Other" ? tatBreachReasonOther.trim() || "Other" : tatBreachReasonVal;
    const updated = setTATBreachReason(tickets, tatBreachTicketId, finalReason, employeeId, "Manager");
    setTickets(updated);
    saveTickets(updated);

    // Fire notification for TAT breach reason logging
    const ticket = tickets.find(t => t.id === tatBreachTicketId);
    if (ticket) {
      const currentEmp = MOCK_EMPLOYEES.find(e => e.id === employeeId);
      const targets = computeTargets(salesRole as SalesRole, ticket.state, ticket.region);
      addNotification({
        type: "escalation",
        priority: "action",
        title: `TAT Breach Reason Logged — ${ticket.customerName}`,
        message: `${currentEmp?.name || "Manager"} logged TAT breach reason for "${ticket.customerName}" (${ticket.sanctionedLoadMW} MW, Stage: ${ticket.currentStage}): "${finalReason}"`,
        sourceRole: salesRole as SalesRole,
        sourceEmployeeId: employeeId,
        sourceName: currentEmp?.name || "Manager",
        ...targets,
        ticketId: ticket.id,
        customerName: ticket.customerName,
        loadMW: ticket.sanctionedLoadMW,
        currentStage: ticket.currentStage,
        responseRequired: false,
      });
    }

    setTatBreachModalOpen(false);
    setTatBreachTicketId("");
    setTatBreachReasonVal("");
    setTatBreachReasonOther("");
    logEmployeeAction(
      "TAT Breach Reason Logged",
      `${ticket?.customerName || tatBreachTicketId}: "${finalReason}"`,
      "success",
      { category: "Sales-CommandCenter" }
    );
    toast.success("TAT breach reason logged");
  };

  const openReassign = (ticketId: string) => {
    setReassignTicketId(ticketId);
    setReassignModalOpen(true);
  };

  const openTATBreachReason = (ticketId: string) => {
    setTatBreachTicketId(ticketId);
    setTatBreachModalOpen(true);
  };

  // Filtered actionable tickets
  const actionableTicketsBase = useMemo(() => {
    const combined = [
      ...stuckTickets,
      ...breachedTickets.filter(b => !stuckTickets.find(s => s.id === b.id)),
    ];
    return combined;
  }, [stuckTickets, breachedTickets]);

  const filteredActionableTickets = useMemo(() => {
    let filtered = [...actionableTicketsBase];
    if (ticketFilterChip === "stuck48") {
      filtered = filtered.filter(t => getHoursOverdue(t) > 0);
    } else if (ticketFilterChip === "reassigned") {
      filtered = filtered.filter(t => (t.reassignmentHistory?.length || 0) > 0);
    } else if (ticketFilterChip === "highload") {
      filtered = filtered.filter(t => t.sanctionedLoadMW > 15);
    }
    return filtered;
  }, [actionableTicketsBase, ticketFilterChip]);

  const contextLabel = salesRole === "state_head" ? assignedState
    : salesRole === "regional_head" ? `${assignedRegion} Region`
    : salesRole === "sales_head" ? "National" : "";

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div>
          <h1 className="text-xl font-bold text-foreground">{activeTab === "escalations" ? "Escalation Hub" : "Command Center"}</h1>
          <p className="text-[13px] text-muted-foreground">{SALES_ROLE_LABELS[salesRole as SalesRole]} — {contextLabel}</p>
        </div>
        <Badge variant="outline" className="text-[13px]">
          {activeTab === "escalations"
            ? `${breachedTickets.length} TAT Breached`
            : `${visibleTickets.length} Total · ${onboardedTickets.length} Onboarded · ${stuckTickets.length} Stuck`}
        </Badge>
      </div>

      {/* Regional Alerts Banner — Sales Head */}
      {isSalesHead && criticalAlerts.length > 0 && (
        <div className="bg-destructive/10 border border-destructive/30 rounded-lg p-3 space-y-1.5">
          <div className="flex items-center gap-2 text-sm font-semibold text-destructive">
            <ShieldAlert className="w-4 h-4" /> Regional Alerts — Requires Intervention
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1">
            {criticalAlerts.slice(0, 8).map((a, i) => (
              <div key={i} className="flex items-center gap-2 text-[13px] text-muted-foreground">
                <span className={cn("w-1.5 h-1.5 rounded-full shrink-0", a.severity === "critical" ? "bg-destructive" : "bg-amber-500")} />
                <span>{a.message}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab !== "escalations" && (<>
      {unavailableWarnings.length > 0 && (
        <div className="bg-amber-500/10 border border-amber-500/30 rounded-lg p-3 space-y-1">
          <div className="flex items-center gap-2 text-sm font-medium text-amber-700 dark:text-amber-400">
            <UserX className="w-4 h-4" /> Reallocation Required
          </div>
          {unavailableWarnings.map(w => (
            <p key={w.employee.id} className="text-[13px] text-muted-foreground">
              <span className="font-medium">{w.employee.name}</span> is unavailable with {w.activeTickets.length} active ticket(s)
            </p>
          ))}
        </div>
      )}

      {/* Unified KPI Strip — 6 Critical Metrics */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <Card className="border-border bg-card/80">
          <CardContent className="p-3 space-y-0.5">
            <div className="flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5 text-secondary" />
              <span className="text-[13px] text-muted-foreground">Total Customers</span>
            </div>
            <div className="text-2xl font-bold tabular-nums">{onboardingOverview.total}</div>
          </CardContent>
        </Card>
        <Card className="border-border bg-card/80">
          <CardContent className="p-3 space-y-0.5">
            <div className="flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
              <span className="text-[13px] text-muted-foreground">Onboarded</span>
            </div>
            <div className="text-2xl font-bold tabular-nums text-emerald-600">{onboardingOverview.onboarded}</div>
            <p className="text-[13px] text-muted-foreground">{onboardingOverview.onboarded} / {onboardingOverview.total} ({onboardingOverview.total > 0 ? Math.round((onboardingOverview.onboarded / onboardingOverview.total) * 100) : 0}%)</p>
            {isRegionalPlus && onboardedByState && (
              <p className="text-[9px] text-muted-foreground truncate" title={onboardedByState}>{onboardedByState}</p>
            )}
          </CardContent>
        </Card>
        <Card className="border-border bg-card/80">
          <CardContent className="p-3 space-y-0.5">
            <div className="flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-amber-500" />
              <span className="text-[13px] text-muted-foreground">In Progress</span>
            </div>
            <div className="text-2xl font-bold tabular-nums text-amber-600">{onboardingOverview.inProgress}</div>
          </CardContent>
        </Card>
        <Card className="border-border bg-card/80">
          <CardContent className="p-3 space-y-0.5">
            <div className="flex items-center gap-1.5">
              <ShieldAlert className="w-3.5 h-3.5 text-destructive" />
              <span className="text-[13px] text-muted-foreground">Stuck ({">"}48h)</span>
            </div>
            <div className="text-2xl font-bold tabular-nums text-destructive">{onboardingOverview.stuck}</div>
          </CardContent>
        </Card>
        <Card className="border-border bg-card/80">
          <CardContent className="p-3 space-y-0.5">
            <div className="flex items-center gap-1.5">
              <Zap className="w-3.5 h-3.5 text-secondary" />
              <span className="text-[13px] text-muted-foreground">Total Load</span>
            </div>
            <div className="text-2xl font-bold tabular-nums">{loadMetrics.totalLoadMW} <span className="text-[13px] font-normal text-muted-foreground">MW</span></div>
          </CardContent>
        </Card>
        <Card className="border-border bg-card/80">
          <CardContent className="p-3 space-y-0.5">
            <div className="flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
              <span className="text-[13px] text-muted-foreground">Onboarded Load</span>
            </div>
            <div className="text-2xl font-bold tabular-nums text-emerald-600">{loadMetrics.onboardedLoadMW} <span className="text-[13px] font-normal text-muted-foreground">MW</span></div>
          </CardContent>
        </Card>
      </div>

      {/* State Reallocation Alerts — Regional Head+ */}
      {isRegionalPlus && stateAlerts.length > 0 && (
        <div className="bg-destructive/10 border border-destructive/30 rounded-lg p-3 space-y-1">
          <div className="flex items-center gap-2 text-sm font-medium text-destructive">
            <AlertTriangle className="w-4 h-4" /> State Reallocation Alert
          </div>
          {stateAlerts.map(a => (
            <p key={a.state} className="text-[13px] text-muted-foreground">
              <span className="font-medium">⚠ {a.state}</span> requires attention — {a.stuckCount} stuck cases, avg TAT {a.avgTAT}h (State Head: {a.stateHeadName})
            </p>
          ))}
        </div>
      )}

      {/* ── Primary: Team/State Head Performance + Customer Split ── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* State Head Performance (Regional Head+) OR CRM Team Performance */}
        <Card className="lg:col-span-2">
          <CardHeader className="pb-2">
            <CardTitle className="text-base font-semibold flex items-center gap-2">
              {isRegionalPlus ? <><Crown className="w-4 h-4 text-secondary" /> State Head Performance</> : <><Users className="w-4 h-4 text-secondary" /> Team Performance</>}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="max-h-[400px] overflow-y-auto overflow-x-auto">
              {isRegionalPlus ? (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="text-[13px]">State Head</TableHead>
                    <TableHead className="text-[13px]">State</TableHead>
                    <TableHead className="text-[13px] text-center">Managed</TableHead>
                    <TableHead className="text-[13px] text-center">Onboarded</TableHead>
                    <TableHead className="text-[13px] text-center">Pipeline</TableHead>
                    <TableHead className="text-[13px] text-center">Stuck</TableHead>
                    <TableHead className="text-[13px] text-center">Load (MW)</TableHead>
                    <TableHead className="text-[13px] text-center">Conv %</TableHead>
                    <TableHead className="text-[13px] text-center">Avg TAT</TableHead>
                    <TableHead className="text-[13px] text-center">Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {stateHeadPerf.map((sh, idx) => {
                    const best = stateHeadPerf.reduce((a, b) => a.conversionPct > b.conversionPct ? a : b);
                    const worst = stateHeadPerf.reduce((a, b) => a.conversionPct < b.conversionPct ? a : b);
                    const isBest = sh.id === best.id && stateHeadPerf.length > 1;
                    const isWorst = sh.id === worst.id && stateHeadPerf.length > 1;
                    return (
                      <TableRow key={sh.id} className={cn(isBest && "bg-emerald-500/5", isWorst && "bg-destructive/5")}>
                        <TableCell className="text-[13px] font-medium">{sh.name}</TableCell>
                        <TableCell className="text-[13px]">{sh.state}</TableCell>
                        <TableCell className="text-[13px] text-center tabular-nums">{sh.customersManaged}</TableCell>
                        <TableCell className="text-[13px] text-center tabular-nums text-emerald-600 font-medium">{sh.onboarded}</TableCell>
                        <TableCell className="text-[13px] text-center tabular-nums">{sh.pipeline}</TableCell>
                        <TableCell className="text-[13px] text-center tabular-nums">{sh.stuck > 0 ? <span className="text-destructive font-bold">{sh.stuck}</span> : "0"}</TableCell>
                        <TableCell className="text-[13px] text-center tabular-nums font-medium">{sh.loadMW}</TableCell>
                        <TableCell className="text-center">
                          <Badge className={cn("text-[13px]", sh.conversionPct >= 70 ? "bg-emerald-500/15 text-emerald-600" : sh.conversionPct >= 40 ? "bg-amber-500/15 text-amber-600" : "bg-destructive/15 text-destructive")}>
                            {sh.conversionPct}%
                          </Badge>
                        </TableCell>
                        <TableCell className="text-[13px] text-center tabular-nums">{sh.avgTAT}d</TableCell>
                        <TableCell className="text-center">
                          <Badge className={cn("text-[13px]", sh.status === "Good" ? "bg-emerald-500/15 text-emerald-600" : sh.status === "Warning" ? "bg-amber-500/15 text-amber-600" : "bg-destructive/15 text-destructive")}>
                            {sh.status}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                  {stateHeadPerf.length === 0 && (
                    <TableRow><TableCell colSpan={10} className="text-center text-sm text-muted-foreground py-4">No state head data</TableCell></TableRow>
                  )}
                </TableBody>
              </Table>
              ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="text-[13px]">CRM</TableHead>
                    <TableHead className="text-[13px] text-center">Assigned</TableHead>
                    <TableHead className="text-[13px] text-center">Onboarded</TableHead>
                    <TableHead className="text-[13px] text-center">Pipeline</TableHead>
                    <TableHead className="text-[13px] text-center">Stuck</TableHead>
                    <TableHead className="text-[13px] text-center">Breached</TableHead>
                    <TableHead className="text-[13px] text-center">Avg Days</TableHead>
                    <TableHead className="text-[13px] text-center">Onboarding %</TableHead>
                    <TableHead className="text-[13px] text-center">Load (MW)</TableHead>
                    <TableHead className="text-[13px] text-center">Onb. Load</TableHead>
                    <TableHead className="text-[13px] text-center">Velocity</TableHead>
                    <TableHead className="text-[13px] text-center">Target / Actual</TableHead>
                    <TableHead className="text-[13px] text-center">Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {teamPerformance.map(emp => (
                    <TableRow key={emp.id} className={cn(!emp.available && "bg-amber-500/5")}>
                      <TableCell className="text-[13px] font-medium">{emp.name}<br /><span className="text-[13px] text-muted-foreground">{emp.assignedState}</span></TableCell>
                      <TableCell className="text-[13px] text-center tabular-nums">{emp.totalAssigned}</TableCell>
                      <TableCell className="text-[13px] text-center tabular-nums font-medium text-emerald-600">{emp.onboardedCount}</TableCell>
                      <TableCell className="text-[13px] text-center tabular-nums">{emp.activeCount}</TableCell>
                      <TableCell className="text-[13px] text-center tabular-nums">
                        {emp.stuckCount > 0 ? <span className="text-amber-600 font-bold">{emp.stuckCount}</span> : "0"}
                      </TableCell>
                      <TableCell className="text-[13px] text-center tabular-nums">
                        {emp.breachedCount > 0 ? <span className="text-destructive font-bold">{emp.breachedCount}</span> : "0"}
                      </TableCell>
                      <TableCell className="text-[13px] text-center tabular-nums">{emp.avgTAT}d</TableCell>
                      <TableCell className="text-center">
                        <Badge className={cn("text-[13px]", emp.completionRate >= 70 ? "bg-emerald-500/15 text-emerald-600" : emp.completionRate >= 40 ? "bg-amber-500/15 text-amber-600" : "bg-destructive/15 text-destructive")}>
                          {emp.completionRate}%
                        </Badge>
                      </TableCell>
                      <TableCell className="text-[13px] text-center tabular-nums font-medium">{emp.totalLoadMW}</TableCell>
                      <TableCell className="text-[13px] text-center tabular-nums text-emerald-600">{emp.onboardedLoadMW}</TableCell>
                      <TableCell className="text-center">
                        <div className="flex items-center justify-center" title="Weekly onboarding velocity (6 weeks)">
                          <Sparkline
                            data={emp.weeklyVelocity}
                            width={56}
                            height={18}
                            strokeColor={emp.completionRate >= 70 ? "hsl(var(--chart-2))" : emp.completionRate >= 40 ? "hsl(var(--chart-4))" : "hsl(var(--destructive))"}
                            fillColor={emp.completionRate >= 70 ? "hsl(var(--chart-2))" : emp.completionRate >= 40 ? "hsl(var(--chart-4))" : "hsl(var(--destructive))"}
                          />
                        </div>
                      </TableCell>
                      <TableCell className="text-[13px] text-center tabular-nums">{emp.targetOnboardings} / {emp.actualOnboardings}</TableCell>
                      <TableCell className="text-center">
                        <Badge className={cn("text-[13px]", emp.available ? "bg-emerald-500/15 text-emerald-600" : "bg-amber-500/15 text-amber-600")}>
                          {emp.available ? "Active" : "Away"}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Customer Split — Stage-wise Pie + Counts */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base font-semibold flex items-center gap-2">
              <Layers className="w-4 h-4 text-secondary" /> Customer Split
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <ResponsiveContainer width="100%" height={180}>
              <PieChart>
                <Pie data={stageDistribution} dataKey="value" cx="50%" cy="50%" innerRadius={40} outerRadius={70} paddingAngle={2}>
                  {stageDistribution.map((entry, i) => (
                    <Cell key={i} fill={entry.fill} />
                  ))}
                </Pie>
                <RTooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8, fontSize: 13 }} />
              </PieChart>
            </ResponsiveContainer>
            <div className="space-y-1.5">
              {funnelData.map((d, i) => (
                <div key={d.name} className="flex items-center justify-between text-[13px]">
                  <div className="flex items-center gap-2">
                    <div className="w-2.5 h-2.5 rounded-sm" style={{ background: STAGE_COLORS[i] }} />
                    <span className="text-muted-foreground">{d.name}</span>
                  </div>
                  <span className="font-medium tabular-nums">{d.value}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* State-wise Performance Table — Regional Head+ only */}
      {isRegionalPlus && stateBreakdown.length > 0 && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base font-semibold flex items-center gap-2">
              <MapPin className="w-4 h-4 text-secondary" /> State-wise Performance
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="max-h-[400px] overflow-y-auto overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="text-[13px]">State</TableHead>
                    <TableHead className="text-[13px] text-center">Total</TableHead>
                    <TableHead className="text-[13px] text-center">Onboarded</TableHead>
                    <TableHead className="text-[13px] text-center">In Progress</TableHead>
                    <TableHead className="text-[13px] text-center">Stuck ({">"}48h)</TableHead>
                    <TableHead className="text-[13px] text-center">Total Load</TableHead>
                    <TableHead className="text-[13px] text-center">Onb. Load</TableHead>
                    <TableHead className="text-[13px] text-center">Avg TAT</TableHead>
                    <TableHead className="text-[13px] text-center">Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {stateBreakdown.map(s => {
                    const best = stateBreakdown.reduce((a, b) => a.onboarded > b.onboarded ? a : b);
                    const worst = stateBreakdown.reduce((a, b) => a.stuck > b.stuck ? a : b);
                    return (
                      <TableRow key={s.state} className={cn(s.state === best.state && stateBreakdown.length > 1 && "bg-emerald-500/5", s.state === worst.state && worst.stuck > 0 && stateBreakdown.length > 1 && "bg-destructive/5")}>
                        <TableCell className="text-[13px] font-medium">{s.state}</TableCell>
                        <TableCell className="text-[13px] text-center tabular-nums">{s.total}</TableCell>
                        <TableCell className="text-[13px] text-center tabular-nums text-emerald-600 font-medium">{s.onboarded}</TableCell>
                        <TableCell className="text-[13px] text-center tabular-nums">{s.inProgress}</TableCell>
                        <TableCell className="text-[13px] text-center tabular-nums">{s.stuck > 0 ? <span className="text-destructive font-bold">{s.stuck}</span> : "0"}</TableCell>
                        <TableCell className="text-[13px] text-center tabular-nums font-medium">{s.totalLoadMW} MW</TableCell>
                        <TableCell className="text-[13px] text-center tabular-nums text-emerald-600">{s.onboardedLoadMW} MW</TableCell>
                        <TableCell className="text-[13px] text-center tabular-nums">{s.avgTAT}d</TableCell>
                        <TableCell className="text-center">
                          <Badge className={cn("text-[13px]", s.status === "Good" ? "bg-emerald-500/15 text-emerald-600" : s.status === "Warning" ? "bg-amber-500/15 text-amber-600" : "bg-destructive/15 text-destructive")}>
                            {s.status}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Section D: DISCOM-wise Breakdown */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base font-semibold flex items-center gap-2">
            <Building2 className="w-4 h-4 text-secondary" /> DISCOM-wise Breakdown
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="max-h-[400px] overflow-y-auto overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="text-[13px]">DISCOM</TableHead>
                  <TableHead className="text-[13px] text-center">Total Customers</TableHead>
                  <TableHead className="text-[13px] text-center">Onboarded</TableHead>
                  <TableHead className="text-[13px] text-center">In Progress</TableHead>
                  <TableHead className="text-[13px] text-center">Load (MW)</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {discomBreakdown.map(d => (
                  <TableRow key={d.discom}>
                    <TableCell className="text-[13px] font-medium">{d.discom}</TableCell>
                    <TableCell className="text-[13px] text-center tabular-nums">{d.total}</TableCell>
                    <TableCell className="text-[13px] text-center tabular-nums text-emerald-600 font-medium">{d.onboarded}</TableCell>
                    <TableCell className="text-[13px] text-center tabular-nums">{d.inProgress}</TableCell>
                    <TableCell className="text-[13px] text-center tabular-nums font-medium">{d.loadMW}</TableCell>
                  </TableRow>
                ))}
                {discomBreakdown.length === 0 && (
                  <TableRow><TableCell colSpan={5} className="text-center text-sm text-muted-foreground py-4">No data</TableCell></TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* ── Funnel Visualization ── */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base font-semibold">Onboarding Funnel</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
            {funnelData.map((d, i) => (
              <div key={d.name} className="p-2 rounded-md bg-muted/30 text-center space-y-0.5">
                <div className="text-lg font-bold tabular-nums">{d.value}</div>
                <div className="text-[13px] text-muted-foreground leading-tight">{d.name}</div>
                {i < funnelData.length - 1 && d.value > 0 && funnelData[i + 1].value > 0 && (
                  <div className="text-[9px] text-muted-foreground">
                    → {Math.round((funnelData[i + 1].value / d.value) * 100)}%
                  </div>
                )}
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
      </>)}


      {/* ── Daily Actionables: Assign / Reassign (CRM only) ── */}
      {salesRole === "sales_crm" && (
        <Tabs value={activeTab} onValueChange={(v) => navigate(v === "escalations" ? "?tab=escalations" : "", { replace: true })} className="space-y-4">
          {activeTab !== "escalations" && (
          <TabsList className="bg-muted/50">
            <TabsTrigger value="actionables" className="text-sm gap-1.5">
              <Repeat2 className="w-3.5 h-3.5" /> Assign / Reassign
            </TabsTrigger>
            <TabsTrigger value="escalations" className="text-sm gap-1.5">
              <AlertTriangle className="w-3.5 h-3.5" /> Escalation Hub
            </TabsTrigger>
          </TabsList>
          )}

          <TabsContent value="actionables" className="space-y-3">
            <Card>
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <CardTitle className="text-base font-semibold flex items-center gap-2">
                    <Repeat2 className="w-4 h-4 text-secondary" /> Tickets Requiring Action ({filteredActionableTickets.length})
                  </CardTitle>
                  <div className="flex items-center gap-1.5">
                    {[
                      { key: "all", label: "All" },
                      { key: "stuck48", label: "Stuck > 48 hrs" },
                      { key: "reassigned", label: "Reassigned" },
                      { key: "highload", label: "High Load (>15 MW)" },
                    ].map(chip => (
                      <Button
                        key={chip.key}
                        size="sm"
                        variant={ticketFilterChip === chip.key ? "default" : "outline"}
                        className="h-6 text-[13px] px-2"
                        onClick={() => setTicketFilterChip(chip.key)}
                      >
                        {chip.label}
                      </Button>
                    ))}
                  </div>
                </div>
                <p className="text-[13px] text-muted-foreground">Customers stuck {">"}2 days or breaching TAT — reassign or advance.</p>
              </CardHeader>
              <CardContent>
                {filteredActionableTickets.length === 0 ? (
                  <p className="text-sm text-muted-foreground text-center py-6">No tickets match this filter 🎉</p>
                ) : (
                  <div className="max-h-[400px] overflow-y-auto overflow-x-auto">
                    <TooltipProvider>
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead className="text-[13px]">Customer</TableHead>
                            <TableHead className="text-[13px]">Stage</TableHead>
                            <TableHead className="text-[13px] text-center">Days</TableHead>
                            <TableHead className="text-[13px] text-center">Load (MW)</TableHead>
                            <TableHead className="text-[13px]">CRM</TableHead>
                            <TableHead className="text-[13px] text-center">Flag</TableHead>
                            <TableHead className="text-[13px] text-right">Actions</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {filteredActionableTickets.map(t => {
                            const breached = isTATBreached(t);
                            return (
                              <TableRow key={t.id} className={breached ? "bg-destructive/5" : "bg-amber-500/5"}>
                                <TableCell className="text-[13px] font-medium">{t.customerName}</TableCell>
                                <TableCell><Badge variant="outline" className="text-[13px]">{t.currentStage}</Badge></TableCell>
                                <TableCell className="text-center">
                                  <span className={cn("text-[13px] font-bold tabular-nums", breached ? "text-destructive" : "text-amber-600")}>{getDaysInCurrentStage(t)}d</span>
                                </TableCell>
                                <TableCell className="text-[13px] text-center tabular-nums font-medium">{t.sanctionedLoadMW}</TableCell>
                                <TableCell className="text-[13px]">{t.assigneeName}</TableCell>
                                <TableCell className="text-center">
                                  {breached ? (
                                    <Tooltip>
                                      <TooltipTrigger>
                                        <Badge className="bg-destructive/15 text-destructive text-[9px]">
                                          TAT Breached
                                        </Badge>
                                      </TooltipTrigger>
                                      <TooltipContent className="text-[13px] max-w-[200px]">
                                        {t.tatBreachReason ? `Reason: ${t.tatBreachReason}` : "No reason logged yet"}
                                      </TooltipContent>
                                    </Tooltip>
                                  ) : (
                                    <Badge className="bg-amber-500/15 text-amber-600 text-[9px]">Stuck</Badge>
                                  )}
                                  {(t.reassignmentHistory?.length || 0) > 0 && (
                                    <Tooltip>
                                      <TooltipTrigger>
                                        <Badge className="bg-blue-500/15 text-blue-600 text-[9px] ml-1">Reassigned</Badge>
                                      </TooltipTrigger>
                                      <TooltipContent className="text-[13px] max-w-[250px]">
                                        Last: {t.reassignmentHistory[t.reassignmentHistory.length - 1]?.reason}
                                      </TooltipContent>
                                    </Tooltip>
                                  )}
                                </TableCell>
                                <TableCell className="text-right space-x-1">
                                  <Button size="sm" variant="ghost" className="h-7 text-[13px] gap-1" onClick={() => openReassign(t.id)}>
                                    <Repeat2 className="w-3 h-3" /> Reassign
                                  </Button>
                                  <Button size="sm" variant="ghost" className="h-7 text-[13px] gap-1" onClick={() => handleStageAdvance(t)}>
                                    <ArrowRight className="w-3 h-3" /> Advance
                                  </Button>
                                  <Button size="sm" variant="ghost" className="h-7 text-[13px] gap-1" onClick={() => setTimelineTicket(t)}>
                                    <Eye className="w-3 h-3" /> View
                                  </Button>
                                </TableCell>
                              </TableRow>
                            );
                          })}
                        </TableBody>
                      </Table>
                    </TooltipProvider>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="escalations" className="space-y-3">
            <Card>
              <CardHeader className="pb-2 space-y-2">
                <CardTitle className="text-base font-semibold flex items-center gap-2 text-destructive">
                  <AlertTriangle className="w-4 h-4" /> TAT Breached ({filteredBreachedTickets.length})
                </CardTitle>
                {isRegionalPlus && (
                  <div className="flex items-center gap-2 flex-wrap">
                    <Select value={escalationStateFilter} onValueChange={setEscalationStateFilter}>
                      <SelectTrigger className="h-7 text-sm w-[140px]"><SelectValue placeholder="State" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all" className="text-[13px]">All States</SelectItem>
                        {uniqueStates.map(s => <SelectItem key={s} value={s} className="text-[13px]">{s}</SelectItem>)}
                      </SelectContent>
                    </Select>
                    <Select value={escalationDiscomFilter} onValueChange={setEscalationDiscomFilter}>
                      <SelectTrigger className="h-7 text-sm w-[130px]"><SelectValue placeholder="DISCOM" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all" className="text-[13px]">All DISCOMs</SelectItem>
                        {uniqueDiscoms.map(d => <SelectItem key={d} value={d} className="text-[13px]">{d}</SelectItem>)}
                      </SelectContent>
                    </Select>
                    <Select value={escalationSHFilter} onValueChange={setEscalationSHFilter}>
                      <SelectTrigger className="h-7 text-sm w-[150px]"><SelectValue placeholder="State Head" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all" className="text-[13px]">All State Heads</SelectItem>
                        {stateHeadEmployees.map(e => <SelectItem key={e.id} value={e.id} className="text-[13px]">{e.name}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                )}
              </CardHeader>
              <CardContent>
                {filteredBreachedTickets.length === 0 ? (
                  <p className="text-sm text-muted-foreground text-center py-6">All tickets within TAT threshold 🎉</p>
                ) : (
                  <div className="max-h-[400px] overflow-y-auto overflow-x-auto">
                    <TooltipProvider>
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead className="text-[13px]">Customer</TableHead>
                            {isRegionalPlus && <TableHead className="text-[13px]">State</TableHead>}
                            {isRegionalPlus && <TableHead className="text-[13px]">DISCOM</TableHead>}
                            <TableHead className="text-[13px]">Stage</TableHead>
                            <TableHead className="text-[13px] text-center">Hours Overdue</TableHead>
                            {isRegionalPlus && <TableHead className="text-[13px]">State Head</TableHead>}
                            <TableHead className="text-[13px]">CRM</TableHead>
                            <TableHead className="text-[13px] text-center">Breach Reason</TableHead>
                            <TableHead className="text-[13px] text-right">Actions</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {filteredBreachedTickets.map(t => {
                            const sh = MOCK_EMPLOYEES.find(e => e.salesRole === "state_head" && e.assignedState === t.state);
                            return (
                              <TableRow key={t.id} className="bg-destructive/5">
                                <TableCell className="text-[13px] font-medium">{t.customerName}</TableCell>
                                {isRegionalPlus && <TableCell className="text-[13px]">{t.state}</TableCell>}
                                {isRegionalPlus && <TableCell className="text-[13px]">{t.discom}</TableCell>}
                                <TableCell>
                                  <Badge variant="outline" className="text-[13px] border-destructive/30 text-destructive">{t.currentStage}</Badge>
                                </TableCell>
                                <TableCell className="text-[13px] text-center font-bold text-destructive tabular-nums">{getHoursOverdue(t)}h</TableCell>
                                {isRegionalPlus && <TableCell className="text-[13px]">{sh?.name || "—"}</TableCell>}
                                <TableCell className="text-[13px]">{t.assigneeName}</TableCell>
                                <TableCell className="text-center">
                                  {t.tatBreachReason ? (
                                    <Tooltip>
                                      <TooltipTrigger>
                                        <Badge className="bg-amber-500/15 text-amber-600 text-[9px]">{t.tatBreachReason}</Badge>
                                      </TooltipTrigger>
                                      <TooltipContent className="text-[13px]">Reason: {t.tatBreachReason}</TooltipContent>
                                    </Tooltip>
                                  ) : (
                                    <Badge className="bg-muted text-muted-foreground text-[9px]">Not logged</Badge>
                                  )}
                                </TableCell>
                                <TableCell className="text-right space-x-1">
                                  {!t.tatBreachReason && (
                                    <Button size="sm" variant="ghost" className="h-7 text-[13px] gap-1 text-amber-600" onClick={() => openTATBreachReason(t.id)}>
                                      <FileWarning className="w-3 h-3" /> Log Reason
                                    </Button>
                                  )}
                                  <Button size="sm" variant="ghost" className="h-7 text-[13px] gap-1" onClick={() => openReassign(t.id)}>
                                    <Repeat2 className="w-3 h-3" /> Reassign
                                  </Button>
                                  {isRegionalPlus && (
                                    <Button size="sm" variant="ghost" className="h-7 text-[13px] gap-1 text-amber-600" onClick={() => {
                                      logEmployeeAction("Escalate to State Head", `${t.customerName}: Escalated to ${sh?.name || "N/A"}`, "success", { category: "Sales-CommandCenter" });
                                      toast.info(`Escalated to State Head: ${sh?.name || "N/A"}`);
                                    }}>
                                      <Send className="w-3 h-3" /> Escalate
                                    </Button>
                                  )}
                                  {isSalesHead && (
                                    <>
                                      <Button size="sm" variant="ghost" className="h-7 text-[13px] gap-1 text-destructive" onClick={() => openOverride(t.id, "force_escalation")}>
                                        <ShieldAlert className="w-3 h-3" /> Force
                                      </Button>
                                      <Button size="sm" variant="ghost" className="h-7 text-[13px] gap-1 text-amber-600" onClick={() => openOverride(t.id, "override_delay")}>
                                        <Clock className="w-3 h-3" /> Override
                                      </Button>
                                      <Button size="sm" variant="ghost" className="h-7 text-[13px] gap-1 text-secondary" onClick={() => openOverride(t.id, "assign_priority")}>
                                        <Target className="w-3 h-3" /> Priority
                                      </Button>
                                    </>
                                  )}
                                  <Button size="sm" variant="ghost" className="h-7 text-[13px] gap-1" onClick={() => setTimelineTicket(t)}>
                                    <Eye className="w-3 h-3" /> View
                                  </Button>
                                </TableCell>
                              </TableRow>
                            );
                          })}
                        </TableBody>
                      </Table>
                    </TooltipProvider>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      )}

      {/* ── Escalation Hub for non-CRM roles (standalone, no tabs) ── */}
      {salesRole !== "sales_crm" && activeTab === "escalations" && (
        <Card>
          <CardHeader className="pb-2 space-y-2">
            <CardTitle className="text-base font-semibold flex items-center gap-2 text-destructive">
              <AlertTriangle className="w-4 h-4" /> TAT Breached ({filteredBreachedTickets.length})
            </CardTitle>
            {isRegionalPlus && (
              <div className="flex items-center gap-2 flex-wrap">
                <Select value={escalationStateFilter} onValueChange={setEscalationStateFilter}>
                  <SelectTrigger className="h-7 text-sm w-[140px]"><SelectValue placeholder="State" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all" className="text-[13px]">All States</SelectItem>
                    {uniqueStates.map(s => <SelectItem key={s} value={s} className="text-[13px]">{s}</SelectItem>)}
                  </SelectContent>
                </Select>
                <Select value={escalationDiscomFilter} onValueChange={setEscalationDiscomFilter}>
                  <SelectTrigger className="h-7 text-sm w-[130px]"><SelectValue placeholder="DISCOM" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all" className="text-[13px]">All DISCOMs</SelectItem>
                    {uniqueDiscoms.map(d => <SelectItem key={d} value={d} className="text-[13px]">{d}</SelectItem>)}
                  </SelectContent>
                </Select>
                <Select value={escalationSHFilter} onValueChange={setEscalationSHFilter}>
                  <SelectTrigger className="h-7 text-sm w-[150px]"><SelectValue placeholder="State Head" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all" className="text-[13px]">All State Heads</SelectItem>
                    {stateHeadEmployees.map(e => <SelectItem key={e.id} value={e.id} className="text-[13px]">{e.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            )}
          </CardHeader>
          <CardContent>
            {filteredBreachedTickets.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-6">All tickets within TAT threshold 🎉</p>
            ) : (
              <div className="max-h-[400px] overflow-y-auto overflow-x-auto">
                <TooltipProvider>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="text-[13px]">Customer</TableHead>
                        {isRegionalPlus && <TableHead className="text-[13px]">State</TableHead>}
                        {isRegionalPlus && <TableHead className="text-[13px]">DISCOM</TableHead>}
                        <TableHead className="text-[13px]">Stage</TableHead>
                        <TableHead className="text-[13px] text-center">Hours Overdue</TableHead>
                        {isRegionalPlus && <TableHead className="text-[13px]">State Head</TableHead>}
                        <TableHead className="text-[13px]">CRM</TableHead>
                        <TableHead className="text-[13px] text-center">Breach Reason</TableHead>
                        <TableHead className="text-[13px] text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredBreachedTickets.map(t => {
                        const sh = MOCK_EMPLOYEES.find(e => e.salesRole === "state_head" && e.assignedState === t.state);
                        return (
                          <TableRow key={t.id} className="bg-destructive/5">
                            <TableCell className="text-[13px] font-medium">{t.customerName}</TableCell>
                            {isRegionalPlus && <TableCell className="text-[13px]">{t.state}</TableCell>}
                            {isRegionalPlus && <TableCell className="text-[13px]">{t.discom}</TableCell>}
                            <TableCell>
                              <Badge variant="outline" className="text-[13px] border-destructive/30 text-destructive whitespace-nowrap">{t.currentStage}</Badge>
                            </TableCell>
                            <TableCell className="text-[13px] text-center font-bold text-destructive tabular-nums">{getHoursOverdue(t)}h</TableCell>
                            {isRegionalPlus && <TableCell className="text-[13px]">{sh?.name || "—"}</TableCell>}
                            <TableCell className="text-[13px]">{t.assigneeName}</TableCell>
                            <TableCell className="text-center max-w-[140px]">
                              {t.tatBreachReason ? (
                                <Tooltip>
                                  <TooltipTrigger>
                                    <Badge className="bg-amber-500/15 text-amber-600 text-[9px] max-w-[130px] truncate inline-block">{t.tatBreachReason}</Badge>
                                  </TooltipTrigger>
                                  <TooltipContent className="text-[13px] max-w-xs">{t.tatBreachReason}</TooltipContent>
                                </Tooltip>
                              ) : (
                                <Badge className="bg-muted text-muted-foreground text-[9px]">Not logged</Badge>
                              )}
                            </TableCell>
                            <TableCell className="text-right">
                              <div className="flex items-center justify-end gap-1 whitespace-nowrap">
                                {!t.tatBreachReason && (
                                  <Button size="sm" variant="ghost" className="h-7 text-[13px] gap-1 text-amber-600" onClick={() => openTATBreachReason(t.id)}>
                                    <FileWarning className="w-3 h-3" /> Log Reason
                                  </Button>
                                )}
                                <Button size="sm" variant="ghost" className="h-7 text-[13px] gap-1" onClick={() => openReassign(t.id)}>
                                  <Repeat2 className="w-3 h-3" /> Reassign
                                </Button>
                                {t.currentStage !== "Active" && (
                                  <Button size="sm" variant="default" className="h-7 text-[13px] gap-1" onClick={() => handleStageAdvance(t)}>
                                    <ArrowRight className="w-3 h-3" /> Advance
                                  </Button>
                                )}
                                {isRegionalPlus && (
                                  <Button size="sm" variant="ghost" className="h-7 text-[13px] gap-1 text-amber-600" onClick={() => {
                                    logEmployeeAction("Escalate to State Head", `${t.customerName}: Escalated to ${sh?.name || "N/A"}`, "success", { category: "Sales-CommandCenter" });
                                    toast.info(`Escalated to State Head: ${sh?.name || "N/A"}`);
                                  }}>
                                    <Send className="w-3 h-3" /> Escalate
                                  </Button>
                                )}
                                {isSalesHead && (
                                  <>
                                    <Button size="sm" variant="ghost" className="h-7 text-[13px] gap-1 text-destructive" onClick={() => openOverride(t.id, "force_escalation")}>
                                      <ShieldAlert className="w-3 h-3" /> Force
                                    </Button>
                                    <Button size="sm" variant="ghost" className="h-7 text-[13px] gap-1 text-amber-600" onClick={() => openOverride(t.id, "override_delay")}>
                                      <Clock className="w-3 h-3" /> Override
                                    </Button>
                                    <Button size="sm" variant="ghost" className="h-7 text-[13px] gap-1 text-secondary" onClick={() => openOverride(t.id, "assign_priority")}>
                                      <Target className="w-3 h-3" /> Priority
                                    </Button>
                                  </>
                                )}
                                <Button size="sm" variant="ghost" className="h-7 text-[13px] gap-1" onClick={() => setTimelineTicket(t)}>
                                  <Eye className="w-3 h-3" /> View
                                </Button>
                              </div>
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </TooltipProvider>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Timeline drawer */}
      {timelineTicket && (
        <Dialog open={!!timelineTicket} onOpenChange={() => setTimelineTicket(null)}>
          <DialogContent className="max-w-lg max-h-[80vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="text-base">{timelineTicket.customerName} — History</DialogTitle>
            </DialogHeader>
            <CustomerTimeline notes={timelineTicket.actionNotes} />
          </DialogContent>
        </Dialog>
      )}

      {/* Reassign Modal — Multi-level for Regional Head & Sales Head */}
      <Dialog open={reassignModalOpen} onOpenChange={setReassignModalOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="text-base flex items-center gap-2">
              <Repeat2 className="w-4 h-4 text-secondary" /> Reassign Ticket
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            {/* Reassignment Level — Regional Head & Sales Head */}
            {(isRegionalPlus) && (
              <div className="space-y-1.5">
                <Label className="text-sm">Reassignment Level <span className="text-destructive">*</span></Label>
                <Select value={reassignLevel} onValueChange={(v) => { setReassignLevel(v as any); setReassignTarget(""); }}>
                  <SelectTrigger className="text-sm">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="crm" className="text-sm">Assign to CRM</SelectItem>
                    {salesRole === "regional_head" && (
                      <SelectItem value="state_head" className="text-sm">Assign to State Head</SelectItem>
                    )}
                    {isSalesHead && (
                      <>
                        <SelectItem value="state_head" className="text-sm">Assign to State Head</SelectItem>
                        <SelectItem value="cross_region" className="text-sm">Cross-Region Support</SelectItem>
                      </>
                    )}
                  </SelectContent>
                </Select>
              </div>
            )}

            <div className="space-y-1.5">
              <Label className="text-sm">
                Assign to {reassignLevel === "crm" ? "CRM" : reassignLevel === "state_head" ? "State Head" : "CRM (Cross-Region)"} <span className="text-destructive">*</span>
              </Label>
              <Select value={reassignTarget} onValueChange={setReassignTarget}>
                <SelectTrigger className="text-sm">
                  <SelectValue placeholder={`Select ${reassignLevel === "state_head" ? "State Head" : "CRM"}...`} />
                </SelectTrigger>
                <SelectContent>
                  {reassignLevel === "state_head"
                    ? MOCK_EMPLOYEES.filter(e => e.salesRole === "state_head" && e.available).map(e => (
                        <SelectItem key={e.id} value={e.id} className="text-sm">{e.name} — {e.assignedState}</SelectItem>
                      ))
                    : reassignLevel === "cross_region"
                      ? MOCK_EMPLOYEES.filter(e => e.salesRole === "sales_crm" && e.available).map(e => (
                          <SelectItem key={e.id} value={e.id} className="text-sm">{e.name} — {e.assignedState} ({e.assignedRegion})</SelectItem>
                        ))
                      : visibleEmployees.filter(e => e.salesRole === "sales_crm" && e.available).map(e => (
                          <SelectItem key={e.id} value={e.id} className="text-sm">{e.name} — {e.assignedState}</SelectItem>
                        ))
                  }
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label className="text-sm">Reassignment Reason <span className="text-destructive">*</span></Label>
              <Select value={reassignReason} onValueChange={setReassignReason}>
                <SelectTrigger className="text-sm">
                  <SelectValue placeholder="Select reason..." />
                </SelectTrigger>
                <SelectContent>
                  {REASSIGNMENT_REASONS.map(r => (
                    <SelectItem key={r} value={r} className="text-sm">{r}</SelectItem>
                  ))}
                  {isSalesHead && <SelectItem value="Escalation from region/state" className="text-sm">Escalation from region/state</SelectItem>}
                </SelectContent>
              </Select>
            </div>
            {reassignReason === "Other" && (
              <div className="space-y-1.5">
                <Label className="text-sm">Specify reason</Label>
                <Textarea
                  placeholder="Enter custom reason..."
                  value={reassignReasonOther}
                  onChange={(e) => setReassignReasonOther(e.target.value)}
                  className="min-h-[60px] resize-none text-sm"
                />
              </div>
            )}
            <div className="space-y-1.5">
              <Label className="text-sm">Notes</Label>
              <Textarea
                placeholder="Additional context..."
                value={reassignNote}
                onChange={(e) => setReassignNote(e.target.value)}
                className="min-h-[50px] resize-none text-sm"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => { setReassignModalOpen(false); setReassignReason(""); setReassignReasonOther(""); setReassignNote(""); setReassignLevel("crm"); }}>Cancel</Button>
            <Button
              onClick={handleReassign}
              disabled={!reassignTarget || !reassignReason || (reassignReason === "Other" && !reassignReasonOther.trim())}
              className="bg-secondary hover:bg-secondary/90 text-secondary-foreground"
            >
              Reassign
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* TAT Breach Reason Modal */}
      <Dialog open={tatBreachModalOpen} onOpenChange={setTatBreachModalOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="text-base flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-destructive" /> Log TAT Breach Reason
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label className="text-sm">Reason for Delay <span className="text-destructive">*</span></Label>
              <Select value={tatBreachReasonVal} onValueChange={setTatBreachReasonVal}>
                <SelectTrigger className="text-sm">
                  <SelectValue placeholder="Select reason..." />
                </SelectTrigger>
                <SelectContent>
                  {TAT_BREACH_REASONS.map(r => (
                    <SelectItem key={r} value={r} className="text-sm">{r}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            {tatBreachReasonVal === "Other" && (
              <div className="space-y-1.5">
                <Label className="text-sm">Specify reason</Label>
                <Textarea
                  placeholder="Enter custom reason..."
                  value={tatBreachReasonOther}
                  onChange={(e) => setTatBreachReasonOther(e.target.value)}
                  className="min-h-[60px] resize-none text-sm"
                />
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => { setTatBreachModalOpen(false); setTatBreachReasonVal(""); setTatBreachReasonOther(""); }}>Cancel</Button>
            <Button
              onClick={handleTATBreachReasonSubmit}
              disabled={!tatBreachReasonVal || (tatBreachReasonVal === "Other" && !tatBreachReasonOther.trim())}
              className="bg-secondary hover:bg-secondary/90 text-secondary-foreground"
            >
              Log Reason
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Escalation Override Modal — Sales Head only */}
      <Dialog open={overrideModalOpen} onOpenChange={setOverrideModalOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="text-base flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-destructive" />
              {overrideAction === "force_escalation" ? "Force Escalation" : overrideAction === "override_delay" ? "Override Delay" : "Assign Priority"}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label className="text-sm">Override Reason <span className="text-destructive">*</span></Label>
              <Select value={overrideReason} onValueChange={setOverrideReason}>
                <SelectTrigger className="text-sm">
                  <SelectValue placeholder="Select reason..." />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Customer escalation" className="text-sm">Customer escalation</SelectItem>
                  <SelectItem value="Business priority" className="text-sm">Business priority</SelectItem>
                  <SelectItem value="Regional bottleneck" className="text-sm">Regional bottleneck</SelectItem>
                  <SelectItem value="CRM non-responsive" className="text-sm">CRM non-responsive</SelectItem>
                  <SelectItem value="State Head request" className="text-sm">State Head request</SelectItem>
                  <SelectItem value="Compliance deadline" className="text-sm">Compliance deadline</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label className="text-sm">Notes <span className="text-destructive">*</span></Label>
              <Textarea
                placeholder="Provide context for this override..."
                value={overrideNote}
                onChange={(e) => setOverrideNote(e.target.value)}
                className="min-h-[60px] resize-none text-sm"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => { setOverrideModalOpen(false); setOverrideReason(""); setOverrideNote(""); }}>Cancel</Button>
            <Button
              onClick={handleEscalationOverride}
              disabled={!overrideReason || !overrideNote.trim()}
              className="bg-destructive hover:bg-destructive/90 text-destructive-foreground"
            >
              Apply Override
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <MandatoryActionNoteModal
        open={noteModalOpen}
        onClose={() => setNoteModalOpen(false)}
        ticket={selectedTicket}
        targetStage={targetStage}
        onConfirm={handleNoteConfirm}
      />

      <ReassignConfirmationModal
        open={reassignConfirmOpen}
        onOpenChange={setReassignConfirmOpen}
        targetEmployeeId={reassignTarget}
        ticketId={reassignTicketId}
        customerName={tickets.find(t => t.id === reassignTicketId)?.customerName || ""}
        onConfirm={handleReassignConfirmed}
      />
    </div>
  );
};

export default ManagerCommandCenter;
