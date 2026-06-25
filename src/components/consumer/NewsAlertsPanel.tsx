import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useNotifications } from "@/contexts/NotificationContext";
import { 
  TrendingDown, 
  Wind, 
  AlertTriangle, 
  FileCheck, 
  Bell, 
  Upload, 
  Newspaper,
  Clock,
  ChevronDown,
  ChevronRight,
  ExternalLink,
  Zap,
  Receipt,
  Activity,
  CheckCircle2
} from "lucide-react";
import { cn } from "@/lib/utils";
import { subDays, isAfter, parseISO } from "date-fns";

interface NewsAlertsPanelProps {
  usesOpenAccess: boolean;
  pendingBillsCount?: number;
  profileCompletion?: number;
}

interface NewsItem {
  id: string;
  icon: React.ReactNode;
  title: string;
  timestamp: string;
  rawDate: string;
  category: string;
  categoryColor: string;
}

interface NotificationItem {
  id: string;
  icon: React.ReactNode;
  title: string;
  description: string;
  rawDate: string;
  link: string;
  priority?: 'critical' | 'normal';
  criticalColor?: 'red' | 'orange';
  isRead?: boolean;
}

const today = new Date();
const formatRelativeTime = (daysAgo: number): string => {
  if (daysAgo === 0) return 'Today';
  if (daysAgo === 1) return 'Yesterday';
  return `${daysAgo} days ago`;
};

const marketNews: NewsItem[] = [
  {
    id: 'news-1',
    icon: <TrendingDown className="w-4 h-4 text-primary" />,
    title: 'IEX Day-Ahead prices drop by 12% in Western Region',
    timestamp: '10 mins ago',
    rawDate: new Date().toISOString(),
    category: 'Market Forecast',
    categoryColor: 'bg-primary/10 text-primary'
  },
  {
    id: 'news-2',
    icon: <Wind className="w-4 h-4 text-blue-500" />,
    title: 'Wind generation spike expected over the weekend',
    timestamp: '2 hours ago',
    rawDate: new Date().toISOString(),
    category: 'Renewable Update',
    categoryColor: 'bg-blue-500/10 text-blue-500'
  },
  {
    id: 'news-3',
    icon: <AlertTriangle className="w-4 h-4 text-amber-500" />,
    title: 'High demand surcharge warning for tomorrow 6-8 PM',
    timestamp: '4 hours ago',
    rawDate: new Date().toISOString(),
    category: 'Alert',
    categoryColor: 'bg-amber-500/10 text-amber-500'
  },
  {
    id: 'news-4',
    icon: <FileCheck className="w-4 h-4 text-emerald-500" />,
    title: 'New OA Policy Amendment: Lower banking charges',
    timestamp: formatRelativeTime(1),
    rawDate: subDays(today, 1).toISOString(),
    category: 'Policy',
    categoryColor: 'bg-emerald-500/10 text-emerald-500'
  },
  {
    id: 'news-5',
    icon: <TrendingDown className="w-4 h-4 text-primary" />,
    title: 'Solar tariffs hit record low in Maharashtra auction',
    timestamp: formatRelativeTime(2),
    rawDate: subDays(today, 2).toISOString(),
    category: 'Market News',
    categoryColor: 'bg-primary/10 text-primary'
  },
  {
    id: 'news-6',
    icon: <Wind className="w-4 h-4 text-blue-500" />,
    title: 'Grid stability measures announced for peak summer',
    timestamp: formatRelativeTime(3),
    rawDate: subDays(today, 3).toISOString(),
    category: 'Grid Update',
    categoryColor: 'bg-blue-500/10 text-blue-500'
  },
  {
    id: 'news-7',
    icon: <AlertTriangle className="w-4 h-4 text-amber-500" />,
    title: 'Transmission line maintenance scheduled for Zone 3',
    timestamp: formatRelativeTime(5),
    rawDate: subDays(today, 5).toISOString(),
    category: 'Alert',
    categoryColor: 'bg-amber-500/10 text-amber-500'
  },
  {
    id: 'news-8',
    icon: <FileCheck className="w-4 h-4 text-emerald-500" />,
    title: 'CERC releases new wheeling charge guidelines',
    timestamp: formatRelativeTime(7),
    rawDate: subDays(today, 7).toISOString(),
    category: 'Policy',
    categoryColor: 'bg-emerald-500/10 text-emerald-500'
  },
  {
    id: 'news-9',
    icon: <TrendingDown className="w-4 h-4 text-primary" />,
    title: 'RTM prices volatile due to monsoon uncertainty',
    timestamp: formatRelativeTime(10),
    rawDate: subDays(today, 10).toISOString(),
    category: 'Market Forecast',
    categoryColor: 'bg-primary/10 text-primary'
  },
  {
    id: 'news-10',
    icon: <Wind className="w-4 h-4 text-blue-500" />,
    title: 'New RE capacity additions exceed targets for Q3',
    timestamp: formatRelativeTime(12),
    rawDate: subDays(today, 12).toISOString(),
    category: 'Renewable Update',
    categoryColor: 'bg-blue-500/10 text-blue-500'
  }
];

