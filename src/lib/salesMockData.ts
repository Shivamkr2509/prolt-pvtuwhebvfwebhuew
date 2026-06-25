// Sales workspace mock data: tickets, interaction notes, onboarding stages, audit log

export type TicketType = "contact_scheduled" | "demo_scheduled" | "follow_up_required";
export type TicketPriority = "high" | "medium" | "low";
export type TicketStatus = "pending" | "in_progress" | "on_hold" | "done" | "dropped";

export interface SalesTicket {
  id: string;
  customerId: string;
  customerName: string;
  type: TicketType;
  priority: TicketPriority;
  sanctionedLoadMW: number;
  dueDate: string;
  assignedTo: string;
  status: TicketStatus;
  actionSummary?: string;
  resolutionNotes?: string;
  statusChangeReason?: string;
}

export interface InteractionNote {
  id: string;
  customerId: string;
  employeeId: string;
  employeeName: string;
  text: string;
  timestamp: string;
}

export interface AuditLogEntry {
  id: string;
  customerId: string;
  ticketId?: string;
  action: string;
  employeeId: string;
  employeeName: string;
  timestamp: string;
}

export const TICKET_TYPE_LABELS: Record<TicketType, string> = {
  contact_scheduled: "Contact Scheduled",
  demo_scheduled: "Demo Scheduled",
  follow_up_required: "Follow-up Required",
};

export const TICKET_STATUS_LABELS: Record<TicketStatus, string> = {
  pending: "Pending",
  in_progress: "In Progress",
  on_hold: "On Hold",
  done: "Done",
  dropped: "Dropped",
};

export function getPriorityFromLoad(mw: number): TicketPriority {
  if (mw >= 10) return "high";
  if (mw >= 5) return "medium";
  return "low";
}

const TICKETS_STORAGE_KEY = "sales_tickets";

