import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  Cell,
} from "recharts";
import { TrendingUp, ChevronLeft, ChevronRight, Send, Zap, ArrowDown } from "lucide-react";
import { TODForecast7Day } from "./types";
import { cn } from "@/lib/utils";

interface TODForecastChartProps {
  data: TODForecast7Day;
  onCreateRequest?: () => void;
  compact?: boolean;
}

// Winter TOD mapping - updated colors for visual distinction
const WINTER_TOD = [
  { key: 'tod1', label: 'TOD-1 Normal (Morning)',   time: '05:00–11:00', charge: '₹5.90/kWh', chargeNum: 5.90, color: 'hsl(210, 60%, 55%)',  colorLight: 'hsl(210, 60%, 68%)' },
  { key: 'tod2', label: 'TOD-2 Normal (Afternoon)',  time: '11:00–17:00', charge: '₹6.50/kWh', chargeNum: 6.50, color: 'hsl(175, 55%, 45%)',  colorLight: 'hsl(175, 55%, 60%)' },
  { key: 'tod3', label: 'TOD-3 Peak',               time: '17:00–23:00', charge: '₹8.10/kWh', chargeNum: 8.10, color: 'hsl(25, 90%, 55%)',   colorLight: 'hsl(25, 90%, 70%)' },
  { key: 'tod4', label: 'TOD-4 Off-Peak',           time: '23:00–05:00', charge: '₹4.20/kWh', chargeNum: 4.20, color: 'hsl(150, 60%, 38%)',  colorLight: 'hsl(150, 60%, 55%)' },
];

// Map original forecast slot names to winter TOD blocks (equal 6h each)
function mapToWinterTOD(todSlots: { name: string; predictedKwh: number }[]) {
  let tod1 = 0, tod2 = 0, tod3 = 0, tod4 = 0;
  for (const s of todSlots) {
    if (s.name === 'Off-Peak') tod4 += s.predictedKwh;
    else if (s.name === 'Normal') {
      tod1 += s.predictedKwh * 0.5;
      tod2 += s.predictedKwh * 0.5;
    }
    else if (s.name === 'Peak') tod3 += s.predictedKwh * 0.6;
    else if (s.name === 'Super Peak') tod3 += s.predictedKwh;
  }
  return {
    tod1: Math.round(tod1),
    tod2: Math.round(tod2),
    tod3: Math.round(tod3),
    tod4: Math.round(tod4),
  };
}

// Generate 96 slots for a single day from TOD slot data using winter ranges
function generate96Slots(todSlots: { name: string; startTime: string; endTime: string; predictedKwh: number }[]) {
  const winterRanges = [
    { tod: 'TOD-1', start: 5, end: 11 },
    { tod: 'TOD-2', start: 11, end: 17 },
    { tod: 'TOD-3', start: 17, end: 23 },
    { tod: 'TOD-4', start: 23, end: 29 },
  ];

  const winterValues = mapToWinterTOD(todSlots);
  const todKwh: Record<string, number> = {
    'TOD-1': winterValues.tod1,
    'TOD-2': winterValues.tod2,
    'TOD-3': winterValues.tod3,
    'TOD-4': winterValues.tod4,
  };
  const todSlotCounts: Record<string, number> = {
    'TOD-1': 24, 'TOD-2': 24, 'TOD-3': 24, 'TOD-4': 24,
  };

  const slots: { time: string; load: number; tod: string }[] = [];
  for (let hour = 0; hour < 24; hour++) {
    for (let min = 0; min < 60; min += 15) {
      const timeStr = `${hour.toString().padStart(2, '0')}:${min.toString().padStart(2, '0')}`;
      const h24 = hour < 5 ? hour + 24 : hour;
      let todLabel = 'TOD-2';
      for (const r of winterRanges) {
        if (h24 >= r.start && h24 < r.end) { todLabel = r.tod; break; }
      }
      const baseKwh = todKwh[todLabel] / Math.max(todSlotCounts[todLabel], 1);
      const slotIndex = hour * 4 + (min / 15);
      const factor = 0.8 + 0.4 * Math.sin(slotIndex * 0.5);
      slots.push({ time: timeStr, load: Math.round(baseKwh * factor * 10) / 10, tod: todLabel });
    }
  }
  return slots;
}

