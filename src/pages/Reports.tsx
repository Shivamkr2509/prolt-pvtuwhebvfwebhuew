import { useState, useMemo, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Tooltip,
  CartesianGrid,
  XAxis,
  YAxis,
  Legend,
} from "recharts";
import {
  ArrowLeft, Download, FileText, BarChart3, Zap, FolderDown,
  FileDown, ScrollText, Calendar, Hash, Info, Target, TrendingUp,
  ShieldCheck, Sparkles, BadgeDollarSign, CircleCheckBig, TimerReset,
  ArrowRight, Search, SlidersHorizontal, CircleEllipsis, GanttChartSquare,
  HandCoins, Activity
} from "lucide-react";
import { ThemeToggle } from "@/components/ThemeToggle";
import ProfileMenu from "@/components/ProfileMenu";
import { ProltLogo } from "@/components/ProltLogo";
import { isAuthenticated } from "@/lib/auth";
import { toast } from "sonner";
import { format, getDaysInMonth } from "date-fns";
import { useEffect } from "react";
import { cn } from "@/lib/utils";

// ─── Helpers ────────────────────────────────────────────

const MONTHS = [
  "January","February","March","April","May","June",
  "July","August","September","October","November","December",
];

const currentYear = new Date().getFullYear();
const yearOptions = Array.from({ length: 5 }, (_, i) => currentYear - i);

function randomBetween(min: number, max: number) {
  return Math.round((Math.random() * (max - min) + min) * 100) / 100;
}

const fmt = (n: number) => n.toLocaleString("en-IN");

// ─── Types ───────────────────────────────────────────────

interface BidRow { date: string; fileName: string; fileSize: string }
interface ReconRow { date: string; discomUnits: number; discomAmount: number; oaUnits: number; oaAmount: number; totalUnits: number; totalCost: number }

interface SlotPurchaseRow {
  date: string;
  timeSlot: string;
  source: "DISCOM" | "OA";
  energyKwh: number;
  ratePerKwh: number;
  cost: number;
}

interface SummarySlotRow {
  timeSlot: string;
  totalEnergyKwh: number;
  avgOaRate: number;
  totalOaCost: number;
}

interface MonthlyCostBreakdown {
  energyPurchaseCostDAM: number;
  ctuTransmission: number;
  stuTransmission: number;
  sldcScheduling: number;
  sldcOperating: number;
  distributionCharges: number;
  crossSubsidyCharges: number;
  additionalSurcharge: number;
  otherChargesTaxes: number;
  totalProcurementCost: number;
}

// ─── Mock data generators ───────────────────────────────

function generateBidData(year: number, month: number, market?: string): BidRow[] {
  const today = new Date();
  const isCurrentYear = year === today.getFullYear();
  const isCurrentMonth = isCurrentYear && month === today.getMonth();
  
  let daysToGenerate = getDaysInMonth(new Date(year, month));
  
  if (isCurrentMonth) {
    daysToGenerate = today.getDate() - 1; // only till yesterday
  } else if (isCurrentYear && month > today.getMonth()) {
    daysToGenerate = 0; // future months
  }
  
  if (daysToGenerate <= 0) return [];

  return Array.from({ length: daysToGenerate }, (_, i) => {
    const d = new Date(year, month, i + 1);
    const dateStr = format(d, "dd-MM-yyyy");
    const prefix = market && market !== "All Markets" ? `${market}_` : "";
    return {
      date: format(d, "dd MMM yyyy"),
      fileName: `${prefix}${dateStr}.pdf`,
      fileSize: `${randomBetween(80, 220).toFixed(0)} KB`,
    };
  }).reverse();
}

function generateReconData(year: number, month: number): ReconRow[] {
  const days = getDaysInMonth(new Date(year, month));
  return Array.from({ length: days }, (_, i) => {
    const d = new Date(year, month, i + 1);
    const discomUnits = randomBetween(800, 3000);
    const discomAmount = discomUnits * randomBetween(6.5, 8.2);
    const oaUnits = randomBetween(400, 1800);
    const oaAmount = oaUnits * randomBetween(4.0, 5.5);
    return {
      date: format(d, "dd MMM yyyy"),
      discomUnits: Math.round(discomUnits),
      discomAmount: Math.round(discomAmount),
      oaUnits: Math.round(oaUnits),
      oaAmount: Math.round(oaAmount),
      totalUnits: Math.round(discomUnits + oaUnits),
      totalCost: Math.round(discomAmount + oaAmount),
    };
  }).reverse();
}

function generateSlotPurchaseData(year: number, month: number): SlotPurchaseRow[] {
  const days = getDaysInMonth(new Date(year, month));
  const allSlots = generate96Slots();
  const rows: SlotPurchaseRow[] = [];
  for (let i = 0; i < days; i++) {
    const d = new Date(year, month, i + 1);
    const dateLabel = format(d, "dd MMM yyyy");
    for (const slot of allSlots) {
      const source: "DISCOM" | "OA" = Math.random() > 0.45 ? "DISCOM" : "OA";
      const ratePerKwh = source === "DISCOM" ? randomBetween(6.5, 8.5) : randomBetween(3.8, 5.5);
      const energyKwh = randomBetween(80, 420);
      rows.push({
        date: dateLabel,
        timeSlot: slot,
        source,
        energyKwh: Math.round(energyKwh),
        ratePerKwh,
        cost: Math.round(energyKwh * ratePerKwh),
      });
    }
  }
  return rows;
}

// All 96 time slots (00:00–23:45 in 15-min intervals)
function generate96Slots(): string[] {
  const slots: string[] = [];
  for (let h = 0; h < 24; h++) {
    for (let m = 0; m < 60; m += 15) {
      slots.push(`${String(h).padStart(2,"0")}:${String(m).padStart(2,"0")}`);
    }
  }
  return slots;
}

