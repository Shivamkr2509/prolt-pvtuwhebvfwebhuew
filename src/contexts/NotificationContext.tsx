import { createContext, useContext, useState, useEffect, useCallback, ReactNode, useRef, useMemo } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { isAuthenticated, getApplicationStatus } from '@/lib/auth';

export type NotificationPriority = 'high' | 'medium' | 'low';
export type NotificationChannel = 'in_app' | 'email';
export type NotificationCategory =
  | 'bid_approval'
  | 'bidding_results'
  | 'rtm_opportunity'
  | 'critical_meter'
  | 'poc_allocated'
  | 'bill_reminder'
  | 'settlement_report'
  | 'alert_restored'
  | 'support_ticket'
  | 'onboarding_status'
  | 'document_action'
  | 'profile_action'
  | 'regulatory_update'
  | 'credential_change'
  | 'general';

/**
 * Categories that are ONLY relevant for users who haven't completed onboarding.
 * Operational / market / energy categories are stripped from their notification
 * inbox to keep the pre-onboarding experience clean.
 *
 * NOTE: profile completion, document upload, and bill upload reminders are
 * intentionally EXCLUDED — those prompts are only meaningful AFTER onboarding.
 */
const NOT_ONBOARDED_ALLOWED_CATEGORIES: NotificationCategory[] = [
  'onboarding_status',
  'poc_allocated',
  'support_ticket',
  'credential_change',
];

/**
 * Categories that must NEVER be shown to a not-onboarded user, regardless of
 * how the notification was created (seed, realtime trigger, manual addNotification).
 * Acts as a defensive frontend allowlist complement.
 */
const NOT_ONBOARDED_BLOCKED_CATEGORIES: NotificationCategory[] = [
  'profile_action',
  'document_action',
  'bill_reminder',
];

export interface Notification {
  id: string;
  type: 'info' | 'warning' | 'success' | 'alert' | 'status_change';
  priority: NotificationPriority;
  category?: NotificationCategory;
  /** Delivery channels (drives downstream email scheduler; UI shows in-app only). */
  channels?: NotificationChannel[];
  /** Optional tag rendered as a chip (e.g. "Action Required", "Info"). */
  tag?: string;
  title: string;
  message: string;
  timestamp: Date;
  read: boolean;
  deepLink?: string;
  actionLabel?: string;
  /** When set together with priority='high', renders a highlighted "Action Required" treatment. */
  criticalColor?: 'red' | 'orange';
  /** Inline call-to-action button shown in the notification card. */
  cta?: { label: string; link: string };
  metadata?: {
    requestId?: string;
    oldStatus?: string;
    newStatus?: string;
    entityType?: string;
  };
  /**
   * Audience this notification is intended for. When set to 'not_onboarded',
   * the entry is only shown to users who have not completed onboarding (and
   * vice versa for 'onboarded'). Undefined means "always visible".
   */
  audience?: 'not_onboarded' | 'onboarded';
}

interface NotificationContextType {
  notifications: Notification[];
  unreadCount: number;
  hasHighPriorityPending: boolean;
  addNotification: (notification: Omit<Notification, 'id' | 'timestamp' | 'read'>) => string;
  markAsRead: (id: string) => void;
  markAllAsRead: () => void;
  deleteNotification: (id: string) => void;
  clearAll: () => void;
  /** Resolved audience the inbox is being filtered against. */
  audience: 'not_onboarded' | 'onboarded';
  /** Force a specific audience (e.g. for screens that need an explicit override). Pass null to reset. */
  setAudienceOverride: (audience: 'not_onboarded' | 'onboarded' | null) => void;
}

const NotificationContext = createContext<NotificationContextType | undefined>(undefined);

const NOTIFICATION_STORAGE_KEY = 'prolt_notifications';
const MAX_NOTIFICATIONS = 50;

type UserOnboardingStatus = 'not_onboarded' | 'onboarded';

type SeedSpec = Omit<Notification, 'id' | 'timestamp' | 'read'> & {
  hoursAgo: number;
  /** Which audience this seed belongs to. Defaults to 'onboarded'. */
  audience?: UserOnboardingStatus;
};

