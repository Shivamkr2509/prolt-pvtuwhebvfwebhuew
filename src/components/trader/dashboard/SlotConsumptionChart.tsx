import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
  ReferenceLine,
} from 'recharts';
import { SlotData15Min } from '../types';

interface SlotConsumptionChartProps {
  data: SlotData15Min[];
}

export const SlotConsumptionChart = ({ data }: SlotConsumptionChartProps) => {
  // Calculate peak vs off-peak stats
  const peakSlots = data.filter(d => d.isPeak);
  const offPeakSlots = data.filter(d => !d.isPeak);
  
  const peakTotal = peakSlots.reduce((sum, d) => sum + d.consumption, 0);
  const offPeakTotal = offPeakSlots.reduce((sum, d) => sum + d.consumption, 0);
  const totalConsumption = peakTotal + offPeakTotal;
  
  const peakPercent = ((peakTotal / totalConsumption) * 100).toFixed(0);
  const offPeakPercent = ((offPeakTotal / totalConsumption) * 100).toFixed(0);
  
  const avgConsumption = totalConsumption / data.length;

  // Sample data for display (every 4th slot = hourly)
  const hourlyData = data.filter((_, i) => i % 4 === 0).map((d, i) => ({
    ...d,
    hour: i,
    label: `${String(i).padStart(2, '0')}:00`,
  }));

  return (
    <Card className="bg-white dark:bg-card border border-border dark:border-border/60">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="text-base font-semibold text-foreground dark:text-foreground">
            15-Min Slot Consumption (Last 24 Hours)
          </CardTitle>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-destructive" />
              <span className="text-xs text-muted-foreground">Peak: {peakPercent}%</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-cockpit-profit" />
              <span className="text-xs text-muted-foreground">Off-Peak: {offPeakPercent}%</span>
            </div>
          </div>
        </div>
        <div className="flex gap-2 mt-2">
          <Badge variant="outline" className="text-xs bg-destructive/10 text-destructive border-destructive/30">
            Peak: 6-10 AM, 6-10 PM
          </Badge>
          <Badge variant="outline" className="text-xs bg-cockpit-profit/10 text-cockpit-profit border-cockpit-profit/30">
            Off-Peak: 10 AM - 6 PM, 10 PM - 6 AM
          </Badge>
        </div>
      </CardHeader>
      <CardContent>
        <div className="h-[200px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={hourlyData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" vertical={false} />
              <XAxis 
                dataKey="label"
                tick={{ fontSize: 9, fill: '#6B7280' }}
                axisLine={{ stroke: '#E5E7EB' }}
                interval={2}
              />
              <YAxis 
                tick={{ fontSize: 10, fill: '#6B7280' }}
                tickFormatter={(value) => `${value} kW`}
                axisLine={{ stroke: '#E5E7EB' }}
                width={50}
              />
              <Tooltip
                content={({ active, payload }) => {
                  if (active && payload && payload.length) {
                    const data = payload[0].payload;
                    return (
                      <div className="bg-white dark:bg-popover border border-border dark:border-border rounded-lg p-2 shadow-lg">
                        <p className="text-xs text-muted-foreground mb-1">{data.label}</p>
                        <p className="text-sm font-medium">
                          {data.consumption} kW
                        </p>
                        <Badge 
                          variant="outline" 
                          className={`text-[10px] mt-1 ${data.isPeak ? 'bg-destructive/10 text-destructive' : 'bg-cockpit-profit/10 text-cockpit-profit'}`}
                        >
                          {data.isPeak ? 'Peak Hour' : 'Off-Peak'}
                        </Badge>
                      </div>
                    );
                  }
                  return null;
                }}
              />
              <ReferenceLine 
                y={avgConsumption} 
                stroke="#6B7280" 
                strokeDasharray="3 3"
                label={{ 
                  value: 'Avg', 
                  position: 'right', 
                  fill: '#6B7280', 
                  fontSize: 10 
                }}
              />
              <Bar dataKey="consumption" radius={[2, 2, 0, 0]}>
                {hourlyData.map((entry, index) => (
                  <Cell 
                    key={`cell-${index}`} 
                    fill={entry.isPeak ? '#EF4444' : '#00C853'}
                    opacity={0.85}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
};