const formatNumber = (num: number) => new Intl.NumberFormat('en-IN').format(Math.round(num));
const formatCurrency = (num: number) => '₹' + new Intl.NumberFormat('en-IN').format(Math.round(num));

const TOD_COLOR_MAP: Record<string, string> = {
  'TOD-1': WINTER_TOD[0].color,
  'TOD-2': WINTER_TOD[1].color,
  'TOD-3': WINTER_TOD[2].color,
  'TOD-4': WINTER_TOD[3].color,
};

// Generate optimized plan by shifting ~20% of peak to off-peak & normal
function generateOptimizedPlan(current: { tod1: number; tod2: number; tod3: number; tod4: number }) {
  const peakShift = current.tod3 * 0.20;
  return {
    tod1: Math.round(current.tod1 + peakShift * 0.30),
    tod2: Math.round(current.tod2 + peakShift * 0.25),
    tod3: Math.round(current.tod3 - peakShift),
    tod4: Math.round(current.tod4 + peakShift * 0.45),
  };
}

function calcCost(plan: { tod1: number; tod2: number; tod3: number; tod4: number }) {
  return (
    plan.tod1 * WINTER_TOD[0].chargeNum +
    plan.tod2 * WINTER_TOD[1].chargeNum +
    plan.tod3 * WINTER_TOD[2].chargeNum +
    plan.tod4 * WINTER_TOD[3].chargeNum
  );
}

function totalEnergy(plan: { tod1: number; tod2: number; tod3: number; tod4: number }) {
  return plan.tod1 + plan.tod2 + plan.tod3 + plan.tod4;
}

// Stacked bar tooltip for optimization chart
const OptimizationTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload || !payload.length) return null;
  return (
    <div className="bg-popover border border-border rounded-lg p-2.5 shadow-lg text-sm">
      <p className="font-semibold text-foreground mb-1.5">{label}</p>
      {payload.map((p: any) => {
        const tod = WINTER_TOD.find(t => t.key === p.dataKey);
        return (
          <div key={p.dataKey} className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-sm" style={{ backgroundColor: p.fill }} />
              <span className="text-muted-foreground text-xs">{tod?.label || p.dataKey}</span>
            </div>
            <span className="font-mono text-xs font-medium">{formatNumber(p.value)} kWh</span>
          </div>
        );
      })}
    </div>
  );
};

