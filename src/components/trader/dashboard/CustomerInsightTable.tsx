import { useState, useMemo } from 'react';
import { Search, Info, ChevronDown, ChevronUp, FileText } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { FintechConsumerData } from '../types';

interface CustomerInsightTableProps {
  consumers: FintechConsumerData[];
  onRowClick: (consumer: FintechConsumerData) => void;
}

type SortField = 'name' | 'monthlySpend' | 'realizedSavings' | 'bidEfficiencyScore' | 'riskStatus' | 'creditRating';
type SortOrder = 'asc' | 'desc';

const months = [
  { value: 'dec-2024', label: 'December 2024' },
  { value: 'nov-2024', label: 'November 2024' },
  { value: 'oct-2024', label: 'October 2024' },
  { value: 'sep-2024', label: 'September 2024' },
];

const getRiskBadgeVariant = (status: string): "default" | "secondary" | "destructive" | "outline" => {
  switch (status) {
    case 'Stable':
      return 'secondary';
    case 'Volatile':
      return 'outline';
    case 'Tariff Risk':
      return 'destructive';
    default:
      return 'default';
  }
};

const getRiskBadgeClass = (status: string): string => {
  switch (status) {
    case 'Stable':
      return 'bg-cockpit-profit/10 text-cockpit-profit border-cockpit-profit/30';
    case 'Volatile':
      return 'bg-amber-500/10 text-amber-600 border-amber-500/30';
    case 'Tariff Risk':
      return 'bg-destructive/10 text-destructive border-destructive/30';
    default:
      return '';
  }
};

const getCreditRatingClass = (rating: 'A' | 'B' | 'C' | 'D'): string => {
  switch (rating) {
    case 'A':
      return 'bg-cockpit-profit/10 text-cockpit-profit border-cockpit-profit/30';
    case 'B':
      return 'bg-secondary/10 text-secondary border-secondary/30';
    case 'C':
      return 'bg-amber-500/10 text-amber-600 border-amber-500/30';
    case 'D':
      return 'bg-destructive/10 text-destructive border-destructive/30';
    default:
      return '';
  }
};

