import { useState, useMemo } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Input } from "@/components/ui/input";
import { ThemeToggle } from "@/components/ThemeToggle";
import ProfileMenu from "@/components/ProfileMenu";
import { ProltLogo } from "@/components/ProltLogo";
import { cn } from "@/lib/utils";
import { useNotifications, Notification as CtxNotification } from "@/contexts/NotificationContext";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { 
  ArrowLeft, Bell, Newspaper, TrendingDown, Wind, AlertTriangle, 
  FileCheck, Upload, Clock, Check, Search, Trash2, CheckCheck,
  Zap, Receipt, PartyPopper, Activity, CheckCircle2, Info
} from "lucide-react";
import { subDays, format, parseISO, isToday, isYesterday } from "date-fns";

interface NewsItem {
  id: string;
  icon: React.ReactNode;
  title: string;
  timestamp: string;
  rawDate: string;
  category: string;
  categoryColor: string;
  isRead?: boolean;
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
  cta?: { label: string; link: string };
  tag?: string;
  isRead?: boolean;
}

function pickIcon(n: CtxNotification): React.ReactNode {
  if (n.priority === 'high' && n.criticalColor === 'orange') return <Zap className="w-4 h-4 text-orange-500" />;
  if (n.priority === 'high' && n.criticalColor === 'red') return <AlertTriangle className="w-4 h-4 text-red-500" />;
  if (n.deepLink === '/bills-documents') return <Upload className="w-4 h-4 text-amber-500" />;
  if (n.deepLink === '/reports') return <CheckCircle2 className="w-4 h-4 text-emerald-500" />;
  if (n.deepLink === '/invoices') return <Receipt className="w-4 h-4 text-primary" />;
  if (n.deepLink === '/prolt-meter-insights') return <Activity className="w-4 h-4 text-emerald-500" />;
  if (n.deepLink === '/circulars') return <FileCheck className="w-4 h-4 text-emerald-500" />;
  if (n.deepLink === '/help') return <Info className="w-4 h-4 text-primary" />;
  if (n.deepLink === '/settings') return <Info className="w-4 h-4 text-muted-foreground" />;
  if (n.type === 'success') return <CheckCircle2 className="w-4 h-4 text-emerald-500" />;
  if (n.type === 'warning' || n.type === 'alert') return <AlertTriangle className="w-4 h-4 text-amber-500" />;
  return <Bell className="w-4 h-4 text-muted-foreground" />;
}

const today = new Date();
const formatRelativeTime = (daysAgo: number): string => {
  if (daysAgo === 0) return 'Today';
  if (daysAgo === 1) return 'Yesterday';
  return `${daysAgo} days ago`;
};

const initialMarketNews: NewsItem[] = [
  { id: 'news-1', icon: <TrendingDown className="w-4 h-4 text-primary" />, title: 'IEX Day-Ahead prices drop by 12% in Western Region', timestamp: '10 mins ago', rawDate: new Date().toISOString(), category: 'Market Forecast', categoryColor: 'bg-primary/10 text-primary' },
  { id: 'news-2', icon: <Wind className="w-4 h-4 text-blue-500" />, title: 'Wind generation spike expected over the weekend', timestamp: '2 hours ago', rawDate: new Date().toISOString(), category: 'Renewable Update', categoryColor: 'bg-blue-500/10 text-blue-500' },
  { id: 'news-3', icon: <AlertTriangle className="w-4 h-4 text-amber-500" />, title: 'High demand surcharge warning for tomorrow 6-8 PM', timestamp: '4 hours ago', rawDate: new Date().toISOString(), category: 'Alert', categoryColor: 'bg-amber-500/10 text-amber-500' },
  { id: 'news-4', icon: <FileCheck className="w-4 h-4 text-emerald-500" />, title: 'New OA Policy Amendment: Lower banking charges', timestamp: formatRelativeTime(1), rawDate: subDays(today, 1).toISOString(), category: 'Policy', categoryColor: 'bg-emerald-500/10 text-emerald-500' },
  { id: 'news-5', icon: <TrendingDown className="w-4 h-4 text-primary" />, title: 'Solar tariffs hit record low in Maharashtra auction', timestamp: formatRelativeTime(2), rawDate: subDays(today, 2).toISOString(), category: 'Market News', categoryColor: 'bg-primary/10 text-primary' },
  { id: 'news-6', icon: <Wind className="w-4 h-4 text-blue-500" />, title: 'Grid stability measures announced for peak summer', timestamp: formatRelativeTime(3), rawDate: subDays(today, 3).toISOString(), category: 'Grid Update', categoryColor: 'bg-blue-500/10 text-blue-500' },
  { id: 'news-7', icon: <AlertTriangle className="w-4 h-4 text-amber-500" />, title: 'Transmission line maintenance scheduled for Zone 3', timestamp: formatRelativeTime(5), rawDate: subDays(today, 5).toISOString(), category: 'Alert', categoryColor: 'bg-amber-500/10 text-amber-500' },
  { id: 'news-8', icon: <FileCheck className="w-4 h-4 text-emerald-500" />, title: 'CERC releases new wheeling charge guidelines', timestamp: formatRelativeTime(7), rawDate: subDays(today, 7).toISOString(), category: 'Policy', categoryColor: 'bg-emerald-500/10 text-emerald-500' },
  { id: 'news-9', icon: <TrendingDown className="w-4 h-4 text-primary" />, title: 'RTM prices volatile due to monsoon uncertainty', timestamp: formatRelativeTime(10), rawDate: subDays(today, 10).toISOString(), category: 'Market Forecast', categoryColor: 'bg-primary/10 text-primary' },
  { id: 'news-10', icon: <Wind className="w-4 h-4 text-blue-500" />, title: 'New RE capacity additions exceed targets for Q3', timestamp: formatRelativeTime(12), rawDate: subDays(today, 12).toISOString(), category: 'Renewable Update', categoryColor: 'bg-blue-500/10 text-blue-500' },
];

