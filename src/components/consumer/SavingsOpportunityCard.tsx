import { Card } from "@/components/ui/card";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";
import { MarketPriceSlot } from "./types";
import { TrendingDown, Clock } from "lucide-react";

interface SavingsOpportunityCardProps {
  data: MarketPriceSlot[];
  totalOpportunity: number;
}

const CustomTooltip = ({ active, payload }: any) => {
  if (active && payload && payload.length) {
    const d = payload[0].payload as MarketPriceSlot;
    return (
      <div className="bg-card border border-border rounded-lg p-3 shadow-lg">
        <p className="font-medium text-foreground text-sm">{d.dayLabel}</p>
        <p className="text-sm text-sky-600 dark:text-sky-400 mt-1">
          {d.lowestSlotTime} expected price
        </p>
        <p className="text-lg font-semibold text-sky-600 dark:text-sky-400">
          ₹{d.lowestPrice.toLocaleString()}/MWh
        </p>
      </div>
    );
  }
  return null;
};

export function SavingsOpportunityCard({ data, totalOpportunity }: SavingsOpportunityCardProps) {
  const formatCurrency = (num: number | undefined) => {
    if (num === undefined || num === null) return '0';
    if (num >= 100000) return `${(num / 100000).toFixed(1)}L`;
    if (num >= 1000) return `${(num / 1000).toFixed(0)}k`;
    return num.toLocaleString();
  };

  // Fallback if data is empty or undefined
  if (!data || data.length === 0) {
    return null;
  }

  return (
    <Card className="p-6 bg-gradient-to-br from-sky-500/10 via-card to-card border-sky-500/20 dark:from-sky-500/15 dark:border-sky-500/30">
      <div className="flex items-center gap-2 mb-4">
        <div className="p-2 rounded-lg bg-sky-500/20 dark:bg-sky-500/30">
          <TrendingDown className="w-5 h-5 text-sky-600 dark:text-sky-400" />
        </div>
        <h3 className="font-semibold text-foreground">Savings Opportunity</h3>
        <div className="flex items-center gap-1 px-2 py-1 rounded-full bg-sky-500/10 dark:bg-sky-500/20 text-sky-600 dark:text-sky-400 text-xs ml-auto">
          <Clock className="w-3 h-3" />
          <span>Market Intelligence</span>
        </div>
      </div>

      {/* Large Value Display */}
      <div className="text-center py-6">
        <p className="text-4xl font-bold text-sky-600 dark:text-sky-400">
          ₹{formatCurrency(totalOpportunity)}
        </p>
        <p className="text-lg text-foreground mt-2">
          potential market opportunity next 7 days
        </p>
        <p className="text-sm text-muted-foreground mt-2 max-w-xs mx-auto">
          Based on forecasted market prices only
        </p>
      </div>

      {/* Day-wise Bar Chart - Lowest price slots */}
      <div className="h-[120px] mt-4">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
            <XAxis 
              dataKey="dayLabel" 
              tick={{ fontSize: 10 }} 
              className="text-muted-foreground"
            />
            <YAxis 
              tick={{ fontSize: 10 }} 
              className="text-muted-foreground"
              tickFormatter={(value) => value >= 1000 ? `${(value/1000).toFixed(1)}k` : value}
              label={{ value: '₹/MWh', angle: -90, position: 'insideLeft', fontSize: 9, className: 'fill-muted-foreground' }}
            />
            <Tooltip content={<CustomTooltip />} />
            <Bar 
              dataKey="lowestPrice" 
              fill="hsl(199 89% 48%)" 
              radius={[4, 4, 0, 0]}
              className="fill-sky-500 dark:fill-sky-400"
            />
          </BarChart>
        </ResponsiveContainer>
      </div>

      <p className="text-xs text-center text-muted-foreground mt-4">
        Lowest price slots per day • Market opportunity exists in these windows
      </p>
    </Card>
  );
}