const SEED_NOTIFICATIONS: SeedSpec[] = [
  // ============================================================
  // NOT-ONBOARDED AUDIENCE — onboarding journey + support only
  // ============================================================
  // POC allocated (HIGH priority, orange highlight)
  {
    audience: 'not_onboarded',
    hoursAgo: 2,
    type: 'success',
    priority: 'high',
    category: 'poc_allocated',
    channels: ['in_app', 'email'],
    tag: 'POC Allocated',
    criticalColor: 'orange',
    title: 'Your relationship manager has been assigned',
    message: 'Riya Sharma is now your dedicated POC. She will reach out within 24 hours to walk you through the next steps.',
    deepLink: '/request-status',
    actionLabel: 'View Details',
    cta: { label: 'View Details', link: '/request-status' },
  },
  // Onboarding status — under review (MEDIUM)
  {
    audience: 'not_onboarded',
    hoursAgo: 6,
    type: 'info',
    priority: 'medium',
    category: 'onboarding_status',
    channels: ['in_app', 'email'],
    tag: 'Status Update',
    title: 'Your application is under review',
    message: 'Our team is verifying the documents you submitted. Expected turnaround: 2 business days.',
    deepLink: '/request-status',
    actionLabel: 'Track Status',
    cta: { label: 'Track Status', link: '/request-status' },
  },
  // Onboarding status — contact scheduled (MEDIUM)
  {
    audience: 'not_onboarded',
    hoursAgo: 24 + 1,
    type: 'info',
    priority: 'medium',
    category: 'onboarding_status',
    channels: ['in_app', 'email'],
    tag: 'Status Update',
    title: 'Discovery call scheduled',
    message: 'Your kickoff call with our team is confirmed for tomorrow at 11:30 AM. Calendar invite sent to your registered email.',
    deepLink: '/request-status',
    actionLabel: 'Track Status',
    cta: { label: 'Track Status', link: '/request-status' },
  },
  // Support ticket update (MEDIUM)
  {
    audience: 'not_onboarded',
    hoursAgo: 24 * 2 + 3,
    type: 'info',
    priority: 'medium',
    category: 'support_ticket',
    channels: ['in_app', 'email'],
    tag: 'Ticket Update',
    title: 'Support ticket #SP-1108 updated',
    message: 'Our team responded to your onboarding query. Tap to view the latest reply.',
    deepLink: '/help',
    actionLabel: 'View Ticket',
    cta: { label: 'View Ticket', link: '/help' },
  },
  // Credential change (LOW)
  {
    audience: 'not_onboarded',
    hoursAgo: 24 * 4 + 6,
    type: 'info',
    priority: 'low',
    category: 'credential_change',
    channels: ['in_app', 'email'],
    title: 'Phone number updated successfully',
    message: 'Your registered mobile number was changed. If this wasn’t you, contact support immediately.',
    deepLink: '/settings',
    actionLabel: 'Review Activity',
    cta: { label: 'Review Activity', link: '/settings' },
  },

  // ============================================================
  // ONBOARDED AUDIENCE — full operational notifications
  // ============================================================

  // === HIGH PRIORITY ===
  // Bid Approval (Action Required — orange)
  {
    hoursAgo: 1,
    type: 'warning',
    priority: 'high',
    category: 'bid_approval',
    channels: ['in_app', 'email'],
    tag: 'Action Required',
    criticalColor: 'orange',
    title: 'Bid approval pending for tomorrow’s DAM',
    message: 'Please approve before gate closure at 10:30 AM. Reminders will continue every 30 minutes until then.',
    deepLink: '/customer-approval',
    actionLabel: 'Review Bid',
    cta: { label: 'Review Bid', link: '/customer-approval' },
  },
  // Critical Meter Alert (in-app only)
  {
    hoursAgo: 3,
    type: 'alert',
    priority: 'high',
    category: 'critical_meter',
    channels: ['in_app'],
    tag: 'Critical Alert',
    criticalColor: 'red',
    title: 'Critical Meter Alert: Voltage anomaly detected',
    message: 'Meter PROLT-A12 reported repeated voltage dips on Phase R in the last hour.',
    deepLink: '/prolt-meter-insights',
    actionLabel: 'View Alert',
    cta: { label: 'View Alert', link: '/prolt-meter-insights' },
  },
  // Bidding Results — Partially Cleared (yellow context, RTM suggestion)
  {
    hoursAgo: 5,
    type: 'warning',
    priority: 'high',
    category: 'rtm_opportunity',
    channels: ['in_app', 'email'],
    tag: 'Action Required',
    criticalColor: 'orange',
    title: 'Partial clearance — complete via RTM',
    message: 'Only 68% of your DAM bid cleared. Remaining demand can be fulfilled via RTM before the next gate closure.',
    deepLink: '/customer-approval',
    actionLabel: 'Place RTM Bid',
    cta: { label: 'Place RTM Bid', link: '/customer-approval' },
  },

  // === MEDIUM PRIORITY ===
  // Bidding results — fully cleared
  {
    hoursAgo: 24 + 2,
    type: 'success',
    priority: 'medium',
    category: 'bidding_results',
    channels: ['in_app', 'email'],
    tag: 'Info',
    title: 'DAM bid fully cleared',
    message: "Yesterday's DAM bid was fully cleared at an average MCP of ₹4.21/kWh.",
    deepLink: '/reports',
    actionLabel: 'View Report',
    cta: { label: 'View Report', link: '/reports' },
  },
  // DISCOM Bill Upload Reminder (in-app only)
  {
    hoursAgo: 24 + 6,
    type: 'warning',
    priority: 'medium',
    category: 'bill_reminder',
    channels: ['in_app'],
    title: '2 DISCOM bills pending upload',
    message: 'Upload your bills for accurate tracking and insights. Reminder will repeat every 2–3 days.',
    deepLink: '/bills-documents',
    actionLabel: 'Upload Bill',
    cta: { label: 'Upload Bill', link: '/bills-documents' },
  },
  // Support Ticket update
  {
    hoursAgo: 24 + 9,
    type: 'info',
    priority: 'medium',
    category: 'support_ticket',
    channels: ['in_app', 'email'],
    title: 'Support ticket #SP-2041 updated',
    message: 'Your ticket status changed from "In Progress" to "Resolved". Please verify and close.',
    deepLink: '/help',
    actionLabel: 'View Ticket',
    cta: { label: 'View Ticket', link: '/help' },
  },
  // Alert Restored
  {
    hoursAgo: 24 * 2 + 4,
    type: 'success',
    priority: 'medium',
    category: 'alert_restored',
    channels: ['in_app'],
    title: 'Meter restored',
    message: 'Meter PROLT-A12 is back online and reporting normally.',
    deepLink: '/prolt-meter-insights',
  },
  // Settlement Report Available
  {
    hoursAgo: 24 * 3 + 2,
    type: 'info',
    priority: 'medium',
    category: 'settlement_report',
    channels: ['in_app'],
    title: 'Monthly settlement report available',
    message: 'Your March 2026 energy settlement report is ready for review.',
    deepLink: '/invoices',
    actionLabel: 'View Report',
    cta: { label: 'View Report', link: '/invoices' },
  },

  // === LOW PRIORITY ===
  // Regulatory Update (in-app only, no highlight)
  {
    hoursAgo: 24 * 4 + 3,
    type: 'info',
    priority: 'low',
    category: 'regulatory_update',
    channels: ['in_app'],
    title: 'New circular: Open Access wheeling charge revision',
    message: 'CERC has issued an updated circular effective May 1, 2026. Tap to read the full document.',
    deepLink: '/circulars',
    actionLabel: 'Read Circular',
    cta: { label: 'Read Circular', link: '/circulars' },
  },
  // Credential change (in-app + email)
  {
    hoursAgo: 24 * 5 + 1,
    type: 'info',
    priority: 'low',
    category: 'credential_change',
    channels: ['in_app', 'email'],
    title: 'Password updated successfully',
    message: 'Your account password was changed. If this wasn’t you, contact support immediately.',
    deepLink: '/settings',
    actionLabel: 'Review Activity',
    cta: { label: 'Review Activity', link: '/settings' },
  },
];

