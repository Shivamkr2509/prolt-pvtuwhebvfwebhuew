import React, { useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Calendar, ChevronLeft, ChevronRight, Lightbulb, Info } from "lucide-react";
import { Tooltip as ShadTooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { ThemeToggle } from "@/components/ThemeToggle";
import ProfileMenu from "@/components/ProfileMenu";
import NotificationCenter from "@/components/NotificationCenter";
import { ProltLogo } from "@/components/ProltLogo";
import {
  ComposedChart, Bar, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
  PieChart, Pie, Cell
} from "recharts";
import { OnboardingRequestCard } from "@/components/shared/OnboardingRequestCard";
import { InitialSetupModal } from "@/components/consumer/InitialSetupModal";

// Generate random time slot data for a day
type Slot = { start: string; end: string; price: number; volume: number; market: 'DAM' | 'RTM' };
const generateSlotData = (priceBase = 2800, priceRange = 1200): Slot[] => {
  const slots: Slot[] = [];
  for (let h = 0; h < 24; h++) {
    for (let m = 0; m < 60; m += 15) {
      const start = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
      const endM = m + 15;
      const end = endM === 60
        ? `${String(h + 1).padStart(2, '0')}:00`
        : `${String(h).padStart(2, '0')}:${String(endM).padStart(2, '0')}`;
      const price = priceBase + Math.round(Math.random() * priceRange);
      const volume = 0.02 + Math.round(Math.random() * 40) / 100;
      const market: 'DAM' | 'RTM' = Math.random() < 0.7 ? 'DAM' : 'RTM';
      slots.push({ start, end, price, volume: +volume.toFixed(2), market });
    }
  }
  return slots;
};

const summarizeMarket = (slots: Slot[]): 'DAM' | 'RTM' | 'DAM + RTM' => {
  const hasDam = slots.some(s => s.market === 'DAM');
  const hasRtm = slots.some(s => s.market === 'RTM');
  if (hasDam && hasRtm) return 'DAM + RTM';
  return hasRtm ? 'RTM' : 'DAM';
};

// Sample 30-day data based on OA daily obligation template
const generateMonthlyData = () => {
  const days = [];
  for (let i = 1; i <= 30; i++) {
    const date = `${String(i).padStart(2, '0')}-04-2025`;
    const buySlots = generateSlotData(2800, 1200);
    const sellSlots = generateSlotData(2600, 1100);
    const units = 2100 + Math.round(Math.random() * 600);
    const price = 3100 + Math.round(Math.random() * 500);
    const distributionCharges = 205 + Math.round(Math.random() * 20);
    const ctuTransmission = 95 + Math.round(Math.random() * 10);
    const sldcScheduling = 59 + Math.round(Math.random() * 5);
    const stuTransmission = 55 + Math.round(Math.random() * 5);
    const otherFeesTax = 5 + Math.round(Math.random() * 3);
    const energyCost = (units / 1000) * price;
    const nonEnergy = distributionCharges + ctuTransmission + sldcScheduling + stuTransmission + otherFeesTax;
    const total = energyCost + nonEnergy;
    const lowestSlot = buySlots.reduce((min, s) => s.price < min.price ? s : min, buySlots[0]);
    const highestSlot = buySlots.reduce((max, s) => s.price > max.price ? s : max, buySlots[0]);

    // Sell data (~88-95% of buy volume, slightly lower price)
    const sellVolumeMwh = (units / 1000) * (0.85 + Math.random() * 0.1);
    const sellPrice = price * (0.88 + Math.random() * 0.08);
    const sellEarnings = sellVolumeMwh * sellPrice;
    const sellLowestSlot = sellSlots.reduce((min, s) => s.price < min.price ? s : min, sellSlots[0]);
    const sellHighestSlot = sellSlots.reduce((max, s) => s.price > max.price ? s : max, sellSlots[0]);

    // Per-market buy aggregates (volume in MWh derived from slot.volume in MWh-equivalent units)
    const buyTotalSlotVol = buySlots.reduce((s, x) => s + x.volume, 0) || 1;
    const damBuySlotVol = buySlots.filter(s => s.market === 'DAM').reduce((s, x) => s + x.volume, 0);
    const rtmBuySlotVol = buySlots.filter(s => s.market === 'RTM').reduce((s, x) => s + x.volume, 0);
    const damBuyShare = damBuySlotVol / buyTotalSlotVol;
    const rtmBuyShare = rtmBuySlotVol / buyTotalSlotVol;
    const damBuyVolume = (units / 1000) * damBuyShare;
    const rtmBuyVolume = (units / 1000) * rtmBuyShare;
    const damBuyPriceWeighted = buySlots.filter(s => s.market === 'DAM').reduce((s, x) => s + x.price * x.volume, 0) / (damBuySlotVol || 1);
    const rtmBuyPriceWeighted = buySlots.filter(s => s.market === 'RTM').reduce((s, x) => s + x.price * x.volume, 0) / (rtmBuySlotVol || 1);
    const damBuyAmount = damBuyVolume * damBuyPriceWeighted;
    const rtmBuyAmount = rtmBuyVolume * rtmBuyPriceWeighted;

    // Per-market sell aggregates
    const sellTotalSlotVol = sellSlots.reduce((s, x) => s + x.volume, 0) || 1;
    const damSellSlotVol = sellSlots.filter(s => s.market === 'DAM').reduce((s, x) => s + x.volume, 0);
    const rtmSellSlotVol = sellSlots.filter(s => s.market === 'RTM').reduce((s, x) => s + x.volume, 0);
    const damSellShare = damSellSlotVol / sellTotalSlotVol;
    const rtmSellShare = rtmSellSlotVol / sellTotalSlotVol;
    const damSellVolume = sellVolumeMwh * damSellShare;
    const rtmSellVolume = sellVolumeMwh * rtmSellShare;
    const damSellPriceWeighted = sellSlots.filter(s => s.market === 'DAM').reduce((s, x) => s + x.price * x.volume, 0) / (damSellSlotVol || 1);
    const rtmSellPriceWeighted = sellSlots.filter(s => s.market === 'RTM').reduce((s, x) => s + x.price * x.volume, 0) / (rtmSellSlotVol || 1);
    const damSellAmount = damSellVolume * damSellPriceWeighted;
    const rtmSellAmount = rtmSellVolume * rtmSellPriceWeighted;

    const sellNonEnergy = nonEnergy * 0.85;

    days.push({
      day: i, date, units_kwh: units,
      volume_mwh: units / 1000,
      price_rs_per_mwh: price,
      energy_cost: energyCost,
      buy_amount: energyCost,
      buy_market: summarizeMarket(buySlots),
      sell_volume_mwh: +sellVolumeMwh.toFixed(3),
      sell_price_rs_per_mwh: sellPrice,
      sell_amount: sellEarnings,
      sell_market: summarizeMarket(sellSlots),
      sellLowestSlot, sellHighestSlot,
      distributionCharges, ctuTransmission, sldcScheduling, stuTransmission, otherFeesTax,
      non_energy: nonEnergy, total,
      lowestSlot, highestSlot,
      damBuyVolume, rtmBuyVolume, damBuyAmount, rtmBuyAmount,
      damSellVolume, rtmSellVolume, damSellAmount, rtmSellAmount,
      sellNonEnergy,
    });
  }
  return days;
};

const monthlyData = generateMonthlyData();

const totalObligation = monthlyData.reduce((s, d) => s + d.total, 0);
const totalEnergy = monthlyData.reduce((s, d) => s + d.volume_mwh, 0);
const totalEnergyCost = monthlyData.reduce((s, d) => s + d.energy_cost, 0);
const totalNonEnergy = monthlyData.reduce((s, d) => s + d.non_energy, 0);
const avgDAMPrice = monthlyData.reduce((s, d) => s + d.price_rs_per_mwh, 0) / monthlyData.length;
const nonEnergyAdder = totalNonEnergy / totalEnergy;
const effectiveRate = totalObligation / totalEnergy;

// Detailed non-energy breakdown
const totalDistribution = monthlyData.reduce((s, d) => s + d.distributionCharges, 0);
const totalCTU = monthlyData.reduce((s, d) => s + d.ctuTransmission, 0);
const totalSLDC = monthlyData.reduce((s, d) => s + d.sldcScheduling, 0);
const totalSTU = monthlyData.reduce((s, d) => s + d.stuTransmission, 0);
const totalOtherFees = monthlyData.reduce((s, d) => s + d.otherFeesTax, 0);

// Per-market monthly aggregates
const damBuyEnergy = monthlyData.reduce((s, d) => s + d.damBuyVolume, 0);
const rtmBuyEnergy = monthlyData.reduce((s, d) => s + d.rtmBuyVolume, 0);
const damBuyAmountTotal = monthlyData.reduce((s, d) => s + d.damBuyAmount, 0);
const rtmBuyAmountTotal = monthlyData.reduce((s, d) => s + d.rtmBuyAmount, 0);
const damSellEnergy = monthlyData.reduce((s, d) => s + d.damSellVolume, 0);
const rtmSellEnergy = monthlyData.reduce((s, d) => s + d.rtmSellVolume, 0);
const damSellAmountTotal = monthlyData.reduce((s, d) => s + d.damSellAmount, 0);
const rtmSellAmountTotal = monthlyData.reduce((s, d) => s + d.rtmSellAmount, 0);

const avgDamBuyPrice = damBuyEnergy > 0 ? damBuyAmountTotal / damBuyEnergy : 0;
const avgRtmBuyPrice = rtmBuyEnergy > 0 ? rtmBuyAmountTotal / rtmBuyEnergy : 0;
const avgDamSellPrice = damSellEnergy > 0 ? damSellAmountTotal / damSellEnergy : 0;
const avgRtmSellPrice = rtmSellEnergy > 0 ? rtmSellAmountTotal / rtmSellEnergy : 0;

// Pure traded energy cost (no charges/taxes)
const totalPurchaseEnergyCost = damBuyAmountTotal + rtmBuyAmountTotal;
// Pure traded market revenue (no charges/taxes)
const totalSellRevenue = damSellAmountTotal + rtmSellAmountTotal;
const totalSellEnergy = damSellEnergy + rtmSellEnergy;
const allInBuyRate = totalEnergy > 0 ? (totalPurchaseEnergyCost + totalNonEnergy) / totalEnergy : 0;
const allInSellRate = totalSellEnergy > 0 ? (totalSellRevenue - totalNonEnergy) / totalSellEnergy : 0;

// Energy Sell Cost (dummy ~ 92% of purchase cost)
const totalEnergySellCost = monthlyData.reduce((s, d) => s + d.energy_cost * 0.92, 0);

// NLDC breakdown (dummy)
const nldcApplication = 1200;
const nldcBuy = monthlyData.reduce((s, d) => s + d.ctuTransmission * 0.18, 0);
const nldcSell = monthlyData.reduce((s, d) => s + d.ctuTransmission * 0.12, 0);
const nldcTotal = nldcApplication + nldcBuy + nldcSell;

// ALDC charges (dummy ~ 35% of SLDC)
const totalALDC = totalSLDC * 0.35;

// Other (Fees/Tax) breakdown (dummy split)
const otherBreakdown = {
  fees: totalOtherFees * 0.15,
  igst: totalOtherFees * 0.30,
  sgst: totalOtherFees * 0.18,
  cgst: totalOtherFees * 0.18,
  utgst: totalOtherFees * 0.04,
  misc: totalOtherFees * 0.15,
};

const nonEnergyComponents: Array<{
  name: string;
  value: number;
  tooltip?: React.ReactNode;
}> = [
  { name: "Distribution Charges", value: totalDistribution },
  { name: "CTU Transmission", value: totalCTU },
  { name: "SLDC Sched. & Oper.", value: totalSLDC },
  { name: "ALDC Sched. & Oper.", value: totalALDC },
  { name: "STU Transmission", value: totalSTU },
  {
    name: "NLDC",
    value: nldcTotal,
    tooltip: (
      <div className="space-y-1">
        <p className="font-semibold text-foreground">NLDC Breakdown</p>
        <div className="flex justify-between gap-4"><span>Application Fees</span><span>₹{nldcApplication.toLocaleString("en-IN", { maximumFractionDigits: 2 })}</span></div>
        <div className="flex justify-between gap-4"><span>Scheduling (Buy)</span><span>₹{nldcBuy.toLocaleString("en-IN", { maximumFractionDigits: 2 })}</span></div>
        <div className="flex justify-between gap-4"><span>Scheduling (Sell)</span><span>₹{nldcSell.toLocaleString("en-IN", { maximumFractionDigits: 2 })}</span></div>
        <div className="border-t border-border pt-1 flex justify-between gap-4 font-semibold text-foreground">
          <span>Total</span><span>₹{nldcTotal.toLocaleString("en-IN", { maximumFractionDigits: 2 })}</span>
        </div>
      </div>
    ),
  },
  {
    name: "Other (Fees/Tax)",
    value: totalOtherFees,
    tooltip: (
      <div className="space-y-1">
        <p className="font-semibold text-foreground">Breakdown</p>
        <div className="flex justify-between gap-4"><span>Fees</span><span>₹{otherBreakdown.fees.toLocaleString("en-IN", { maximumFractionDigits: 2 })}</span></div>
        <div className="flex justify-between gap-4"><span>IGST</span><span>₹{otherBreakdown.igst.toLocaleString("en-IN", { maximumFractionDigits: 2 })}</span></div>
        <div className="flex justify-between gap-4"><span>SGST</span><span>₹{otherBreakdown.sgst.toLocaleString("en-IN", { maximumFractionDigits: 2 })}</span></div>
        <div className="flex justify-between gap-4"><span>CGST</span><span>₹{otherBreakdown.cgst.toLocaleString("en-IN", { maximumFractionDigits: 2 })}</span></div>
        <div className="flex justify-between gap-4"><span>UTGST</span><span>₹{otherBreakdown.utgst.toLocaleString("en-IN", { maximumFractionDigits: 2 })}</span></div>
        <div className="flex justify-between gap-4"><span>Other Charges</span><span>₹{otherBreakdown.misc.toLocaleString("en-IN", { maximumFractionDigits: 2 })}</span></div>
        <div className="border-t border-border pt-1 flex justify-between gap-4 font-semibold text-foreground">
          <span>Total</span><span>₹{totalOtherFees.toLocaleString("en-IN", { maximumFractionDigits: 2 })}</span>
        </div>
      </div>
    ),
  },
];

const pieData = [
  { name: "Energy Cost", value: totalEnergyCost },
  { name: "Non-Energy", value: totalNonEnergy },
];
const PIE_COLORS = ["hsl(217, 91%, 60%)", "hsl(142, 71%, 45%)"];

const fmt = (v: number) => `₹${v.toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;
const fmtNum = (v: number) => v.toLocaleString("en-IN", { maximumFractionDigits: 2 });

const MONTH_OPTIONS = [
  { label: "Jan 2025", value: "2025-01" },
  { label: "Feb 2025", value: "2025-02" },
  { label: "Mar 2025", value: "2025-03" },
  { label: "Apr 2025", value: "2025-04" },
  { label: "May 2025", value: "2025-05" },
];

const OAMonthlyInsights: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const navState = (location.state as { from?: string } | null) || null;
  const sourceRoute = navState?.from || '/calculator';
  const backLabel =
    sourceRoute === '/document-repository' ? 'Back to Documents' :
    sourceRoute === '/consumer-home' ? 'Back to Dashboard' :
    sourceRoute === '/calculator' ? 'Back to Calculator' :
    'Back to Dashboard';
  const handleBack = () => {
    if (sourceRoute === '/document-repository') navigate('/document-repository');
    else if (sourceRoute === '/consumer-home') navigate('/consumer-home');
    else if (sourceRoute === '/calculator') navigate('/calculator');
    else navigate('/consumer-home');
  };
  const [selectedMonth, setSelectedMonth] = useState("2025-04");
  const [viewMode, setViewMode] = useState<'combined' | 'purchase' | 'sell'>('combined');
  const [showSetupModal, setShowSetupModal] = useState(false);
  const showPurchase = viewMode !== 'sell';
  const showSell = viewMode !== 'purchase';
  const showAllInBuy = viewMode === 'purchase';
  const showAllInSell = viewMode === 'sell';

  const stored = localStorage.getItem("insightsExplorerData");
  const parsed = stored ? JSON.parse(stored) : null;
  const consumerName = parsed?.consumerName || "POORVANCHAL FOOD PRODUCTS PRIVATE LIMITED";

  const currentMonthIdx = MONTH_OPTIONS.findIndex(m => m.value === selectedMonth);
  const currentMonthLabel = MONTH_OPTIONS[currentMonthIdx]?.label || "Apr 2025";

  const handlePrevMonth = () => {
    if (currentMonthIdx > 0) setSelectedMonth(MONTH_OPTIONS[currentMonthIdx - 1].value);
  };
  const handleNextMonth = () => {
    if (currentMonthIdx < MONTH_OPTIONS.length - 1) setSelectedMonth(MONTH_OPTIONS[currentMonthIdx + 1].value);
  };

  return (
    <div className="min-h-screen bg-muted/30 font-outfit">
      {/* Global Header */}
      <nav className="border-b border-border/40 bg-card/80 backdrop-blur-sm sticky top-0 z-50">
        <div className="max-w-[1800px] mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="sm" onClick={handleBack} className="text-foreground hover:text-accent">
              <ArrowLeft className="w-4 h-4 mr-2" />
              {backLabel}
            </Button>
            <ProltLogo size="lg" onClick={() => navigate("/")} />
          </div>
          <div className="flex items-center gap-3">
            <NotificationCenter />
            <ThemeToggle />
            <ProfileMenu />
          </div>
        </div>
      </nav>

      {/* Hero Banner */}
      <div className="bg-gradient-to-br from-[hsl(159,67%,12%)] via-[hsl(159,60%,18%)] to-[hsl(178,80%,25%)] dark:from-[hsl(159,67%,8%)] dark:via-[hsl(159,60%,14%)] dark:to-[hsl(178,70%,20%)] py-6">
        <div className="max-w-[1800px] mx-auto px-4">
          <div className="max-w-4xl mx-auto text-center">
            <h1 className="text-2xl md:text-3xl font-bold mb-4 font-display text-[hsl(60,62%,96%)]">
              <Lightbulb className="inline-block w-7 h-7 mr-2 text-accent" />
              Energy Insights Explorer
            </h1>

            {/* Month Selector */}
            <div className="flex items-center justify-center gap-2 mb-4">
              <Button
                variant="ghost"
                size="icon"
                onClick={handlePrevMonth}
                disabled={currentMonthIdx === 0}
                className="text-[hsl(60,62%,96%)] hover:bg-white/10 disabled:opacity-30"
              >
                <ChevronLeft className="w-5 h-5" />
              </Button>
              <div className="flex gap-2 overflow-x-auto py-2 px-4 max-w-2xl">
                {MONTH_OPTIONS.map((option) => (
                  <Button
                    key={option.value}
                    variant={selectedMonth === option.value ? "default" : "ghost"}
                    size="sm"
                    onClick={() => setSelectedMonth(option.value)}
                    className={`whitespace-nowrap transition-all ${
                      selectedMonth === option.value
                        ? "bg-accent text-accent-foreground shadow-lg"
                        : "text-[hsl(60,62%,96%)] hover:bg-white/10"
                    }`}
                  >
                    {option.label}
                  </Button>
                ))}
              </div>
              <Button
                variant="ghost"
                size="icon"
                onClick={handleNextMonth}
                disabled={currentMonthIdx === MONTH_OPTIONS.length - 1}
                className="text-[hsl(60,62%,96%)] hover:bg-white/10 disabled:opacity-30"
              >
                <ChevronRight className="w-5 h-5" />
              </Button>
            </div>

          </div>
        </div>
      </div>

      <div className="max-w-[1800px] mx-auto px-4 py-6 space-y-5">
        {/* 1. HEADER - like reference image */}
        <div className="flex items-start justify-between">
          <div>
            <h2 className="text-xl font-extrabold text-foreground tracking-tight uppercase leading-tight">
              {consumerName}
            </h2>
            <div className="flex items-center gap-4 mt-2 text-xs text-muted-foreground">
              <span><span className="font-semibold text-foreground">ID:</span> IEX01022600R_ENE0144_UP0_POORVA</span>
              <span className="text-border">|</span>
              <span><span className="font-semibold text-foreground">Portfolio:</span> EDC_UP_NORTH</span>
            </div>
          </div>
          <div className="bg-secondary/10 border border-secondary/30 rounded-lg px-4 py-2 text-center shrink-0">
            <p className="text-[10px] font-semibold text-secondary uppercase tracking-wider">Monthly Report</p>
            <p className="text-sm font-bold text-foreground">Apr 2025</p>
          </div>
        </div>

        {/* 2. MAIN CONTENT ROW: Left (KPIs) + Right (Cost Analysis) */}
        <div className="grid lg:grid-cols-[60%_40%] gap-4">
          {/* LEFT COLUMN: Executive Summary + Secondary KPIs */}
          <div className="space-y-5">
            {/* DEV: View Mode Toggle */}
            <div className="flex items-center gap-2 p-2 rounded-lg border border-dashed border-border bg-muted/40">
              <span className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mr-1">View Mode</span>
              {([
                { v: 'combined', label: 'Combined View' },
                { v: 'purchase', label: 'Purchase Only View' },
                { v: 'sell', label: 'Sell Only View' },
              ] as const).map(opt => (
                <Button
                  key={opt.v}
                  size="sm"
                  variant={viewMode === opt.v ? 'default' : 'ghost'}
                  onClick={() => setViewMode(opt.v)}
                  className="h-7 text-xs"
                >
                  {opt.label}
                </Button>
              ))}
            </div>

            {/* SECTION A — OVERALL MONTH SUMMARY */}
            <div className="space-y-2">
              <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide flex items-center gap-1.5">
                📊 Overall Month Summary
              </h3>
              <div className="grid grid-cols-3 gap-3">
                <Card className="p-4 border-secondary/40 bg-secondary/5">
                  <p className="text-[10px] text-muted-foreground font-medium uppercase tracking-wider">Total Monthly Obligation</p>
                  <p className="text-xl font-bold text-foreground mt-1">{fmt(totalObligation)}</p>
                </Card>
                <Card className="p-4">
                  <p className="text-[10px] text-muted-foreground font-medium uppercase tracking-wider">Total Cleared Energy</p>
                  <p className="text-xl font-bold text-foreground mt-1">{fmtNum(totalEnergy)}<span className="text-xs font-normal text-muted-foreground"> MWh</span></p>
                </Card>
                <Card className="p-4">
                  <p className="text-[10px] text-muted-foreground font-medium uppercase tracking-wider">Total Non-Energy Charges</p>
                  <p className="text-xl font-bold text-foreground mt-1">{fmt(totalNonEnergy)}</p>
                </Card>
              </div>
            </div>

            {/* SECTION B — PURCHASE ANALYTICS */}
            {showPurchase && (
            <div className="space-y-2">
              <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide flex items-center gap-1.5">
                🛒 Purchase Analytics
              </h3>
              <div className="grid grid-cols-3 gap-3">
                {[
                  { label: "Total Purchase Energy", value: (damBuyEnergy + rtmBuyEnergy) > 0 ? `${fmtNum(damBuyEnergy + rtmBuyEnergy)}` : "-", unit: (damBuyEnergy + rtmBuyEnergy) > 0 ? " MWh" : "", highlight: true },
                  { label: "DAM Purchase Energy", value: damBuyEnergy > 0 ? `${fmtNum(damBuyEnergy)}` : "-", unit: damBuyEnergy > 0 ? " MWh" : "" },
                  { label: "RTM Purchase Energy", value: rtmBuyEnergy > 0 ? `${fmtNum(rtmBuyEnergy)}` : "-", unit: rtmBuyEnergy > 0 ? " MWh" : "" },
                  { label: "Avg DAM Buy Price", value: avgDamBuyPrice > 0 ? fmt(avgDamBuyPrice) : "-", unit: avgDamBuyPrice > 0 ? "/MWh" : "" },
                  { label: "Avg RTM Buy Price", value: avgRtmBuyPrice > 0 ? fmt(avgRtmBuyPrice) : "-", unit: avgRtmBuyPrice > 0 ? "/MWh" : "" },
                  { label: "DAM Purchase Amount", value: damBuyAmountTotal > 0 ? fmt(damBuyAmountTotal) : "-", unit: "" },
                  { label: "RTM Purchase Amount", value: rtmBuyAmountTotal > 0 ? fmt(rtmBuyAmountTotal) : "-", unit: "" },
                  { label: "Total Purchase Energy Cost", value: fmt(totalPurchaseEnergyCost), unit: "", highlight: true },
                  ...(showAllInBuy ? [{ label: "All-In Effective Buy Rate", value: fmt(allInBuyRate), unit: "/MWh", highlight: true }] : []),
                ].map((kpi) => (
                  <Card key={kpi.label} className={`p-4 ${kpi.highlight ? "border-secondary/40 bg-secondary/5" : ""}`}>
                    <p className="text-[10px] text-muted-foreground font-medium uppercase tracking-wider">{kpi.label}</p>
                    <p className="text-xl font-bold text-foreground mt-1">{kpi.value}<span className="text-xs font-normal text-muted-foreground">{kpi.unit}</span></p>
                  </Card>
                ))}
              </div>
            </div>
            )}

            {/* SECTION C — SELL ANALYTICS */}
            {showSell && (
            <div className="space-y-2">
              <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide flex items-center gap-1.5">
                💰 Sell Analytics
              </h3>
              <div className="grid grid-cols-3 gap-3">
                {[
                  { label: "Total Sell Energy", value: (damSellEnergy + rtmSellEnergy) > 0 ? `${fmtNum(damSellEnergy + rtmSellEnergy)}` : "-", unit: (damSellEnergy + rtmSellEnergy) > 0 ? " MWh" : "", highlight: true },
                  { label: "DAM Sell Energy", value: damSellEnergy > 0 ? `${fmtNum(damSellEnergy)}` : "-", unit: damSellEnergy > 0 ? " MWh" : "" },
                  { label: "RTM Sell Energy", value: rtmSellEnergy > 0 ? `${fmtNum(rtmSellEnergy)}` : "-", unit: rtmSellEnergy > 0 ? " MWh" : "" },
                  { label: "Avg DAM Sell Price", value: avgDamSellPrice > 0 ? fmt(avgDamSellPrice) : "-", unit: avgDamSellPrice > 0 ? "/MWh" : "" },
                  { label: "Avg RTM Sell Price", value: avgRtmSellPrice > 0 ? fmt(avgRtmSellPrice) : "-", unit: avgRtmSellPrice > 0 ? "/MWh" : "" },
                  { label: "DAM Sell Revenue", value: damSellAmountTotal > 0 ? fmt(damSellAmountTotal) : "-", unit: "" },
                  { label: "RTM Sell Revenue", value: rtmSellAmountTotal > 0 ? fmt(rtmSellAmountTotal) : "-", unit: "" },
                  { label: "Total Sell Revenue", value: fmt(totalSellRevenue), unit: "", highlight: true },
                  ...(showAllInSell ? [{ label: "All-In Effective Sell Rate", value: fmt(allInSellRate), unit: "/MWh", highlight: true }] : []),
                ].map((kpi) => (
                  <Card key={kpi.label} className={`p-4 ${kpi.highlight ? "border-secondary/40 bg-secondary/5" : ""}`}>
                    <p className="text-[10px] text-muted-foreground font-medium uppercase tracking-wider">{kpi.label}</p>
                    <p className="text-xl font-bold text-foreground mt-1">{kpi.value}<span className="text-xs font-normal text-muted-foreground">{kpi.unit}</span></p>
                  </Card>
                ))}
              </div>
            </div>
            )}
          </div>

          {/* RIGHT COLUMN: Onboarding CTA + Cost Analysis */}
          <div className="space-y-4">
            <OnboardingRequestCard onRequestCall={() => setShowSetupModal(true)} />
            <Card className="p-5">
            <h3 className="text-sm font-bold text-foreground uppercase tracking-wide mb-4">Cost Analysis</h3>


            {/* Side-by-side: Pie Chart + Detailed Components */}
            <div className="flex gap-4">
              {/* Left: Pie chart + legend */}
              <div className="flex-1">
                <p className="text-xs font-semibold text-foreground mb-3">
                  Cost Split (Total: {fmt(totalObligation)})
                </p>
                <div className="flex justify-center mb-3">
                  <PieChart width={160} height={130}>
                    <Pie
                      data={pieData}
                      cx={80}
                      cy={65}
                      innerRadius={30}
                      outerRadius={55}
                      paddingAngle={2}
                      dataKey="value"
                    >
                      {pieData.map((_, idx) => (
                        <Cell key={idx} fill={PIE_COLORS[idx]} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(v: number) => fmt(v)} />
                  </PieChart>
                </div>
                <div className="flex justify-center gap-4 text-xs">
                  <div className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: PIE_COLORS[0] }} />
                    <span className="text-muted-foreground">Energy Cost</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: PIE_COLORS[1] }} />
                    <span className="text-muted-foreground">Non-Energy</span>
                  </div>
                </div>
              </div>

              {/* Right: Detailed Non-Energy Components */}
              <div className="flex-1">
                <h4 className="text-xs font-bold text-foreground uppercase tracking-wide mb-2">Detailed Non-Energy Components</h4>
                <div className="border-t border-border">
                  <div className="grid grid-cols-[1fr_auto_auto] gap-2 py-1.5 text-[10px] font-semibold text-muted-foreground uppercase border-b border-border">
                    <span>Component</span>
                    <span className="text-right min-w-[70px]">Amount (₹)</span>
                    <span className="text-right min-w-[45px]">Share</span>
                  </div>
                  {(() => {
                    const denom = nonEnergyComponents.reduce((s, c) => s + c.value, 0);
                    return nonEnergyComponents.map((c) => (
                      <div key={c.name} className="grid grid-cols-[1fr_auto_auto] gap-2 py-1.5 text-xs border-b border-border/50">
                        <span className="text-foreground flex items-center gap-1.5">
                          {c.name}
                          {c.tooltip && (
                            <TooltipProvider delayDuration={100}>
                              <ShadTooltip>
                                <TooltipTrigger asChild>
                                  <button type="button" className="inline-flex items-center justify-center w-3.5 h-3.5 rounded-full border border-muted-foreground/40 text-muted-foreground hover:text-foreground hover:border-foreground/60 transition-colors">
                                    <Info className="w-2.5 h-2.5" />
                                  </button>
                                </TooltipTrigger>
                                <TooltipContent side="top" className="text-[11px] max-w-xs shadow-lg">
                                  {c.tooltip}
                                </TooltipContent>
                              </ShadTooltip>
                            </TooltipProvider>
                          )}
                        </span>
                        <span className="text-right font-medium text-foreground min-w-[70px]">{fmtNum(c.value)}</span>
                        <span className="text-right text-muted-foreground min-w-[45px]">{((c.value / denom) * 100).toFixed(1)}%</span>
                      </div>
                    ));
                  })()}
                </div>
              </div>
            </div>

            {/* Insight */}
            <div className="mt-4 p-3 bg-secondary/5 border border-secondary/20 rounded-lg">
              <p className="text-[11px] text-muted-foreground leading-relaxed">
                <span className="font-semibold text-foreground">Insight:</span> Approximately half the total obligation is derived from regulated network and scheduling charges, acting as a fixed "adder" of {fmt(nonEnergyAdder)}/unit on top of energy prices.
              </p>
            </div>
          </Card>
          </div>
        </div>


        {/* 3. MONTHLY PERFORMANCE — BUY & SELL */}
        <Card className="p-6">
          <h3 className="text-sm font-semibold text-foreground uppercase tracking-wide mb-4">Monthly Performance</h3>

          {(() => {
            type SideKey = 'buy' | 'sell';
            const renderTooltip = (side: SideKey) => ({ active, payload }: any) => {
              if (!active || !payload?.length) return null;
              const d = payload[0]?.payload;
              if (!d) return null;
              const dateStr = d.date.split('-');
              const formatted = `${dateStr[0]} Apr 2025`;
              const isBuy = side === 'buy';
              const volume = isBuy ? d.volume_mwh : d.sell_volume_mwh;
              const amount = isBuy ? d.buy_amount : d.sell_amount;
              const market = isBuy ? d.buy_market : d.sell_market;
              const lowSlot = isBuy ? d.lowestSlot : d.sellLowestSlot;
              const highSlot = isBuy ? d.highestSlot : d.sellHighestSlot;
              // Avg price (₹/kWh) = (Total amount / volume_MWh) / 1000
              const avgPrice = volume > 0 ? (amount / volume) / 1000 : 0;
              const slotPriceKwh = (p: number) => (p / 1000).toFixed(2);
              return (
                <div className="bg-popover border border-border rounded-lg p-3 shadow-lg text-xs space-y-2 min-w-[240px]">
                  <div className="flex items-center justify-between gap-3">
                    <p className="font-semibold text-foreground text-sm">{formatted}</p>
                    <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-muted text-foreground">
                      Market: {market}
                    </span>
                  </div>
                  <div className="border-t border-border pt-2 space-y-1">
                    <p className="text-muted-foreground">
                      Cleared {isBuy ? 'Volume' : 'Sell Volume'}:{' '}
                      <span className="text-foreground font-medium">{fmtNum(volume)} MW</span>
                    </p>
                    <p className="text-muted-foreground">
                      Avg {isBuy ? 'Buy' : 'Sell'} Price:{' '}
                      <span className="text-foreground font-medium">₹{avgPrice.toFixed(2)}/kWh</span>
                    </p>
                  </div>
                  <div className="border-t border-border pt-2">
                    <div className="flex items-center justify-between">
                      <p className="text-green-600 dark:text-green-400 font-medium mb-0.5">Lowest Price Slot</p>
                      <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-muted text-muted-foreground">{lowSlot.market}</span>
                    </div>
                    <p className="text-muted-foreground">{lowSlot.start} – {lowSlot.end}</p>
                    <p className="text-foreground">₹{slotPriceKwh(lowSlot.price)}/kWh | {lowSlot.volume} MW</p>
                  </div>
                  <div className="border-t border-border pt-2">
                    <div className="flex items-center justify-between">
                      <p className="text-red-600 dark:text-red-400 font-medium mb-0.5">Highest Price Slot</p>
                      <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-muted text-muted-foreground">{highSlot.market}</span>
                    </div>
                    <p className="text-muted-foreground">{highSlot.start} – {highSlot.end}</p>
                    <p className="text-foreground">₹{slotPriceKwh(highSlot.price)}/kWh | {highSlot.volume} MW</p>
                  </div>
                </div>
              );
            };

            return (
              <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
                {/* BUY VOLUME */}
                <div>
                  <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">Buy Volume</h4>
                  <div className="h-72">
                    <ResponsiveContainer width="100%" height="100%">
                      <ComposedChart data={monthlyData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                        <XAxis dataKey="day" tick={{ fontSize: 11 }} label={{ value: "Day", position: "insideBottomRight", offset: -5, fontSize: 11 }} />
                        <YAxis yAxisId="left" tick={{ fontSize: 11 }} label={{ value: "MW", angle: -90, position: "insideLeft", fontSize: 11 }} />
                        <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 11 }} tickFormatter={(v: number) => (v / 1000).toFixed(2)} label={{ value: "₹/kWh", angle: 90, position: "insideRight", fontSize: 11 }} />
                        <Tooltip content={renderTooltip('buy')} />
                        <Legend formatter={(v) => v === "volume_mwh" ? "Buy Volume (MW)" : "Avg Buy Price (₹/kWh)"} />
                        <Bar yAxisId="left" dataKey="volume_mwh" fill="hsl(var(--secondary))" radius={[3, 3, 0, 0]} barSize={12} />
                        <Line yAxisId="right" dataKey="price_rs_per_mwh" stroke="hsl(var(--destructive))" strokeWidth={2} dot={false} />
                      </ComposedChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* SELL VOLUME */}
                <div>
                  <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">Sell Volume</h4>
                  <div className="h-72">
                    <ResponsiveContainer width="100%" height="100%">
                      <ComposedChart data={monthlyData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                        <XAxis dataKey="day" tick={{ fontSize: 11 }} label={{ value: "Day", position: "insideBottomRight", offset: -5, fontSize: 11 }} />
                        <YAxis yAxisId="left" tick={{ fontSize: 11 }} label={{ value: "MW", angle: -90, position: "insideLeft", fontSize: 11 }} />
                        <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 11 }} tickFormatter={(v: number) => (v / 1000).toFixed(2)} label={{ value: "₹/kWh", angle: 90, position: "insideRight", fontSize: 11 }} />
                        <Tooltip content={renderTooltip('sell')} />
                        <Legend formatter={(v) => v === "sell_volume_mwh" ? "Sell Volume (MW)" : "Avg Sell Price (₹/kWh)"} />
                        <Bar yAxisId="left" dataKey="sell_volume_mwh" fill="hsl(var(--primary))" radius={[3, 3, 0, 0]} barSize={12} />
                        <Line yAxisId="right" dataKey="sell_price_rs_per_mwh" stroke="hsl(var(--accent-foreground))" strokeWidth={2} dot={false} />
                      </ComposedChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>
            );
          })()}
        </Card>
      </div>
      <InitialSetupModal open={showSetupModal} onComplete={() => setShowSetupModal(false)} />
    </div>
  );
};

export default OAMonthlyInsights;
