import { useState, useMemo } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Info, Building2, MapPin, Zap, TrendingUp, TrendingDown, Download, FileText, GitCompare, Calendar, X, Filter, Search, ArrowLeftRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { ProfitCustomerData } from "../types";
import { Sparkline } from "./Sparkline";
import jsPDF from "jspdf";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer, Area, AreaChart, Legend } from "recharts";
import { Input } from "@/components/ui/input";

type GrowthFilter = 'all' | 'high-growth' | 'declining' | 'stable';

interface ExposureTreemapProps {
  customers: ProfitCustomerData[];
  customerDetails: Array<{
    id: string;
    name: string;
    state: string;
    discom: string;
    category: string;
    earnings: number;
    growthPercent: number;
  }>;
}

type ViewMode = 'sector' | 'discom' | 'state';
type ModalView = 'single' | 'compare';

interface TreemapNode {
  name: string;
  value: number;
  growthPercent: number;
  customers: string[];
  trendData?: number[];
}

interface CustomerPerformance {
  name: string;
  earnings: number;
  growthPercent: number;
  state: string;
  discom: string;
}

// Mock historical data for sectors - in production this would come from API
const generateMockTrendData = (currentValue: number, growth: number): number[] => {
  const months = 6;
  const data: number[] = [];
  let baseValue = currentValue / (1 + growth / 100);
  
  for (let i = 0; i < months; i++) {
    const variance = (Math.random() - 0.5) * 0.2;
    const monthValue = baseValue * (1 + (i / months) * (growth / 100) + variance * (growth / 100));
    data.push(Math.max(0, monthValue));
  }
  data.push(currentValue);
  return data;
};

// Mock monthly breakdown data
const generateMonthlyData = (node: TreemapNode, months: string[]) => {
  return months.map((month, idx) => {
    const factor = 0.7 + (idx / months.length) * 0.3 + (Math.random() - 0.5) * 0.2;
    return {
      month,
      value: node.value * factor,
      growth: node.growthPercent * (0.5 + Math.random()),
      customers: node.customers.length
    };
  });
};

const MONTHS = ['Jul 2024', 'Aug 2024', 'Sep 2024', 'Oct 2024', 'Nov 2024', 'Dec 2024'];
const FULL_YEAR_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

// Generate 12-month historical data for a sector with YoY comparison
const generate12MonthTrendData = (node: TreemapNode, includeYoY: boolean = false) => {
  const baseValue = node.value * 0.6;
  const monthlyGrowth = node.growthPercent / 12;
  
  return FULL_YEAR_MONTHS.map((month, idx) => {
    const factor = 1 + (idx / 12) * (node.growthPercent / 100);
    const variance = (Math.random() - 0.5) * 0.15;
    const currentValue = baseValue * factor * (1 + variance);
    // Previous year was ~15-25% lower with different variance
    const prevYearFactor = 0.75 + Math.random() * 0.1;
    const prevYearValue = currentValue * prevYearFactor;
    
    return {
      month,
      fullMonth: `${month} 2024`,
      value: currentValue,
      prevYearValue: includeYoY ? prevYearValue : undefined,
      customers: Math.floor(node.customers.length * (0.7 + idx * 0.03 + Math.random() * 0.1)),
      growth: monthlyGrowth * (1 + variance),
      yoyChange: includeYoY ? ((currentValue - prevYearValue) / prevYearValue * 100) : undefined
    };
  });
};

