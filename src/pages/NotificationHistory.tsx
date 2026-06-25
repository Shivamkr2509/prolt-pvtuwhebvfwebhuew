import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ProltLogo } from "@/components/ProltLogo";
import { ThemeToggle } from "@/components/ThemeToggle";
import { 
  ArrowLeft, 
  Bell, 
  TrendingUp, 
  AlertTriangle, 
  Filter,
  Calendar,
  Trash2,
  CheckCheck,
} from "lucide-react";
import { isAuthenticated, getUserType } from "@/lib/auth";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";

interface HistoricalNotification {
  id: string;
  type: 'opportunity' | 'missed' | 'alert';
  title: string;
  message: string;
  value?: number;
  isCritical?: boolean;
  timestamp: Date;
  read: boolean;
}

// Generate mock historical notifications
const generateHistoricalNotifications = (): HistoricalNotification[] => {
  const notifications: HistoricalNotification[] = [];
  const now = new Date();
  
  const templates = [
    { type: 'opportunity' as const, title: 'Profit Opportunity', messages: [
      'Aggarwal Steel has ₹52K untapped earnings potential',
      'Balaji Textiles shows ₹38K profit gap - consider bid adjustment',
      'Chennai Polymers OA utilization can be increased for +₹45K',
    ]},
    { type: 'missed' as const, title: 'Missed Earnings Alert', messages: [
      '₹2.45L potential earnings missed due to DISCOM fallback',
      '₹1.8L revenue gap identified in peak hours',
      'Weekend trading opportunity missed - ₹65K potential',
    ]},
    { type: 'alert' as const, title: 'System Alert', messages: [
      'Bid success rate dropped to 87% - review pricing strategy',
      'Revenue concentration risk: Top customer at 35% share',
      'Payment pending from Delhi Paper Mills - ₹1.2L exposure',
    ]},
  ];

  // Generate 30 days of notifications
  for (let i = 0; i < 45; i++) {
    const daysAgo = Math.floor(i / 1.5);
    const template = templates[i % templates.length];
    const messageIndex = Math.floor(Math.random() * template.messages.length);
    
    const timestamp = new Date(now);
    timestamp.setDate(timestamp.getDate() - daysAgo);
    timestamp.setHours(6 + Math.floor(Math.random() * 14));
    timestamp.setMinutes(Math.floor(Math.random() * 60));

    notifications.push({
      id: `hist-${i}`,
      type: template.type,
      title: template.title,
      message: template.messages[messageIndex],
      value: 10000 + Math.floor(Math.random() * 200000),
      isCritical: Math.random() > 0.7,
      timestamp,
      read: i > 5, // First 5 are unread
    });
  }

  return notifications.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());
};

