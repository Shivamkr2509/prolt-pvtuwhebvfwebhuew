import { useState } from 'react';
import { Zap, TrendingUp, AlertTriangle } from 'lucide-react';
import { EnhancedConsumerData } from '../types';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import {
  ResponsiveTable,
  WideTable,
  WideTableHeader,
  WideTableBody,
  WideTableHead,
  WideTableCell,
  WideTableRow,
  type TableDensity,
} from '@/components/ui/responsive-table';

interface ConsumerTableViewProps {
  consumers: EnhancedConsumerData[];
  onConsumerClick: (consumer: EnhancedConsumerData) => void;
}

export const ConsumerTableView = ({ consumers, onConsumerClick }: ConsumerTableViewProps) => {
  const [density, setDensity] = useState<TableDensity>("comfortable");
  
  const formatCurrency = (value: number) => {
    if (value >= 100000) return `₹${(value / 100000).toFixed(1)}L`;
    if (value >= 1000) return `₹${(value / 1000).toFixed(1)}K`;
    return `₹${value}`;
  };

  const getStatusDot = (status: EnhancedConsumerData['status']) => {
    switch (status) {
      case 'online':
        return <span className="w-2 h-2 rounded-full bg-success animate-pulse" />;
      case 'offline':
        return <span className="w-2 h-2 rounded-full bg-muted-foreground" />;
      case 'alarm':
        return <span className="w-2 h-2 rounded-full bg-destructive animate-pulse" />;
    }
  };

  const getDemandBadge = (risk: EnhancedConsumerData['demandLimitRisk']) => {
    switch (risk) {
      case 'critical':
        return <Badge variant="destructive" className="text-xs">Critical</Badge>;
      case 'warning':
        return <Badge variant="outline" className="text-xs border-warning text-warning">Warning</Badge>;
      case 'safe':
        return null;
    }
  };

  // Calculate totals
  const totals = consumers.reduce((acc, c) => ({
    connectedLoad: acc.connectedLoad + c.connectedLoadMw,
    monthlySpend: acc.monthlySpend + c.monthlySpend,
    savingsOpportunity: acc.savingsOpportunity + c.savingsOpportunity,
    oaEnergy: acc.oaEnergy + c.oaEnergyMwh,
    consumption: acc.consumption + c.monthlyConsumptionMwh,
  }), { connectedLoad: 0, monthlySpend: 0, savingsOpportunity: 0, oaEnergy: 0, consumption: 0 });

  const avgOaPenetration = totals.consumption > 0 ? (totals.oaEnergy / totals.consumption * 100) : 0;

  return (
    <div className="bg-card rounded-xl border border-border/50 overflow-hidden pt-14">
      <ResponsiveTable 
        minWidth="900px" 
        stickyFirstColumn 
        showScrollIndicators
        showDensityToggle
        density={density}
        onDensityChange={setDensity}
      >
        <WideTable>
          <WideTableHeader>
            <WideTableRow>
              <WideTableHead width="w-20" density={density}>Status</WideTableHead>
              <WideTableHead width="min-w-[180px]" density={density}>Consumer</WideTableHead>
              <WideTableHead width="min-w-[140px]" density={density}>Location</WideTableHead>
              <WideTableHead width="w-24" density={density} className="text-right">Load (MW)</WideTableHead>
              <WideTableHead width="w-28" density={density} className="text-right">Monthly Bill</WideTableHead>
              <WideTableHead width="w-24" density={density} className="text-right">Eff. Tariff</WideTableHead>
              <WideTableHead width="w-20" density={density} className="text-right">OA %</WideTableHead>
              <WideTableHead width="w-28" density={density} className="text-right">Savings</WideTableHead>
              <WideTableHead width="w-24" density={density} className="text-center">Demand</WideTableHead>
            </WideTableRow>
          </WideTableHeader>
          <WideTableBody>
            {consumers.map((consumer) => (
              <WideTableRow
                key={consumer.id}
                className="cursor-pointer"
                onClick={() => onConsumerClick(consumer)}
              >
                <WideTableCell noWrap density={density}>
                  <div className="flex items-center gap-2">
                    {getStatusDot(consumer.status)}
                    <span className="text-muted-foreground capitalize">{consumer.status}</span>
                  </div>
                </WideTableCell>
                <WideTableCell density={density}>
                  <div>
                    <p className="font-medium text-foreground">{consumer.name}</p>
                    <p className="text-small text-muted-foreground">{consumer.category}</p>
                  </div>
                </WideTableCell>
                <WideTableCell density={density}>
                  <div>
                    <p className="text-foreground">{consumer.state}</p>
                    <p className="text-small text-muted-foreground">{consumer.discom}</p>
                  </div>
                </WideTableCell>
                <WideTableCell noWrap density={density} className="text-right">
                  <span className="text-foreground">{consumer.connectedLoadMw.toFixed(2)}</span>
                </WideTableCell>
                <WideTableCell noWrap density={density} className="text-right">
                  <span className="text-foreground">{formatCurrency(consumer.monthlySpend)}</span>
                </WideTableCell>
                <WideTableCell noWrap density={density} className="text-right">
                  <span className={cn(
                    "font-medium",
                    consumer.effectiveTariff > 7 ? "text-destructive" : 
                    consumer.effectiveTariff < 5.5 ? "text-success" : "text-foreground"
                  )}>
                    ₹{consumer.effectiveTariff.toFixed(2)}
                  </span>
                </WideTableCell>
                <WideTableCell noWrap density={density} className="text-right">
                  <div className="flex items-center justify-end gap-1">
                    {consumer.oaEnabled && (
                      <Zap className={cn(
                        "w-3 h-3",
                        consumer.oaPenetrationPercent > 30 ? "text-success" : "text-warning"
                      )} />
                    )}
                    <span className={cn(
                      !consumer.oaEnabled ? "text-muted-foreground" :
                      consumer.oaPenetrationPercent > 30 ? "text-success" : "text-warning"
                    )}>
                      {consumer.oaPenetrationPercent}%
                    </span>
                  </div>
                </WideTableCell>
                <WideTableCell noWrap density={density} className="text-right">
                  <div className="flex items-center justify-end gap-1">
                    <TrendingUp className="w-3 h-3 text-success" />
                    <span className="font-medium text-success">
                      {formatCurrency(consumer.savingsOpportunity)}
                    </span>
                  </div>
                </WideTableCell>
                <WideTableCell density={density} className="text-center">
                  <div className="flex flex-col items-center gap-1">
                    <span className="text-small text-muted-foreground">
                      {consumer.demandUtilizationPercent}%
                    </span>
                    {getDemandBadge(consumer.demandLimitRisk)}
                  </div>
                </WideTableCell>
              </WideTableRow>
            ))}
          </WideTableBody>
          <tfoot>
            <WideTableRow className="bg-muted/50 font-medium">
              <WideTableCell colSpan={3} density={density} className="text-foreground font-semibold">
                Portfolio Total
              </WideTableCell>
              <WideTableCell noWrap density={density} className="text-right text-foreground">
                {totals.connectedLoad.toFixed(1)} MW
              </WideTableCell>
              <WideTableCell noWrap density={density} className="text-right text-foreground">
                {formatCurrency(totals.monthlySpend)}
              </WideTableCell>
              <WideTableCell density={density} className="text-right text-muted-foreground">—</WideTableCell>
              <WideTableCell noWrap density={density} className="text-right text-foreground">
                {avgOaPenetration.toFixed(0)}%
              </WideTableCell>
              <WideTableCell noWrap density={density} className="text-right text-success font-bold">
                {formatCurrency(totals.savingsOpportunity)}
              </WideTableCell>
              <WideTableCell density={density}></WideTableCell>
            </WideTableRow>
          </tfoot>
        </WideTable>
      </ResponsiveTable>
    </div>
  );
};