export function ExposureTreemap({ customers, customerDetails }: ExposureTreemapProps) {
  const [viewMode, setViewMode] = useState<ViewMode>('sector');
  const [selectedNode, setSelectedNode] = useState<TreemapNode | null>(null);
  const [compareNode, setCompareNode] = useState<TreemapNode | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalView, setModalView] = useState<ModalView>('single');
  const [selectedMonth, setSelectedMonth] = useState<string>('all');
  const [compareMonth, setCompareMonth] = useState<string>('all');
  const [growthFilter, setGrowthFilter] = useState<GrowthFilter>('all');
  const [customerSearch, setCustomerSearch] = useState<string>('');
  const [showYoY, setShowYoY] = useState<boolean>(false);

  // Get customer performance details for a sector with growth filtering and search
  const getCustomerPerformance = (customerNames: string[], filter: GrowthFilter = 'all', search: string = ''): CustomerPerformance[] => {
    let customers = customerNames.map(name => {
      const customer = customerDetails.find(c => c.name === name);
      return {
        name,
        earnings: customer?.earnings || 0,
        growthPercent: customer?.growthPercent || 0,
        state: customer?.state || 'Unknown',
        discom: customer?.discom || 'Unknown',
      };
    }).sort((a, b) => b.earnings - a.earnings);

    // Apply search filter
    if (search.trim()) {
      const searchLower = search.toLowerCase();
      customers = customers.filter(c => 
        c.name.toLowerCase().includes(searchLower) ||
        c.state.toLowerCase().includes(searchLower) ||
        c.discom.toLowerCase().includes(searchLower)
      );
    }

    // Apply growth filter
    switch (filter) {
      case 'high-growth':
        return customers.filter(c => c.growthPercent >= 10);
      case 'declining':
        return customers.filter(c => c.growthPercent < 0);
      case 'stable':
        return customers.filter(c => c.growthPercent >= 0 && c.growthPercent < 10);
      default:
        return customers;
    }
  };

  // Get filter badge color
  const getFilterBadgeVariant = (filter: GrowthFilter): "default" | "secondary" | "destructive" | "outline" => {
    switch (filter) {
      case 'high-growth': return 'default';
      case 'declining': return 'destructive';
      case 'stable': return 'secondary';
      default: return 'outline';
    }
  };

  const handleNodeClick = (node: TreemapNode) => {
    if (modalView === 'compare' && isModalOpen && selectedNode) {
      setCompareNode(node);
    } else {
      setSelectedNode(node);
      setCompareNode(null);
      setModalView('single');
      setIsModalOpen(true);
    }
  };

  const exportToCSV = (node: TreemapNode) => {
    const customers = getCustomerPerformance(node.customers);
    const headers = ['Rank', 'Customer Name', 'State', 'DISCOM', 'Earnings (₹)', 'Growth (%)'];
    const rows = customers.map((c, idx) => [
      idx + 1,
      c.name,
      c.state,
      c.discom,
      c.earnings.toFixed(2),
      c.growthPercent.toFixed(2)
    ]);
    
    const csvContent = [
      `Sector: ${node.name}`,
      `Total Volume: ${formatCurrency(node.value)}`,
      `Average Growth: ${node.growthPercent.toFixed(2)}%`,
      '',
      headers.join(','),
      ...rows.map(row => row.join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `${node.name.replace(/\s+/g, '_')}_performance.csv`;
    link.click();
  };

  const exportToPDF = (node: TreemapNode) => {
    const customers = getCustomerPerformance(node.customers);
    const doc = new jsPDF();
    
    // Header
    doc.setFontSize(18);
    doc.setTextColor(34, 139, 34);
    doc.text(`${node.name} - Customer Performance`, 20, 20);
    
    // Summary
    doc.setFontSize(12);
    doc.setTextColor(0, 0, 0);
    doc.text(`Total Volume: ${formatCurrency(node.value)}`, 20, 35);
    doc.text(`Total Customers: ${node.customers.length}`, 20, 42);
    doc.text(`Average Growth: ${node.growthPercent.toFixed(2)}%`, 20, 49);
    
    // Table header
    doc.setFontSize(10);
    doc.setFillColor(34, 139, 34);
    doc.rect(20, 58, 170, 8, 'F');
    doc.setTextColor(255, 255, 255);
    doc.text('Rank', 25, 64);
    doc.text('Customer Name', 40, 64);
    doc.text('State', 100, 64);
    doc.text('DISCOM', 125, 64);
    doc.text('Earnings', 150, 64);
    doc.text('Growth', 175, 64);
    
    // Table rows
    doc.setTextColor(0, 0, 0);
    let yPos = 72;
    customers.slice(0, 25).forEach((c, idx) => {
      if (yPos > 280) {
        doc.addPage();
        yPos = 20;
      }
      doc.text(`${idx + 1}`, 25, yPos);
      doc.text(c.name.substring(0, 25), 40, yPos);
      doc.text(c.state.substring(0, 10), 100, yPos);
      doc.text(c.discom.substring(0, 10), 125, yPos);
      doc.text(formatCurrency(c.earnings), 150, yPos);
      doc.setTextColor(c.growthPercent >= 0 ? 34 : 220, c.growthPercent >= 0 ? 139 : 53, c.growthPercent >= 0 ? 34 : 69);
      doc.text(`${c.growthPercent >= 0 ? '+' : ''}${c.growthPercent.toFixed(1)}%`, 175, yPos);
      doc.setTextColor(0, 0, 0);
      yPos += 7;
    });
    
    doc.save(`${node.name.replace(/\s+/g, '_')}_performance.pdf`);
  };
  const treemapData = useMemo(() => {
    const groupedData: Record<string, TreemapNode> = {};

    customerDetails.forEach((customer) => {
      let key: string;
      switch (viewMode) {
        case 'sector':
          // Map categories to sectors
          if (customer.category?.includes('Steel') || customer.name.toLowerCase().includes('steel')) {
            key = 'Steel & Metals';
          } else if (customer.category?.includes('Textile') || customer.name.toLowerCase().includes('textile')) {
            key = 'Textiles';
          } else if (customer.category?.includes('Chemical') || customer.name.toLowerCase().includes('chemical') || customer.name.toLowerCase().includes('polymer')) {
            key = 'Chemicals';
          } else if (customer.name.toLowerCase().includes('paper') || customer.name.toLowerCase().includes('mill')) {
            key = 'Paper & Pulp';
          } else if (customer.name.toLowerCase().includes('ceramic')) {
            key = 'Ceramics';
          } else if (customer.name.toLowerCase().includes('auto') || customer.name.toLowerCase().includes('parts')) {
            key = 'Automotive';
          } else if (customer.name.toLowerCase().includes('beverage') || customer.name.toLowerCase().includes('food')) {
            key = 'Food & Beverages';
          } else if (customer.name.toLowerCase().includes('plastic')) {
            key = 'Plastics';
          } else {
            key = 'Commercial Buildings';
          }
          break;
        case 'discom':
          key = customer.discom || 'Unknown';
          break;
        case 'state':
          key = customer.state || 'Unknown';
          break;
        default:
          key = 'Other';
      }

      if (!groupedData[key]) {
        groupedData[key] = {
          name: key,
          value: 0,
          growthPercent: 0,
          customers: [],
          trendData: [],
        };
      }
      
      groupedData[key].value += customer.earnings;
      groupedData[key].customers.push(customer.name);
      // Aggregate growth (simple average for now)
      const currentCount = groupedData[key].customers.length;
      groupedData[key].growthPercent = 
        ((groupedData[key].growthPercent * (currentCount - 1)) + customer.growthPercent) / currentCount;
    });

    // Generate trend data for each node
    Object.values(groupedData).forEach(node => {
      node.trendData = generateMockTrendData(node.value, node.growthPercent);
    });

    return Object.values(groupedData).sort((a, b) => b.value - a.value);
  }, [customerDetails, viewMode]);

  // Get filtered data based on selected month
  const getFilteredNodeData = (node: TreemapNode, month: string) => {
    if (month === 'all') return node;
    const monthlyData = generateMonthlyData(node, MONTHS);
    const monthData = monthlyData.find(m => m.month === month);
    if (!monthData) return node;
    return {
      ...node,
      value: monthData.value,
      growthPercent: monthData.growth
    };
  };

  const totalValue = treemapData.reduce((sum, node) => sum + node.value, 0);
  const maxValue = Math.max(...treemapData.map(n => n.value));

  const formatCurrency = (value: number) => {
    if (value >= 100000) return `₹${(value / 100000).toFixed(2)}L`;
    if (value >= 1000) return `₹${(value / 1000).toFixed(1)}K`;
    return `₹${value.toFixed(0)}`;
  };

  const getGrowthBorderColor = (growth: number) => {
    if (growth >= 15) return 'border-l-emerald-400';
    if (growth >= 5) return 'border-l-teal-400';
    if (growth >= 0) return 'border-l-cyan-400';
    if (growth >= -5) return 'border-l-orange-400';
    return 'border-l-red-400';
  };

  const getGrowthTextColor = (growth: number) => {
    if (growth >= 15) return 'text-emerald-400';
    if (growth >= 5) return 'text-teal-400';
    if (growth >= 0) return 'text-cyan-400';
    if (growth >= -5) return 'text-orange-400';
    return 'text-red-400';
  };

  const getViewIcon = (mode: ViewMode) => {
    switch (mode) {
      case 'sector': return <Building2 className="w-3.5 h-3.5" />;
      case 'discom': return <Zap className="w-3.5 h-3.5" />;
      case 'state': return <MapPin className="w-3.5 h-3.5" />;
    }
  };

  return (
    <Card className="bg-card border-border overflow-hidden">
      <div className="p-4 border-b border-border">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <h3 className="text-base font-semibold text-foreground font-outfit">Portfolio Concentration</h3>
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger>
                  <Info className="w-4 h-4 text-muted-foreground hover:text-foreground cursor-help" />
                </TooltipTrigger>
                <TooltipContent side="top" className="max-w-[280px]">
                  <p className="text-xs">Box size represents commission volume. Color intensity shows profit growth rate.</p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          </div>
          
          <div className="flex items-center gap-1 bg-muted rounded-lg p-0.5">
            {(['sector', 'discom', 'state'] as ViewMode[]).map((mode) => (
              <Button
                key={mode}
                variant={viewMode === mode ? 'default' : 'ghost'}
                size="sm"
                onClick={() => setViewMode(mode)}
                className={cn(
                  "h-7 px-3 text-xs font-medium transition-all",
                  viewMode === mode 
                    ? "bg-primary text-primary-foreground shadow-sm" 
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                {getViewIcon(mode)}
                <span className="ml-1.5 capitalize">{mode === 'discom' ? 'DISCOM' : mode}</span>
              </Button>
            ))}
          </div>
        </div>
      </div>

      {/* Treemap Grid */}
      <div className="p-4">
        <div className="grid grid-cols-4 gap-2 min-h-[200px]">
          {treemapData.slice(0, 8).map((node, index) => {
            const sizeRatio = node.value / maxValue;
            const colSpan = sizeRatio > 0.5 ? 2 : 1;
            const rowSpan = index < 2 && sizeRatio > 0.3 ? 2 : 1;
            
            return (
              <TooltipProvider key={node.name}>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <div
                      onClick={() => handleNodeClick(node)}
                      className={cn(
                        "group relative rounded-lg p-3 cursor-pointer transition-all duration-300",
                        "bg-card border border-border border-l-4",
                        "hover:scale-[1.03] hover:shadow-xl hover:shadow-primary/20",
                        "hover:border-primary/50 hover:bg-muted/50",
                        getGrowthBorderColor(node.growthPercent),
                        colSpan === 2 && "col-span-2",
                        rowSpan === 2 && "row-span-2"
                      )}
                      style={{
                        minHeight: rowSpan === 2 ? '140px' : '70px',
                      }}
                    >
                      {/* Glow effect on hover */}
                      <div className="absolute inset-0 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none bg-gradient-to-br from-primary/5 to-transparent" />
                      
                      <div className="relative flex flex-col h-full justify-between">
                        <div>
                          <div className="flex items-center justify-between">
                            <p className={cn("text-xs font-semibold truncate transition-colors flex-1", getGrowthTextColor(node.growthPercent))}>{node.name}</p>
                            {/* Sparkline */}
                            {node.trendData && node.trendData.length > 1 && (
                              <Sparkline 
                                data={node.trendData} 
                                width={rowSpan === 2 ? 50 : 35}
                                height={rowSpan === 2 ? 16 : 12}
                                strokeColor={node.growthPercent >= 0 ? '#34d399' : '#f87171'}
                                fillColor={node.growthPercent >= 0 ? '#34d399' : '#f87171'}
                                className="ml-2 opacity-70 group-hover:opacity-100 transition-opacity"
                              />
                            )}
                          </div>
                          <p className="text-lg font-bold text-foreground mt-1 group-hover:text-primary transition-colors">{formatCurrency(node.value)}</p>
                        </div>
                        <div className="flex items-center justify-between mt-2">
                          <span className="text-[10px] text-muted-foreground">
                            {node.customers.length} customers
                          </span>
                          <span className={cn("text-[10px] font-medium", getGrowthTextColor(node.growthPercent))}>
                            {node.growthPercent >= 0 ? '+' : ''}{node.growthPercent.toFixed(1)}%
                          </span>
                        </div>
                      </div>
                    </div>
                  </TooltipTrigger>
                  <TooltipContent side="top" className="max-w-[250px]">
                    <div className="space-y-2">
                      <p className="font-semibold">{node.name}</p>
                      <p className="text-xs text-muted-foreground">Click to see customer breakdown</p>
                    </div>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            );
          })}
        </div>

        {/* Legend */}
        <div className="flex items-center justify-center gap-4 mt-4 pt-4 border-t border-border">
          <div className="flex items-center gap-3 text-xs text-muted-foreground">
            <span>Growth:</span>
            <div className="flex items-center gap-1.5">
              <div className="w-3 h-3 rounded border-l-2 border-l-emerald-400 bg-card" />
              <span className="text-emerald-400">&gt;15%</span>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="w-3 h-3 rounded border-l-2 border-l-teal-400 bg-card" />
              <span className="text-teal-400">5-15%</span>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="w-3 h-3 rounded border-l-2 border-l-cyan-400 bg-card" />
              <span className="text-cyan-400">0-5%</span>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="w-3 h-3 rounded border-l-2 border-l-orange-400 bg-card" />
              <span className="text-orange-400">&lt;0%</span>
            </div>
          </div>
        </div>
      </div>

      {/* Drill-down Modal */}
      <Dialog open={isModalOpen} onOpenChange={(open) => {
        setIsModalOpen(open);
        if (!open) {
          setCompareNode(null);
          setModalView('single');
        }
      }}>
        <DialogContent className={cn("bg-card border-border", modalView === 'compare' ? "max-w-5xl" : "max-w-2xl")}>
          <DialogHeader>
            <div className="flex items-center justify-between">
              <DialogTitle className="flex items-center gap-3 font-outfit">
                <div className={cn("w-1 h-6 rounded-full", selectedNode && getGrowthBorderColor(selectedNode.growthPercent).replace('border-l-', 'bg-'))} />
                <span>{modalView === 'compare' ? 'Sector Comparison' : `${selectedNode?.name} - Customer Performance`}</span>
              </DialogTitle>
              <div className="flex items-center gap-2">
                <Tabs value={modalView} onValueChange={(v) => setModalView(v as ModalView)}>
                  <TabsList className="h-8">
                    <TabsTrigger value="single" className="text-xs h-7 px-3">
                      <FileText className="w-3 h-3 mr-1" />
                      Single
                    </TabsTrigger>
                    <TabsTrigger value="compare" className="text-xs h-7 px-3">
                      <GitCompare className="w-3 h-3 mr-1" />
                      Compare
                    </TabsTrigger>
                  </TabsList>
                </Tabs>
                {selectedNode && modalView === 'single' && (
                  <div className="flex items-center gap-1">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => exportToCSV(selectedNode)}
                      className="h-8 px-2 text-xs"
                    >
                      <Download className="w-3 h-3 mr-1" />
                      CSV
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => exportToPDF(selectedNode)}
                      className="h-8 px-2 text-xs"
                    >
                      <FileText className="w-3 h-3 mr-1" />
                      PDF
                    </Button>
                  </div>
                )}
              </div>
            </div>
          </DialogHeader>
          
          {modalView === 'single' && selectedNode && (
            <div className="space-y-4">
              {/* Summary Stats */}
              <div className="grid grid-cols-3 gap-3">
                <div className="bg-muted/30 rounded-lg p-3 border border-border">
                  <p className="text-xs text-muted-foreground">Total Volume</p>
                  <p className="text-lg font-bold text-foreground">{formatCurrency(selectedNode.value)}</p>
                </div>
                <div className="bg-muted/30 rounded-lg p-3 border border-border">
                  <p className="text-xs text-muted-foreground">Customers</p>
                  <p className="text-lg font-bold text-foreground">{selectedNode.customers.length}</p>
                </div>
                <div className="bg-muted/30 rounded-lg p-3 border border-border">
                  <p className="text-xs text-muted-foreground">Avg Growth</p>
                  <p className={cn("text-lg font-bold", getGrowthTextColor(selectedNode.growthPercent))}>
                    {selectedNode.growthPercent >= 0 ? '+' : ''}{selectedNode.growthPercent.toFixed(1)}%
                  </p>
                </div>
              </div>

              {/* 12-Month Historical Trend Chart */}
              <div className="bg-muted/20 rounded-lg p-4 border border-border">
                <div className="flex items-center justify-between mb-3">
                  <h4 className="text-sm font-semibold text-foreground">12-Month Performance Trend</h4>
                  <div className="flex items-center gap-2">
                    <Button
                      variant={showYoY ? 'default' : 'outline'}
                      size="sm"
                      onClick={() => setShowYoY(!showYoY)}
                      className={cn("h-7 text-xs px-3", showYoY && "bg-primary")}
                    >
                      <ArrowLeftRight className="w-3 h-3 mr-1" />
                      YoY Compare
                    </Button>
                    <Badge variant="outline" className="text-[10px]">Historical</Badge>
                  </div>
                </div>
                <div className="h-[160px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={generate12MonthTrendData(selectedNode, showYoY)} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                      <defs>
                        <linearGradient id="colorValue" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor={selectedNode.growthPercent >= 0 ? '#34d399' : '#f87171'} stopOpacity={0.3}/>
                          <stop offset="95%" stopColor={selectedNode.growthPercent >= 0 ? '#34d399' : '#f87171'} stopOpacity={0}/>
                        </linearGradient>
                        <linearGradient id="colorPrevYear" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#94a3b8" stopOpacity={0.2}/>
                          <stop offset="95%" stopColor="#94a3b8" stopOpacity={0}/>
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" opacity={0.3} />
                      <XAxis 
                        dataKey="month" 
                        tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 10 }}
                        axisLine={{ stroke: 'hsl(var(--border))' }}
                        tickLine={false}
                      />
                      <YAxis 
                        tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 10 }}
                        axisLine={false}
                        tickLine={false}
                        tickFormatter={(value) => `₹${(value / 1000).toFixed(0)}K`}
                      />
                      <RechartsTooltip
                        contentStyle={{
                          backgroundColor: 'hsl(var(--card))',
                          border: '1px solid hsl(var(--border))',
                          borderRadius: '8px',
                          fontSize: '12px'
                        }}
                        labelStyle={{ color: 'hsl(var(--foreground))' }}
                        formatter={(value: number, name: string) => [
                          formatCurrency(value), 
                          name === 'value' ? '2024' : '2023'
                        ]}
                      />
                      {showYoY && (
                        <Legend 
                          verticalAlign="top" 
                          height={24}
                          formatter={(value) => (
                            <span className="text-xs text-muted-foreground">
                              {value === 'value' ? '2024' : '2023'}
                            </span>
                          )}
                        />
                      )}
                      {showYoY && (
                        <Area 
                          type="monotone" 
                          dataKey="prevYearValue" 
                          stroke="#94a3b8"
                          strokeWidth={1.5}
                          strokeDasharray="4 4"
                          fill="url(#colorPrevYear)"
                          name="prevYear"
                        />
                      )}
                      <Area 
                        type="monotone" 
                        dataKey="value" 
                        stroke={selectedNode.growthPercent >= 0 ? '#34d399' : '#f87171'}
                        strokeWidth={2}
                        fill="url(#colorValue)"
                        name="value"
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
                {showYoY && (
                  <div className="flex items-center justify-center gap-4 mt-2 pt-2 border-t border-border">
                    <div className="flex items-center gap-2 text-xs">
                      <div className="w-3 h-0.5 bg-emerald-400 rounded" />
                      <span className="text-muted-foreground">2024 (Current)</span>
                    </div>
                    <div className="flex items-center gap-2 text-xs">
                      <div className="w-3 h-0.5 bg-slate-400 rounded" style={{ borderStyle: 'dashed' }} />
                      <span className="text-muted-foreground">2023 (Previous)</span>
                    </div>
                  </div>
                )}
              </div>

              {/* Customer Search and Growth Rate Filter */}
              <div className="flex items-center gap-3 p-3 bg-muted/20 rounded-lg border border-border flex-wrap">
                <div className="relative flex-1 min-w-[180px]">
                  <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
                  <Input
                    type="text"
                    placeholder="Search customers..."
                    value={customerSearch}
                    onChange={(e) => setCustomerSearch(e.target.value)}
                    className="h-8 pl-8 text-xs bg-background border-border"
                  />
                </div>
                <div className="h-6 w-px bg-border" />
                <Filter className="w-4 h-4 text-muted-foreground" />
                <div className="flex items-center gap-2">
                  {(['all', 'high-growth', 'declining', 'stable'] as GrowthFilter[]).map((filter) => (
                    <Button
                      key={filter}
                      variant={growthFilter === filter ? 'default' : 'outline'}
                      size="sm"
                      onClick={() => setGrowthFilter(filter)}
                      className={cn(
                        "h-7 text-xs px-3",
                        growthFilter === filter && filter === 'high-growth' && "bg-emerald-600 hover:bg-emerald-700",
                        growthFilter === filter && filter === 'declining' && "bg-red-600 hover:bg-red-700",
                        growthFilter === filter && filter === 'stable' && "bg-cyan-600 hover:bg-cyan-700"
                      )}
                    >
                      {filter === 'all' && 'All'}
                      {filter === 'high-growth' && (
                        <span className="flex items-center gap-1">
                          <TrendingUp className="w-3 h-3" /> High Growth
                        </span>
                      )}
                      {filter === 'declining' && (
                        <span className="flex items-center gap-1">
                          <TrendingDown className="w-3 h-3" /> Declining
                        </span>
                      )}
                      {filter === 'stable' && 'Stable'}
                    </Button>
                  ))}
                </div>
                {(growthFilter !== 'all' || customerSearch) && (
                  <Badge variant={getFilterBadgeVariant(growthFilter)} className="text-[10px] ml-auto">
                    {getCustomerPerformance(selectedNode.customers, growthFilter, customerSearch).length} results
                  </Badge>
                )}
              </div>

              {/* Customer List */}
              <div className="max-h-[180px] overflow-y-auto space-y-2">
                {getCustomerPerformance(selectedNode.customers, growthFilter, customerSearch).length === 0 ? (
                  <div className="text-center py-6 text-muted-foreground">
                    <Search className="w-8 h-8 mx-auto mb-2 opacity-50" />
                    <p className="text-sm">No customers match your search or filter</p>
                    <Button 
                      variant="link" 
                      size="sm" 
                      onClick={() => { setGrowthFilter('all'); setCustomerSearch(''); }} 
                      className="mt-1"
                    >
                      Clear all filters
                    </Button>
                  </div>
                ) : (
                  getCustomerPerformance(selectedNode.customers, growthFilter, customerSearch).map((customer, idx) => (
                    <div 
                      key={customer.name}
                      className="flex items-center justify-between p-3 bg-muted/20 rounded-lg border border-border hover:bg-muted/40 transition-colors"
                    >
                      <div className="flex items-center gap-3">
                        <span className="text-xs text-muted-foreground w-5">{idx + 1}</span>
                        <div>
                          <p className="text-sm font-medium text-foreground">{customer.name}</p>
                          <div className="flex items-center gap-2 mt-0.5">
                            <Badge variant="outline" className="text-[10px] px-1.5 py-0">{customer.state}</Badge>
                            <Badge variant="secondary" className="text-[10px] px-1.5 py-0">{customer.discom}</Badge>
                          </div>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-semibold text-foreground">{formatCurrency(customer.earnings)}</p>
                        <div className={cn("flex items-center gap-1 text-xs", getGrowthTextColor(customer.growthPercent))}>
                          {customer.growthPercent >= 0 ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
                          <span>{customer.growthPercent >= 0 ? '+' : ''}{customer.growthPercent.toFixed(1)}%</span>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {modalView === 'compare' && (
            <div className="space-y-4">
              {/* Time Filter for Comparison */}
              <div className="flex items-center gap-4 p-3 bg-muted/20 rounded-lg border border-border">
                <Calendar className="w-4 h-4 text-muted-foreground" />
                <div className="flex items-center gap-2 flex-1">
                  <span className="text-xs text-muted-foreground">Left sector:</span>
                  <Select value={selectedMonth} onValueChange={setSelectedMonth}>
                    <SelectTrigger className="h-7 w-32 text-xs">
                      <SelectValue placeholder="Select month" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Time</SelectItem>
                      {MONTHS.map(month => (
                        <SelectItem key={month} value={month}>{month}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex items-center gap-2 flex-1">
                  <span className="text-xs text-muted-foreground">Right sector:</span>
                  <Select value={compareMonth} onValueChange={setCompareMonth}>
                    <SelectTrigger className="h-7 w-32 text-xs">
                      <SelectValue placeholder="Select month" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Time</SelectItem>
                      {MONTHS.map(month => (
                        <SelectItem key={month} value={month}>{month}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {!compareNode ? (
                <div className="text-center py-8 border-2 border-dashed border-border rounded-lg">
                  <GitCompare className="w-12 h-12 mx-auto text-muted-foreground mb-3" />
                  <p className="text-muted-foreground">Click another sector in the treemap to compare with <span className="text-primary font-medium">{selectedNode?.name}</span></p>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-4">
                  {/* Left Sector */}
                  {(() => {
                    const filteredLeft = selectedNode ? getFilteredNodeData(selectedNode, selectedMonth) : null;
                    return filteredLeft && (
                      <div className="space-y-3">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <div className={cn("w-1 h-5 rounded-full", getGrowthBorderColor(filteredLeft.growthPercent).replace('border-l-', 'bg-'))} />
                            <h4 className="font-semibold text-foreground">{filteredLeft.name}</h4>
                            {selectedMonth !== 'all' && (
                              <Badge variant="outline" className="text-[10px]">{selectedMonth}</Badge>
                            )}
                          </div>
                          <Button variant="ghost" size="sm" onClick={() => exportToCSV(filteredLeft)} className="h-7">
                            <Download className="w-3 h-3" />
                          </Button>
                        </div>
                        <div className="grid grid-cols-3 gap-2">
                          <div className="bg-muted/30 rounded-lg p-2 border border-border">
                            <p className="text-[10px] text-muted-foreground">Volume</p>
                            <p className="text-sm font-bold text-foreground">{formatCurrency(filteredLeft.value)}</p>
                          </div>
                          <div className="bg-muted/30 rounded-lg p-2 border border-border">
                            <p className="text-[10px] text-muted-foreground">Customers</p>
                            <p className="text-sm font-bold text-foreground">{filteredLeft.customers.length}</p>
                          </div>
                          <div className="bg-muted/30 rounded-lg p-2 border border-border">
                            <p className="text-[10px] text-muted-foreground">Growth</p>
                            <p className={cn("text-sm font-bold", getGrowthTextColor(filteredLeft.growthPercent))}>
                              {filteredLeft.growthPercent >= 0 ? '+' : ''}{filteredLeft.growthPercent.toFixed(1)}%
                            </p>
                          </div>
                        </div>
                        <div className="max-h-[220px] overflow-y-auto space-y-1.5">
                          {getCustomerPerformance(filteredLeft.customers).map((customer, idx) => (
                            <div key={customer.name} className="flex items-center justify-between p-2 bg-muted/20 rounded border border-border">
                              <div className="flex items-center gap-2">
                                <span className="text-[10px] text-muted-foreground w-4">{idx + 1}</span>
                                <p className="text-xs font-medium text-foreground truncate max-w-[120px]">{customer.name}</p>
                              </div>
                              <div className="text-right">
                                <p className="text-xs font-semibold text-foreground">{formatCurrency(customer.earnings)}</p>
                                <span className={cn("text-[10px]", getGrowthTextColor(customer.growthPercent))}>
                                  {customer.growthPercent >= 0 ? '+' : ''}{customer.growthPercent.toFixed(1)}%
                                </span>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  })()}

                  {/* Right Sector */}
                  {(() => {
                    const filteredRight = getFilteredNodeData(compareNode, compareMonth);
                    return (
                      <div className="space-y-3">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <div className={cn("w-1 h-5 rounded-full", getGrowthBorderColor(filteredRight.growthPercent).replace('border-l-', 'bg-'))} />
                            <h4 className="font-semibold text-foreground">{filteredRight.name}</h4>
                            {compareMonth !== 'all' && (
                              <Badge variant="outline" className="text-[10px]">{compareMonth}</Badge>
                            )}
                          </div>
                          <Button variant="ghost" size="sm" onClick={() => exportToCSV(filteredRight)} className="h-7">
                            <Download className="w-3 h-3" />
                          </Button>
                        </div>
                        <div className="grid grid-cols-3 gap-2">
                          <div className="bg-muted/30 rounded-lg p-2 border border-border">
                            <p className="text-[10px] text-muted-foreground">Volume</p>
                            <p className="text-sm font-bold text-foreground">{formatCurrency(filteredRight.value)}</p>
                          </div>
                          <div className="bg-muted/30 rounded-lg p-2 border border-border">
                            <p className="text-[10px] text-muted-foreground">Customers</p>
                            <p className="text-sm font-bold text-foreground">{filteredRight.customers.length}</p>
                          </div>
                          <div className="bg-muted/30 rounded-lg p-2 border border-border">
                            <p className="text-[10px] text-muted-foreground">Growth</p>
                            <p className={cn("text-sm font-bold", getGrowthTextColor(filteredRight.growthPercent))}>
                              {filteredRight.growthPercent >= 0 ? '+' : ''}{filteredRight.growthPercent.toFixed(1)}%
                            </p>
                          </div>
                        </div>
                        <div className="max-h-[220px] overflow-y-auto space-y-1.5">
                          {getCustomerPerformance(filteredRight.customers).map((customer, idx) => (
                            <div key={customer.name} className="flex items-center justify-between p-2 bg-muted/20 rounded border border-border">
                              <div className="flex items-center gap-2">
                                <span className="text-[10px] text-muted-foreground w-4">{idx + 1}</span>
                                <p className="text-xs font-medium text-foreground truncate max-w-[120px]">{customer.name}</p>
                              </div>
                              <div className="text-right">
                                <p className="text-xs font-semibold text-foreground">{formatCurrency(customer.earnings)}</p>
                                <span className={cn("text-[10px]", getGrowthTextColor(customer.growthPercent))}>
                                  {customer.growthPercent >= 0 ? '+' : ''}{customer.growthPercent.toFixed(1)}%
                                </span>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  })()}
                </div>
              )}

              {/* Comparison Summary */}
              {compareNode && selectedNode && (
                <div className="bg-muted/20 rounded-lg p-4 border border-border">
                  <div className="flex items-center justify-between mb-3">
                    <h4 className="text-sm font-semibold text-foreground">Comparison Summary</h4>
                    {(selectedMonth !== 'all' || compareMonth !== 'all') && (
                      <Badge variant="secondary" className="text-[10px]">
                        {selectedMonth !== 'all' ? selectedMonth : 'All Time'} vs {compareMonth !== 'all' ? compareMonth : 'All Time'}
                      </Badge>
                    )}
                  </div>
                  {(() => {
                    const leftData = getFilteredNodeData(selectedNode, selectedMonth);
                    const rightData = getFilteredNodeData(compareNode, compareMonth);
                    return (
                      <div className="grid grid-cols-4 gap-4">
                        <div>
                          <p className="text-xs text-muted-foreground">Volume Difference</p>
                          <p className={cn("text-sm font-bold", leftData.value > rightData.value ? "text-emerald-400" : "text-orange-400")}>
                            {leftData.value > rightData.value ? '+' : ''}{formatCurrency(leftData.value - rightData.value)}
                          </p>
                        </div>
                        <div>
                          <p className="text-xs text-muted-foreground">Customer Count Diff</p>
                          <p className={cn("text-sm font-bold", leftData.customers.length > rightData.customers.length ? "text-emerald-400" : "text-orange-400")}>
                            {leftData.customers.length > rightData.customers.length ? '+' : ''}{leftData.customers.length - rightData.customers.length}
                          </p>
                        </div>
                        <div>
                          <p className="text-xs text-muted-foreground">Growth Difference</p>
                          <p className={cn("text-sm font-bold", leftData.growthPercent > rightData.growthPercent ? "text-emerald-400" : "text-orange-400")}>
                            {leftData.growthPercent > rightData.growthPercent ? '+' : ''}{(leftData.growthPercent - rightData.growthPercent).toFixed(1)}%
                          </p>
                        </div>
                        <div>
                          <p className="text-xs text-muted-foreground">Avg Per Customer</p>
                          <p className="text-sm font-bold text-foreground">
                            {formatCurrency((leftData.value / leftData.customers.length) - (rightData.value / rightData.customers.length))}
                          </p>
                        </div>
                      </div>
                    );
                  })()}
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </Card>
  );
}
