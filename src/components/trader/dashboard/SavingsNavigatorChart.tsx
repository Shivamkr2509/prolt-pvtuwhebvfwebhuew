import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import {
  ComposedChart,
  Bar,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import { GroupedData, ConsumerAnalytics } from "../types";

interface SavingsNavigatorChartProps {
  data: GroupedData[] | ConsumerAnalytics[];
  groupingMode: 'portfolio' | 'state' | 'discom' | 'category';
}

const formatCurrency = (value: number): string => {
  if (value >= 10000000) {
    return `₹${(value / 10000000).toFixed(1)}Cr`;
  } else if (value >= 100000) {
    return `₹${(value / 100000).toFixed(1)}L`;
  } else if (value >= 1000) {
    return `₹${(value / 1000).toFixed(0)}K`;
  }
  return `₹${value.toFixed(0)}`;
};

const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-popover border border-border rounded-lg p-3 shadow-lg">
        <p className="font-medium text-foreground mb-2">{label}</p>
        {payload.map((entry: any, index: number) => (
          <p key={index} className="text-sm" style={{ color: entry.color }}>
            {entry.name}: {entry.name.includes('%') ? `${entry.value.toFixed(1)}%` : formatCurrency(entry.value)}
          </p>
        ))}
      </div>
    );
  }
  return null;
};

export function SavingsNavigatorChart({ data, groupingMode }: SavingsNavigatorChartProps) {
  const [showTopTen, setShowTopTen] = useState(false);

  // Transform data for chart
  const chartData = data.map((item) => {
    const name = 'consumerName' in item ? item.consumerName : item.name;
    return {
      name: name.length > 15 ? name.substring(0, 15) + '...' : name,
      fullName: name,
      actualSpend: item.actualSpend,
      recommendedSpend: item.recommendedSpend,
      savingsPercent: item.savingsPercent,
    };
  });

  // Sort by savings and optionally show top 10
  const sortedData = [...chartData].sort((a, b) => b.savingsPercent - a.savingsPercent);
  const displayData = showTopTen ? sortedData.slice(0, 10) : sortedData;

  return (
    <Card className="p-6 bg-card border-border/40">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h3 className="text-lg font-semibold text-foreground">Portfolio Savings Navigator</h3>
          <p className="text-sm text-muted-foreground">
            Actual vs Prolt-Recommended spend by {groupingMode === 'portfolio' ? 'consumer' : groupingMode}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Switch 
            id="top-ten" 
            checked={showTopTen} 
            onCheckedChange={setShowTopTen} 
          />
          <Label htmlFor="top-ten" className="text-sm text-muted-foreground cursor-pointer">
            Show top 10 highest opportunity
          </Label>
        </div>
      </div>

      <div className="h-[350px]">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={displayData} margin={{ top: 20, right: 30, left: 20, bottom: 60 }}>
            <CartesianGrid strokeDasharray="3 3" className="stroke-border/30" />
            <XAxis 
              dataKey="name" 
              tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 11 }}
              angle={-45}
              textAnchor="end"
              height={80}
              interval={0}
            />
            <YAxis 
              yAxisId="left"
              tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 11 }}
              tickFormatter={(value) => formatCurrency(value)}
            />
            <YAxis 
              yAxisId="right" 
              orientation="right"
              tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 11 }}
              tickFormatter={(value) => `${value}%`}
              domain={[0, 'auto']}
            />
            <Tooltip content={<CustomTooltip />} />
            <Legend 
              wrapperStyle={{ paddingTop: '20px' }}
              formatter={(value) => <span className="text-foreground text-sm">{value}</span>}
            />
            <Bar 
              yAxisId="left"
              dataKey="actualSpend" 
              name="Actual Spend" 
              fill="hsl(var(--muted-foreground))" 
              radius={[4, 4, 0, 0]}
              opacity={0.7}
            />
            <Bar 
              yAxisId="left"
              dataKey="recommendedSpend" 
              name="Prolt Recommended" 
              fill="hsl(var(--secondary))" 
              radius={[4, 4, 0, 0]}
            />
            <Line 
              yAxisId="right"
              type="monotone" 
              dataKey="savingsPercent" 
              name="Savings %" 
              stroke="hsl(142, 76%, 36%)"
              strokeWidth={2}
              dot={{ fill: 'hsl(142, 76%, 36%)', strokeWidth: 2 }}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </Card>
  );
}
