import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Download, Building2, Zap, TrendingUp, Clock } from "lucide-react";
import { ConsumerAnalytics } from "../types";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import { toast } from "sonner";

interface ConsumerDetailModalProps {
  consumer: ConsumerAnalytics | null;
  open: boolean;
  onClose: () => void;
}

const formatCurrency = (value: number): string => {
  if (value >= 10000000) {
    return `₹${(value / 10000000).toFixed(2)} Cr`;
  } else if (value >= 100000) {
    return `₹${(value / 100000).toFixed(2)} L`;
  } else if (value >= 1000) {
    return `₹${(value / 1000).toFixed(1)} K`;
  }
  return `₹${value.toFixed(0)}`;
};

const COLORS = ['hsl(var(--secondary))', 'hsl(var(--muted-foreground))'];

export function ConsumerDetailModal({ consumer, open, onClose }: ConsumerDetailModalProps) {
  if (!consumer) return null;

  const todData = [
    { name: 'ToD 1', value: consumer.todPattern.tod1 },
    { name: 'ToD 2', value: consumer.todPattern.tod2 },
    { name: 'ToD 3', value: consumer.todPattern.tod3 },
    { name: 'ToD 4', value: consumer.todPattern.tod4 },
  ];

  const mixData = [
    { name: 'OA', value: consumer.oaShareOptimal },
    { name: 'DISCOM', value: 100 - consumer.oaShareOptimal },
  ];

  const handleDownloadReport = () => {
    toast.success(`Downloading report for ${consumer.consumerName}...`);
    // TODO: Implement actual PDF generation
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-secondary/10">
                <Building2 className="w-5 h-5 text-secondary" />
              </div>
              <div>
                <span className="text-lg">{consumer.consumerName}</span>
                <div className="flex items-center gap-2 mt-1">
                  <Badge variant="outline" className="text-xs">{consumer.state}</Badge>
                  <Badge variant="outline" className="text-xs">{consumer.discom}</Badge>
                  <Badge variant="secondary" className="text-xs">{consumer.category}</Badge>
                </div>
              </div>
            </div>
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6 mt-4">
          {/* Savings Summary */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <Card className="p-4 bg-muted/30">
              <p className="text-xs text-muted-foreground mb-1">Actual Spend</p>
              <p className="text-lg font-bold text-foreground">{formatCurrency(consumer.actualSpend)}</p>
            </Card>
            <Card className="p-4 bg-muted/30">
              <p className="text-xs text-muted-foreground mb-1">Prolt Recommended</p>
              <p className="text-lg font-bold text-secondary">{formatCurrency(consumer.recommendedSpend)}</p>
            </Card>
            <Card className="p-4 bg-emerald-500/10">
              <p className="text-xs text-muted-foreground mb-1">Savings Opportunity</p>
              <p className="text-lg font-bold text-emerald-500">{formatCurrency(consumer.savings)}</p>
            </Card>
            <Card className="p-4 bg-emerald-500/10">
              <p className="text-xs text-muted-foreground mb-1">Savings %</p>
              <p className="text-lg font-bold text-emerald-500">{consumer.savingsPercent.toFixed(1)}%</p>
            </Card>
          </div>

          {/* Charts Row */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* OA-DISCOM Mix */}
            <Card className="p-4 bg-muted/30">
              <h4 className="font-medium text-foreground mb-3 flex items-center gap-2">
                <Zap className="w-4 h-4 text-secondary" />
                Optimal OA–DISCOM Mix
              </h4>
              <div className="h-[160px]">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={mixData}
                      cx="50%"
                      cy="50%"
                      innerRadius={40}
                      outerRadius={60}
                      paddingAngle={2}
                      dataKey="value"
                      label={({ name, value }) => `${name}: ${value.toFixed(0)}%`}
                    >
                      {mixData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index]} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="flex justify-center gap-4 text-xs text-muted-foreground">
                <span>Actual OA: {consumer.oaShareActual.toFixed(0)}%</span>
                <span>→</span>
                <span className="text-secondary">Optimal OA: {consumer.oaShareOptimal.toFixed(0)}%</span>
              </div>
            </Card>

            {/* ToD Pattern */}
            <Card className="p-4 bg-muted/30">
              <h4 className="font-medium text-foreground mb-3 flex items-center gap-2">
                <Clock className="w-4 h-4 text-secondary" />
                ToD Consumption Pattern
              </h4>
              <div className="h-[160px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={todData}>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-border/30" />
                    <XAxis 
                      dataKey="name" 
                      tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 11 }}
                    />
                    <YAxis 
                      tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 11 }}
                      tickFormatter={(v) => `${v}%`}
                    />
                    <Tooltip 
                      formatter={(value: number) => [`${value.toFixed(1)}%`, 'Consumption']}
                      contentStyle={{ background: 'hsl(var(--popover))', border: '1px solid hsl(var(--border))' }}
                    />
                    <Bar dataKey="value" fill="hsl(var(--secondary))" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>
          </div>

          {/* Price vs Predicted */}
          <Card className="p-4 bg-muted/30">
            <h4 className="font-medium text-foreground mb-3 flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-secondary" />
              Price vs Predicted Price by Hour
            </h4>
            <div className="h-[200px]">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={consumer.priceVsPredicted}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-border/30" />
                  <XAxis 
                    dataKey="hour" 
                    tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 11 }}
                    tickFormatter={(v) => `${v}:00`}
                  />
                  <YAxis 
                    tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 11 }}
                    tickFormatter={(v) => `₹${v}`}
                  />
                  <Tooltip 
                    formatter={(value: number, name: string) => [`₹${value.toFixed(2)}/kWh`, name]}
                    contentStyle={{ background: 'hsl(var(--popover))', border: '1px solid hsl(var(--border))' }}
                  />
                  <Line 
                    type="monotone" 
                    dataKey="actualPrice" 
                    name="Actual Price"
                    stroke="hsl(var(--muted-foreground))" 
                    strokeWidth={2}
                    dot={false}
                  />
                  <Line 
                    type="monotone" 
                    dataKey="optimalPrice" 
                    name="Optimal Price"
                    stroke="hsl(var(--secondary))" 
                    strokeWidth={2}
                    strokeDasharray="5 5"
                    dot={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
            <div className="flex justify-center gap-6 mt-2 text-xs text-muted-foreground">
              <span className="flex items-center gap-1.5">
                <div className="w-4 h-0.5 bg-muted-foreground" />
                Actual Price
              </span>
              <span className="flex items-center gap-1.5">
                <div className="w-4 h-0.5 bg-secondary" style={{ borderStyle: 'dashed' }} />
                Optimal Price
              </span>
            </div>
          </Card>

          {/* Download Button */}
          <div className="flex justify-end">
            <Button onClick={handleDownloadReport} className="gap-2">
              <Download className="w-4 h-4" />
              Download Consumer Report (PDF)
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
