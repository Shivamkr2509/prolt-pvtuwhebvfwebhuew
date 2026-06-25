import { Card } from "@/components/ui/card";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from "recharts";
import { DailyConsumption } from "./types";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { FullscreenChartWrapper } from "@/components/ui/fullscreen-chart-wrapper";

interface EnergyConsumptionChartProps {
  data: DailyConsumption[];
}

export function EnergyConsumptionChart({ data }: EnergyConsumptionChartProps) {
  const [view, setView] = useState<'day' | 'week'>('day');

  // Format data for chart
  const chartData = data.map((d, index) => ({
    ...d,
    day: new Date(d.date).getDate(),
    label: `${new Date(d.date).getDate()}`
  }));

  // Weekly aggregation
  const weeklyData = [];
  for (let i = 0; i < chartData.length; i += 7) {
    const weekSlice = chartData.slice(i, Math.min(i + 7, chartData.length));
    if (weekSlice.length > 0) {
      weeklyData.push({
        label: `Week ${Math.floor(i / 7) + 1}`,
        discomUnits: weekSlice.reduce((sum, d) => sum + d.discomUnits, 0),
        oaUnits: weekSlice.reduce((sum, d) => sum + d.oaUnits, 0),
        totalUnits: weekSlice.reduce((sum, d) => sum + d.totalUnits, 0)
      });
    }
  }

  const displayData = view === 'week' ? weeklyData : chartData;

  const ChartContent = ({ className }: { className?: string }) => (
    <div className={className}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={displayData} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" className="stroke-border/30" />
          <XAxis 
            dataKey="label" 
            tick={{ fontSize: 14 }} 
            className="text-muted-foreground"
            axisLine={{ className: "stroke-border" }}
          />
          <YAxis 
            tick={{ fontSize: 14 }} 
            className="text-muted-foreground"
            axisLine={{ className: "stroke-border" }}
            tickFormatter={(value) => `${(value / 1000).toFixed(0)}k`}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: 'hsl(var(--card))',
              border: '1px solid hsl(var(--border))',
              borderRadius: '8px',
              fontSize: '14px'
            }}
            formatter={(value: number, name: string) => [
              `${value.toLocaleString()} kWh`,
              name === 'discomUnits' ? 'DISCOM' : 'Open Access'
            ]}
          />
          <Legend 
            wrapperStyle={{ fontSize: '14px' }}
            formatter={(value) => value === 'discomUnits' ? 'DISCOM' : 'Open Access'}
          />
          <Area
            type="monotone"
            dataKey="discomUnits"
            stackId="1"
            stroke="hsl(var(--chart-2))"
            fill="hsl(var(--chart-2))"
            fillOpacity={0.6}
          />
          <Area
            type="monotone"
            dataKey="oaUnits"
            stackId="1"
            stroke="hsl(142 76% 36%)"
            fill="hsl(142 76% 36%)"
            fillOpacity={0.6}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );

  return (
    <Card className="p-4 bg-card border-border/40">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="font-semibold text-foreground">Energy Consumption</h3>
          <p className="text-small text-muted-foreground">DISCOM vs Open Access split</p>
        </div>
        <div className="flex gap-1">
          <Button
            variant={view === 'day' ? 'secondary' : 'ghost'}
            size="sm"
            onClick={() => setView('day')}
          >
            Day
          </Button>
          <Button
            variant={view === 'week' ? 'secondary' : 'ghost'}
            size="sm"
            onClick={() => setView('week')}
          >
            Week
          </Button>
        </div>
      </div>
      
      <FullscreenChartWrapper title="Energy Consumption">
        <ChartContent className="h-[280px]" />
      </FullscreenChartWrapper>
    </Card>
  );
}
