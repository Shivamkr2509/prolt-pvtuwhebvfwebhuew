import React, { createContext, useContext, useState, useCallback, useEffect } from "react";
import { getSalesRoleData, MOCK_EMPLOYEES, type SalesRole } from "@/lib/salesRBACData";

// ── Types ──

export type SalesNotificationType = "reassign" | "escalation" | "update" | "action_required";
export type SalesNotificationPriority = "critical" | "action" | "info";
export type SalesNotificationStatus = "pending" | "accepted" | "declined" | "forwarded" | "resolved";

export const DECLINE_REASONS = [
  "High workload",
  "On leave",
  "Customer mismatch",
  "Other",
] as const;

export interface SalesNotification {
  id: string;
  type: SalesNotificationType;
  priority: SalesNotificationPriority;
  title: string;
  message: string;
  timestamp: string;
  read: boolean;
  status: SalesNotificationStatus;
  // Source
  sourceRole: SalesRole;
  sourceEmployeeId: string;
  sourceName: string;
  // Targets (visibility)
  targetRoles: SalesRole[];
  targetEmployeeIds: string[];
  targetStates: string[];
  targetRegions: string[];
  // Context
  ticketId?: string;
  customerName?: string;
  loadMW?: number;
  currentStage?: string;
  // Response
  responseRequired: boolean;
  responseData?: {
    action: "accept" | "decline" | "forward";
    reason?: string;
    reasonText?: string;
    respondedAt?: string;
    respondedBy?: string;
  };
}

interface SalesNotificationContextValue {
  notifications: SalesNotification[];
  visibleNotifications: SalesNotification[];
  unreadCount: number;
  actionRequiredCount: number;
  addNotification: (n: Omit<SalesNotification, "id" | "timestamp" | "read" | "status">) => void;
  respondToNotification: (id: string, action: "accept" | "decline" | "forward", reason?: string, reasonText?: string) => void;
  markAsRead: (id: string) => void;
  markAllAsRead: () => void;
  clearAll: () => void;
  mutedInfo: boolean;
  setMutedInfo: (v: boolean) => void;
}

const SalesNotificationContext = createContext<SalesNotificationContextValue | null>(null);

const STORAGE_KEY = "sales_notifications";
const MUTE_KEY = "sales_notif_mute_info";
const SEED_KEY = "sales_notifications_seeded_v2";

