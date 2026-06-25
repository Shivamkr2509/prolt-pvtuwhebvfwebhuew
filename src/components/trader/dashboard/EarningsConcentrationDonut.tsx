import { Card } from "@/components/ui/card";
import { Info } from "lucide-react";
import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  Legend,
} from "recharts";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { ProfitCustomerData } from "../types";

interface EarningsConcentrationDonutProps {
  customers: ProfitCustomerData[];
}

const COLORS = ['#4CAF50', '#2196F3', '#FFC107', '#9C27B0', '#FF5722', '#00BCD4', '#795548', '#607D8B'];

const CustomTooltip = ({ active, payload }: any) => {
  if (active && payload && payload.length) {
    const data = payload[0].payload;
    return (
      <div className="bg-cockpit-border border border-cockpit-hover rounded-lg p-3 shadow-xl">
        <p className="text-foreground font-medium text-sm mb-1">{data.name}</p>
        <div className="space-y-1">
          <div className="flex items-center justify-between gap-4">
            <span className="text-muted-foreground text-xs">Earnings</span>
            <span className="text-cockpit-profit font-medium text-sm">
              ₹{data.value >= 100000 ? `${(data.value / 100000).toFixed(1)}L` : `${(data.value / 1000).toFixed(1)}K`}
            </span>
          </div>
          <div className="flex items-center justify-between gap-4">
            <span className="text-muted-foreground text-xs">Share</span>
            <span className="text-white font-medium text-sm">{data.percent.toFixed(1)}%</span>
          </div>
        </div>
      </div>
    );
  }
  return null;
};

export function EarningsConcentrationDonut({ customers }: EarningsConcentrationDonutProps) {
  // Sort by earnings and take top 8
  const sortedCustomers = [...customers].sort((a, b) => b.yourEarnings - a.yourEarnings);
  const topCustomers = sortedCustomers.slice(0, 7);
  const othersEarnings = sortedCustomers.slice(7).reduce((sum, c) => sum + c.yourEarnings, 0);
  const totalEarnings = customers.reduce((sum, c) => sum + c.yourEarnings, 0);

  const chartData = [
    ...topCustomers.map(c => ({
      name: c.name.length > 15 ? c.name.substring(0, 15) + '...' : c.name,
      fullName: c.name,
      value: c.yourEarnings,
      percent: (c.yourEarnings / totalEarnings) * 100,
    })),
    ...(othersEarnings > 0 ? [{
      name: 'Others',
      fullName: 'Other Customers',
      value: othersEarnings,
      percent: (othersEarnings / totalEarnings) * 100,
    }] : []),
  ];

  // Calculate concentration metrics
  const top3Share = sortedCustomers.slice(0, 3).reduce((sum, c) => sum + c.yourEarnings, 0) / totalEarnings * 100;
  const isConcentrated = top3Share > 60;

  return (
    <Card className="bg-cockpit-card border-cockpit-border p-5">
      <div className="flex items-center justify-between mb-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <h3 className="text-base font-semibold text-foreground font-outfit">Earnings Concentration</h3>
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger>
                  <Info className="w-4 h-4 text-muted-foreground hover:text-foreground cursor-help" />
                </TooltipTrigger>
                <TooltipContent side="top" className="max-w-[280px] bg-cockpit-border border-cockpit-hover text-foreground">
                  <p className="text-xs">Shows which customers drive your revenue. High concentration (top 3 {">"} 60%) indicates risk of over-reliance on few clients.</p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          </div>
          <p className="text-xs text-muted-foreground">Portfolio Revenue Drivers</p>
        </div>
        {isConcentrated && (
          <div className="px-2 py-1 bg-warning/10 rounded text-xs text-warning border border-warning/30">
            High Concentration
          </div>
        )}
      </div>

      <div className="h-[280px] relative">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={chartData}
              cx="50%"
              cy="50%"
              innerRadius={60}
              outerRadius={100}
              paddingAngle={2}
              dataKey="value"
            >
              {chartData.map((_, index) => (
                <Cell 
                  key={`cell-${index}`} 
                  fill={COLORS[index % COLORS.length]}
                  stroke="#1E1E1E"
                  strokeWidth={2}
                />
              ))}
            </Pie>
            <RechartsTooltip content={<CustomTooltip />} />
          </PieChart>
        </ResponsiveContainer>
        
        {/* Center Text */}
        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 text-center">
          <p className="text-2xl font-bold text-foreground font-outfit">
            {top3Share.toFixed(0)}%
          </p>
          <p className="text-xs text-muted-foreground">Top 3</p>
        </div>
      </div>

      {/* Legend */}
      <div className="mt-4 grid grid-cols-2 gap-2">
        {chartData.slice(0, 6).map((item, index) => (
          <div key={item.name} className="flex items-center gap-2 text-xs">
            <div 
              className="w-3 h-3 rounded-sm flex-shrink-0"
              style={{ backgroundColor: COLORS[index % COLORS.length] }}
            />
            <span className="text-muted-foreground truncate">{item.name}</span>
            <span className="text-foreground font-medium ml-auto">{item.percent.toFixed(0)}%</span>
          </div>
        ))}
      </div>
    </Card>
  );
}
