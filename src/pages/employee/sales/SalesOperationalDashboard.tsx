import React, { useState, useMemo, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import TaskResolutionModal from "@/components/employee/sales/TaskResolutionModal";
import CRMStatusChangeModal from "@/components/employee/sales/CRMStatusChangeModal";
import CustomerProgressDialog from "@/components/employee/sales/OnboardingWorkflowManager";
import SupportTicketDetailDialog from "@/components/employee/sales/SupportTicketDetailDialog";
import {
  getTickets, TICKET_TYPE_LABELS, type SalesTicket, type TicketStatus, type TicketPriority,
  ENGAGEMENT_METRICS, MOCK_PORTFOLIO_TRADES, MOCK_DROPPED_REASONS,
} from "@/lib/salesMockData";
import { getInvoices, type InvoiceRecord } from "@/lib/employeeMockData";
import {
  getSalesRoleData, loadTickets, getVisibleTickets, getVisibleEmployees,
  getBreachedTickets, isTATBreached, getDaysInCurrentStage, getHoursOverdue,
  getStateBreakdown, getStateReallocationAlerts, getDiscomBreakdown,
  getRegionBreakdown, getCriticalAlerts, getTopBottomPerformers,
  getUnavailableCRMWarnings, changeTicketStatus, saveTickets, addRemarkToTicket,
  advanceTicketStage, reassignTicket, setTATBreachReason,
  getStageFunnelCounts, getOnboardingOverview, getLoadMetrics,
  MOCK_EMPLOYEES, REGIONS, STAGE_TO_PIPELINE, CRM_TASK_STATUSES, isDroppedAllowed,
  TICKET_STAGES, REASSIGNMENT_REASONS, TAT_BREACH_REASONS, getStageTATHours,
  loadSupportTickets, saveSupportTickets, getVisibleSupportTickets, updateSupportTicketStatus,
  SUPPORT_CATEGORY_LABELS, SUPPORT_STATUS_LABELS, SALES_ROLE_LABELS,
  type SalesRole, type RegionBreakdown, type OnboardingTicket, type OnboardingTicketStatus,
  type CustomerSupportTicket, type SupportTicketStatus, type TicketStage, type DiscomBreakdown,
} from "@/lib/salesRBACData";
import { useSalesNotifications, computeTargets } from "@/contexts/SalesNotificationContext";
import MandatoryActionNoteModal from "@/components/employee/sales/MandatoryActionNoteModal";
import ReassignConfirmationModal from "@/components/employee/sales/ReassignConfirmationModal";
import {
  Users, UserPlus, AlertTriangle, Clock, CheckCircle2, Pause, Phone, Presentation, RotateCcw, Eye,
  Activity, TrendingUp, TrendingDown, Zap, ArrowRight, ArrowUpRight, ArrowDownRight, MessageSquare, ShieldAlert, ChevronDown, ChevronRight, Globe, Crown,
  ListTodo, ClipboardList, BarChart3, FileText, Search, GitBranch, Award, CalendarIcon, Download, Headphones,
} from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, Tooltip as RechartsTooltip, ResponsiveContainer, CartesianGrid, PieChart, Pie, Cell, LineChart, Line } from "recharts";
import { formatDistanceToNow, subDays, subMonths, startOfMonth, endOfMonth, startOfYear, isWithinInterval } from "date-fns";
import { format } from "date-fns";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { jsPDF } from "jspdf";
import { logEmployeeAction } from "@/lib/employeeAuth";

// Sales-specific mock customer statuses for KPI counts
const MOCK_CUSTOMER_STATUSES = [
  "submitted", "contact_scheduled", "under_processing", "ready_for_installation",
  "installation", "active", "submitted", "contact_scheduled", "under_processing",
  "active", "ready_for_installation", "submitted", "installation", "active",
  "under_processing", "contact_scheduled",
];

const TICKET_ICONS: Record<string, typeof Phone> = {
  contact_scheduled: Phone,
  demo_scheduled: Presentation,
  follow_up_required: RotateCcw,
};

const PRIORITY_COLORS: Record<string, string> = {
  high: "bg-destructive/15 text-destructive",
  medium: "bg-amber-500/15 text-amber-600",
  low: "bg-muted text-muted-foreground",
};

const STATUS_BADGE: Record<TicketStatus, string> = {
  pending: "bg-amber-500/15 text-amber-600",
  in_progress: "bg-blue-500/15 text-blue-600",
  on_hold: "bg-orange-500/15 text-orange-600",
  done: "bg-emerald-500/15 text-emerald-600",
  dropped: "bg-muted text-muted-foreground",
};

const TASK_STATUS_COLORS: Record<string, string> = {
  "In Progress": "bg-blue-500/15 text-blue-600",
  "On Hold": "bg-orange-500/15 text-orange-600",
  "Done": "bg-emerald-500/15 text-emerald-600",
  "Dropped": "bg-muted text-muted-foreground",
};

type KPIFilter = "all" | "new_leads" | "action_required" | "in_progress" | "on_hold" | "active";
type ActivityType = "all" | "stage_change" | "follow_up" | "escalation" | "status_update";
type DatePreset = "this_month" | "last_month" | "last_7d" | "custom";

const DATE_PRESETS: { value: DatePreset; label: string }[] = [
  { value: "this_month", label: "This Month" },
  { value: "last_month", label: "Last Month" },
  { value: "last_7d", label: "Last 7 Days" },
  { value: "custom", label: "Custom Range" },
];

const getPresetRange = (preset: DatePreset): { from: Date; to: Date } => {
  const now = new Date();
  switch (preset) {
    case "this_month": return { from: startOfMonth(now), to: now };
    case "last_month": { const lm = subMonths(now, 1); return { from: startOfMonth(lm), to: endOfMonth(lm) }; }
    case "last_7d": return { from: subDays(now, 6), to: now };
    default: return { from: subDays(now, 29), to: now };
  }
};

const ACTIVITY_TYPE_LABELS: Record<ActivityType, string> = {
  all: "All",
  stage_change: "Stage Change",
  follow_up: "Follow-up",
  escalation: "Escalation",
  status_update: "Status Update",
};

const classifyActivity = (note: { toStage?: string; fromStage?: string; note: string }): ActivityType => {
  if (note.note.toLowerCase().includes("escalat")) return "escalation";
  if (note.note.toLowerCase().includes("follow") || note.note.toLowerCase().includes("reminder")) return "follow_up";
  if (note.toStage && note.fromStage && note.toStage !== note.fromStage) return "stage_change";
  return "status_update";
};

// Dummy entries injected for today's activity feed
const makeTodayDummyActivities = () => {
  const now = new Date();
  const h = (hoursBack: number) => new Date(now.getTime() - hoursBack * 3600000).toISOString();
  return [
    { id: "DA-1", ticketId: "TKT-001", employeeId: "CRM-001", employeeName: "Nidhi Sharma", customerName: "Shree Cement Ltd", note: "Moved to Document Collection after all KYC docs received", fromStage: "Contact Scheduled" as const, toStage: "Document Collection" as const, timestamp: h(1) },
    { id: "DA-2", ticketId: "TKT-003", employeeId: "CRM-001", employeeName: "Nidhi Sharma", customerName: "Tata Steel Processing", note: "Follow-up call completed – customer confirmed installation slot for next week", fromStage: "Ready for Installation" as const, toStage: "Ready for Installation" as const, timestamp: h(2) },
    { id: "DA-3", ticketId: "TKT-003", employeeId: "CRM-001", employeeName: "Nidhi Sharma", customerName: "Tata Steel Processing", note: "Escalated to State Head – DISCOM NOC pending beyond 5 business days", fromStage: "Ready for Installation" as const, toStage: "Ready for Installation" as const, timestamp: h(3) },
    { id: "DA-4", ticketId: "TKT-001", employeeId: "CRM-001", employeeName: "Nidhi Sharma", customerName: "Shree Cement Ltd", note: "Status updated to On Hold – awaiting customer's revised load sanction letter", fromStage: "Document Collection" as const, toStage: "Document Collection" as const, timestamp: h(4) },
    { id: "DA-5", ticketId: "TKT-003", employeeId: "CRM-001", employeeName: "Nidhi Sharma", customerName: "Tata Steel Processing", note: "Reminder sent via WhatsApp for pending transformer specification document", fromStage: "Ready for Installation" as const, toStage: "Ready for Installation" as const, timestamp: h(0.5) },
  ];
};

