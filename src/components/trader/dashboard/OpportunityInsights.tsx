import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Lightbulb, TrendingUp, AlertTriangle, Zap, Clock, ArrowRight } from "lucide-react";
import { InsightItem } from "../types";

interface OpportunityInsightsProps {
  insights: InsightItem[];
  onViewDetails: (chartRef: string) => void;
}

const iconMap = {
  'lightbulb': Lightbulb,
  'trending-up': TrendingUp,
  'alert': AlertTriangle,
  'zap': Zap,
  'clock': Clock,
};

const colorMap = {
  'lightbulb': 'text-amber-500 bg-amber-500/10',
  'trending-up': 'text-emerald-500 bg-emerald-500/10',
  'alert': 'text-destructive bg-destructive/10',
  'zap': 'text-secondary bg-secondary/10',
  'clock': 'text-primary bg-primary/10',
};

export function OpportunityInsights({ insights, onViewDetails }: OpportunityInsightsProps) {
  return (
    <Card className="p-6 bg-card border-border/40">
      <div className="flex items-center gap-2 mb-6">
        <div className="p-2 rounded-lg bg-secondary/10">
          <Lightbulb className="w-5 h-5 text-secondary" />
        </div>
        <div>
          <h3 className="text-lg font-semibold text-foreground">Trader Opportunity Insights</h3>
          <p className="text-sm text-muted-foreground">AI-powered recommendations for your portfolio</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {insights.map((insight) => {
          const Icon = iconMap[insight.icon];
          const colors = colorMap[insight.icon];
          
          return (
            <div 
              key={insight.id}
              className="p-4 rounded-lg bg-muted/30 border border-border/40 hover:border-secondary/40 transition-all duration-200"
            >
              <div className="flex items-start gap-3">
                <div className={`p-2 rounded-lg ${colors.split(' ')[1]}`}>
                  <Icon className={`w-4 h-4 ${colors.split(' ')[0]}`} />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-foreground mb-1">
                    {insight.title}
                  </p>
                  <p className="text-xs text-muted-foreground mb-2">
                    {insight.description}
                  </p>
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-secondary">
                      {insight.impact}
                    </span>
                    {insight.chartRef && (
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-6 text-xs px-2 text-muted-foreground hover:text-secondary"
                        onClick={() => onViewDetails(insight.chartRef!)}
                      >
                        View details
                        <ArrowRight className="w-3 h-3 ml-1" />
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </Card>
  );
}