function getStoredTickets(): SalesTicket[] | null {
  try {
    const raw = localStorage.getItem(TICKETS_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch { return null; }
}

function saveTickets(tickets: SalesTicket[]) {
  localStorage.setItem(TICKETS_STORAGE_KEY, JSON.stringify(tickets));
}

const DEFAULT_TICKETS: SalesTicket[] = [
  { id: "T001", customerId: "2", customerName: "Reliance Industries", type: "contact_scheduled", priority: "high", sanctionedLoadMW: 12, dueDate: "2025-02-14T10:00:00Z", assignedTo: "EMP-S01", status: "pending" },
  { id: "T002", customerId: "4", customerName: "JSW Steel Ltd", type: "demo_scheduled", priority: "high", sanctionedLoadMW: 15, dueDate: "2025-02-14T14:00:00Z", assignedTo: "EMP-S01", status: "pending" },
  { id: "T003", customerId: "9", customerName: "Vedanta Aluminium", type: "follow_up_required", priority: "high", sanctionedLoadMW: 25, dueDate: "2025-02-13T16:00:00Z", assignedTo: "EMP-S02", status: "pending" },
  { id: "T004", customerId: "16", customerName: "Jindal Stainless", type: "contact_scheduled", priority: "high", sanctionedLoadMW: 14, dueDate: "2025-02-15T09:00:00Z", assignedTo: "EMP-S01", status: "pending" },
  { id: "T005", customerId: "1", customerName: "Tata Steel Works", type: "demo_scheduled", priority: "medium", sanctionedLoadMW: 5, dueDate: "2025-02-14T11:30:00Z", assignedTo: "EMP-S02", status: "pending" },
  { id: "T006", customerId: "3", customerName: "Ambuja Cements", type: "follow_up_required", priority: "medium", sanctionedLoadMW: 8, dueDate: "2025-02-13T15:00:00Z", assignedTo: "EMP-S01", status: "pending" },
  { id: "T007", customerId: "8", customerName: "ACC Limited", type: "contact_scheduled", priority: "low", sanctionedLoadMW: 4, dueDate: "2025-02-16T10:00:00Z", assignedTo: "EMP-S02", status: "pending" },
  { id: "T008", customerId: "12", customerName: "Birla Corp", type: "demo_scheduled", priority: "low", sanctionedLoadMW: 3, dueDate: "2025-02-17T14:00:00Z", assignedTo: "EMP-S01", status: "pending" },
];

export function getTickets(): SalesTicket[] {
  return getStoredTickets() || DEFAULT_TICKETS;
}

export function updateTicket(ticketId: string, updates: Partial<SalesTicket>): SalesTicket[] {
  const tickets = getTickets();
  const updated = tickets.map(t => t.id === ticketId ? { ...t, ...updates } : t);
  saveTickets(updated);
  return updated;
}

// Keep MOCK_TICKETS for backward compat but use getTickets() for live state
export const MOCK_TICKETS = DEFAULT_TICKETS;

// Onboarding stage mapping — 8-stage business pipeline
export const ONBOARDING_STAGES = [
  { key: "customer_onboarding", label: "Customer Onboarding" },
  { key: "contact_scheduled", label: "Contact Scheduled" },
  { key: "demo_scheduled", label: "Demo Scheduled" },
  { key: "document_collection", label: "Document Collection" },
  { key: "document_review", label: "Document Review" },
  { key: "ready_for_installation", label: "Ready for Installation" },
  { key: "installed", label: "Installed" },
  { key: "active", label: "Active" },
] as const;

export type OnboardingStage = typeof ONBOARDING_STAGES[number]["key"];

// Sub-status for each pipeline step
export type StepSubStatus = "in_progress" | "on_hold" | "done" | "dropped";

export const STEP_SUB_STATUS_LABELS: Record<StepSubStatus, string> = {
  in_progress: "In Progress",
  on_hold: "On Hold",
  done: "Done",
  dropped: "Dropped",
};

// Map old statuses to new 8-stage pipeline
export function statusToOnboardingStage(status: string): OnboardingStage {
  switch (status) {
    case "submitted": return "customer_onboarding";
    case "contact_scheduled": return "contact_scheduled";
    case "demo_scheduled": return "demo_scheduled";
    case "under_processing": return "document_collection";
    case "document_review": return "document_review";
    case "ready_for_installation": return "ready_for_installation";
    case "installation": return "installed";
    case "active": return "active";
    default: return "customer_onboarding";
  }
}

// Check if "Dropped" sub-status is allowed for a given stage
export function isDroppedAllowed(stage: OnboardingStage): boolean {
  return stage !== "installed" && stage !== "active";
}

export function getOnboardingProgressPercent(status: string): number {
  const stage = statusToOnboardingStage(status);
  const idx = ONBOARDING_STAGES.findIndex(s => s.key === stage);
  return Math.round(((idx + 1) / ONBOARDING_STAGES.length) * 100);
}

// Interaction notes from localStorage
const NOTES_STORAGE_KEY = "sales_interaction_notes";

export function getInteractionNotes(customerId?: string): InteractionNote[] {
  try {
    const raw = localStorage.getItem(NOTES_STORAGE_KEY);
    const all: InteractionNote[] = raw ? JSON.parse(raw) : [];
    if (customerId) return all.filter(n => n.customerId === customerId).sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
    return all.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  } catch { return []; }
}

export function addInteractionNote(note: Omit<InteractionNote, "id" | "timestamp">): InteractionNote {
  const all = getInteractionNotes();
  const newNote: InteractionNote = {
    ...note,
    id: `N${Date.now()}`,
    timestamp: new Date().toISOString(),
  };
  all.push(newNote);
  localStorage.setItem(NOTES_STORAGE_KEY, JSON.stringify(all));
  return newNote;
}

// Audit log infrastructure
const AUDIT_STORAGE_KEY = "sales_audit_log_v2";

const SEED_AUDIT_ENTRIES: AuditLogEntry[] = [
  // Customer 1 - Tata Steel (Submitted)
  { id: "A007", customerId: "1", action: "Customer Onboarding initiated — Lead received from IEX portal", employeeId: "EMP-S02", employeeName: "Priya Sharma", timestamp: "2025-01-15T10:30:00Z" },
  { id: "A101", customerId: "1", action: "Contact Scheduled — Introductory call with plant manager confirmed", employeeId: "EMP-S02", employeeName: "Priya Sharma", timestamp: "2025-01-16T11:00:00Z" },
  { id: "A102", customerId: "1", action: "Document Collection — Requested GSTIN, electricity bills, and load sanction letter", employeeId: "EMP-S02", employeeName: "Priya Sharma", timestamp: "2025-01-17T14:30:00Z" },

  // Customer 2 - Reliance Industries (Contact Scheduled)
  { id: "A001", customerId: "2", action: "Customer Onboarding initiated — Lead assigned from state pool", employeeId: "EMP-S01", employeeName: "Rajesh Kumar", timestamp: "2025-01-18T09:00:00Z" },
  { id: "A002", customerId: "2", action: "Contact Scheduled — Site visit appointment confirmed for 22 Jan", employeeId: "EMP-S01", employeeName: "Rajesh Kumar", timestamp: "2025-01-20T14:15:00Z" },
  { id: "A010", customerId: "2", action: "Interaction Note: Customer requested detailed savings projection for 12 MW load", employeeId: "EMP-S01", employeeName: "Rajesh Kumar", timestamp: "2025-01-21T11:30:00Z" },
  { id: "A011", customerId: "2", action: "Demo Scheduled — Product demo with energy procurement head on 25 Jan", employeeId: "EMP-S01", employeeName: "Rajesh Kumar", timestamp: "2025-01-22T12:15:00Z" },

  // Customer 3 - Ambuja Cements (Under Processing)
  { id: "A201", customerId: "3", action: "Customer Onboarding initiated — Inbound enquiry via website", employeeId: "EMP-S01", employeeName: "Rajesh Kumar", timestamp: "2025-01-20T08:00:00Z" },
  { id: "A202", customerId: "3", action: "Contact Scheduled — Call completed, customer interested in OA", employeeId: "EMP-S01", employeeName: "Rajesh Kumar", timestamp: "2025-01-22T11:00:00Z" },
  { id: "A203", customerId: "3", action: "Document Collection — GSTIN verified (24AABCA0012H1ZP)", employeeId: "EMP-S01", employeeName: "Rajesh Kumar", timestamp: "2025-01-23T09:30:00Z" },
  { id: "A204", customerId: "3", action: "Document Collection — 12-month DISCOM bills uploaded and verified", employeeId: "EMP-S01", employeeName: "Rajesh Kumar", timestamp: "2025-01-24T15:00:00Z" },
  { id: "A205", customerId: "3", action: "Document Review — Sent to Ops for technical verification", employeeId: "EMP-S01", employeeName: "Rajesh Kumar", timestamp: "2025-01-25T16:30:00Z" },

  // Customer 4 - JSW Steel (Ready for Installation)
  { id: "A003", customerId: "4", action: "Customer Onboarding initiated — High-priority lead (15 MW)", employeeId: "EMP-S01", employeeName: "Rajesh Kumar", timestamp: "2025-01-22T07:30:00Z" },
  { id: "A301", customerId: "4", action: "Contact Scheduled — Site visit completed, load profile collected", employeeId: "EMP-S01", employeeName: "Rajesh Kumar", timestamp: "2025-01-24T10:00:00Z" },
  { id: "A302", customerId: "4", action: "Document Collection — All documents received and verified", employeeId: "EMP-S01", employeeName: "Rajesh Kumar", timestamp: "2025-01-26T14:00:00Z" },
  { id: "A303", customerId: "4", action: "Document Review — Technical review approved by Ops team", employeeId: "EMP-S02", employeeName: "Priya Sharma", timestamp: "2025-01-29T09:30:00Z" },
  { id: "A004", customerId: "4", action: "Ready for Installation — Meter installation slot confirmed", employeeId: "EMP-S01", employeeName: "Rajesh Kumar", timestamp: "2025-02-01T13:00:00Z" },

  // Customer 5 - Ultratech Cement (Installation)
  { id: "A401", customerId: "5", action: "Customer Onboarding initiated — Referral from existing client", employeeId: "EMP-S01", employeeName: "Rajesh Kumar", timestamp: "2025-02-01T09:00:00Z" },
  { id: "A402", customerId: "5", action: "Contact Scheduled — Factory visit scheduled with plant head", employeeId: "EMP-S01", employeeName: "Rajesh Kumar", timestamp: "2025-02-03T14:00:00Z" },
  { id: "A403", customerId: "5", action: "Document Collection — GSTIN and PAN verified", employeeId: "EMP-S01", employeeName: "Rajesh Kumar", timestamp: "2025-02-04T10:00:00Z" },
  { id: "A404", customerId: "5", action: "Document Review — Documents approved, forwarded for installation", employeeId: "EMP-S01", employeeName: "Rajesh Kumar", timestamp: "2025-02-07T11:30:00Z" },
  { id: "A405", customerId: "5", action: "Ready for Installation — Site preparation completed", employeeId: "EMP-S01", employeeName: "Rajesh Kumar", timestamp: "2025-02-08T11:30:00Z" },
  { id: "A406", customerId: "5", action: "Installed — Prolt meter installed at site, commissioning in progress", employeeId: "EMP-S01", employeeName: "Rajesh Kumar", timestamp: "2025-02-10T08:00:00Z" },

  // Customer 6 - Hindalco (Active)
  { id: "A501", customerId: "6", action: "Customer Onboarding initiated — Enterprise lead from business development", employeeId: "EMP-S02", employeeName: "Priya Sharma", timestamp: "2024-12-10T08:00:00Z" },
  { id: "A502", customerId: "6", action: "Contact Scheduled — Meeting with VP Operations completed", employeeId: "EMP-S02", employeeName: "Priya Sharma", timestamp: "2024-12-12T10:00:00Z" },
  { id: "A503", customerId: "6", action: "Document Collection — All regulatory documents submitted", employeeId: "EMP-S02", employeeName: "Priya Sharma", timestamp: "2024-12-15T09:00:00Z" },
  { id: "A504", customerId: "6", action: "Document Review — Approved with minor corrections", employeeId: "EMP-S02", employeeName: "Priya Sharma", timestamp: "2024-12-18T14:00:00Z" },
  { id: "A505", customerId: "6", action: "Ready for Installation — NOC received from DVVNL", employeeId: "EMP-S02", employeeName: "Priya Sharma", timestamp: "2024-12-20T14:00:00Z" },
  { id: "A506", customerId: "6", action: "Installed — Meter commissioned and data flowing", employeeId: "EMP-S02", employeeName: "Priya Sharma", timestamp: "2024-12-25T08:00:00Z" },
  { id: "A005", customerId: "6", action: "Active — Customer fully onboarded and billing started", employeeId: "EMP-S02", employeeName: "Priya Sharma", timestamp: "2025-01-05T10:00:00Z" },

  // Customer 7 - Grasim (Submitted)
  { id: "A601", customerId: "7", action: "Customer Onboarding initiated — New lead from MPMKVVCL region", employeeId: "EMP-S02", employeeName: "Priya Sharma", timestamp: "2025-02-05T11:00:00Z" },

  // Customer 8 - ACC Limited (Contact Scheduled)
  { id: "A701", customerId: "8", action: "Customer Onboarding initiated — Lead from industry expo", employeeId: "EMP-S01", employeeName: "Rajesh Kumar", timestamp: "2025-02-08T09:30:00Z" },
  { id: "A702", customerId: "8", action: "Contact Scheduled — Initial call completed, customer evaluating options", employeeId: "EMP-S01", employeeName: "Rajesh Kumar", timestamp: "2025-02-10T15:00:00Z" },

  // Customer 9 - Vedanta (Under Processing)
  { id: "A801", customerId: "9", action: "Customer Onboarding initiated — High-value lead (25 MW)", employeeId: "EMP-S02", employeeName: "Priya Sharma", timestamp: "2025-01-28T08:00:00Z" },
  { id: "A802", customerId: "9", action: "Contact Scheduled — Multi-round discussions with energy team", employeeId: "EMP-S02", employeeName: "Priya Sharma", timestamp: "2025-01-30T12:00:00Z" },
  { id: "A803", customerId: "9", action: "Document Collection — Partial documents received, follow-up sent", employeeId: "EMP-S02", employeeName: "Priya Sharma", timestamp: "2025-02-02T10:00:00Z" },
  { id: "A006", customerId: "9", ticketId: "T003", action: "Ticket raised: Follow-up Required — Pending OA settlement bills", employeeId: "EMP-S02", employeeName: "Priya Sharma", timestamp: "2025-02-10T09:00:00Z" },

  // Customer 10 - Dalmia Bharat (Active)
  { id: "A901", customerId: "10", action: "Customer Onboarding initiated — Direct enquiry from CMD office", employeeId: "EMP-S01", employeeName: "Rajesh Kumar", timestamp: "2024-11-15T09:00:00Z" },
  { id: "A902", customerId: "10", action: "Contact Scheduled — Plant visit completed at Ariyalur", employeeId: "EMP-S01", employeeName: "Rajesh Kumar", timestamp: "2024-11-17T14:00:00Z" },
  { id: "A903", customerId: "10", action: "Document Collection — All documents verified within 48 hrs", employeeId: "EMP-S01", employeeName: "Rajesh Kumar", timestamp: "2024-11-20T10:00:00Z" },
  { id: "A904", customerId: "10", action: "Document Review — Fast-tracked approval due to clean documentation", employeeId: "EMP-S01", employeeName: "Rajesh Kumar", timestamp: "2024-11-23T11:00:00Z" },
  { id: "A905", customerId: "10", action: "Ready for Installation — TANGEDCO NOC obtained", employeeId: "EMP-S01", employeeName: "Rajesh Kumar", timestamp: "2024-11-25T11:00:00Z" },
  { id: "A906", customerId: "10", action: "Installed — Meter installed and tested", employeeId: "EMP-S01", employeeName: "Rajesh Kumar", timestamp: "2024-12-01T08:00:00Z" },
  { id: "A907", customerId: "10", action: "Active — Customer onboarded successfully, first invoice generated", employeeId: "EMP-S01", employeeName: "Rajesh Kumar", timestamp: "2024-12-10T10:00:00Z" },

  // Customer 11 - Shree Cement (Ready for Installation)
  { id: "A1001", customerId: "11", action: "Customer Onboarding initiated — Lead from Rajasthan pool", employeeId: "EMP-S02", employeeName: "Priya Sharma", timestamp: "2025-02-10T09:00:00Z" },
  { id: "A1002", customerId: "11", action: "Contact Scheduled — Site assessment call completed", employeeId: "EMP-S02", employeeName: "Priya Sharma", timestamp: "2025-02-12T11:00:00Z" },
  { id: "A1003", customerId: "11", action: "Document Collection — Bills and load sanction letter received", employeeId: "EMP-S02", employeeName: "Priya Sharma", timestamp: "2025-02-14T14:00:00Z" },
  { id: "A1004", customerId: "11", action: "Ready for Installation — Approved and installation slot booked", employeeId: "EMP-S02", employeeName: "Priya Sharma", timestamp: "2025-02-18T10:00:00Z" },

  // Customer 12 - Birla Corp (Submitted)
  { id: "A1101", customerId: "12", action: "Customer Onboarding initiated — Cold outreach via sales campaign", employeeId: "EMP-S01", employeeName: "Rajesh Kumar", timestamp: "2025-02-12T08:30:00Z" },

  // Customer 13 - India Cements (Installation)
  { id: "A1201", customerId: "13", action: "Customer Onboarding initiated — Referred by Dalmia Bharat", employeeId: "EMP-S02", employeeName: "Priya Sharma", timestamp: "2025-01-25T09:00:00Z" },
  { id: "A1202", customerId: "13", action: "Contact Scheduled — Meeting with procurement head completed", employeeId: "EMP-S02", employeeName: "Priya Sharma", timestamp: "2025-01-27T13:00:00Z" },
  { id: "A1203", customerId: "13", action: "Document Collection — GSTIN verified, bills uploaded", employeeId: "EMP-S02", employeeName: "Priya Sharma", timestamp: "2025-01-30T10:00:00Z" },
  { id: "A1204", customerId: "13", action: "Document Review — Approved by ops after correction round", employeeId: "EMP-S02", employeeName: "Priya Sharma", timestamp: "2025-02-02T14:00:00Z" },
  { id: "A1205", customerId: "13", action: "Ready for Installation — Site prep confirmed by field team", employeeId: "EMP-S02", employeeName: "Priya Sharma", timestamp: "2025-02-03T14:00:00Z" },
  { id: "A1206", customerId: "13", action: "Installed — Meter installed, awaiting commissioning sign-off", employeeId: "EMP-S02", employeeName: "Priya Sharma", timestamp: "2025-02-06T08:00:00Z" },

  // Customer 14 - SAIL Bokaro (Active)
  { id: "A1301", customerId: "14", action: "Customer Onboarding initiated — Government enterprise lead", employeeId: "EMP-S01", employeeName: "Rajesh Kumar", timestamp: "2024-10-01T08:00:00Z" },
  { id: "A1302", customerId: "14", action: "Contact Scheduled — Multi-stakeholder meeting at SAIL HQ", employeeId: "EMP-S01", employeeName: "Rajesh Kumar", timestamp: "2024-10-03T10:00:00Z" },
  { id: "A1303", customerId: "14", action: "Document Collection — Extensive documentation for 30 MW load", employeeId: "EMP-S01", employeeName: "Rajesh Kumar", timestamp: "2024-10-07T09:00:00Z" },
  { id: "A1304", customerId: "14", action: "Document Review — Approved after 2 revision rounds", employeeId: "EMP-S01", employeeName: "Rajesh Kumar", timestamp: "2024-10-12T14:00:00Z" },
  { id: "A1305", customerId: "14", action: "Ready for Installation — Multiple meter points identified", employeeId: "EMP-S01", employeeName: "Rajesh Kumar", timestamp: "2024-10-15T14:00:00Z" },
  { id: "A1306", customerId: "14", action: "Installed — All meters commissioned across 3 substations", employeeId: "EMP-S01", employeeName: "Rajesh Kumar", timestamp: "2024-10-20T08:00:00Z" },
  { id: "A008", customerId: "14", action: "Active — Largest onboarded customer, billing live across all meters", employeeId: "EMP-S01", employeeName: "Rajesh Kumar", timestamp: "2024-11-01T10:00:00Z" },

  // Customer 15 - Essar Steel (Under Processing)
  { id: "A1401", customerId: "15", action: "Customer Onboarding initiated — Lead from Gujarat DISCOM zone", employeeId: "EMP-S01", employeeName: "Rajesh Kumar", timestamp: "2025-02-03T09:00:00Z" },
  { id: "A1402", customerId: "15", action: "Contact Scheduled — Technical discussion with energy manager", employeeId: "EMP-S01", employeeName: "Rajesh Kumar", timestamp: "2025-02-05T11:30:00Z" },
  { id: "A1403", customerId: "15", action: "Document Collection — Pending OA settlement bills from trader", employeeId: "EMP-S01", employeeName: "Rajesh Kumar", timestamp: "2025-02-08T10:00:00Z" },

  // Customer 16 - Jindal Stainless (Contact Scheduled)
  { id: "A1501", customerId: "16", action: "Customer Onboarding initiated — Haryana industrial zone lead", employeeId: "EMP-S02", employeeName: "Priya Sharma", timestamp: "2025-02-06T08:00:00Z" },
  { id: "A1502", customerId: "16", action: "Contact Scheduled — Factory visit planned for next week", employeeId: "EMP-S02", employeeName: "Priya Sharma", timestamp: "2025-02-09T14:00:00Z" },

  // Ticket-based customers (from salesRBACData MOCK_TICKETS)
  // TKT-001 - Shree Cement Ltd (Document Collection)
  { id: "AT-001a", customerId: "TKT-001", action: "Customer Onboarding initiated — Lead from UP industrial zone", employeeId: "CRM-001", employeeName: "Nidhi Sharma", timestamp: "2025-02-20T10:00:00Z" },
  { id: "AT-001b", customerId: "TKT-001", action: "Contact Scheduled — Initial call completed, customer interested", employeeId: "CRM-001", employeeName: "Nidhi Sharma", timestamp: "2025-02-21T14:00:00Z" },
  { id: "AT-001c", customerId: "TKT-001", action: "Document Collection — Customer agreed to share DISCOM bills", employeeId: "CRM-001", employeeName: "Nidhi Sharma", timestamp: "2025-02-22T09:30:00Z" },
  { id: "AT-001d", customerId: "TKT-001", action: "Received 6 of 12 monthly DISCOM bills. Reminded via WhatsApp", employeeId: "CRM-001", employeeName: "Nidhi Sharma", timestamp: "2025-02-24T16:00:00Z" },

  // TKT-002 - Bharat Forge Industries (Document Review)
  { id: "AT-002a", customerId: "TKT-002", action: "Customer Onboarding initiated — Referral from existing customer", employeeId: "CRM-002", employeeName: "Rahul Verma", timestamp: "2025-02-17T09:00:00Z" },
  { id: "AT-002b", customerId: "TKT-002", action: "Contact Scheduled — Site visit completed at Pune facility", employeeId: "CRM-002", employeeName: "Rahul Verma", timestamp: "2025-02-18T11:00:00Z" },
  { id: "AT-002c", customerId: "TKT-002", action: "Demo Scheduled — Product demo for energy procurement team", employeeId: "CRM-002", employeeName: "Rahul Verma", timestamp: "2025-02-19T14:00:00Z" },
  { id: "AT-002d", customerId: "TKT-002", action: "Document Collection — All 12 bills and load sanction received", employeeId: "CRM-002", employeeName: "Rahul Verma", timestamp: "2025-02-20T10:00:00Z" },
  { id: "AT-002e", customerId: "TKT-002", action: "Document Review — Forwarded to ops for verification", employeeId: "CRM-002", employeeName: "Rahul Verma", timestamp: "2025-02-21T09:00:00Z" },

  // TKT-003 - Tata Steel Processing (Ready for Installation)
  { id: "AT-003a", customerId: "TKT-003", action: "Customer Onboarding initiated — Enterprise lead from North region", employeeId: "CRM-001", employeeName: "Nidhi Sharma", timestamp: "2025-02-13T08:00:00Z" },
  { id: "AT-003b", customerId: "TKT-003", action: "Contact Scheduled — Multi-stakeholder call with plant head", employeeId: "CRM-001", employeeName: "Nidhi Sharma", timestamp: "2025-02-14T10:00:00Z" },
  { id: "AT-003c", customerId: "TKT-003", action: "Demo Scheduled — On-site demo at manufacturing unit", employeeId: "CRM-001", employeeName: "Nidhi Sharma", timestamp: "2025-02-15T11:00:00Z" },
  { id: "AT-003d", customerId: "TKT-003", action: "Document Collection — Complete documentation received", employeeId: "CRM-001", employeeName: "Nidhi Sharma", timestamp: "2025-02-17T14:00:00Z" },
  { id: "AT-003e", customerId: "TKT-003", action: "Document Review — Approved by ops, no corrections needed", employeeId: "CRM-001", employeeName: "Nidhi Sharma", timestamp: "2025-02-19T09:00:00Z" },
  { id: "AT-003f", customerId: "TKT-003", action: "Ready for Installation — Site survey scheduled with field team", employeeId: "CRM-001", employeeName: "Nidhi Sharma", timestamp: "2025-02-20T13:00:00Z" },

  // TKT-004 - Hindalco Aluminium (Customer Onboarding)
  { id: "AT-004a", customerId: "TKT-004", action: "Customer Onboarding initiated — High-value lead from Rajasthan", employeeId: "CRM-003", employeeName: "Sneha Gupta", timestamp: "2025-02-24T09:00:00Z" },

  // TKT-005 - Reliance Jio Infra (Installed)
  { id: "AT-005a", customerId: "TKT-005", action: "Customer Onboarding initiated — Corporate partnership lead", employeeId: "CRM-004", employeeName: "Vikram Joshi", timestamp: "2025-02-10T08:00:00Z" },
  { id: "AT-005b", customerId: "TKT-005", action: "Contact Scheduled — Meeting with VP Infrastructure", employeeId: "CRM-004", employeeName: "Vikram Joshi", timestamp: "2025-02-11T10:00:00Z" },
  { id: "AT-005c", customerId: "TKT-005", action: "Document Collection — Bulk documentation for multi-site setup", employeeId: "CRM-004", employeeName: "Vikram Joshi", timestamp: "2025-02-14T09:00:00Z" },
  { id: "AT-005d", customerId: "TKT-005", action: "Document Review — Approved after 1 revision round", employeeId: "CRM-004", employeeName: "Vikram Joshi", timestamp: "2025-02-16T14:00:00Z" },
  { id: "AT-005e", customerId: "TKT-005", action: "Ready for Installation — Installation specs confirmed, 33kV supply", employeeId: "CRM-004", employeeName: "Vikram Joshi", timestamp: "2025-02-18T11:00:00Z" },
  { id: "AT-005f", customerId: "TKT-005", action: "Installed — Meter installed and commissioned successfully", employeeId: "CRM-004", employeeName: "Vikram Joshi", timestamp: "2025-02-21T08:00:00Z" },

  // TKT-006 - Adani Power (Document Collection - Escalated)
  { id: "AT-006a", customerId: "TKT-006", action: "Customer Onboarding initiated — Gujarat industrial corridor lead", employeeId: "CRM-005", employeeName: "Karan Mehta", timestamp: "2025-02-22T09:00:00Z" },
  { id: "AT-006b", customerId: "TKT-006", action: "Contact Scheduled — Initial discussion with procurement", employeeId: "CRM-005", employeeName: "Karan Mehta", timestamp: "2025-02-23T11:00:00Z" },
  { id: "AT-006c", customerId: "TKT-006", action: "Document Collection — Pending bills from customer, escalated due to delay", employeeId: "CRM-005", employeeName: "Karan Mehta", timestamp: "2025-02-23T16:00:00Z" },

  // TKT-007 - Ultratech Cement West (Contact Scheduled)
  { id: "AT-007a", customerId: "TKT-007", action: "Customer Onboarding initiated — Lead from Maharashtra zone", employeeId: "CRM-004", employeeName: "Vikram Joshi", timestamp: "2025-02-22T08:00:00Z" },
  { id: "AT-007b", customerId: "TKT-007", action: "Contact Scheduled — Factory visit planned for assessment", employeeId: "CRM-004", employeeName: "Vikram Joshi", timestamp: "2025-02-23T10:00:00Z" },

  // TKT-008 - Vedanta Mining (Demo Scheduled)
  { id: "AT-008a", customerId: "TKT-008", action: "Customer Onboarding initiated — Mining sector lead from Rajasthan", employeeId: "CRM-003", employeeName: "Sneha Gupta", timestamp: "2025-02-19T09:00:00Z" },
  { id: "AT-008b", customerId: "TKT-008", action: "Contact Scheduled — Initial assessment call completed", employeeId: "CRM-003", employeeName: "Sneha Gupta", timestamp: "2025-02-20T14:00:00Z" },
  { id: "AT-008c", customerId: "TKT-008", action: "Demo Scheduled — Product walkthrough with energy manager", employeeId: "CRM-003", employeeName: "Sneha Gupta", timestamp: "2025-02-21T10:00:00Z" },

  // TKT-009 - Cipla Pharma (Active)
  { id: "AT-009a", customerId: "TKT-009", action: "Customer Onboarding initiated — Pharma sector expansion", employeeId: "CRM-004", employeeName: "Vikram Joshi", timestamp: "2025-01-15T09:00:00Z" },
  { id: "AT-009b", customerId: "TKT-009", action: "Contact Scheduled — Meeting with facility manager", employeeId: "CRM-004", employeeName: "Vikram Joshi", timestamp: "2025-01-17T11:00:00Z" },
  { id: "AT-009c", customerId: "TKT-009", action: "Document Collection — All compliance docs received", employeeId: "CRM-004", employeeName: "Vikram Joshi", timestamp: "2025-01-20T10:00:00Z" },
  { id: "AT-009d", customerId: "TKT-009", action: "Document Review — Verified and approved", employeeId: "CRM-004", employeeName: "Vikram Joshi", timestamp: "2025-01-22T14:00:00Z" },
  { id: "AT-009e", customerId: "TKT-009", action: "Ready for Installation — Meter specs finalized", employeeId: "CRM-004", employeeName: "Vikram Joshi", timestamp: "2025-01-25T09:00:00Z" },
  { id: "AT-009f", customerId: "TKT-009", action: "Installed — Smart meter installed at Goa plant", employeeId: "CRM-004", employeeName: "Vikram Joshi", timestamp: "2025-01-28T08:00:00Z" },
  { id: "AT-009g", customerId: "TKT-009", action: "Active — Billing live, first trade executed", employeeId: "CRM-004", employeeName: "Vikram Joshi", timestamp: "2025-02-01T10:00:00Z" },

  // TKT-010 - JSW Energy (Document Review - Parked)
  { id: "AT-010a", customerId: "TKT-010", action: "Customer Onboarding initiated — Karnataka industrial cluster", employeeId: "CRM-006", employeeName: "Anita Desai", timestamp: "2025-02-12T09:00:00Z" },
  { id: "AT-010b", customerId: "TKT-010", action: "Contact Scheduled — Technical review with plant engineer", employeeId: "CRM-006", employeeName: "Anita Desai", timestamp: "2025-02-13T11:00:00Z" },
  { id: "AT-010c", customerId: "TKT-010", action: "Document Collection — Partial docs received, awaiting tariff card", employeeId: "CRM-006", employeeName: "Anita Desai", timestamp: "2025-02-15T14:00:00Z" },
  { id: "AT-010d", customerId: "TKT-010", action: "Document Review — Parked due to missing voltage level certificate", employeeId: "CRM-006", employeeName: "Anita Desai", timestamp: "2025-02-17T10:00:00Z" },
];

export function getAuditLog(customerId?: string): AuditLogEntry[] {
  try {
    const raw = localStorage.getItem(AUDIT_STORAGE_KEY);
    let all: AuditLogEntry[] = raw ? JSON.parse(raw) : SEED_AUDIT_ENTRIES;
    if (!raw) {
      localStorage.setItem(AUDIT_STORAGE_KEY, JSON.stringify(SEED_AUDIT_ENTRIES));
    }
    if (customerId) {
      all = all.filter(e => e.customerId === customerId);
    }
    return all.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  } catch { return []; }
}

export function addAuditEntry(entry: Omit<AuditLogEntry, "id" | "timestamp">): AuditLogEntry {
  const all = getAuditLog();
  const newEntry: AuditLogEntry = {
    ...entry,
    id: `A${Date.now()}`,
    timestamp: new Date().toISOString(),
  };
  all.push(newEntry);
  localStorage.setItem(AUDIT_STORAGE_KEY, JSON.stringify(all));
  return newEntry;
}

// Management insights mock data
export const MOCK_SALES_EMPLOYEES = [
  { id: "EMP-S01", name: "Rajesh Kumar", totalLoadOnboarded: 62, customersOnboarded: 5 },
  { id: "EMP-S02", name: "Priya Sharma", totalLoadOnboarded: 45, customersOnboarded: 4 },
  { id: "EMP-S03", name: "Amit Verma", totalLoadOnboarded: 38, customersOnboarded: 3 },
  { id: "EMP-S04", name: "Sneha Patel", totalLoadOnboarded: 29, customersOnboarded: 3 },
  { id: "EMP-S05", name: "Vikram Singh", totalLoadOnboarded: 18, customersOnboarded: 2 },
];

export const ONBOARDING_VELOCITY_DATA = [
  { stage: "Customer Onboarding", avgDays: 1.2 },
  { stage: "Contact Scheduled", avgDays: 1.8 },
  { stage: "Demo Scheduled", avgDays: 2.5 },
  { stage: "Document Collection", avgDays: 3.5 },
  { stage: "Document Review", avgDays: 2.8 },
  { stage: "Ready for Install", avgDays: 1.5 },
  { stage: "Installed", avgDays: 2.2 },
  { stage: "Active", avgDays: 0.5 },
];

// Portfolio Trading & Volume Analytics mock data
export interface PortfolioTradeEntry {
  customerId: string;
  customerName: string;
  dailyVolumeMWh: number;
  todayTradedMWh: number;
  monthlyVolumeMWh: number;
  totalSavingsLakh: number;
  marketType: string;
  status: string;
  region: string;
  state: string;
  discom: string;
  assigneeName: string;
}

export const MOCK_PORTFOLIO_TRADES: PortfolioTradeEntry[] = [
  { customerId: "6", customerName: "Hindalco Industries", dailyVolumeMWh: 480, todayTradedMWh: 312, monthlyVolumeMWh: 14400, totalSavingsLakh: 82.5, marketType: "DAM", status: "active", region: "North", state: "Uttar Pradesh", discom: "DVVNL", assigneeName: "Nidhi Sharma" },
  { customerId: "14", customerName: "SAIL Bokaro", dailyVolumeMWh: 720, todayTradedMWh: 485, monthlyVolumeMWh: 21600, totalSavingsLakh: 126.3, marketType: "DAM", status: "active", region: "East", state: "West Bengal", discom: "WBSEDCL", assigneeName: "Suresh Das" },
  { customerId: "10", customerName: "Dalmia Bharat", dailyVolumeMWh: 168, todayTradedMWh: 95, monthlyVolumeMWh: 5040, totalSavingsLakh: 28.7, marketType: "TAM", status: "active", region: "North", state: "Uttar Pradesh", discom: "PVVNL", assigneeName: "Rahul Verma" },
  { customerId: "5", customerName: "Ultratech Cement", dailyVolumeMWh: 240, todayTradedMWh: 0, monthlyVolumeMWh: 7200, totalSavingsLakh: 41.2, marketType: "DAM", status: "installation", region: "West", state: "Maharashtra", discom: "MSEDCL", assigneeName: "Vikram Joshi" },
  { customerId: "13", customerName: "India Cements", dailyVolumeMWh: 264, todayTradedMWh: 0, monthlyVolumeMWh: 7920, totalSavingsLakh: 45.6, marketType: "RTM", status: "installation", region: "South", state: "Tamil Nadu", discom: "TANGEDCO", assigneeName: "Arun Kumar" },
  { customerId: "2", customerName: "Reliance Industries", dailyVolumeMWh: 0, todayTradedMWh: 0, monthlyVolumeMWh: 0, totalSavingsLakh: 0, marketType: "—", status: "contact_scheduled", region: "West", state: "Gujarat", discom: "UGVCL", assigneeName: "Priya Patel" },
  { customerId: "4", customerName: "JSW Steel Ltd", dailyVolumeMWh: 0, todayTradedMWh: 0, monthlyVolumeMWh: 0, totalSavingsLakh: 0, marketType: "—", status: "ready_for_installation", region: "West", state: "Maharashtra", discom: "MSEDCL", assigneeName: "Vikram Joshi" },
  { customerId: "9", customerName: "Vedanta Aluminium", dailyVolumeMWh: 0, todayTradedMWh: 0, monthlyVolumeMWh: 0, totalSavingsLakh: 0, marketType: "—", status: "under_processing", region: "East", state: "Odisha", discom: "CESU", assigneeName: "Suresh Das" },
  { customerId: "1", customerName: "Tata Steel Works", dailyVolumeMWh: 0, todayTradedMWh: 0, monthlyVolumeMWh: 0, totalSavingsLakh: 0, marketType: "—", status: "submitted", region: "East", state: "Jharkhand", discom: "JBVNL", assigneeName: "Suresh Das" },
  { customerId: "3", customerName: "Ambuja Cements", dailyVolumeMWh: 0, todayTradedMWh: 0, monthlyVolumeMWh: 0, totalSavingsLakh: 0, marketType: "—", status: "under_processing", region: "North", state: "Rajasthan", discom: "JVVNL", assigneeName: "Sneha Gupta" },
];

// Today's trades mock data
export interface TodayTrade {
  id: string;
  customerId: string;
  customerName: string;
  tradeVolumeMWh: number;
  savingsLakh: number;
  marketType: string;
  timestamp: string;
}

export const MOCK_TODAY_TRADES: TodayTrade[] = [
  { id: "TR001", customerId: "14", customerName: "SAIL Bokaro", tradeVolumeMWh: 180, savingsLakh: 10.5, marketType: "DAM", timestamp: new Date().toISOString().replace(/T.*/, "T06:00:00Z") },
  { id: "TR002", customerId: "14", customerName: "SAIL Bokaro", tradeVolumeMWh: 155, savingsLakh: 9.2, marketType: "DAM", timestamp: new Date().toISOString().replace(/T.*/, "T10:00:00Z") },
  { id: "TR003", customerId: "14", customerName: "SAIL Bokaro", tradeVolumeMWh: 150, savingsLakh: 8.8, marketType: "RTM", timestamp: new Date().toISOString().replace(/T.*/, "T14:00:00Z") },
  { id: "TR004", customerId: "6", customerName: "Hindalco Industries", tradeVolumeMWh: 120, savingsLakh: 7.1, marketType: "DAM", timestamp: new Date().toISOString().replace(/T.*/, "T06:00:00Z") },
  { id: "TR005", customerId: "6", customerName: "Hindalco Industries", tradeVolumeMWh: 108, savingsLakh: 6.4, marketType: "DAM", timestamp: new Date().toISOString().replace(/T.*/, "T10:00:00Z") },
  { id: "TR006", customerId: "6", customerName: "Hindalco Industries", tradeVolumeMWh: 84, savingsLakh: 5.0, marketType: "RTM", timestamp: new Date().toISOString().replace(/T.*/, "T14:30:00Z") },
  { id: "TR007", customerId: "10", customerName: "Dalmia Bharat", tradeVolumeMWh: 55, savingsLakh: 3.2, marketType: "TAM", timestamp: new Date().toISOString().replace(/T.*/, "T08:00:00Z") },
  { id: "TR008", customerId: "10", customerName: "Dalmia Bharat", tradeVolumeMWh: 40, savingsLakh: 2.3, marketType: "TAM", timestamp: new Date().toISOString().replace(/T.*/, "T12:00:00Z") },
];

// Engagement mock data
export const ENGAGEMENT_METRICS = {
  dau: 12,
  mau: 38,
  totalCustomers: 50,
  energyTradedTodayMWh: 892,
  activeCustomersToday: 12,
};

// Dropped/On-Hold reasons for RCA
export interface DroppedReason {
  reason: string;
  count: number;
  category: string;
}

export const MOCK_DROPPED_REASONS: DroppedReason[] = [
  { reason: "Pricing Too High", count: 8, category: "Pricing" },
  { reason: "Competitor Selection", count: 5, category: "Competition" },
  { reason: "Technical Infrastructure Gap", count: 4, category: "Technical" },
  { reason: "Lack of Budget", count: 3, category: "Budget" },
  { reason: "Regulatory Delays", count: 2, category: "Regulatory" },
  { reason: "Internal Restructuring", count: 2, category: "Internal" },
  { reason: "Other", count: 3, category: "Other" },
];

// ========== Lead Management System ==========

export type LeadStatus = 'unassigned' | 'claimed' | 'contact_initiated' | 'awaiting_documents' | 'data_verified' | 'proposal_ready';

export const LEAD_STATUS_LABELS: Record<LeadStatus, string> = {
  unassigned: "Unassigned",
  claimed: "Claimed",
  contact_initiated: "Contact Initiated",
  awaiting_documents: "Awaiting Documents",
  data_verified: "Data Verified",
  proposal_ready: "Proposal Ready",
};

export interface LeadChecklist {
  billsUploaded: boolean;
  oaReportsUploaded: boolean;
  meterLat: string;
  meterLong: string;
  connectionType: string;
  industryCategory: string;
}

export interface SalesLead {
  id: string;
  companyName: string;
  region: string;
  sanctionedLoadMW: number;
  requestType: 'expert_consultation' | 'forensic_audit';
  contactEmail: string;
  contactPhone: string;
  submittedAt: string;
  status: LeadStatus;
  claimedBy: string | null;
  claimedAt: string | null;
  lastStatusChangeAt: string;
  checklist: LeadChecklist;
}

const DEFAULT_CHECKLIST: LeadChecklist = {
  billsUploaded: false,
  oaReportsUploaded: false,
  meterLat: "",
  meterLong: "",
  connectionType: "",
  industryCategory: "",
};

const MOCK_UNASSIGNED_LEADS: SalesLead[] = [
  { id: "L001", companyName: "Shree Cement Ltd", region: "Rajasthan", sanctionedLoadMW: 18, requestType: "forensic_audit", contactEmail: "ops@shreecement.com", contactPhone: "+91 98765 43210", submittedAt: new Date(Date.now() - 2 * 3600000).toISOString(), status: "unassigned", claimedBy: null, claimedAt: null, lastStatusChangeAt: new Date(Date.now() - 2 * 3600000).toISOString(), checklist: { ...DEFAULT_CHECKLIST } },
  { id: "L002", companyName: "Bajaj Auto", region: "Maharashtra", sanctionedLoadMW: 12, requestType: "expert_consultation", contactEmail: "energy@bajaj.com", contactPhone: "+91 98765 12345", submittedAt: new Date(Date.now() - 5 * 3600000).toISOString(), status: "unassigned", claimedBy: null, claimedAt: null, lastStatusChangeAt: new Date(Date.now() - 5 * 3600000).toISOString(), checklist: { ...DEFAULT_CHECKLIST } },
  { id: "L003", companyName: "Grasim Industries", region: "Madhya Pradesh", sanctionedLoadMW: 22, requestType: "forensic_audit", contactEmail: "power@grasim.com", contactPhone: "+91 99887 65432", submittedAt: new Date(Date.now() - 8 * 3600000).toISOString(), status: "unassigned", claimedBy: null, claimedAt: null, lastStatusChangeAt: new Date(Date.now() - 8 * 3600000).toISOString(), checklist: { ...DEFAULT_CHECKLIST } },
  { id: "L004", companyName: "Havells India", region: "Uttar Pradesh", sanctionedLoadMW: 6, requestType: "expert_consultation", contactEmail: "plant@havells.com", contactPhone: "+91 97654 32100", submittedAt: new Date(Date.now() - 12 * 3600000).toISOString(), status: "unassigned", claimedBy: null, claimedAt: null, lastStatusChangeAt: new Date(Date.now() - 12 * 3600000).toISOString(), checklist: { ...DEFAULT_CHECKLIST } },
  { id: "L005", companyName: "Mahindra & Mahindra", region: "Tamil Nadu", sanctionedLoadMW: 9, requestType: "forensic_audit", contactEmail: "ops@mahindra.com", contactPhone: "+91 98765 00001", submittedAt: new Date(Date.now() - 24 * 3600000).toISOString(), status: "unassigned", claimedBy: null, claimedAt: null, lastStatusChangeAt: new Date(Date.now() - 24 * 3600000).toISOString(), checklist: { ...DEFAULT_CHECKLIST } },
  { id: "L006", companyName: "Asian Paints", region: "Gujarat", sanctionedLoadMW: 4, requestType: "expert_consultation", contactEmail: "factory@asianpaints.com", contactPhone: "+91 91234 56789", submittedAt: new Date(Date.now() - 36 * 3600000).toISOString(), status: "unassigned", claimedBy: null, claimedAt: null, lastStatusChangeAt: new Date(Date.now() - 36 * 3600000).toISOString(), checklist: { ...DEFAULT_CHECKLIST } },
];

const LEADS_STORAGE_KEY = "sales_leads";

function getStoredLeads(): SalesLead[] | null {
  try {
    const raw = localStorage.getItem(LEADS_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch { return null; }
}

function saveLeads(leads: SalesLead[]) {
  localStorage.setItem(LEADS_STORAGE_KEY, JSON.stringify(leads));
}

export function getLeads(): SalesLead[] {
  return getStoredLeads() || MOCK_UNASSIGNED_LEADS;
}

export function claimLead(leadId: string, employeeId: string): SalesLead[] {
  const leads = getLeads();
  const now = new Date().toISOString();
  const updated = leads.map(l => l.id === leadId ? { ...l, status: 'claimed' as LeadStatus, claimedBy: employeeId, claimedAt: now, lastStatusChangeAt: now } : l);
  saveLeads(updated);
  syncLeadStatusToCustomer(leadId, 'claimed');
  return updated;
}

export function updateLeadStatus(leadId: string, status: LeadStatus): SalesLead[] {
  const leads = getLeads();
  const now = new Date().toISOString();
  const updated = leads.map(l => l.id === leadId ? { ...l, status, lastStatusChangeAt: now } : l);
  saveLeads(updated);
  syncLeadStatusToCustomer(leadId, status);
  return updated;
}

export function updateLeadChecklist(leadId: string, checklist: Partial<LeadChecklist>): SalesLead[] {
  const leads = getLeads();
  const updated = leads.map(l => l.id === leadId ? { ...l, checklist: { ...l.checklist, ...checklist } } : l);
  saveLeads(updated);
  return updated;
}

export function getLeadById(leadId: string): SalesLead | undefined {
  return getLeads().find(l => l.id === leadId);
}

// Status sync: map lead statuses to customer-facing ApplicationTracker statuses
export const LEAD_STATUS_TO_CUSTOMER_STATUS: Record<LeadStatus, string> = {
  unassigned: "submitted",
  claimed: "submitted",
  contact_initiated: "contact_scheduled",
  awaiting_documents: "under_processing",
  data_verified: "ready_for_installation",
  proposal_ready: "installation",
};

function syncLeadStatusToCustomer(leadId: string, leadStatus: LeadStatus) {
  const customerStatus = LEAD_STATUS_TO_CUSTOMER_STATUS[leadStatus];
  const syncData = JSON.parse(localStorage.getItem('lead_customer_status_sync') || '{}');
  syncData[leadId] = { customerStatus, updatedAt: new Date().toISOString() };
  localStorage.setItem('lead_customer_status_sync', JSON.stringify(syncData));
}

// Nudge logic
export interface NudgeAlert {
  leadId: string;
  companyName: string;
  type: 'claimed_too_long' | 'awaiting_docs_too_long';
  message: string;
  hoursElapsed: number;
}

export function getLeadsNeedingNudge(): NudgeAlert[] {
  const leads = getLeads();
  const now = Date.now();
  const nudges: NudgeAlert[] = [];

  for (const lead of leads) {
    const elapsed = (now - new Date(lead.lastStatusChangeAt).getTime()) / 3600000;
    if (lead.status === 'claimed' && elapsed > 2) {
      nudges.push({ leadId: lead.id, companyName: lead.companyName, type: 'claimed_too_long', message: `"${lead.companyName}" claimed ${Math.round(elapsed)}h ago — move to "Contact Initiated"`, hoursElapsed: Math.round(elapsed) });
    }
    if (lead.status === 'awaiting_documents' && elapsed > 48) {
      nudges.push({ leadId: lead.id, companyName: lead.companyName, type: 'awaiting_docs_too_long', message: `"${lead.companyName}" awaiting documents for ${Math.round(elapsed)}h — send reminder`, hoursElapsed: Math.round(elapsed) });
    }
  }
  return nudges;
}

export function getChecklistCompletionPercent(checklist: LeadChecklist): number {
  let done = 0;
  const total = 6;
  if (checklist.billsUploaded) done++;
  if (checklist.oaReportsUploaded) done++;
  if (checklist.meterLat) done++;
  if (checklist.meterLong) done++;
  if (checklist.connectionType) done++;
  if (checklist.industryCategory) done++;
  return Math.round((done / total) * 100);
}
