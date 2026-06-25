import { cn } from '@/lib/utils';

interface TraderEfficiencyScoreProps {
  score: number;
}

export const TraderEfficiencyScore = ({ score }: TraderEfficiencyScoreProps) => {
  const getScoreColor = () => {
    if (score >= 70) return 'text-success';
    if (score >= 40) return 'text-warning';
    return 'text-destructive';
  };

  const getScoreLabel = () => {
    if (score >= 80) return 'Excellent';
    if (score >= 70) return 'Good';
    if (score >= 50) return 'Average';
    if (score >= 30) return 'Needs Work';
    return 'Critical';
  };

  const getScoreBgColor = () => {
    if (score >= 70) return 'from-success/20 to-success/5';
    if (score >= 40) return 'from-warning/20 to-warning/5';
    return 'from-destructive/20 to-destructive/5';
  };

  const strokeDasharray = 2 * Math.PI * 45; // Circumference of circle with r=45
  const strokeDashoffset = strokeDasharray * (1 - score / 100);

  return (
    <div className={cn(
      "bg-gradient-to-br rounded-xl p-6 border border-border/50 flex flex-col items-center justify-center",
      getScoreBgColor()
    )}>
      <p className="text-xs text-muted-foreground uppercase tracking-wide mb-3">Portfolio Health</p>
      
      {/* Circular Gauge */}
      <div className="relative w-32 h-32">
        <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
          {/* Background circle */}
          <circle
            cx="50"
            cy="50"
            r="45"
            fill="none"
            stroke="currentColor"
            strokeWidth="8"
            className="text-muted/30"
          />
          {/* Progress circle */}
          <circle
            cx="50"
            cy="50"
            r="45"
            fill="none"
            stroke="currentColor"
            strokeWidth="8"
            strokeLinecap="round"
            className={getScoreColor()}
            style={{
              strokeDasharray: strokeDasharray,
              strokeDashoffset: strokeDashoffset,
              transition: 'stroke-dashoffset 1s ease-out',
            }}
          />
        </svg>
        
        {/* Score text in center */}
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className={cn("text-3xl font-bold", getScoreColor())}>{score}</span>
          <span className="text-xs text-muted-foreground">/100</span>
        </div>
      </div>
      
      <p className={cn("text-sm font-medium mt-3", getScoreColor())}>
        {getScoreLabel()}
      </p>
      
      <p className="text-xs text-muted-foreground text-center mt-2">
        Based on savings, OA usage, demand management & data quality
      </p>
    </div>
  );
};
