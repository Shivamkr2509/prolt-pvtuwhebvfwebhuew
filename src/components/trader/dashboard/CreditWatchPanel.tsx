import { useState } from 'react';
import { 
  AlertTriangle, 
  Clock, 
  XCircle, 
  PauseCircle, 
  MessageSquare,
  Phone,
  Mail,
  Shield,
  ChevronRight,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { CreditAlert } from '../types';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';

interface CreditWatchPanelProps {
  alerts: CreditAlert[];
  onPauseTrade?: (customerId: string) => void;
  onSendReminder?: (customerId: string, method: 'email' | 'whatsapp' | 'sms') => void;
}

export function CreditWatchPanel({ 
  alerts, 
  onPauseTrade, 
  onSendReminder 
}: CreditWatchPanelProps) {
  const { toast } = useToast();
  const [expandedAlert, setExpandedAlert] = useState<string | null>(null);

  const getAlertIcon = (type: CreditAlert['type']) => {
    switch (type) {
      case 'insufficient_balance':
        return <AlertTriangle className="w-4 h-4" />;
      case 'payment_due':
        return <Clock className="w-4 h-4" />;
      case 'overdue':
        return <XCircle className="w-4 h-4" />;
    }
  };

  const getAlertColors = (type: CreditAlert['type'], severity: CreditAlert['severity']) => {
    if (severity === 'critical') {
      return {
        bg: 'bg-destructive/10',
        border: 'border-destructive/30',
        icon: 'text-destructive',
        pulse: 'animate-pulse-critical',
        glow: 'shadow-[0_0_20px_rgba(214,45,21,0.3)]',
      };
    }
    
    if (type === 'insufficient_balance') {
      return {
        bg: 'bg-amber-500/10',
        border: 'border-amber-500/30',
        icon: 'text-amber-400',
        pulse: 'animate-pulse-amber',
        glow: '',
      };
    }
    
    return {
      bg: 'bg-amber-500/5',
      border: 'border-amber-500/20',
      icon: 'text-amber-400',
      pulse: '',
      glow: '',
    };
  };

  const formatCurrency = (value: number) => {
    if (value >= 100000) return `₹${(value / 100000).toFixed(1)}L`;
    if (value >= 1000) return `₹${(value / 1000).toFixed(1)}K`;
    return `₹${value}`;
  };

  const handlePauseTrade = (alert: CreditAlert) => {
    onPauseTrade?.(alert.customerId);
    toast({
      title: "Trade Paused",
      description: `Trading paused for ${alert.customerName}`,
    });
  };

  const handleSendReminder = (alert: CreditAlert, method: 'email' | 'whatsapp' | 'sms') => {
    onSendReminder?.(alert.customerId, method);
    toast({
      title: "Reminder Sent",
      description: `${method.charAt(0).toUpperCase() + method.slice(1)} reminder sent to ${alert.customerName}`,
    });
  };

  const criticalCount = alerts.filter(a => a.severity === 'critical').length;
  const warningCount = alerts.filter(a => a.severity === 'warning').length;

  return (
    <Card className="bg-card/80 backdrop-blur-xl border-border relative overflow-hidden">
      {/* Glassmorphism overlay */}
      <div className="absolute inset-0 bg-gradient-to-br from-[#00C853]/5 via-transparent to-destructive/5 pointer-events-none" />
      
      <CardHeader className="pb-3 relative">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-destructive/10 border border-destructive/30">
              <Shield className="w-5 h-5 text-destructive" />
            </div>
            <div>
              <CardTitle className="text-lg font-semibold text-foreground">
                Credit Watch
              </CardTitle>
              <p className="text-xs text-muted-foreground">Portfolio Risk Center</p>
            </div>
          </div>
          
          <div className="flex items-center gap-2">
            {criticalCount > 0 && (
              <Badge className="bg-destructive/20 text-destructive border-destructive/30 animate-pulse">
                {criticalCount} Critical
              </Badge>
            )}
            {warningCount > 0 && (
              <Badge variant="outline" className="border-amber-500/30 text-amber-400 bg-amber-500/10">
                {warningCount} Warning
              </Badge>
            )}
          </div>
        </div>
      </CardHeader>

      <CardContent className="pt-0 space-y-3 relative max-h-[500px] overflow-y-auto">
        {alerts.length === 0 ? (
          <div className="text-center py-8">
            <Shield className="w-12 h-12 text-cockpit-profit/50 mx-auto mb-3" />
            <p className="text-muted-foreground">All consumers in good standing</p>
          </div>
        ) : (
          alerts.map((alert) => {
            const colors = getAlertColors(alert.type, alert.severity);
            const isExpanded = expandedAlert === alert.id;

            return (
              <div
                key={alert.id}
                className={cn(
                  "relative rounded-xl border backdrop-blur-sm transition-all duration-300 cursor-pointer",
                  colors.bg,
                  colors.border,
                  colors.glow,
                  colors.pulse,
                  isExpanded && "ring-1 ring-[#00C853]/30"
                )}
                onClick={() => setExpandedAlert(isExpanded ? null : alert.id)}
              >
                {/* Main Alert Content */}
                <div className="p-4">
                  <div className="flex items-start gap-3">
                    {/* Icon */}
                    <div className={cn(
                      "p-2 rounded-lg",
                      alert.severity === 'critical' ? "bg-destructive/20" : "bg-amber-500/20"
                    )}>
                      <span className={colors.icon}>{getAlertIcon(alert.type)}</span>
                    </div>

                    {/* Content */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <p className="text-sm font-semibold text-foreground truncate">
                          {alert.customerName}
                        </p>
                        <Badge 
                          variant="outline" 
                          className={cn(
                            "text-[10px]",
                            alert.severity === 'critical' 
                              ? "border-destructive/30 text-destructive" 
                              : "border-amber-500/30 text-amber-400"
                          )}
                        >
                          {alert.type.replace('_', ' ')}
                        </Badge>
                      </div>
                      <p className="text-xs text-muted-foreground">{alert.message}</p>
                      
                      {/* Quick Stats */}
                      <div className="flex items-center gap-4 mt-2">
                        {alert.amount && (
                          <span className="text-xs text-muted-foreground">
                            Amount: <span className="text-foreground font-medium">{formatCurrency(alert.amount)}</span>
                          </span>
                        )}
                        {alert.daysRemaining !== undefined && (
                          <span className="text-xs text-muted-foreground">
                            Days left: <span className={cn(
                              "font-medium",
                              alert.daysRemaining <= 1 ? "text-destructive" : "text-amber-400"
                            )}>{alert.daysRemaining}</span>
                          </span>
                        )}
                        {alert.overdueDays !== undefined && (
                          <span className="text-xs text-muted-foreground">
                            Overdue: <span className="text-destructive font-medium">{alert.overdueDays} days</span>
                          </span>
                        )}
                      </div>
                    </div>

                    <ChevronRight className={cn(
                      "w-4 h-4 text-muted-foreground transition-transform",
                      isExpanded && "rotate-90"
                    )} />
                  </div>
                </div>

                {/* Expanded Actions */}
                {isExpanded && (
                  <div className="px-4 pb-4 pt-2 border-t border-border/50">
                    <p className="text-xs text-muted-foreground mb-3">Quick Actions</p>
                    <div className="flex flex-wrap gap-2">
                      {alert.actionType === 'pause_trade' && (
                        <Button
                          size="sm"
                          variant="outline"
                          className="text-xs border-destructive/30 text-destructive hover:bg-destructive/10"
                          onClick={(e) => {
                            e.stopPropagation();
                            handlePauseTrade(alert);
                          }}
                        >
                          <PauseCircle className="w-3.5 h-3.5 mr-1.5" />
                          Pause Trade
                        </Button>
                      )}
                      <Button
                        size="sm"
                        variant="outline"
                        className="text-xs border-cockpit-profit/30 text-cockpit-profit hover:bg-cockpit-profit/10"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleSendReminder(alert, 'whatsapp');
                        }}
                      >
                        <MessageSquare className="w-3.5 h-3.5 mr-1.5" />
                        WhatsApp
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        className="text-xs border-muted-foreground/30 text-muted-foreground hover:bg-muted"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleSendReminder(alert, 'email');
                        }}
                      >
                        <Mail className="w-3.5 h-3.5 mr-1.5" />
                        Email
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        className="text-xs border-muted-foreground/30 text-muted-foreground hover:bg-muted"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleSendReminder(alert, 'sms');
                        }}
                      >
                        <Phone className="w-3.5 h-3.5 mr-1.5" />
                        SMS
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </CardContent>

      <style>{`
        @keyframes pulse-critical {
          0%, 100% {
            box-shadow: 0 0 0 0 rgba(214, 45, 21, 0.4);
          }
          50% {
            box-shadow: 0 0 20px 4px rgba(214, 45, 21, 0.6);
          }
        }
        @keyframes pulse-amber {
          0%, 100% {
            box-shadow: 0 0 0 0 rgba(245, 158, 11, 0.3);
          }
          50% {
            box-shadow: 0 0 15px 3px rgba(245, 158, 11, 0.4);
          }
        }
        .animate-pulse-critical {
          animation: pulse-critical 2s ease-in-out infinite;
        }
        .animate-pulse-amber {
          animation: pulse-amber 2.5s ease-in-out infinite;
        }
      `}</style>
    </Card>
  );
}