function generateSeedNotifications(): SalesNotification[] {
  const now = Date.now();
  const h = (hours: number) => new Date(now - hours * 3600000).toISOString();

  return [
    // ── Notifications visible to CRM (CRM-001, Nidhi Sharma) ──
    {
      id: "SEED-01", type: "reassign", priority: "action", title: "New Customer Assigned",
      message: "You have been assigned customer Bharat Steel Industries (3.5 MW) in Uttar Pradesh. Please initiate contact within 24 hours.",
      timestamp: h(1), read: false, status: "pending",
      sourceRole: "state_head", sourceEmployeeId: "SH-001", sourceName: "Aditya Mishra",
      targetRoles: ["sales_crm"], targetEmployeeIds: ["CRM-001"], targetStates: ["Uttar Pradesh"], targetRegions: ["North"],
      ticketId: "TKT-101", customerName: "Bharat Steel Industries", loadMW: 3.5, currentStage: "Customer Onboarding",
      responseRequired: true,
    },
    {
      id: "SEED-02", type: "update", priority: "info", title: "Document Approved",
      message: "Documents for Agra Textiles have been verified and approved by State Head. Proceed to next stage.",
      timestamp: h(6), read: false, status: "resolved",
      sourceRole: "state_head", sourceEmployeeId: "SH-001", sourceName: "Aditya Mishra",
      targetRoles: ["sales_crm"], targetEmployeeIds: ["CRM-001"], targetStates: ["Uttar Pradesh"], targetRegions: ["North"],
      ticketId: "TKT-042", customerName: "Agra Textiles", currentStage: "Document Collection",
      responseRequired: false,
    },
    {
      id: "SEED-03", type: "escalation", priority: "critical", title: "TAT Breach Warning",
      message: "Customer Noida Polymers has been in 'Contact Scheduled' for 52 hours, exceeding the 48h threshold. Immediate action required.",
      timestamp: h(2), read: false, status: "pending",
      sourceRole: "state_head", sourceEmployeeId: "SH-001", sourceName: "Aditya Mishra",
      targetRoles: ["sales_crm"], targetEmployeeIds: ["CRM-001"], targetStates: ["Uttar Pradesh"], targetRegions: ["North"],
      ticketId: "TKT-088", customerName: "Noida Polymers", loadMW: 2.0, currentStage: "Contact Scheduled",
      responseRequired: true,
    },

    // ── Notifications visible to State Head (SH-001, Aditya Mishra) ──
    {
      id: "SEED-04", type: "update", priority: "info", title: "Customer Onboarded Successfully",
      message: "CRM Nidhi Sharma has successfully onboarded Lucknow Ceramics (4.2 MW). Customer is now Active.",
      timestamp: h(3), read: false, status: "resolved",
      sourceRole: "sales_crm", sourceEmployeeId: "CRM-001", sourceName: "Nidhi Sharma",
      targetRoles: ["state_head", "regional_head"], targetEmployeeIds: [], targetStates: ["Uttar Pradesh"], targetRegions: ["North"],
      ticketId: "TKT-055", customerName: "Lucknow Ceramics", loadMW: 4.2, currentStage: "Active",
      responseRequired: false,
    },
    {
      id: "SEED-05", type: "escalation", priority: "critical", title: "Customer Stuck – Needs Intervention",
      message: "Kanpur Auto Parts (2.8 MW) has been stuck at 'Ready for Installation' for 5 days. CRM Rahul Verma reports vendor delay.",
      timestamp: h(8), read: false, status: "pending",
      sourceRole: "sales_crm", sourceEmployeeId: "CRM-002", sourceName: "Rahul Verma",
      targetRoles: ["state_head", "regional_head"], targetEmployeeIds: [], targetStates: ["Uttar Pradesh"], targetRegions: ["North"],
      ticketId: "TKT-071", customerName: "Kanpur Auto Parts", loadMW: 2.8, currentStage: "Ready for Installation",
      responseRequired: true,
    },
    {
      id: "SEED-06", type: "reassign", priority: "action", title: "Reassignment Request",
      message: "CRM Rahul Verma has requested reassignment of Varanasi Foods (1.5 MW) due to high workload. Please approve or decline.",
      timestamp: h(5), read: false, status: "pending",
      sourceRole: "sales_crm", sourceEmployeeId: "CRM-002", sourceName: "Rahul Verma",
      targetRoles: ["state_head"], targetEmployeeIds: ["SH-001"], targetStates: ["Uttar Pradesh"], targetRegions: ["North"],
      ticketId: "TKT-093", customerName: "Varanasi Foods", loadMW: 1.5, currentStage: "Document Collection",
      responseRequired: true,
    },
    {
      id: "SEED-07", type: "action_required", priority: "action", title: "Monthly Target Review Due",
      message: "Your state has achieved 5 of 8 onboarding targets this month. Submit progress report to Regional Head by end of week.",
      timestamp: h(12), read: false, status: "pending",
      sourceRole: "regional_head", sourceEmployeeId: "RH-001", sourceName: "Manish Tiwari",
      targetRoles: ["state_head"], targetEmployeeIds: ["SH-001"], targetStates: ["Uttar Pradesh"], targetRegions: ["North"],
      responseRequired: true,
    },

    // ── Notifications visible to Regional Head (RH-001, Manish Tiwari) ──
    {
      id: "SEED-08", type: "update", priority: "info", title: "State Performance Update",
      message: "Uttar Pradesh has onboarded 5 customers (18.5 MW) this month, achieving 62% of target. Rajasthan is at 100%.",
      timestamp: h(4), read: false, status: "resolved",
      sourceRole: "state_head", sourceEmployeeId: "SH-001", sourceName: "Aditya Mishra",
      targetRoles: ["regional_head"], targetEmployeeIds: ["RH-001"], targetStates: [], targetRegions: ["North"],
      responseRequired: false,
    },
    {
      id: "SEED-09", type: "escalation", priority: "critical", title: "Multiple TAT Breaches in UP",
      message: "3 customers in Uttar Pradesh have breached TAT thresholds this week. Immediate review of CRM workload recommended.",
      timestamp: h(7), read: false, status: "pending",
      sourceRole: "state_head", sourceEmployeeId: "SH-001", sourceName: "Aditya Mishra",
      targetRoles: ["regional_head"], targetEmployeeIds: ["RH-001"], targetStates: [], targetRegions: ["North"],
      responseRequired: true,
    },
    {
      id: "SEED-10", type: "reassign", priority: "action", title: "Inter-State Transfer Request",
      message: "State Head Aditya Mishra requests transferring Gorakhpur Steel (5.0 MW) to Rajasthan CRM due to proximity. Approve?",
      timestamp: h(10), read: false, status: "pending",
      sourceRole: "state_head", sourceEmployeeId: "SH-001", sourceName: "Aditya Mishra",
      targetRoles: ["regional_head"], targetEmployeeIds: ["RH-001"], targetStates: [], targetRegions: ["North"],
      ticketId: "TKT-112", customerName: "Gorakhpur Steel", loadMW: 5.0, currentStage: "Customer Onboarding",
      responseRequired: true,
    },
    {
      id: "SEED-11", type: "action_required", priority: "action", title: "Quarterly Review Submission",
      message: "Q1 2026 performance review for North region is due in 3 days. Please compile state-wise reports and submit to Sales Head.",
      timestamp: h(24), read: false, status: "pending",
      sourceRole: "sales_head", sourceEmployeeId: "NH-001", sourceName: "Rajiv Kapoor",
      targetRoles: ["regional_head"], targetEmployeeIds: ["RH-001"], targetStates: [], targetRegions: ["North"],
      responseRequired: true,
    },

    // ── Notifications visible to Sales Head (NH-001, Rajiv Kapoor) ──
    {
      id: "SEED-12", type: "update", priority: "info", title: "National Pipeline Update",
      message: "Total pipeline: 42 customers across 4 regions. North leads with 15 customers, South at 12, West at 10, East at 5.",
      timestamp: h(2), read: false, status: "resolved",
      sourceRole: "sales_head", sourceEmployeeId: "NH-001", sourceName: "System",
      targetRoles: ["sales_head"], targetEmployeeIds: ["NH-001"], targetStates: [], targetRegions: [],
      responseRequired: false,
    },
    {
      id: "SEED-13", type: "escalation", priority: "critical", title: "Critical: Large Customer at Risk",
      message: "Premium client Tata Power (12 MW) in Maharashtra stuck at 'Document Collection' for 6 days. Regional Head Ashok Saxena has been notified.",
      timestamp: h(3), read: false, status: "pending",
      sourceRole: "regional_head", sourceEmployeeId: "RH-003", sourceName: "Ashok Saxena",
      targetRoles: ["sales_head"], targetEmployeeIds: ["NH-001"], targetStates: [], targetRegions: [],
      ticketId: "TKT-200", customerName: "Tata Power", loadMW: 12.0, currentStage: "Document Collection",
      responseRequired: true,
    },
    {
      id: "SEED-14", type: "update", priority: "info", title: "Weekly Conversion Summary",
      message: "This week: 8 new leads added, 5 moved to Document Collection, 3 onboarded (7.5 MW). Conversion rate: 37.5%.",
      timestamp: h(18), read: false, status: "resolved",
      sourceRole: "sales_head", sourceEmployeeId: "NH-001", sourceName: "System",
      targetRoles: ["sales_head"], targetEmployeeIds: ["NH-001"], targetStates: [], targetRegions: [],
      responseRequired: false,
    },
    {
      id: "SEED-15", type: "action_required", priority: "action", title: "Budget Approval Needed",
      message: "Regional Head Manish Tiwari has requested additional CRM hiring budget for North region. 2 new CRM positions proposed.",
      timestamp: h(15), read: false, status: "pending",
      sourceRole: "regional_head", sourceEmployeeId: "RH-001", sourceName: "Manish Tiwari",
      targetRoles: ["sales_head"], targetEmployeeIds: ["NH-001"], targetStates: [], targetRegions: [],
      responseRequired: true,
    },
    {
      id: "SEED-16", type: "reassign", priority: "action", title: "Cross-Region Transfer Approval",
      message: "Regional Head Lakshmi Nair requests moving CRM Arun Kumar from Tamil Nadu to Karnataka temporarily to handle overflow. Approve?",
      timestamp: h(9), read: false, status: "pending",
      sourceRole: "regional_head", sourceEmployeeId: "RH-002", sourceName: "Lakshmi Nair",
      targetRoles: ["sales_head"], targetEmployeeIds: ["NH-001"], targetStates: [], targetRegions: [],
      responseRequired: true,
    },
  ];
}

