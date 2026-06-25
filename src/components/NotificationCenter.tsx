import { useState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Bell, Check, Info, AlertTriangle, TrendingUp, X, Volume2, VolumeX } from "lucide-react";

interface Notification {
  id: number;
  type: "info" | "warning" | "success" | "alert";
  title: string;
  message: string;
  timestamp: string;
  read: boolean;
  queuedWhileHidden?: boolean;
}

const mockNotifications: Notification[] = [
  {
    id: 1,
    type: "success",
    title: "Savings Report Ready",
    message: "Your monthly savings report for Sumod Flour Mills is ready to download.",
    timestamp: "2 hours ago",
    read: false,
  },
  {
    id: 2,
    type: "info",
    title: "New Feature Available",
    message: "Try our enhanced load profile reconstruction with improved accuracy.",
    timestamp: "1 day ago",
    read: false,
  },
  {
    id: 3,
    type: "warning",
    title: "Bill Upload Reminder",
    message: "Don't forget to upload your latest electricity bills for accurate calculations.",
    timestamp: "2 days ago",
    read: true,
  },
  {
    id: 4,
    type: "alert",
    title: "IEX Price Spike",
    message: "IEX prices are 15% higher than usual during peak hours today.",
    timestamp: "3 days ago",
    read: true,
  },
  {
    id: 5,
    type: "success",
    title: "Trade Executed",
    message: "Successfully placed bids for tomorrow's day-ahead market.",
    timestamp: "4 days ago",
    read: true,
  },
];

