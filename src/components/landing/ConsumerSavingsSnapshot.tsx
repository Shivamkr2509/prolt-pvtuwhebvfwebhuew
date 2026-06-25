import { motion } from 'framer-motion';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  TrendingUp, 
  TrendingDown, 
  Zap, 
  Download, 
  ArrowRight,
  BarChart3,
  Activity
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  BarChart,
  Bar,
  Legend
} from 'recharts';

const fadeInUp = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.5 } }
};

const staggerContainer = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.1 }
  }
};

// Mock data for demonstration
const mockSavingsData = {
  totalSavingsToDate: 847500,
  currentMonthExpected: 156200,
  savingsPercent: 34,
  lastMonthComparison: 12,
};

const mockIEXPrice = {
  current: 4.85,
  trend: 'down' as const,
  change: -0.23,
};

const mockBillComparison = [
  { month: 'Oct', discom: 485000, oa: 325000 },
  { month: 'Nov', discom: 512000, oa: 342000 },
  { month: 'Dec', discom: 478000, oa: 318000 },
];

const mockConsumptionHeatmap = [
  { hour: '00-04', consumption: 120, iexPrice: 3.2 },
  { hour: '04-08', consumption: 180, iexPrice: 3.8 },
  { hour: '08-12', consumption: 320, iexPrice: 5.2 },
  { hour: '12-16', consumption: 280, iexPrice: 4.8 },
  { hour: '16-20', consumption: 350, iexPrice: 6.5 },
  { hour: '20-24', consumption: 200, iexPrice: 4.2 },
];

