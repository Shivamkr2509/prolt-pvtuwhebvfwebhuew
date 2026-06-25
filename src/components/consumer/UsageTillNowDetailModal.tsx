import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { TodayUsageDetail, OAExecutionStatus } from "./types";
import { Card } from "@/components/ui/card";
import { Zap, IndianRupee, CheckCircle2, BarChart3, TrendingDown, X } from "lucide-react";
import { useState } from "react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell, Legend } from "recharts";
import { Button } from "@/components/ui/button";

interface UsageTillNowDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  data: TodayUsageDetail;
}

const getStatusColor = (status: OAExecutionStatus): string => {
  switch (status) {
    case 'confirmed': return 'hsl(142, 71%, 45%)';      // Green
    case 'partial': return 'hsl(45, 93%, 47%)';         // Yellow
    case 'failed': return 'hsl(0, 84%, 60%)';           // Red
    case 'discom-only': return 'hsl(215, 14%, 45%)';    // Grey
  }
};

const getStatusLabel = (status: OAExecutionStatus): string => {
  switch (status) {
    case 'confirmed': return 'Confirmed OA';
    case 'partial': return 'Partial OA';
    case 'failed': return 'Failed OA';
    case 'discom-only': return 'DISCOM Only';
  }
};

const formatCurrency = (num: number): string => {
  if (num >= 100000) return `₹${(num / 100000).toFixed(1)}L`;
  if (num >= 1000) return `₹${(num / 1000).toFixed(0)}k`;
  return `₹${num.toLocaleString()}`;
};

const formatNumber = (num: number): string => {
  if (num >= 1000) return `${(num / 1000).toFixed(1)}k`;
  return num.toLocaleString();
};

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{
    payload: {
      slotLabel: string;
      usageKwh: number;
      bidPlacedKwh: number;
      bidPricePerMwh: number;
      confirmedLoadKwh: number;
      executionStatus: OAExecutionStatus;
      savingsRs: number;
    };
  }>;
}

const CustomTooltip = ({ active, payload }: CustomTooltipProps) => {
  if (!active || !payload || !payload.length) return null;
  
  const data = payload[0].payload;
  const statusColor = getStatusColor(data.executionStatus);
  
  return (
    <div className="bg-popover border border-border rounded-lg p-3 shadow-lg min-w-[200px]">
      <div className="flex items-center justify-between mb-2">
        <span className="font-semibold text-foreground">{data.slotLabel}</span>
        <span 
          className="text-xs px-2 py-0.5 rounded-full font-medium"
          style={{ backgroundColor: `${statusColor}20`, color: statusColor }}
        >
          {getStatusLabel(data.executionStatus)}
        </span>
      </div>
      <div className="space-y-1.5 text-sm">
        <div className="flex justify-between">
          <span className="text-muted-foreground">Usage</span>
          <span className="font-medium text-foreground">{data.usageKwh.toFixed(1)} kWh</span>
        </div>
        <div className="flex justify-between">
          <span className="text-muted-foreground">Bid Placed</span>
          <span className="font-medium text-foreground">
            {data.bidPlacedKwh.toFixed(1)} kWh @ ₹{data.bidPricePerMwh}/MWh
          </span>
        </div>
        <div className="flex justify-between">
          <span className="text-muted-foreground">Confirmed Load</span>
          <span className="font-medium text-foreground">{data.confirmedLoadKwh.toFixed(1)} kWh</span>
        </div>
        <div className="flex justify-between pt-1 border-t border-border">
          <span className="text-muted-foreground">Savings</span>
          <span className="font-semibold text-emerald-500">{formatCurrency(data.savingsRs)}</span>
        </div>
      </div>
    </div>
  );
};

