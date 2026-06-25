import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { MonthlyUsageDetail, OAExecutionStatus } from "./types";
import { X, Zap, TrendingUp, Calendar, IndianRupee } from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
  Legend
} from "recharts";

interface DailyConsumptionDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  data: MonthlyUsageDetail;
}

const getBarColor = (oaSharePercent: number, executionStatus: OAExecutionStatus): string => {
  if (executionStatus === 'failed') {
    return 'hsl(0, 84%, 60%)'; // Red
  }
  if (oaSharePercent >= 50) {
    return 'hsl(142, 71%, 45%)'; // Green - High OA
  }
  return 'hsl(215, 14%, 45%)'; // Grey - Mostly DISCOM
};

const getStatusLabel = (oaSharePercent: number, executionStatus: OAExecutionStatus): string => {
  if (executionStatus === 'failed') return 'High Failure';
  if (oaSharePercent >= 50) return 'High OA';
  return 'Mostly DISCOM';
};

const CustomTooltip = ({ active, payload }: any) => {
  if (!active || !payload || !payload.length) return null;

  const data = payload[0].payload;
  const statusColor = getBarColor(data.oaSharePercent, data.executionStatus);
  const statusLabel = getStatusLabel(data.oaSharePercent, data.executionStatus);

  return (
    <div className="bg-card border border-border rounded-lg p-3 shadow-lg min-w-[200px]">
      <div className="flex items-center justify-between mb-2">
        <span className="font-semibold text-foreground">{data.dayLabel}</span>
        <span 
          className="text-xs px-2 py-0.5 rounded-full font-medium"
          style={{ backgroundColor: `${statusColor}20`, color: statusColor }}
        >
          {statusLabel}
        </span>
      </div>
      
      <div className="space-y-1 text-sm">
        <div className="flex justify-between">
          <span className="text-muted-foreground">Total Usage</span>
          <span className="text-foreground font-medium">{data.usageKwh.toLocaleString()} kWh</span>
        </div>
        <div className="flex justify-between">
          <span className="text-muted-foreground">Bid Placed</span>
          <span className="text-foreground">{data.bidPlacedKwh.toLocaleString()} kWh @ ₹{data.avgBidPricePerMwh}/MWh</span>
        </div>
        <div className="flex justify-between">
          <span className="text-muted-foreground">Confirmed OA Load</span>
          <span className="text-foreground">{data.confirmedLoadKwh.toLocaleString()} kWh</span>
        </div>
        <div className="flex justify-between">
          <span className="text-muted-foreground">OA Share</span>
          <span className="text-foreground">{data.oaSharePercent}%</span>
        </div>
        <div className="flex justify-between pt-1 border-t border-border/50">
          <span className="text-muted-foreground">Savings</span>
          <span className="text-emerald-500 font-semibold">₹{data.savingsRs.toLocaleString()}</span>
        </div>
      </div>
    </div>
  );
};

