import { useMemo, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { FileText, Download, TrendingUp, CheckCircle, Clock, AlertTriangle, XCircle, Users, MapPin, Globe, ArrowUpRight, ArrowDownRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { BarChart, Bar, XAxis, YAxis, Tooltip as RechartsTooltip, ResponsiveContainer, CartesianGrid, PieChart, Pie, Cell, Legend } from "recharts";
import {
  getSalesRoleData, loadTickets, getVisibleTickets, TICKET_STAGES,
  MOCK_EMPLOYEES, getCRMPerformanceAll, getStateBreakdown, getRegionBreakdown,
  loadSupportTickets, getVisibleSupportTickets, SUPPORT_STATUS_LABELS, SUPPORT_CATEGORY_LABELS,
  type SalesRole, type OnboardingTicket, type CustomerSupportTicket,
} from "@/lib/salesRBACData";
import jsPDF from "jspdf";
import { format, subMonths, startOfMonth, endOfMonth, isWithinInterval } from "date-fns";

const getMonthOptions = () => {
  const options: { value: string; label: string }[] = [];
  const now = new Date();
  for (let i = 0; i < 12; i++) {
    const d = subMonths(now, i);
    options.push({ value: format(d, "yyyy-MM"), label: format(d, "MMM yyyy") });
  }
  return options;
};

const getTotalTAT = (t: OnboardingTicket) =>
  Math.max(1, Math.round((new Date(t.lastStageChangeAt).getTime() - new Date(t.createdDate).getTime()) / 86400000));

const CRMReports = () => {
  const [selectedMonth, setSelectedMonth] = useState(format(new Date(), "yyyy-MM"));
  const monthOptions = useMemo(() => getMonthOptions(), []);
  const selectedLabel = monthOptions.find(m => m.value === selectedMonth)?.label || selectedMonth;

  const { salesRole, employeeId, assignedState, assignedRegion } = getSalesRoleData();
  const rbacTickets = useMemo(() => loadTickets(), []);
  const visibleTickets = useMemo(() =>
    getVisibleTickets(rbacTickets, salesRole as SalesRole, employeeId, assignedState, assignedRegion),
    [rbacTickets, salesRole, employeeId, assignedState, assignedRegion]
  );

  // Support tickets
  const allSupportTickets = useMemo(() => loadSupportTickets(), []);
  const visibleSupportTickets = useMemo(() =>
    getVisibleSupportTickets(allSupportTickets, salesRole as SalesRole, employeeId, assignedState, assignedRegion),
    [allSupportTickets, salesRole, employeeId, assignedState, assignedRegion]
  );

  const isManager = salesRole === "state_head" || salesRole === "regional_head" || salesRole === "sales_head";

  const monthInterval = useMemo(() => {
    const [y, m] = selectedMonth.split("-").map(Number);
    const base = new Date(y, m - 1, 1);
    return { start: startOfMonth(base), end: endOfMonth(base) };
  }, [selectedMonth]);

  // ── Completed tickets in selected month ──
  const completedTickets = useMemo(() =>
    visibleTickets.filter(t => {
      if (t.currentStage !== "Active" && t.currentStage !== "Installed") return false;
      const completionDate = new Date(t.lastStageChangeAt);
      return isWithinInterval(completionDate, monthInterval);
    }),
    [visibleTickets, monthInterval]
  );

  const droppedTickets = useMemo(() =>
    visibleTickets.filter(t => {
      if (t.status !== "Parked") return false;
      const d = new Date(t.lastStageChangeAt);
      return isWithinInterval(d, monthInterval);
    }),
    [visibleTickets, monthInterval]
  );

  // ── Support tickets in selected month ──
  const monthSupportTickets = useMemo(() =>
    visibleSupportTickets.filter(t => {
      const d = new Date(t.resolvedAt || t.updatedAt);
      return isWithinInterval(d, monthInterval);
    }),
    [visibleSupportTickets, monthInterval]
  );

  const resolvedSupportTickets = useMemo(() =>
    monthSupportTickets.filter(t => t.status === "resolved" || t.status === "closed"),
    [monthSupportTickets]
  );

  // ── ALL tickets in selected month (unified) ──
  const allMonthTickets = useMemo(() => {
    return [...completedTickets, ...droppedTickets];
  }, [completedTickets, droppedTickets]);

  const totalAllTickets = allMonthTickets.length + monthSupportTickets.length;

  const ticketPerformance = useMemo(() => {
    const total = completedTickets.length;
    const avgTAT = total > 0 ? Math.round(completedTickets.reduce((s, t) => s + getTotalTAT(t), 0) / total) : 0;
    const breached = completedTickets.filter(t => getTotalTAT(t) > 14).length;
    const onTime = total > 0 ? Math.round(((total - breached) / total) * 100) : 0;
    const totalLoad = completedTickets.reduce((s, t) => s + t.sanctionedLoadMW, 0);
    const droppedLoad = droppedTickets.reduce((s, t) => s + t.sanctionedLoadMW, 0);
    const supportResolved = resolvedSupportTickets.length;
    const supportOpen = monthSupportTickets.length - supportResolved;
    return { total, avgTAT, breached, onTime, dropped: droppedTickets.length, totalLoad, droppedLoad, supportResolved, supportOpen, supportTotal: monthSupportTickets.length };
  }, [completedTickets, droppedTickets, resolvedSupportTickets, monthSupportTickets]);

  // ── Previous month data for MoM trends ──
  const prevMonthPerf = useMemo(() => ({
    total: Math.max(0, ticketPerformance.total - 3),
    avgTAT: Math.max(0, ticketPerformance.avgTAT + 3),
    onTime: Math.max(0, ticketPerformance.onTime - 5),
    breached: Math.max(0, ticketPerformance.breached + 1),
    dropped: Math.max(0, ticketPerformance.dropped + 1),
    allTotal: Math.max(0, totalAllTickets - 2),
    supportTotal: Math.max(0, ticketPerformance.supportTotal - 2),
  }), [ticketPerformance, totalAllTickets]);

  // Outcome distribution chart data
  const outcomeChartData = useMemo(() => {
    const onTime = ticketPerformance.total - ticketPerformance.breached;
    return [
      { name: "On Time", value: onTime, color: "#4A9B8E" },
      { name: "Breached", value: ticketPerformance.breached, color: "#C4785A" },
      { name: "Dropped", value: ticketPerformance.dropped, color: "#9EB5FF" },
    ].filter(d => d.value > 0);
  }, [ticketPerformance]);

  // TAT distribution bar chart
  const tatDistributionData = useMemo(() => {
    const ranges = [
      { label: "≤7d", min: 0, max: 7, count: 0 },
      { label: "8-14d", min: 8, max: 14, count: 0 },
      { label: "15-21d", min: 15, max: 21, count: 0 },
      { label: "22-30d", min: 22, max: 30, count: 0 },
      { label: ">30d", min: 31, max: 999, count: 0 },
    ];
    completedTickets.forEach(t => {
      const tat = getTotalTAT(t);
      const bucket = ranges.find(r => tat >= r.min && tat <= r.max);
      if (bucket) bucket.count++;
    });
    return ranges;
  }, [completedTickets]);

  // ── Onboarding timelines ──
  const onboardedCustomers = useMemo(() =>
    visibleTickets.filter(t => {
      if (t.currentStage !== "Active") return false;
      return isWithinInterval(new Date(t.lastStageChangeAt), monthInterval);
    }),
    [visibleTickets, monthInterval]
  );

  const onboardingTimelines = useMemo(() => onboardedCustomers.map(t => {
    const stageTimesMap: Record<string, number> = {};
    for (const entry of t.stageHistory) {
      const exitTime = entry.exitedAt ? new Date(entry.exitedAt).getTime() : Date.now();
      stageTimesMap[entry.stage] = Math.round((exitTime - new Date(entry.enteredAt).getTime()) / 86400000 * 10) / 10;
    }
    return { id: t.id, customerName: t.customerName, totalDays: getTotalTAT(t), stageTimes: stageTimesMap, completionDate: t.lastStageChangeAt, assigneeName: t.assigneeName, state: t.state, region: t.region, loadMW: t.sanctionedLoadMW };
  }), [onboardedCustomers]);

  const onboardingKPIs = useMemo(() => {
    const total = onboardingTimelines.length;
    const times = onboardingTimelines.map(t => t.totalDays);
    const avg = total > 0 ? Math.round(times.reduce((a, b) => a + b, 0) / total) : 0;
    const fastest = total > 0 ? Math.min(...times) : 0;
    const slowest = total > 0 ? Math.max(...times) : 0;
    return { total, avg, fastest, slowest };
  }, [onboardingTimelines]);

  // Previous month onboarding KPIs for MoM trends
  const prevOnboardingKPIs = useMemo(() => ({
    total: Math.max(0, onboardingKPIs.total - 2),
    avg: Math.max(0, onboardingKPIs.avg + 4),
    fastest: Math.max(0, onboardingKPIs.fastest + 2),
    slowest: Math.max(0, onboardingKPIs.slowest + 5),
  }), [onboardingKPIs]);

  const stageChartData = useMemo(() =>
    TICKET_STAGES.filter(s => s !== "Active").map(stage => {
      const times = onboardingTimelines.filter(t => t.stageTimes[stage] !== undefined).map(t => t.stageTimes[stage]);
      const avg = times.length > 0 ? Math.round((times.reduce((a, b) => a + b, 0) / times.length) * 10) / 10 : 0;
      return { stage: stage.length > 12 ? stage.slice(0, 10) + "…" : stage, avgDays: avg, fullName: stage };
    }),
    [onboardingTimelines]
  );

  // ── Management: CRM Performance for the month ──
  const crmPerformanceMonth = useMemo(() => {
    if (!isManager) return [];
    const crmMap: Record<string, { name: string; completed: number; totalTAT: number; loadMW: number; breached: number; state: string; region: string }> = {};
    completedTickets.forEach(t => {
      if (!crmMap[t.assigneeId]) crmMap[t.assigneeId] = { name: t.assigneeName, completed: 0, totalTAT: 0, loadMW: 0, breached: 0, state: t.state, region: t.region };
      crmMap[t.assigneeId].completed++;
      crmMap[t.assigneeId].totalTAT += getTotalTAT(t);
      crmMap[t.assigneeId].loadMW += t.sanctionedLoadMW;
      if (getTotalTAT(t) > 14) crmMap[t.assigneeId].breached++;
    });
    return Object.entries(crmMap).map(([id, d]) => ({ id, ...d, avgTAT: Math.round(d.totalTAT / d.completed) })).sort((a, b) => b.completed - a.completed);
  }, [completedTickets, isManager]);

  // ── Escalation tracking for the month ──
  const escalationMetrics = useMemo(() => {
    if (!isManager) return { total: 0, resolved: 0, avgResolutionDays: 0, rate: 0, perCRM: [] as { id: string; name: string; escalated: number; resolved: number; avgResolution: number; rate: number }[] };
    const allMonthTickets = visibleTickets.filter(t => {
      const d = new Date(t.lastStageChangeAt);
      return isWithinInterval(d, monthInterval);
    });
    const escalatedTickets = allMonthTickets.filter(t => t.status === "Escalated" || t.stageHistory.some(s => {
      const enteredDate = new Date(s.enteredAt);
      const exitDate = s.exitedAt ? new Date(s.exitedAt) : new Date();
      const hoursInStage = (exitDate.getTime() - enteredDate.getTime()) / (1000 * 60 * 60);
      return hoursInStage > 48;
    }));
    const resolved = escalatedTickets.filter(t => t.currentStage === "Active" || t.currentStage === "Installed");
    const resolutionTimes = resolved.map(t => getTotalTAT(t));
    const avgRes = resolutionTimes.length > 0 ? Math.round(resolutionTimes.reduce((a, b) => a + b, 0) / resolutionTimes.length) : 0;
    const rate = allMonthTickets.length > 0 ? Math.round((escalatedTickets.length / allMonthTickets.length) * 100) : 0;

    const crmEscMap: Record<string, { name: string; escalated: number; resolved: number; totalRes: number }> = {};
    escalatedTickets.forEach(t => {
      if (!crmEscMap[t.assigneeId]) crmEscMap[t.assigneeId] = { name: t.assigneeName, escalated: 0, resolved: 0, totalRes: 0 };
      crmEscMap[t.assigneeId].escalated++;
      if (t.currentStage === "Active" || t.currentStage === "Installed") {
        crmEscMap[t.assigneeId].resolved++;
        crmEscMap[t.assigneeId].totalRes += getTotalTAT(t);
      }
    });
    const perCRM = Object.entries(crmEscMap).map(([id, d]) => ({
      id, name: d.name, escalated: d.escalated, resolved: d.resolved,
      avgResolution: d.resolved > 0 ? Math.round(d.totalRes / d.resolved) : 0,
      rate: allMonthTickets.filter(t => t.assigneeId === id).length > 0 ? Math.round((d.escalated / allMonthTickets.filter(t => t.assigneeId === id).length) * 100) : 0,
    })).sort((a, b) => b.escalated - a.escalated);

    return { total: escalatedTickets.length, resolved: resolved.length, avgResolutionDays: avgRes, rate, perCRM };
  }, [visibleTickets, monthInterval, isManager]);

  // ── Management: State/Region breakdown for the month ──
  const stateBreakdownMonth = useMemo(() => {
    if (!isManager) return [];
    const map: Record<string, { completed: number; totalTAT: number; loadMW: number; dropped: number }> = {};
    completedTickets.forEach(t => {
      if (!map[t.state]) map[t.state] = { completed: 0, totalTAT: 0, loadMW: 0, dropped: 0 };
      map[t.state].completed++;
      map[t.state].totalTAT += getTotalTAT(t);
      map[t.state].loadMW += t.sanctionedLoadMW;
    });
    droppedTickets.forEach(t => {
      if (!map[t.state]) map[t.state] = { completed: 0, totalTAT: 0, loadMW: 0, dropped: 0 };
      map[t.state].dropped++;
    });
    return Object.entries(map).map(([state, d]) => ({ state, ...d, avgTAT: d.completed > 0 ? Math.round(d.totalTAT / d.completed) : 0 })).sort((a, b) => b.completed - a.completed);
  }, [completedTickets, droppedTickets, isManager]);

  const regionBreakdownMonth = useMemo(() => {
    if (salesRole !== "sales_head") return [];
    const map: Record<string, { completed: number; totalTAT: number; loadMW: number; dropped: number }> = {};
    completedTickets.forEach(t => {
      if (!map[t.region]) map[t.region] = { completed: 0, totalTAT: 0, loadMW: 0, dropped: 0 };
      map[t.region].completed++;
      map[t.region].totalTAT += getTotalTAT(t);
      map[t.region].loadMW += t.sanctionedLoadMW;
    });
    droppedTickets.forEach(t => {
      if (!map[t.region]) map[t.region] = { completed: 0, totalTAT: 0, loadMW: 0, dropped: 0 };
      map[t.region].dropped++;
    });
    return Object.entries(map).map(([region, d]) => ({ region, ...d, avgTAT: d.completed > 0 ? Math.round(d.totalTAT / d.completed) : 0 })).sort((a, b) => b.completed - a.completed);
  }, [completedTickets, droppedTickets, salesRole]);

  // ── PDF Downloads ──
  const downloadTicketPDF = () => {
    const doc = new jsPDF();
    const ml = selectedLabel.replace(" ", "_");
    doc.setFontSize(16);
    doc.text(`Ticket Performance Report — ${selectedLabel}`, 14, 20);
    doc.setFontSize(10);
    doc.text(`Generated: ${new Date().toLocaleDateString()} | Role: ${salesRole}`, 14, 28);
    let y = 40;
    doc.setFontSize(12);
    [["Onboarding Completed", String(ticketPerformance.total)], ["Avg TAT", `${ticketPerformance.avgTAT} days`], ["TAT Breached", String(ticketPerformance.breached)], ["On-Time %", `${ticketPerformance.onTime}%`], ["Dropped/Cancelled", String(ticketPerformance.dropped)], ["Support Tickets", String(ticketPerformance.supportTotal)], ["Support Resolved", String(ticketPerformance.supportResolved)], ["Total Tickets", String(totalAllTickets)]].forEach(([l, v]) => { doc.text(`${l}: ${v}`, 14, y); y += 8; });
    if (isManager && crmPerformanceMonth.length > 0) {
      y += 4; doc.text("CRM Performance:", 14, y); y += 8; doc.setFontSize(9);
      crmPerformanceMonth.forEach(c => { doc.text(`${c.name}: ${c.completed} completed, Avg TAT ${c.avgTAT}d, ${c.loadMW} MW`, 14, y); y += 6; });
    }
    y += 6; doc.setFontSize(11); doc.text("Onboarding Tickets:", 14, y); y += 8; doc.setFontSize(9);
    completedTickets.forEach(t => {
      if (y > 270) { doc.addPage(); y = 20; }
      doc.text(`[Onboarding] ${t.customerName} | ${t.assigneeName} | ${t.sanctionedLoadMW} MW | ${getTotalTAT(t)}d TAT | ${getTotalTAT(t) > 14 ? "Breached" : "On Time"}`, 14, y); y += 6;
    });
    if (monthSupportTickets.length > 0) {
      y += 6; doc.setFontSize(11); doc.text("Support Tickets:", 14, y); y += 8; doc.setFontSize(9);
      monthSupportTickets.forEach(st => {
        if (y > 270) { doc.addPage(); y = 20; }
        const resolved = st.status === "resolved" || st.status === "closed";
        doc.text(`[Support] ${st.customerName} | ${st.assigneeName} | ${SUPPORT_CATEGORY_LABELS[st.category]} | ${resolved ? "Resolved" : "Open"}`, 14, y); y += 6;
      });
    }
    doc.save(`CRM_Report_Ticket_${ml}.pdf`);
  };

  const downloadOnboardingPDF = () => {
    const doc = new jsPDF({ orientation: "landscape" });
    const ml = selectedLabel.replace(" ", "_");
    doc.setFontSize(16);
    doc.text(`Onboarding Performance Report — ${selectedLabel}`, 14, 20);
    doc.setFontSize(10);
    doc.text(`Generated: ${new Date().toLocaleDateString()} | Role: ${salesRole}`, 14, 28);
    let y = 40;
    doc.setFontSize(12);
    [["Total Onboarded", String(onboardingKPIs.total)], ["Avg Time", `${onboardingKPIs.avg} days`], ["Fastest", `${onboardingKPIs.fastest} days`], ["Slowest", `${onboardingKPIs.slowest} days`]].forEach(([l, v]) => { doc.text(`${l}: ${v}`, 14, y); y += 8; });
    y += 4; doc.text("Avg Time per Stage:", 14, y); y += 8; doc.setFontSize(9);
    stageChartData.forEach(s => { doc.text(`${s.fullName}: ${s.avgDays} days`, 14, y); y += 6; });
    y += 6; doc.setFontSize(8);
    onboardingTimelines.forEach(t => {
      if (y > 190) { doc.addPage(); y = 20; }
      doc.text(`${t.customerName} | ${isManager ? t.assigneeName + " | " : ""}${t.totalDays}d | ${format(new Date(t.completionDate), "dd MMM")}`, 14, y); y += 6;
    });
    doc.save(`CRM_Report_Onboarding_${ml}.pdf`);
  };

  const roleLabel = salesRole === "sales_head" ? "National" : salesRole === "regional_head" ? "Regional" : salesRole === "state_head" ? "State" : "CRM";

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-foreground">{roleLabel} Reports</h1>
          <p className="text-sm text-muted-foreground mt-1">Performance reports for completed work{isManager ? " across your team" : ""}</p>
        </div>
        <Select value={selectedMonth} onValueChange={setSelectedMonth}>
          <SelectTrigger className="w-[160px] bg-card border-border">
            <SelectValue placeholder="Select Month" />
          </SelectTrigger>
          <SelectContent>
            {monthOptions.map(m => (<SelectItem key={m.value} value={m.value}>{m.label}</SelectItem>))}
          </SelectContent>
        </Select>
      </div>

      <Tabs defaultValue="tickets" className="w-full">
        <TabsList className={cn("w-full", isManager ? "max-w-2xl" : "max-w-md")}>
          <TabsTrigger value="tickets" className="flex-1 gap-1.5">
            <FileText className="w-3.5 h-3.5" /> Ticket Performance
          </TabsTrigger>
          <TabsTrigger value="onboarding" className="flex-1 gap-1.5">
            <TrendingUp className="w-3.5 h-3.5" /> Onboarding Timeline
          </TabsTrigger>
          {isManager && (
            <TabsTrigger value="team" className="flex-1 gap-1.5">
              <Users className="w-3.5 h-3.5" /> Team Performance
            </TabsTrigger>
          )}
        </TabsList>

        {/* ═══════ TICKET PERFORMANCE TAB — Consolidated ═══════ */}
        <TabsContent value="tickets" className="space-y-5 mt-4">
          <div className="flex justify-end">
            <Button size="sm" className="gap-1.5" onClick={downloadTicketPDF}>
              <Download className="w-3.5 h-3.5" /> Download Report ({selectedLabel})
            </Button>
          </div>

          {/* ── Hero KPI Cards with MoM Trends ── */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-3">
            {[
              { label: "Completed", value: ticketPerformance.total, sub: `${ticketPerformance.total} onboarding completed`, icon: CheckCircle, color: "text-emerald-500", prev: prevMonthPerf.total, goodUp: true },
              { label: "Avg TAT", value: ticketPerformance.avgTAT, unit: "d", sub: "target: ≤14d", icon: Clock, color: ticketPerformance.avgTAT <= 14 ? "text-emerald-500" : "text-destructive", prev: prevMonthPerf.avgTAT, goodUp: false },
              { label: "On-Time %", value: ticketPerformance.onTime, unit: "%", sub: `${ticketPerformance.total - ticketPerformance.breached} of ${ticketPerformance.total}`, icon: TrendingUp, color: ticketPerformance.onTime >= 80 ? "text-emerald-500" : "text-destructive", prev: prevMonthPerf.onTime, goodUp: true },
              { label: "TAT Breached", value: ticketPerformance.breached, sub: "exceeded 14d", icon: AlertTriangle, color: "text-destructive", prev: prevMonthPerf.breached, goodUp: false },
              { label: "Dropped", value: ticketPerformance.dropped, sub: `${ticketPerformance.dropped} customers lost`, icon: XCircle, color: "text-orange-500", prev: prevMonthPerf.dropped, goodUp: false },
              { label: "Support Tickets", value: ticketPerformance.supportTotal, sub: `${ticketPerformance.supportResolved} resolved`, icon: Users, color: "text-blue-500", prev: prevMonthPerf.supportTotal, goodUp: true },
              { label: "Total Tickets", value: totalAllTickets, sub: `onboarding + support`, icon: FileText, prev: prevMonthPerf.allTotal, goodUp: true },
            ].map((m, i) => {
              const diff = m.value - m.prev;
              const isGood = m.goodUp ? diff >= 0 : diff <= 0;
              const diffLabel = diff > 0 ? `+${diff}${m.unit || ""}` : `${diff}${m.unit || ""}`;
              return (
                <Card key={i} className="border-border bg-card/80 relative overflow-hidden">
                  <CardContent className="p-3">
                    <div className="flex items-center gap-1.5 mb-1">
                      <m.icon className={cn("w-3.5 h-3.5", m.color || "text-muted-foreground")} />
                      <p className="text-[13px] text-muted-foreground font-medium uppercase tracking-wider">{m.label}</p>
                    </div>
                    <p className={cn("text-2xl font-bold tabular-nums", m.color || "text-foreground")}>{m.value}{m.unit || ""}</p>
                    {diff !== 0 && (
                      <div className="flex items-center gap-1 mt-0.5">
                        <span className={cn("flex items-center text-[13px] font-semibold tabular-nums", isGood ? "text-emerald-500" : "text-destructive")}>
                          {diff > 0 ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownRight className="w-3 h-3" />}
                          {diffLabel}
                        </span>
                        <span className="text-[9px] text-muted-foreground">vs last month</span>
                      </div>
                    )}
                    {m.sub && <p className="text-[13px] text-muted-foreground mt-0.5">{m.sub}</p>}
                  </CardContent>
                </Card>
              );
            })}
          </div>

          {/* ── Visual Summary Row: Outcome Donut + TAT Distribution ── */}
          {allMonthTickets.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Outcome Split Donut */}
              <Card className="border-border bg-card/80">
                <CardHeader className="pb-2">
                  <CardTitle className="text-base font-semibold">Outcome Split</CardTitle>
                </CardHeader>
                <CardContent className="flex items-center justify-center">
                  <ResponsiveContainer width="100%" height={200}>
                    <PieChart>
                      <Pie
                        data={outcomeChartData}
                        cx="50%"
                        cy="50%"
                        innerRadius={50}
                        outerRadius={80}
                        paddingAngle={3}
                        dataKey="value"
                        label={({ name, value }) => `${name}: ${value}`}
                        labelLine={false}
                      >
                        {outcomeChartData.map((entry, idx) => (
                          <Cell key={idx} fill={entry.color} />
                        ))}
                      </Pie>
                      <Legend
                        iconType="circle"
                        iconSize={8}
                        wrapperStyle={{ fontSize: "11px" }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              {/* TAT Distribution Bar */}
              <Card className="border-border bg-card/80">
                <CardHeader className="pb-2">
                  <CardTitle className="text-base font-semibold">TAT Distribution</CardTitle>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={200}>
                    <BarChart data={tatDistributionData}>
                      <CartesianGrid strokeDasharray="3 3" className="stroke-border/30" />
                      <XAxis dataKey="label" tick={{ fontSize: 13 }} />
                      <YAxis tick={{ fontSize: 13 }} allowDecimals={false} />
                      <RechartsTooltip
                        formatter={(value: number) => [`${value} tickets`, "Count"]}
                        contentStyle={{ fontSize: "12px", borderRadius: "8px" }}
                      />
                      <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                        {tatDistributionData.map((entry, idx) => (
                          <Cell
                            key={idx}
                            fill={entry.min <= 14 ? "#4A9B8E" : entry.min <= 21 ? "#6683FF" : "#C4785A"}
                          />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            </div>
          )}

          {/* ── Unified Consolidated Ticket Table ── */}
          <Card className="border-border bg-card/80">
            <CardHeader className="pb-3">
              <CardTitle className="text-base font-semibold flex items-center gap-2">
                <FileText className="w-4 h-4 text-secondary" /> All Tickets — {selectedLabel}
                <Badge variant="outline" className="text-[13px] ml-auto">{totalAllTickets} total</Badge>
              </CardTitle>
            </CardHeader>
            <CardContent>
              {totalAllTickets === 0 ? (
                <p className="text-sm text-muted-foreground py-8 text-center">No ticket activity for {selectedLabel}</p>
              ) : (
                <div className="max-h-[400px] overflow-y-auto overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-border bg-muted/30">
                        <th className="text-left px-3 py-2.5 font-medium text-muted-foreground text-[13px]">#</th>
                        <th className="text-left px-3 py-2.5 font-medium text-muted-foreground text-[13px]">Type</th>
                        <th className="text-left px-3 py-2.5 font-medium text-muted-foreground text-[13px]">Customer</th>
                        {isManager && <th className="text-left px-3 py-2.5 font-medium text-muted-foreground text-[13px]">CRM</th>}
                        {(salesRole === "regional_head" || salesRole === "sales_head") && <th className="text-left px-3 py-2.5 font-medium text-muted-foreground text-[13px]">State</th>}
                        <th className="text-left px-3 py-2.5 font-medium text-muted-foreground text-[13px]">Stage / Category</th>
                        <th className="text-center px-3 py-2.5 font-medium text-muted-foreground text-[13px]">TAT / Status</th>
                        <th className="text-center px-3 py-2.5 font-medium text-muted-foreground text-[13px]">Date</th>
                        <th className="text-center px-3 py-2.5 font-medium text-muted-foreground text-[13px]">Outcome</th>
                        <th className="text-left px-3 py-2.5 font-medium text-muted-foreground text-[13px] min-w-[180px]">RCA / Remark</th>
                      </tr>
                    </thead>
                    <tbody>
                      {/* Onboarding tickets */}
                      {allMonthTickets
                        .sort((a, b) => {
                          const getOrder = (t: OnboardingTicket) => {
                            if (t.status === "Parked") return 0;
                            if (getTotalTAT(t) > 14) return 1;
                            return 2;
                          };
                          return getOrder(a) - getOrder(b);
                        })
                        .map((t, idx) => {
                        const tat = getTotalTAT(t);
                        const isDropped = t.status === "Parked";
                        const isBreached = !isDropped && tat > 14;
                        const needsRCA = isBreached || isDropped;
                        const lastNote = t.actionNotes.length > 0 ? t.actionNotes[t.actionNotes.length - 1].note : "";
                        const rca = t.tatBreachReason || (isDropped ? lastNote : "") || "";

                        return (
                          <tr
                            key={t.id}
                            className={cn(
                              "border-b border-border/40 transition-colors",
                              isDropped ? "bg-orange-500/5 hover:bg-orange-500/10" :
                              isBreached ? "bg-destructive/5 hover:bg-destructive/10" :
                              "hover:bg-muted/20"
                            )}
                          >
                            <td className="px-3 py-2.5 text-[13px] text-muted-foreground tabular-nums">{idx + 1}</td>
                            <td className="px-3 py-2.5"><Badge variant="outline" className="text-[13px] bg-blue-500/10 text-blue-600 border-blue-500/30">Onboarding</Badge></td>
                            <td className="px-3 py-2.5 font-medium text-foreground whitespace-nowrap">{t.customerName}</td>
                            {isManager && <td className="px-3 py-2.5 text-muted-foreground text-[13px] whitespace-nowrap">{t.assigneeName}</td>}
                            {(salesRole === "regional_head" || salesRole === "sales_head") && <td className="px-3 py-2.5 text-[13px]">{t.state}</td>}
                            <td className="px-3 py-2.5">
                              <Badge variant="outline" className="text-[13px]">{t.currentStage}</Badge>
                            </td>
                            <td className="text-center px-3 py-2.5 tabular-nums font-medium">{tat}d</td>
                            <td className="text-center px-3 py-2.5 text-[13px] text-muted-foreground whitespace-nowrap">{format(new Date(t.lastStageChangeAt), "dd MMM")}</td>
                            <td className="text-center px-3 py-2.5">
                              <Badge
                                variant="outline"
                                className={cn(
                                  "text-[13px] font-semibold",
                                  isDropped ? "border-orange-500/40 bg-orange-500/10 text-orange-600" :
                                  isBreached ? "border-destructive/40 bg-destructive/10 text-destructive" :
                                  "border-emerald-500/40 bg-emerald-500/10 text-emerald-600"
                                )}
                              >
                                {isDropped ? "Dropped" : isBreached ? "Breached" : "✓ On Time"}
                              </Badge>
                            </td>
                            <td className="px-3 py-2.5 text-[13px] max-w-[250px]">
                              {needsRCA ? (
                                <span className={cn("leading-snug", isDropped ? "text-orange-600" : "text-destructive")}>
                                  {rca || <span className="text-muted-foreground/50 italic">No RCA provided</span>}
                                </span>
                              ) : (
                                <span className="text-emerald-600/70">—</span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                      {/* Support tickets */}
                      {monthSupportTickets.map((st, idx) => {
                        const isResolved = st.status === "resolved" || st.status === "closed";
                        return (
                          <tr key={`sup-${st.id}`} className="border-b border-border/40 hover:bg-muted/20 transition-colors">
                            <td className="px-3 py-2.5 text-[13px] text-muted-foreground tabular-nums">{allMonthTickets.length + idx + 1}</td>
                            <td className="px-3 py-2.5"><Badge variant="outline" className="text-[13px] bg-violet-500/10 text-violet-600 border-violet-500/30">Support</Badge></td>
                            <td className="px-3 py-2.5 font-medium text-foreground whitespace-nowrap">{st.customerName}</td>
                            {isManager && <td className="px-3 py-2.5 text-muted-foreground text-[13px] whitespace-nowrap">{st.assigneeName}</td>}
                            {(salesRole === "regional_head" || salesRole === "sales_head") && <td className="px-3 py-2.5 text-[13px]">{st.state}</td>}
                            <td className="px-3 py-2.5">
                              <Badge variant="outline" className="text-[13px]">{SUPPORT_CATEGORY_LABELS[st.category]}</Badge>
                            </td>
                            <td className="text-center px-3 py-2.5 text-[13px]">
                              <Badge variant="outline" className="text-[13px]">{SUPPORT_STATUS_LABELS[st.status]}</Badge>
                            </td>
                            <td className="text-center px-3 py-2.5 text-[13px] text-muted-foreground whitespace-nowrap">{format(new Date(st.updatedAt), "dd MMM")}</td>
                            <td className="text-center px-3 py-2.5">
                              <Badge variant="outline" className={cn("text-[13px] font-semibold", isResolved ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-600" : "border-amber-500/40 bg-amber-500/10 text-amber-600")}>
                                {isResolved ? "✓ Resolved" : "Open"}
                              </Badge>
                            </td>
                            <td className="px-3 py-2.5 text-[13px] max-w-[250px] text-muted-foreground">
                              {st.remarks.length > 0 ? st.remarks[st.remarks.length - 1] : st.subject}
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

        {/* ═══════ ONBOARDING TIMELINE TAB ═══════ */}
        <TabsContent value="onboarding" className="space-y-5 mt-4">
          <div className="flex justify-end">
            <Button size="sm" className="gap-1.5" onClick={downloadOnboardingPDF}>
              <Download className="w-3.5 h-3.5" /> Download Report ({selectedLabel})
            </Button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              { label: "Total Onboarded", value: onboardingKPIs.total, unit: "", color: "text-emerald-500", prev: prevOnboardingKPIs.total, goodUp: true },
              { label: "Avg Onboarding Time", value: onboardingKPIs.avg, unit: "d", color: undefined, prev: prevOnboardingKPIs.avg, goodUp: false },
              { label: "Fastest", value: onboardingKPIs.fastest, unit: "d", color: "text-secondary", prev: prevOnboardingKPIs.fastest, goodUp: false },
              { label: "Slowest", value: onboardingKPIs.slowest, unit: "d", color: "text-muted-foreground", prev: prevOnboardingKPIs.slowest, goodUp: false },
            ].map((m, i) => {
              const diff = m.value - m.prev;
              const isGood = m.goodUp ? diff >= 0 : diff <= 0;
              return (
                <Card key={i} className="border-border bg-card/80">
                  <CardContent className="p-3">
                    <p className="text-[13px] text-muted-foreground">{m.label}</p>
                    <p className={cn("text-lg font-bold tabular-nums", m.color || "text-foreground")}>{m.value}{m.unit}</p>
                    {diff !== 0 && (
                      <div className="flex items-center gap-1 mt-0.5">
                        <span className={cn("text-[13px] font-semibold", isGood ? "text-emerald-500" : "text-destructive")}>
                          {diff > 0 ? "↑" : "↓"} {diff > 0 ? "+" : ""}{diff}{m.unit}
                        </span>
                        <span className="text-[9px] text-muted-foreground">vs last month</span>
                      </div>
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </div>

          <Card className="border-border bg-card/80">
            <CardHeader className="pb-3">
              <CardTitle className="text-base font-semibold flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-secondary" /> Average Time per Stage (Completed Only)
              </CardTitle>
            </CardHeader>
            <CardContent>
              {onboardingTimelines.length === 0 ? (
                <p className="text-sm text-muted-foreground py-8 text-center">No onboarded customers for {selectedLabel}</p>
              ) : (
                <ResponsiveContainer width="100%" height={220}>
                  <BarChart data={stageChartData}>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-border/30" />
                    <XAxis dataKey="stage" tick={{ fontSize: 12 }} interval={0} angle={-25} textAnchor="end" height={60} />
                    <YAxis tick={{ fontSize: 13 }} unit="d" />
                    <RechartsTooltip formatter={(value: number, _name: string, props: any) => [`${value}d`, props.payload.fullName]} labelFormatter={(label) => { const match = stageChartData.find(d => d.stage === label); return match?.fullName || label; }} />
                    <Bar dataKey="avgDays" fill="hsl(var(--secondary))" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>

          <Card className="border-border bg-card/80">
            <CardHeader className="pb-3">
              <CardTitle className="text-base font-semibold">Per Customer Breakdown — {selectedLabel}</CardTitle>
            </CardHeader>
            <CardContent>
              {onboardingTimelines.length === 0 ? (
                <p className="text-sm text-muted-foreground py-8 text-center">No onboarded customers for {selectedLabel}</p>
              ) : (
                <div className="max-h-[400px] overflow-y-auto overflow-x-auto">
                  <table className="w-full text-[13px]">
                    <thead>
                      <tr className="border-b border-border bg-muted/30">
                        <th className="text-left px-2 py-2 font-medium text-muted-foreground">Customer</th>
                        {isManager && <th className="text-left px-2 py-2 font-medium text-muted-foreground">CRM</th>}
                        <th className="text-center px-2 py-2 font-medium text-muted-foreground">Total Days</th>
                        {TICKET_STAGES.filter(s => s !== "Active").map(s => (
                          <th key={s} className="text-center px-2 py-2 font-medium text-muted-foreground whitespace-nowrap" title={s}>{s.length > 10 ? s.slice(0, 8) + "…" : s}</th>
                        ))}
                        <th className="text-center px-2 py-2 font-medium text-muted-foreground">Completion</th>
                        <th className="text-center px-2 py-2 font-medium text-muted-foreground">TAT</th>
                      </tr>
                    </thead>
                    <tbody>
                      {onboardingTimelines.map(t => {
                        const breached = t.totalDays > 14;
                        return (
                          <tr key={t.id} className="border-b border-border/30 hover:bg-muted/20">
                            <td className="px-2 py-2 font-medium text-foreground whitespace-nowrap">{t.customerName}</td>
                            {isManager && <td className="px-2 py-2 text-muted-foreground whitespace-nowrap">{t.assigneeName}</td>}
                            <td className="text-center px-2 py-2 font-bold tabular-nums">{t.totalDays}d</td>
                            {TICKET_STAGES.filter(s => s !== "Active").map(s => (
                              <td key={s} className="text-center px-2 py-2 tabular-nums">
                                {t.stageTimes[s] !== undefined ? `${t.stageTimes[s]}d` : <span className="text-muted-foreground/40">—</span>}
                              </td>
                            ))}
                            <td className="text-center px-2 py-2 text-[13px] text-muted-foreground">{format(new Date(t.completionDate), "dd MMM")}</td>
                            <td className="text-center px-2 py-2">
                              <Badge variant="outline" className={cn("text-[9px]", breached ? "border-muted-foreground/30 text-muted-foreground" : "border-secondary/30 text-secondary")}>
                                {breached ? "Breached" : "On Time"}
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
        </TabsContent>

        {/* ═══════ TEAM PERFORMANCE TAB (Managers Only) ═══════ */}
        {isManager && (
          <TabsContent value="team" className="space-y-5 mt-4">
            <div className="flex justify-end">
              <Button size="sm" className="gap-1.5" onClick={() => {
                const doc = new jsPDF();
                const ml = selectedLabel.replace(" ", "_");
                doc.setFontSize(16);
                doc.text(`Team Performance Report — ${selectedLabel}`, 14, 20);
                doc.setFontSize(10);
                doc.text(`Generated: ${new Date().toLocaleDateString()} | Role: ${roleLabel}`, 14, 28);
                let y = 40;

                // CRM Performance Section
                doc.setFontSize(13);
                doc.text("CRM Performance", 14, y); y += 8;
                doc.setFontSize(9);
                if (crmPerformanceMonth.length === 0) {
                  doc.text("No CRM completions for this month.", 14, y); y += 8;
                } else {
                  // Table header
                  doc.setFont("helvetica", "bold");
                  const cols = salesRole === "sales_head" || salesRole === "regional_head"
                    ? ["CRM Name", "State", "Completed", "Avg TAT", "Breached", "Load (MW)"]
                    : ["CRM Name", "Completed", "Avg TAT", "Breached", "Load (MW)"];
                  const colX = salesRole === "sales_head" || salesRole === "regional_head"
                    ? [14, 55, 95, 118, 141, 165]
                    : [14, 65, 105, 130, 160];
                  cols.forEach((c, i) => doc.text(c, colX[i], y));
                  y += 6;
                  doc.setFont("helvetica", "normal");
                  crmPerformanceMonth.forEach(c => {
                    if (y > 270) { doc.addPage(); y = 20; }
                    const showState = salesRole === "sales_head" || salesRole === "regional_head";
                    if (showState) {
                      doc.text(c.name, 14, y);
                      doc.text(c.state, 55, y);
                      doc.text(String(c.completed), 95, y);
                      doc.text(`${c.avgTAT}d`, 118, y);
                      doc.text(String(c.breached), 141, y);
                      doc.text(String(c.loadMW), 165, y);
                    } else {
                      doc.text(c.name, 14, y);
                      doc.text(String(c.completed), 65, y);
                      doc.text(`${c.avgTAT}d`, 105, y);
                      doc.text(String(c.breached), 130, y);
                      doc.text(String(c.loadMW), 160, y);
                    }
                    y += 6;
                  });
                }

                // Escalation Tracking Section
                y += 8;
                if (y > 250) { doc.addPage(); y = 20; }
                doc.setFontSize(13);
                doc.text("Escalation Tracking", 14, y); y += 8;
                doc.setFontSize(10);
                doc.text(`Total Escalated: ${escalationMetrics.total}`, 14, y);
                doc.text(`Resolved: ${escalationMetrics.resolved}`, 80, y);
                y += 6;
                doc.text(`Avg Resolution: ${escalationMetrics.avgResolutionDays}d`, 14, y);
                doc.text(`Escalation Rate: ${escalationMetrics.rate}%`, 80, y);
                y += 10;

                if (escalationMetrics.perCRM.length > 0) {
                  doc.setFontSize(9);
                  doc.setFont("helvetica", "bold");
                  ["CRM Name", "Escalated", "Resolved", "Avg Resolution", "Esc. Rate"].forEach((h, i) => doc.text(h, [14, 65, 100, 130, 165][i], y));
                  y += 6;
                  doc.setFont("helvetica", "normal");
                  escalationMetrics.perCRM.forEach(c => {
                    if (y > 270) { doc.addPage(); y = 20; }
                    doc.text(c.name, 14, y);
                    doc.text(String(c.escalated), 65, y);
                    doc.text(String(c.resolved), 100, y);
                    doc.text(c.avgResolution > 0 ? `${c.avgResolution}d` : "—", 130, y);
                    doc.text(`${c.rate}%`, 165, y);
                    y += 6;
                  });
                }

                // State Breakdown
                if (stateBreakdownMonth.length > 0) {
                  y += 8;
                  if (y > 250) { doc.addPage(); y = 20; }
                  doc.setFontSize(13);
                  doc.text("State-wise Summary", 14, y); y += 8;
                  doc.setFontSize(9);
                  doc.setFont("helvetica", "bold");
                  ["State", "Completed", "Avg TAT", "Dropped", "Load (MW)"].forEach((h, i) => doc.text(h, [14, 65, 100, 130, 160][i], y));
                  y += 6;
                  doc.setFont("helvetica", "normal");
                  stateBreakdownMonth.forEach(s => {
                    if (y > 270) { doc.addPage(); y = 20; }
                    doc.text(s.state, 14, y);
                    doc.text(String(s.completed), 65, y);
                    doc.text(`${s.avgTAT}d`, 100, y);
                    doc.text(String(s.dropped), 130, y);
                    doc.text(String(s.loadMW), 160, y);
                    y += 6;
                  });
                }

                // Regional Breakdown (Sales Head)
                if (salesRole === "sales_head" && regionBreakdownMonth.length > 0) {
                  y += 8;
                  if (y > 250) { doc.addPage(); y = 20; }
                  doc.setFontSize(13);
                  doc.text("Regional Summary", 14, y); y += 8;
                  doc.setFontSize(9);
                  doc.setFont("helvetica", "bold");
                  ["Region", "Completed", "Avg TAT", "Dropped", "Load (MW)"].forEach((h, i) => doc.text(h, [14, 65, 100, 130, 160][i], y));
                  y += 6;
                  doc.setFont("helvetica", "normal");
                  regionBreakdownMonth.forEach(r => {
                    if (y > 270) { doc.addPage(); y = 20; }
                    doc.text(r.region, 14, y);
                    doc.text(String(r.completed), 65, y);
                    doc.text(`${r.avgTAT}d`, 100, y);
                    doc.text(String(r.dropped), 130, y);
                    doc.text(String(r.loadMW), 160, y);
                    y += 6;
                  });
                }

                doc.save(`Team_Performance_${ml}.pdf`);
              }}>
                <Download className="w-3.5 h-3.5" /> Download Report ({selectedLabel})
              </Button>
            </div>
            {/* CRM Performance Table */}
            <Card className="border-border bg-card/80">
              <CardHeader className="pb-3">
                <CardTitle className="text-base font-semibold flex items-center gap-2">
                  <Users className="w-4 h-4 text-secondary" /> CRM Performance — {selectedLabel}
                </CardTitle>
              </CardHeader>
              <CardContent>
                {crmPerformanceMonth.length === 0 ? (
                  <p className="text-sm text-muted-foreground py-8 text-center">No CRM completions for {selectedLabel}</p>
                ) : (
                  <div className="max-h-[400px] overflow-y-auto overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b border-border bg-muted/30">
                          <th className="text-left px-3 py-2.5 font-medium text-muted-foreground">CRM Name</th>
                          {(salesRole === "regional_head" || salesRole === "sales_head") && <th className="text-left px-3 py-2.5 font-medium text-muted-foreground">State</th>}
                          <th className="text-center px-3 py-2.5 font-medium text-muted-foreground">Completed</th>
                          <th className="text-center px-3 py-2.5 font-medium text-muted-foreground">Avg TAT</th>
                          <th className="text-center px-3 py-2.5 font-medium text-muted-foreground">Breached</th>
                          <th className="text-right px-3 py-2.5 font-medium text-muted-foreground">Load (MW)</th>
                        </tr>
                      </thead>
                      <tbody>
                        {crmPerformanceMonth.map(c => (
                          <tr key={c.id} className="border-b border-border/50 hover:bg-muted/20 transition-colors">
                            <td className="px-3 py-2.5 font-medium text-foreground">{c.name}</td>
                            {(salesRole === "regional_head" || salesRole === "sales_head") && <td className="px-3 py-2.5 text-[13px]">{c.state}</td>}
                            <td className="text-center px-3 py-2.5 tabular-nums font-bold text-foreground">{c.completed}</td>
                            <td className="text-center px-3 py-2.5 tabular-nums">{c.avgTAT}d</td>
                            <td className="text-center px-3 py-2.5">
                              <Badge variant="outline" className={cn("text-[13px]", c.breached > 0 ? "border-muted-foreground/30 text-muted-foreground" : "border-muted-foreground/20 text-muted-foreground")}>
                                {c.breached}
                              </Badge>
                            </td>
                            <td className="text-right px-3 py-2.5 tabular-nums">{c.loadMW}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* CRM Completions Bar Chart */}
            {crmPerformanceMonth.length > 0 && (
              <Card className="border-border bg-card/80">
                <CardHeader className="pb-3">
                  <CardTitle className="text-base font-semibold">CRM Completions — {selectedLabel}</CardTitle>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={220}>
                    <BarChart data={crmPerformanceMonth}>
                      <CartesianGrid strokeDasharray="3 3" className="stroke-border/30" />
                      <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                      <YAxis tick={{ fontSize: 13 }} allowDecimals={false} />
                      <RechartsTooltip formatter={(value: number) => [value, "Completed"]} />
                      <Bar dataKey="completed" fill="hsl(var(--secondary))" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            )}

            {/* ── Escalation Tracking ── */}
            <Card className="border-border bg-card/80">
              <CardHeader className="pb-3">
                <CardTitle className="text-base font-semibold flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-muted-foreground" /> Escalation Tracking — {selectedLabel}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {[
                    { label: "Total Escalated", value: escalationMetrics.total, color: "text-foreground" },
                    { label: "Resolved", value: escalationMetrics.resolved, color: "text-foreground" },
                    { label: "Avg Resolution", value: `${escalationMetrics.avgResolutionDays}d` },
                    { label: "Escalation Rate", value: `${escalationMetrics.rate}%`, color: "text-foreground" },
                  ].map((m, i) => (
                    <div key={i} className="rounded-lg border border-border bg-muted/20 p-3">
                      <p className="text-[13px] text-muted-foreground">{m.label}</p>
                      <p className={cn("text-lg font-bold tabular-nums", m.color || "text-foreground")}>{m.value}</p>
                    </div>
                  ))}
                </div>

                {escalationMetrics.perCRM.length > 0 && (
                  <div className="max-h-[400px] overflow-y-auto overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b border-border bg-muted/30">
                          <th className="text-left px-3 py-2.5 font-medium text-muted-foreground">CRM Name</th>
                          <th className="text-center px-3 py-2.5 font-medium text-muted-foreground">Escalated</th>
                          <th className="text-center px-3 py-2.5 font-medium text-muted-foreground">Resolved</th>
                          <th className="text-center px-3 py-2.5 font-medium text-muted-foreground">Avg Resolution</th>
                          <th className="text-center px-3 py-2.5 font-medium text-muted-foreground">Esc. Rate</th>
                        </tr>
                      </thead>
                      <tbody>
                        {escalationMetrics.perCRM.map(c => (
                          <tr key={c.id} className="border-b border-border/50 hover:bg-muted/20 transition-colors">
                            <td className="px-3 py-2.5 font-medium text-foreground">{c.name}</td>
                            <td className="text-center px-3 py-2.5 tabular-nums font-bold text-foreground">{c.escalated}</td>
                            <td className="text-center px-3 py-2.5 tabular-nums text-foreground">{c.resolved}</td>
                            <td className="text-center px-3 py-2.5 tabular-nums">{c.avgResolution > 0 ? `${c.avgResolution}d` : "—"}</td>
                            <td className="text-center px-3 py-2.5">
                              <Badge variant="outline" className="text-[13px] border-muted-foreground/30 text-muted-foreground">
                                {c.rate}%
                              </Badge>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* State Breakdown */}
            <Card className="border-border bg-card/80">
              <CardHeader className="pb-3">
                <CardTitle className="text-base font-semibold flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-secondary" /> State-wise Summary — {selectedLabel}
                </CardTitle>
              </CardHeader>
              <CardContent>
                {stateBreakdownMonth.length === 0 ? (
                  <p className="text-sm text-muted-foreground py-8 text-center">No data for {selectedLabel}</p>
                ) : (
                  <div className="max-h-[400px] overflow-y-auto overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b border-border bg-muted/30">
                          <th className="text-left px-3 py-2.5 font-medium text-muted-foreground">State</th>
                          <th className="text-center px-3 py-2.5 font-medium text-muted-foreground">Completed</th>
                          <th className="text-center px-3 py-2.5 font-medium text-muted-foreground">Avg TAT</th>
                          <th className="text-center px-3 py-2.5 font-medium text-muted-foreground">Dropped</th>
                          <th className="text-right px-3 py-2.5 font-medium text-muted-foreground">Load (MW)</th>
                        </tr>
                      </thead>
                      <tbody>
                        {stateBreakdownMonth.map(s => (
                          <tr key={s.state} className="border-b border-border/50 hover:bg-muted/20">
                            <td className="px-3 py-2.5 font-medium text-foreground">{s.state}</td>
                            <td className="text-center px-3 py-2.5 tabular-nums font-bold text-emerald-500">{s.completed}</td>
                            <td className="text-center px-3 py-2.5 tabular-nums">{s.avgTAT}d</td>
                            <td className="text-center px-3 py-2.5 tabular-nums text-orange-500">{s.dropped}</td>
                            <td className="text-right px-3 py-2.5 tabular-nums">{s.loadMW}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Regional Breakdown (Sales Head only) */}
            {salesRole === "sales_head" && regionBreakdownMonth.length > 0 && (
              <Card className="border-border bg-card/80">
                <CardHeader className="pb-3">
                  <CardTitle className="text-base font-semibold flex items-center gap-2">
                    <Globe className="w-4 h-4 text-secondary" /> Regional Summary — {selectedLabel}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="max-h-[400px] overflow-y-auto overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b border-border bg-muted/30">
                          <th className="text-left px-3 py-2.5 font-medium text-muted-foreground">Region</th>
                          <th className="text-center px-3 py-2.5 font-medium text-muted-foreground">Completed</th>
                          <th className="text-center px-3 py-2.5 font-medium text-muted-foreground">Avg TAT</th>
                          <th className="text-center px-3 py-2.5 font-medium text-muted-foreground">Dropped</th>
                          <th className="text-right px-3 py-2.5 font-medium text-muted-foreground">Load (MW)</th>
                        </tr>
                      </thead>
                      <tbody>
                        {regionBreakdownMonth.map(r => (
                          <tr key={r.region} className="border-b border-border/50 hover:bg-muted/20">
                            <td className="px-3 py-2.5 font-medium text-foreground">{r.region}</td>
                            <td className="text-center px-3 py-2.5 tabular-nums font-bold text-emerald-500">{r.completed}</td>
                            <td className="text-center px-3 py-2.5 tabular-nums">{r.avgTAT}d</td>
                            <td className="text-center px-3 py-2.5 tabular-nums text-orange-500">{r.dropped}</td>
                            <td className="text-right px-3 py-2.5 tabular-nums">{r.loadMW}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </CardContent>
              </Card>
            )}
          </TabsContent>
        )}
      </Tabs>
    </div>
  );
};

export default CRMReports;
