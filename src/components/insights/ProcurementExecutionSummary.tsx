import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CheckCircle2, Target, TrendingDown, TrendingUp, AlertCircle } from "lucide-react";
import { formatCurrency } from "@/lib/calculatorUtils";
import { Badge } from "@/components/ui/badge";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from "recharts";

interface ProcurementExecutionSummaryProps {
  discomUnits: number;
  discomCost: number;
  oaUnits: number;
  oaCost: number;
  totalUnits: number;
  plannedOaShare?: number;
  plannedOaRate?: number;
  plannedDiscomRate?: number;
  tod1: number;
  tod2: number;
  tod3: number;
  tod4: number;
}

const OA_GREEN = "hsl(142 55% 40%)";
const DISCOM_BLUE = "hsl(217 65% 50%)";

export function ProcurementExecutionSummary({
  discomUnits,
  discomCost,
  oaUnits,
  oaCost,
  totalUnits,
  plannedOaShare = 65,
  plannedOaRate = 4.2,
  plannedDiscomRate = 7.8,
  tod1,
  tod2,
  tod3,
  tod4,
}: ProcurementExecutionSummaryProps) {
  // Always derive total from actual units to guarantee OA + DISCOM = 100%
  const derivedTotal = oaUnits + discomUnits;
  const safeTotal = derivedTotal > 0 ? derivedTotal : totalUnits;

  const executedOaShare = safeTotal > 0 ? Math.min((oaUnits / safeTotal) * 100, 100) : 0;
  const executedDiscomShare = safeTotal > 0 ? 100 - executedOaShare : 0;

  // Clamp plannedOaShare to [0, 100]
  const clampedPlannedOaShare = Math.min(Math.max(plannedOaShare, 0), 100);
  const plannedDiscomShare = 100 - clampedPlannedOaShare;

  const deviation = executedOaShare - clampedPlannedOaShare;
  const absDeviation = Math.abs(deviation);
  const planAdherence = Math.max(0, 100 - absDeviation);

  const totalCost = discomCost + oaCost;
  const blendedRate = safeTotal > 0 ? totalCost / safeTotal : 0;

  // Financial impact calculation
  const plannedBlendedRate = (clampedPlannedOaShare / 100) * plannedOaRate + (plannedDiscomShare / 100) * plannedDiscomRate;
  const executedBlendedRate = blendedRate;
  const costDiff = (executedBlendedRate - plannedBlendedRate) * safeTotal;
  const savingsGained = costDiff <= 0;

  const deviationColor = absDeviation <= 2 ? "text-success"
    : absDeviation <= 5 ? "text-warning"
    : "text-destructive";

  // TOD data with per-TOD OA/DISCOM split
  // Each TOD's split is proportional to the overall executed OA/DISCOM share
  const todSlots = [
    { label: "TOD-1", time: "22:00–06:00", units: tod1 },
    { label: "TOD-2", time: "06:00–10:00", units: tod2 },
    { label: "TOD-3", time: "10:00–18:00", units: tod3 },
    { label: "TOD-4", time: "18:00–22:00", units: tod4 },
  ];

  const executedChartData = [
    { name: "OA", value: parseFloat(executedOaShare.toFixed(1)) },
    { name: "DISCOM", value: parseFloat(executedDiscomShare.toFixed(1)) },
  ];
  const plannedChartData = [
    { name: "OA", value: parseFloat(clampedPlannedOaShare.toFixed(1)) },
    { name: "DISCOM", value: parseFloat(plannedDiscomShare.toFixed(1)) },
  ];

  const EXEC_COLORS = [OA_GREEN, DISCOM_BLUE];
  const PLAN_COLORS = [OA_GREEN, DISCOM_BLUE];

  return (
    <Card className="border-0 shadow-lg">
      <CardHeader className="pb-2">
        <CardTitle className="text-lg flex items-center gap-2">
          <Target className="w-5 h-5 text-accent" />
          Procurement Mix Overview (Actual vs Strategy)
        </CardTitle>
        <p className="text-sm text-muted-foreground">
          Compare your executed procurement mix with Prolt's optimized strategy for this billing period.
        </p>
      </CardHeader>
      <CardContent className="space-y-4">

        {/* Section 1+2: Dual Donut Charts */}
        <div className="grid grid-cols-2 gap-2">
          {/* Left: Actual Executed Mix */}
          <div className="flex flex-col items-center">
            <p className="text-xs font-semibold text-foreground mb-1 text-center">Actual Executed Mix</p>
            <div className="h-36 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={executedChartData} cx="50%" cy="50%" innerRadius={40} outerRadius={58} dataKey="value" strokeWidth={0}>
                    {executedChartData.map((_, i) => <Cell key={i} fill={EXEC_COLORS[i]} />)}
                  </Pie>
                  <Tooltip formatter={(v: number) => [`${v.toFixed(1)}%`, ""]} />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="flex gap-3 mt-1">
              <span className="flex items-center gap-1 text-xs"><span className="w-2 h-2 rounded-full inline-block" style={{ backgroundColor: OA_GREEN }} />OA {executedOaShare.toFixed(1)}%</span>
              <span className="flex items-center gap-1 text-xs text-muted-foreground"><span className="w-2 h-2 rounded-full inline-block" style={{ backgroundColor: DISCOM_BLUE }} />DISCOM {executedDiscomShare.toFixed(1)}%</span>
            </div>
            <p className="text-xs text-muted-foreground mt-1 text-center">How energy was actually procured</p>
          </div>

          {/* Right: Prolt Strategy Mix */}
          <div className="flex flex-col items-center">
            <p className="text-xs font-semibold text-foreground mb-1 text-center">Prolt Strategy Mix</p>
            <div className="h-36 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={plannedChartData} cx="50%" cy="50%" innerRadius={40} outerRadius={58} dataKey="value" strokeWidth={0}>
                    {plannedChartData.map((_, i) => <Cell key={i} fill={PLAN_COLORS[i]} />)}
                  </Pie>
                  <Tooltip formatter={(v: number) => [`${v.toFixed(1)}%`, ""]} />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="flex gap-3 mt-1">
              <span className="flex items-center gap-1 text-xs"><span className="w-2 h-2 rounded-full inline-block" style={{ backgroundColor: OA_GREEN }} />OA {clampedPlannedOaShare.toFixed(1)}%</span>
              <span className="flex items-center gap-1 text-xs text-muted-foreground"><span className="w-2 h-2 rounded-full inline-block" style={{ backgroundColor: DISCOM_BLUE }} />DISCOM {plannedDiscomShare.toFixed(1)}%</span>
            </div>
            <p className="text-xs text-muted-foreground mt-1 text-center">Optimized procurement strategy for this period</p>
          </div>
        </div>



        {/* Section 5: TOD Energy Source Breakdown – tabular layout */}
        <div>
          <p className="text-sm font-semibold text-foreground mb-1">TOD Energy Source Breakdown</p>
          <p className="text-xs text-muted-foreground mb-3">Monthly consumption per TOD slot with DISCOM vs OA contribution</p>
          {/* Table header */}
          <div className="grid grid-cols-4 gap-2 pb-2 border-b border-border/40 mb-1">
            <span className="text-xs font-semibold text-muted-foreground">TOD Slot</span>
            <span className="text-xs font-semibold text-muted-foreground">DISCOM Consumption</span>
            <span className="text-xs font-semibold text-muted-foreground">OA Consumption</span>
            <span className="text-xs font-semibold text-muted-foreground">Total</span>
          </div>
          {/* Table rows */}
          <div className="divide-y divide-border/20">
            {todSlots.map((t, i) => {
              const oaUnits = Math.round(t.units * executedOaShare / 100);
              const discomUnits = Math.round(t.units * executedDiscomShare / 100);
              const oaPct = executedOaShare.toFixed(0);
              const discomPct = executedDiscomShare.toFixed(0);
              return (
                <div key={i} className="grid grid-cols-4 gap-2 py-2.5 items-center">
                  <div>
                    <p className="text-xs font-semibold text-foreground">{t.label}</p>
                    <p className="text-[10px] text-muted-foreground">{t.time}</p>
                  </div>
                  <div>
                    <span className="text-sm font-bold tabular-nums" style={{ color: DISCOM_BLUE }}>
                      {discomUnits.toLocaleString()} kWh
                    </span>
                    <span className="text-xs text-muted-foreground ml-1">({discomPct}%)</span>
                  </div>
                  <div>
                    <span className="text-sm font-bold tabular-nums" style={{ color: OA_GREEN }}>
                      {oaUnits.toLocaleString()} kWh
                    </span>
                    <span className="text-xs text-muted-foreground ml-1">({oaPct}%)</span>
                  </div>
                  <div>
                    <span className="text-sm font-semibold tabular-nums text-foreground">
                      {t.units.toLocaleString()} kWh
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
          {/* Legend */}
          <div className="flex items-center gap-4 mt-3 pt-3 border-t border-border/30">
            <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <span className="w-3 h-3 rounded-sm inline-block" style={{ backgroundColor: OA_GREEN }} />
              Open Access
            </span>
            <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <span className="w-3 h-3 rounded-sm inline-block" style={{ backgroundColor: DISCOM_BLUE }} />
              DISCOM
            </span>
          </div>
        </div>

      </CardContent>
    </Card>
  );
}