// Mini sparkline SVG component for KPI cards
const MiniSparkline = ({ data, color = "hsl(var(--secondary))" }: { data: number[]; color?: string }) => {
  if (data.length < 2) return null;
  const max = Math.max(...data);
  const min = Math.min(...data);
  const range = max - min || 1;
  const w = 56;
  const h = 16;
  const points = data.map((v, i) => `${(i / (data.length - 1)) * w},${h - ((v - min) / range) * h}`).join(" ");
  return (
    <svg width={w} height={h} className="inline-block">
      <polyline points={points} fill="none" stroke={color} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
};

// Generate mock 4-week trend data for KPI sparklines
const makeWeeklyTrend = (current: number, variance = 0.2) => {
  const weeks: number[] = [];
  for (let i = 3; i >= 0; i--) {
    const factor = 1 - (i * variance * 0.3) + (Math.random() * variance * 0.5 - variance * 0.25);
    weeks.push(Math.max(0, Math.round(current * factor)));
  }
  return weeks;
};

// CRM Grade calculation for leaderboard
const calcCrmGrade = (onTime: number, avgTAT: number) => {
  let score = 0;
  if (onTime >= 90) score += 50; else if (onTime >= 75) score += 35; else if (onTime >= 60) score += 20; else score += 5;
  if (avgTAT <= 1) score += 50; else if (avgTAT <= 2) score += 35; else if (avgTAT <= 3) score += 20; else score += 5;
  if (score >= 90) return { grade: "A+", color: "text-emerald-500", bg: "bg-emerald-500/15", label: "Outstanding", score };
  if (score >= 75) return { grade: "A", color: "text-emerald-500", bg: "bg-emerald-500/10", label: "Excellent", score };
  if (score >= 60) return { grade: "B+", color: "text-blue-500", bg: "bg-blue-500/10", label: "Good", score };
  if (score >= 45) return { grade: "B", color: "text-amber-500", bg: "bg-amber-500/10", label: "Average", score };
  if (score >= 30) return { grade: "C", color: "text-orange-500", bg: "bg-orange-500/10", label: "Needs Improvement", score };
  return { grade: "D", color: "text-destructive", bg: "bg-destructive/10", label: "Critical", score };
};

// ── Distinct Solid Color Palette ──
// Each stage/entry gets a visually distinct color — no fading
const BRAND_MONOTONE = [
  "#2E51FF",       // Brand blue
  "#4A9B8E",       // Teal
  "#D4874D",       // Orange
  "#7B5EA7",       // Purple
  "#5B9A6F",       // Green
  "#C46B8A",       // Pink
  "#3D8FA7",       // Cyan-blue
  "#8B7355",       // Warm brown
];
// ── Soft minimalist palette for team performance ──
const STATUS_ONBOARDED = "#7ECAB5";   // Soft mint green — completed/positive
const STATUS_IN_PROGRESS = "#8FA8E0"; // Soft periwinkle — active/ongoing
const STATUS_STUCK = "#D4A07A";       // Soft peach — attention needed
// Invoice colors — soft pastels
const INVOICE_COLORS = {
  generated: "#A8C4E0",   // Soft sky — neutral/pending
  due: "#8FA8E0",         // Soft periwinkle — active
  overdue: "#D4A07A",     // Soft peach — needs attention
  paid: "#7ECAB5",        // Soft mint — settled
};

// ── DISCOM-specific unique colors ──
const DISCOM_COLORS: Record<string, string> = {
  "UPPCL": "#2E51FF",    // Blue
  "DVVNL": "#4A9B8E",    // Teal
  "PVVNL": "#7B5EA7",    // Purple
  "RVVNL": "#D4874D",    // Orange
  "MVVNL": "#5B9A6F",    // Green
  "KESCO": "#C46B8A",    // Pink
  "JVVNL": "#3D8FA7",    // Cyan-blue
  "AVVNL": "#8B7355",    // Warm brown
};
const getDiscomColor = (discom: string, idx: number) => DISCOM_COLORS[discom] || BRAND_MONOTONE[idx % BRAND_MONOTONE.length];

// ── Dropped Analysis distinct palette (no overlap with DISCOM) ──
const DROPPED_ANALYSIS_COLORS = [
  "#B85C5C",    // Muted red
  "#C9A044",    // Amber
  "#8B6BAE",    // Violet
  "#5AACAC",    // Cyan
  "#8E8E8E",    // Grey
  "#7A6B5D",    // Warm grey
];

const SalesOperationalDashboard = () => {
  const { addNotification } = useSalesNotifications();
  const navigate = useNavigate();
  const [tickets, setTickets] = useState<SalesTicket[]>(() => getTickets());
  const [activeKPI, setActiveKPI] = useState<KPIFilter>("all");
  const [resolutionTicket, setResolutionTicket] = useState<SalesTicket | null>(null);
  const [priorityOverrides, setPriorityOverrides] = useState<Record<string, TicketPriority>>({});
  const [expandedRegions, setExpandedRegions] = useState<Record<string, boolean>>({});
  const [taskStatuses, setTaskStatuses] = useState<Record<string, string>>({});
  const [statusChangeTicket, setStatusChangeTicket] = useState<OnboardingTicket | null>(null);
  const [progressTicket, setProgressTicket] = useState<OnboardingTicket | null>(null);
  const [crmSearch, setCrmSearch] = useState("");
  const [crmStageFilter, setCrmStageFilter] = useState("all");
  const [activityFilter, setActivityFilter] = useState<ActivityType>("all");
  const [selectedDonutRegion, setSelectedDonutRegion] = useState<string | null>(null);
  const [selectedDrillState, setSelectedDrillState] = useState<string | null>(null);
  const [datePreset, setDatePreset] = useState<DatePreset>("this_month");
  const [customFrom, setCustomFrom] = useState<Date | undefined>(undefined);
  const [customTo, setCustomTo] = useState<Date | undefined>(undefined);
  const [supportTickets, setSupportTickets] = useState<CustomerSupportTicket[]>(() => loadSupportTickets());
  const [supportSearch, setSupportSearch] = useState("");
  const [supportStatusFilter, setSupportStatusFilter] = useState("all");
  const [supportDetailTicket, setSupportDetailTicket] = useState<CustomerSupportTicket | null>(null);
  // Escalation/Reassignment states (merged from Command Center)
  const [reassignModalOpen, setReassignModalOpen] = useState(false);
  const [reassignTicketId, setReassignTicketId] = useState("");
  const [reassignTarget, setReassignTarget] = useState("");
  const [reassignReason, setReassignReason] = useState("");
  const [reassignReasonOther, setReassignReasonOther] = useState("");
  const [reassignLevel, setReassignLevel] = useState<"crm" | "state_head" | "cross_region">("crm");
  const [reassignNote, setReassignNote] = useState("");
  const [reassignConfirmOpen, setReassignConfirmOpen] = useState(false);
  const [noteModalOpen, setNoteModalOpen] = useState(false);
  const [selectedTicket, setSelectedTicket] = useState<OnboardingTicket | null>(null);
  const [targetStage, setTargetStage] = useState<TicketStage>("Document Collection");
  const [escalationExpanded, setEscalationExpanded] = useState(false);

  const activeDateRange = useMemo(() => {
    if (datePreset === "custom" && customFrom && customTo) return { from: customFrom, to: customTo };
    return getPresetRange(datePreset);
  }, [datePreset, customFrom, customTo]);

  const dateRangeLabel = useMemo(() => {
    if (datePreset === "this_month") return format(new Date(), "MMMM yyyy");
    if (datePreset === "last_month") return format(subMonths(new Date(), 1), "MMMM yyyy");
    if (datePreset === "last_7d") return `${format(subDays(new Date(), 6), "MMM d")} – ${format(new Date(), "MMM d, yyyy")}`;
    if (customFrom && customTo) return `${format(customFrom, "MMM d")} – ${format(customTo, "MMM d, yyyy")}`;
    return "Select dates";
  }, [datePreset, customFrom, customTo]);

  const { salesRole, employeeId, assignedState, assignedRegion } = getSalesRoleData();

  const isCRM = salesRole === "sales_crm";
  const isMonitoringRole = salesRole === "state_head" || salesRole === "regional_head" || salesRole === "sales_head";
  const isRegionalPlus = salesRole === "regional_head" || salesRole === "sales_head";
  const isSalesHead = salesRole === "sales_head";

  // RBAC data for monitoring widgets
  const [rbacTickets, setRbacTickets] = useState<OnboardingTicket[]>(() => loadTickets());
  const visibleTickets = useMemo(() =>
    getVisibleTickets(rbacTickets, salesRole as SalesRole, employeeId, assignedState, assignedRegion),
    [rbacTickets, salesRole, employeeId, assignedState, assignedRegion]
  );
  const visibleEmployees = useMemo(() =>
    getVisibleEmployees(MOCK_EMPLOYEES, salesRole as SalesRole, assignedState, assignedRegion),
    [salesRole, assignedState, assignedRegion]
  );

  // Monitoring-only data
  const breachedTickets = useMemo(() => isMonitoringRole ? getBreachedTickets(visibleTickets) : [], [visibleTickets, isMonitoringRole]);
  const stuckTickets = useMemo(() =>
    isMonitoringRole ? visibleTickets.filter(t => getDaysInCurrentStage(t) > 2 && t.currentStage !== "Active") : [],
    [visibleTickets, isMonitoringRole]
  );
  const activeRbacTickets = useMemo(() =>
    isMonitoringRole ? visibleTickets.filter(t => t.currentStage !== "Active") : [],
    [visibleTickets, isMonitoringRole]
  );

  const teamPerformance = useMemo(() => {
    if (!isMonitoringRole) return [];
    return visibleEmployees
      .filter(e => e.salesRole === "sales_crm")
      .map(emp => {
        const empTickets = visibleTickets.filter(t => t.assigneeId === emp.id);
        const active = empTickets.filter(t => t.currentStage !== "Active");
        const onboarded = empTickets.filter(t => t.currentStage === "Active");
        const stuck = active.filter(t => getDaysInCurrentStage(t) > 2);
        const breached = getBreachedTickets(active);
        return {
          id: emp.id,
          name: emp.name,
          state: emp.assignedState || "—",
          totalAssigned: empTickets.length,
          activeCount: active.length,
          onboardedCount: onboarded.length,
          stuckCount: stuck.length,
          breachedCount: breached.length,
          completionRate: empTickets.length > 0 ? Math.round((onboarded.length / empTickets.length) * 100) : 0,
          totalLoadMW: empTickets.reduce((s, t) => s + t.sanctionedLoadMW, 0),
        };
      });
  }, [visibleEmployees, visibleTickets, isMonitoringRole]);

  // Monitoring role data
  const stateBreakdown = useMemo(() => isMonitoringRole ? getStateBreakdown(visibleTickets) : [], [visibleTickets, isMonitoringRole]);
  const discomBreakdown = useMemo(() => isMonitoringRole ? getDiscomBreakdown(visibleTickets) : [], [visibleTickets, isMonitoringRole]);
  const stateAlerts = useMemo(() => isMonitoringRole ? getStateReallocationAlerts(visibleTickets, MOCK_EMPLOYEES) : [], [visibleTickets, isMonitoringRole]);
  const regionBreakdown = useMemo(() => isRegionalPlus ? getRegionBreakdown(visibleTickets) : [] as RegionBreakdown[], [visibleTickets, isRegionalPlus]);
  const criticalAlerts = useMemo(() => isSalesHead ? getCriticalAlerts(visibleTickets) : [], [visibleTickets, isSalesHead]);
  const topBottom = useMemo(() => isSalesHead ? getTopBottomPerformers(visibleTickets) : null, [visibleTickets, isSalesHead]);
  const unavailableWarnings = useMemo(() => isMonitoringRole ? getUnavailableCRMWarnings(MOCK_EMPLOYEES, visibleTickets) : [], [visibleTickets, isMonitoringRole]);
  const tatAutoFlags = useMemo(() => isMonitoringRole ? breachedTickets.map(t => ({
    ticketId: t.id,
    customerName: t.customerName,
    stage: t.currentStage,
    assignee: t.assigneeName,
    hoursOverdue: getHoursOverdue(t),
    loadMW: t.sanctionedLoadMW,
  })) : [], [breachedTickets, isMonitoringRole]);

  // KPI counts from customer statuses
  const totalCustomers = MOCK_CUSTOMER_STATUSES.length;
  const newLeads = MOCK_CUSTOMER_STATUSES.filter(s => s === "submitted").length;
  const actionRequired = tickets.filter(t => t.status === "pending").length;
  const inProgressCount = MOCK_CUSTOMER_STATUSES.filter(s => ["under_processing", "installation"].includes(s)).length;
  const onHoldCount = tickets.filter(t => t.status === "on_hold").length;
  const activeCount = MOCK_CUSTOMER_STATUSES.filter(s => s === "active").length;

  // Region breakdown for KPI micro-text
  const regionKPIMicro = useMemo(() => {
    if (!isSalesHead || regionBreakdown.length === 0) return null;
    return {
      total: regionBreakdown.map(r => `${r.region}: ${r.total}`).join(" | "),
      onboarded: regionBreakdown.map(r => `${r.region}: ${r.onboarded}`).join(" | "),
      inProgress: regionBreakdown.map(r => `${r.region}: ${r.inProgress}`).join(" | "),
      stuck: regionBreakdown.map(r => `${r.region}: ${r.stuck}`).join(" | "),
    };
  }, [isSalesHead, regionBreakdown]);

  const kpis = isMonitoringRole ? [
    { key: "all" as KPIFilter, label: "Total Customers", value: isSalesHead ? visibleTickets.length : totalCustomers, icon: Users, color: "text-foreground", micro: regionKPIMicro?.total },
    { key: "new_leads" as KPIFilter, label: isSalesHead ? "Onboarded" : "New Leads", value: isSalesHead ? visibleTickets.filter(t => t.currentStage === "Active").length : newLeads, icon: isSalesHead ? CheckCircle2 : UserPlus, color: isSalesHead ? "text-emerald-500" : "text-blue-500", micro: regionKPIMicro?.onboarded },
    { key: "action_required" as KPIFilter, label: isSalesHead ? "In Progress" : "Action Required", value: isSalesHead ? activeRbacTickets.length : actionRequired, icon: isSalesHead ? Clock : AlertTriangle, color: isSalesHead ? "text-amber-500" : "text-amber-500", micro: regionKPIMicro?.inProgress },
    { key: "in_progress" as KPIFilter, label: isSalesHead ? "Stuck (>48h)" : "In Progress", value: isSalesHead ? stuckTickets.length : inProgressCount, icon: isSalesHead ? ShieldAlert : Clock, color: isSalesHead ? "text-destructive" : "text-orange-500", micro: regionKPIMicro?.stuck },
    { key: "on_hold" as KPIFilter, label: isSalesHead ? "Total Load" : "On Hold", value: isSalesHead ? `${visibleTickets.reduce((s, t) => s + t.sanctionedLoadMW, 0)}` : onHoldCount, icon: isSalesHead ? Zap : Pause, color: isSalesHead ? "text-secondary" : "text-muted-foreground", micro: undefined },
    { key: "active" as KPIFilter, label: isSalesHead ? "Onb. Load" : "Active / Onboarded", value: isSalesHead ? `${visibleTickets.filter(t => t.currentStage === "Active").reduce((s, t) => s + t.sanctionedLoadMW, 0)}` : activeCount, icon: CheckCircle2, color: "text-emerald-500", micro: undefined },
  ] : [];

  const exportDashboardPDF = useCallback(() => {
    const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
    const w = doc.internal.pageSize.getWidth();
    const margin = 14;
    let y = 16;

    doc.setFillColor(20, 30, 70);
    doc.rect(0, 0, w, 32, "F");
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(18);
    doc.setFont("helvetica", "bold");
    doc.text("Sales Command Center Report", margin, 14);
    doc.setFontSize(9);
    doc.setFont("helvetica", "normal");
    doc.text(`Period: ${dateRangeLabel}  |  Generated: ${format(new Date(), "dd MMM yyyy, h:mm a")}`, margin, 22);
    doc.text(`Role: ${salesRole.replace(/_/g, " ").replace(/\b\w/g, c => c.toUpperCase())}`, margin, 28);
    y = 40;

    const sectionTitle = (title: string) => {
      if (y > 260) { doc.addPage(); y = 16; }
      doc.setFillColor(240, 242, 248);
      doc.rect(margin - 2, y - 4, w - margin * 2 + 4, 8, "F");
      doc.setTextColor(30, 40, 80);
      doc.setFontSize(11);
      doc.setFont("helvetica", "bold");
      doc.text(title, margin, y + 1);
      y += 12;
    };

    const kpiRow = (label: string, value: string | number, x: number) => {
      doc.setTextColor(100, 110, 130);
      doc.setFontSize(8);
      doc.setFont("helvetica", "normal");
      doc.text(label, x, y);
      doc.setTextColor(20, 30, 70);
      doc.setFontSize(14);
      doc.setFont("helvetica", "bold");
      doc.text(String(value), x, y + 6);
    };

    // KPI Summary
    sectionTitle("Key Performance Indicators");
    const kpiList = kpis.length > 0 ? kpis : [];
    const colW = (w - margin * 2) / Math.min(kpiList.length || 1, 3);
    kpiList.forEach((kpi, i) => {
      const col = i % 3;
      if (i > 0 && col === 0) y += 16;
      kpiRow(kpi.label, String(kpi.value), margin + col * colW);
    });
    y += 20;

    // Engagement Metrics
    sectionTitle("Engagement & Trading");
    [
      { label: "DAU / MAU", value: `${ENGAGEMENT_METRICS.dau} / ${ENGAGEMENT_METRICS.mau}` },
      { label: "Energy Traded Today", value: `${ENGAGEMENT_METRICS.energyTradedTodayMWh} MWh` },
      { label: "Active Today / Total", value: `${ENGAGEMENT_METRICS.activeCustomersToday} / ${ENGAGEMENT_METRICS.totalCustomers}` },
    ].forEach((m, i) => { kpiRow(m.label, m.value, margin + (i % 3) * colW); });
    y += 20;

    // CRM Leaderboard
    if (teamPerformance.length > 0) {
      sectionTitle("CRM Leaderboard — Top 5");
      const ranked = teamPerformance.map(emp => {
        const total = emp.totalAssigned;
        const breached = emp.breachedCount;
        const onTime = total > 0 ? Math.round(((total - breached) / total) * 100) : 100;
        const avgTAT = emp.activeCount > 0 ? Math.round(emp.stuckCount / Math.max(emp.activeCount, 1) * 3) : 0;
        const grade = calcCrmGrade(onTime, avgTAT);
        return { ...emp, onTime, avgTAT, grade };
      }).sort((a, b) => b.grade.score - a.grade.score).slice(0, 5);

      doc.setFontSize(8); doc.setFont("helvetica", "bold"); doc.setTextColor(100, 110, 130);
      const cols = [margin, margin + 8, margin + 50, margin + 75, margin + 100, margin + 125, margin + 150];
      ["#", "CRM Name", "State", "Grade", "On-time %", "Onboarded", "Load MW"].forEach((h, i) => doc.text(h, cols[i], y));
      y += 5;
      doc.setDrawColor(200, 205, 215); doc.line(margin, y - 2, w - margin, y - 2);
      doc.setFont("helvetica", "normal"); doc.setTextColor(30, 40, 80);
      ranked.forEach((emp, i) => {
        if (y > 270) { doc.addPage(); y = 16; }
        doc.setFontSize(8);
        doc.text(`${i + 1}`, cols[0], y); doc.text(emp.name, cols[1], y); doc.text(emp.state, cols[2], y);
        doc.setFont("helvetica", "bold"); doc.text(emp.grade.grade, cols[3], y); doc.setFont("helvetica", "normal");
        doc.text(`${emp.onTime}%`, cols[4], y); doc.text(`${emp.onboardedCount}/${emp.totalAssigned}`, cols[5], y); doc.text(`${emp.totalLoadMW}`, cols[6], y);
        y += 6;
      });
      y += 8;
    }

    // Region Breakdown
    if (regionBreakdown.length > 0) {
      sectionTitle("Regional Performance");
      doc.setFontSize(8); doc.setFont("helvetica", "bold"); doc.setTextColor(100, 110, 130);
      const rCols = [margin, margin + 30, margin + 50, margin + 75, margin + 95, margin + 120, margin + 145];
      ["Region", "Total", "Onboarded", "In Progress", "Stuck", "Load MW", "Status"].forEach((h, i) => doc.text(h, rCols[i], y));
      y += 5; doc.setDrawColor(200, 205, 215); doc.line(margin, y - 2, w - margin, y - 2);
      doc.setFont("helvetica", "normal"); doc.setTextColor(30, 40, 80);
      regionBreakdown.forEach(r => {
        if (y > 270) { doc.addPage(); y = 16; }
        doc.setFontSize(8);
        doc.text(r.region, rCols[0], y); doc.text(`${r.total}`, rCols[1], y); doc.text(`${r.onboarded}`, rCols[2], y);
        doc.text(`${r.inProgress}`, rCols[3], y); doc.text(`${r.stuck}`, rCols[4], y); doc.text(`${r.totalLoadMW}`, rCols[5], y); doc.text(r.status, rCols[6], y);
        y += 6;
      });
      y += 8;
    }

    // State Breakdown
    if (stateBreakdown.length > 0) {
      sectionTitle("State-wise Comparison");
      doc.setFontSize(8); doc.setFont("helvetica", "bold"); doc.setTextColor(100, 110, 130);
      const sCols = [margin, margin + 30, margin + 50, margin + 75, margin + 95, margin + 120, margin + 145];
      ["State", "Total", "Onboarded", "In Progress", "Stuck", "Load MW", "Status"].forEach((h, i) => doc.text(h, sCols[i], y));
      y += 5; doc.setDrawColor(200, 205, 215); doc.line(margin, y - 2, w - margin, y - 2);
      doc.setFont("helvetica", "normal"); doc.setTextColor(30, 40, 80);
      stateBreakdown.forEach(s => {
        if (y > 270) { doc.addPage(); y = 16; }
        doc.setFontSize(8);
        doc.text(s.state, sCols[0], y); doc.text(`${s.total}`, sCols[1], y); doc.text(`${s.onboarded}`, sCols[2], y);
        doc.text(`${s.inProgress}`, sCols[3], y); doc.text(`${s.stuck}`, sCols[4], y); doc.text(`${s.totalLoadMW}`, sCols[5], y); doc.text(s.status, sCols[6], y);
        y += 6;
      });
      y += 8;
    }

    // Critical Alerts
    if (criticalAlerts.length > 0) {
      sectionTitle("Critical Alerts");
      doc.setFontSize(8); doc.setFont("helvetica", "normal");
      criticalAlerts.slice(0, 10).forEach(alert => {
        if (y > 270) { doc.addPage(); y = 16; }
        doc.setTextColor(alert.severity === "critical" ? 200 : 180, alert.severity === "critical" ? 40 : 120, alert.severity === "critical" ? 40 : 20);
        doc.text(`- ${alert.message}`, margin, y);
        y += 5;
      });
      y += 6;
    }

    // Footer
    const totalPages = doc.getNumberOfPages();
    for (let p = 1; p <= totalPages; p++) {
      doc.setPage(p);
      doc.setFontSize(7); doc.setTextColor(160, 165, 175);
      doc.text(`ProIt Energy — Confidential  |  Page ${p} of ${totalPages}`, margin, 290);
    }

    doc.save(`Sales_Dashboard_${format(new Date(), "yyyy-MM-dd")}.pdf`);
    logEmployeeAction("PDF Report Downloaded", `Sales Dashboard Report — ${dateRangeLabel}`, "success", { category: "Sales-Reports" });
    toast.success("Dashboard report downloaded");
  }, [dateRangeLabel, salesRole, kpis, teamPerformance, regionBreakdown, stateBreakdown, criticalAlerts]);

  const filteredTickets = useMemo(() => {
    let list = tickets.filter(t => t.status !== "done" && t.status !== "dropped");
    switch (activeKPI) {
      case "action_required":
        list = list.filter(t => t.status === "pending");
        break;
      case "in_progress":
        list = list.filter(t => t.status === "in_progress");
        break;
      case "on_hold":
        list = list.filter(t => t.status === "on_hold");
        break;
      case "new_leads":
        const leadCustomerIds = ["1", "7", "12"];
        list = list.filter(t => leadCustomerIds.includes(t.customerId));
        break;
      case "active":
        const activeCustomerIds = ["6", "10", "14"];
        list = list.filter(t => activeCustomerIds.includes(t.customerId));
        break;
      default:
        break;
    }
    return list.sort((a, b) => b.sanctionedLoadMW - a.sanctionedLoadMW);
  }, [tickets, activeKPI]);

  const handleTicketsUpdated = useCallback((updated: SalesTicket[]) => {
    setTickets(updated);
  }, []);

  const handlePriorityChange = (ticketId: string, priority: TicketPriority) => {
    setPriorityOverrides(prev => ({ ...prev, [ticketId]: priority }));
  };

  const toggleRegion = (region: string) => {
    setExpandedRegions(prev => ({ ...prev, [region]: !prev[region] }));
  };

  const handleTaskStatusChange = (ticketId: string, status: string, remarks: string) => {
    const prevStatus = taskStatuses[ticketId] || "In Progress";
    setTaskStatuses(prev => ({ ...prev, [ticketId]: status }));
    const ticket = rbacTickets.find(t => t.id === ticketId);
    logEmployeeAction(
      "Ticket Status Change",
      `${ticket?.customerName || ticketId}: ${prevStatus} → ${status}`,
      "success",
      { category: "Sales-Tickets", oldValue: prevStatus, newValue: status }
    );
    toast.success(`Status updated to ${status}${remarks ? ` — ${remarks}` : ""}`);
  };

  // ══════════════════════════════════════════════════════
  // CRM-specific computed data (hooks MUST be before conditional return)
  // ══════════════════════════════════════════════════════
  const crmActiveTickets = useMemo(() => visibleTickets.filter(t => t.currentStage !== "Active"), [visibleTickets]);
  const crmOnboardedTickets = useMemo(() => visibleTickets.filter(t => t.currentStage === "Active"), [visibleTickets]);
  const crmStuckTickets = useMemo(() => crmActiveTickets.filter(t => getDaysInCurrentStage(t) > 2), [crmActiveTickets]);
  const crmTotalLoad = useMemo(() => visibleTickets.reduce((s, t) => s + t.sanctionedLoadMW, 0), [visibleTickets]);
  const crmOnboardedLoad = useMemo(() => crmOnboardedTickets.reduce((s, t) => s + t.sanctionedLoadMW, 0), [crmOnboardedTickets]);

  // Support tickets for CRM
  const visibleSupportTickets = useMemo(() =>
    getVisibleSupportTickets(supportTickets, salesRole as SalesRole, employeeId, assignedState, assignedRegion),
    [supportTickets, salesRole, employeeId, assignedState, assignedRegion]
  );
  const activeSupportTickets = useMemo(() =>
    visibleSupportTickets.filter(t => t.status !== "resolved" && t.status !== "closed"),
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

  const handleSupportStatusChange = useCallback((ticketId: string, newStatus: SupportTicketStatus, remark?: string) => {
    const ticket = supportTickets.find(t => t.id === ticketId);
    const prevStatus = ticket?.status || "open";
    const updated = updateSupportTicketStatus(supportTickets, ticketId, newStatus, remark);
    setSupportTickets(updated);
    saveSupportTickets(updated);
    logEmployeeAction(
      "Support Ticket Status Change",
      `${ticket?.customerName || ticketId}: ${SUPPORT_STATUS_LABELS[prevStatus as SupportTicketStatus] || prevStatus} → ${SUPPORT_STATUS_LABELS[newStatus]}`,
      "success",
      { category: "Sales-Support", oldValue: prevStatus, newValue: newStatus }
    );
    toast.success(`Support ticket updated to ${SUPPORT_STATUS_LABELS[newStatus]}`);
  }, [supportTickets]);

  const handleAddSupportRemark = useCallback((ticketId: string, remark: string) => {
    const ticket = supportTickets.find(t => t.id === ticketId);
    const updated = supportTickets.map(t => {
      if (t.id !== ticketId) return t;
      return { ...t, remarks: [...t.remarks, remark], updatedAt: new Date().toISOString() };
    });
    setSupportTickets(updated);
    saveSupportTickets(updated);
    setSupportDetailTicket(updated.find(t => t.id === ticketId) || null);
    logEmployeeAction(
      "Support Remark Added",
      `${ticket?.customerName || ticketId}: "${remark.substring(0, 80)}"`,
      "success",
      { category: "Sales-Support" }
    );
    toast.success("Remark added to support ticket");
  }, [supportTickets]);

  const onboardingTimelines = useMemo(() => visibleTickets.map(t => {
    const stageTimesMap: Record<string, number> = {};
    for (let i = 0; i < t.stageHistory.length; i++) {
      const entry = t.stageHistory[i];
      const exitTime = entry.exitedAt ? new Date(entry.exitedAt).getTime() : Date.now();
      const days = Math.round((exitTime - new Date(entry.enteredAt).getTime()) / 86400000 * 10) / 10;
      stageTimesMap[entry.stage] = days;
    }
    const totalDays = Math.round((Date.now() - new Date(t.createdDate).getTime()) / 86400000);
    return { id: t.id, customerName: t.customerName, currentStage: t.currentStage, totalDays, stageTimes: stageTimesMap };
  }), [visibleTickets]);

  const performanceData = useMemo(() => {
    const total = visibleTickets.length;
    const completed = crmOnboardedTickets.length;
    const breachedCount = getBreachedTickets(crmActiveTickets).length;
    const avgTAT = crmActiveTickets.length > 0
      ? Math.round(crmActiveTickets.reduce((s, t) => s + getDaysInCurrentStage(t), 0) / crmActiveTickets.length)
      : 0;
    const onTime = total > 0 ? Math.round(((total - breachedCount) / total) * 100) : 100;
    return { total, completed, breached: breachedCount, avgTAT, onTime };
  }, [visibleTickets, crmActiveTickets, crmOnboardedTickets]);

  // ── Month-over-Month mock previous month data ──
  const prevMonthData = useMemo(() => ({
    totalCustomers: Math.max(0, visibleTickets.length - 3),
    onboarded: Math.max(0, crmOnboardedTickets.length - 2),
    inProgress: Math.max(0, crmActiveTickets.length + 1),
    stuck: Math.max(0, crmStuckTickets.length + 1),
    totalLoad: Math.max(0, crmTotalLoad - 1.5),
    onboardedLoad: Math.max(0, crmOnboardedLoad - 1),
  }), [visibleTickets.length, crmOnboardedTickets.length, crmActiveTickets.length, crmStuckTickets.length, crmTotalLoad, crmOnboardedLoad]);

  // ── Motivational Grade ──
  const crmGrade = useMemo(() => {
    const onTime = performanceData.onTime;
    const avgTAT = performanceData.avgTAT;
    let score = 0;
    if (onTime >= 90) score += 50; else if (onTime >= 75) score += 35; else if (onTime >= 60) score += 20; else score += 5;
    if (avgTAT <= 1) score += 50; else if (avgTAT <= 2) score += 35; else if (avgTAT <= 3) score += 20; else score += 5;
    if (score >= 90) return { grade: "A+", color: "text-emerald-500", bg: "bg-emerald-500/15", label: "Outstanding" };
    if (score >= 75) return { grade: "A", color: "text-emerald-500", bg: "bg-emerald-500/10", label: "Excellent" };
    if (score >= 60) return { grade: "B+", color: "text-blue-500", bg: "bg-blue-500/10", label: "Good" };
    if (score >= 45) return { grade: "B", color: "text-amber-500", bg: "bg-amber-500/10", label: "Average" };
    if (score >= 30) return { grade: "C", color: "text-orange-500", bg: "bg-orange-500/10", label: "Needs Improvement" };
    return { grade: "D", color: "text-destructive", bg: "bg-destructive/10", label: "Critical" };
  }, [performanceData]);

  const stageChartData = useMemo(() => {
    return TICKET_STAGES.filter(s => s !== "Active").map(stage => {
      const times = onboardingTimelines
        .filter(t => t.stageTimes[stage] !== undefined)
        .map(t => t.stageTimes[stage]);
      const avg = times.length > 0 ? Math.round((times.reduce((a, b) => a + b, 0) / times.length) * 10) / 10 : 0;
      return { stage: stage.length > 12 ? stage.slice(0, 10) + "…" : stage, avgDays: avg, fullName: stage };
    });
  }, [onboardingTimelines]);

  // ══════════════════════════════════════════════════════
  // CRM EXECUTION-FOCUSED DASHBOARD — CONSOLIDATED
  // ══════════════════════════════════════════════════════

  // Filtered CRM tickets for search/stage filter
  const filteredCrmTickets = useMemo(() => {
    let list = crmActiveTickets;
    if (crmSearch) {
      const q = crmSearch.toLowerCase();
      list = list.filter(t => t.customerName.toLowerCase().includes(q) || t.id.toLowerCase().includes(q));
    }
    if (crmStageFilter !== "all") list = list.filter(t => t.currentStage === crmStageFilter);
    return list;
  }, [crmActiveTickets, crmSearch, crmStageFilter]);

  const getPendingAction = (t: OnboardingTicket) => {
    switch (t.currentStage) {
      case "Customer Onboarding": return "Initial contact needed";
      case "Contact Scheduled": return "Schedule contact call";
      case "Demo Scheduled": return "Conduct demo";
      case "Document Collection": return "Collect documents";
      case "Document Review": return "Review documents";
      case "Ready for Installation": return "Prepare for installation";
      case "Installed": return "Verify installation";
      default: return "Follow up";
    }
  };

  if (isCRM) {
    const momDeltas = [
      { prev: prevMonthData.totalCustomers, curr: visibleTickets.length, invert: false },
      { prev: prevMonthData.onboarded, curr: crmOnboardedTickets.length, invert: false },
      { prev: prevMonthData.inProgress, curr: crmActiveTickets.length, invert: false },
      { prev: prevMonthData.stuck, curr: crmStuckTickets.length, invert: true },
      { prev: prevMonthData.totalLoad, curr: crmTotalLoad, invert: false },
      { prev: prevMonthData.onboardedLoad, curr: crmOnboardedLoad, invert: false },
    ];

    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <h1 className="text-2xl font-bold text-foreground">My Dashboard</h1>
          {/* Motivational Grade Badge */}
          <div className={cn("flex items-center gap-2 px-3.5 py-2 rounded-lg border border-border", crmGrade.bg)}>
            <Award className={cn("w-5 h-5", crmGrade.color)} />
            <div>
              <span className={cn("text-lg font-bold", crmGrade.color)}>{crmGrade.grade}</span>
              <span className="text-[13px] text-muted-foreground ml-1.5">{crmGrade.label}</span>
            </div>
            <span className="text-[9px] text-muted-foreground ml-1">On-time {performanceData.onTime}% · Avg TAT {performanceData.avgTAT}d</span>
          </div>
        </div>

        {/* CRM KPI Cards with sparklines */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {[
            { label: "Total Customers", value: visibleTickets.length, icon: Users, color: "text-foreground" },
            { label: "Onboarded", value: crmOnboardedTickets.length, icon: CheckCircle2, color: "text-emerald-500", sub: `${visibleTickets.length > 0 ? Math.round((crmOnboardedTickets.length / visibleTickets.length) * 100) : 0}%` },
            { label: "In Progress", value: crmActiveTickets.length, icon: Clock, color: "text-blue-500" },
            { label: "Stuck (>48h)", value: crmStuckTickets.length, icon: AlertTriangle, color: "text-destructive" },
            { label: "Total Load", value: `${crmTotalLoad}`, icon: Zap, color: "text-secondary", unit: "MW" },
            { label: "Onboarded Load", value: `${crmOnboardedLoad}`, icon: Zap, color: "text-emerald-500", unit: "MW" },
          ].map((kpi, i) => {
            const delta = momDeltas[i];
            const diff = typeof kpi.value === "number" ? kpi.value - delta.prev : parseFloat(String(kpi.value)) - delta.prev;
            const isPositive = delta.invert ? diff <= 0 : diff >= 0;
            const diffLabel = diff > 0 ? `+${kpi.unit ? diff.toFixed(1) : diff}` : `${kpi.unit ? diff.toFixed(1) : diff}`;
            const showArrow = diff !== 0;
            const sparkData = makeWeeklyTrend(typeof kpi.value === "number" ? kpi.value : parseFloat(String(kpi.value)));

            return (
              <Card key={i} className="border-border bg-card/80">
                <CardContent className="p-3.5 space-y-1">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5">
                      <kpi.icon className={cn("w-3.5 h-3.5", kpi.color)} />
                      <span className="text-[13px] text-muted-foreground">{kpi.label}</span>
                    </div>
                    <MiniSparkline data={sparkData} color={isPositive ? "#10b981" : "#ef4444"} />
                  </div>
                  <div className="flex items-baseline gap-1.5">
                    <span className="text-2xl font-bold tabular-nums text-foreground">
                      {kpi.value}
                      {kpi.unit && <span className="text-[13px] font-normal text-muted-foreground ml-1">{kpi.unit}</span>}
                    </span>
                    {showArrow && (
                      <span className={cn("flex items-center text-[13px] font-semibold tabular-nums", isPositive ? "text-emerald-500" : "text-destructive")}>
                        {isPositive ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownRight className="w-3 h-3" />}
                        {diffLabel}
                      </span>
                    )}
                  </div>
                  {kpi.sub && <p className="text-[13px] text-muted-foreground">{kpi.sub} conversion</p>}
                  <p className="text-[9px] text-muted-foreground/60">vs last month · 4-wk trend</p>
                </CardContent>
              </Card>
            );
          })}
        </div>

        {/* Unified Active Worklist */}
        <Card>
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <CardTitle className="text-base font-semibold flex items-center gap-2">
                <ClipboardList className="w-4 h-4 text-secondary" /> My Active Worklist
                <Badge variant="outline" className="text-[13px] ml-1">{filteredCrmTickets.length}</Badge>
              </CardTitle>
              <div className="flex items-center gap-2 flex-wrap">
                <div className="relative">
                  <Search className="absolute left-2 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
                  <Input className="h-8 pl-7 text-sm w-40" placeholder="Search customer..." value={crmSearch} onChange={e => setCrmSearch(e.target.value)} />
                </div>
                <Select value={crmStageFilter} onValueChange={setCrmStageFilter}>
                  <SelectTrigger className="h-8 w-[140px] text-sm">
                    <SelectValue placeholder="All Stages" />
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
            {filteredCrmTickets.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-6">No active customers match your filters.</p>
            ) : (
              <div className="max-h-[400px] overflow-y-auto overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border bg-muted/30">
                      <th className="text-left px-3 py-2.5 font-medium text-muted-foreground">Customer</th>
                      <th className="text-left px-3 py-2.5 font-medium text-muted-foreground">Stage</th>
                      <th className="text-center px-3 py-2.5 font-medium text-muted-foreground">Days</th>
                      <th className="text-right px-3 py-2.5 font-medium text-muted-foreground">MW</th>
                      <th className="text-left px-3 py-2.5 font-medium text-muted-foreground">Next Action</th>
                      <th className="text-center px-3 py-2.5 font-medium text-muted-foreground">Status</th>
                      <th className="text-center px-3 py-2.5 font-medium text-muted-foreground">Progress</th>
                      <th className="text-right px-3 py-2.5 font-medium text-muted-foreground">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredCrmTickets.map(t => {
                      const days = getDaysInCurrentStage(t);
                      const breached = isTATBreached(t);
                      const currentStatus = taskStatuses[t.id] || "In Progress";
                      const stageIdx = TICKET_STAGES.indexOf(t.currentStage);
                      const progressPct = Math.round(((stageIdx) / (TICKET_STAGES.length - 1)) * 100);

                      return (
                        <tr
                          key={t.id}
                          className={cn(
                            "border-b border-border/50 hover:bg-muted/20 transition-colors",
                            breached && "bg-destructive/5"
                          )}
                        >
                          <td className="px-3 py-2.5">
                            <div>
                              <span className="font-medium text-foreground cursor-pointer hover:text-secondary transition-colors" onClick={() => navigate(`/employee/sales/customer/${t.id}`)}>
                                {t.customerName}
                              </span>
                              <p className="text-[13px] text-muted-foreground">{t.discom} · {t.state}</p>
                            </div>
                          </td>
                          <td className="px-3 py-2.5">
                            <Badge variant="outline" className={cn("text-[13px]", breached && "border-destructive/30 text-destructive")}>
                              {t.currentStage}
                            </Badge>
                          </td>
                          <td className="text-center px-3 py-2.5">
                            <span className={cn("text-[13px] font-bold tabular-nums", days > 2 ? "text-destructive" : "text-foreground")}>{days}d</span>
                          </td>
                          <td className="text-right px-3 py-2.5 text-[13px] tabular-nums">{t.sanctionedLoadMW}</td>
                          <td className="px-3 py-2.5">
                            <span className="text-[13px] text-muted-foreground">{getPendingAction(t)}</span>
                          </td>
                          <td className="text-center px-3 py-2.5">
                            <Button
                              size="sm"
                              variant="outline"
                              className={cn(
                                "h-6 text-[13px] px-2 gap-1 border-dashed font-medium",
                                currentStatus === "In Progress" && "bg-blue-500/15 text-blue-600",
                                currentStatus === "On Hold" && "bg-amber-500/15 text-amber-600",
                                currentStatus === "Done" && "bg-emerald-500/15 text-emerald-600",
                                currentStatus === "Dropped" && "bg-muted text-muted-foreground"
                              )}
                              onClick={() => setStatusChangeTicket(t)}
                            >
                              {currentStatus} ▾
                            </Button>
                          </td>
                          <td className="text-center px-3 py-2.5">
                            <button
                              className="group flex items-center gap-1.5 mx-auto cursor-pointer hover:opacity-80 transition-opacity"
                              onClick={() => setProgressTicket(t)}
                              title="View full journey"
                            >
                              {/* Mini progress bar */}
                              <div className="w-16 h-1.5 rounded-full bg-muted overflow-hidden">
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
                          </td>
                          <td className="text-right px-3 py-2.5">
                             <div className="flex items-center justify-end gap-1">
                              <Button size="sm" variant="ghost" className="h-7 text-[13px] gap-1" onClick={() => setProgressTicket(t)}>
                                <Eye className="w-3 h-3" /> View History
                              </Button>
                            </div>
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

        {/* ═══ Customer Support Tickets (Onboarded Customers) ═══ */}
        <Card>
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <CardTitle className="text-base font-semibold flex items-center gap-2">
                <Headphones className="w-4 h-4 text-secondary" /> Customer Support Tickets
                <Badge variant="outline" className="text-[13px] ml-1">{activeSupportTickets.length} active</Badge>
              </CardTitle>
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
            {filteredSupportTickets.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-6">No support tickets match your filters.</p>
            ) : (
              <div className="max-h-[400px] overflow-y-auto overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border bg-muted/30">
                      <th className="text-left px-3 py-2.5 font-medium text-muted-foreground">Ticket</th>
                      <th className="text-left px-3 py-2.5 font-medium text-muted-foreground">Customer</th>
                      <th className="text-left px-3 py-2.5 font-medium text-muted-foreground">Category</th>
                      <th className="text-left px-3 py-2.5 font-medium text-muted-foreground">Subject</th>
                      <th className="text-center px-3 py-2.5 font-medium text-muted-foreground">Priority</th>
                      <th className="text-center px-3 py-2.5 font-medium text-muted-foreground">Status</th>
                      <th className="text-left px-3 py-2.5 font-medium text-muted-foreground">Created</th>
                      <th className="text-right px-3 py-2.5 font-medium text-muted-foreground">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredSupportTickets.map(t => {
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
                        <tr key={t.id} className={cn("border-b border-border/50 hover:bg-muted/20 transition-colors", t.priority === "high" && isActive && "bg-destructive/5")}>
                          <td className="px-3 py-2.5">
                            <span className="text-[13px] font-mono text-muted-foreground">{t.ticketNumber}</span>
                          </td>
                          <td className="px-3 py-2.5">
                            <span className="font-medium text-foreground text-[13px]">{t.customerName}</span>
                          </td>
                          <td className="px-3 py-2.5">
                            <Badge variant="outline" className="text-[13px]">{SUPPORT_CATEGORY_LABELS[t.category]}</Badge>
                          </td>
                          <td className="px-3 py-2.5">
                            <span className="text-[13px] text-muted-foreground line-clamp-1 max-w-[200px]">{t.subject}</span>
                          </td>
                          <td className="text-center px-3 py-2.5">
                            <Badge className={cn("text-[13px] px-1.5", priorityColors[t.priority])}>{t.priority}</Badge>
                          </td>
                          <td className="text-center px-3 py-2.5">
                            <Badge className={cn("text-[13px] px-1.5", statusColors[t.status])}>{SUPPORT_STATUS_LABELS[t.status]}</Badge>
                          </td>
                          <td className="px-3 py-2.5 text-[13px] text-muted-foreground">
                            {format(new Date(t.createdAt), "dd MMM, h:mm a")}
                          </td>
                          <td className="text-right px-3 py-2.5">
                            <Button size="sm" variant="ghost" className="h-6 text-[13px] px-2 gap-1" onClick={() => setSupportDetailTicket(t)}>
                              <Eye className="w-3 h-3" /> View Details
                            </Button>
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

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base font-semibold flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-secondary" /> Avg Days per Stage
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={180}>
                <BarChart data={stageChartData} margin={{ top: 5, right: 5, bottom: 5, left: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                  <XAxis dataKey="stage" tick={{ fontSize: 12, fill: "hsl(var(--muted-foreground))" }} />
                  <YAxis tick={{ fontSize: 12, fill: "hsl(var(--muted-foreground))" }} unit="d" />
                  <RechartsTooltip
                    contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8, fontSize: 13 }}
                    labelFormatter={(label) => { const match = stageChartData.find(d => d.stage === label); return match?.fullName || label; }}
                    formatter={(value: number) => [`${value} days`]}
                  />
                  <Bar dataKey="avgDays" radius={[4, 4, 0, 0]}>
                    {stageChartData.map((_, i) => (
                      <Cell key={i} fill={BRAND_MONOTONE[i % BRAND_MONOTONE.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base font-semibold flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-secondary" /> Performance Overview
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 gap-3">
                {[
                  { label: "On-time Rate", value: `${performanceData.onTime}%`, color: "text-secondary" },
                  { label: "Avg TAT", value: `${performanceData.avgTAT}d`, color: "text-foreground" },
                  { label: "Completion", value: `${performanceData.completed}/${performanceData.total}`, color: "text-secondary" },
                  { label: "Breached", value: `${performanceData.breached}`, color: "text-muted-foreground" },
                ].map(stat => (
                  <div key={stat.label} className="p-3 rounded-lg bg-muted/30 border border-border/40 text-center">
                    <p className={cn("text-2xl font-bold tabular-nums", stat.color)}>{stat.value}</p>
                    <p className="text-[13px] text-muted-foreground mt-0.5">{stat.label}</p>
                  </div>
                ))}
              </div>
              {/* Mini conversion funnel */}
              <div className="mt-4 space-y-1.5">
                <p className="text-[13px] text-muted-foreground font-medium">Conversion Funnel</p>
                {[
                  { label: "Total Assigned", val: visibleTickets.length, pct: 100 },
                  { label: "In Progress", val: crmActiveTickets.length, pct: visibleTickets.length > 0 ? Math.round((crmActiveTickets.length / visibleTickets.length) * 100) : 0 },
                  { label: "Onboarded", val: crmOnboardedTickets.length, pct: visibleTickets.length > 0 ? Math.round((crmOnboardedTickets.length / visibleTickets.length) * 100) : 0 },
                ].map((step, i) => (
                  <div key={step.label} className="flex items-center gap-2">
                    <span className="text-[13px] text-muted-foreground w-20 shrink-0">{step.label}</span>
                    <div className="flex-1 h-2.5 rounded-full bg-muted overflow-hidden">
                      <div className="h-full rounded-full transition-all" style={{ width: `${step.pct}%`, backgroundColor: '#14B8A6' }} />
                    </div>
                    <span className="text-[13px] font-bold tabular-nums text-foreground w-8 text-right">{step.val}</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Today's Activity — compact with quick-filter */}
        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <CardTitle className="text-base font-semibold flex items-center gap-2">
                <Activity className="w-4 h-4 text-secondary" /> Today's Activity
              </CardTitle>
              <div className="flex items-center gap-1 flex-wrap">
                {(Object.keys(ACTIVITY_TYPE_LABELS) as ActivityType[]).map(type => (
                  <Button
                    key={type}
                    size="sm"
                    variant={activityFilter === type ? "default" : "outline"}
                    className="h-6 text-[13px] px-2"
                    onClick={() => setActivityFilter(type)}
                  >
                    {ACTIVITY_TYPE_LABELS[type]}
                  </Button>
                ))}
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {(() => {
              const today = new Date().toDateString();
              const ticketNotes = visibleTickets
                .flatMap(t => t.actionNotes.map(n => ({ ...n, customerName: t.customerName, ticketId: t.id })))
                .filter(n => new Date(n.timestamp).toDateString() === today);
              const dummyNotes = makeTodayDummyActivities();
              // Merge, dedupe by id, sort desc
              const allNotes = [...ticketNotes, ...dummyNotes]
                .filter((n, i, arr) => arr.findIndex(x => x.id === n.id) === i)
                .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
              const filtered = activityFilter === "all"
                ? allNotes
                : allNotes.filter(n => classifyActivity(n) === activityFilter);

              if (filtered.length === 0) {
                return <p className="text-sm text-muted-foreground text-center py-4">No {activityFilter === "all" ? "" : ACTIVITY_TYPE_LABELS[activityFilter].toLowerCase() + " "}activity today.</p>;
              }
              const typeIcons: Record<ActivityType, typeof ArrowRight> = {
                all: MessageSquare,
                stage_change: ArrowRight,
                follow_up: RotateCcw,
                escalation: ShieldAlert,
                status_update: MessageSquare,
              };
              return (
                <div className="space-y-2">
                  {filtered.map((note, i) => {
                    const aType = classifyActivity(note);
                    const Icon = typeIcons[aType];
                    const typeColors: Record<ActivityType, string> = {
                      all: "text-muted-foreground",
                      stage_change: "text-secondary",
                      follow_up: "text-blue-500",
                      escalation: "text-destructive",
                      status_update: "text-muted-foreground",
                    };
                    return (
                      <div key={note.id || i} className="flex items-start gap-3 p-2.5 rounded-lg bg-muted/20 border border-border/40">
                        <Icon className={cn("w-4 h-4 shrink-0 mt-0.5", typeColors[aType])} />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-[13px] font-medium text-foreground">{note.customerName}</span>
                            {note.toStage && note.fromStage && note.toStage !== note.fromStage && (
                              <Badge variant="outline" className="text-[13px]">→ {note.toStage}</Badge>
                            )}
                            <Badge variant="secondary" className="text-[9px] px-1.5 py-0">{ACTIVITY_TYPE_LABELS[aType]}</Badge>
                          </div>
                          <p className="text-[13px] text-muted-foreground mt-0.5 line-clamp-1">{note.note}</p>
                          <span className="text-[13px] text-muted-foreground/70">{format(new Date(note.timestamp), "h:mm a")}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              );
            })()}
          </CardContent>
        </Card>

        {/* Customer Progress Dialog */}
        <CustomerProgressDialog
          ticket={progressTicket}
          open={!!progressTicket}
          onClose={() => setProgressTicket(null)}
          onAddRemark={(ticketId, remarkText) => {
            const { employeeId: eid } = getSalesRoleData();
            const emp = MOCK_EMPLOYEES.find(e => e.id === eid);
            const updated = addRemarkToTicket(rbacTickets, ticketId, remarkText, eid, emp?.name || "User");
            setRbacTickets(updated);
            saveTickets(updated);
            setProgressTicket(updated.find(t => t.id === ticketId) || null);
            logEmployeeAction(
              "Onboarding Remark Added",
              `${progressTicket?.customerName || ticketId}: "${remarkText.substring(0, 80)}"`,
              "success",
              { category: "Sales-Tickets" }
            );
            toast.success("Remark added successfully");
          }}
        />

        <CRMStatusChangeModal
          ticket={statusChangeTicket}
          currentStatus={statusChangeTicket ? (taskStatuses[statusChangeTicket.id] || "In Progress") : "In Progress"}
          open={!!statusChangeTicket}
          onClose={() => setStatusChangeTicket(null)}
          onConfirm={handleTaskStatusChange}
        />

        <TaskResolutionModal
          ticket={resolutionTicket}
          open={!!resolutionTicket}
          onClose={() => setResolutionTicket(null)}
          onUpdated={handleTicketsUpdated}
        />
      </div>
    );
  }

  // ══════════════════════════════════════════════════════
  // MONITORING ROLES (State Head / Regional Head / Sales Head)
  // ══════════════════════════════════════════════════════

  // Invoice data
  const invoices = useMemo(() => getInvoices(), []);
  const invoiceStats = useMemo(() => {
    const counts = { generated: 0, due: 0, overdue: 0, paid: 0 };
    const amounts = { generated: 0, due: 0, overdue: 0, paid: 0 };
    invoices.forEach(i => { counts[i.status]++; amounts[i.status] += i.grandTotal; });
    const total = amounts.generated + amounts.due + amounts.overdue + amounts.paid;
    return { counts, amounts, total };
  }, [invoices]);

  // Dropped reasons pie data
  const droppedPieData = useMemo(() =>
    MOCK_DROPPED_REASONS.map(r => ({ name: r.reason, value: r.count })),
    []
  );
  const DROPPED_COLORS = DROPPED_ANALYSIS_COLORS;

  // Conversion funnel based on stage history
  const funnelData = useMemo(() => {
    const counts = getStageFunnelCounts(visibleTickets);
    return TICKET_STAGES.map((stage) => ({
      name: stage.length > 12 ? stage.slice(0, 10) + "…" : stage,
      fullName: stage,
      value: counts[stage],
    }));
  }, [visibleTickets]);

  // Reassignment handlers
  const handleReassign = () => {
    if (!reassignTicketId || !reassignTarget || !reassignReason) return;
    setReassignConfirmOpen(true);
  };
  const handleReassignConfirmed = () => {
    const emp = MOCK_EMPLOYEES.find(e => e.id === reassignTarget);
    if (!emp) return;
    const ticket = rbacTickets.find(t => t.id === reassignTicketId);
    const finalReason = reassignReason === "Other" ? reassignReasonOther.trim() || "Other" : reassignReason;
    const levelLabel = reassignLevel === "crm" ? "CRM" : reassignLevel === "state_head" ? "State Head" : "Cross-Region";
    const updated = reassignTicket(rbacTickets, reassignTicketId, emp.id, emp.name, `[${levelLabel}] ${finalReason}`, employeeId);
    setRbacTickets(updated);
    saveTickets(updated);
    addNotification({
      type: "reassign", priority: "action",
      title: "New Customer Assigned",
      message: `You have been assigned '${ticket?.customerName || reassignTicketId}' (${ticket?.sanctionedLoadMW || 0} MW)`,
      sourceRole: salesRole as SalesRole, sourceEmployeeId: employeeId, sourceName: SALES_ROLE_LABELS[salesRole as SalesRole],
      targetRoles: [], targetEmployeeIds: [emp.id], targetStates: [], targetRegions: [],
      ticketId: reassignTicketId, customerName: ticket?.customerName, loadMW: ticket?.sanctionedLoadMW, currentStage: ticket?.currentStage, responseRequired: true,
    });
    setReassignModalOpen(false); setReassignTicketId(""); setReassignTarget(""); setReassignReason(""); setReassignReasonOther(""); setReassignNote(""); setReassignLevel("crm"); setReassignConfirmOpen(false);
    logEmployeeAction(
      "Ticket Reassigned",
      `${ticket?.customerName || reassignTicketId}: → ${emp.name} [${levelLabel}] Reason: ${finalReason}`,
      "success",
      { category: "Sales-Escalation", oldValue: ticket?.assigneeName || "", newValue: emp.name }
    );
    toast.success(`Ticket reassigned to ${emp.name}`);
  };

  const handleStageAdvance = (ticket: OnboardingTicket) => {
    const idx = TICKET_STAGES.indexOf(ticket.currentStage);
    if (idx >= TICKET_STAGES.length - 1) return;
    setSelectedTicket(ticket);
    setTargetStage(TICKET_STAGES[idx + 1]);
    setNoteModalOpen(true);
  };
  const handleNoteConfirm = (note: string, followUpDate?: string) => {
    if (!selectedTicket) return;
    const updated = advanceTicketStage(rbacTickets, selectedTicket.id, targetStage, note, employeeId, "Manager", followUpDate);
    setRbacTickets(updated);
    saveTickets(updated);
    logEmployeeAction(
      "Stage Advanced",
      `${selectedTicket.customerName}: ${selectedTicket.currentStage} → ${targetStage}`,
      "success",
      { category: "Sales-Tickets", oldValue: selectedTicket.currentStage, newValue: targetStage }
    );
    toast.success(`Ticket ${selectedTicket.id} advanced to ${targetStage}`);
  };

  // Open support tickets
  const openSupportCount = useMemo(() => {
    const allSupport = loadSupportTickets();
    const visible = getVisibleSupportTickets(allSupport, salesRole as SalesRole, employeeId, assignedState, assignedRegion);
    return visible.filter(t => t.status !== "resolved" && t.status !== "closed").length;
  }, [salesRole, employeeId, assignedState, assignedRegion]);

  // Portfolio trades — filter out blank entries + apply role-based filters
  const [portfolioRegionFilter, setPortfolioRegionFilter] = useState("all");
  const [portfolioStateFilter, setPortfolioStateFilter] = useState("all");
  const [portfolioDiscomFilter, setPortfolioDiscomFilter] = useState("all");
  const [portfolioCrmFilter, setPortfolioCrmFilter] = useState("all");

  const allPortfolioTrades = useMemo(() => MOCK_PORTFOLIO_TRADES, []);
  const portfolioRegions = useMemo(() => [...new Set(allPortfolioTrades.map(t => t.region))].sort(), [allPortfolioTrades]);
  const portfolioStates = useMemo(() => [...new Set(allPortfolioTrades.map(t => t.state))].sort(), [allPortfolioTrades]);
  const portfolioDiscoms = useMemo(() => [...new Set(allPortfolioTrades.map(t => t.discom))].sort(), [allPortfolioTrades]);
  const portfolioCrms = useMemo(() => [...new Set(allPortfolioTrades.map(t => t.assigneeName))].sort(), [allPortfolioTrades]);

  const validPortfolioTrades = useMemo(() => {
    let filtered = allPortfolioTrades;
    if (portfolioRegionFilter !== "all") filtered = filtered.filter(t => t.region === portfolioRegionFilter);
    if (portfolioStateFilter !== "all") filtered = filtered.filter(t => t.state === portfolioStateFilter);
    if (portfolioDiscomFilter !== "all") filtered = filtered.filter(t => t.discom === portfolioDiscomFilter);
    if (portfolioCrmFilter !== "all") filtered = filtered.filter(t => t.assigneeName === portfolioCrmFilter);
    return filtered;
  }, [allPortfolioTrades, portfolioRegionFilter, portfolioStateFilter, portfolioDiscomFilter, portfolioCrmFilter]);

  const contextLabel = salesRole === "state_head" ? assignedState
    : salesRole === "regional_head" ? `${assignedRegion} Region`
    : salesRole === "sales_head" ? "National" : "";

  return (
    <div className="space-y-6">
      {/* ── Header ── */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Sales Dashboard</h1>
          <p className="text-[13px] text-muted-foreground">{SALES_ROLE_LABELS[salesRole as SalesRole]} — {contextLabel}</p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex items-center rounded-lg border border-border bg-background/50 backdrop-blur-sm">
            {DATE_PRESETS.filter(p => p.value !== "custom").map((preset, i) => (
              <Button
                key={preset.value}
                variant="ghost"
                size="sm"
                onClick={() => setDatePreset(preset.value)}
                className={cn(
                  "h-8 px-2.5 rounded-none text-[13px] font-medium transition-all",
                  i === 0 && "rounded-l-lg",
                  datePreset === preset.value ? "bg-primary/10 text-primary" : "text-muted-foreground hover:text-foreground hover:bg-muted",
                  i < DATE_PRESETS.length - 2 && "border-r border-border"
                )}
              >
                {preset.label}
              </Button>
            ))}
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  variant="ghost" size="sm"
                  className={cn("h-8 px-2.5 rounded-l-none rounded-r-lg text-[13px] font-medium gap-1", datePreset === "custom" ? "bg-primary/10 text-primary" : "text-muted-foreground")}
                >
                  <CalendarIcon className="w-3 h-3" />
                  {datePreset === "custom" && customFrom && customTo ? `${format(customFrom, "MMM d")} – ${format(customTo, "MMM d")}` : "Custom"}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="end">
                <div className="p-3 space-y-3">
                  <p className="text-[13px] font-medium text-muted-foreground">Select date range</p>
                  <div className="flex gap-3">
                    <div className="space-y-1">
                      <p className="text-[13px] text-muted-foreground">From</p>
                      <Calendar mode="single" selected={customFrom} onSelect={(d) => { setCustomFrom(d); setDatePreset("custom"); }} disabled={(date) => date > new Date() || (customTo ? date > customTo : false)} className="p-2 pointer-events-auto" initialFocus />
                    </div>
                    <div className="space-y-1">
                      <p className="text-[13px] text-muted-foreground">To</p>
                      <Calendar mode="single" selected={customTo} onSelect={(d) => { setCustomTo(d); setDatePreset("custom"); }} disabled={(date) => date > new Date() || (customFrom ? date < customFrom : false)} className="p-2 pointer-events-auto" />
                    </div>
                  </div>
                </div>
              </PopoverContent>
            </Popover>
          </div>
          <Badge variant="outline" className="text-[13px] text-muted-foreground">{dateRangeLabel}</Badge>
          <Button variant="outline" size="sm" className="h-8 px-3 text-[13px] gap-1.5" onClick={exportDashboardPDF}>
            <Download className="w-3.5 h-3.5" /> Export PDF
          </Button>
        </div>
      </div>

      {/* ── Section 1: KPI Strip with MoM Trends ── */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {(() => {
          const onboardedCount = visibleTickets.filter(t => t.currentStage === "Active").length;
          const inProgressCount = visibleTickets.filter(t => t.currentStage !== "Active").length;
          const totalLoad = visibleTickets.reduce((s, t) => s + t.sanctionedLoadMW, 0);
          const onbLoad = visibleTickets.filter(t => t.currentStage === "Active").reduce((s, t) => s + t.sanctionedLoadMW, 0);
          const monitorKPIs = [
            { label: "Total Customers", value: visibleTickets.length, icon: Users, color: "text-foreground", prev: prevMonthData.totalCustomers, goodUp: true },
            { label: "Onboarded", value: onboardedCount, icon: CheckCircle2, color: "text-emerald-500", prev: prevMonthData.onboarded, goodUp: true },
            { label: "In Progress", value: inProgressCount, icon: Clock, color: "text-amber-500", prev: prevMonthData.inProgress, goodUp: false },
            { label: "Stuck", value: stuckTickets.length, icon: AlertTriangle, color: "text-destructive", prev: prevMonthData.stuck, goodUp: false, sub: "Stage-specific TAT" },
            { label: "Total Load", value: totalLoad, icon: Zap, color: "text-secondary", prev: prevMonthData.totalLoad, goodUp: true, unit: "MW" },
            { label: "Onboarded Load", value: onbLoad, icon: Zap, color: "text-emerald-500", prev: prevMonthData.onboardedLoad, goodUp: true, unit: "MW" },
          ];
          return monitorKPIs.map((kpi, i) => {
            const diff = kpi.value - kpi.prev;
            const isGood = kpi.goodUp ? diff >= 0 : diff <= 0;
            const diffLabel = diff > 0 ? `+${kpi.unit ? diff.toFixed(1) : diff}` : `${kpi.unit ? diff.toFixed(1) : diff}`;
            return (
              <Card key={i} className="border-border bg-card/80 hover:shadow-none cursor-default">
                <CardContent className="p-3.5 space-y-1">
                  <div className="flex items-center gap-1.5">
                    <kpi.icon className={cn("w-3.5 h-3.5", kpi.color)} />
                    <span className="text-[13px] text-muted-foreground">{kpi.label}</span>
                  </div>
                  <div className={cn("text-2xl font-bold tabular-nums", kpi.color)}>
                    {kpi.value}{kpi.unit && <span className="text-[13px] font-normal text-muted-foreground ml-1">{kpi.unit}</span>}
                  </div>
                  {diff !== 0 && (
                    <div className="flex items-center gap-1">
                      <span className={cn("flex items-center text-[13px] font-semibold tabular-nums", isGood ? "text-emerald-500" : "text-destructive")}>
                        {diff > 0 ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownRight className="w-3 h-3" />}
                        {diffLabel}
                      </span>
                      <span className="text-[9px] text-muted-foreground">vs last month</span>
                    </div>
                  )}
                  {kpi.sub && <p className="text-[9px] text-muted-foreground">{kpi.sub}</p>}
                </CardContent>
              </Card>
            );
          });
        })()}
      </div>

      {/* ── Section 2: Critical Alerts & Escalation Hub (inline) ── */}
      {(breachedTickets.length > 0 || unavailableWarnings.length > 0 || (isSalesHead && criticalAlerts.length > 0)) && (
        <Card className="border-destructive/30 bg-destructive/5">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base font-semibold flex items-center gap-2 text-destructive">
                <ShieldAlert className="w-4 h-4" /> Escalations & Alerts
                <Badge variant="outline" className="text-[13px] border-destructive/30 text-destructive">{breachedTickets.length} TAT Breached</Badge>
              </CardTitle>
              <div className="flex items-center gap-2">
                {isMonitoringRole && (
                  <Button variant="outline" size="sm" className="h-7 text-[13px] gap-1 border-destructive/30 text-destructive hover:bg-destructive/10" onClick={() => navigate("/employee/sales/command-center?tab=escalations")}>
                    <AlertTriangle className="w-3 h-3" /> Open Escalation Hub
                  </Button>
                )}
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-2">
            {/* Unavailable CRMs */}
            {unavailableWarnings.length > 0 && unavailableWarnings.map(w => (
              <div key={w.employee.id} className="flex items-center justify-between p-2 rounded-md bg-amber-500/10 border border-amber-500/20">
                <div className="flex items-center gap-2">
                  <Pause className="w-3.5 h-3.5 text-amber-600" />
                  <span className="text-[13px] text-foreground"><span className="font-medium">{w.employee.name}</span> ({w.employee.assignedState}) — {w.activeTickets.length} tickets need reassignment</span>
                </div>
              </div>
            ))}
            {/* Breached tickets */}
            {(escalationExpanded ? breachedTickets : breachedTickets.slice(0, 3)).map(t => (
              <div key={t.id} className="flex items-center justify-between p-2 rounded-md bg-destructive/10">
                <div className="flex items-center gap-2 flex-1 min-w-0">
                  <span className="w-2 h-2 rounded-full bg-destructive animate-pulse shrink-0" />
                  <span className="text-[13px] font-medium text-foreground truncate">{t.customerName}</span>
                  <Badge variant="outline" className="text-[9px] border-destructive/30 text-destructive">{t.currentStage}</Badge>
                  <span className="text-[13px] text-muted-foreground">TAT: {getStageTATHours(t.currentStage)}h</span>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-[13px] text-destructive font-bold tabular-nums">{getHoursOverdue(t)}h overdue</span>
                  <span className="text-[13px] text-muted-foreground">{t.assigneeName}</span>
                </div>
              </div>
            ))}
            {/* Sales Head critical alerts */}
            {isSalesHead && criticalAlerts.length > 0 && (
              <div className="pt-2 border-t border-destructive/20 space-y-1.5">
                {criticalAlerts.slice(0, 4).map((alert, i) => (
                  <div key={i} className={cn("flex items-start gap-2 p-2 rounded-md text-[13px]", alert.severity === "critical" ? "bg-destructive/10" : "bg-amber-500/10")}>
                    <AlertTriangle className={cn("w-3.5 h-3.5 mt-0.5 flex-shrink-0", alert.severity === "critical" ? "text-destructive" : "text-amber-500")} />
                    <span className={alert.severity === "critical" ? "text-destructive" : "text-amber-700 dark:text-amber-400"}>{alert.message}</span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* ── Section 3: Visual Analytics — Pipeline + Conversion Funnel ── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base font-semibold flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-secondary" /> Pipeline Stage Distribution
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={funnelData} layout="vertical" margin={{ top: 5, right: 30, bottom: 5, left: 5 }}>
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="hsl(var(--border))" />
                <XAxis type="number" tick={{ fontSize: 12, fill: "hsl(var(--muted-foreground))" }} />
                <YAxis dataKey="name" type="category" width={80} tick={{ fontSize: 12, fill: "hsl(var(--muted-foreground))" }} />
                <RechartsTooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8, fontSize: 13 }} labelFormatter={(label) => { const match = funnelData.find(d => d.name === label); return match?.fullName || label; }} formatter={(v: number) => [`${v} customers`]} />
                <Bar dataKey="value" radius={[0, 4, 4, 0]} fill="#3B82F6" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base font-semibold flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-secondary" /> Conversion Funnel
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {funnelData.map((step, i) => {
                const maxVal = funnelData[0]?.value || 1;
                const totalCustomers = visibleTickets.length || 1;
                const pct = maxVal > 0 ? Math.round((step.value / maxVal) * 100) : 0;
                const pctOfTotal = Math.round((step.value / totalCustomers) * 100);
                return (
                  <div key={step.fullName} className="group relative flex items-center gap-2">
                    <span className="text-[13px] text-muted-foreground w-24 shrink-0 truncate" title={step.fullName}>
                      {step.name}
                    </span>
                    <div className="flex-1 h-3 rounded-full bg-muted overflow-hidden">
                      <div className="h-full rounded-full transition-all" style={{ width: `${pct}%`, backgroundColor: '#14B8A6' }} />
                    </div>
                    <span className="text-[13px] font-bold tabular-nums text-foreground w-8 text-right">{step.value}</span>
                    <span className="text-[9px] text-muted-foreground w-8 text-right">{pct}%</span>
                    {/* Hover tooltip */}
                    <div className="absolute left-28 -top-10 z-50 hidden group-hover:block pointer-events-none">
                      <div className="bg-card border border-border rounded-lg shadow-lg px-3 py-2 text-[13px] whitespace-nowrap">
                        <p className="font-semibold text-foreground">{step.fullName}</p>
                        <p className="text-muted-foreground">{step.value} customers ({pctOfTotal}% of total)</p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* ── Section 4: Team Performance (Visualization) ── */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base font-semibold flex items-center gap-2">
            <Users className="w-4 h-4 text-secondary" /> Team Performance
          </CardTitle>
        </CardHeader>
        <CardContent>
          {teamPerformance.length > 0 ? (
            <>
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={teamPerformance.map(emp => ({
                  name: emp.name.split(" ")[0],
                  fullName: emp.name,
                  Onboarded: emp.onboardedCount,
                  "In Progress": emp.activeCount - emp.stuckCount,
                  Stuck: emp.stuckCount,
                }))} margin={{ top: 5, right: 5, bottom: 5, left: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                  <XAxis dataKey="name" tick={{ fontSize: 12, fill: "hsl(var(--muted-foreground))" }} />
                  <YAxis tick={{ fontSize: 12, fill: "hsl(var(--muted-foreground))" }} allowDecimals={false} />
                  <RechartsTooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8, fontSize: 13 }} />
                  <Bar dataKey="Onboarded" fill={STATUS_ONBOARDED} radius={[0, 0, 0, 0]} stackId="a" />
                  <Bar dataKey="In Progress" fill={STATUS_IN_PROGRESS} radius={[0, 0, 0, 0]} stackId="a" />
                  <Bar dataKey="Stuck" fill={STATUS_STUCK} radius={[2, 2, 0, 0]} stackId="a" />
                </BarChart>
              </ResponsiveContainer>

              {/* CRM Leaderboard — compact */}
              <div className="mt-4 space-y-2">
                <p className="text-[13px] font-medium text-muted-foreground">CRM Leaderboard</p>
                {(() => {
                  const ranked = teamPerformance.map(emp => {
                    const total = emp.totalAssigned;
                    const breached = emp.breachedCount;
                    const onTime = total > 0 ? Math.round(((total - breached) / total) * 100) : 100;
                    const avgTAT = emp.activeCount > 0 ? Math.round(emp.stuckCount / Math.max(emp.activeCount, 1) * 3) : 0;
                    const grade = calcCrmGrade(onTime, avgTAT);
                    return { ...emp, onTime, avgTAT, grade };
                  }).sort((a, b) => b.grade.score - a.grade.score).slice(0, 5);

                  return ranked.map((emp, i) => (
                    <div key={emp.id} className="flex items-center gap-3 p-2 rounded-lg bg-muted/20 border border-border/40">
                      <span className="text-sm font-bold text-muted-foreground w-5 text-center tabular-nums">#{i + 1}</span>
                      <div className={cn("flex items-center justify-center w-7 h-7 rounded-full text-[13px] font-bold", emp.grade.bg, emp.grade.color)}>{emp.grade.grade}</div>
                      <div className="flex-1 min-w-0">
                        <p className="text-[13px] font-medium text-foreground truncate">{emp.name}</p>
                        <p className="text-[13px] text-muted-foreground">{emp.state} · Actual {emp.onboardedCount} / Target {emp.totalAssigned} · {emp.totalLoadMW} MW</p>
                      </div>
                      <div className="text-right shrink-0">
                        <p className={cn("text-[13px] font-bold", emp.grade.color)}>{emp.grade.label}</p>
                        <p className="text-[13px] text-muted-foreground">On-time {emp.onTime}%</p>
                      </div>
                    </div>
                  ));
                })()}
              </div>
            </>
          ) : (
            <p className="text-sm text-muted-foreground text-center py-6">No team data available.</p>
          )}
        </CardContent>
      </Card>

      {/* ── Section 5: Hierarchy Comparison (Role-Adaptive) ── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* LEFT CARD: Dual Pie Charts — Customer Count & Load */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base font-semibold flex items-center gap-2">
              <Globe className="w-4 h-4 text-secondary" />
              {isSalesHead ? "Regional Performance" : salesRole === "regional_head" ? "State-wise Performance" : "DISCOM Performance"}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {(() => {
              const donutData = isSalesHead && regionBreakdown.length > 0
                ? regionBreakdown.map(r => ({ name: r.region, value: r.total, onboarded: r.onboarded, loadMW: r.totalLoadMW }))
                : salesRole === "regional_head" && stateBreakdown.length > 0
                  ? stateBreakdown.map(s => ({ name: s.state, value: s.total, onboarded: s.onboarded, loadMW: s.totalLoadMW }))
                  : discomBreakdown.map(d => ({ name: d.discom, value: d.total, onboarded: d.onboarded, loadMW: d.loadMW }));
              const isDiscomLevel = salesRole === "state_head";
              const DONUT_COLORS_FN = (name: string, idx: number) => isDiscomLevel ? getDiscomColor(name, idx) : BRAND_MONOTONE[idx % BRAND_MONOTONE.length];
              const loadPieData = donutData.map(d => ({ name: d.name, value: d.loadMW || 0 })).filter(d => d.value > 0);
              return (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-2">
                    {/* Customer Count Pie */}
                    <div className="text-center">
                      <p className="text-[13px] text-muted-foreground font-medium mb-1">Customer Count</p>
                      <ResponsiveContainer width="100%" height={140}>
                        <PieChart>
                          <Pie data={donutData} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={30} outerRadius={55} paddingAngle={2} strokeWidth={0}>
                            {donutData.map((d, i) => <Cell key={i} fill={DONUT_COLORS_FN(d.name, i)} />)}
                          </Pie>
                          <RechartsTooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8, fontSize: 13 }} formatter={(v: number, name: string) => [`${v} customers`, name]} />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                    {/* Load Quantity Pie */}
                    <div className="text-center">
                      <p className="text-[13px] text-muted-foreground font-medium mb-1">Load (MW)</p>
                      <ResponsiveContainer width="100%" height={140}>
                        <PieChart>
                          <Pie data={loadPieData.length > 0 ? loadPieData : [{ name: "No data", value: 1 }]} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={30} outerRadius={55} paddingAngle={2} strokeWidth={0}>
                            {(loadPieData.length > 0 ? loadPieData : [{ name: "No data", value: 1 }]).map((d, i) => <Cell key={i} fill={loadPieData.length > 0 ? DONUT_COLORS_FN(d.name, i) : "hsl(var(--muted))"} />)}
                          </Pie>
                          <RechartsTooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8, fontSize: 13 }} formatter={(v: number, name: string) => [`${v} MW`, name]} />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                  {/* Legend */}
                  <div className="flex flex-wrap gap-x-4 gap-y-1 justify-center">
                    {donutData.map((d, i) => (
                      <div key={d.name} className="flex items-center gap-1.5">
                        <div className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: DONUT_COLORS_FN(d.name, i) }} />
                        <span className="text-[13px] text-muted-foreground">{d.name}</span>
                        
                      </div>
                    ))}
                  </div>
                </div>
              );
            })()}
          </CardContent>
        </Card>

        {/* RIGHT CARD: Secondary Bar Chart (drill-down) */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base font-semibold flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-secondary" />
              {isSalesHead
                ? (selectedDonutRegion
                    ? (selectedDrillState ? `DISCOM Comparison — ${selectedDrillState}` : `State-wise — ${selectedDonutRegion}`)
                    : "State-wise Comparison")
                : salesRole === "regional_head"
                  ? (selectedDonutRegion ? `DISCOM Comparison — ${selectedDonutRegion}` : "DISCOM Comparison")
                  : "DISCOM Comparison"}
              {selectedDonutRegion && !isSalesHead && <Badge variant="secondary" className="ml-1 text-[13px]">{selectedDonutRegion}</Badge>}
              {selectedDrillState && isSalesHead && (
                <Button variant="ghost" size="sm" className="ml-auto h-6 text-[13px] px-2" onClick={() => setSelectedDrillState(null)}>Back to States</Button>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {(() => {
              if (isSalesHead) {
                // Sales Head: Region click → show states; State click → show DISCOMs
                if (selectedDrillState) {
                  // Show DISCOMs within selected state
                  const stateTickets = visibleTickets.filter(t => t.state === selectedDrillState);
                  const discoms = getDiscomBreakdown(stateTickets);
                  const barData = discoms.map(d => ({ label: d.discom, Onboarded: d.onboarded, "In Progress": d.inProgress, Stuck: d.stuck }));
                  return barData.length > 0 ? (
                    <ResponsiveContainer width="100%" height={180}>
                      <BarChart data={barData} margin={{ top: 5, right: 5, bottom: 5, left: 5 }}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                        <XAxis dataKey="label" tick={{ fontSize: 12, fill: "hsl(var(--muted-foreground))" }} />
                        <YAxis tick={{ fontSize: 12, fill: "hsl(var(--muted-foreground))" }} allowDecimals={false} />
                        <RechartsTooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8, fontSize: 13 }} />
                        <Bar dataKey="Onboarded" fill={STATUS_ONBOARDED} radius={[2, 2, 0, 0]} stackId="a" />
                        <Bar dataKey="In Progress" fill={STATUS_IN_PROGRESS} radius={[0, 0, 0, 0]} stackId="a" />
                        <Bar dataKey="Stuck" fill={STATUS_STUCK} radius={[2, 2, 0, 0]} stackId="a" />
                      </BarChart>
                    </ResponsiveContainer>
                  ) : <p className="text-[13px] text-muted-foreground text-center py-8">No DISCOM data.</p>;
                } else {
                  // Show states (filtered by region if selected)
                  const filteredStates = selectedDonutRegion && regionBreakdown.length > 0
                    ? (regionBreakdown.find(r => r.region === selectedDonutRegion)?.states || stateBreakdown)
                    : stateBreakdown;
                  const barData = filteredStates.map(s => ({
                    label: s.state.length > 8 ? s.state.slice(0, 7) + "…" : s.state,
                    fullName: s.state,
                    Onboarded: s.onboarded, "In Progress": s.inProgress, Stuck: s.stuck,
                  }));
                  return barData.length > 0 ? (
                    <ResponsiveContainer width="100%" height={180}>
                      <BarChart data={barData} margin={{ top: 5, right: 5, bottom: 5, left: 5 }}
                        onClick={(data) => { if (data?.activePayload?.[0]?.payload?.fullName) setSelectedDrillState(data.activePayload[0].payload.fullName); }}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                        <XAxis dataKey="label" tick={{ fontSize: 12, fill: "hsl(var(--muted-foreground))" }} style={{ cursor: "pointer" }} />
                        <YAxis tick={{ fontSize: 12, fill: "hsl(var(--muted-foreground))" }} allowDecimals={false} />
                        <RechartsTooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8, fontSize: 13 }}
                          labelFormatter={(label) => { const match = barData.find(b => b.label === label); return match?.fullName || label; }} />
                        <Bar dataKey="Onboarded" fill={STATUS_ONBOARDED} radius={[2, 2, 0, 0]} stackId="a" style={{ cursor: "pointer" }} />
                        <Bar dataKey="In Progress" fill={STATUS_IN_PROGRESS} radius={[0, 0, 0, 0]} stackId="a" style={{ cursor: "pointer" }} />
                        <Bar dataKey="Stuck" fill={STATUS_STUCK} radius={[2, 2, 0, 0]} stackId="a" style={{ cursor: "pointer" }} />
                      </BarChart>
                    </ResponsiveContainer>
                  ) : <p className="text-[13px] text-muted-foreground text-center py-8">No states found.</p>;
                }
              } else if (salesRole === "regional_head") {
                // Region Head: State donut selected → show DISCOMs within that state
                const targetTickets = selectedDonutRegion
                  ? visibleTickets.filter(t => t.state === selectedDonutRegion)
                  : visibleTickets;
                const discoms = getDiscomBreakdown(targetTickets);
                const barData = discoms.map(d => ({ label: d.discom, Onboarded: d.onboarded, "In Progress": d.inProgress, Stuck: d.stuck }));
                return barData.length > 0 ? (
                  <ResponsiveContainer width="100%" height={180}>
                    <BarChart data={barData} margin={{ top: 5, right: 5, bottom: 5, left: 5 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                      <XAxis dataKey="label" tick={{ fontSize: 12, fill: "hsl(var(--muted-foreground))" }} />
                      <YAxis tick={{ fontSize: 12, fill: "hsl(var(--muted-foreground))" }} allowDecimals={false} />
                      <RechartsTooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8, fontSize: 13 }} />
                      <Bar dataKey="Onboarded" fill={STATUS_ONBOARDED} radius={[2, 2, 0, 0]} stackId="a" />
                      <Bar dataKey="In Progress" fill={STATUS_IN_PROGRESS} radius={[0, 0, 0, 0]} stackId="a" />
                      <Bar dataKey="Stuck" fill={STATUS_STUCK} radius={[2, 2, 0, 0]} stackId="a" />
                    </BarChart>
                  </ResponsiveContainer>
                ) : <p className="text-[13px] text-muted-foreground text-center py-8">No DISCOM data.</p>;
              } else {
                // State Head: DISCOM bar chart (same as donut data but as bars)
                const barData = discomBreakdown.map(d => ({ label: d.discom, Onboarded: d.onboarded, "In Progress": d.inProgress, Stuck: d.stuck }));
                return barData.length > 0 ? (
                  <ResponsiveContainer width="100%" height={180}>
                    <BarChart data={barData} margin={{ top: 5, right: 5, bottom: 5, left: 5 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                      <XAxis dataKey="label" tick={{ fontSize: 12, fill: "hsl(var(--muted-foreground))" }} />
                      <YAxis tick={{ fontSize: 12, fill: "hsl(var(--muted-foreground))" }} allowDecimals={false} />
                      <RechartsTooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8, fontSize: 13 }} />
                      <Bar dataKey="Onboarded" fill={STATUS_ONBOARDED} radius={[2, 2, 0, 0]} stackId="a" />
                      <Bar dataKey="In Progress" fill={STATUS_IN_PROGRESS} radius={[0, 0, 0, 0]} stackId="a" />
                      <Bar dataKey="Stuck" fill={STATUS_STUCK} radius={[2, 2, 0, 0]} stackId="a" />
                    </BarChart>
                  </ResponsiveContainer>
                ) : <p className="text-[13px] text-muted-foreground text-center py-8">No DISCOM data.</p>;
              }
            })()}
          </CardContent>
        </Card>
      </div>

      {/* ── Section 6: Invoice & Billing + Dropped Analysis ── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base font-semibold flex items-center gap-2">
              <FileText className="w-4 h-4 text-secondary" /> Invoice Summary
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {/* Total volume card */}
              <div className="p-2 rounded-md bg-muted/30 text-center">
                <p className="text-[13px] text-muted-foreground">Total Invoice Volume</p>
                <p className="text-lg font-bold tabular-nums text-foreground">₹{(invoiceStats.total / 100000).toFixed(1)}L</p>
              </div>
              {/* Dual Pie Charts */}
              <div className="grid grid-cols-2 gap-2">
                <div className="text-center">
                  <p className="text-[13px] text-muted-foreground font-medium mb-1">By Count</p>
                  <ResponsiveContainer width="100%" height={120}>
                    <PieChart>
                      <Pie data={[
                        { name: "Generated", value: invoiceStats.counts.generated || 1 },
                        { name: "Due", value: invoiceStats.counts.due || 1 },
                        { name: "Overdue", value: invoiceStats.counts.overdue || 1 },
                        { name: "Paid", value: invoiceStats.counts.paid || 1 },
                      ]} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={25} outerRadius={45} paddingAngle={2} strokeWidth={0}>
                        {[INVOICE_COLORS.generated, INVOICE_COLORS.due, INVOICE_COLORS.overdue, INVOICE_COLORS.paid].map((c, i) => <Cell key={i} fill={c} />)}
                      </Pie>
                      <RechartsTooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8, fontSize: 13 }} formatter={(v: number) => [`${v} invoices`]} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="text-center">
                  <p className="text-[13px] text-muted-foreground font-medium mb-1">By Amount</p>
                  <ResponsiveContainer width="100%" height={120}>
                    <PieChart>
                      <Pie data={[
                        { name: "Generated", value: invoiceStats.amounts.generated || 1 },
                        { name: "Due", value: invoiceStats.amounts.due || 1 },
                        { name: "Overdue", value: invoiceStats.amounts.overdue || 1 },
                        { name: "Paid", value: invoiceStats.amounts.paid || 1 },
                      ]} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={25} outerRadius={45} paddingAngle={2} strokeWidth={0}>
                        {[INVOICE_COLORS.generated, INVOICE_COLORS.due, INVOICE_COLORS.overdue, INVOICE_COLORS.paid].map((c, i) => <Cell key={i} fill={c} />)}
                      </Pie>
                      <RechartsTooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8, fontSize: 13 }} formatter={(v: number) => [`₹${(v / 100000).toFixed(1)}L`]} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </div>
              {/* Legend */}
              <div className="flex flex-wrap gap-x-4 gap-y-1 justify-center">
                {[
                  { label: "Generated", count: invoiceStats.counts.generated, amount: invoiceStats.amounts.generated, color: INVOICE_COLORS.generated },
                  { label: "Due", count: invoiceStats.counts.due, amount: invoiceStats.amounts.due, color: INVOICE_COLORS.due },
                  { label: "Overdue", count: invoiceStats.counts.overdue, amount: invoiceStats.amounts.overdue, color: INVOICE_COLORS.overdue },
                  { label: "Paid", count: invoiceStats.counts.paid, amount: invoiceStats.amounts.paid, color: INVOICE_COLORS.paid },
                ].map(item => (
                  <div key={item.label} className="flex items-center gap-1.5">
                    <div className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: item.color }} />
                    <span className="text-[13px] text-muted-foreground">{item.label}</span>
                  </div>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base font-semibold flex items-center gap-2">
              <GitBranch className="w-4 h-4 text-secondary" /> Dropped Customer Analysis
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-4">
              <ResponsiveContainer width="45%" height={160}>
                <PieChart>
                  <Pie data={droppedPieData} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={35} outerRadius={60} paddingAngle={2} strokeWidth={0}>
                    {droppedPieData.map((_, i) => <Cell key={i} fill={DROPPED_COLORS[i % DROPPED_COLORS.length]} />)}
                  </Pie>
                  <RechartsTooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8, fontSize: 13 }} />
                </PieChart>
              </ResponsiveContainer>
              <div className="flex-1 space-y-1.5">
                {droppedPieData.map((d, i) => {
                  const total = droppedPieData.reduce((s, r) => s + r.value, 0);
                  return (
                    <div key={d.name} className="flex items-center gap-2">
                      <div className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: DROPPED_COLORS[i % DROPPED_COLORS.length] }} />
                      <span className="text-[13px] text-muted-foreground flex-1 truncate">{d.name}</span>
                      <span className="text-[13px] font-bold tabular-nums">{d.value}</span>
                      <span className="text-[13px] text-muted-foreground tabular-nums">{total > 0 ? Math.round((d.value / total) * 100) : 0}%</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* ── Section 7: Support Tickets (compact) ── */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base font-semibold flex items-center gap-2">
            <Headphones className="w-4 h-4 text-secondary" /> Open Support Tickets
            <Badge variant="outline" className="text-[13px]">{openSupportCount} open</Badge>
          </CardTitle>
        </CardHeader>
        <CardContent>
          {(() => {
            const allSupport = loadSupportTickets();
            const visible = getVisibleSupportTickets(allSupport, salesRole as SalesRole, employeeId, assignedState, assignedRegion);
            const open = visible.filter(t => t.status !== "resolved" && t.status !== "closed").slice(0, 8);
            if (open.length === 0) return <p className="text-sm text-muted-foreground text-center py-4">No open support tickets ✅</p>;
            return (
              <div className="max-h-[400px] overflow-y-auto overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border bg-muted/30">
                      <th className="text-left px-2 py-2 font-medium text-muted-foreground text-[13px]">Priority</th>
                      <th className="text-left px-2 py-2 font-medium text-muted-foreground text-[13px]">Customer</th>
                      <th className="text-left px-2 py-2 font-medium text-muted-foreground text-[13px]">Subject</th>
                      {isSalesHead && <th className="text-left px-2 py-2 font-medium text-muted-foreground text-[13px]">Region</th>}
                      {isRegionalPlus && <th className="text-left px-2 py-2 font-medium text-muted-foreground text-[13px]">State</th>}
                      <th className="text-left px-2 py-2 font-medium text-muted-foreground text-[13px]">DISCOM</th>
                      <th className="text-left px-2 py-2 font-medium text-muted-foreground text-[13px]">Sales CRM</th>
                      <th className="text-left px-2 py-2 font-medium text-muted-foreground text-[13px]">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {open.map(t => (
                      <tr key={t.id} className="border-b border-border/50 hover:bg-muted/20">
                        <td className="px-2 py-2">
                          <Badge className={cn("text-[9px] px-1.5", t.priority === "high" ? "bg-destructive/15 text-destructive" : "bg-amber-500/15 text-amber-600")}>{t.priority}</Badge>
                        </td>
                        <td className="px-2 py-2 text-[13px] font-medium text-foreground">{t.customerName}</td>
                        <td className="px-2 py-2 text-[13px] text-muted-foreground truncate max-w-[180px]">{t.subject}</td>
                        {isSalesHead && <td className="px-2 py-2 text-[13px] text-muted-foreground">{t.region}</td>}
                        {isRegionalPlus && <td className="px-2 py-2 text-[13px] text-muted-foreground">{t.state}</td>}
                        <td className="px-2 py-2 text-[13px] text-muted-foreground">{t.discom || "—"}</td>
                        <td className="px-2 py-2 text-[13px] text-muted-foreground">{t.assigneeName}</td>
                        <td className="px-2 py-2">
                          <Badge className={cn("text-[9px] px-1.5", t.status === "open" ? "bg-blue-500/15 text-blue-600" : t.status === "in_progress" ? "bg-amber-500/15 text-amber-600" : "bg-orange-500/15 text-orange-600")}>
                            {SUPPORT_STATUS_LABELS[t.status]}
                          </Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            );
          })()}
        </CardContent>
      </Card>

      {/* ── Section 8: Hierarchical Table (Sales Head) ── */}
      {isSalesHead && regionBreakdown.length > 0 && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base font-semibold flex items-center gap-2">
              <Globe className="w-4 h-4 text-secondary" /> Hierarchical Performance — Region → State
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="max-h-[400px] overflow-y-auto overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border bg-muted/30">
                    <th className="text-left px-3 py-2.5 font-medium text-muted-foreground w-8"></th>
                    <th className="text-left px-3 py-2.5 font-medium text-muted-foreground">Region / State</th>
                    <th className="text-center px-3 py-2.5 font-medium text-muted-foreground">Total</th>
                    <th className="text-center px-3 py-2.5 font-medium text-muted-foreground">Onboarded</th>
                    <th className="text-center px-3 py-2.5 font-medium text-muted-foreground">In Progress</th>
                    <th className="text-center px-3 py-2.5 font-medium text-muted-foreground">Stuck</th>
                    <th className="text-center px-3 py-2.5 font-medium text-muted-foreground">Load (MW)</th>
                    <th className="text-center px-3 py-2.5 font-medium text-muted-foreground">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {regionBreakdown.map(r => (
                    <React.Fragment key={r.region}>
                      <tr className="border-b border-border/50 hover:bg-muted/20 cursor-pointer font-medium" onClick={() => toggleRegion(r.region)}>
                        <td className="px-3 py-2.5">{expandedRegions[r.region] ? <ChevronDown className="w-3.5 h-3.5 text-muted-foreground" /> : <ChevronRight className="w-3.5 h-3.5 text-muted-foreground" />}</td>
                        <td className="px-3 py-2.5 text-foreground font-semibold">{r.region}</td>
                        <td className="text-center px-3 py-2.5 tabular-nums">{r.total}</td>
                        <td className="text-center px-3 py-2.5 tabular-nums text-emerald-600 font-medium">{r.onboarded}</td>
                        <td className="text-center px-3 py-2.5 tabular-nums">{r.inProgress}</td>
                        <td className="text-center px-3 py-2.5 tabular-nums">{r.stuck > 0 ? <span className="text-destructive font-bold">{r.stuck}</span> : "0"}</td>
                        <td className="text-center px-3 py-2.5 tabular-nums font-medium">{r.totalLoadMW}</td>
                        <td className="text-center px-3 py-2.5"><Badge className={cn("text-[13px]", r.status === "Good" ? "bg-emerald-500/15 text-emerald-600" : r.status === "Warning" ? "bg-amber-500/15 text-amber-600" : "bg-destructive/15 text-destructive")}>{r.status}</Badge></td>
                      </tr>
                      {expandedRegions[r.region] && r.states.map(s => (
                        <tr key={`${r.region}-${s.state}`} className="border-b border-border/30 bg-muted/10">
                          <td className="px-3 py-2"></td>
                          <td className="px-3 py-2 text-[13px] text-muted-foreground pl-8">↳ {s.state}</td>
                          <td className="text-center px-3 py-2 text-[13px] tabular-nums">{s.total}</td>
                          <td className="text-center px-3 py-2 text-[13px] tabular-nums text-emerald-600">{s.onboarded}</td>
                          <td className="text-center px-3 py-2 text-[13px] tabular-nums">{s.inProgress}</td>
                          <td className="text-center px-3 py-2 text-[13px] tabular-nums">{s.stuck > 0 ? <span className="text-destructive font-bold">{s.stuck}</span> : "0"}</td>
                          <td className="text-center px-3 py-2 text-[13px] tabular-nums">{s.totalLoadMW}</td>
                          <td className="text-center px-3 py-2"><Badge className={cn("text-[9px]", s.status === "Good" ? "bg-emerald-500/15 text-emerald-600" : s.status === "Warning" ? "bg-amber-500/15 text-amber-600" : "bg-destructive/15 text-destructive")}>{s.status}</Badge></td>
                        </tr>
                      ))}
                    </React.Fragment>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}

      {/* ── Section 9: Top vs Bottom Performers (Sales Head) ── */}
      {isSalesHead && topBottom && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Card className="border-emerald-500/30">
            <CardHeader className="pb-2">
              <CardTitle className="text-base font-semibold flex items-center gap-2 text-emerald-600"><Crown className="w-4 h-4" /> Top Performers</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {topBottom.top.map((p, i) => (
                <div key={i} className="flex items-center justify-between p-2 rounded-md bg-emerald-500/10">
                  <div className="flex items-center gap-2"><Badge variant="outline" className="text-[9px] capitalize">{p.level}</Badge><span className="text-[13px] font-medium text-foreground">{p.name}</span></div>
                  <span className="text-[13px] text-emerald-600 font-semibold">{p.metric}</span>
                </div>
              ))}
            </CardContent>
          </Card>
          <Card className="border-destructive/30">
            <CardHeader className="pb-2">
              <CardTitle className="text-base font-semibold flex items-center gap-2 text-destructive"><AlertTriangle className="w-4 h-4" /> Problem Areas</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {topBottom.bottom.length === 0 ? <p className="text-[13px] text-muted-foreground text-center py-4">No problem areas 🎉</p> : topBottom.bottom.map((p, i) => (
                <div key={i} className="flex items-center justify-between p-2 rounded-md bg-destructive/10">
                  <div className="flex items-center gap-2"><Badge variant="outline" className="text-[9px] capitalize">{p.level}</Badge><span className="text-[13px] font-medium text-foreground">{p.name}</span></div>
                  <span className="text-[13px] text-destructive font-semibold">{p.metric}</span>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      )}

      {/* ── Section 10: Portfolio Trading (valid entries only) ── */}
      {validPortfolioTrades.length > 0 && (
        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <CardTitle className="text-base font-semibold flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-secondary" /> Customer Portfolio
              </CardTitle>
              <div className="flex items-center gap-1.5 flex-wrap">
                {isSalesHead && (
                  <Select value={portfolioRegionFilter} onValueChange={setPortfolioRegionFilter}>
                    <SelectTrigger className="h-7 text-sm w-[110px]"><SelectValue placeholder="Region" /></SelectTrigger>
                    <SelectContent>{[{ value: "all", label: "All Regions" }, ...portfolioRegions.map(r => ({ value: r, label: r }))].map(o => <SelectItem key={o.value} value={o.value} className="text-[13px]">{o.label}</SelectItem>)}</SelectContent>
                  </Select>
                )}
                {isRegionalPlus && (
                  <Select value={portfolioStateFilter} onValueChange={setPortfolioStateFilter}>
                    <SelectTrigger className="h-7 text-sm w-[120px]"><SelectValue placeholder="State" /></SelectTrigger>
                    <SelectContent>{[{ value: "all", label: "All States" }, ...portfolioStates.map(s => ({ value: s, label: s }))].map(o => <SelectItem key={o.value} value={o.value} className="text-[13px]">{o.label}</SelectItem>)}</SelectContent>
                  </Select>
                )}
                <Select value={portfolioDiscomFilter} onValueChange={setPortfolioDiscomFilter}>
                  <SelectTrigger className="h-7 text-sm w-[110px]"><SelectValue placeholder="DISCOM" /></SelectTrigger>
                  <SelectContent>{[{ value: "all", label: "All DISCOMs" }, ...portfolioDiscoms.map(d => ({ value: d, label: d }))].map(o => <SelectItem key={o.value} value={o.value} className="text-[13px]">{o.label}</SelectItem>)}</SelectContent>
                </Select>
                <Select value={portfolioCrmFilter} onValueChange={setPortfolioCrmFilter}>
                  <SelectTrigger className="h-7 text-sm w-[120px]"><SelectValue placeholder="Sales CRM" /></SelectTrigger>
                  <SelectContent>{[{ value: "all", label: "All CRMs" }, ...portfolioCrms.map(c => ({ value: c, label: c }))].map(o => <SelectItem key={o.value} value={o.value} className="text-[13px]">{o.label}</SelectItem>)}</SelectContent>
                </Select>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="max-h-[400px] overflow-y-auto overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border bg-muted/30">
                    <th className="text-left px-3 py-2.5 font-medium text-muted-foreground">Customer Name</th>
                    {isSalesHead && <th className="text-left px-3 py-2.5 font-medium text-muted-foreground">Region</th>}
                    {isRegionalPlus && <th className="text-left px-3 py-2.5 font-medium text-muted-foreground">State</th>}
                    <th className="text-left px-3 py-2.5 font-medium text-muted-foreground">DISCOM</th>
                    <th className="text-left px-3 py-2.5 font-medium text-muted-foreground">Sales CRM</th>
                    <th className="text-right px-3 py-2.5 font-medium text-muted-foreground">Daily Vol.</th>
                    <th className="text-right px-3 py-2.5 font-medium text-muted-foreground">Monthly Vol.</th>
                    <th className="text-right px-3 py-2.5 font-medium text-muted-foreground">Savings (₹L)</th>
                    <th className="text-left px-3 py-2.5 font-medium text-muted-foreground">Market</th>
                  </tr>
                </thead>
                <tbody>
                  {validPortfolioTrades.map(entry => (
                    <tr key={entry.customerId} className="border-b border-border/50 hover:bg-muted/20 transition-colors cursor-pointer" onClick={() => navigate(`/employee/sales/customer/${entry.customerId}`, { state: { from: "/employee/sales" } })}>
                      <td className="px-3 py-2.5 font-medium text-foreground">{entry.customerName}</td>
                      {isSalesHead && <td className="px-3 py-2.5 text-[13px] text-muted-foreground">{entry.region}</td>}
                      {isRegionalPlus && <td className="px-3 py-2.5 text-[13px] text-muted-foreground">{entry.state}</td>}
                      <td className="px-3 py-2.5 text-[13px] text-muted-foreground">{entry.discom}</td>
                      <td className="px-3 py-2.5 text-[13px] text-muted-foreground">{entry.assigneeName}</td>
                      <td className="px-3 py-2.5 text-right tabular-nums">{entry.dailyVolumeMWh || "—"}</td>
                      <td className="px-3 py-2.5 text-right tabular-nums">{entry.monthlyVolumeMWh || "—"}</td>
                      <td className="px-3 py-2.5 text-right tabular-nums font-semibold text-emerald-600">{entry.totalSavingsLakh || "—"}</td>
                      <td className="px-3 py-2.5"><Badge variant="outline" className="text-[13px]">{entry.marketType}</Badge></td>
                    </tr>
                  ))}
                  {validPortfolioTrades.length === 0 && (
                    <tr><td colSpan={9} className="text-center text-sm text-muted-foreground py-6">No customers match the selected filters.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}

      {/* ── Section 11: Recent Activity ── */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base font-semibold flex items-center gap-2">
            <MessageSquare className="w-4 h-4 text-secondary" /> Recent Activity
          </CardTitle>
        </CardHeader>
        <CardContent>
          {(() => {
            const recentNotes = visibleTickets
              .flatMap(t => t.actionNotes.map(n => ({ ...n, customerName: t.customerName, ticketId: t.id })))
              .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
              .slice(0, 8);
            if (recentNotes.length === 0) return <p className="text-sm text-muted-foreground text-center py-4">No recent activity.</p>;
            return (
              <div className="space-y-2 max-h-[400px] overflow-y-auto">
                {recentNotes.map((note, i) => (
                  <div key={i} className="flex items-start gap-3 p-2.5 rounded-lg bg-muted/20 border border-border/40">
                    {note.toStage && note.fromStage && note.toStage !== note.fromStage ? <ArrowRight className="w-4 h-4 text-secondary shrink-0 mt-0.5" /> : <MessageSquare className="w-4 h-4 text-muted-foreground shrink-0 mt-0.5" />}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-[13px] font-medium text-foreground">{note.customerName}</span>
                        {note.toStage && note.fromStage && note.toStage !== note.fromStage && <Badge variant="outline" className="text-[13px]">→ {note.toStage}</Badge>}
                      </div>
                      <p className="text-[13px] text-muted-foreground mt-0.5 line-clamp-1">{note.note}</p>
                      <span className="text-[13px] text-muted-foreground/70">{note.employeeName} · {formatDistanceToNow(new Date(note.timestamp), { addSuffix: true })}</span>
                    </div>
                  </div>
                ))}
              </div>
            );
          })()}
        </CardContent>
      </Card>

      {/* Modals */}
      <TaskResolutionModal ticket={resolutionTicket} open={!!resolutionTicket} onClose={() => setResolutionTicket(null)} onUpdated={handleTicketsUpdated} />
      <SupportTicketDetailDialog ticket={supportDetailTicket} open={!!supportDetailTicket} onClose={() => setSupportDetailTicket(null)} onAddRemark={handleAddSupportRemark} onStatusChange={(ticketId, newStatus, remark) => handleSupportStatusChange(ticketId, newStatus as SupportTicketStatus, remark)} />
      
      {/* Reassignment Modal */}
      {reassignModalOpen && (
        <Dialog open={reassignModalOpen} onOpenChange={setReassignModalOpen}>
          <DialogContent className="max-w-md">
            <DialogHeader><DialogTitle className="text-base">Reassign Ticket</DialogTitle></DialogHeader>
            <div className="space-y-3">
              <div>
                <Label className="text-[13px]">Assign To</Label>
                <Select value={reassignTarget} onValueChange={setReassignTarget}>
                  <SelectTrigger className="h-9 text-sm"><SelectValue placeholder="Select CRM" /></SelectTrigger>
                  <SelectContent>
                    {visibleEmployees.filter(e => e.salesRole === "sales_crm" && e.available).map(e => (
                      <SelectItem key={e.id} value={e.id}>{e.name} ({e.assignedState})</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-[13px]">Reason</Label>
                <Select value={reassignReason} onValueChange={setReassignReason}>
                  <SelectTrigger className="h-9 text-sm"><SelectValue placeholder="Select reason" /></SelectTrigger>
                  <SelectContent>
                    {REASSIGNMENT_REASONS.map(r => <SelectItem key={r} value={r}>{r}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <Button className="w-full" onClick={handleReassign} disabled={!reassignTarget || !reassignReason}>Confirm Reassignment</Button>
            </div>
          </DialogContent>
        </Dialog>
      )}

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
        customerName={rbacTickets.find(t => t.id === reassignTicketId)?.customerName || ""}
        onConfirm={handleReassignConfirmed}
      />
    </div>
  );
};

export default SalesOperationalDashboard;
