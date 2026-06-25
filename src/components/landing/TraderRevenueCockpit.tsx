import { motion } from 'framer-motion';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  TrendingUp, 
  AlertTriangle, 
  Users, 
  ArrowRight,
  DollarSign,
  Activity,
  Calendar,
  Zap
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { 
  Treemap, 
  ResponsiveContainer,
  Tooltip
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

// Mock portfolio data for treemap
const mockPortfolioData = [
  { name: 'Aggarwal Rice', size: 2.5, profit: 85, color: 'hsl(142, 76%, 36%)' },
  { name: 'Sumod Flour', size: 1.8, profit: 72, color: 'hsl(142, 70%, 45%)' },
  { name: 'Arce Industries', size: 3.2, profit: 45, color: 'hsl(48, 96%, 53%)' },
  { name: 'Metro Steel', size: 2.1, profit: 23, color: 'hsl(25, 95%, 53%)' },
  { name: 'Prakash Textiles', size: 1.5, profit: -5, color: 'hsl(0, 84%, 60%)' },
  { name: 'Sharma Foods', size: 0.9, profit: 68, color: 'hsl(142, 72%, 42%)' },
];

const treemapData = mockPortfolioData.map(item => ({
  name: item.name,
  size: item.size * 1000, // Convert MW to kW for visual scaling
  profit: item.profit,
  fill: item.color,
}));

// Mock profit leak alerts
const mockProfitLeaks = [
  { consumer: 'Prakash Textiles', issue: 'High DSM penalties', loss: 45000, severity: 'critical' },
  { consumer: 'Metro Steel', issue: 'Deviation >15%', loss: 28000, severity: 'warning' },
  { consumer: 'Arce Industries', issue: 'Scheduling gap', loss: 12000, severity: 'info' },
];

// Mock KPIs
const mockTraderKPIs = {
  totalPortfolioVolume: 12.5, // MW
  commissionEarned: 875000,
  activeConsumers: 6,
  avgProfitability: 48,
};

interface TreemapContentProps {
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  name?: string;
  profit?: number;
}

const TreemapContent = ({ x = 0, y = 0, width = 0, height = 0, name, profit }: TreemapContentProps) => {
  if (width < 50 || height < 30) return null;
  
  return (
    <g>
      <text
        x={x + width / 2}
        y={y + height / 2 - 8}
        textAnchor="middle"
        fill="white"
        fontSize={12}
        fontWeight="600"
      >
        {name}
      </text>
      <text
        x={x + width / 2}
        y={y + height / 2 + 10}
        textAnchor="middle"
        fill="white"
        fontSize={10}
        opacity={0.8}
      >
        {profit}% profit
      </text>
    </g>
  );
};

export function TraderRevenueCockpit() {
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
          <h2 className="text-3xl font-bold mb-2">Revenue Cockpit</h2>
          <p className="text-muted-foreground">Your portfolio at a glance</p>
        </motion.div>

        {/* KPI Strip */}
        <motion.div 
          variants={staggerContainer}
          className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8"
        >
          <motion.div variants={fadeInUp}>
            <Card className="p-4 bg-secondary/10 border-secondary/20">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-secondary/20">
                  <Users className="w-5 h-5 text-secondary" />
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Active Consumers</p>
                  <p className="text-2xl font-bold">{mockTraderKPIs.activeConsumers}</p>
                </div>
              </div>
            </Card>
          </motion.div>

          <motion.div variants={fadeInUp}>
            <Card className="p-4 bg-accent/10 border-accent/20">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-accent/20">
                  <Zap className="w-5 h-5 text-accent" />
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Portfolio Volume</p>
                  <p className="text-2xl font-bold">{mockTraderKPIs.totalPortfolioVolume} MW</p>
                </div>
              </div>
            </Card>
          </motion.div>

          <motion.div variants={fadeInUp}>
            <Card className="p-4 border-border/50">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-green-500/20">
                  <DollarSign className="w-5 h-5 text-green-500" />
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Commission Earned</p>
                  <p className="text-2xl font-bold">₹{(mockTraderKPIs.commissionEarned / 1000).toFixed(0)}k</p>
                </div>
              </div>
            </Card>
          </motion.div>

          <motion.div variants={fadeInUp}>
            <Card className="p-4 border-border/50">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-blue-500/20">
                  <TrendingUp className="w-5 h-5 text-blue-500" />
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Avg Profitability</p>
                  <p className="text-2xl font-bold">{mockTraderKPIs.avgProfitability}%</p>
                </div>
              </div>
            </Card>
          </motion.div>
        </motion.div>

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
          {/* Portfolio Treemap */}
          <motion.div variants={fadeInUp} className="lg:col-span-2">
            <Card className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-semibold">Portfolio Overview</h3>
                <p className="text-xs text-muted-foreground">Size = Load (MW) • Color = Profitability</p>
              </div>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <Treemap
                    data={treemapData}
                    dataKey="size"
                    aspectRatio={4/3}
                    stroke="hsl(var(--background))"
                    content={<TreemapContent />}
                  >
                    <Tooltip 
                      contentStyle={{ 
                        backgroundColor: 'hsl(var(--card))', 
                        border: '1px solid hsl(var(--border))',
                        borderRadius: '8px'
                      }}
                      formatter={(value: number, name: string) => {
                        if (name === 'size') return [`${(value/1000).toFixed(1)} MW`, 'Load'];
                        return [value, name];
                      }}
                    />
                  </Treemap>
                </ResponsiveContainer>
              </div>
            </Card>
          </motion.div>

          {/* Profit Leak Alerts */}
          <motion.div variants={fadeInUp}>
            <Card className="p-6 h-full">
              <div className="flex items-center gap-2 mb-4">
                <AlertTriangle className="w-5 h-5 text-warning" />
                <h3 className="font-semibold">Profit Leak Alerts</h3>
              </div>
              <div className="space-y-3">
                {mockProfitLeaks.map((leak, index) => (
                  <div 
                    key={index}
                    className={`p-3 rounded-lg border ${
                      leak.severity === 'critical' 
                        ? 'bg-destructive/10 border-destructive/30' 
                        : leak.severity === 'warning'
                        ? 'bg-warning/10 border-warning/30'
                        : 'bg-muted/50 border-border/50'
                    }`}
                  >
                    <div className="flex items-start justify-between mb-1">
                      <p className="font-medium text-sm">{leak.consumer}</p>
                      <Badge 
                        variant={leak.severity === 'critical' ? 'destructive' : 'secondary'}
                        className="text-xs"
                      >
                        -₹{(leak.loss / 1000).toFixed(0)}k
                      </Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">{leak.issue}</p>
                  </div>
                ))}
              </div>
              <Button 
                variant="ghost" 
                size="sm" 
                className="w-full mt-4 text-muted-foreground"
                onClick={() => navigate('/trader-profit-dashboard')}
              >
                View All Alerts
                <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            </Card>
          </motion.div>
        </div>

        {/* Commission Breakdown */}
        <motion.div variants={fadeInUp}>
          <Card className="p-6 bg-gradient-to-r from-secondary/10 to-accent/10 border-secondary/20">
            <div className="flex flex-col md:flex-row items-center justify-between gap-6">
              <div>
                <p className="text-sm text-muted-foreground mb-1">Total Commission Earned</p>
                <p className="text-4xl font-bold text-secondary">
                  ₹{mockTraderKPIs.commissionEarned.toLocaleString()}
                </p>
                <p className="text-sm text-muted-foreground mt-1">
                  Based on {mockTraderKPIs.totalPortfolioVolume} MW portfolio volume
                </p>
              </div>
              <div className="flex gap-3">
                <Button 
                  size="lg" 
                  className="bg-secondary hover:bg-secondary/90"
                  onClick={() => navigate('/trader-dashboard')}
                >
                  <Activity className="w-4 h-4 mr-2" />
                  Full Dashboard
                </Button>
                <Button 
                  size="lg" 
                  variant="outline"
                  onClick={() => navigate('/trader-calculator')}
                >
                  <Calendar className="w-4 h-4 mr-2" />
                  Bulk Schedule
                </Button>
              </div>
            </div>
          </Card>
        </motion.div>
      </div>
    </motion.div>
  );
}
