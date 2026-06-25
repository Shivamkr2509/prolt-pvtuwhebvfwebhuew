import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  Bell, 
  X, 
  AlertCircle, 
  TrendingUp, 
  FileText, 
  Zap,
  ArrowRight
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useNavigate } from "react-router-dom";

interface Alert {
  id: string;
  type: 'bill_reminder' | 'price_alert' | 'system' | 'action_required';
  title: string;
  description: string;
  link?: string;
  timestamp: Date;
  dismissed?: boolean;
}

interface DashboardAlertsPanelProps {
  pendingBillsCount?: number;
  usesOpenAccess?: boolean;
  profileCompletion?: number;
}

// Mock alerts generator (in real app, fetch from backend)
const generateAlerts = (
  pendingBillsCount: number,
  usesOpenAccess: boolean,
  profileCompletion: number
): Alert[] => {
  const alerts: Alert[] = [];

  // Bill reminder
  if (pendingBillsCount > 0) {
    alerts.push({
      id: 'bill-1',
      type: 'bill_reminder',
      title: `${pendingBillsCount} DISCOM bill${pendingBillsCount > 1 ? 's' : ''} pending`,
      description: 'Upload to ensure accurate savings calculations',
      link: '/consumer-profile?step=bills',
      timestamp: new Date()
    });
  }

  // Price alert for OA users
  if (usesOpenAccess) {
    alerts.push({
      id: 'price-1',
      type: 'price_alert',
      title: 'Low prices expected tomorrow',
      description: 'IEX prices forecasted 15% below average 6-10 AM',
      link: '/monthly-insights',
      timestamp: new Date()
    });
  }

  // Profile completion reminder
  if (profileCompletion < 80) {
    alerts.push({
      id: 'profile-1',
      type: 'action_required',
      title: 'Complete your profile',
      description: `${100 - profileCompletion}% remaining for full features`,
      link: '/consumer-profile',
      timestamp: new Date()
    });
  }

  return alerts.slice(0, 3); // Max 3 alerts
};

const getAlertIcon = (type: Alert['type']) => {
  switch (type) {
    case 'bill_reminder':
      return FileText;
    case 'price_alert':
      return TrendingUp;
    case 'action_required':
      return AlertCircle;
    default:
      return Bell;
  }
};

const getAlertColors = (type: Alert['type']) => {
  switch (type) {
    case 'bill_reminder':
      return 'bg-amber-500/10 border-amber-500/30 text-amber-600';
    case 'price_alert':
      return 'bg-sky-500/10 border-sky-500/30 text-sky-600';
    case 'action_required':
      return 'bg-orange-500/10 border-orange-500/30 text-orange-600';
    default:
      return 'bg-muted border-border text-muted-foreground';
  }
};

export function DashboardAlertsPanel({
  pendingBillsCount = 0,
  usesOpenAccess = false,
  profileCompletion = 100
}: DashboardAlertsPanelProps) {
  const navigate = useNavigate();
  const initialAlerts = generateAlerts(pendingBillsCount, usesOpenAccess, profileCompletion);
  const [alerts, setAlerts] = useState<Alert[]>(initialAlerts);

  const dismissAlert = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setAlerts(alerts.filter(a => a.id !== id));
  };

  if (alerts.length === 0) {
    return (
      <div className="rounded-xl border border-border/40 p-4 bg-muted/20">
        <div className="flex items-center gap-2 text-muted-foreground">
          <Bell className="w-4 h-4" />
          <span className="text-sm font-medium">No alerts</span>
        </div>
        <p className="text-xs text-muted-foreground mt-1">You're all caught up!</p>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between mb-1">
        <div className="flex items-center gap-2">
          <Bell className="w-4 h-4 text-muted-foreground" />
          <span className="text-sm font-medium text-foreground">Alerts</span>
        </div>
        <Badge variant="secondary" className="text-xs h-5 px-1.5">
          {alerts.length}
        </Badge>
      </div>

      <div className="space-y-2">
        {alerts.map((alert) => {
          const Icon = getAlertIcon(alert.type);
          const colorClass = getAlertColors(alert.type);

          return (
            <div
              key={alert.id}
              onClick={() => alert.link && navigate(alert.link)}
              className={cn(
                "group relative rounded-lg border p-3 transition-all cursor-pointer",
                "hover:shadow-sm",
                colorClass
              )}
            >
              {/* Dismiss button */}
              <button
                onClick={(e) => dismissAlert(alert.id, e)}
                className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity p-1 rounded hover:bg-foreground/10"
              >
                <X className="w-3 h-3" />
              </button>

              <div className="flex items-start gap-2.5">
                <Icon className="w-4 h-4 mt-0.5 shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-foreground line-clamp-1">
                    {alert.title}
                  </p>
                  <p className="text-xs text-muted-foreground mt-0.5 line-clamp-1">
                    {alert.description}
                  </p>
                </div>
                {alert.link && (
                  <ArrowRight className="w-3 h-3 mt-1 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity" />
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
