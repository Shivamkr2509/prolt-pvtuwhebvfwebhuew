import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ChevronDown, ChevronUp, TrendingUp, AlertTriangle, Info } from "lucide-react";
import { FintechConsumerData } from "../types";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

interface ConsumerRankingSectionProps {
  consumers: FintechConsumerData[];
  onConsumerClick?: (consumer: FintechConsumerData) => void;
}

type RankingMode = 'missed_savings' | 'oa_potential' | 'risk';

export function ConsumerRankingSection({ consumers, onConsumerClick }: ConsumerRankingSectionProps) {
  const [rankingMode, setRankingMode] = useState<RankingMode>('missed_savings');
  const [expanded, setExpanded] = useState(false);

  const formatCurrency = (value: number) => {
    if (value >= 100000) return `₹${(value / 100000).toFixed(1)}L`;
    if (value >= 1000) return `₹${(value / 1000).toFixed(1)}K`;
    return `₹${value}`;
  };

  const getRankedConsumers = () => {
    const sorted = [...consumers].sort((a, b) => {
      switch (rankingMode) {
        case 'missed_savings':
          return (b.savingsOpportunity - b.realizedSavings) - (a.savingsOpportunity - a.realizedSavings);
        case 'oa_potential':
          return (b.monthlyConsumptionMwh - b.oaEnergyMwh) - (a.monthlyConsumptionMwh - a.oaEnergyMwh);
        case 'risk':
          const riskScore = (c: FintechConsumerData) => 
            (c.demandLimitRisk === 'critical' ? 100 : c.demandLimitRisk === 'warning' ? 50 : 0) +
            (c.creditRating === 'D' ? 40 : c.creditRating === 'C' ? 20 : 0) +
            (c.arrearsAmount > 0 ? 30 : 0);
          return riskScore(b) - riskScore(a);
        default:
          return 0;
      }
    });
    return expanded ? sorted : sorted.slice(0, 5);
  };

  const getMetricValue = (consumer: FintechConsumerData) => {
    switch (rankingMode) {
      case 'missed_savings':
        return formatCurrency(consumer.savingsOpportunity - consumer.realizedSavings);
      case 'oa_potential':
        return `${Math.round(consumer.monthlyConsumptionMwh - consumer.oaEnergyMwh)} MWh`;
      case 'risk':
        return consumer.demandLimitRisk === 'critical' ? 'Critical' : 
               consumer.demandLimitRisk === 'warning' ? 'Warning' : 'Safe';
    }
  };

  const getRiskBadgeClass = (consumer: FintechConsumerData) => {
    if (consumer.demandLimitRisk === 'critical' || consumer.creditRating === 'D') {
      return 'bg-destructive/10 text-destructive border-destructive/30';
    }
    if (consumer.demandLimitRisk === 'warning' || consumer.creditRating === 'C' || consumer.arrearsAmount > 0) {
      return 'bg-amber-500/10 text-amber-600 border-amber-500/30';
    }
    return 'bg-cockpit-profit/10 text-cockpit-profit border-cockpit-profit/30';
  };

  return (
    <Card className="bg-card border-border/60">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CardTitle className="text-lg font-semibold text-foreground">Consumer Rankings</CardTitle>
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Info className="w-4 h-4 text-muted-foreground cursor-help" />
                </TooltipTrigger>
                <TooltipContent side="top" className="max-w-[250px]">
                  <p className="text-xs">Ranked list of consumers for prioritization. Click on headers to change ranking criteria.</p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          </div>
          <div className="flex gap-1">
            <Button
              variant={rankingMode === 'missed_savings' ? 'secondary' : 'ghost'}
              size="sm"
              className="text-xs h-7"
              onClick={() => setRankingMode('missed_savings')}
            >
              <TrendingUp className="w-3 h-3 mr-1" />
              Missed Savings
            </Button>
            <Button
              variant={rankingMode === 'oa_potential' ? 'secondary' : 'ghost'}
              size="sm"
              className="text-xs h-7"
              onClick={() => setRankingMode('oa_potential')}
            >
              OA Potential
            </Button>
            <Button
              variant={rankingMode === 'risk' ? 'secondary' : 'ghost'}
              size="sm"
              className="text-xs h-7"
              onClick={() => setRankingMode('risk')}
            >
              <AlertTriangle className="w-3 h-3 mr-1" />
              Risk
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent className="p-0">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/30 hover:bg-muted/30">
              <TableHead className="text-xs font-semibold text-muted-foreground uppercase w-10">#</TableHead>
              <TableHead className="text-xs font-semibold text-muted-foreground uppercase">Consumer</TableHead>
              <TableHead className="text-xs font-semibold text-muted-foreground uppercase">State</TableHead>
              <TableHead className="text-xs font-semibold text-muted-foreground uppercase text-right">
                {rankingMode === 'missed_savings' ? 'Missed Savings' : 
                 rankingMode === 'oa_potential' ? 'OA Gap' : 'Risk Level'}
              </TableHead>
              <TableHead className="text-xs font-semibold text-muted-foreground uppercase">Credit</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {getRankedConsumers().map((consumer, index) => (
              <TableRow 
                key={consumer.id}
                className="cursor-pointer hover:bg-muted/30 transition-colors"
                onClick={() => onConsumerClick?.(consumer)}
              >
                <TableCell className="font-medium text-muted-foreground">{index + 1}</TableCell>
                <TableCell className="font-medium text-foreground">{consumer.name}</TableCell>
                <TableCell className="text-sm text-muted-foreground">{consumer.state}</TableCell>
                <TableCell className="text-right">
                  <Badge 
                    variant="outline" 
                    className={`text-xs ${rankingMode === 'risk' ? getRiskBadgeClass(consumer) : 'bg-amber-500/10 text-amber-600 border-amber-500/30'}`}
                  >
                    {getMetricValue(consumer)}
                  </Badge>
                </TableCell>
                <TableCell>
                  <Badge 
                    variant="outline"
                    className={`text-xs font-bold ${
                      consumer.creditRating === 'A' ? 'bg-cockpit-profit/10 text-cockpit-profit border-cockpit-profit/30' :
                      consumer.creditRating === 'B' ? 'bg-secondary/10 text-secondary border-secondary/30' :
                      consumer.creditRating === 'C' ? 'bg-amber-500/10 text-amber-600 border-amber-500/30' :
                      'bg-destructive/10 text-destructive border-destructive/30'
                    }`}
                  >
                    {consumer.creditRating}
                  </Badge>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        
        {consumers.length > 5 && (
          <div className="px-4 py-2 border-t border-border/40">
            <Button
              variant="ghost"
              size="sm"
              className="w-full text-xs text-muted-foreground hover:text-foreground"
              onClick={() => setExpanded(!expanded)}
            >
              {expanded ? (
                <>
                  <ChevronUp className="w-3 h-3 mr-1" />
                  Show Less
                </>
              ) : (
                <>
                  <ChevronDown className="w-3 h-3 mr-1" />
                  Show All {consumers.length} Consumers
                </>
              )}
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