function generateSummaryData(year: number, month: number): { slots: SummarySlotRow[]; costBreakdown: MonthlyCostBreakdown } {
  const days = getDaysInMonth(new Date(year, month));
  const slots = generate96Slots().map(slot => {
    const totalEnergyKwh = Math.round(randomBetween(80, 420) * days);
    const avgOaRate = randomBetween(3.5, 7.0);
    const totalOaCost = Math.round(totalEnergyKwh * avgOaRate);
    return { timeSlot: slot, totalEnergyKwh, avgOaRate, totalOaCost };
  });

  const totalOaCost = slots.reduce((s, r) => s + r.totalOaCost, 0);

  const costBreakdown: MonthlyCostBreakdown = {
    energyPurchaseCostDAM: totalOaCost,
    ctuTransmission: Math.round(totalOaCost * randomBetween(0.012, 0.018)),
    stuTransmission: Math.round(totalOaCost * randomBetween(0.008, 0.014)),
    sldcScheduling: Math.round(totalOaCost * randomBetween(0.003, 0.006)),
    sldcOperating: Math.round(totalOaCost * randomBetween(0.002, 0.004)),
    distributionCharges: Math.round(totalOaCost * randomBetween(0.015, 0.025)),
    crossSubsidyCharges: Math.round(totalOaCost * randomBetween(0.02, 0.035)),
    additionalSurcharge: Math.round(totalOaCost * randomBetween(0.005, 0.012)),
    otherChargesTaxes: Math.round(totalOaCost * randomBetween(0.003, 0.008)),
    totalProcurementCost: 0,
  };

  costBreakdown.totalProcurementCost =
    costBreakdown.energyPurchaseCostDAM +
    costBreakdown.ctuTransmission +
    costBreakdown.stuTransmission +
    costBreakdown.sldcScheduling +
    costBreakdown.sldcOperating +
    costBreakdown.distributionCharges +
    costBreakdown.crossSubsidyCharges +
    costBreakdown.additionalSurcharge +
    costBreakdown.otherChargesTaxes;

  return { slots, costBreakdown };
}

function sumField<T>(rows: T[], key: keyof T): number {
  return rows.reduce((s, r) => s + (Number(r[key]) || 0), 0);
}

// ─── Nav config ─────────────────────────────────────────

type Section = "opportunity" | "bid" | "recon" | "purchase" | "summary";

const NAV_ITEMS: {
  id: Section;
  label: string;
  subtitle: string;
  icon: React.ElementType;
}[] = [
  {
    id: "opportunity",
    label: "Opportunity Captured Report",
    subtitle: "Market opportunities, captured savings & value delivered",
    icon: Target,
  },
  {
    id: "bid",
    label: "Bid Clearance",
    subtitle: "IEX daily obligation reports",
    icon: FileText,
  },
  {
    id: "recon",
    label: "Reconciliation",
    subtitle: "Settlement reconciliation",
    icon: BarChart3,
  },
  {
    id: "purchase",
    label: "Energy Purchase",
    subtitle: "Slot-wise procurement data",
    icon: Zap,
  },
  {
    id: "summary",
    label: "Summary Report",
    subtitle: "Monthly exchange energy summary",
    icon: ScrollText,
  },
];

interface OpportunityRow {
  id: string;
  date: string;
  market: string;
  timeBlock: string;
  tod: string;
  demandRequired: string;
  marketPrice: number;
  discomTariff: number;
  opportunityAvailable: string;
  bidSubmitted: string;
  requestedQty: string;
  clearedQty: string;
  captureStatus: "Captured" | "Partial" | "Missed";
  savingsAchieved: number;
  potentialSavings: number;
  realizedPct: number;
  traderEngine: string;
  remarks: string;
  benefit: number;
  decisionTime: string;
}

const opportunityRows: OpportunityRow[] = [
  { id: "OP-1042", date: "09 Jun 2026", market: "DAM", timeBlock: "06:00–09:00", tod: "Peak", demandRequired: "18.4 MW", marketPrice: 4.86, discomTariff: 6.92, opportunityAvailable: "₹ 2.06 Lakh", bidSubmitted: "₹ 1.18 Lakh", requestedQty: "18.2 MW", clearedQty: "16.4 MW", captureStatus: "Captured", savingsAchieved: 2.18, potentialSavings: 2.46, realizedPct: 88.7, traderEngine: "AI Bid Engine", remarks: "Price spread sustained over threshold", benefit: 2.46, decisionTime: "06:18 IST" },
  { id: "OP-1039", date: "08 Jun 2026", market: "RTM", timeBlock: "13:00–15:00", tod: "Off-Peak", demandRequired: "14.2 MW", marketPrice: 4.12, discomTariff: 6.41, opportunityAvailable: "₹ 1.71 Lakh", bidSubmitted: "₹ 0.96 Lakh", requestedQty: "14.0 MW", clearedQty: "11.8 MW", captureStatus: "Partial", savingsAchieved: 1.36, potentialSavings: 1.82, realizedPct: 74.7, traderEngine: "Trader Copilot", remarks: "Partial clearance due to market tightness", benefit: 1.82, decisionTime: "13:42 IST" },
  { id: "OP-1035", date: "07 Jun 2026", market: "GDAM", timeBlock: "18:00–21:00", tod: "Peak", demandRequired: "22.8 MW", marketPrice: 5.21, discomTariff: 7.28, opportunityAvailable: "₹ 2.53 Lakh", bidSubmitted: "₹ 1.45 Lakh", requestedQty: "22.2 MW", clearedQty: "18.0 MW", captureStatus: "Captured", savingsAchieved: 2.23, potentialSavings: 2.53, realizedPct: 88.1, traderEngine: "Auto Trader", remarks: "Strong spread with low volatility window", benefit: 2.53, decisionTime: "17:55 IST" },
  { id: "OP-1029", date: "06 Jun 2026", market: "DAM", timeBlock: "23:00–24:00", tod: "Off-Peak", demandRequired: "9.8 MW", marketPrice: 3.84, discomTariff: 5.95, opportunityAvailable: "₹ 1.05 Lakh", bidSubmitted: "₹ 0.52 Lakh", requestedQty: "9.6 MW", clearedQty: "6.8 MW", captureStatus: "Missed", savingsAchieved: 0.00, potentialSavings: 1.05, realizedPct: 0, traderEngine: "AI Bid Engine", remarks: "Market cleared above threshold; no bid matched", benefit: 1.05, decisionTime: "22:40 IST" },
  { id: "OP-1024", date: "05 Jun 2026", market: "RTM", timeBlock: "11:00–13:00", tod: "Shoulder", demandRequired: "16.5 MW", marketPrice: 4.44, discomTariff: 6.56, opportunityAvailable: "₹ 1.88 Lakh", bidSubmitted: "₹ 1.23 Lakh", requestedQty: "16.0 MW", clearedQty: "15.2 MW", captureStatus: "Captured", savingsAchieved: 1.88, potentialSavings: 2.01, realizedPct: 93.5, traderEngine: "Trader Copilot", remarks: "High bid accuracy and fast response", benefit: 2.01, decisionTime: "10:48 IST" },
];

