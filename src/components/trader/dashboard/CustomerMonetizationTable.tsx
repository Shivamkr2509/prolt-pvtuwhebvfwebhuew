import { useState, useEffect, useCallback, useMemo } from "react";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { 
  Search, 
  Download, 
  FileText, 
  Info, 
  TrendingUp, 
  TrendingDown,
  ChevronUp,
  ChevronDown,
  ArrowUpDown,
  Keyboard,
  Phone,
  MessageSquare,
  Settings,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { ProfitCustomerData, FintechConsumerData } from "../types";
import jsPDF from "jspdf";

interface CustomerMonetizationTableProps {
  customers: ProfitCustomerData[];
  onRowClick: (customer: ProfitCustomerData) => void;
  selectedCustomerId?: string;
  customerDetails?: FintechConsumerData[];
}

type SortKey = 'name' | 'energyTraded' | 'earnings' | 'earningsShare' | 'untappedGap' | 'state' | 'discom';
type SortOrder = 'asc' | 'desc';

// Map customer names to states and discoms
const stateDiscomMap: Record<string, { state: string; discom: string }> = {
  'Aggarwal Steel Industries': { state: 'UP', discom: 'PVVNL' },
  'Balaji Textiles Pvt Ltd': { state: 'Gujarat', discom: 'UGVCL' },
  'Chennai Polymers Corporation': { state: 'Tamil Nadu', discom: 'TNEB' },
  'Delhi Paper Mills': { state: 'UP', discom: 'DVVNL' },
  'Eastern Ceramics Ltd': { state: 'Rajasthan', discom: 'JVVNL' },
  'Faridabad Auto Parts': { state: 'Haryana', discom: 'UHBVN' },
  'Gujarat Chemicals Pvt Ltd': { state: 'Gujarat', discom: 'UGVCL' },
  'Hindustan Plastics': { state: 'Maharashtra', discom: 'MSEDCL' },
  'Indore Beverages Co.': { state: 'MP', discom: 'MPMKVVCL' },
  'Jaipur Marble Works': { state: 'Rajasthan', discom: 'JVVNL' },
};

// Dynamic actions based on customer metrics
const getNextAction = (customer: ProfitCustomerData): { action: string; icon: typeof Phone; color: string } => {
  if (customer.untappedProfitGap > 50000) {
    return { action: 'Increase Bid Limit', icon: TrendingUp, color: 'text-warning' };
  }
  if (customer.actionableAdvice.includes('Shift') || customer.actionableAdvice.includes('ToD')) {
    return { action: 'Contact for Shiftable Load', icon: Phone, color: 'text-primary' };
  }
  if (customer.actionableAdvice.includes('Risk') || customer.actionableAdvice.includes('Payment')) {
    return { action: 'Review Payment Status', icon: MessageSquare, color: 'text-destructive' };
  }
  return { action: 'Maintain Status', icon: Settings, color: 'text-muted-foreground' };
};

export function CustomerMonetizationTable({ 
  customers, 
  onRowClick,
  selectedCustomerId,
  customerDetails = []
}: CustomerMonetizationTableProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedMonth, setSelectedMonth] = useState("all");
  const [stateFilter, setStateFilter] = useState("all");
  const [discomFilter, setDiscomFilter] = useState("all");
  const [sortKey, setSortKey] = useState<SortKey>('earnings');
  const [sortOrder, setSortOrder] = useState<SortOrder>('desc');
  const [focusedIndex, setFocusedIndex] = useState(-1);
  const [showKeyboardHelp, setShowKeyboardHelp] = useState(false);

  const months = [
    { value: "all", label: "All Months" },
    { value: "2024-12", label: "December 2024" },
    { value: "2024-11", label: "November 2024" },
    { value: "2024-10", label: "October 2024" },
  ];

  // Get unique states and discoms
  const uniqueStates = useMemo(() => {
    const states = new Set<string>();
    customers.forEach(c => {
      const detail = customerDetails.find(d => d.id === c.id);
      const mapping = stateDiscomMap[c.name];
      states.add(detail?.state || mapping?.state || 'Unknown');
    });
    return Array.from(states).sort();
  }, [customers, customerDetails]);

  const uniqueDiscoms = useMemo(() => {
    const discoms = new Set<string>();
    customers.forEach(c => {
      const detail = customerDetails.find(d => d.id === c.id);
      const mapping = stateDiscomMap[c.name];
      discoms.add(detail?.discom || mapping?.discom || 'Unknown');
    });
    return Array.from(discoms).sort();
  }, [customers, customerDetails]);

  const formatCurrency = (value: number) => {
    if (value >= 100000) return `₹${(value / 100000).toFixed(2)}L`;
    if (value >= 1000) return `₹${(value / 1000).toFixed(1)}K`;
    return `₹${value.toFixed(0)}`;
  };

  const formatEnergy = (value: number) => {
    if (value >= 1000000) return `${(value / 1000000).toFixed(2)} GWh`;
    if (value >= 1000) return `${(value / 1000).toFixed(1)} MWh`;
    return `${value.toFixed(0)} kWh`;
  };

  const getAdviceBadge = (advice: string) => {
    if (advice.includes("High Gap")) {
      return { className: "bg-warning/10 text-warning border-warning/30", icon: TrendingUp };
    }
    if (advice.includes("Stable")) {
      return { className: "bg-success/10 text-success border-success/30", icon: TrendingDown };
    }
    if (advice.includes("Risk")) {
      return { className: "bg-destructive/10 text-destructive border-destructive/30", icon: TrendingDown };
    }
    return { className: "bg-primary/10 text-primary border-primary/30", icon: TrendingUp };
  };

  const handleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortKey(key);
      setSortOrder('desc');
    }
  };

  const SortIcon = ({ columnKey }: { columnKey: SortKey }) => {
    if (sortKey !== columnKey) {
      return <ArrowUpDown className="w-3 h-3 opacity-50" />;
    }
    return sortOrder === 'asc' ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />;
  };

  // Enhance customers with state/discom data
  const enhancedCustomers = useMemo(() => {
    return customers.map(customer => {
      const detail = customerDetails.find(d => d.id === customer.id);
      const mapping = stateDiscomMap[customer.name];
      return {
        ...customer,
        state: detail?.state || mapping?.state || 'Unknown',
        discom: detail?.discom || mapping?.discom || 'Unknown',
        nextAction: getNextAction(customer),
      };
    });
  }, [customers, customerDetails]);

  const filteredAndSortedCustomers = useMemo(() => {
    let result = enhancedCustomers.filter(customer => {
      const matchesSearch = customer.name.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesState = stateFilter === 'all' || customer.state === stateFilter;
      const matchesDiscom = discomFilter === 'all' || customer.discom === discomFilter;
      return matchesSearch && matchesState && matchesDiscom;
    });

    result.sort((a, b) => {
      let aVal: number | string;
      let bVal: number | string;
      
      switch (sortKey) {
        case 'name': aVal = a.name; bVal = b.name; break;
        case 'energyTraded': aVal = a.energyTradedKwh; bVal = b.energyTradedKwh; break;
        case 'earnings': aVal = a.yourEarnings; bVal = b.yourEarnings; break;
        case 'earningsShare': aVal = a.earningsSharePercent; bVal = b.earningsSharePercent; break;
        case 'untappedGap': aVal = a.untappedProfitGap; bVal = b.untappedProfitGap; break;
        case 'state': aVal = a.state; bVal = b.state; break;
        case 'discom': aVal = a.discom; bVal = b.discom; break;
        default: aVal = a.yourEarnings; bVal = b.yourEarnings;
      }

      if (typeof aVal === 'string' && typeof bVal === 'string') {
        return sortOrder === 'asc' ? aVal.localeCompare(bVal) : bVal.localeCompare(aVal);
      }
      return sortOrder === 'asc' ? (aVal as number) - (bVal as number) : (bVal as number) - (aVal as number);
    });

    return result;
  }, [enhancedCustomers, searchTerm, stateFilter, discomFilter, sortKey, sortOrder]);

  // Keyboard navigation
  const handleKeyDown = useCallback((e: KeyboardEvent) => {
    if (e.key === '/' && !e.ctrlKey && !e.metaKey) {
      e.preventDefault();
      document.getElementById('customer-search')?.focus();
    }
    
    if (e.key === 'j') {
      e.preventDefault();
      setFocusedIndex(prev => Math.min(prev + 1, filteredAndSortedCustomers.length - 1));
    }
    
    if (e.key === 'k') {
      e.preventDefault();
      setFocusedIndex(prev => Math.max(prev - 1, 0));
    }
    
    if (e.key === 'Enter' && focusedIndex >= 0) {
      e.preventDefault();
      onRowClick(filteredAndSortedCustomers[focusedIndex]);
    }

    if (e.key === '?') {
      e.preventDefault();
      setShowKeyboardHelp(prev => !prev);
    }

    if (e.key === 'Escape') {
      setShowKeyboardHelp(false);
      setFocusedIndex(-1);
    }
  }, [focusedIndex, filteredAndSortedCustomers, onRowClick]);

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);

  // CSV Export
  const exportToCSV = () => {
    const headers = ['Customer Name', 'State', 'DISCOM', 'Energy Traded (kWh)', 'Your Earnings (₹)', 'Earnings Share (%)', 'Untapped Gap (₹)', 'Next Action', 'Advice'];
    const rows = filteredAndSortedCustomers.map(c => [
      c.name,
      c.state,
      c.discom,
      c.energyTradedKwh,
      c.yourEarnings,
      c.earningsSharePercent,
      c.untappedProfitGap,
      c.nextAction.action,
      c.actionableAdvice
    ]);
    
    const csvContent = [headers.join(','), ...rows.map(row => row.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `trader_earnings_report_${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
  };

  // PDF Export
  const exportToPDF = () => {
    const doc = new jsPDF();
    
    doc.setFontSize(18);
    doc.setTextColor(33, 150, 243);
    doc.text('Trader Earnings Report', 14, 22);
    
    doc.setFontSize(10);
    doc.setTextColor(128, 128, 128);
    doc.text(`Generated: ${new Date().toLocaleDateString()}`, 14, 30);
    
    const tableData = filteredAndSortedCustomers.map(c => [
      c.name.substring(0, 18),
      c.state,
      formatEnergy(c.energyTradedKwh),
      formatCurrency(c.yourEarnings),
      formatCurrency(c.untappedProfitGap),
      c.nextAction.action.substring(0, 15),
    ]);
    
    let y = 45;
    doc.setFontSize(8);
    doc.setTextColor(160, 160, 160);
    doc.text('Customer', 14, y);
    doc.text('State', 55, y);
    doc.text('Energy', 75, y);
    doc.text('Earnings', 100, y);
    doc.text('Gap', 125, y);
    doc.text('Action', 150, y);
    
    y += 8;
    doc.setTextColor(224, 224, 224);
    tableData.forEach((row, i) => {
      if (y > 280) {
        doc.addPage();
        y = 20;
      }
      doc.setTextColor(i % 2 === 0 ? 50 : 80);
      doc.text(row[0], 14, y);
      doc.text(row[1], 55, y);
      doc.text(row[2], 75, y);
      doc.text(row[3], 100, y);
      doc.text(row[4], 125, y);
      doc.text(row[5], 150, y);
      y += 7;
    });
    
    doc.save(`trader_earnings_report_${new Date().toISOString().split('T')[0]}.pdf`);
  };

  return (
    <Card className="bg-card border-border overflow-hidden">
      {/* Header with Search, Filter, Export */}
      <div className="p-4 border-b border-border">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <h3 className="text-base font-semibold text-foreground font-outfit">Customer Monetization</h3>
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger>
                  <Info className="w-4 h-4 text-muted-foreground hover:text-foreground cursor-help" />
                </TooltipTrigger>
                <TooltipContent side="top" className="max-w-[280px]">
                  <p className="text-xs">Your earnings breakdown by customer with actionable next steps.</p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          </div>
          
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                id="customer-search"
                placeholder="Search... (/)"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-9 w-[160px] bg-muted border-border text-foreground placeholder:text-muted-foreground focus:border-primary text-sm"
              />
            </div>
            
            <Select value={stateFilter} onValueChange={setStateFilter}>
              <SelectTrigger className="w-[120px] bg-muted border-border text-foreground text-sm">
                <SelectValue placeholder="State" />
              </SelectTrigger>
              <SelectContent className="bg-card border-border">
                <SelectItem value="all" className="text-foreground hover:bg-muted">All States</SelectItem>
                {uniqueStates.map(state => (
                  <SelectItem key={state} value={state} className="text-foreground hover:bg-muted">
                    {state}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={discomFilter} onValueChange={setDiscomFilter}>
              <SelectTrigger className="w-[130px] bg-muted border-border text-foreground text-sm">
                <SelectValue placeholder="DISCOM" />
              </SelectTrigger>
              <SelectContent className="bg-card border-border">
                <SelectItem value="all" className="text-foreground hover:bg-muted">All DISCOMs</SelectItem>
                {uniqueDiscoms.map(discom => (
                  <SelectItem key={discom} value={discom} className="text-foreground hover:bg-muted">
                    {discom}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <div className="flex items-center gap-1">
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button 
                      variant="outline" 
                      size="sm" 
                      onClick={exportToCSV}
                      className="bg-muted border-border text-muted-foreground hover:text-foreground hover:bg-muted"
                    >
                      <Download className="w-4 h-4" />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>
                    <p className="text-xs">Export as CSV</p>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>

              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button 
                      variant="outline" 
                      size="sm" 
                      onClick={exportToPDF}
                      className="bg-muted border-border text-muted-foreground hover:text-foreground hover:bg-muted"
                    >
                      <FileText className="w-4 h-4" />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>
                    <p className="text-xs">Export as PDF</p>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>

              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button 
                      variant="outline" 
                      size="sm" 
                      onClick={() => setShowKeyboardHelp(prev => !prev)}
                      className="bg-muted border-border text-muted-foreground hover:text-foreground hover:bg-muted"
                    >
                      <Keyboard className="w-4 h-4" />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>
                    <p className="text-xs">Keyboard shortcuts (?)</p>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            </div>
          </div>
        </div>

        {/* Keyboard shortcuts help */}
        {showKeyboardHelp && (
          <div className="mt-3 p-3 bg-muted rounded-lg border border-border">
            <p className="text-xs text-muted-foreground mb-2 font-medium">Keyboard Shortcuts</p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
              <div className="flex items-center gap-2">
                <kbd className="px-2 py-1 bg-card rounded text-foreground font-mono">/</kbd>
                <span className="text-muted-foreground">Search</span>
              </div>
              <div className="flex items-center gap-2">
                <kbd className="px-2 py-1 bg-card rounded text-foreground font-mono">j</kbd>
                <span className="text-muted-foreground">Next row</span>
              </div>
              <div className="flex items-center gap-2">
                <kbd className="px-2 py-1 bg-card rounded text-foreground font-mono">k</kbd>
                <span className="text-muted-foreground">Previous row</span>
              </div>
              <div className="flex items-center gap-2">
                <kbd className="px-2 py-1 bg-card rounded text-foreground font-mono">Enter</kbd>
                <span className="text-muted-foreground">Open details</span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow className="border-b border-border hover:bg-transparent">
              <TableHead 
                className="text-muted-foreground font-medium cursor-pointer hover:text-foreground"
                onClick={() => handleSort('name')}
              >
                <div className="flex items-center gap-1">
                  Customer Name
                  <SortIcon columnKey="name" />
                </div>
              </TableHead>
              <TableHead 
                className="text-muted-foreground font-medium cursor-pointer hover:text-foreground"
                onClick={() => handleSort('state')}
              >
                <div className="flex items-center gap-1">
                  State
                  <SortIcon columnKey="state" />
                </div>
              </TableHead>
              <TableHead 
                className="text-muted-foreground font-medium cursor-pointer hover:text-foreground"
                onClick={() => handleSort('discom')}
              >
                <div className="flex items-center gap-1">
                  DISCOM
                  <SortIcon columnKey="discom" />
                </div>
              </TableHead>
              <TableHead 
                className="text-muted-foreground font-medium cursor-pointer hover:text-foreground text-right"
                onClick={() => handleSort('earnings')}
              >
                <div className="flex items-center justify-end gap-1">
                  Your Earnings
                  <SortIcon columnKey="earnings" />
                </div>
              </TableHead>
              <TableHead 
                className="text-muted-foreground font-medium cursor-pointer hover:text-foreground text-right"
                onClick={() => handleSort('untappedGap')}
              >
                <div className="flex items-center justify-end gap-1">
                  Gap
                  <SortIcon columnKey="untappedGap" />
                </div>
              </TableHead>
              <TableHead className="text-muted-foreground font-medium">Next Action</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredAndSortedCustomers.map((customer, index) => {
              const adviceBadge = getAdviceBadge(customer.actionableAdvice);
              const NextActionIcon = customer.nextAction.icon;
              
              return (
                <TableRow 
                  key={customer.id}
                  className={cn(
                    "border-b border-border cursor-pointer transition-colors",
                    selectedCustomerId === customer.id && "bg-primary/10",
                    focusedIndex === index && "bg-muted ring-1 ring-primary",
                    "hover:bg-muted/50"
                  )}
                  onClick={() => onRowClick(customer)}
                >
                  <TableCell className="font-medium text-foreground">
                    {customer.name}
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline" className="text-xs bg-muted/50 border-border text-foreground">
                      {customer.state}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline" className="text-xs bg-primary/10 border-primary/30 text-primary">
                      {customer.discom}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right font-semibold text-success">
                    {formatCurrency(customer.yourEarnings)}
                  </TableCell>
                  <TableCell className="text-right font-medium text-warning">
                    {formatCurrency(customer.untappedProfitGap)}
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <NextActionIcon className={cn("w-4 h-4", customer.nextAction.color)} />
                      <span className={cn("text-xs font-medium", customer.nextAction.color)}>
                        {customer.nextAction.action}
                      </span>
                    </div>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>

      {/* Footer with summary */}
      <div className="p-3 border-t border-border bg-muted/30 flex items-center justify-between text-xs text-muted-foreground">
        <span>Showing {filteredAndSortedCustomers.length} of {customers.length} customers</span>
        <span>
          Total Earnings: <span className="font-semibold text-success">{formatCurrency(filteredAndSortedCustomers.reduce((sum, c) => sum + c.yourEarnings, 0))}</span>
          {' | '}
          Total Gap: <span className="font-semibold text-warning">{formatCurrency(filteredAndSortedCustomers.reduce((sum, c) => sum + c.untappedProfitGap, 0))}</span>
        </span>
      </div>
    </Card>
  );
}