const groupNotificationsByDate = (items: NotificationItem[]) => {
  const groups = new Map<string, { label: string; sortKey: number; items: NotificationItem[] }>();
  for (const item of items) {
    const d = parseISO(item.rawDate);
    const dayStart = new Date(d);
    dayStart.setHours(0, 0, 0, 0);
    const key = dayStart.toISOString();
    let label: string;
    if (isToday(d)) label = 'Today';
    else if (isYesterday(d)) label = 'Yesterday';
    else label = format(d, 'MMM d, yyyy');
    if (!groups.has(key)) {
      groups.set(key, { label, sortKey: dayStart.getTime(), items: [] });
    }
    groups.get(key)!.items.push(item);
  }
  return Array.from(groups.values())
    .sort((a, b) => b.sortKey - a.sortKey)
    .map(g => ({
      ...g,
      items: g.items.sort((a, b) => {
        const ap = a.priority === 'critical' ? 0 : 1;
        const bp = b.priority === 'critical' ? 0 : 1;
        if (ap !== bp) return ap - bp;
        return parseISO(b.rawDate).getTime() - parseISO(a.rawDate).getTime();
      }),
    }));
};

const NewsNotifications = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const initialTab = (location.state as any)?.activeSection || 'news';

  const {
    notifications: ctxNotifications,
    markAsRead,
    markAllAsRead: markAllCtxRead,
    clearAll,
    unreadCount,
  } = useNotifications();

  const [activeTab, setActiveTab] = useState(initialTab);
  const [marketNews, setMarketNews] = useState<NewsItem[]>(initialMarketNews);
  const [searchQuery, setSearchQuery] = useState('');
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);

  const notifications: NotificationItem[] = useMemo(
    () => ctxNotifications.map(n => ({
      id: n.id,
      icon: pickIcon(n),
      title: n.title,
      description: n.message,
      rawDate: n.timestamp.toISOString(),
      link: n.deepLink ?? '/news-notifications',
      priority: n.priority === 'high' && n.criticalColor ? 'critical' : 'normal',
      criticalColor: n.criticalColor,
      cta: n.cta,
      tag: n.tag,
      isRead: n.read,
    })),
    [ctxNotifications]
  );

  const markAllAsRead = (type: 'news' | 'notifications') => {
    if (type === 'news') {
      setMarketNews(prev => prev.map(item => ({ ...item, isRead: true })));
    } else {
      markAllCtxRead();
    }
  };

  const filteredMarketNews = useMemo(() => {
    if (!searchQuery) return marketNews;
    const q = searchQuery.toLowerCase();
    return marketNews.filter(item =>
      item.title.toLowerCase().includes(q) || item.category.toLowerCase().includes(q)
    );
  }, [marketNews, searchQuery]);

  const filteredNotifications = useMemo(() => {
    if (!searchQuery) return notifications;
    const q = searchQuery.toLowerCase();
    return notifications.filter(item =>
      item.title.toLowerCase().includes(q) || item.description.toLowerCase().includes(q)
    );
  }, [notifications, searchQuery]);

  const groupedNotifications = useMemo(
    () => groupNotificationsByDate(filteredNotifications),
    [filteredNotifications]
  );

  const handleNotificationClick = (item: NotificationItem) => {
    markAsRead(item.id);
    navigate(item.link);
  };

  const handleCtaClick = (item: NotificationItem) => {
    markAsRead(item.id);
    navigate(item.cta!.link);
  };

  const NewsItemComponent = ({ item }: { item: NewsItem }) => (
    <div className={`flex items-start gap-4 p-4 rounded-lg border border-border/50 transition-colors cursor-pointer hover:bg-muted/30 ${item.isRead ? 'opacity-50' : ''}`}>
      <div className="shrink-0 mt-0.5">
        {item.icon}
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium font-outfit text-foreground leading-tight">
          {item.title}
        </p>
        <div className="flex items-center gap-2 mt-2">
          <Badge variant="secondary" className={`text-[10px] px-1.5 py-0 ${item.categoryColor}`}>
            {item.category}
          </Badge>
          <span className="text-xs text-muted-foreground flex items-center gap-1">
            <Clock className="w-3 h-3" />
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
    const baseStyle: React.CSSProperties = {};
    if (isCritical) {
      baseStyle.borderLeftColor = accent;
      baseStyle.backgroundColor = `${accent}0D`;
      baseStyle.borderTopColor = 'hsl(var(--border) / 0.5)';
      baseStyle.borderRightColor = 'hsl(var(--border) / 0.5)';
      baseStyle.borderBottomColor = 'hsl(var(--border) / 0.5)';
    }
    return (
      <div
        className={cn(
          'flex items-start gap-4 p-4 rounded-lg transition-colors cursor-pointer hover:bg-muted/30 group',
          isCritical ? 'border border-l-4' : 'border border-border/50',
          !isCritical && isUnread && 'bg-primary/[0.04]'
        )}
        style={baseStyle}
        onClick={() => handleNotificationClick(item)}
      >
        <div className="shrink-0 mt-0.5 relative">
          {item.icon}
          {isUnread && (
            <span
              aria-label="Unread"
              className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-primary ring-2 ring-background"
            />
          )}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <p className={cn(
              'text-sm font-outfit text-foreground leading-tight group-hover:text-primary transition-colors',
              isCritical || isUnread ? 'font-bold' : 'font-medium'
            )}>
              {item.title}
            </p>
            {isCritical ? (
              <span
                className="text-[10px] font-semibold px-1.5 py-0.5 rounded uppercase tracking-wide"
                style={{ color: accent, backgroundColor: `${accent}1F` }}
              >
                {item.tag ?? 'Action Required'}
              </span>
            ) : item.tag ? (
              <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded uppercase tracking-wide bg-muted text-muted-foreground">
                {item.tag}
              </span>
            ) : null}
          </div>
          <p className={cn('text-xs mt-1', isUnread ? 'text-foreground/80' : 'text-muted-foreground')}>
            {item.description}
          </p>
          <div className="flex items-center gap-3 mt-2">
            <span className="text-[11px] text-muted-foreground flex items-center gap-1">
              <Clock className="w-2.5 h-2.5" />
              {format(parseISO(item.rawDate), 'h:mm a')}
            </span>
            {item.cta && (
              <Button
                size="sm"
                variant={isCritical ? 'default' : 'outline'}
                className="h-6 px-2 text-[11px]"
                style={isCritical ? { backgroundColor: accent, color: 'white' } : undefined}
                onClick={(e) => {
                  e.stopPropagation();
                  handleCtaClick(item);
                }}
              >
                {item.cta.label}
              </Button>
            )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-background font-outfit">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-background/95 backdrop-blur-sm border-b border-border px-4 lg:px-6 h-14 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => navigate("/consumer-home")}
            className="h-8 w-8"
          >
            <ArrowLeft className="w-4 h-4" />
          </Button>
          <ProltLogo size="sm" onClick={() => navigate("/")} />
          <span className="text-muted-foreground hidden sm:inline">|</span>
          <h1 className="text-base font-medium text-foreground hidden sm:block">News & Notifications</h1>
        </div>
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <ProfileMenu />
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-4xl mx-auto px-4 py-6">
        {/* Search Bar */}
        <div className="relative mb-4">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Search news and notifications..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10 bg-card border-border/50"
          />
        </div>

        <Tabs value={activeTab} onValueChange={(v) => { setActiveTab(v); setSearchQuery(''); }} className="w-full">
          <div className="flex items-center justify-between mb-4">
            <TabsList className="bg-muted/50">
              <TabsTrigger value="news" className="gap-2">
                <Newspaper className="w-4 h-4" />
                Market News
                <Badge variant="secondary" className="ml-1 text-[10px]">
                  {marketNews.length}
                </Badge>
              </TabsTrigger>
              <TabsTrigger value="notifications" className="gap-2">
                <Bell className="w-4 h-4" />
                Notification
                <Badge variant="secondary" className="ml-1 text-[10px]">
                  {notifications.length}
                </Badge>
                {unreadCount > 0 && (
                  <Badge className="ml-0.5 h-4 px-1.5 text-[10px] bg-primary text-primary-foreground">
                    {unreadCount}
                  </Badge>
                )}
              </TabsTrigger>
            </TabsList>

            {activeTab === 'news' && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => markAllAsRead('news')}
                className="gap-2 border-border/50"
              >
                <Check className="w-4 h-4" />
                Mark all read
              </Button>
            )}
            {activeTab === 'notifications' && (
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => markAllAsRead('notifications')}
                  disabled={unreadCount === 0}
                  className="gap-2 border-border/50"
                >
                  <CheckCheck className="w-4 h-4" />
                  Mark all as read
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setConfirmClearOpen(true)}
                  disabled={notifications.length === 0}
                  className="gap-2 border-border/50 hover:text-destructive"
                >
                  <Trash2 className="w-4 h-4" />
                  Clear all
                </Button>
              </div>
            )}
          </div>

          <TabsContent value="news" className="mt-0">
            <Card className="border-border/40 bg-card/80 backdrop-blur-sm">
              <CardHeader className="pb-2">
                <CardTitle className="text-base font-outfit flex items-center gap-2">
                  <Newspaper className="w-4 h-4 text-primary" />
                  All Market News
                  <Badge variant="secondary" className="text-[10px] px-1.5">
                    Last 15 days
                  </Badge>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ScrollArea className="h-[calc(100vh-320px)]">
                  <div className="space-y-2 pr-4">
                    {filteredMarketNews.length === 0 ? (
                      <div className="text-center py-8 text-muted-foreground">
                        <Search className="w-10 h-10 mx-auto mb-3 opacity-30" />
                        <p className="text-sm">No news matching "{searchQuery}"</p>
                      </div>
                    ) : (
                      filteredMarketNews.map((item) => (
                        <NewsItemComponent key={item.id} item={item} />
                      ))
                    )}
                  </div>
                </ScrollArea>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="notifications" className="mt-0">
            <Card className="border-border/40 bg-card/80 backdrop-blur-sm">
              <CardHeader className="pb-2">
                <CardTitle className="text-base font-outfit flex items-center gap-2">
                  <Bell className="w-4 h-4 text-primary" />
                  All Notifications
                  <Badge variant="secondary" className="text-[10px] px-1.5">
                    {filteredNotifications.length}
                  </Badge>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ScrollArea className="h-[calc(100vh-320px)]">
                  <div className="pr-4">
                    {groupedNotifications.length === 0 ? (
                      <div className="text-center py-12 text-muted-foreground">
                        <PartyPopper className="w-10 h-10 mx-auto mb-3 opacity-50" />
                        <p className="text-sm font-semibold text-foreground">You're all caught up 🎉</p>
                        <p className="text-xs mt-1">No notifications available.</p>
                      </div>
                    ) : (
                      groupedNotifications.map((group) => (
                        <section key={group.label} className="mb-4 last:mb-0">
                          <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground px-1 py-2">
                            {group.label}
                          </h3>
                          <div className="space-y-2">
                            {group.items.map((item) => (
                              <NotificationItemComponent key={item.id} item={item} />
                            ))}
                          </div>
                        </section>
                      ))
                    )}
                  </div>
                </ScrollArea>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </main>

      <AlertDialog open={confirmClearOpen} onOpenChange={setConfirmClearOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Clear all notifications?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently remove every notification from your inbox across all screens. You can't undo this action.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => { clearAll(); setConfirmClearOpen(false); }}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Clear all
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default NewsNotifications;