export default function NotificationHistory() {
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState<HistoricalNotification[]>([]);
  const [filter, setFilter] = useState<'all' | 'opportunity' | 'missed' | 'alert'>('all');
  const [timeRange, setTimeRange] = useState<'7d' | '30d' | 'all'>('30d');

  const userType = getUserType();

  useEffect(() => {
    if (!isAuthenticated()) {
      navigate('/login', { replace: true });
      return;
    }
    setNotifications(generateHistoricalNotifications());
  }, [navigate]);

  const filteredNotifications = notifications.filter(n => {
    // Type filter
    if (filter !== 'all' && n.type !== filter) return false;
    
    // Time range filter
    const now = new Date();
    const diffDays = (now.getTime() - n.timestamp.getTime()) / (1000 * 60 * 60 * 24);
    if (timeRange === '7d' && diffDays > 7) return false;
    if (timeRange === '30d' && diffDays > 30) return false;
    
    return true;
  });

  const markAllAsRead = () => {
    setNotifications(prev => prev.map(n => ({ ...n, read: true })));
  };

  const clearAll = () => {
    setNotifications([]);
  };

  const formatDate = (date: Date) => {
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'opportunity': return <TrendingUp className="w-4 h-4 text-cockpit-profit" />;
      case 'missed': return <AlertTriangle className="w-4 h-4 text-warning" />;
      case 'alert': return <Bell className="w-4 h-4 text-cockpit-blue" />;
      default: return <Bell className="w-4 h-4" />;
    }
  };

  const unreadCount = notifications.filter(n => !n.read).length;

  return (
    <div className="min-h-screen bg-cockpit-bg font-outfit">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-cockpit-card border-b border-cockpit-border">
        <div className="max-w-[1200px] mx-auto px-4 md:px-6 py-3 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => navigate(userType === 'trader' ? "/trader-profit-dashboard" : "/consumer-home")}
              className="text-muted-foreground hover:text-foreground hover:bg-cockpit-border"
            >
              <ArrowLeft className="w-4 h-4 mr-2" />
              {userType === 'trader' ? 'Profit Dashboard' : 'Dashboard'}
            </Button>
            <div className="h-6 w-px bg-cockpit-border" />
            <div onClick={() => navigate("/")} className="cursor-pointer">
              <ProltLogo size="md" />
            </div>
          </div>
          <ThemeToggle />
        </div>
      </header>

      {/* Hero */}
      <div className="bg-cockpit-card border-b border-cockpit-border">
        <div className="max-w-[1200px] mx-auto px-4 md:px-6 py-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-cockpit-profit/10">
                <Bell className="w-6 h-6 text-cockpit-profit" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-foreground">Notification History</h1>
                <p className="text-sm text-muted-foreground">
                  {unreadCount > 0 ? `${unreadCount} unread notifications` : 'All notifications read'}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={markAllAsRead}
                className="bg-cockpit-border border-cockpit-hover text-muted-foreground hover:text-foreground"
              >
                <CheckCheck className="w-4 h-4 mr-2" />
                Mark All Read
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={clearAll}
                className="bg-cockpit-border border-cockpit-hover text-muted-foreground hover:text-foreground"
              >
                <Trash2 className="w-4 h-4 mr-2" />
                Clear All
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="max-w-[1200px] mx-auto px-4 md:px-6 py-4">
        <div className="flex items-center gap-4 mb-4">
          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-muted-foreground" />
            <Select value={filter} onValueChange={(v: any) => setFilter(v)}>
              <SelectTrigger className="w-36 bg-cockpit-border border-cockpit-hover text-foreground">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-cockpit-border border-cockpit-hover">
                <SelectItem value="all">All Types</SelectItem>
                <SelectItem value="opportunity">Opportunities</SelectItem>
                <SelectItem value="missed">Missed Earnings</SelectItem>
                <SelectItem value="alert">Alerts</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-muted-foreground" />
            <Select value={timeRange} onValueChange={(v: any) => setTimeRange(v)}>
              <SelectTrigger className="w-32 bg-cockpit-border border-cockpit-hover text-foreground">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-cockpit-border border-cockpit-hover">
                <SelectItem value="7d">Last 7 days</SelectItem>
                <SelectItem value="30d">Last 30 days</SelectItem>
                <SelectItem value="all">All time</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <span className="text-sm text-muted-foreground ml-auto">
            {filteredNotifications.length} notifications
          </span>
        </div>

        {/* Notification List */}
        <div className="space-y-2">
          {filteredNotifications.length === 0 ? (
            <div className="text-center py-12">
              <Bell className="w-12 h-12 text-cockpit-hover mx-auto mb-3" />
              <p className="text-muted-foreground">No notifications found</p>
            </div>
          ) : (
            filteredNotifications.map(notification => (
              <div
                key={notification.id}
                className={cn(
                  "p-4 rounded-lg border transition-colors",
                  notification.read 
                    ? "bg-cockpit-card border-cockpit-border" 
                    : "bg-cockpit-profit/5 border-cockpit-profit/20",
                  notification.isCritical && !notification.read && "border-l-4 border-l-red-500"
                )}
              >
                <div className="flex items-start gap-3">
                  <div className={cn(
                    "p-2 rounded-lg",
                    notification.type === 'opportunity' && "bg-cockpit-profit/10",
                    notification.type === 'missed' && "bg-warning/10",
                    notification.type === 'alert' && "bg-cockpit-blue/10"
                  )}>
                    {getTypeIcon(notification.type)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-medium text-foreground">{notification.title}</span>
                      {notification.isCritical && (
                        <Badge className="h-5 px-1.5 text-[10px] bg-red-500/20 text-red-400 border-red-500/30">
                          CRITICAL
                        </Badge>
                      )}
                      {!notification.read && (
                        <span className="w-2 h-2 bg-cockpit-profit rounded-full" />
                      )}
                    </div>
                    <p className="text-sm text-muted-foreground">{notification.message}</p>
                  </div>
                  <span className="text-xs text-muted-foreground whitespace-nowrap">
                    {formatDate(notification.timestamp)}
                  </span>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}