function loadNotifications(): Notification[] {
  try {
    const saved = localStorage.getItem(NOTIFICATION_STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      return parsed.map((n: any) => ({ ...n, timestamp: new Date(n.timestamp) }));
    }
  } catch { /* ignore */ }
  return [];
}

const SEED_VERSION = 'v5-2026-04-strict-not-onboarded';

function seedIfNeeded(existing: Notification[]): Notification[] {
  // Re-seed when version key changes so legacy seed entries (welcome, profile %) are flushed.
  const versionKey = 'prolt_notifications_seed_version';
  let savedVersion: string | null = null;
  try {
    savedVersion = localStorage.getItem(versionKey);
  } catch {
    /* ignore */
  }

  if (existing.length > 0 && savedVersion === SEED_VERSION) return existing;

  const now = Date.now();
  const seeded = SEED_NOTIFICATIONS.map((n, i) => {
    const { hoursAgo, ...rest } = n;
    return {
      ...rest,
      id: `seed-${SEED_VERSION}-${i}`,
      timestamp: new Date(now - hoursAgo * 3600_000),
      read: false,
    } as Notification;
  });

  try {
    localStorage.setItem(versionKey, SEED_VERSION);
  } catch {
    /* ignore */
  }

  return seeded;
}

export function NotificationProvider({ children }: { children: ReactNode }) {
  const [notifications, setNotifications] = useState<Notification[]>(() => {
    const loaded = loadNotifications();
    return seedIfNeeded(loaded);
  });

  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    audioRef.current = new Audio('/notification.mp3');
    audioRef.current.volume = 0.3;
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(NOTIFICATION_STORAGE_KEY, JSON.stringify(notifications));
    } catch { /* ignore */ }
  }, [notifications]);

  // Listen for externally injected notifications (e.g. CRM document review)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const reload = () => {
      try {
        const raw = localStorage.getItem(NOTIFICATION_STORAGE_KEY);
        if (!raw) return;
        const parsed = JSON.parse(raw).map((n: any) => ({ ...n, timestamp: new Date(n.timestamp) }));
        setNotifications(parsed);
      } catch { /* ignore */ }
    };
    const onStorage = (e: StorageEvent) => {
      if (e.key === NOTIFICATION_STORAGE_KEY) reload();
    };
    window.addEventListener('prolt:notifications-changed', reload);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener('prolt:notifications-changed', reload);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  // Realtime subscriptions for energy_requests and consumer_bills
  useEffect(() => {
    if (!isAuthenticated()) return;

    const channel = supabase
      .channel('notification_triggers')
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'energy_requests' }, (payload) => {
        const oldData = payload.old as any;
        const newData = payload.new as any;

        if (oldData.status !== newData.status) {
          const statusMessages: Record<string, { title: string; type: Notification['type']; priority: NotificationPriority }> = {
            acknowledged: { title: 'Request Acknowledged', type: 'success', priority: 'medium' },
            processing: { title: 'Request Processing', type: 'info', priority: 'medium' },
            approved: { title: 'Request Approved', type: 'success', priority: 'medium' },
            rejected: { title: 'Request Rejected', type: 'alert', priority: 'high' },
            completed: { title: 'Request Completed', type: 'success', priority: 'medium' },
          };

          const config = statusMessages[newData.status] || { title: 'Status Updated', type: 'info' as const, priority: 'low' as const };

          addNotificationInternal({
            type: config.type,
            priority: config.priority,
            title: config.title,
            message: `Your ${newData.market_type} energy request has been updated from "${oldData.status}" to "${newData.status}".`,
            deepLink: '/request-status',
            actionLabel: 'View Status',
            metadata: { requestId: newData.id, oldStatus: oldData.status, newStatus: newData.status, entityType: 'energy_request' },
          });

          if (config.type === 'success') toast.success(config.title, { description: `Status changed to "${newData.status}"` });
          else if (config.type === 'alert') toast.error(config.title, { description: `Status changed to "${newData.status}"`, duration: Infinity });
          else toast.info(config.title, { description: `Status changed to "${newData.status}"`, duration: 5000 });

          playSound();
        }
      })
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'consumer_bills' }, (payload) => {
        const newBill = payload.new as any;
        const billType = newBill.bill_type === 'discom' ? 'DISCOM' : 'OA';

        addNotificationInternal({
          type: 'success',
          priority: 'medium',
          title: `${billType} Bill Uploaded`,
          message: `Your ${billType} bill${newBill.file_name ? ` (${newBill.file_name})` : ''} has been uploaded successfully.`,
          deepLink: '/bills-documents',
          actionLabel: 'View Bills',
          metadata: { entityType: 'consumer_bill' },
        });

        toast.success(`${billType} Bill Uploaded`, { duration: 5000 });
        playSound();
      })
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, []);

  const playSound = () => {
    if (document.visibilityState === 'visible' && audioRef.current) {
      audioRef.current.play().catch(() => {});
    }
  };

  const addNotificationInternal = useCallback((notification: Omit<Notification, 'id' | 'timestamp' | 'read'>) => {
    const newNotif: Notification = {
      ...notification,
      id: `notif-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      timestamp: new Date(),
      read: false,
    };
    setNotifications(prev => [newNotif, ...prev].slice(0, MAX_NOTIFICATIONS));
    return newNotif.id;
  }, []);

  const addNotification = useCallback((notification: Omit<Notification, 'id' | 'timestamp' | 'read'>) => {
    const id = addNotificationInternal(notification);
    if (document.visibilityState === 'visible' && audioRef.current) {
      audioRef.current.play().catch(() => {});
    }
    return id;
  }, [addNotificationInternal]);

  const markAsRead = useCallback((id: string) => {
    setNotifications(prev => prev.map(n => n.id === id ? { ...n, read: true } : n));
  }, []);

  const markAllAsRead = useCallback(() => {
    setNotifications(prev => prev.map(n => ({ ...n, read: true })));
  }, []);

  const deleteNotification = useCallback((id: string) => {
    setNotifications(prev => prev.filter(n => n.id !== id));
  }, []);

  const clearAll = useCallback(() => { setNotifications([]); }, []);

  // Filter notifications by audience scope. Reads route as a default signal:
  // /dashboard hosts the not-onboarded experience, while every other route
  // (consumer-home, news-notification, etc.) is treated as onboarded.
  // Routes can still override via setAudienceOverride().
  const [audienceOverride, setAudienceOverride] = useState<UserOnboardingStatus | null>(null);
  const [pathname, setPathname] = useState<string>(() =>
    typeof window === 'undefined' ? '' : window.location.pathname
  );

  // Listen for SPA route changes so the audience filter updates when the user
  // moves between /dashboard and /consumer-home without a full remount.
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const sync = () => setPathname(window.location.pathname);
    window.addEventListener('popstate', sync);
    // Patch pushState/replaceState to fire a custom event we can subscribe to.
    const origPush = window.history.pushState;
    const origReplace = window.history.replaceState;
    window.history.pushState = function (...args) {
      const ret = origPush.apply(this, args as any);
      sync();
      return ret;
    };
    window.history.replaceState = function (...args) {
      const ret = origReplace.apply(this, args as any);
      sync();
      return ret;
    };
    return () => {
      window.removeEventListener('popstate', sync);
      window.history.pushState = origPush;
      window.history.replaceState = origReplace;
    };
  }, []);

  const audience: UserOnboardingStatus = useMemo(() => {
    if (audienceOverride) return audienceOverride;
    if (pathname.startsWith('/dashboard')) {
      // On the dashboard, the user is considered onboarded only when their
      // application has reached the 'active' step.
      const app = getApplicationStatus();
      return app?.status === 'active' ? 'onboarded' : 'not_onboarded';
    }
    return 'onboarded';
  }, [audienceOverride, pathname]);

  const visibleNotifications = useMemo(
    () =>
      notifications.filter((n) => {
        // 1) Audience match (or unscoped)
        if (n.audience && n.audience !== audience) return false;
        // 2) For not-onboarded users, defensively block restricted categories
        //    (profile completion, document upload, bill reminders) regardless
        //    of how the notification was created.
        if (audience === 'not_onboarded') {
          if (n.category && NOT_ONBOARDED_BLOCKED_CATEGORIES.includes(n.category)) return false;
          // 3) Hard-allowlist remaining categories so unknown/operational
          //    entries never leak into the pre-onboarding inbox.
          if (n.category && !NOT_ONBOARDED_ALLOWED_CATEGORIES.includes(n.category)) return false;
        }
        return true;
      }),
    [notifications, audience]
  );

  const unreadCount = visibleNotifications.filter((n) => !n.read).length;
  const hasHighPriorityPending = useMemo(
    () => visibleNotifications.some((n) => !n.read && n.priority === 'high'),
    [visibleNotifications]
  );

  return (
    <NotificationContext.Provider
      value={{
        notifications: visibleNotifications,
        unreadCount,
        hasHighPriorityPending,
        addNotification,
        markAsRead,
        markAllAsRead,
        deleteNotification,
        clearAll,
        audience,
        setAudienceOverride,
      }}
    >
      {children}
    </NotificationContext.Provider>
  );
}

export function useNotifications() {
  const context = useContext(NotificationContext);
  if (!context) throw new Error('useNotifications must be used within a NotificationProvider');
  return context;
}