export function TODForecastChart({ data, onCreateRequest, compact = false }: TODForecastChartProps) {
  const navigate = useNavigate();
  const [currentDayIndex, setCurrentDayIndex] = useState(0);

  // 96-slot detail for current day
  const currentDay = data.days[currentDayIndex];
  const chartData96 = generate96Slots(currentDay.todSlots);

  // Next-day optimization data (tomorrow = index 1)
  const tomorrowDay = data.days[1] || data.days[0];
  const currentPlan = mapToWinterTOD(tomorrowDay.todSlots);
  const optimizedPlan = generateOptimizedPlan(currentPlan);
  const currentCost = calcCost(currentPlan);
  const optimizedCost = calcCost(optimizedPlan);
  const savings = currentCost - optimizedCost;
  const savingsPct = currentCost > 0 ? (savings / currentCost) * 100 : 0;
  const totalMWh = totalEnergy(currentPlan) / 1000;

  const optimizationChartData = [
    {
      name: 'Current Plan',
      tod1: currentPlan.tod1,
      tod2: currentPlan.tod2,
      tod3: currentPlan.tod3,
      tod4: currentPlan.tod4,
    },
    {
      name: 'Optimized Plan',
      tod1: optimizedPlan.tod1,
      tod2: optimizedPlan.tod2,
      tod3: optimizedPlan.tod3,
      tod4: optimizedPlan.tod4,
    },
  ];

  const formatDateDDMM = (dateStr: string) => {
    const parts = dateStr.split('-');
    if (parts.length >= 3) return `${parts[2]}-${parts[1]}`;
    return dateStr;
  };

  const ForecastTooltip96 = ({ active, payload }: any) => {
    if (!active || !payload || !payload.length) return null;
    const d = payload[0]?.payload;
    if (!d) return null;
    return (
      <div className="bg-popover border border-border rounded-lg p-2.5 shadow-lg text-sm">
        <p className="font-mono font-semibold text-foreground mb-1">{d.time}</p>
        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-sm" style={{ backgroundColor: TOD_COLOR_MAP[d.tod] }} />
          <span className="text-muted-foreground">{d.tod}</span>
        </div>
        <div className="flex justify-between gap-4 mt-1">
          <span className="text-muted-foreground">Required Load:</span>
          <span className="font-medium font-mono">{d.load.toFixed(1)} kWh</span>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-3">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <TrendingUp className="w-4 h-4 text-[hsl(var(--electric-blue))]" />
          <span className={cn("font-semibold text-foreground", compact ? "text-sm" : "text-base")}>
            Demand Forecast & Optimization
          </span>
        </div>
        {onCreateRequest && (
          <Button 
            size="sm" 
            onClick={() => navigate('/energy-request')} 
            className="gap-1.5 bg-[hsl(var(--electric-blue))] hover:bg-[hsl(var(--electric-blue))]/90 text-white"
          >
            <Send className="w-3.5 h-3.5" />
            Edit Schedule
          </Button>
        )}
      </div>

      {/* ── 96-Slot Detail (per day) ── */}
      <div>
        <div className="flex items-center gap-2 mb-2">
          <span className="text-xs font-semibold text-foreground">Adjusted Demand Forecast</span>
          <div className="flex items-center gap-1 ml-1">
            <Button
              variant="ghost"
              size="icon"
              className="h-5 w-5"
              onClick={() => setCurrentDayIndex(Math.max(0, currentDayIndex - 1))}
              disabled={currentDayIndex === 0}
            >
              <ChevronLeft className="w-3 h-3" />
            </Button>
            <span className="text-xs font-mono text-muted-foreground min-w-[90px] text-center">
              {currentDay.dayLabel} ({formatDateDDMM(currentDay.date)})
            </span>
            <Button
              variant="ghost"
              size="icon"
              className="h-5 w-5"
              onClick={() => setCurrentDayIndex(Math.min(6, currentDayIndex + 1))}
              disabled={currentDayIndex === 6}
            >
              <ChevronRight className="w-3 h-3" />
            </Button>
          </div>
        </div>

        <div className={cn("min-w-0", compact ? "h-[160px]" : "h-[200px]")}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData96} margin={{ top: 5, right: 5, left: 0, bottom: 5 }} barCategoryGap={0}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" opacity={0.3} />
              <XAxis 
                dataKey="time" 
                tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 9, fontFamily: 'Inconsolata, monospace' }}
                axisLine={{ stroke: 'hsl(var(--border))' }}
                interval={11}
              />
              <YAxis 
                tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 9, fontFamily: 'Inconsolata, monospace' }}
                axisLine={{ stroke: 'hsl(var(--border))' }}
                width={35}
                label={{ value: 'kWh', angle: -90, position: 'insideLeft', style: { fill: 'hsl(var(--muted-foreground))', fontSize: 9 } }}
              />
              <Tooltip content={<ForecastTooltip96 />} />
              <Bar dataKey="load" radius={[1, 1, 0, 0]}>
                {chartData96.map((entry, index) => (
                  <Cell key={index} fill={TOD_COLOR_MAP[entry.tod] || TOD_COLOR_MAP['TOD-2']} opacity={0.85} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Totals */}
      <div className="flex items-center gap-4 text-xs pt-1">
        <div className="flex items-center gap-1.5">
          <span className="text-muted-foreground">Day Prediction:</span>
          <span className="font-semibold text-foreground tabular-nums">{formatNumber(currentDay.totalPredictedKwh)} kWh</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="text-muted-foreground">Historical Avg:</span>
          <span className="font-medium text-muted-foreground tabular-nums">{formatNumber(currentDay.totalHistoricalAvgKwh)} kWh</span>
        </div>
      </div>

      {/* Legend removed - now in right sidebar */}
    </div>
  );
}

// Export generate96Slots for use in EnergyRequest prefill
export { generate96Slots, mapToWinterTOD, WINTER_TOD };
