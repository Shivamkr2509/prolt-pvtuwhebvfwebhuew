import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { useNotifications, Notification } from '@/contexts/NotificationContext';
import {
  AlertTriangle, CheckCircle2, Info, Upload, FileText,
  BellOff, CheckCheck, Trash2, Zap, Activity, Receipt,
} from 'lucide-react';
import { format, isToday, isYesterday } from 'date-fns';
import { cn } from '@/lib/utils';

interface NotificationDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

function getIcon(n: Notification) {
  // Critical / priority cues first
  if (n.priority === 'high' && n.criticalColor === 'orange') {
    return <Zap className="h-5 w-5 text-orange-500" />;
  }
  if (n.priority === 'high' && n.criticalColor === 'red') {
    return <AlertTriangle className="h-5 w-5 text-red-500" />;
  }
  if (n.deepLink === '/bills-documents') return <Upload className="h-5 w-5 text-amber-500" />;
  if (n.deepLink === '/reports') return <FileText className="h-5 w-5 text-emerald-500" />;
  if (n.deepLink === '/invoices') return <Receipt className="h-5 w-5 text-primary" />;
  if (n.deepLink === '/prolt-meter-insights') return <Activity className="h-5 w-5 text-emerald-500" />;
  if (n.type === 'success') return <CheckCircle2 className="h-5 w-5 text-emerald-500" />;
  if (n.type === 'warning' || n.type === 'alert') return <AlertTriangle className="h-5 w-5 text-amber-500" />;
  return <Info className="h-5 w-5 text-muted-foreground" />;
}

function NotificationCard({
  notification,
  onClick,
  onCta,
}: {
  notification: Notification;
  onClick: () => void;
  onCta: (link: string) => void;
}) {
  const isCritical = notification.priority === 'high' && !!notification.criticalColor;
  const isUnread = !notification.read;
  const accent = notification.criticalColor === 'orange' ? '#FA8C16' : '#FF4D4F';
  const ctaLabel = notification.cta?.label ?? notification.actionLabel;
  const ctaLink = notification.cta?.link ?? notification.deepLink;

  const baseStyle: React.CSSProperties = {};
  if (isCritical) {
    baseStyle.borderLeftColor = accent;
    baseStyle.backgroundColor = `${accent}0D`;
  }

  return (
    <button
      onClick={onClick}
      className={cn(
        'w-full flex items-start gap-3 p-3 rounded-lg text-left transition-colors hover:bg-accent/50',
        isCritical ? 'border border-l-[3px] border-border/40' : 'border border-transparent',
        !isCritical && isUnread && 'bg-primary/[0.04]'
      )}
      style={isCritical ? baseStyle : undefined}
    >
      <div className="mt-0.5 shrink-0 relative">
        {getIcon(notification)}
        {isUnread && (
          <span
            aria-label="Unread"
            className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-primary ring-2 ring-background"
          />
        )}
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-start gap-2 flex-wrap">
          <p
            className={cn(
              'text-sm text-foreground leading-tight flex-1 min-w-0',
              isCritical || isUnread ? 'font-bold' : 'font-semibold'
            )}
          >
            {notification.title}
          </p>
          {isCritical ? (
            <span
              className="text-[9px] font-semibold px-1.5 py-0.5 rounded uppercase tracking-wide shrink-0"
              style={{ color: accent, backgroundColor: `${accent}1F` }}
            >
              {notification.tag ?? 'Action Required'}
            </span>
          ) : notification.tag ? (
            <span className="text-[9px] font-semibold px-1.5 py-0.5 rounded uppercase tracking-wide shrink-0 bg-muted text-muted-foreground">
              {notification.tag}
            </span>
          ) : null}
        </div>
        <p
          className={cn(
            'text-xs mt-0.5 line-clamp-2',
            isUnread ? 'text-foreground/80' : 'text-muted-foreground'
          )}
        >
          {notification.message}
        </p>
        <div className="flex items-center gap-2 mt-1.5">
          <span className="text-[11px] text-muted-foreground/80">
            {format(notification.timestamp, 'h:mm a')}
          </span>
          {ctaLabel && ctaLink && (
            <Button
              size="sm"
              variant={isCritical ? 'default' : 'outline'}
              className="h-6 px-2 text-[11px] ml-auto"
              style={isCritical ? { backgroundColor: accent, color: 'white' } : undefined}
              onClick={(e) => {
                e.stopPropagation();
                onCta(ctaLink);
              }}
            >
              {ctaLabel}
            </Button>
          )}
        </div>
      </div>
    </button>
  );
}

interface DateGroup {
  key: string;
  label: string;
  sortKey: number;
  items: Notification[];
}