function pickIcon(n: { deepLink?: string; criticalColor?: 'red' | 'orange'; priority: 'high' | 'medium' | 'low'; type: string }): React.ReactNode {
  if (n.priority === 'high' && n.criticalColor === 'orange') return <Zap className="w-4 h-4 text-orange-500" />;
  if (n.priority === 'high' && n.criticalColor === 'red') return <AlertTriangle className="w-4 h-4 text-red-500" />;
  if (n.deepLink === '/bills-documents') return <Upload className="w-4 h-4 text-amber-500" />;
  if (n.deepLink === '/reports') return <CheckCircle2 className="w-4 h-4 text-emerald-500" />;
  if (n.deepLink === '/invoices') return <Receipt className="w-4 h-4 text-primary" />;
  if (n.deepLink === '/prolt-meter-insights') return <Activity className="w-4 h-4 text-emerald-500" />;
  return <Bell className="w-4 h-4 text-muted-foreground" />;
}

export function NewsAlertsPanel({ 
  usesOpenAccess, 
  pendingBillsCount = 0, 
  profileCompletion = 100 
}: NewsAlertsPanelProps) {
  const navigate = useNavigate();
  const { unreadCount, notifications: ctxNotifications, markAsRead } = useNotifications();
  const [newsVisibility, setNewsVisibility] = useState<'initial' | 'more'>('initial');
  const [notifVisibility, setNotifVisibility] = useState<'initial' | 'more'>('initial');

  const fifteenDaysAgo = subDays(today, 15);
  const filteredNews = marketNews.filter(item => 
    isAfter(parseISO(item.rawDate), fifteenDaysAgo)
  );

  const notifications: NotificationItem[] = ctxNotifications.map(n => ({
    id: n.id,
    icon: pickIcon(n),
    title: n.title,
    description: n.message,
    rawDate: n.timestamp.toISOString(),
    link: n.deepLink ?? '/news-notifications',
    priority: n.priority === 'high' && n.criticalColor ? 'critical' : 'normal',
    criticalColor: n.criticalColor,
    isRead: n.read,
  }));

  const filteredNotifications = notifications
    .filter(item => isAfter(parseISO(item.rawDate), fifteenDaysAgo))
    .sort((a, b) => {
      const ap = a.priority === 'critical' ? 0 : 1;
      const bp = b.priority === 'critical' ? 0 : 1;
      if (ap !== bp) return ap - bp;
      return parseISO(b.rawDate).getTime() - parseISO(a.rawDate).getTime();
    });

  const getVisibleCount = (visibility: 'initial' | 'more', totalCount: number) => {
    if (visibility === 'initial') return 3;
    if (visibility === 'more') return 5;
    return totalCount;
  };

  const visibleNewsCount = getVisibleCount(newsVisibility, filteredNews.length);
  const visibleNotifCount = getVisibleCount(notifVisibility, filteredNotifications.length);
  
  const visibleNews = filteredNews.slice(0, visibleNewsCount);
  const visibleNotifications = filteredNotifications.slice(0, visibleNotifCount);

  const handleShowAll = (section: 'news' | 'notifications') => {
    navigate('/news-notifications', { state: { activeSection: section } });
  };

  const handleNotificationClick = (item: NotificationItem) => {
    markAsRead(item.id);
    navigate(item.link);
  };

  const NewsItemComponent = ({ item }: { item: NewsItem }) => (
    <div className="flex items-start gap-3 p-2.5 rounded-lg hover:bg-muted/50 transition-colors cursor-pointer group">
      <div className="shrink-0 mt-0.5">
        {item.icon}
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-xs font-medium font-outfit text-foreground leading-tight line-clamp-2 group-hover:text-primary transition-colors">
          {item.title}
        </p>
        <div className="flex items-center gap-2 mt-1">
          <Badge variant="secondary" className={`text-[9px] px-1 py-0 ${item.categoryColor}`}>
            {item.category}
          </Badge>
          <span className="text-[9px] text-muted-foreground flex items-center gap-0.5">
            <Clock className="w-2 h-2" />
            {item.timestamp}
          </span>
        </div>
      </div>
    </div>
  );

  const NotificationItemComponent = ({ item }: { item: NotificationItem }) => {
    const isCritical = item.priority === 'critical';
    const isUnread = !item.isRead;
    const accent = item.criticalColor === 'orange' ? '#FA8C16' : '#FF4D4F';
    return (
      <div
        className={cn(
          'flex items-start gap-3 p-2.5 rounded-lg hover:bg-muted/50 transition-colors cursor-pointer group',
          isCritical && 'border-l-[3px] pl-2',
          !isCritical && isUnread && 'bg-primary/[0.04]'
        )}
        style={isCritical ? { borderLeftColor: accent, backgroundColor: `${accent}0D` } : undefined}
        onClick={() => handleNotificationClick(item)}
      >
        <div className="shrink-0 mt-0.5 relative">
          {item.icon}
          {isUnread && (
            <span
              aria-label="Unread"
              className="absolute -top-1 -right-1 w-1.5 h-1.5 rounded-full bg-primary ring-2 ring-background"
            />
          )}
        </div>
        <div className="flex-1 min-w-0">
          <p
            className={cn(
              'text-xs font-outfit text-foreground leading-tight group-hover:text-primary transition-colors',
              isCritical || isUnread ? 'font-bold' : 'font-medium'
            )}
          >
            {item.title}
          </p>
          <p className="text-[10px] text-muted-foreground mt-0.5 line-clamp-1">
            {item.description}
          </p>
        </div>
        <ChevronRight className="w-3.5 h-3.5 text-muted-foreground/50 shrink-0 mt-1 group-hover:text-primary transition-colors" />
      </div>
    );
  };

  const renderVisibilityButtons = (
    visibility: 'initial' | 'more',
    setVisibility: (v: 'initial' | 'more') => void,
    totalCount: number,
    section: 'news' | 'notifications'
  ) => (
    <div className="flex items-center justify-center gap-2 pt-1">
      {visibility === 'initial' && totalCount > 3 && (
        <Button 
          variant="ghost" 
          size="sm" 
          onClick={() => setVisibility('more')}
          className="text-primary hover:text-primary hover:bg-primary/5 text-[10px] h-7 gap-1"
        >
          Show More
          <ChevronDown className="w-2.5 h-2.5" />
        </Button>
      )}
      {visibility === 'more' && totalCount > 5 && (
        <Button 
          variant="ghost" 
          size="sm" 
          onClick={() => handleShowAll(section)}
          className="text-primary hover:text-primary hover:bg-primary/5 text-[10px] h-7 gap-1"
        >
          Show All ({totalCount})
          <ExternalLink className="w-2.5 h-2.5" />
        </Button>
      )}
      {visibility !== 'initial' && (
        <Button 
          variant="ghost" 
          size="sm" 
          onClick={() => setVisibility('initial')}
          className="text-muted-foreground hover:text-foreground text-[10px] h-7"
        >
          Show Less
        </Button>
      )}
    </div>
  );

  // For DISCOM-only users, show only notifications
  if (!usesOpenAccess) {
    return (
      <Card className="border-border/40 bg-card/50 backdrop-blur-sm">
        <CardHeader className="pb-2 px-4 pt-4">
          <div className="flex items-center justify-between">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <Bell className="w-4 h-4 text-primary" />
              Notifications
              {unreadCount > 0 && (
                <Badge variant="default" className="text-[9px] px-1.5 py-0 min-w-[18px] h-[16px] flex items-center justify-center bg-primary text-primary-foreground">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </Badge>
              )}
            </CardTitle>
            <Button
              variant="link"
              size="sm"
              onClick={() => handleShowAll('notifications')}
              className="text-primary text-[10px] h-auto p-0 gap-1"
            >
              View All
              <ExternalLink className="w-2.5 h-2.5" />
            </Button>
          </div>
        </CardHeader>
        <CardContent className="px-2 pb-3">
          <div className="space-y-0.5">
            {visibleNotifications.map((item) => (
              <NotificationItemComponent key={item.id} item={item} />
            ))}
          </div>
          {renderVisibilityButtons(notifVisibility, setNotifVisibility, filteredNotifications.length, 'notifications')}
        </CardContent>
      </Card>
    );
  }

  // For OA users, show stacked Market News and Notifications sections
  return (
    <div className="space-y-3">
      {/* Market News Section */}
      <Card className="border-border/40 bg-card/50 backdrop-blur-sm">
        <CardHeader className="pb-2 px-4 pt-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <Newspaper className="w-4 h-4 text-primary" />
              Market News
            </CardTitle>
            <Button
              variant="link"
              size="sm"
              onClick={() => handleShowAll('news')}
              className="text-primary text-[10px] h-auto p-0 gap-1"
            >
              View All
              <ExternalLink className="w-2.5 h-2.5" />
            </Button>
          </div>
        </CardHeader>
        <CardContent className="px-2 pb-2">
          <div className="space-y-0.5">
            {visibleNews.map((item) => (
              <NewsItemComponent key={item.id} item={item} />
            ))}
          </div>
          {renderVisibilityButtons(newsVisibility, setNewsVisibility, filteredNews.length, 'news')}
        </CardContent>
      </Card>

      {/* Notifications Section */}
      <Card className="border-border/40 bg-card/50 backdrop-blur-sm">
        <CardHeader className="pb-2 px-4 pt-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <Bell className="w-4 h-4 text-primary" />
              Notifications
              {unreadCount > 0 && (
                <Badge variant="default" className="text-[9px] px-1.5 py-0 min-w-[18px] h-[16px] flex items-center justify-center bg-primary text-primary-foreground">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </Badge>
              )}
            </CardTitle>
            <Button
              variant="link"
              size="sm"
              onClick={() => handleShowAll('notifications')}
              className="text-primary text-[10px] h-auto p-0 gap-1"
            >
              View All
              <ExternalLink className="w-2.5 h-2.5" />
            </Button>
          </div>
        </CardHeader>
        <CardContent className="px-2 pb-2">
          <div className="space-y-0.5">
            {visibleNotifications.map((item) => (
              <NotificationItemComponent key={item.id} item={item} />
            ))}
          </div>
          {renderVisibilityButtons(notifVisibility, setNotifVisibility, filteredNotifications.length, 'notifications')}
        </CardContent>
      </Card>
    </div>
  );
}
