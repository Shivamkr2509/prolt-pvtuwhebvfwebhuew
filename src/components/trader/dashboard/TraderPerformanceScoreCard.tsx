import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { TrendingUp, TrendingDown, Info, Target, Zap, ShieldCheck, Database } from "lucide-react";
import { FintechPortfolioAnalytics } from "../types";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Progress } from "@/components/ui/progress";

interface TraderPerformanceScoreCardProps {
  analytics: FintechPortfolioAnalytics;
  previousScore?: number;
}

export function TraderPerformanceScoreCard({ analytics, previousScore = 65 }: TraderPerformanceScoreCardProps) {
  const score = analytics.traderEfficiencyScore;
  const change = score - previousScore;

  // Calculate component scores
  const savingsScore = Math.min(30, analytics.savingsPercent * 2);
  const oaScore = Math.min(25, analytics.oaPenetrationPercent * 0.5);
  const demandScore = Math.max(0, 25 - analytics.consumersNearDemandLimit * 5);
  const dataScore = Math.max(0, 20 - (analytics.consumersMissingBills + analytics.consumersMissingOaData) * 3);

  const getScoreColor = () => {
    if (score >= 80) return 'text-cockpit-profit';
    if (score >= 60) return 'text-amber-500';
    return 'text-destructive';
  };

  const getScoreLabel = () => {
    if (score >= 80) return 'Excellent';
    if (score >= 60) return 'Good';
    if (score >= 40) return 'Needs Improvement';
    return 'Critical';
  };

  const scoreComponents = [
    {
      name: 'Savings Efficiency',
      score: savingsScore,
      max: 30,
      icon: <TrendingUp className="w-3.5 h-3.5" />,
      tooltip: 'Based on realized savings as percentage of portfolio spend',
    },
    {
      name: 'OA Utilization',
      score: oaScore,
      max: 25,
      icon: <Zap className="w-3.5 h-3.5" />,
      tooltip: 'Based on OA penetration across portfolio',
    },
    {
      name: 'Demand Management',
      score: demandScore,
      max: 25,
      icon: <ShieldCheck className="w-3.5 h-3.5" />,
      tooltip: 'Based on number of consumers at demand risk',
    },
    {
      name: 'Data Quality',
      score: dataScore,
      max: 20,
      icon: <Database className="w-3.5 h-3.5" />,
      tooltip: 'Based on completeness of bills and OA data',
    },
  ];

  return (
    <Card className="bg-card border-border/60">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CardTitle className="text-lg font-semibold text-foreground">Trader Performance Score</CardTitle>
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Info className="w-4 h-4 text-muted-foreground cursor-help" />
                </TooltipTrigger>
                <TooltipContent side="top" className="max-w-[250px]">
                  <p className="text-xs">Composite score measuring trading efficiency, OA utilization, risk management, and data quality. Updated monthly.</p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="flex items-center gap-6">
          {/* Score Circle */}
          <div className="relative w-32 h-32 flex-shrink-0">
            <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
              {/* Background circle */}
              <circle
                cx="50"
                cy="50"
                r="40"
                fill="none"
                stroke="currentColor"
                strokeWidth="8"
                className="text-muted/30"
              />
              {/* Progress circle */}
              <circle
                cx="50"
                cy="50"
                r="40"
                fill="none"
                stroke="currentColor"
                strokeWidth="8"
                strokeLinecap="round"
                strokeDasharray={`${score * 2.51} 251`}
                className={getScoreColor()}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className={`text-3xl font-bold ${getScoreColor()}`}>{score}</span>
              <span className="text-xs text-muted-foreground">{getScoreLabel()}</span>
            </div>
          </div>

          {/* Score Breakdown */}
          <div className="flex-1 space-y-3">
            <div className={`flex items-center gap-2 text-sm ${change >= 0 ? 'text-cockpit-profit' : 'text-destructive'}`}>
              {change >= 0 ? <TrendingUp className="w-4 h-4" /> : <TrendingDown className="w-4 h-4" />}
              <span>{change >= 0 ? '+' : ''}{change} pts vs last month</span>
            </div>

            <div className="space-y-2">
              {scoreComponents.map((component) => (
                <div key={component.name} className="flex items-center gap-2">
                  <div className="text-muted-foreground">{component.icon}</div>
                  <div className="flex-1">
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="text-muted-foreground">{component.name}</span>
                      <span className="font-medium text-foreground">{Math.round(component.score)}/{component.max}</span>
                    </div>
                    <Progress 
                      value={(component.score / component.max) * 100} 
                      className="h-1.5" 
                    />
                  </div>
                  <TooltipProvider>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Info className="w-3 h-3 text-muted-foreground cursor-help" />
                      </TooltipTrigger>
                      <TooltipContent side="right" className="max-w-[180px]">
                        <p className="text-xs">{component.tooltip}</p>
                      </TooltipContent>
                    </Tooltip>
                  </TooltipProvider>
                </div>
              ))}
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
