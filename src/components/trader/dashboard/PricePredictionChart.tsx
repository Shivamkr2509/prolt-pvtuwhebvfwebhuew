import { useState, useMemo } from 'react';
import {
  AreaChart,
  Area,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
  Legend,
} from 'recharts';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  Brain, 
  TrendingUp, 
  TrendingDown, 
  Minus,
  Target,
  Activity,
  BarChart3,
} from 'lucide-react';
import { PricePredictionData, MLIndicator, MCPDataPoint } from '../types';
import { generatePricePredictions, generateMLIndicators } from './mockMarketData';
import { cn } from '@/lib/utils';

interface PricePredictionChartProps {
  mcpData: MCPDataPoint[];
}

export function PricePredictionChart({ mcpData }: PricePredictionChartProps) {
  const [activeTab, setActiveTab] = useState<'prediction' | 'indicators'>('prediction');

  const predictionData = useMemo(() => generatePricePredictions(mcpData), [mcpData]);
  const mlIndicators = useMemo(() => generateMLIndicators(), []);

  // Calculate prediction accuracy
  const accuracy = useMemo(() => {
    const correct = predictionData.filter(d => {
      const diff = Math.abs(d.actual - d.predicted) / d.actual;
      return diff < 0.05; // Within 5%
    }).length;
    return (correct / predictionData.length) * 100;
  }, [predictionData]);

  // Get overall market sentiment
  const sentiment = useMemo(() => {
    const bullish = predictionData.filter(d => d.trend === 'bullish').length;
    const bearish = predictionData.filter(d => d.trend === 'bearish').length;
    if (bullish > bearish * 1.5) return 'bullish';
    if (bearish > bullish * 1.5) return 'bearish';
    return 'neutral';
  }, [predictionData]);

  const avgVolatility = useMemo(() => {
    return predictionData.reduce((acc, d) => acc + d.volatilityIndex, 0) / predictionData.length;
  }, [predictionData]);

  const getSignalColor = (signal: 'buy' | 'sell' | 'hold') => {
    switch (signal) {
      case 'buy': return 'text-cockpit-profit bg-cockpit-profit/10 border-cockpit-profit/30';
      case 'sell': return 'text-destructive bg-destructive/10 border-destructive/30';
      case 'hold': return 'text-amber-400 bg-amber-500/10 border-amber-500/30';
    }
  };

  const getSentimentIcon = () => {
    switch (sentiment) {
      case 'bullish': return <TrendingUp className="w-4 h-4 text-cockpit-profit" />;
      case 'bearish': return <TrendingDown className="w-4 h-4 text-destructive" />;
      default: return <Minus className="w-4 h-4 text-amber-400" />;
    }
  };

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (!active || !payload || !payload.length) return null;

    const data = payload[0].payload;
    return (
      <div className="bg-popover/95 backdrop-blur-md border border-cockpit-profit/20 rounded-lg p-3 shadow-xl">
        <div className="text-xs text-muted-foreground mb-2">
          Block {data.blockNumber} • {data.time}
        </div>
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-4">
            <span className="text-cockpit-profit text-sm">Actual</span>
            <span className="text-foreground font-bold">₹{data.actual?.toFixed(2)}</span>
          </div>
          <div className="flex items-center justify-between gap-4">
            <span className="text-amber-400 text-sm">Predicted</span>
            <span className="text-muted-foreground font-medium">₹{data.predicted?.toFixed(2)}</span>
          </div>
          <div className="pt-1.5 border-t border-border">
            <div className="flex items-center justify-between gap-4">
              <span className="text-muted-foreground text-xs">Confidence</span>
              <span className="text-foreground text-xs">{data.confidence?.toFixed(0)}%</span>
            </div>
            <div className="flex items-center justify-between gap-4">
              <span className="text-muted-foreground text-xs">Trend</span>
              <Badge 
                variant="outline" 
                className={cn(
                  "text-[10px] py-0",
                  data.trend === 'bullish' && "border-cockpit-profit/30 text-cockpit-profit",
                  data.trend === 'bearish' && "border-destructive/30 text-destructive",
                  data.trend === 'neutral' && "border-amber-500/30 text-amber-400"
                )}
              >
                {data.trend}
              </Badge>
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <Card className="bg-card border-border">
      <CardHeader className="pb-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-gradient-to-br from-[#00C853]/20 to-amber-500/20">
              <Brain className="w-5 h-5 text-cockpit-profit" />
            </div>
            <div>
              <CardTitle className="text-lg text-foreground">AI Price Prediction</CardTitle>
              <p className="text-xs text-muted-foreground">ML-powered market forecasting</p>
            </div>
          </div>

          {/* Quick Stats */}
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-muted border border-border">
              <Target className="w-4 h-4 text-cockpit-profit" />
              <span className="text-xs text-muted-foreground">Accuracy</span>
              <span className="text-sm font-bold text-cockpit-profit">{accuracy.toFixed(1)}%</span>
            </div>
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-muted border border-border">
              {getSentimentIcon()}
              <span className="text-xs text-muted-foreground">Sentiment</span>
              <span className={cn(
                "text-sm font-bold capitalize",
                sentiment === 'bullish' && "text-cockpit-profit",
                sentiment === 'bearish' && "text-destructive",
                sentiment === 'neutral' && "text-amber-400"
              )}>{sentiment}</span>
            </div>
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-muted border border-border">
              <Activity className="w-4 h-4 text-amber-400" />
              <span className="text-xs text-muted-foreground">Volatility</span>
              <span className={cn(
                "text-sm font-bold",
                avgVolatility > 5 ? "text-destructive" : avgVolatility > 3 ? "text-amber-400" : "text-cockpit-profit"
              )}>{avgVolatility.toFixed(1)}%</span>
            </div>
          </div>
        </div>
      </CardHeader>

      <CardContent className="pt-0">
        <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as any)}>
          <TabsList className="bg-muted border border-border mb-4">
            <TabsTrigger 
              value="prediction"
              className="data-[state=active]:bg-cockpit-profit/10 data-[state=active]:text-cockpit-profit"
            >
              <BarChart3 className="w-4 h-4 mr-2" />
              Prediction Chart
            </TabsTrigger>
            <TabsTrigger 
              value="indicators"
              className="data-[state=active]:bg-cockpit-profit/10 data-[state=active]:text-cockpit-profit"
            >
              <Brain className="w-4 h-4 mr-2" />
              ML Indicators
            </TabsTrigger>
          </TabsList>

          <TabsContent value="prediction" className="mt-0">
            <div className="h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={predictionData} margin={{ top: 5, right: 5, left: 5, bottom: 5 }}>
                  <defs>
                    <linearGradient id="colorActual" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#00C853" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="#00C853" stopOpacity={0}/>
                    </linearGradient>
                    <linearGradient id="colorPredicted" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.2}/>
                      <stop offset="95%" stopColor="#f59e0b" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                  <XAxis 
                    dataKey="time" 
                    stroke="hsl(var(--muted-foreground))"
                    tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }}
                    tickLine={false}
                    interval={11}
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
                  
                  <Area
                    type="monotone"
                    dataKey="predicted"
                    stroke="#f59e0b"
                    strokeWidth={1.5}
                    strokeDasharray="4 4"
                    fill="url(#colorPredicted)"
                  />
                  <Area
                    type="monotone"
                    dataKey="actual"
                    stroke="#00C853"
                    strokeWidth={2}
                    fill="url(#colorActual)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>

            {/* Legend */}
            <div className="flex items-center justify-center gap-6 mt-4 pt-4 border-t border-border">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-cockpit-profit" />
                <span className="text-xs text-muted-foreground">Actual Price</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-amber-500" />
                <span className="text-xs text-muted-foreground">ML Prediction</span>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="indicators" className="mt-0">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {mlIndicators.map((indicator, index) => (
                <div 
                  key={indicator.name}
                  className="p-4 rounded-xl bg-muted/50 border border-border hover:border-cockpit-profit/30 transition-colors"
                >
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-sm font-medium text-foreground">{indicator.name}</span>
                    <Badge 
                      variant="outline" 
                      className={cn("text-xs uppercase", getSignalColor(indicator.signal))}
                    >
                      {indicator.signal}
                    </Badge>
                  </div>
                  
                  <div className="flex items-end justify-between">
                    <div>
                      <p className="text-2xl font-bold text-foreground">
                        {indicator.name === 'MACD' 
                          ? indicator.value.toFixed(3)
                          : indicator.name === 'Moving Avg (20)'
                          ? `₹${indicator.value.toFixed(2)}`
                          : indicator.value.toFixed(1)
                        }
                      </p>
                      <p className="text-xs text-muted-foreground">Current Value</p>
                    </div>
                    
                    <div className="text-right">
                      <div className="flex items-center gap-1">
                        <span className="text-xs text-muted-foreground">Strength</span>
                        <span className={cn(
                          "text-sm font-medium",
                          indicator.strength > 70 ? "text-cockpit-profit" :
                          indicator.strength > 50 ? "text-amber-400" : "text-destructive"
                        )}>
                          {indicator.strength.toFixed(0)}%
                        </span>
                      </div>
                      <div className="w-16 h-1.5 bg-border rounded-full mt-1">
                        <div 
                          className={cn(
                            "h-full rounded-full",
                            indicator.strength > 70 ? "bg-cockpit-profit" :
                            indicator.strength > 50 ? "bg-amber-400" : "bg-destructive"
                          )}
                          style={{ width: `${indicator.strength}%` }}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Summary */}
            <div className="mt-4 p-4 rounded-xl bg-gradient-to-r from-[#00C853]/10 via-muted to-amber-500/10 border border-border">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Brain className="w-5 h-5 text-cockpit-profit" />
                  <div>
                    <p className="text-sm font-medium text-foreground">AI Trading Recommendation</p>
                    <p className="text-xs text-muted-foreground">Based on composite indicator analysis</p>
                  </div>
                </div>
                <Badge 
                  className={cn(
                    "text-sm px-4 py-1",
                    sentiment === 'bullish' && "bg-cockpit-profit/20 text-cockpit-profit border-cockpit-profit/30",
                    sentiment === 'bearish' && "bg-destructive/20 text-destructive border-destructive/30",
                    sentiment === 'neutral' && "bg-amber-500/20 text-amber-400 border-amber-500/30"
                  )}
                >
                  {sentiment === 'bullish' ? 'ACCUMULATE' : 
                   sentiment === 'bearish' ? 'REDUCE EXPOSURE' : 'HOLD POSITION'}
                </Badge>
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}