export const CustomerInsightTable = ({ consumers, onRowClick }: CustomerInsightTableProps) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedMonth, setSelectedMonth] = useState('dec-2024');
  const [sortField, setSortField] = useState<SortField>('realizedSavings');
  const [sortOrder, setSortOrder] = useState<SortOrder>('desc');

  const formatCurrency = (value: number) => {
    if (value >= 100000) return `₹${(value / 100000).toFixed(1)}L`;
    if (value >= 1000) return `₹${(value / 1000).toFixed(1)}K`;
    return `₹${value}`;
  };

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortOrder('desc');
    }
  };

  const filteredAndSortedConsumers = useMemo(() => {
    let result = [...consumers];

    // Filter by search
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      result = result.filter(
        c => c.name.toLowerCase().includes(query) || 
             c.category.toLowerCase().includes(query) ||
             c.state.toLowerCase().includes(query)
      );
    }

    // Sort
    result.sort((a, b) => {
      let comparison = 0;
      switch (sortField) {
        case 'name':
          comparison = a.name.localeCompare(b.name);
          break;
        case 'monthlySpend':
          comparison = a.monthlySpend - b.monthlySpend;
          break;
        case 'realizedSavings':
          comparison = a.realizedSavings - b.realizedSavings;
          break;
        case 'bidEfficiencyScore':
          comparison = a.bidEfficiencyScore - b.bidEfficiencyScore;
          break;
        case 'riskStatus':
          const riskOrder = { 'Stable': 0, 'Volatile': 1, 'Tariff Risk': 2 };
          comparison = riskOrder[a.riskStatus] - riskOrder[b.riskStatus];
          break;
        case 'creditRating':
          const creditOrder = { 'A': 0, 'B': 1, 'C': 2, 'D': 3 };
          comparison = creditOrder[a.creditRating] - creditOrder[b.creditRating];
          break;
      }
      return sortOrder === 'asc' ? comparison : -comparison;
    });

    return result;
  }, [consumers, searchQuery, sortField, sortOrder]);

  const SortIcon = ({ field }: { field: SortField }) => {
    if (sortField !== field) return null;
    return sortOrder === 'asc' ? 
      <ChevronUp className="w-3 h-3 ml-1" /> : 
      <ChevronDown className="w-3 h-3 ml-1" />;
  };

  return (
    <Card className="bg-white dark:bg-card border border-border dark:border-border/60">
      <CardHeader className="pb-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <CardTitle className="text-lg font-semibold text-foreground dark:text-foreground">
            Customer Insights
          </CardTitle>
          <div className="flex items-center gap-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Search customers..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9 w-[200px] h-9 text-sm bg-white dark:bg-background border-border"
              />
            </div>
            <Select value={selectedMonth} onValueChange={setSelectedMonth}>
              <SelectTrigger className="w-[160px] h-9 text-sm bg-white dark:bg-background border-border">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {months.map(month => (
                  <SelectItem key={month.value} value={month.value}>
                    {month.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      </CardHeader>
      <CardContent className="p-0">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="bg-card dark:bg-muted/30 hover:bg-card">
                <TableHead 
                  className="cursor-pointer select-none text-xs font-semibold text-muted-foreground uppercase tracking-wide"
                  onClick={() => handleSort('name')}
                >
                  <div className="flex items-center">
                    Customer Name
                    <SortIcon field="name" />
                  </div>
                </TableHead>
                <TableHead className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                  Category & Voltage
                </TableHead>
                <TableHead 
                  className="cursor-pointer select-none text-xs font-semibold text-muted-foreground uppercase tracking-wide text-right"
                  onClick={() => handleSort('monthlySpend')}
                >
                  <div className="flex items-center justify-end">
                    Current Spend
                    <TooltipProvider>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Info className="w-3 h-3 ml-1 text-muted-foreground" />
                        </TooltipTrigger>
                        <TooltipContent side="top" className="text-xs">
                          Total monthly electricity spend
                        </TooltipContent>
                      </Tooltip>
                    </TooltipProvider>
                    <SortIcon field="monthlySpend" />
                  </div>
                </TableHead>
                <TableHead 
                  className="cursor-pointer select-none text-xs font-semibold text-muted-foreground uppercase tracking-wide text-right"
                  onClick={() => handleSort('realizedSavings')}
                >
                  <div className="flex items-center justify-end">
                    Realized Savings
                    <TooltipProvider>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Info className="w-3 h-3 ml-1 text-muted-foreground" />
                        </TooltipTrigger>
                        <TooltipContent side="top" className="text-xs max-w-[180px]">
                          Actual savings = DISCOM cost - Actual landed cost
                        </TooltipContent>
                      </Tooltip>
                    </TooltipProvider>
                    <SortIcon field="realizedSavings" />
                  </div>
                </TableHead>
                <TableHead 
                  className="cursor-pointer select-none text-xs font-semibold text-muted-foreground uppercase tracking-wide"
                  onClick={() => handleSort('bidEfficiencyScore')}
                >
                  <div className="flex items-center">
                    Bid Efficiency
                    <TooltipProvider>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Info className="w-3 h-3 ml-1 text-muted-foreground" />
                        </TooltipTrigger>
                        <TooltipContent side="top" className="text-xs max-w-[180px]">
                          Ratio of scheduled bids that executed at target price
                        </TooltipContent>
                      </Tooltip>
                    </TooltipProvider>
                    <SortIcon field="bidEfficiencyScore" />
                  </div>
                </TableHead>
                <TableHead 
                  className="cursor-pointer select-none text-xs font-semibold text-muted-foreground uppercase tracking-wide"
                  onClick={() => handleSort('riskStatus')}
                >
                  <div className="flex items-center">
                    Risk Status
                    <TooltipProvider>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Info className="w-3 h-3 ml-1 text-muted-foreground" />
                        </TooltipTrigger>
                        <TooltipContent side="top" className="text-xs max-w-[200px]">
                          Based on tariff volatility, demand patterns, and payment history
                        </TooltipContent>
                      </Tooltip>
                    </TooltipProvider>
                    <SortIcon field="riskStatus" />
                  </div>
                </TableHead>
                <TableHead 
                  className="cursor-pointer select-none text-xs font-semibold text-muted-foreground uppercase tracking-wide"
                  onClick={() => handleSort('creditRating')}
                >
                  <div className="flex items-center">
                    Credit
                    <TooltipProvider>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Info className="w-3 h-3 ml-1 text-muted-foreground" />
                        </TooltipTrigger>
                        <TooltipContent side="top" className="text-xs max-w-[200px]">
                          Credit rating based on payment history, arrears, and risk profile
                        </TooltipContent>
                      </Tooltip>
                    </TooltipProvider>
                    <SortIcon field="creditRating" />
                  </div>
                </TableHead>
                <TableHead className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                  Action
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredAndSortedConsumers.map((consumer) => (
                <TableRow 
                  key={consumer.id}
                  className="cursor-pointer hover:bg-card dark:hover:bg-muted/30 transition-colors"
                  onClick={() => onRowClick(consumer)}
                >
                  <TableCell className="font-medium text-foreground dark:text-foreground">
                    <span className="hover:text-secondary hover:underline cursor-pointer">
                      {consumer.name}
                    </span>
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {consumer.category} / {consumer.voltageLevel}
                  </TableCell>
                  <TableCell className="text-right font-medium text-foreground dark:text-foreground">
                    {formatCurrency(consumer.monthlySpend)}
                  </TableCell>
                  <TableCell className="text-right">
                    <span className="font-medium text-cockpit-profit">
                      {formatCurrency(consumer.realizedSavings)}
                    </span>
                    <span className="text-xs text-muted-foreground ml-1">
                      • {consumer.realizedSavingsPercent}%
                    </span>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <Progress 
                        value={consumer.bidEfficiencyScore} 
                        className="h-1.5 w-16 bg-border"
                      />
                      <span className="text-sm font-medium text-foreground dark:text-foreground w-8">
                        {consumer.bidEfficiencyScore}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge 
                      variant="outline"
                      className={`text-xs ${getRiskBadgeClass(consumer.riskStatus)}`}
                    >
                      {consumer.riskStatus}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Badge 
                      variant="outline"
                      className={`text-xs font-bold ${getCreditRatingClass(consumer.creditRating)}`}
                    >
                      {consumer.creditRating}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Button 
                      variant="ghost" 
                      size="sm"
                      className="h-8 text-xs text-secondary hover:text-secondary hover:bg-secondary/10"
                      onClick={(e) => {
                        e.stopPropagation();
                        onRowClick(consumer);
                      }}
                    >
                      <FileText className="w-3.5 h-3.5 mr-1" />
                      Daily Report
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
        {filteredAndSortedConsumers.length === 0 && (
          <div className="py-12 text-center text-muted-foreground">
            <p>No customers found matching your search.</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
};