export function ConsumerSavingsSnapshot() {
  const navigate = useNavigate();

  return (
    <motion.div
      className="py-16"
      initial="hidden"
      animate="visible"
      variants={staggerContainer}
    >
      <div className="container mx-auto px-6">
        {/* Welcome Header */}
        <motion.div variants={fadeInUp} className="mb-8">
          <h2 className="text-3xl font-bold mb-2">Welcome back!</h2>
          <p className="text-muted-foreground">Here's your savings snapshot</p>
        </motion.div>

        {/* KPI Cards */}
        <motion.div 
          variants={staggerContainer}
          className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8"
        >
          {/* Total Savings */}
          <motion.div variants={fadeInUp}>
            <Card className="p-6 bg-secondary/10 border-secondary/20">
              <div className="flex items-start justify-between mb-4">
                <div>
                  <p className="text-sm text-muted-foreground mb-1">Total Savings to Date</p>
                  <p className="text-3xl font-bold text-secondary">
                    ₹{mockSavingsData.totalSavingsToDate.toLocaleString()}
                  </p>
                </div>
                <div className="p-2 rounded-lg bg-secondary/20">
                  <TrendingUp className="w-5 h-5 text-secondary" />
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant="secondary" className="bg-secondary/20 text-secondary">
                  +{mockSavingsData.lastMonthComparison}% vs last month
                </Badge>
              </div>
            </Card>
          </motion.div>

          {/* Current Month Expected */}
          <motion.div variants={fadeInUp}>
            <Card className="p-6 bg-accent/10 border-accent/20">
              <div className="flex items-start justify-between mb-4">
                <div>
                  <p className="text-sm text-muted-foreground mb-1">Current Month Expected</p>
                  <p className="text-3xl font-bold text-accent">
                    ₹{mockSavingsData.currentMonthExpected.toLocaleString()}
                  </p>
                </div>
                <div className="p-2 rounded-lg bg-accent/20">
                  <BarChart3 className="w-5 h-5 text-accent" />
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Badge className="bg-accent/20 text-accent border-0">
                  {mockSavingsData.savingsPercent}% reduction
                </Badge>
              </div>
            </Card>
          </motion.div>

          {/* Live IEX Price */}
          <motion.div variants={fadeInUp}>
            <Card className="p-6 border-border/50">
              <div className="flex items-start justify-between mb-4">
                <div>
                  <p className="text-sm text-muted-foreground mb-1">Live IEX Price</p>
                  <p className="text-3xl font-bold">
                    ₹{mockIEXPrice.current}
                    <span className="text-lg text-muted-foreground">/kWh</span>
                  </p>
                </div>
                <div className={`p-2 rounded-lg ${mockIEXPrice.trend === 'down' ? 'bg-green-500/20' : 'bg-red-500/20'}`}>
                  {mockIEXPrice.trend === 'down' ? (
                    <TrendingDown className="w-5 h-5 text-green-500" />
                  ) : (
                    <TrendingUp className="w-5 h-5 text-red-500" />
                  )}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Activity className="w-4 h-4 text-muted-foreground" />
                <span className={`text-sm ${mockIEXPrice.trend === 'down' ? 'text-green-500' : 'text-red-500'}`}>
                  {mockIEXPrice.change > 0 ? '+' : ''}{mockIEXPrice.change} from yesterday
                </span>
              </div>
            </Card>
          </motion.div>
        </motion.div>

        {/* Charts Section */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          {/* Bill Comparison Chart */}
          <motion.div variants={fadeInUp}>
            <Card className="p-6">
              <h3 className="font-semibold mb-4">DISCOM vs OA Bill Comparison (Last 3 Months)</h3>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={mockBillComparison}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                    <XAxis dataKey="month" stroke="hsl(var(--muted-foreground))" />
                    <YAxis stroke="hsl(var(--muted-foreground))" tickFormatter={(v) => `₹${v/1000}k`} />
                    <Tooltip 
                      contentStyle={{ 
                        backgroundColor: 'hsl(var(--card))', 
                        border: '1px solid hsl(var(--border))',
                        borderRadius: '8px'
                      }}
                      formatter={(value: number) => [`₹${value.toLocaleString()}`, '']}
                    />
                    <Legend />
                    <Bar dataKey="discom" name="DISCOM Only" fill="hsl(var(--accent))" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="oa" name="With Prolt OA" fill="hsl(var(--secondary))" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>
          </motion.div>

          {/* Consumption Heatmap */}
          <motion.div variants={fadeInUp}>
            <Card className="p-6">
              <h3 className="font-semibold mb-4">Consumption vs IEX Price by Hour</h3>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={mockConsumptionHeatmap}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                    <XAxis dataKey="hour" stroke="hsl(var(--muted-foreground))" />
                    <YAxis yAxisId="left" stroke="hsl(var(--muted-foreground))" />
                    <YAxis yAxisId="right" orientation="right" stroke="hsl(var(--muted-foreground))" />
                    <Tooltip 
                      contentStyle={{ 
                        backgroundColor: 'hsl(var(--card))', 
                        border: '1px solid hsl(var(--border))',
                        borderRadius: '8px'
                      }}
                    />
                    <Area 
                      yAxisId="left"
                      type="monotone" 
                      dataKey="consumption" 
                      name="Consumption (kWh)"
                      stroke="hsl(var(--secondary))" 
                      fill="hsl(var(--secondary) / 0.2)" 
                    />
                    <Area 
                      yAxisId="right"
                      type="monotone" 
                      dataKey="iexPrice" 
                      name="IEX Price (₹)"
                      stroke="hsl(var(--accent))" 
                      fill="hsl(var(--accent) / 0.2)" 
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
              <p className="text-xs text-muted-foreground mt-2 text-center">
                💡 Tip: Shift load to 00-08 hours for lower IEX prices
              </p>
            </Card>
          </motion.div>
        </div>

        {/* Quick Actions */}
        <motion.div variants={fadeInUp} className="flex flex-wrap gap-4 justify-center">
          <Button 
            size="lg" 
            className="bg-secondary hover:bg-secondary/90"
            onClick={() => navigate('/consumer-home')}
          >
            <Zap className="w-4 h-4 mr-2" />
            View Full Dashboard
            <ArrowRight className="w-4 h-4 ml-2" />
          </Button>
          <Button 
            size="lg" 
            variant="outline"
            onClick={() => navigate('/consumer-home')}
          >
            <Download className="w-4 h-4 mr-2" />
            Download Obligation Report
          </Button>
        </motion.div>
      </div>
    </motion.div>
  );
}