function loadFromStorage(): SalesNotification[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
    // Seed on first load
    if (!localStorage.getItem(SEED_KEY)) {
      const seed = generateSeedNotifications();
      localStorage.setItem(SEED_KEY, "true");
      localStorage.setItem(STORAGE_KEY, JSON.stringify(seed));
      return seed;
    }
    return [];
  } catch { return []; }
}

function saveToStorage(n: SalesNotification[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(n));
}

// ── Visibility Filter ──
function isVisibleTo(
  n: SalesNotification,
  viewerRole: SalesRole,
  viewerEmployeeId: string,
  viewerState: string,
  viewerRegion: string,
): boolean {
  // Direct target by employee ID
  if (n.targetEmployeeIds.length > 0 && n.targetEmployeeIds.includes(viewerEmployeeId)) return true;
  // Direct target by role
  if (n.targetRoles.includes(viewerRole)) {
    // State match
    if (n.targetStates.length > 0 && viewerRole === "state_head" && !n.targetStates.includes(viewerState)) return false;
    if (n.targetRegions.length > 0 && (viewerRole === "regional_head") && !n.targetRegions.includes(viewerRegion)) return false;
    return true;
  }
  return false;
}

// ── Notification Flow Helper ──
// Given a source role and context, compute target roles following the hierarchy rules:
// Sales Head → Everyone below | Regional → State + CRM (NOT SH) | State → CRM only | CRM → State + Regional only
export function computeTargets(
  sourceRole: SalesRole,
  ticketState: string,
  ticketRegion: string,
  specificEmployeeId?: string,
): { targetRoles: SalesRole[]; targetStates: string[]; targetRegions: string[]; targetEmployeeIds: string[] } {
  const targetEmployeeIds = specificEmployeeId ? [specificEmployeeId] : [];
  switch (sourceRole) {
    case "sales_head":
      return { targetRoles: ["regional_head", "state_head", "sales_crm"], targetStates: [ticketState], targetRegions: [ticketRegion], targetEmployeeIds };
    case "regional_head":
      return { targetRoles: ["state_head", "sales_crm"], targetStates: [ticketState], targetRegions: [ticketRegion], targetEmployeeIds };
    case "state_head":
      return { targetRoles: ["sales_crm"], targetStates: [ticketState], targetRegions: [], targetEmployeeIds };
    case "sales_crm":
      return { targetRoles: ["state_head", "regional_head"], targetStates: [ticketState], targetRegions: [ticketRegion], targetEmployeeIds };
    default:
      return { targetRoles: [], targetStates: [], targetRegions: [], targetEmployeeIds };
  }
}