export function UsageTillNowDetailModal({ isOpen, onClose, data }: UsageTillNowDetailModalProps) {
  const [viewMode, setViewMode] = useState<'15-min' | '2-hour'>('15-min');
  
  if (!data) return null;
  
  // Aggregate data for 2-hour view
  const getChartData = () => {
    if (viewMode === '15-min') {
      return data.slots;
    }
    
    // Aggregate into 2-hour buckets
    const buckets: Record<string, typeof data.slots> = {};
    data.slots.forEach(slot => {
      const hour = parseInt(slot.slotStart.split(':')[0]);
      const bucketHour = Math.floor(hour / 2) * 2;
      const bucketKey = `${bucketHour.toString().padStart(2, '0')}:00-${(bucketHour + 2).toString().padStart(2, '0')}:00`;
      
      if (!buckets[bucketKey]) {
        buckets[bucketKey] = [];
      }
      buckets[bucketKey].push(slot);
    });
    
    return Object.entries(buckets).map(([key, slots]) => {
      const totalUsage = slots.reduce((sum, s) => sum + s.usageKwh, 0);
      const totalBid = slots.reduce((sum, s) => sum + s.bidPlacedKwh, 0);
      const totalConfirmed = slots.reduce((sum, s) => sum + s.confirmedLoadKwh, 0);
      const totalSavings = slots.reduce((sum, s) => sum + s.savingsRs, 0);
      const avgPrice = slots.length > 0 
        ? slots.reduce((sum, s) => sum + s.bidPricePerMwh, 0) / slots.length 
        : 0;
      
      // Determine dominant status
      const statusCounts = slots.reduce((acc, s) => {
        acc[s.executionStatus] = (acc[s.executionStatus] || 0) + 1;
        return acc;
      }, {} as Record<OAExecutionStatus, number>);
      
      const dominantStatus = Object.entries(statusCounts).sort((a, b) => b[1] - a[1])[0][0] as OAExecutionStatus;
      
      return {
        slotStart: key.split('-')[0],
        slotEnd: key.split('-')[1],
        slotLabel: key,
        usageKwh: totalUsage,
        bidPlacedKwh: totalBid,
        bidPricePerMwh: Math.round(avgPrice),
        confirmedLoadKwh: totalConfirmed,
        executionStatus: dominantStatus,
        savingsRs: totalSavings
      };
    });
  };
  
  const chartData = getChartData();

  const summaryCards = [
    {
      icon: Zap,
      label: 'Total Usage Till Now',
      value: `${formatNumber(data.totalUsageTillNow)} kWh`,
      color: 'text-primary'
    },
    {
      icon: IndianRupee,
      label: 'Total Savings Till Now',
      value: formatCurrency(data.totalSavingsTillNow),
      color: 'text-emerald-500'
    },
    {
      icon: CheckCircle2,
      label: 'Confirmed OA Energy',
      value: `${formatNumber(data.confirmedOAEnergy)} kWh`,
      color: 'text-primary'
    },
    {
      icon: BarChart3,
      label: 'Total Bid Amount Today',
      value: formatCurrency(data.totalBidAmountToday),
      color: 'text-foreground'
    }
  ];

  const legendItems = [
    { status: 'confirmed' as OAExecutionStatus, label: 'Confirmed OA' },
    { status: 'partial' as OAExecutionStatus, label: 'Partial' },
    { status: 'failed' as OAExecutionStatus, label: 'Failed' },
    { status: 'discom-only' as OAExecutionStatus, label: 'DISCOM only' }
  ];

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader className="flex flex-row items-center justify-between">
          <DialogTitle className="text-lg font-semibold">
            Today's Energy Usage — {viewMode === '15-min' ? '15 Minute' : '2 Hour'} Breakdown
          </DialogTitle>
        </DialogHeader>
        
        {/* Summary Strip */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-4">
          {summaryCards.map((card, index) => (
            <Card key={index} className="p-3 bg-card/50 border-border/40">
              <div className="flex items-center gap-2 mb-1">
                <card.icon className={`w-4 h-4 ${card.color}`} />
                <span className="text-xs text-muted-foreground">{card.label}</span>
              </div>
              <p className={`text-lg font-bold ${card.color}`}>{card.value}</p>
            </Card>
          ))}
        </div>

        {/* Toggle Controls */}
        <div className="flex items-center gap-2 mt-4">
          <span className="text-sm text-muted-foreground">View:</span>
          <div className="flex rounded-lg border border-border overflow-hidden">
            <button
              onClick={() => setViewMode('15-min')}
              className={`px-3 py-1.5 text-sm font-medium transition-colors ${
                viewMode === '15-min' 
                  ? 'bg-primary text-primary-foreground' 
                  : 'bg-background hover:bg-muted'
              }`}
            >
              15-min
            </button>
            <button
              onClick={() => setViewMode('2-hour')}
              className={`px-3 py-1.5 text-sm font-medium transition-colors ${
                viewMode === '2-hour' 
                  ? 'bg-primary text-primary-foreground' 
                  : 'bg-background hover:bg-muted'
              }`}
            >
              2-hour
            </button>
          </div>
        </div>

        {/* Bar Chart */}
        <div className="mt-4 h-[280px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
              <XAxis 
                dataKey="slotStart" 
                tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }}
                tickLine={false}
                axisLine={{ stroke: 'hsl(var(--border))' }}
                interval={viewMode === '15-min' ? 3 : 0}
              />
              <YAxis 
                tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }}
                tickLine={false}
                axisLine={{ stroke: 'hsl(var(--border))' }}
                tickFormatter={(value) => `${value}`}
                label={{ 
                  value: 'kWh', 
                  angle: -90, 
                  position: 'insideLeft', 
                  style: { textAnchor: 'middle', fill: 'hsl(var(--muted-foreground))', fontSize: 11 } 
                }}
              />
              <Tooltip content={<CustomTooltip />} />
              <Bar dataKey="usageKwh" radius={[4, 4, 0, 0]}>
                {chartData.map((entry, index) => (
                  <Cell 
                    key={`cell-${index}`} 
                    fill={getStatusColor(entry.executionStatus)} 
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Legend */}
        <div className="flex items-center justify-center gap-6 mt-2">
          {legendItems.map((item) => (
            <div key={item.status} className="flex items-center gap-1.5">
              <div 
                className="w-3 h-3 rounded-sm"
                style={{ backgroundColor: getStatusColor(item.status) }}
              />
              <span className="text-xs text-muted-foreground">{item.label}</span>
            </div>
          ))}
        </div>

        {/* Secondary Insights */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-4">
          <Card className="p-3 bg-card/50 border-border/40">
            <div className="flex items-center gap-2">
              <div className="p-1.5 rounded-lg bg-amber-500/10">
                <Zap className="w-4 h-4 text-amber-500" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Highest Usage</p>
                <p className="font-semibold text-foreground">
                  {data.highestUsageSlot.time} • {data.highestUsageSlot.kWh.toFixed(1)} kWh
                </p>
              </div>
            </div>
          </Card>
          <Card className="p-3 bg-card/50 border-border/40">
            <div className="flex items-center gap-2">
              <div className="p-1.5 rounded-lg bg-emerald-500/10">
                <TrendingDown className="w-4 h-4 text-emerald-500" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Lowest Price Slot</p>
                <p className="font-semibold text-foreground">
                  {data.lowestPriceSlot.time} • ₹{data.lowestPriceSlot.price.toLocaleString()}/MWh
                </p>
              </div>
            </div>
          </Card>
        </div>
      </DialogContent>
    </Dialog>
  );
}
