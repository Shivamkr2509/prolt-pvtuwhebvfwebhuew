import { AlertTriangle, Zap, FileWarning, IndianRupee, ChevronRight } from 'lucide-react';
import { ActionAlert } from '../types';
import { cn } from '@/lib/utils';

interface ActionAlertsProps {
  alerts: ActionAlert[];
  onAlertClick?: (alert: ActionAlert) => void;
}

export const ActionAlerts = ({ alerts, onAlertClick }: ActionAlertsProps) => {
  if (alerts.length === 0) {
    return (
      <div className="bg-success/10 border border-success/30 rounded-xl p-4">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-success/20">
            <Zap className="w-5 h-5 text-success" />
          </div>
          <div>
            <p className="font-medium text-success">All Clear</p>
            <p className="text-sm text-muted-foreground">No immediate actions needed. Portfolio is performing well.</p>
          </div>
        </div>
      </div>
    );
  }

  const getAlertIcon = (type: ActionAlert['type']) => {
    switch (type) {
      case 'demand_risk':
        return <AlertTriangle className="w-5 h-5" />;
      case 'oa_optimization':
        return <Zap className="w-5 h-5" />;
      case 'missing_data':
        return <FileWarning className="w-5 h-5" />;
      case 'arrears':
        return <IndianRupee className="w-5 h-5" />;
    }
  };

  const getAlertColors = (severity: ActionAlert['severity'], type: ActionAlert['type']) => {
    if (severity === 'critical') {
      return {
        bg: 'bg-destructive/10',
        border: 'border-destructive/30',
        icon: 'bg-destructive/20 text-destructive',
        text: 'text-destructive',
      };
    }
    
    switch (type) {
      case 'demand_risk':
        return {
          bg: 'bg-warning/10',
          border: 'border-warning/30',
          icon: 'bg-warning/20 text-warning',
          text: 'text-warning',
        };
      case 'oa_optimization':
        return {
          bg: 'bg-secondary/10',
          border: 'border-secondary/30',
          icon: 'bg-secondary/20 text-secondary',
          text: 'text-secondary',
        };
      case 'missing_data':
        return {
          bg: 'bg-muted',
          border: 'border-border',
          icon: 'bg-muted-foreground/20 text-muted-foreground',
          text: 'text-muted-foreground',
        };
      case 'arrears':
        return {
          bg: 'bg-accent/10',
          border: 'border-accent/30',
          icon: 'bg-accent/20 text-accent',
          text: 'text-accent',
        };
    }
  };

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-lg font-semibold text-foreground">Actions Needed Today</h2>
        <p className="text-sm text-muted-foreground">What should you do next?</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
        {alerts.map((alert) => {
          const colors = getAlertColors(alert.severity, alert.type);
          
          return (
            <div
              key={alert.id}
              className={cn(
                "rounded-xl p-4 border cursor-pointer transition-all hover:shadow-md",
                colors.bg,
                colors.border
              )}
              onClick={() => onAlertClick?.(alert)}
            >
              <div className="flex items-start justify-between mb-3">
                <div className={cn("p-2 rounded-lg", colors.icon)}>
                  {getAlertIcon(alert.type)}
                </div>
                {alert.severity === 'critical' && (
                  <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-destructive text-destructive-foreground">
                    Critical
                  </span>
                )}
              </div>
              
              <h3 className={cn("font-medium text-sm mb-1", colors.text)}>
                {alert.title}
              </h3>
              
              <p className="text-xs text-muted-foreground mb-3 line-clamp-2">
                {alert.description}
              </p>
              
              <div className="flex items-center text-xs text-muted-foreground">
                <span>{alert.affectedConsumers.length} consumers affected</span>
                <ChevronRight className="w-3 h-3 ml-auto" />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