export function SalesNotificationProvider({ children }: { children: React.ReactNode }) {
  const [notifications, setNotifications] = useState<SalesNotification[]>(loadFromStorage);
  const [mutedInfo, setMutedInfo] = useState(() => localStorage.getItem(MUTE_KEY) === "true");
  const { salesRole, employeeId, assignedState, assignedRegion } = getSalesRoleData();

  // Re-seed if storage was cleared or empty
  useEffect(() => {
    if (notifications.length === 0 && !localStorage.getItem(SEED_KEY)) {
      const seed = generateSeedNotifications();
      localStorage.setItem(SEED_KEY, "true");
      setNotifications(seed);
    }
  }, []);

  useEffect(() => { saveToStorage(notifications); }, [notifications]);
  useEffect(() => { localStorage.setItem(MUTE_KEY, String(mutedInfo)); }, [mutedInfo]);

  const visibleNotifications = notifications.filter(n =>
    isVisibleTo(n, salesRole as SalesRole, employeeId, assignedState, assignedRegion)
  ).filter(n => !(mutedInfo && n.priority === "info"))
    .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

  const unreadCount = visibleNotifications.filter(n => !n.read).length;
  const actionRequiredCount = visibleNotifications.filter(n => n.responseRequired && n.status === "pending").length;

  const addNotification = useCallback((n: Omit<SalesNotification, "id" | "timestamp" | "read" | "status">) => {
    const newNotif: SalesNotification = {
      ...n,
      id: `SN-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      timestamp: new Date().toISOString(),
      read: false,
      status: n.responseRequired ? "pending" : "resolved",
    };
    setNotifications(prev => [newNotif, ...prev]);
  }, []);

  const respondToNotification = useCallback((id: string, action: "accept" | "decline" | "forward", reason?: string, reasonText?: string) => {
    setNotifications(prev => prev.map(n => {
      if (n.id !== id) return n;
      const status: SalesNotificationStatus = action === "accept" ? "accepted" : action === "decline" ? "declined" : "forwarded";
      return {
        ...n,
        status,
        responseRequired: false,
        responseData: { action, reason, reasonText, respondedAt: new Date().toISOString(), respondedBy: employeeId },
      };
    }));
  }, [employeeId]);

  const markAsRead = useCallback((id: string) => {
    setNotifications(prev => prev.map(n => n.id === id ? { ...n, read: true } : n));
  }, []);

  const markAllAsRead = useCallback(() => {
    const visible = new Set(visibleNotifications.map(n => n.id));
    setNotifications(prev => prev.map(n => visible.has(n.id) ? { ...n, read: true } : n));
  }, [visibleNotifications]);

  const clearAll = useCallback(() => {
    const visible = new Set(visibleNotifications.map(n => n.id));
    setNotifications(prev => prev.filter(n => !visible.has(n.id)));
  }, [visibleNotifications]);

  return (
    <SalesNotificationContext.Provider value={{
      notifications, visibleNotifications, unreadCount, actionRequiredCount,
      addNotification, respondToNotification, markAsRead, markAllAsRead, clearAll,
      mutedInfo, setMutedInfo,
    }}>
      {children}
    </SalesNotificationContext.Provider>
  );
}

export function useSalesNotifications() {
  const ctx = useContext(SalesNotificationContext);
  if (!ctx) throw new Error("useSalesNotifications must be used within SalesNotificationProvider");
  return ctx;
}

/** Safe version that returns null when provider is missing */
export function useSalesNotificationsSafe() {
  return useContext(SalesNotificationContext);
}
