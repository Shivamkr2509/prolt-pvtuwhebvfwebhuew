import { useState, useMemo } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  TableFooter,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { ArrowUpDown, AlertTriangle, ChevronDown, ChevronUp, Search } from "lucide-react";
import { ConsumerAnalytics } from "../types";

interface ConsumerRankingTableProps {
  consumers: ConsumerAnalytics[];
  onConsumerClick: (consumer: ConsumerAnalytics) => void;
}

type SortKey = 'consumerName' | 'state' | 'discom' | 'actualSpend' | 'recommendedSpend' | 'savings' | 'savingsPercent' | 'oaShareActual' | 'oaShareOptimal';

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

export function ConsumerRankingTable({ consumers, onConsumerClick }: ConsumerRankingTableProps) {
  const [sortKey, setSortKey] = useState<SortKey>('savingsPercent');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [showAll, setShowAll] = useState(false);
  const [discomFilter, setDiscomFilter] = useState('');

  const handleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortKey(key);
      setSortOrder('desc');
    }
  };

  // Filter by DISCOM first
  const filteredConsumers = useMemo(() => {
    if (!discomFilter.trim()) return consumers;
    return consumers.filter(c => 
      c.discom.toLowerCase().includes(discomFilter.toLowerCase())
    );
  }, [consumers, discomFilter]);

  const sortedConsumers = [...filteredConsumers].sort((a, b) => {
    const aVal = a[sortKey];
    const bVal = b[sortKey];
    if (typeof aVal === 'string' && typeof bVal === 'string') {
      return sortOrder === 'asc' ? aVal.localeCompare(bVal) : bVal.localeCompare(aVal);
    }
    return sortOrder === 'asc' ? (aVal as number) - (bVal as number) : (bVal as number) - (aVal as number);
  });

  const displayedConsumers = showAll ? sortedConsumers : sortedConsumers.slice(0, 10);

  // Calculate totals for displayed consumers
  const totals = useMemo(() => {
    return {
      actualSpend: filteredConsumers.reduce((sum, c) => sum + c.actualSpend, 0),
      recommendedSpend: filteredConsumers.reduce((sum, c) => sum + c.recommendedSpend, 0),
      savings: filteredConsumers.reduce((sum, c) => sum + c.savings, 0),
    };
  }, [filteredConsumers]);

  const SortableHeader = ({ label, sortKeyName }: { label: string; sortKeyName: SortKey }) => (
    <button
      onClick={() => handleSort(sortKeyName)}
      className="flex items-center gap-1 hover:text-foreground transition-colors"
    >
      {label}
      <ArrowUpDown className="w-3 h-3" />
      {sortKey === sortKeyName && (
        sortOrder === 'desc' ? <ChevronDown className="w-3 h-3" /> : <ChevronUp className="w-3 h-3" />
      )}
    </button>
  );

  return (
    <Card className="p-6 bg-card border-border/40">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-lg font-semibold text-foreground">Consumer Ranking</h3>
          <p className="text-sm text-muted-foreground">
            Click any row to view detailed analysis
          </p>
        </div>
        <div className="flex items-center gap-3">
          {/* DISCOM Search Filter */}
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Filter by DISCOM..."
              value={discomFilter}
              onChange={(e) => setDiscomFilter(e.target.value)}
              className="pl-9 w-48 h-9"
            />
          </div>
          {filteredConsumers.length > 10 && (
            <Button 
              variant="outline" 
              size="sm"
              onClick={() => setShowAll(!showAll)}
            >
              {showAll ? 'Show Top 10' : `Show All (${filteredConsumers.length})`}
            </Button>
          )}
        </div>
      </div>

      <div className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead className="text-muted-foreground">
                <SortableHeader label="Consumer" sortKeyName="consumerName" />
              </TableHead>
              <TableHead className="text-muted-foreground">
                <SortableHeader label="State" sortKeyName="state" />
              </TableHead>
              <TableHead className="text-muted-foreground">
                <SortableHeader label="DISCOM" sortKeyName="discom" />
              </TableHead>
              <TableHead className="text-muted-foreground">Month(s)</TableHead>
              <TableHead className="text-muted-foreground text-right">
                <SortableHeader label="Actual Spend" sortKeyName="actualSpend" />
              </TableHead>
              <TableHead className="text-muted-foreground text-right">
                <SortableHeader label="Recommended" sortKeyName="recommendedSpend" />
              </TableHead>
              <TableHead className="text-muted-foreground text-right">
                <SortableHeader label="Savings (₹)" sortKeyName="savings" />
              </TableHead>
              <TableHead className="text-muted-foreground text-right">
                <SortableHeader label="Savings %" sortKeyName="savingsPercent" />
              </TableHead>
              <TableHead className="text-muted-foreground text-right">
                <SortableHeader label="OA (Actual)" sortKeyName="oaShareActual" />
              </TableHead>
              <TableHead className="text-muted-foreground text-right">
                <SortableHeader label="OA (Optimal)" sortKeyName="oaShareOptimal" />
              </TableHead>
              <TableHead className="text-muted-foreground text-center">Missing OA?</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {displayedConsumers.map((consumer) => (
              <TableRow 
                key={consumer.consumerId}
                className="cursor-pointer hover:bg-muted/50 transition-colors"
                onClick={() => onConsumerClick(consumer)}
              >
                <TableCell className="font-medium text-foreground">
                  {consumer.consumerName}
                </TableCell>
                <TableCell className="text-muted-foreground">{consumer.state}</TableCell>
                <TableCell className="text-muted-foreground">{consumer.discom}</TableCell>
                <TableCell className="text-muted-foreground">
                  {consumer.months.length > 2 
                    ? `${consumer.months[0]} - ${consumer.months[consumer.months.length - 1]}`
                    : consumer.months.join(', ')}
                </TableCell>
                <TableCell className="text-right text-muted-foreground">
                  {formatCurrency(consumer.actualSpend)}
                </TableCell>
                <TableCell className="text-right text-secondary">
                  {formatCurrency(consumer.recommendedSpend)}
                </TableCell>
                <TableCell className="text-right text-emerald-500 font-medium">
                  {formatCurrency(consumer.savings)}
                </TableCell>
                <TableCell className="text-right">
                  <Badge 
                    variant={consumer.savingsPercent > 15 ? 'default' : 'secondary'}
                    className={consumer.savingsPercent > 15 ? 'bg-emerald-500/20 text-emerald-500 hover:bg-emerald-500/30' : ''}
                  >
                    {consumer.savingsPercent.toFixed(1)}%
                  </Badge>
                </TableCell>
                <TableCell className="text-right text-muted-foreground">
                  {consumer.oaShareActual.toFixed(0)}%
                </TableCell>
                <TableCell className="text-right text-secondary">
                  {consumer.oaShareOptimal.toFixed(0)}%
                </TableCell>
                <TableCell className="text-center">
                  {consumer.missingOaBill ? (
                    <AlertTriangle className="w-4 h-4 text-amber-500 mx-auto" />
                  ) : (
                    <span className="text-muted-foreground">—</span>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
          {/* Totals Footer Row */}
          <TableFooter>
            <TableRow className="bg-muted/30 font-semibold">
              <TableCell colSpan={4} className="text-foreground">
                Total ({filteredConsumers.length} consumers)
              </TableCell>
              <TableCell className="text-right text-foreground">
                {formatCurrency(totals.actualSpend)}
              </TableCell>
              <TableCell className="text-right text-secondary">
                {formatCurrency(totals.recommendedSpend)}
              </TableCell>
              <TableCell className="text-right text-emerald-500">
                {formatCurrency(totals.savings)}
              </TableCell>
              <TableCell colSpan={4} />
            </TableRow>
          </TableFooter>
        </Table>
      </div>
    </Card>
  );
}