const NotificationCenter = () => {
  const [notifications, setNotifications] = useState<Notification[]>(mockNotifications);
  const [isTabVisible, setIsTabVisible] = useState(true);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [queuedCount, setQueuedCount] = useState(0);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const originalTitleRef = useRef(document.title);

  const unreadCount = notifications.filter((n) => !n.read).length;

  // Initialize audio
  useEffect(() => {
    audioRef.current = new Audio('data:audio/wav;base64,UklGRnoGAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQoGAACBhYqFbF1fdJivrJBhNjVgodDbq2EcBj+a2teleS0tZJ+w1cdeAwBBlbPc4YhYKiVilK/X0WcPAC6KpN/pllMhD0RggI3V4H5DHQo2T3uIztx+RRsINkZ7hcLbe0UZBjdEe4XA2npEGAY2QnuFwtl6RBgG');
  }, []);

  // Track tab visibility using document.visibilityState API
  useEffect(() => {
    const handleVisibilityChange = () => {
      const isVisible = document.visibilityState === 'visible';
      setIsTabVisible(isVisible);
      
      // When tab becomes visible, show queued notifications
      if (isVisible && queuedCount > 0) {
        // Flash the title briefly
        document.title = `(${queuedCount}) New Notifications - Prolt`;
        setTimeout(() => {
          document.title = originalTitleRef.current;
        }, 3000);
        setQueuedCount(0);
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, [queuedCount]);

  // Simulate incoming notifications (for demo)
  useEffect(() => {
    const interval = setInterval(() => {
      // Randomly add a new notification (10% chance every 30 seconds)
      if (Math.random() < 0.1) {
        const newNotification: Notification = {
          id: Date.now(),
          type: ['info', 'success', 'warning', 'alert'][Math.floor(Math.random() * 4)] as Notification['type'],
          title: 'New Price Alert',
          message: `IEX price changed to ₹${(4 + Math.random() * 2).toFixed(2)}/kWh`,
          timestamp: 'Just now',
          read: false,
          queuedWhileHidden: !isTabVisible,
        };

        setNotifications(prev => [newNotification, ...prev]);

        if (isTabVisible) {
          // Play sound if tab is visible and sound is enabled
          if (soundEnabled && audioRef.current) {
            audioRef.current.play().catch(() => {});
          }
        } else {
          // Queue notification if tab is hidden
          setQueuedCount(prev => prev + 1);
        }
      }
    }, 30000);

    return () => clearInterval(interval);
  }, [isTabVisible, soundEnabled]);

  const markAsRead = (id: number) => {
    setNotifications(
      notifications.map((n) => (n.id === id ? { ...n, read: true } : n))
    );
  };

  const markAllAsRead = () => {
    setNotifications(notifications.map((n) => ({ ...n, read: true })));
  };

  const deleteNotification = (id: number) => {
    setNotifications(notifications.filter((n) => n.id !== id));
  };

  const getIcon = (type: Notification["type"]) => {
    switch (type) {
      case "success":
        return <TrendingUp className="w-5 h-5 text-success" />;
      case "warning":
        return <AlertTriangle className="w-5 h-5 text-warning" />;
      case "alert":
        return <AlertTriangle className="w-5 h-5 text-destructive" />;
      default:
        return <Info className="w-5 h-5 text-accent" />;
    }
  };

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon" className="relative">
          <Bell className="w-5 h-5" />
          {(unreadCount > 0 || queuedCount > 0) && (
            <Badge
              variant="destructive"
              className="absolute -top-1 -right-1 h-5 w-5 p-0 flex items-center justify-center text-xs animate-pulse"
            >
              {unreadCount + queuedCount}
            </Badge>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-96 p-0" align="end">
        <div className="flex items-center justify-between p-4 border-b border-border/50">
          <div className="flex items-center gap-2">
            <h3 className="font-semibold">Notifications</h3>
            {!isTabVisible && (
              <Badge variant="secondary" className="text-xs">Queued</Badge>
            )}
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8"
              onClick={() => setSoundEnabled(!soundEnabled)}
              title={soundEnabled ? "Mute notifications" : "Enable sound"}
            >
              {soundEnabled ? (
                <Volume2 className="w-4 h-4" />
              ) : (
                <VolumeX className="w-4 h-4 text-muted-foreground" />
              )}
            </Button>
            {unreadCount > 0 && (
              <Button
                variant="ghost"
                size="sm"
                onClick={markAllAsRead}
                className="text-xs"
              >
                Mark all as read
              </Button>
            )}
          </div>
        </div>

        <ScrollArea className="h-[400px]">
          {notifications.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
              <Bell className="w-12 h-12 mb-2 opacity-20" />
              <p className="text-sm">No notifications</p>
            </div>
          ) : (
            <div className="divide-y divide-border/50">
              {notifications.map((notification) => (
                <div
                  key={notification.id}
                  className={`p-4 hover:bg-secondary/30 transition-colors ${
                    !notification.read ? "bg-accent/5" : ""
                  } ${notification.queuedWhileHidden ? "border-l-2 border-l-warning" : ""}`}
                >
                  <div className="flex gap-3">
                    <div className="mt-1">{getIcon(notification.type)}</div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2 mb-1">
                        <h4
                          className={`text-sm font-medium ${
                            !notification.read ? "text-foreground" : "text-muted-foreground"
                          }`}
                        >
                          {notification.title}
                          {notification.queuedWhileHidden && (
                            <Badge variant="outline" className="ml-2 text-xs">Queued</Badge>
                          )}
                        </h4>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-6 w-6 -mt-1 -mr-2"
                          onClick={() => deleteNotification(notification.id)}
                        >
                          <X className="w-4 h-4" />
                        </Button>
                      </div>
                      <p className="text-sm text-muted-foreground mb-2">
                        {notification.message}
                      </p>
                      <div className="flex items-center justify-between">
                        <span className="text-xs text-muted-foreground">
                          {notification.timestamp}
                        </span>
                        {!notification.read && (
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-6 text-xs"
                            onClick={() => markAsRead(notification.id)}
                          >
                            <Check className="w-3 h-3 mr-1" />
                            Mark as read
                          </Button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </ScrollArea>
      </PopoverContent>
    </Popover>
  );
};

export default NotificationCenter;
