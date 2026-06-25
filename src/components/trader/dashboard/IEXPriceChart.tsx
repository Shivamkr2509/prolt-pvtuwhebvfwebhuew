import { useState, useMemo } from 'react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
} from 'recharts';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { TrendingUp, TrendingDown, Activity } from 'lucide-react';
import { MCPDataPoint } from '../types';
import { generateHistoricalMCPData } from './mockMarketData';
import { cn } from '@/lib/utils';

interface IEXPriceChartProps {
  todayData: MCPDataPoint[];
  yesterdayData: MCPDataPoint[];
  predictedData?: MCPDataPoint[];
  onBlockClick?: (block: MCPDataPoint) => void;
}

type TimeRange = 'today' | 'yesterday' | '1w' | '1m' | '1y';

export function IEXPriceChart({
  todayData,
  yesterdayData,
  predictedData,
  onBlockClick,
}: IEXPriceChartProps) {
  const [timeRange, setTimeRange] = useState<TimeRange>('today');
  const [showYesterday, setShowYesterday] = useState(true);
  const [showPredicted, setShowPredicted] = useState(false);

  // Get data based on time range
  const chartData = useMemo(() => {
    if (timeRange === 'today') {
      return todayData.map((point, index) => ({
        ...point,
        yesterday: yesterdayData[index]?.price,
        predicted: predictedData?.[index]?.price,
      }));
    }
    return generateHistoricalMCPData(timeRange).map(point => ({
      ...point,
      yesterday: undefined,
      predicted: undefined,
    }));
  }, [timeRange, todayData, yesterdayData, predictedData]);

  // Calculate statistics
  const stats = useMemo(() => {
    const prices = chartData.map(d => d.price);
    const avg = prices.reduce((a, b) => a + b, 0) / prices.length;
    const max = Math.max(...prices);
    const min = Math.min(...prices);
    const current = prices[prices.length - 1] || 0;
    const previous = timeRange === 'today' && yesterdayData.length > 0
      ? yesterdayData[yesterdayData.length - 1].price
      : prices[prices.length - 2] || current;
    const change = ((current - previous) / previous) * 100;

    return { avg, max, min, current, change };
  }, [chartData, yesterdayData, timeRange]);

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (!active || !payload || !payload.length) return null;

    const data = payload[0].payload;
    return (
      <div className="bg-popover/95 backdrop-blur-md border border-cockpit-profit/20 rounded-lg p-3 shadow-xl">
        <div className="text-xs text-muted-foreground mb-2">
          Block {data.blockNumber} • {data.time}
        </div>
        <div className="space-y-1">
          <div className="flex items-center justify-between gap-4">
            <span className="text-cockpit-profit text-sm">Today</span>
            <span className="text-foreground font-bold">₹{data.price?.toFixed(2)}/kWh</span>
          </div>
          {showYesterday && data.yesterday && (
            <div className="flex items-center justify-between gap-4">
              <span className="text-success text-sm">Yesterday</span>
              <span className="text-muted-foreground font-medium">₹{data.yesterday?.toFixed(2)}/kWh</span>
            </div>
          )}
          {showPredicted && data.predicted && (
            <div className="flex items-center justify-between gap-4">
              <span className="text-amber-400 text-sm">Predicted</span>
              <span className="text-muted-foreground font-medium">₹{data.predicted?.toFixed(2)}/kWh</span>
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <Card className="bg-card border-border">
      <CardHeader className="pb-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Activity className="w-5 h-5 text-cockpit-profit" />
            <CardTitle className="text-lg text-foreground">IEX Market Clearing Price (MCP)</CardTitle>
            <Badge 
              variant="outline" 
              className={cn(
                "text-xs",
                stats.change >= 0 
                  ? "border-cockpit-profit/30 text-cockpit-profit bg-cockpit-profit/10" 
                  : "border-destructive/30 text-destructive bg-destructive/10"
              )}
            >
              {stats.change >= 0 ? <TrendingUp className="w-3 h-3 mr-1" /> : <TrendingDown className="w-3 h-3 mr-1" />}
              {stats.change >= 0 ? '+' : ''}{stats.change.toFixed(2)}%
            </Badge>
          </div>

          {/* Time Range Selectors */}
          <div className="flex items-center gap-2">
            {(['today', 'yesterday', '1w', '1m', '1y'] as TimeRange[]).map((range) => (
              <Button
                key={range}
                variant={timeRange === range ? 'default' : 'ghost'}
                size="sm"
                onClick={() => setTimeRange(range)}
                className={cn(
                  "text-xs h-8 px-3",
                  timeRange === range
                    ? "bg-cockpit-profit text-black hover:bg-cockpit-profit/90"
                    : "text-muted-foreground hover:text-foreground hover:bg-muted"
                )}
              >
                {range === 'today' ? 'Today' : 
                 range === 'yesterday' ? 'Yesterday' :
                 range.toUpperCase()}
              </Button>
            ))}
          </div>
        </div>

        {/* Stats Row */}
        <div className="grid grid-cols-4 gap-4 mt-4 pt-4 border-t border-border">
          <div>
            <p className="text-xs text-muted-foreground">Current</p>
            <p className="text-lg font-bold text-foreground">₹{stats.current.toFixed(2)}</p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Average</p>
            <p className="text-lg font-bold text-cockpit-profit">₹{stats.avg.toFixed(2)}</p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">High</p>
            <p className="text-lg font-bold text-destructive">₹{stats.max.toFixed(2)}</p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Low</p>
            <p className="text-lg font-bold text-success">₹{stats.min.toFixed(2)}</p>
          </div>
        </div>

        {/* Comparison Toggles */}
        {timeRange === 'today' && (
          <div className="flex items-center gap-6 mt-4 pt-4 border-t border-border">
            <div className="flex items-center gap-2">
              <Switch
                id="show-yesterday"
                checked={showYesterday}
                onCheckedChange={setShowYesterday}
                className="data-[state=checked]:bg-success"
              />
              <Label htmlFor="show-yesterday" className="text-sm text-muted-foreground">
                Compare Yesterday
              </Label>
            </div>
            {predictedData && predictedData.length > 0 && (
              <div className="flex items-center gap-2">
                <Switch
                  id="show-predicted"
                  checked={showPredicted}
                  onCheckedChange={setShowPredicted}
                  className="data-[state=checked]:bg-amber-500"
                />
                <Label htmlFor="show-predicted" className="text-sm text-muted-foreground">
                  Show Predictions
                </Label>
              </div>
            )}
          </div>
        )}
      </CardHeader>

      <CardContent className="pt-0">
        <div className="h-[350px]">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData} margin={{ top: 5, right: 5, left: 5, bottom: 5 }}>
              <CartesianGrid 
                strokeDasharray="3 3" 
                stroke="hsl(var(--border))" 
                vertical={false}
              />
              <XAxis 
                dataKey="time" 
                stroke="hsl(var(--muted-foreground))"
                tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }}
                tickLine={false}
                interval={timeRange === 'today' ? 11 : 'preserveStartEnd'}
              />
              <YAxis 
                stroke="hsl(var(--muted-foreground))"
                tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }}
                tickLine={false}
                axisLine={false}
                domain={['dataMin - 0.2', 'dataMax + 0.2']}
                tickFormatter={(value) => `₹${value.toFixed(1)}`}
              />
              <Tooltip content={<CustomTooltip />} />
              
              {/* Reference line for average */}
              <ReferenceLine 
                y={stats.avg} 
                stroke="#00C853" 
                strokeDasharray="5 5"
                strokeOpacity={0.5}
              />

              {/* Yesterday comparison line */}
              {showYesterday && timeRange === 'today' && (
                <Line
                  type="monotone"
                  dataKey="yesterday"
                  stroke="#378c78"
                  strokeWidth={1.5}
                  strokeOpacity={0.5}
                  dot={false}
                  strokeDasharray="4 4"
                />
              )}

              {/* Predicted line */}
              {showPredicted && timeRange === 'today' && (
                <Line
                  type="monotone"
                  dataKey="predicted"
                  stroke="#f59e0b"
                  strokeWidth={1.5}
                  strokeOpacity={0.7}
                  dot={false}
                  strokeDasharray="2 2"
                />
              )}

              {/* Today's price line */}
              <Line
                type="monotone"
                dataKey="price"
                stroke="#00C853"
                strokeWidth={2}
                dot={false}
                activeDot={{ 
                  r: 6, 
                  fill: '#00C853',
                  stroke: 'hsl(var(--card))',
                  strokeWidth: 2,
                }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* Legend */}
        <div className="flex items-center justify-center gap-6 mt-4 pt-4 border-t border-border">
          <div className="flex items-center gap-2">
            <div className="w-3 h-0.5 bg-cockpit-profit" />
            <span className="text-xs text-muted-foreground">Today</span>
          </div>
          {showYesterday && timeRange === 'today' && (
            <div className="flex items-center gap-2">
              <div className="w-3 h-0.5 bg-success opacity-50" style={{ borderBottom: '2px dashed #378c78' }} />
              <span className="text-xs text-muted-foreground">Yesterday</span>
            </div>
          )}
          {showPredicted && timeRange === 'today' && (
            <div className="flex items-center gap-2">
              <div className="w-3 h-0.5 bg-amber-500 opacity-70" />
              <span className="text-xs text-muted-foreground">Predicted</span>
            </div>
          )}
          <div className="flex items-center gap-2">
            <div className="w-3 h-0.5 bg-cockpit-profit opacity-50" style={{ borderBottom: '2px dashed #00C853' }} />
            <span className="text-xs text-muted-foreground">Average</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}