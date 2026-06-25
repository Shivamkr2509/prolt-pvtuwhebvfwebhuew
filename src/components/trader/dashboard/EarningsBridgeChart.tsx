import { Card } from "@/components/ui/card";
import { Info } from "lucide-react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { EarningsBridgeDataPoint } from "../types";

interface EarningsBridgeChartProps {
  data: EarningsBridgeDataPoint[];
}

const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    const actual = payload[0]?.value || 0;
    const potential = payload[1]?.value || 0;
    const gap = potential - actual;
    
    return (
      <div className="bg-cockpit-border border border-cockpit-hover rounded-lg p-3 shadow-xl">
        <p className="text-muted-foreground text-xs mb-2 font-outfit">Day {label}</p>
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-4">
            <span className="text-cockpit-blue text-xs">Actual Earnings</span>
            <span className="text-white font-medium text-sm">₹{actual.toLocaleString()}</span>
          </div>
          <div className="flex items-center justify-between gap-4">
            <span className="text-cockpit-profit text-xs">Potential Earnings</span>
            <span className="text-white font-medium text-sm">₹{potential.toLocaleString()}</span>
          </div>
          {gap > 0 && (
            <div className="flex items-center justify-between gap-4 pt-1.5 border-t border-cockpit-hover">
              <span className="text-warning text-xs font-medium">Opportunity Gap</span>
              <span className="text-warning font-bold text-sm">₹{gap.toLocaleString()}</span>
            </div>
          )}
        </div>
      </div>
    );
  }
  return null;
};

export function EarningsBridgeChart({ data }: EarningsBridgeChartProps) {
  const totalActual = data.reduce((sum, d) => sum + d.actualEarnings, 0);
  const totalPotential = data.reduce((sum, d) => sum + d.potentialEarnings, 0);
  const opportunityGap = totalPotential - totalActual;
  const gapPercent = ((opportunityGap / totalPotential) * 100).toFixed(1);

  return (
    <Card className="bg-cockpit-card border-cockpit-border p-5">
      <div className="flex items-center justify-between mb-5">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <h3 className="text-base font-semibold text-foreground font-outfit">The Profit Frontier</h3>
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger>
                  <Info className="w-4 h-4 text-muted-foreground hover:text-foreground cursor-help" />
                </TooltipTrigger>
                <TooltipContent side="top" className="max-w-[300px] bg-cockpit-border border-cockpit-hover text-foreground">
                  <p className="text-xs">Compares your actual daily earnings vs what you could earn if 100% of Prolt's optimization recommendations were followed.</p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          </div>
          <p className="text-xs text-muted-foreground">Actual vs Potential Commission</p>
        </div>
        <div className="text-right">
          <div className="flex items-center gap-2">
            <span className="text-xs text-muted-foreground">Next Month's Opportunity:</span>
            <span className="text-lg font-bold text-warning font-outfit">
              ₹{opportunityGap >= 100000 ? `${(opportunityGap / 100000).toFixed(1)}L` : `${(opportunityGap / 1000).toFixed(1)}K`}
            </span>
          </div>
          <p className="text-xs text-muted-foreground">{gapPercent}% of potential earnings</p>
        </div>
      </div>

      <div className="h-[280px]">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
            <defs>
              <linearGradient id="actualGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#2196F3" stopOpacity={0.3} />
                <stop offset="95%" stopColor="#2196F3" stopOpacity={0} />
              </linearGradient>
              <linearGradient id="potentialGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#4CAF50" stopOpacity={0.15} />
                <stop offset="95%" stopColor="#4CAF50" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#2D2D2D" vertical={false} />
            <XAxis 
              dataKey="day" 
              axisLine={false} 
              tickLine={false} 
              tick={{ fill: '#666666', fontSize: 11 }}
              tickFormatter={(value) => `${value}`}
            />
            <YAxis 
              axisLine={false} 
              tickLine={false} 
              tick={{ fill: '#666666', fontSize: 11 }}
              tickFormatter={(value) => `₹${value >= 1000 ? `${(value / 1000).toFixed(0)}K` : value}`}
            />
            <RechartsTooltip content={<CustomTooltip />} />
            <Legend 
              wrapperStyle={{ paddingTop: '10px' }}
              formatter={(value) => (
                <span className="text-xs text-muted-foreground">{value}</span>
              )}
            />
            <Area 
              type="monotone" 
              dataKey="actualEarnings" 
              name="Actual Earnings"
              stroke="#2196F3" 
              strokeWidth={2}
              fill="url(#actualGradient)" 
            />
            <Area 
              type="monotone" 
              dataKey="potentialEarnings" 
              name="Potential Earnings"
              stroke="#4CAF50" 
              strokeWidth={2}
              strokeDasharray="5 5"
              fill="url(#potentialGradient)" 
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </Card>
  );
}
