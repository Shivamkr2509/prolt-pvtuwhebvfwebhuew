import { Info } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Legend,
  Tooltip as RechartsTooltip,
} from 'recharts';

interface BidSuccessDonutProps {
  successRate: number;
  failureRate: number;
}

export const BidSuccessDonut = ({ successRate, failureRate }: BidSuccessDonutProps) => {
  const data = [
    { name: 'Successful Bids', value: successRate, color: '#00C853' },
    { name: 'Failed Bids', value: failureRate, color: '#E5E7EB' },
  ];

  return (
    <Card className="bg-white dark:bg-card border border-border dark:border-border/60">
      <CardHeader className="pb-2">
        <div className="flex items-center gap-2">
          <CardTitle className="text-base font-semibold text-foreground dark:text-foreground">
            Bid Execution Rate
          </CardTitle>
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <button className="text-muted-foreground hover:text-foreground transition-colors">
                  <Info className="w-3.5 h-3.5" />
                </button>
              </TooltipTrigger>
              <TooltipContent side="top" className="max-w-[200px] text-xs">
                Percentage of scheduled OA bids that executed successfully at target price
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        </div>
      </CardHeader>
      <CardContent>
        <div className="h-[220px] relative">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={data}
                cx="50%"
                cy="45%"
                innerRadius={55}
                outerRadius={80}
                paddingAngle={2}
                dataKey="value"
                startAngle={90}
                endAngle={-270}
              >
                {data.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
              <RechartsTooltip
                content={({ active, payload }) => {
                  if (active && payload && payload.length) {
                    const data = payload[0].payload;
                    return (
                      <div className="bg-white dark:bg-popover border border-border dark:border-border rounded-lg p-2 shadow-lg">
                        <div className="flex items-center gap-2 text-sm">
                          <span 
                            className="w-2 h-2 rounded-full" 
                            style={{ backgroundColor: data.color }}
                          />
                          <span className="text-muted-foreground">{data.name}:</span>
                          <span className="font-medium">{data.value}%</span>
                        </div>
                      </div>
                    );
                  }
                  return null;
                }}
              />
              <Legend 
                wrapperStyle={{ fontSize: '11px' }}
                iconType="circle"
                formatter={(value) => (
                  <span className="text-muted-foreground">{value}</span>
                )}
              />
            </PieChart>
          </ResponsiveContainer>
          {/* Center text */}
          <div className="absolute top-[35%] left-1/2 transform -translate-x-1/2 -translate-y-1/2 text-center">
            <p className="text-3xl font-bold text-cockpit-profit">{successRate}%</p>
            <p className="text-xs text-muted-foreground">Success</p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};