const savingsTrendData = {
  Monthly: [
    { label: "Apr", achieved: 6.2, potential: 1.8 },
    { label: "May", achieved: 7.8, potential: 2.1 },
    { label: "Jun", achieved: 9.4, potential: 2.4 },
    { label: "Jul", achieved: 10.2, potential: 2.7 },
    { label: "Aug", achieved: 11.5, potential: 2.2 },
    { label: "Sep", achieved: 12.8, potential: 2.0 },
  ],
  Weekly: [
    { label: "W1", achieved: 3.2, potential: 0.9 },
    { label: "W2", achieved: 3.8, potential: 1.0 },
    { label: "W3", achieved: 4.1, potential: 1.2 },
    { label: "W4", achieved: 4.5, potential: 1.1 },
  ],
  Daily: [
    { label: "Mon", achieved: 1.1, potential: 0.4 },
    { label: "Tue", achieved: 1.4, potential: 0.5 },
    { label: "Wed", achieved: 1.7, potential: 0.6 },
    { label: "Thu", achieved: 1.9, potential: 0.5 },
    { label: "Fri", achieved: 2.0, potential: 0.4 },
  ],
};

const captureStatusData = [
  { name: "Captured", value: 74, color: "#17A35B" },
  { name: "Partial", value: 14, color: "#F59E0B" },
  { name: "Missed", value: 12, color: "#E32F2F" },
];

const marketContributionData = [
  { market: "DAM", savings: 6.2, opportunities: 42 },
  { market: "RTM", savings: 4.7, opportunities: 31 },
  { market: "GDAM", savings: 3.4, opportunities: 19 },
];

const valueRows = [
  { metric: "Opportunities Identified", conventional: "58", prolt: "124", improvement: "+114%" },
  { metric: "Opportunities Captured", conventional: "33", prolt: "92", improvement: "+179%" },
  { metric: "Average Procurement Cost", conventional: "₹ 6.84/kWh", prolt: "₹ 4.98/kWh", improvement: "-27%" },
  { metric: "Savings Delivered", conventional: "₹ 5.2 Lakh", prolt: "₹ 12.85 Lakh", improvement: "+147%" },
  { metric: "Response Time", conventional: "8.4 hrs", prolt: "12 min", improvement: "-98%" },
  { metric: "Bid Accuracy", conventional: "76%", prolt: "94%", improvement: "+18 pts" },
  { metric: "Capture Efficiency", conventional: "61%", prolt: "87.4%", improvement: "+26 pts" },
  { metric: "Automation Efficiency", conventional: "41%", prolt: "83%", improvement: "+102%" },
];

const insightCards = [
  { title: "Best Opportunity Captured", date: "09 Jun 2026", timeBlock: "06:00–09:00", quantity: "16.4 MW", savings: "₹ 2.18 Lakh", benefit: "₹ 2.46 Lakh total benefit" },
  { title: "Largest Missed Opportunity", date: "06 Jun 2026", timeBlock: "23:00–24:00", potentialSavings: "₹ 1.05 Lakh lost", impact: "Market cleared above threshold" },
  { title: "Highest Savings Day", date: "12 Jun 2026", totalSavings: "₹ 3.42 Lakh", capturedOpportunities: "7 opportunities captured" },
  { title: "Most Effective TOD", tod: "Peak", averageSavings: "₹ 1.86 Lakh", captureRate: "94% capture rate" },
];

const lifecycleStages = [
  { stage: "Opportunity Detected", time: "05:41 IST", detail: "DAM price spread detected at 14.8% below DISCOM benchmark" },
  { stage: "Price Advantage Calculated", time: "05:48 IST", detail: "Expected spread ₹ 2.06 Lakh across 18.4 MW" },
  { stage: "Bid Generated", time: "05:52 IST", detail: "Auto-generated bid curve with 94% confidence" },
  { stage: "Bid Submitted", time: "06:02 IST", detail: "Bid accepted by market operator in 18 seconds" },
  { stage: "Bid Cleared", time: "06:12 IST", detail: "Cleared quantity placed at 16.4 MW" },
  { stage: "Savings Realized", time: "06:45 IST", detail: "Actual savings posted to customer ledger" },
];

// ─── CSV Download helper ────────────────────────────────

function downloadCSV(rows: SlotPurchaseRow[], filename: string) {
  const header = "Date,Time Slot,Source,Energy Purchased (kWh),Rate (₹/kWh),Cost (₹)";
  const csvRows = rows.map(r =>
    `${r.date},${r.timeSlot},${r.source},${r.energyKwh},${r.ratePerKwh.toFixed(2)},${r.cost}`
  );
  const csv = [header, ...csvRows].join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
  toast.success(`Downloaded ${filename}`);
}

// ─── Purchase Month Sub-component (lazy loading) ────────

const ROWS_PER_PAGE = 200;

