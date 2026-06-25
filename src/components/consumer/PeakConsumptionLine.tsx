import { Card } from "@/components/ui/card";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { PeakConsumptionPoint } from "./types";

interface PeakConsumptionLineProps {
  data: PeakConsumptionPoint[];
}

export function PeakConsumptionLine({ data }: PeakConsumptionLineProps) {
  // Find highest peak for highlighting
  const maxPeak = Math.max(...data.map(d => d.peakKwh));
  
  const chartData = data.map(d => ({
    ...d,
    isMax: d.peakKwh === maxPeak
  }));

  return (
    <Card className="p-4 bg-card border-border/40">
      <div className="mb-4">
        <h3 className="font-semibold text-foreground">Peak Consumption Pattern</h3>
        <p className="text-xs text-muted-foreground">Daily peak demand this month</p>
      </div>

      <div className="h-[220px]">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={chartData} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" className="stroke-border/30" />
            <XAxis 
              dataKey="day" 
              tick={{ fontSize: 11 }} 
              className="text-muted-foreground"
              axisLine={{ className: "stroke-border" }}
            />
            <YAxis 
              tick={{ fontSize: 11 }} 
              className="text-muted-foreground"
              axisLine={{ className: "stroke-border" }}
              domain={['auto', 'auto']}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: 'hsl(var(--card))',
                border: '1px solid hsl(var(--border))',
                borderRadius: '8px',
                fontSize: '12px'
              }}
              content={({ active, payload }) => {
                if (active && payload && payload.length) {
                  const d = payload[0].payload as PeakConsumptionPoint;
                  return (
                    <div className="bg-card border border-border rounded-lg p-3 shadow-lg">
                      <p className="font-medium">Day {d.day}</p>
                      <p className="text-sm text-muted-foreground">{new Date(d.date).toLocaleDateString('en-IN', { weekday: 'short', month: 'short', day: 'numeric' })}</p>
                      <div className="mt-2 space-y-1">
                        <p className="text-sm">Peak: <span className="font-semibold text-primary">{d.peakKwh} kWh</span></p>
                        <p className="text-sm text-muted-foreground">Time: {d.peakTime}</p>
                      </div>
                    </div>
                  );
                }
                return null;
              }}
            />
            <Line
              type="monotone"
              dataKey="peakKwh"
              stroke="hsl(var(--primary))"
              strokeWidth={2}
              dot={{ fill: 'hsl(var(--primary))', strokeWidth: 0, r: 3 }}
              activeDot={{ r: 5, fill: 'hsl(var(--primary))' }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>

      {/* Pattern insights */}
      <div className="mt-3 flex gap-2 flex-wrap">
        <div className="px-2 py-1 rounded-full bg-primary/10 text-primary text-xs">
          Highest: {maxPeak} kWh
        </div>
        <div className="px-2 py-1 rounded-full bg-muted text-muted-foreground text-xs">
          Avg: {Math.round(data.reduce((sum, d) => sum + d.peakKwh, 0) / data.length)} kWh
        </div>
      </div>
    </Card>
  );
}