export function DailyConsumptionDetailModal({ isOpen, onClose, data }: DailyConsumptionDetailModalProps) {
  const formatNumber = (num: number) => {
    if (num >= 100000) return `${(num / 100000).toFixed(1)}L`;
    if (num >= 1000) return `${(num / 1000).toFixed(1)}k`;
    return num.toLocaleString();
  };

  const formatCurrency = (num: number) => {
    if (num >= 100000) return `₹${(num / 100000).toFixed(1)}L`;
    if (num >= 1000) return `₹${(num / 1000).toFixed(1)}k`;
    return `₹${num.toLocaleString()}`;
  };

  const currentMonth = new Date().toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });

  const summaryCards = [
    {
      icon: Zap,
      label: 'Total Monthly Usage',
      value: `${formatNumber(data.totalMonthlyUsage)} kWh`
    },
    {
      icon: IndianRupee,
      label: 'Savings This Month',
      value: formatCurrency(data.savingsThisMonth),
      isPositive: true
    },
    {
      icon: TrendingUp,
      label: 'Confirmed OA Energy',
      value: `${formatNumber(data.confirmedOAEnergy)} kWh`
    },
    {
      icon: Calendar,
      label: 'Total Bid Amount',
      value: formatCurrency(data.totalBidAmountMonth)
    }
  ];

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto bg-card border-border">
        <DialogHeader className="flex flex-row items-center justify-between">
          <div>
            <DialogTitle className="text-xl font-bold text-foreground">
              Daily Energy Usage — {currentMonth}
            </DialogTitle>
            <p className="text-sm text-muted-foreground mt-1">Day-wise breakdown with OA execution status</p>
          </div>
          <Button
            variant="ghost"
            size="icon"
            onClick={onClose}
            className="h-8 w-8"
          >
            <X className="h-4 w-4" />
          </Button>
        </DialogHeader>

        {/* Summary Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mt-4">
          {summaryCards.map((card, index) => (
            <Card key={index} className="p-3 bg-background/50 border-border/40">
              <div className="flex items-center gap-2 mb-1">
                <card.icon className="w-4 h-4 text-primary" />
                <span className="text-xs text-muted-foreground">{card.label}</span>
              </div>
              <p className={`text-lg font-bold ${card.isPositive ? 'text-emerald-500' : 'text-foreground'}`}>
                {card.value}
              </p>
            </Card>
          ))}
        </div>

        {/* Chart */}
        <div className="mt-6">
          <div className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.days} margin={{ top: 20, right: 20, left: 20, bottom: 60 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" opacity={0.3} />
                <XAxis 
                  dataKey="dayLabel" 
                  stroke="hsl(var(--muted-foreground))"
                  tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 10 }}
                  angle={-45}
                  textAnchor="end"
                  height={60}
                  interval={0}
                />
                <YAxis 
                  stroke="hsl(var(--muted-foreground))"
                  tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 11 }}
                  tickFormatter={(value) => `${value}`}
                  label={{ 
                    value: 'kWh', 
                    angle: -90, 
                    position: 'insideLeft',
                    fill: 'hsl(var(--muted-foreground))',
                    fontSize: 12
                  }}
                />
                <Tooltip content={<CustomTooltip />} />
                <Bar 
                  dataKey="usageKwh" 
                  radius={[4, 4, 0, 0]}
                  maxBarSize={30}
                >
                  {data.days.map((entry, index) => (
                    <Cell 
                      key={`cell-${index}`} 
                      fill={getBarColor(entry.oaSharePercent, entry.executionStatus)} 
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Legend */}
          <div className="flex items-center justify-center gap-6 mt-4">
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-sm" style={{ backgroundColor: 'hsl(142, 71%, 45%)' }} />
              <span className="text-xs text-muted-foreground">High OA (≥50%)</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-sm" style={{ backgroundColor: 'hsl(215, 14%, 45%)' }} />
              <span className="text-xs text-muted-foreground">Mostly DISCOM</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-sm" style={{ backgroundColor: 'hsl(0, 84%, 60%)' }} />
              <span className="text-xs text-muted-foreground">High Failure</span>
            </div>
          </div>
        </div>

        {/* Secondary Insights */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-6">
          <Card className="p-4 bg-background/50 border-border/40">
            <div className="flex items-center gap-2 mb-2">
              <Zap className="w-4 h-4 text-amber-500" />
              <span className="text-sm font-medium text-foreground">Peak Consumption Day</span>
            </div>
            <p className="text-lg font-bold text-foreground">{data.peakConsumptionDay.date}</p>
            <p className="text-sm text-muted-foreground">{formatNumber(data.peakConsumptionDay.kWh)} kWh</p>
          </Card>

          <Card className="p-4 bg-background/50 border-border/40">
            <div className="flex items-center gap-2 mb-2">
              <TrendingUp className="w-4 h-4 text-emerald-500" />
              <span className="text-sm font-medium text-foreground">Best Savings Day</span>
            </div>
            <p className="text-lg font-bold text-emerald-500">{data.bestSavingsDay.date}</p>
            <p className="text-sm text-muted-foreground">{formatCurrency(data.bestSavingsDay.savingsRs)} saved</p>
          </Card>
        </div>
      </DialogContent>
    </Dialog>
  );
}