function PurchaseMonthContent({
  rows,
  label,
  totalEnergy,
  totalCost,
  avgOaRate,
}: {
  rows: SlotPurchaseRow[];
  label: string;
  totalEnergy: number;
  totalCost: number;
  avgOaRate: number;
}) {
  const [visibleCount, setVisibleCount] = useState(ROWS_PER_PAGE);
  const visibleRows = rows.slice(0, visibleCount);
  const hasMore = visibleCount < rows.length;

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs text-muted-foreground">
          Showing {fmt(Math.min(visibleCount, rows.length))} of {fmt(rows.length)} rows
        </span>
        <Button
          size="sm"
          variant="outline"
          className="gap-1.5"
          onClick={() => downloadCSV(rows, `Energy_Purchase_${label.replace(" ", "_")}.csv`)}
        >
          <FileDown className="h-4 w-4" /> Download CSV
        </Button>
      </div>
      <div className="rounded-md border overflow-auto max-h-[480px]">
        <Table>
          <TableHeader className="sticky top-0 bg-muted z-10">
            <TableRow>
              <TableHead className="w-[130px]">Date</TableHead>
              <TableHead className="w-[90px]">Time Slot</TableHead>
              <TableHead>Source</TableHead>
              <TableHead className="text-right">Energy (kWh)</TableHead>
              <TableHead className="text-right">Rate (₹/kWh)</TableHead>
              <TableHead className="text-right">Cost (₹)</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {visibleRows.map((r, idx) => (
              <TableRow key={idx}>
                <TableCell className="font-medium whitespace-nowrap">{r.date}</TableCell>
                <TableCell className="font-mono text-sm">{r.timeSlot}</TableCell>
                <TableCell>
                  <Badge
                    variant="secondary"
                    className={cn(
                      "text-xs",
                      r.source === "OA"
                        ? "bg-secondary/40 text-secondary-foreground"
                        : "bg-primary/15 text-primary"
                    )}
                  >
                    {r.source}
                  </Badge>
                </TableCell>
                <TableCell className="text-right">{fmt(r.energyKwh)}</TableCell>
                <TableCell className="text-right text-muted-foreground">₹ {r.ratePerKwh.toFixed(2)}</TableCell>
                <TableCell className="text-right font-medium">₹ {fmt(r.cost)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      {hasMore && (
        <div className="flex justify-center">
          <Button
            size="sm"
            variant="ghost"
            onClick={() => setVisibleCount(prev => prev + ROWS_PER_PAGE)}
          >
            Load More ({fmt(rows.length - visibleCount)} remaining)
          </Button>
        </div>
      )}
      <Card className="bg-muted/40">
        <CardContent className="pt-3 pb-3">
          <div className="flex flex-wrap gap-x-8 gap-y-1 text-sm">
            <div>
              <span className="text-muted-foreground">Total Energy Purchased: </span>
              <span className="font-semibold">{fmt(totalEnergy)} kWh</span>
            </div>
            <div>
              <span className="text-muted-foreground">Total Cost: </span>
              <span className="font-semibold">₹ {fmt(totalCost)}</span>
            </div>
            <div>
              <span className="text-muted-foreground">Avg OA Rate: </span>
              <span className="font-semibold">₹ {avgOaRate.toFixed(2)}/kWh</span>
            </div>
          </div>
        </CardContent>
      </Card>
    </>
  );
}

// ─── Component ──────────────────────────────────────────

const Reports = () => {
  const navigate = useNavigate();
  const [selectedYear, setSelectedYear] = useState(String(currentYear));
  const [selectedSection, setSelectedSection] = useState<Section>("opportunity");
  const [selectedMarket, setSelectedMarket] = useState("All Markets");
  const [selectedStatus, setSelectedStatus] = useState("All Status");
  const [searchTerm, setSearchTerm] = useState("");
  const [trendView, setTrendView] = useState<"Monthly" | "Weekly" | "Daily">("Monthly");
  const [selectedOpportunity, setSelectedOpportunity] = useState<OpportunityRow | null>(null);

  useEffect(() => {
    if (!isAuthenticated()) navigate("/login", { replace: true });
  }, [navigate]);

  const handleDownload = (name: string) => {
    toast.info(`Download: ${name}`, { description: "Backend file storage required for actual downloads." });
  };

  const year = Number(selectedYear);

  const filteredOpportunities = useMemo(() => {
    return opportunityRows.filter(row => {
      const matchesSearch = [row.id, row.market, row.timeBlock, row.tod, row.traderEngine, row.remarks]
        .join(" ")
        .toLowerCase()
        .includes(searchTerm.toLowerCase());
      const matchesMarket = selectedMarket === "All Markets" || row.market === selectedMarket;
      const matchesStatus = selectedStatus === "All Status" || row.captureStatus === selectedStatus;
      return matchesSearch && matchesMarket && matchesStatus;
    });
  }, [searchTerm, selectedMarket, selectedStatus]);

  const totalSavings = opportunityRows.reduce((sum, row) => sum + row.savingsAchieved, 0);
  const totalPotential = opportunityRows.reduce((sum, row) => sum + row.potentialSavings, 0);
  const capturedCount = opportunityRows.filter(row => row.captureStatus === "Captured").length;
  const partialCount = opportunityRows.filter(row => row.captureStatus === "Partial").length;
  const missedCount = opportunityRows.filter(row => row.captureStatus === "Missed").length;

  const monthIndices = useMemo(() => {
    const max = year === currentYear ? new Date().getMonth() : 11;
    return Array.from({ length: max + 1 }, (_, i) => max - i);
  }, [year]);

  const activeNav = NAV_ITEMS.find(n => n.id === selectedSection)!;

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      {/* ── Global Header ── */}
      <header className="sticky top-0 z-40 border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="flex items-center justify-between px-4 md:px-6 h-14">
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="icon" onClick={() => navigate("/consumer-home")}>
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <ProltLogo />
          </div>
          <div className="flex items-center gap-3">
            <ThemeToggle />
            <ProfileMenu />
          </div>
        </div>
      </header>

      {/* ── Page Body ── */}
      <div className="flex flex-1 max-w-[1800px] mx-auto w-full">

        {/* ── Left Sidebar Nav (desktop) ── */}
        <aside className="hidden md:flex flex-col w-56 shrink-0 border-r border-border bg-card/40 min-h-[calc(100vh-3.5rem)] sticky top-14 h-[calc(100vh-3.5rem)] overflow-y-auto">
          <div className="px-3 py-4 space-y-1">
            <p className="text-[11px] font-semibold uppercase tracking-widest text-muted-foreground px-2 mb-3">
              Report Types
            </p>
            {NAV_ITEMS.map(item => {
              const Icon = item.icon;
              const isActive = selectedSection === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setSelectedSection(item.id)}
                  className={cn(
                    "w-full text-left flex items-start gap-3 px-3 py-2.5 rounded-lg transition-all duration-150",
                    "border-l-2",
                    isActive
                      ? "border-primary bg-primary/10 text-primary"
                      : "border-transparent text-muted-foreground hover:text-foreground hover:bg-muted/60"
                  )}
                >
                  <Icon className={cn("h-4 w-4 mt-0.5 shrink-0", isActive ? "text-primary" : "")} />
                  <div className="min-w-0">
                    <div className={cn("text-sm font-medium leading-tight", isActive ? "text-primary" : "text-foreground")}>
                      {item.label}
                    </div>
                    <div className="text-[11px] text-muted-foreground leading-tight mt-0.5 truncate">
                      {item.subtitle}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </aside>

        {/* ── Mobile: Horizontal pill strip ── */}
        <div className="md:hidden border-b border-border bg-background/95 sticky top-14 z-30 w-full overflow-x-auto">
          <div className="flex gap-2 px-4 py-2.5 whitespace-nowrap">
            {NAV_ITEMS.map(item => {
              const Icon = item.icon;
              const isActive = selectedSection === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setSelectedSection(item.id)}
                  className={cn(
                    "flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition-all shrink-0",
                    isActive
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted text-muted-foreground hover:text-foreground"
                  )}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* ── Right Content Panel ── */}
        <main className="flex-1 px-4 md:px-6 py-6 space-y-5 min-w-0">
          {/* Section header */}
          {selectedSection === "bid" ? (
            <div className="rounded-3xl border border-border bg-card/95 p-5 shadow-sm">
              <div className="flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-primary text-xs uppercase tracking-[0.35em] font-semibold">
                    <Sparkles className="h-3.5 w-3.5" /> Consumer Portal
                  </div>
                  <h1 className="text-2xl md:text-3xl font-black tracking-tight text-foreground">Bid Clearance</h1>
                  <p className="max-w-3xl text-sm md:text-[0.95rem] text-muted-foreground">
                    Access and download daily IEX bid clearance and obligation files.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Select value={selectedYear} onValueChange={setSelectedYear}>
                    <SelectTrigger className="w-28 h-9 rounded-xl border-border bg-background text-sm">
                      <Calendar className="h-3.5 w-3.5 text-muted-foreground mr-1" />
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {yearOptions.map(y => (
                        <SelectItem key={y} value={String(y)}>{y}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Select value={selectedMarket} onValueChange={setSelectedMarket}>
                    <SelectTrigger className="w-36 h-9 rounded-xl border-border bg-background text-sm"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="All Markets">All Markets</SelectItem>
                      <SelectItem value="DAM">DAM</SelectItem>
                      <SelectItem value="RTM">RTM</SelectItem>
                      <SelectItem value="GDAM">GDAM</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>
          ) : (
            <div className="rounded-3xl border border-border bg-card/95 p-5 shadow-sm">
              <div className="flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-primary text-xs uppercase tracking-[0.35em] font-semibold">
                    <Sparkles className="h-3.5 w-3.5" /> Consumer Portal
                  </div>
                  <h1 className="text-2xl md:text-3xl font-black tracking-tight text-foreground">{activeNav.label}</h1>
                  <p className="max-w-3xl text-sm md:text-[0.95rem] text-muted-foreground">
                    {selectedSection === "opportunity"
                      ? "Track identified market opportunities, procurement efficiency, captured savings, and value delivered through optimized energy trading."
                      : selectedSection === "recon"
                      ? "Access and audit daily settlement reconciliation logs and monthly summaries."
                      : selectedSection === "purchase"
                      ? "Detailed slot-wise energy procurement data and average Open Access rates."
                      : "Daily exchange energy purchase summary reports and monthly cost breakdowns."
                    }
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Select value={selectedYear} onValueChange={setSelectedYear}>
                    <SelectTrigger className="w-28 h-9 rounded-xl border-border bg-background text-sm">
                      <Calendar className="h-3.5 w-3.5 text-muted-foreground mr-1" />
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {yearOptions.map(y => (
                        <SelectItem key={y} value={String(y)}>{y}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {selectedSection === "opportunity" && (
                    <>
                      <Select defaultValue="Jun 2026">
                        <SelectTrigger className="w-32 h-9 rounded-xl border-border bg-background text-sm"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Jun 2026">Jun 2026</SelectItem>
                          <SelectItem value="May 2026">May 2026</SelectItem>
                          <SelectItem value="Apr 2026">Apr 2026</SelectItem>
                        </SelectContent>
                      </Select>
                      <Select value={selectedMarket} onValueChange={setSelectedMarket}>
                        <SelectTrigger className="w-36 h-9 rounded-xl border-border bg-background text-sm"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="All Markets">All Markets</SelectItem>
                          <SelectItem value="DAM">DAM</SelectItem>
                          <SelectItem value="RTM">RTM</SelectItem>
                          <SelectItem value="GDAM">GDAM</SelectItem>
                        </SelectContent>
                      </Select>
                      <Select value={selectedStatus} onValueChange={setSelectedStatus}>
                        <SelectTrigger className="w-36 h-9 rounded-xl border-border bg-background text-sm"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="All Status">All Status</SelectItem>
                          <SelectItem value="Captured">Captured</SelectItem>
                          <SelectItem value="Partial">Partial</SelectItem>
                          <SelectItem value="Missed">Missed</SelectItem>
                        </SelectContent>
                      </Select>
                      <Button size="sm" className="h-9 rounded-xl gap-1.5 bg-primary text-primary-foreground"><Download className="h-4 w-4" /> Export</Button>
                    </>
                  )}
                </div>
              </div>
            </div>
          )}

          <Separator />

          {/* ──────── BID CLEARANCE ──────── */}
          {selectedSection === "bid" && (
            <Accordion type="multiple" className="space-y-2">
              {monthIndices.map(mi => {
                const rows = generateBidData(year, mi, selectedMarket);
                const label = `${MONTHS[mi]} ${year}`;
                return (
                  <AccordionItem key={mi} value={String(mi)} className="border rounded-xl bg-card overflow-hidden shadow-sm">
                    <AccordionTrigger className="px-5 py-4 hover:no-underline [&[data-state=open]]:bg-muted/20 transition-all duration-200">
                      <div className="flex items-center justify-between w-full pr-2 gap-4">
                        <div className="flex items-center gap-3">
                          <span className="font-semibold text-base md:text-lg text-foreground">{label}</span>
                          <Badge variant="secondary" className="bg-primary/10 text-primary border-transparent text-xs px-2 py-0.5 rounded-full font-medium">
                            {rows.length} files
                          </Badge>
                        </div>
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-8 gap-1.5 text-xs font-semibold rounded-lg hover:bg-primary hover:text-primary-foreground border-primary/20 hover:border-primary shrink-0 transition-colors shadow-sm"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDownload(`${label} - All Reports (ZIP)`);
                          }}
                        >
                          <FolderDown className="h-3.5 w-3.5" />
                          Download ZIP
                        </Button>
                      </div>
                    </AccordionTrigger>
                    <AccordionContent className="px-5 pb-5 pt-2">
                      <div className="divide-y divide-border border rounded-xl overflow-hidden bg-background max-h-[460px] overflow-y-auto">
                        {rows.map((r, idx) => (
                          <div
                            key={idx}
                            className="flex items-center justify-between p-4 hover:bg-muted/30 transition-colors"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <div className="flex items-center justify-center w-10 h-10 rounded-lg bg-red-50 dark:bg-red-950/40 text-red-500 shrink-0 border border-red-100 dark:border-red-900/40">
                                <FileText className="h-5 w-5" />
                              </div>
                              <div className="min-w-0">
                                <p className="text-sm font-semibold text-foreground truncate">{r.fileName}</p>
                                <div className="flex items-center gap-2 mt-0.5 text-xs text-muted-foreground">
                                  <span>{r.date}</span>
                                  <span>•</span>
                                  <span>{r.fileSize}</span>
                                </div>
                              </div>
                            </div>
                            <Button
                              size="icon"
                              variant="ghost"
                              className="h-8 w-8 rounded-full hover:bg-primary/10 hover:text-primary shrink-0 text-muted-foreground transition-colors"
                              onClick={() => handleDownload(r.fileName)}
                            >
                              <Download className="h-4 w-4" />
                            </Button>
                          </div>
                        ))}
                      </div>
                    </AccordionContent>
                  </AccordionItem>
                );
              })}
            </Accordion>
          )}

          {/* ──────── RECONCILIATION ──────── */}
          {selectedSection === "recon" && (
            <Accordion type="multiple" className="space-y-2">
              {monthIndices.map(mi => {
                const rows = generateReconData(year, mi);
                const label = `${MONTHS[mi]} ${year}`;
                const totals = {
                  discomUnits: sumField(rows, "discomUnits"),
                  discomAmount: sumField(rows, "discomAmount"),
                  oaUnits: sumField(rows, "oaUnits"),
                  oaAmount: sumField(rows, "oaAmount"),
                  totalUnits: sumField(rows, "totalUnits"),
                  totalCost: sumField(rows, "totalCost"),
                };
                return (
                  <AccordionItem key={mi} value={String(mi)} className="border rounded-lg bg-card">
                    <AccordionTrigger className="px-4 hover:no-underline">
                      <div className="flex items-center justify-between w-full pr-2">
                        <span className="font-semibold">{label}</span>
                        <Badge variant="secondary" className="ml-auto mr-3">{rows.length} days</Badge>
                      </div>
                    </AccordionTrigger>
                    <AccordionContent className="px-4 pb-4 space-y-4">
                      <div className="flex flex-wrap gap-2 justify-end">
                        <Button size="sm" variant="outline" className="gap-1.5" onClick={() => handleDownload(`${label} Daily Reports (ZIP)`)}>
                          <FolderDown className="h-4 w-4" /> Daily ZIP
                        </Button>
                        <Button size="sm" variant="outline" className="gap-1.5" onClick={() => handleDownload(`${label} Monthly Summary (PDF)`)}>
                          <FileDown className="h-4 w-4" /> Summary PDF
                        </Button>
                        <Button size="sm" variant="outline" className="gap-1.5" onClick={() => handleDownload(`${label} Full Package (ZIP)`)}>
                          <FolderDown className="h-4 w-4" /> Full ZIP
                        </Button>
                      </div>

                      <div className="rounded-md border overflow-auto max-h-[420px]">
                        <Table>
                          <TableHeader className="sticky top-0 bg-muted z-10">
                            <TableRow>
                              <TableHead>Date</TableHead>
                              <TableHead className="text-right">DISCOM kWh</TableHead>
                              <TableHead className="text-right">DISCOM ₹</TableHead>
                              <TableHead className="text-right">OA kWh</TableHead>
                              <TableHead className="text-right">OA ₹</TableHead>
                              <TableHead className="text-right">Total kWh</TableHead>
                              <TableHead className="text-right">Total ₹</TableHead>
                              <TableHead className="text-right w-[60px]"></TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {rows.map((r, idx) => (
                              <TableRow key={idx}>
                                <TableCell className="font-medium whitespace-nowrap">{r.date}</TableCell>
                                <TableCell className="text-right">{fmt(r.discomUnits)}</TableCell>
                                <TableCell className="text-right">{fmt(r.discomAmount)}</TableCell>
                                <TableCell className="text-right">{fmt(r.oaUnits)}</TableCell>
                                <TableCell className="text-right">{fmt(r.oaAmount)}</TableCell>
                                <TableCell className="text-right font-medium">{fmt(r.totalUnits)}</TableCell>
                                <TableCell className="text-right font-medium">{fmt(r.totalCost)}</TableCell>
                                <TableCell className="text-right">
                                  <Button size="icon" variant="ghost" onClick={() => handleDownload(`Reconciliation_${r.date}.pdf`)}>
                                    <Download className="h-4 w-4" />
                                  </Button>
                                </TableCell>
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      </div>

                      <Separator />
                      <Card className="bg-muted/40">
                        <CardContent className="pt-4 space-y-2 text-sm">
                          <h4 className="font-semibold text-base flex items-center gap-2">
                            <BarChart3 className="h-4 w-4 text-primary" />
                            Monthly Summary — {label}
                          </h4>
                          <div className="grid grid-cols-2 md:grid-cols-3 gap-x-8 gap-y-1">
                            <span className="text-muted-foreground">DISCOM Units</span><span className="font-medium md:col-span-2">{fmt(totals.discomUnits)} kWh</span>
                            <span className="text-muted-foreground">DISCOM Amount</span><span className="font-medium md:col-span-2">₹ {fmt(totals.discomAmount)}</span>
                            <span className="text-muted-foreground">OA Units</span><span className="font-medium md:col-span-2">{fmt(totals.oaUnits)} kWh</span>
                            <span className="text-muted-foreground">OA Amount</span><span className="font-medium md:col-span-2">₹ {fmt(totals.oaAmount)}</span>
                            <Separator className="col-span-full my-1" />
                            <span className="text-muted-foreground font-semibold">Grand Total Units</span><span className="font-bold md:col-span-2">{fmt(totals.totalUnits)} kWh</span>
                            <span className="text-muted-foreground font-semibold">Grand Total Amount</span><span className="font-bold md:col-span-2">₹ {fmt(totals.totalCost)}</span>
                          </div>
                        </CardContent>
                      </Card>
                    </AccordionContent>
                  </AccordionItem>
                );
              })}
            </Accordion>
          )}

          {/* ──────── ENERGY PURCHASE ──────── */}
          {selectedSection === "purchase" && (
            <div className="space-y-4">
              <div className="flex items-start gap-2 p-3 rounded-lg bg-muted/50 border text-sm text-muted-foreground">
                <Info className="h-4 w-4 mt-0.5 shrink-0 text-primary" />
                <span>Shows all 96 slots (15-min intervals) per day — source, energy purchased, and rate per slot. Use Download CSV for the full dataset.</span>
              </div>
              <Accordion type="multiple" className="space-y-2">
                {monthIndices.map(mi => {
                  const rows = generateSlotPurchaseData(year, mi);
                  const label = `${MONTHS[mi]} ${year}`;
                  const totalEnergy = sumField(rows, "energyKwh");
                  const totalCost = sumField(rows, "cost");
                  const oaRows = rows.filter(r => r.source === "OA");
                  const totalOaEnergy = sumField(oaRows, "energyKwh");
                  const totalOaCost = sumField(oaRows, "cost");
                  const avgOaRate = totalOaEnergy > 0 ? totalOaCost / totalOaEnergy : 0;
                  return (
                    <AccordionItem key={mi} value={String(mi)} className="border rounded-lg bg-card">
                      <AccordionTrigger className="px-4 hover:no-underline">
                        <div className="flex items-center justify-between w-full pr-2">
                          <span className="font-semibold">{label}</span>
                          <div className="ml-auto mr-3 flex items-center gap-2">
                            <Badge variant="secondary" className="text-xs">{fmt(rows.length)} slots</Badge>
                            <Badge variant="outline" className="text-xs">₹ {fmt(totalCost)}</Badge>
                          </div>
                        </div>
                      </AccordionTrigger>
                      <AccordionContent className="px-4 pb-4 space-y-3">
                        <PurchaseMonthContent
                          rows={rows}
                          label={label}
                          totalEnergy={totalEnergy}
                          totalCost={totalCost}
                          avgOaRate={avgOaRate}
                        />
                      </AccordionContent>
                    </AccordionItem>
                  );
                })}
              </Accordion>
            </div>
          )}

          {/* ──────── SUMMARY REPORT ──────── */}
          {selectedSection === "summary" && (
            <div className="space-y-4">
              {/* Report info card */}
              <Card className="bg-primary/5 border-primary/20">
                <CardHeader className="pb-2 pt-4">
                  <CardTitle className="text-base flex items-center gap-2">
                    <ScrollText className="h-4 w-4 text-primary" />
                    Daily Exchange Energy Purchase Summary Report
                  </CardTitle>
                </CardHeader>
                <CardContent className="pb-4">
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-x-6 gap-y-2 text-sm">
                    <div>
                      <span className="text-muted-foreground text-xs">Report ID</span>
                      <div className="font-medium font-mono text-xs">PROLT-RPT-{year}-001</div>
                    </div>
                    <div>
                      <span className="text-muted-foreground text-xs">User ID</span>
                      <div className="font-medium text-xs truncate">user@prolt.in</div>
                    </div>
                    <div>
                      <span className="text-muted-foreground text-xs">Generated On</span>
                      <div className="font-medium text-xs">{format(new Date(), "dd MMM yyyy, HH:mm")}</div>
                    </div>
                    <div>
                      <span className="text-muted-foreground text-xs">Report Period</span>
                      <div className="font-medium text-xs">{year}</div>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Accordion type="multiple" className="space-y-2">
                {monthIndices.map(mi => {
                  const { slots, costBreakdown } = generateSummaryData(year, mi);
                  const label = `${MONTHS[mi]} ${year}`;
                  const totalEnergy = slots.reduce((s, r) => s + r.totalEnergyKwh, 0);
                  const totalOaCost = slots.reduce((s, r) => s + r.totalOaCost, 0);
                  const avgOaRate = totalEnergy > 0 ? totalOaCost / totalEnergy : 0;
                  const avgEffectiveRate = totalEnergy > 0 ? costBreakdown.totalProcurementCost / totalEnergy : 0;

                  const breakdownItems = [
                    { label: "Energy Purchase Cost (DAM)", value: costBreakdown.energyPurchaseCostDAM },
                    { label: "CTU Transmission Charges", value: costBreakdown.ctuTransmission },
                    { label: "STU Transmission Charges", value: costBreakdown.stuTransmission },
                    { label: "SLDC Scheduling Charges", value: costBreakdown.sldcScheduling },
                    { label: "SLDC Operating Charges", value: costBreakdown.sldcOperating },
                    { label: "Distribution Charges", value: costBreakdown.distributionCharges },
                    { label: "Cross Subsidy Charges", value: costBreakdown.crossSubsidyCharges },
                    { label: "Additional Surcharge", value: costBreakdown.additionalSurcharge },
                    { label: "Other Charges / Taxes", value: costBreakdown.otherChargesTaxes },
                  ];

                  return (
                    <AccordionItem key={mi} value={String(mi)} className="border rounded-lg bg-card">
                      <AccordionTrigger className="px-4 hover:no-underline">
                        <div className="flex items-center justify-between w-full pr-2">
                          <span className="font-semibold">{label}</span>
                          <div className="ml-auto mr-3 flex items-center gap-2">
                            <Badge variant="secondary" className="text-xs">96 slots</Badge>
                            <Badge variant="outline" className="text-xs">₹ {fmt(costBreakdown.totalProcurementCost)}</Badge>
                          </div>
                        </div>
                      </AccordionTrigger>
                      <AccordionContent className="px-4 pb-4 space-y-4">
                        {/* Month header */}
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="text-xs text-muted-foreground space-y-0.5">
                            <div>Report: <span className="font-medium text-foreground">Daily Exchange Energy Purchase Summary</span></div>
                            <div>Period: <span className="font-medium text-foreground">{label}</span></div>
                          </div>
                          <Button size="sm" variant="outline" className="gap-1.5" onClick={() => handleDownload(`Summary_${label.replace(" ","_")}.pdf`)}>
                            <FileDown className="h-4 w-4" /> Download PDF
                          </Button>
                        </div>

                        {/* ── Slot-Wise Monthly Summary Table ── */}
                        <div>
                          <h3 className="text-sm font-semibold mb-2 flex items-center gap-2">
                            <Zap className="h-4 w-4 text-primary" />
                            Slot-Wise Monthly Summary
                          </h3>
                          <div className="rounded-md border overflow-auto max-h-[520px]">
                            <Table>
                              <TableHeader className="sticky top-0 bg-muted z-10">
                                <TableRow>
                                  <TableHead className="w-[90px]">Time Slot</TableHead>
                                  <TableHead className="text-right">Total Energy Used (kWh)</TableHead>
                                  <TableHead className="text-right">Average OA Rate (₹/kWh)</TableHead>
                                  <TableHead className="text-right">Total OA Cost (₹)</TableHead>
                                </TableRow>
                              </TableHeader>
                              <TableBody>
                                {slots.map((r, idx) => (
                                  <TableRow key={idx} className={idx % 4 === 0 ? "bg-muted/20" : ""}>
                                    <TableCell className="font-mono text-sm font-medium">{r.timeSlot}</TableCell>
                                    <TableCell className="text-right">{fmt(r.totalEnergyKwh)}</TableCell>
                                    <TableCell className="text-right text-muted-foreground">₹ {r.avgOaRate.toFixed(2)}</TableCell>
                                    <TableCell className="text-right font-medium">₹ {fmt(r.totalOaCost)}</TableCell>
                                  </TableRow>
                                ))}
                              </TableBody>
                            </Table>
                          </div>
                        </div>

                        {/* ── Monthly Cost Breakdown ── */}
                        <Card className="bg-muted/40">
                          <CardContent className="pt-4 pb-4">
                            <h4 className="text-sm font-semibold mb-3 flex items-center gap-2">
                              <FileText className="h-4 w-4 text-primary" />
                              Monthly Cost Breakdown
                            </h4>
                            <div className="space-y-1.5">
                              {breakdownItems.map((item, idx) => (
                                <div key={idx} className={cn(
                                  "flex items-center justify-between py-1.5 px-3 rounded text-sm",
                                  idx === 0 ? "bg-primary/5 font-medium" : "bg-background"
                                )}>
                                  <span className={idx === 0 ? "text-foreground" : "text-muted-foreground"}>{item.label}</span>
                                  <span className="font-medium">₹ {fmt(item.value)}</span>
                                </div>
                              ))}
                              <Separator className="my-2" />
                              <div className="flex items-center justify-between py-2 px-3 rounded bg-primary/10 text-sm">
                                <span className="font-bold">Total OA Procurement Cost</span>
                                <span className="font-bold text-base">₹ {fmt(costBreakdown.totalProcurementCost)}</span>
                              </div>
                            </div>
                          </CardContent>
                        </Card>

                        {/* ── Monthly Summary ── */}
                        <Card className="bg-muted/40">
                          <CardContent className="pt-4 pb-4">
                            <h4 className="text-sm font-semibold mb-3 flex items-center gap-2">
                              <BarChart3 className="h-4 w-4 text-primary" />
                              Monthly Summary
                            </h4>
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                              <div className="text-center p-3 rounded-lg bg-background border">
                                <div className="text-[11px] text-muted-foreground mb-1">Total Energy Used</div>
                                <div className="text-lg font-bold">{fmt(totalEnergy)} kWh</div>
                              </div>
                              <div className="text-center p-3 rounded-lg bg-background border">
                                <div className="text-[11px] text-muted-foreground mb-1">Average OA Rate</div>
                                <div className="text-lg font-bold">₹ {avgOaRate.toFixed(2)}/kWh</div>
                              </div>
                              <div className="text-center p-3 rounded-lg bg-background border">
                                <div className="text-[11px] text-muted-foreground mb-1">Total OA Energy Cost</div>
                                <div className="text-lg font-bold">₹ {fmt(totalOaCost)}</div>
                              </div>
                              <div className="text-center p-3 rounded-lg bg-primary/5 border border-primary/20">
                                <div className="text-[11px] text-muted-foreground mb-1">Total Procurement Cost</div>
                                <div className="text-lg font-bold">₹ {fmt(costBreakdown.totalProcurementCost)}</div>
                                <div className="text-[10px] text-muted-foreground">Avg ₹ {avgEffectiveRate.toFixed(2)}/kWh</div>
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      </AccordionContent>
                    </AccordionItem>
                  );
                })}
              </Accordion>
            </div>
          )}
        </main>
      </div>
    </div>
  );
};

export default Reports;
