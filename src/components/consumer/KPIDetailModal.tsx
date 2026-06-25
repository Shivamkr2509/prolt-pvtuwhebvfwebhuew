import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { 
  LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, 
  Tooltip, ResponsiveContainer, Legend 
} from "recharts";
import { HourlyUsage, DailyUsageWithSavings, MonthlyUsageWithSavings } from "./types";

interface KPIDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  type: 'today' | 'mtd' | 'ytd';
  hourlyData: HourlyUsage[];
  dailyData: DailyUsageWithSavings[];
  monthlyData: MonthlyUsageWithSavings[];
}

const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-card border border-border rounded-lg p-3 shadow-lg">
        <p className="font-medium text-foreground text-sm">{label}</p>
        {payload.map((entry: any, index: number) => (
          <p key={index} className="text-sm" style={{ color: entry.color }}>
            {entry.name}: {entry.name.includes('Savings') ? `₹${entry.value.toLocaleString()}` : `${entry.value.toLocaleString()} kWh`}
          </p>
        ))}
      </div>
    );
  }
  return null;
};

export function KPIDetailModal({ 
  isOpen, 
  onClose, 
  type, 
  hourlyData, 
  dailyData, 
  monthlyData 
}: KPIDetailModalProps) {
  const getTitleAndData = () => {
    switch (type) {
      case 'today':
        return {
          title: "Today's Usage (2-Hour Intervals)",
          data: hourlyData,
          xKey: 'interval',
          isLine: true
        };
      case 'mtd':
        return {
          title: "Month-to-Date Daily Usage",
          data: dailyData,
          xKey: 'dayLabel',
          isLine: false
        };
      case 'ytd':
        return {
          title: "Year-to-Date Monthly Usage",
          data: monthlyData,
          xKey: 'month',
          isLine: false
        };
    }
  };

  const { title, data, xKey, isLine } = getTitleAndData();

  const totalUsage = data.reduce((sum: number, d: any) => sum + d.kWh, 0);
  const totalSavings = data.reduce((sum: number, d: any) => sum + d.savingsRs, 0);

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-3xl">
        <DialogHeader>
          <DialogTitle className="text-lg font-semibold">{title}</DialogTitle>
        </DialogHeader>

        <div className="grid grid-cols-2 gap-4 mb-4">
          <div className="p-3 rounded-lg bg-muted/50">
            <p className="text-sm text-muted-foreground">Total Usage</p>
            <p className="text-xl font-bold text-foreground">
              {totalUsage >= 1000 ? `${(totalUsage / 1000).toFixed(1)}k` : totalUsage.toLocaleString()} kWh
            </p>
          </div>
          <div className="p-3 rounded-lg bg-emerald-500/10">
            <p className="text-sm text-muted-foreground">Total Savings</p>
            <p className="text-xl font-bold text-emerald-500">
              ₹{totalSavings >= 1000 ? `${(totalSavings / 1000).toFixed(1)}k` : totalSavings.toLocaleString()}
            </p>
          </div>
        </div>

        <div className="h-[300px]">
          <ResponsiveContainer width="100%" height="100%">
            {isLine ? (
              <LineChart data={data} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-border/30" />
                <XAxis 
                  dataKey={xKey} 
                  tick={{ fontSize: 10 }} 
                  className="text-muted-foreground"
                  angle={-45}
                  textAnchor="end"
                  height={60}
                />
                <YAxis 
                  yAxisId="left"
                  tick={{ fontSize: 11 }} 
                  className="text-muted-foreground"
                />
                <YAxis 
                  yAxisId="right"
                  orientation="right"
                  tick={{ fontSize: 11 }} 
                  className="text-muted-foreground"
                />
                <Tooltip content={<CustomTooltip />} />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Line
                  yAxisId="left"
                  type="monotone"
                  dataKey="kWh"
                  name="Usage (kWh)"
                  stroke="hsl(var(--primary))"
                  strokeWidth={2}
                  dot={{ fill: 'hsl(var(--primary))', r: 4 }}
                />
                <Line
                  yAxisId="right"
                  type="monotone"
                  dataKey="savingsRs"
                  name="Savings (₹)"
                  stroke="hsl(142.1 76.2% 36.3%)"
                  strokeWidth={2}
                  strokeDasharray="5 5"
                  dot={{ fill: 'hsl(142.1 76.2% 36.3%)', r: 4 }}
                />
              </LineChart>
            ) : (
              <BarChart data={data} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-border/30" />
                <XAxis 
                  dataKey={xKey} 
                  tick={{ fontSize: 10 }} 
                  className="text-muted-foreground"
                  angle={type === 'mtd' ? -45 : 0}
                  textAnchor={type === 'mtd' ? 'end' : 'middle'}
                  height={type === 'mtd' ? 60 : 30}
                />
                <YAxis 
                  yAxisId="left"
                  tick={{ fontSize: 11 }} 
                  className="text-muted-foreground"
                />
                <YAxis 
                  yAxisId="right"
                  orientation="right"
                  tick={{ fontSize: 11 }} 
                  className="text-muted-foreground"
                />
                <Tooltip content={<CustomTooltip />} />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar
                  yAxisId="left"
                  dataKey="kWh"
                  name="Usage (kWh)"
                  fill="hsl(var(--primary))"
                  radius={[4, 4, 0, 0]}
                />
                <Bar
                  yAxisId="right"
                  dataKey="savingsRs"
                  name="Savings (₹)"
                  fill="hsl(142.1 76.2% 36.3%)"
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            )}
          </ResponsiveContainer>
        </div>

        <p className="text-xs text-muted-foreground text-center mt-2">
          Savings calculated based on PROLT-optimized OA procurement vs standard DISCOM rates
        </p>
      </DialogContent>
    </Dialog>
  );
}
