import { Card } from "@/components/ui/card";
import { PieChart, Pie, Cell, ResponsiveContainer, Legend, Tooltip } from "recharts";
import { DeliveryStatus } from "./types";

interface DeliveryStatusDonutProps {
  data: DeliveryStatus;
}

export function DeliveryStatusDonut({ data }: DeliveryStatusDonutProps) {
  const chartData = [
    { name: 'Confirmed', value: data.confirmed, color: 'hsl(142 76% 36%)' },
    { name: 'Partial', value: data.partiallyConfirmed, color: 'hsl(45 93% 47%)' },
    { name: 'Failed', value: data.failed, color: 'hsl(0 84% 60%)' }
  ];

  const total = data.scheduled;
  const confirmedPercent = Math.round((data.confirmed / total) * 100);

  return (
    <Card className="p-4 bg-card border-border/40">
      <div className="mb-2">
        <h3 className="font-semibold text-foreground">Delivery Status</h3>
        <p className="text-xs text-muted-foreground">Scheduled vs Confirmed Units</p>
      </div>

      <div className="flex items-center gap-4">
        <div className="h-[180px] w-[180px] relative">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={chartData}
                cx="50%"
                cy="50%"
                innerRadius={50}
                outerRadius={75}
                paddingAngle={2}
                dataKey="value"
              >
                {chartData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip
                contentStyle={{
                  backgroundColor: 'hsl(var(--card))',
                  border: '1px solid hsl(var(--border))',
                  borderRadius: '8px',
                  fontSize: '12px'
                }}
                formatter={(value: number) => [`${value.toLocaleString()} kWh`, '']}
              />
            </PieChart>
          </ResponsiveContainer>
          {/* Center text */}
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-2xl font-bold text-emerald-500">{confirmedPercent}%</span>
            <span className="text-xs text-muted-foreground">Confirmed</span>
          </div>
        </div>

        <div className="flex-1 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-emerald-500" />
              <span className="text-sm">Confirmed</span>
            </div>
            <span className="text-sm font-medium">{data.confirmed.toLocaleString()} kWh</span>
          </div>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-amber-500" />
              <span className="text-sm">Partial</span>
            </div>
            <span className="text-sm font-medium">{data.partiallyConfirmed.toLocaleString()} kWh</span>
          </div>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-red-500" />
              <span className="text-sm">Failed</span>
            </div>
            <span className="text-sm font-medium">{data.failed.toLocaleString()} kWh</span>
          </div>
          <div className="pt-2 border-t border-border">
            <div className="flex items-center justify-between text-muted-foreground">
              <span className="text-sm">Scheduled</span>
              <span className="text-sm font-medium">{data.scheduled.toLocaleString()} kWh</span>
            </div>
          </div>
        </div>
      </div>
    </Card>
  );
}
