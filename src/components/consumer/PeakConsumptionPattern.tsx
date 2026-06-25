import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from "recharts";
import { PeakPatternData } from "./types";
import { TrendingUp } from "lucide-react";

interface PeakConsumptionPatternProps {
  dayData: PeakPatternData[];
  weekData: PeakPatternData[];
  monthData: PeakPatternData[];
}

type ViewMode = 'day' | 'week' | 'month';

const CustomTooltip = ({ active, payload, label, viewMode }: any) => {
  if (active && payload && payload.length) {
    const data = payload[0].payload;
    const prefix = viewMode === 'day' ? 'Time' : viewMode === 'week' ? 'Day' : 'Month';
    return (
      <div className="bg-card border border-border rounded-lg p-3 shadow-lg">
        <p className="font-medium text-foreground text-sm">{prefix}: {label}</p>
        <p className="text-sm text-primary">
          Usage: {data.kWh.toLocaleString()} kWh
        </p>
        {data.isMax && (
          <p className="text-xs text-amber-500 font-medium mt-1">⚡ Peak consumption</p>
        )}
      </div>
    );
  }
  return null;
};

export function PeakConsumptionPattern({ dayData, weekData, monthData }: PeakConsumptionPatternProps) {
  const [viewMode, setViewMode] = useState<ViewMode>('day');

  const getData = () => {
    switch (viewMode) {
      case 'day': return dayData;
      case 'week': return weekData;
      case 'month': return monthData;
    }
  };

  const data = getData();
  const peakItem = data.find(d => d.isMax);
  const peakLabel = viewMode === 'day' ? 'Peak Time' : viewMode === 'week' ? 'Peak Day' : 'Peak Month';

  return (
    <Card className="p-4 bg-card border-border/40">
      <div className="flex items-start justify-between mb-4">
        <div>
          <h3 className="font-semibold text-foreground">Peak Consumption Pattern</h3>
          <p className="text-xs text-muted-foreground">Identify your highest usage periods</p>
        </div>
        <div className="flex gap-1">
          {(['day', 'week', 'month'] as ViewMode[]).map((mode) => (
            <Button
              key={mode}
              variant={viewMode === mode ? 'default' : 'outline'}
              size="sm"
              onClick={() => setViewMode(mode)}
              className="text-xs px-3"
            >
              {mode.charAt(0).toUpperCase() + mode.slice(1)}
            </Button>
          ))}
        </div>
      </div>

      <div className="h-[200px]">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" className="stroke-border/30" />
            <XAxis 
              dataKey="label" 
              tick={{ fontSize: 10 }} 
              className="text-muted-foreground"
              interval={viewMode === 'day' ? 1 : 0}
            />
            <YAxis 
              tick={{ fontSize: 11 }} 
              className="text-muted-foreground"
            />
            <Tooltip content={<CustomTooltip viewMode={viewMode} />} />
            <Bar dataKey="kWh" radius={[4, 4, 0, 0]}>
              {data.map((entry, index) => (
                <Cell 
                  key={`cell-${index}`} 
                  fill={entry.isMax ? 'hsl(var(--destructive))' : 'hsl(var(--primary))'}
                />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Peak Summary Badge */}
      {peakItem && (
        <div className="mt-4 p-3 rounded-lg bg-destructive/10 border border-destructive/20 flex items-center gap-3">
          <TrendingUp className="w-5 h-5 text-destructive" />
          <div>
            <p className="text-sm font-medium text-foreground">
              {peakLabel}: <span className="text-destructive">{peakItem.label}</span>
            </p>
            <p className="text-xs text-muted-foreground">
              {peakItem.kWh.toLocaleString()} kWh consumed
            </p>
          </div>
        </div>
      )}
    </Card>
  );
}