function groupByDate(items: Notification[]): DateGroup[] {
  const groups = new Map<string, DateGroup>();
  for (const item of items) {
    const day = new Date(item.timestamp);
    day.setHours(0, 0, 0, 0);
    const key = day.toISOString();
    let label: string;
    if (isToday(item.timestamp)) label = 'Today';
    else if (isYesterday(item.timestamp)) label = 'Yesterday';
    else label = format(item.timestamp, 'MMM d, yyyy');
    if (!groups.has(key)) groups.set(key, { key, label, sortKey: day.getTime(), items: [] });
    groups.get(key)!.items.push(item);
  }
  return Array.from(groups.values())
    .sort((a, b) => b.sortKey - a.sortKey)
    .map((g) => ({
      ...g,
      items: g.items.sort((a, b) => {
        const ap = a.priority === 'high' ? 0 : 1;
        const bp = b.priority === 'high' ? 0 : 1;
        if (ap !== bp) return ap - bp;
        return b.timestamp.getTime() - a.timestamp.getTime();
      }),
    }));
}

export function NotificationDrawer({ open, onOpenChange }: NotificationDrawerProps) {
  const { notifications, markAsRead, markAllAsRead, clearAll, unreadCount } = useNotifications();
  const navigate = useNavigate();
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);

  const groups = useMemo(() => groupByDate(notifications), [notifications]);

  const todaySummary = useMemo(() => {
    const today = notifications.filter((n) => isToday(n.timestamp));
    const actionRequired = today.filter((n) => n.priority === 'high' && !!n.criticalColor).length;
    const pendingUpload = today.filter((n) => n.deepLink === '/bills-documents').length;
    return { actionRequired, pendingUpload, total: today.length };
  }, [notifications]);

  const handleClick = (n: Notification) => {
    markAsRead(n.id);
    if (n.deepLink) {
      onOpenChange(false);
      navigate(n.deepLink);
    }
  };

  const handleCta = (n: Notification, link: string) => {
    markAsRead(n.id);
    onOpenChange(false);
    navigate(link);
  };

  return (
    <>
      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetContent side="right" className="w-[380px] sm:w-[420px] p-0 flex flex-col">
          <SheetHeader className="px-5 pt-5 pb-3 border-b">
            <div className="flex items-center justify-between gap-2">
              <SheetTitle className="text-lg font-bold">Notifications</SheetTitle>
              <div className="flex items-center gap-1">
                {unreadCount > 0 && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={markAllAsRead}
                    className="text-xs text-muted-foreground gap-1 h-7 px-2"
                  >
                    <CheckCheck className="h-3.5 w-3.5" /> Mark all read
                  </Button>
                )}
                {notifications.length > 0 && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setConfirmClearOpen(true)}
                    className="text-xs text-muted-foreground gap-1 h-7 px-2 hover:text-destructive"
                  >
                    <Trash2 className="h-3.5 w-3.5" /> Clear all
                  </Button>
                )}
              </div>
            </div>

            {/* Today summary strip */}
            {todaySummary.total > 0 && (todaySummary.actionRequired > 0 || todaySummary.pendingUpload > 0) && (
              <div className="mt-2 text-[11px] text-muted-foreground flex items-center gap-2 flex-wrap">
                <span className="font-semibold text-foreground">Today:</span>
                {todaySummary.actionRequired > 0 && (
                  <span className="inline-flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-orange-500" />
                    {todaySummary.actionRequired} Action Required
                  </span>
                )}
                {todaySummary.pendingUpload > 0 && (
                  <span className="inline-flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                    {todaySummary.pendingUpload} Pending Upload
                  </span>
                )}
              </div>
            )}
          </SheetHeader>

          <ScrollArea className="flex-1">
            {notifications.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 text-muted-foreground">
                <BellOff className="h-10 w-10 mb-3 opacity-40" />
                <p className="text-sm font-medium">You're all caught up 🎉</p>
                <p className="text-xs mt-1">No notifications available.</p>
              </div>
            ) : (
              <div className="px-3 py-2 space-y-3">
                {groups.map((group) => (
                  <div key={group.key} className="space-y-1">
                    <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider px-2 pt-1">
                      {group.label}
                    </p>
                    {group.items.map((n) => (
                      <NotificationCard
                        key={n.id}
                        notification={n}
                        onClick={() => handleClick(n)}
                        onCta={(link) => handleCta(n, link)}
                      />
                    ))}
                  </div>
                ))}
              </div>
            )}
          </ScrollArea>
        </SheetContent>
      </Sheet>

      <AlertDialog open={confirmClearOpen} onOpenChange={setConfirmClearOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Clear all notifications?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently remove every notification from your inbox. You can't undo this action.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                clearAll();
                setConfirmClearOpen(false);
              }}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Clear all
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
