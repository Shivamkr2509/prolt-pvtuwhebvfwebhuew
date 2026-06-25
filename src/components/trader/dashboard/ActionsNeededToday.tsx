import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { AlertTriangle, Zap, FileWarning, CreditCard, ChevronRight, Info } from "lucide-react";
import { FintechConsumerData } from "../types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

interface ActionsNeededTodayProps {
  consumers: FintechConsumerData[];
  maxActions?: number;
}

interface ActionItem {
  id: string;
  type: 'demand_risk' | 'oa_optimization' | 'missing_data' | 'arrears' | 'credit_risk';
  severity: 'critical' | 'warning' | 'info';
  title: string;
  description: string;
  consumerName: string;
  impactValue?: string;
}

export function ActionsNeededToday({ consumers, maxActions = 5 }: ActionsNeededTodayProps) {
  // Generate prioritized action items
  const generateActions = (): ActionItem[] => {
    const actions: ActionItem[] = [];

    consumers.forEach(consumer => {
      // Critical: Demand risk
      if (consumer.demandLimitRisk === 'critical') {
        actions.push({
          id: `demand-${consumer.id}`,
          type: 'demand_risk',
          severity: 'critical',
          title: 'Demand Breach Risk',
          description: `${consumer.demandUtilizationPercent}% utilization - penalty imminent`,
          consumerName: consumer.name,
          impactValue: `₹${Math.round(consumer.estimatedPenalty / 1000)}K penalty`,
        });
      }

      // Critical: Low credit rating with high volume
      if (consumer.creditRating === 'D') {
        actions.push({
          id: `credit-${consumer.id}`,
          type: 'credit_risk',
          severity: 'critical',
          title: 'Credit Risk Alert',
          description: 'Low credit rating - consider reducing exposure',
          consumerName: consumer.name,
        });
      }

      // Warning: Arrears
      if (consumer.arrearsAmount > consumer.monthlySpend * 0.5) {
        actions.push({
          id: `arrears-${consumer.id}`,
          type: 'arrears',
          severity: 'warning',
          title: 'Outstanding Arrears',
          description: `₹${Math.round(consumer.arrearsAmount / 100000)}L pending payment`,
          consumerName: consumer.name,
          impactValue: 'Affects cash flow',
        });
      }

      // Warning: OA underutilization
      if (consumer.oaEnabled && consumer.oaPenetrationPercent < 20) {
        actions.push({
          id: `oa-${consumer.id}`,
          type: 'oa_optimization',
          severity: 'warning',
          title: 'OA Under-utilized',
          description: `Only ${consumer.oaPenetrationPercent}% OA penetration`,
          consumerName: consumer.name,
          impactValue: `₹${Math.round(consumer.savingsOpportunity / 1000)}K savings potential`,
        });
      }

      // Info: Missing data
      if (consumer.missingBills || consumer.missingOaData) {
        actions.push({
          id: `data-${consumer.id}`,
          type: 'missing_data',
          severity: 'info',
          title: 'Data Incomplete',
          description: consumer.missingBills ? 'DISCOM bill missing' : 'OA data missing',
          consumerName: consumer.name,
        });
      }
    });

    // Sort by severity and limit
    const severityOrder = { critical: 0, warning: 1, info: 2 };
    return actions
      .sort((a, b) => severityOrder[a.severity] - severityOrder[b.severity])
      .slice(0, maxActions);
  };

  const actions = generateActions();

  const getIcon = (type: ActionItem['type']) => {
    switch (type) {
      case 'demand_risk':
        return <AlertTriangle className="w-4 h-4" />;
      case 'oa_optimization':
        return <Zap className="w-4 h-4" />;
      case 'missing_data':
        return <FileWarning className="w-4 h-4" />;
      case 'arrears':
      case 'credit_risk':
        return <CreditCard className="w-4 h-4" />;
      default:
        return <AlertTriangle className="w-4 h-4" />;
    }
  };

  const getSeverityStyles = (severity: ActionItem['severity']) => {
    switch (severity) {
      case 'critical':
        return 'border-l-4 border-l-destructive bg-destructive/5';
      case 'warning':
        return 'border-l-4 border-l-amber-500 bg-amber-500/5';
      case 'info':
        return 'border-l-4 border-l-secondary bg-secondary/5';
      default:
        return '';
    }
  };

  const getSeverityBadge = (severity: ActionItem['severity']) => {
    switch (severity) {
      case 'critical':
        return <Badge variant="destructive" className="text-[10px] px-1.5 py-0">CRITICAL</Badge>;
      case 'warning':
        return <Badge className="text-[10px] px-1.5 py-0 bg-amber-500/10 text-amber-600 border-amber-500/30">WARNING</Badge>;
      case 'info':
        return <Badge variant="secondary" className="text-[10px] px-1.5 py-0">INFO</Badge>;
      default:
        return null;
    }
  };

  return (
    <Card className="bg-card border-border/60">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CardTitle className="text-lg font-semibold text-foreground">Actions Needed Today</CardTitle>
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Info className="w-4 h-4 text-muted-foreground cursor-help" />
                </TooltipTrigger>
                <TooltipContent side="top" className="max-w-[250px]">
                  <p className="text-xs">Top {maxActions} high-impact items requiring immediate attention. Capped to prevent alert fatigue.</p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          </div>
          <Badge variant="outline" className="text-xs">
            {actions.filter(a => a.severity === 'critical').length} Critical
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        {actions.length === 0 ? (
          <div className="text-center py-6">
            <p className="text-sm text-muted-foreground">No urgent actions today. Portfolio is healthy! 🎉</p>
          </div>
        ) : (
          actions.map((action) => (
            <div
              key={action.id}
              className={`p-3 rounded-lg ${getSeverityStyles(action.severity)} cursor-pointer hover:shadow-sm transition-all`}
            >
              <div className="flex items-start gap-3">
                <div className={`mt-0.5 p-1.5 rounded-md ${
                  action.severity === 'critical' ? 'bg-destructive/10 text-destructive' :
                  action.severity === 'warning' ? 'bg-amber-500/10 text-amber-600' :
                  'bg-secondary/10 text-secondary'
                }`}>
                  {getIcon(action.type)}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <p className="text-sm font-medium text-foreground">{action.title}</p>
                    {getSeverityBadge(action.severity)}
                  </div>
                  <p className="text-xs text-muted-foreground line-clamp-1">{action.consumerName}</p>
                  <p className="text-xs text-muted-foreground">{action.description}</p>
                  {action.impactValue && (
                    <p className="text-xs font-medium text-amber-600 mt-1">{action.impactValue}</p>
                  )}
                </div>
                <ChevronRight className="w-4 h-4 text-muted-foreground flex-shrink-0 mt-1" />
              </div>
            </div>
          ))
        )}
      </CardContent>
    </Card>
  );
}
