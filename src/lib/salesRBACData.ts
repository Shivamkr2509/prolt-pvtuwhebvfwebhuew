// Sales & Onboarding Command Center — RBAC Data Layer

export type SalesRole = "sales_crm" | "state_head" | "regional_head" | "sales_head";

export const SALES_ROLE_LABELS: Record<SalesRole, string> = {
  sales_crm: "Sales CRM",
  state_head: "Sales State Head",
  regional_head: "Sales Region Head",
  sales_head: "Sales Head",
};

// ── Ticket Stage State Machine ──

export const TICKET_STAGES = [
  "Customer Onboarding",
  "Contact Scheduled",
  "Demo Scheduled",
  "Document Collection",
  "Document Review",
  "Ready for Installation",
  "Installed",
  "Active",
] as const;

export type TicketStage = (typeof TICKET_STAGES)[number];

// Stage-specific TAT thresholds (hours)
export const STAGE_TAT_HOURS_MAP: Record<string, number> = {
  "Customer Onboarding": 24,
  "Contact Scheduled": 48,
  "Demo Scheduled": 48,
  "Document Collection": 72,
  "Document Review": 48,
  "Ready for Installation": 96,
  "Installed": 120,
  "Active": Infinity,
};

export const STAGE_TAT_HOURS = 48; // legacy fallback

export function getStageTATHours(stage: string): number {
  return STAGE_TAT_HOURS_MAP[stage] ?? STAGE_TAT_HOURS;
}

export type OnboardingTicketStatus = "Active" | "Parked" | "Escalated";

export interface StageHistoryEntry {
  stage: TicketStage;
  enteredAt: string; // ISO
  exitedAt?: string;
  changedBy: string; // employee id
}

export interface ActionNote {
  id: string;
  ticketId: string;
  employeeId: string;
  employeeName: string;
  note: string;
  fromStage: TicketStage;
  toStage: TicketStage;
  timestamp: string;
  followUpDate?: string;
}

export interface ReassignmentHistoryEntry {
  fromCrmId: string;
  fromCrmName: string;
  toCrmId: string;
  toCrmName: string;
  reason: string;
  timestamp: string;
  changedBy: string;
}

export interface OnboardingTicket {
  id: string;
  customerName: string;
  currentStage: TicketStage;
  assigneeId: string;
  assigneeName: string;
  createdDate: string; // ISO
  lastStageChangeAt: string; // ISO — for "Days in Current Stage"
  status: OnboardingTicketStatus;
  state: string; // Indian state
  region: string;
  discom: string;
  sanctionedLoadMW: number;
  stageHistory: StageHistoryEntry[];
  actionNotes: ActionNote[];
  reassignmentReason?: string;
  tatBreachReason?: string;
  reassignmentHistory: ReassignmentHistoryEntry[];
}

// ── Reassignment & TAT Breach reason constants ──

export const REASSIGNMENT_REASONS = [
  "CRM on leave",
  "Workload balancing",
  "Customer escalation",
  "No response from CRM",
  "Performance issue",
  "Customer request",
  "Other",
] as const;

export const TAT_BREACH_REASONS = [
  "CRM on leave",
  "Customer not responsive",
  "Demo not scheduled",
  "Documents pending",
  "Technical issue",
  "Other",
] as const;

// ── DISCOM mapping per state ──

export const STATE_DISCOMS_MAP: Record<string, string[]> = {
  "Uttar Pradesh": ["DVVNL", "MVVNL", "PVVNL", "PuVVNL", "KESCO"],
  "Rajasthan": ["JDVVNL", "AVVNL", "JdVVNL"],
  "Haryana": ["UHBVN", "DHBVN"],
  "Punjab": ["PSPCL"],
  "Tamil Nadu": ["TANGEDCO"],
  "Karnataka": ["BESCOM", "MESCOM", "HESCOM"],
  "Andhra Pradesh": ["APSPDCL", "APEPDCL"],
  "Telangana": ["TSSPDCL", "TSNPDCL"],
  "Maharashtra": ["MSEDCL", "BEST", "Adani Electricity"],
  "Gujarat": ["UGVCL", "MGVCL", "PGVCL", "DGVCL"],
  "Madhya Pradesh": ["MPEB"],
  "West Bengal": ["WBSEDCL", "CESC"],
  "Odisha": ["TPCODL", "TPNODL"],
  "Bihar": ["BSPHCL", "NBPDCL", "SBPDCL"],
  "Jharkhand": ["JBVNL"],
};

// Legacy single-DISCOM map for migration
const STATE_DISCOM_MAP: Record<string, string> = Object.fromEntries(
  Object.entries(STATE_DISCOMS_MAP).map(([state, discoms]) => [state, discoms[0]])
);

// ── Employee Registry ──

export interface SalesEmployee {
  id: string;
  name: string;
  salesRole: SalesRole;
  assignedState: string;
  assignedRegion: string;
  available: boolean;
  email: string;
  targetOnboardings: number; // monthly target
  actualOnboardings: number;
}

// ── Regions & States ──

export const REGIONS: Record<string, string[]> = {
  North: ["Uttar Pradesh", "Rajasthan", "Haryana", "Punjab"],
  South: ["Tamil Nadu", "Karnataka", "Andhra Pradesh", "Telangana"],
  West: ["Maharashtra", "Gujarat", "Madhya Pradesh"],
  East: ["West Bengal", "Odisha", "Bihar", "Jharkhand"],
};

export const ALL_STATES = Object.values(REGIONS).flat();

// ── Mock Employees ──

export const MOCK_EMPLOYEES: SalesEmployee[] = [
  { id: "CRM-001", name: "Nidhi Sharma", salesRole: "sales_crm", assignedState: "Uttar Pradesh", assignedRegion: "North", available: true, email: "nidhi@prolt.com", targetOnboardings: 8, actualOnboardings: 5 },
  { id: "CRM-002", name: "Rahul Verma", salesRole: "sales_crm", assignedState: "Uttar Pradesh", assignedRegion: "North", available: true, email: "rahul@prolt.com", targetOnboardings: 10, actualOnboardings: 7 },
  { id: "CRM-003", name: "Sneha Gupta", salesRole: "sales_crm", assignedState: "Rajasthan", assignedRegion: "North", available: false, email: "sneha@prolt.com", targetOnboardings: 6, actualOnboardings: 6 },
  { id: "CRM-004", name: "Vikram Joshi", salesRole: "sales_crm", assignedState: "Maharashtra", assignedRegion: "West", available: true, email: "vikram@prolt.com", targetOnboardings: 12, actualOnboardings: 9 },
  { id: "CRM-005", name: "Priya Patel", salesRole: "sales_crm", assignedState: "Gujarat", assignedRegion: "West", available: true, email: "priya@prolt.com", targetOnboardings: 8, actualOnboardings: 4 },
  { id: "CRM-006", name: "Arun Kumar", salesRole: "sales_crm", assignedState: "Tamil Nadu", assignedRegion: "South", available: true, email: "arun@prolt.com", targetOnboardings: 10, actualOnboardings: 8 },
  { id: "CRM-007", name: "Deepa Menon", salesRole: "sales_crm", assignedState: "Karnataka", assignedRegion: "South", available: false, email: "deepa@prolt.com", targetOnboardings: 7, actualOnboardings: 3 },
  { id: "CRM-008", name: "Suresh Das", salesRole: "sales_crm", assignedState: "West Bengal", assignedRegion: "East", available: true, email: "suresh@prolt.com", targetOnboardings: 9, actualOnboardings: 6 },
  { id: "SH-001", name: "Aditya Mishra", salesRole: "state_head", assignedState: "Uttar Pradesh", assignedRegion: "North", available: true, email: "aditya@prolt.com", targetOnboardings: 0, actualOnboardings: 0 },
  { id: "SH-002", name: "Kavita Rao", salesRole: "state_head", assignedState: "Maharashtra", assignedRegion: "West", available: true, email: "kavita@prolt.com", targetOnboardings: 0, actualOnboardings: 0 },
  { id: "SH-003", name: "Ramesh Iyer", salesRole: "state_head", assignedState: "Tamil Nadu", assignedRegion: "South", available: true, email: "ramesh@prolt.com", targetOnboardings: 0, actualOnboardings: 0 },
  { id: "RH-001", name: "Manish Tiwari", salesRole: "regional_head", assignedState: "", assignedRegion: "North", available: true, email: "manish@prolt.com", targetOnboardings: 0, actualOnboardings: 0 },
  { id: "RH-002", name: "Lakshmi Nair", salesRole: "regional_head", assignedState: "", assignedRegion: "South", available: true, email: "lakshmi@prolt.com", targetOnboardings: 0, actualOnboardings: 0 },
  { id: "RH-003", name: "Ashok Saxena", salesRole: "regional_head", assignedState: "", assignedRegion: "West", available: true, email: "ashok@prolt.com", targetOnboardings: 0, actualOnboardings: 0 },
  { id: "NH-001", name: "Rajiv Kapoor", salesRole: "sales_head", assignedState: "", assignedRegion: "", available: true, email: "rajiv@prolt.com", targetOnboardings: 0, actualOnboardings: 0 },
];

// ── Mock Tickets ──

const now = new Date();
const hoursAgo = (h: number) => new Date(now.getTime() - h * 3600000).toISOString();
const daysAgo = (d: number) => new Date(now.getTime() - d * 86400000).toISOString();

export const MOCK_TICKETS: OnboardingTicket[] = [
  {
    id: "TKT-001", customerName: "Shree Cement Ltd", currentStage: "Document Collection", assigneeId: "CRM-001", assigneeName: "Nidhi Sharma",
    createdDate: daysAgo(5), lastStageChangeAt: hoursAgo(60), status: "Active", state: "Uttar Pradesh", region: "North", discom: "DVVNL", sanctionedLoadMW: 15,
    stageHistory: [{ stage: "Customer Onboarding", enteredAt: daysAgo(5), exitedAt: daysAgo(4), changedBy: "CRM-001" }, { stage: "Contact Scheduled", enteredAt: daysAgo(4), exitedAt: daysAgo(3), changedBy: "CRM-001" }, { stage: "Document Collection", enteredAt: daysAgo(3), changedBy: "CRM-001" }],
    actionNotes: [
      { id: "AN-001", ticketId: "TKT-001", employeeId: "CRM-001", employeeName: "Nidhi Sharma", note: "Initial contact made, customer agreed to share docs", fromStage: "Contact Scheduled", toStage: "Document Collection", timestamp: daysAgo(3) },
      { id: "AN-001b", ticketId: "TKT-001", employeeId: "CRM-001", employeeName: "Nidhi Sharma", note: "Received 6 of 12 monthly DISCOM bills. Reminded customer to share remaining via WhatsApp", fromStage: "Document Collection", toStage: "Document Collection", timestamp: hoursAgo(4), followUpDate: daysAgo(-2) },
    ],
    reassignmentHistory: [],
  },
  {
    id: "TKT-002", customerName: "Bharat Forge Industries", currentStage: "Document Review", assigneeId: "CRM-002", assigneeName: "Rahul Verma",
    createdDate: daysAgo(8), lastStageChangeAt: hoursAgo(20), status: "Active", state: "Uttar Pradesh", region: "North", discom: "MVVNL", sanctionedLoadMW: 8,
    stageHistory: [{ stage: "Customer Onboarding", enteredAt: daysAgo(8), exitedAt: daysAgo(7), changedBy: "CRM-002" }, { stage: "Contact Scheduled", enteredAt: daysAgo(7), exitedAt: daysAgo(6), changedBy: "CRM-002" }, { stage: "Demo Scheduled", enteredAt: daysAgo(6), exitedAt: daysAgo(5), changedBy: "CRM-002" }, { stage: "Document Collection", enteredAt: daysAgo(5), exitedAt: daysAgo(4), changedBy: "CRM-002" }, { stage: "Document Review", enteredAt: daysAgo(4), changedBy: "CRM-002" }],
    actionNotes: [{ id: "AN-002", ticketId: "TKT-002", employeeId: "CRM-002", employeeName: "Rahul Verma", note: "All documents received, forwarded for review", fromStage: "Document Collection", toStage: "Document Review", timestamp: daysAgo(4) }],
    reassignmentHistory: [],
  },
  {
    id: "TKT-003", customerName: "Tata Steel Processing", currentStage: "Ready for Installation", assigneeId: "CRM-001", assigneeName: "Nidhi Sharma",
    createdDate: daysAgo(12), lastStageChangeAt: hoursAgo(52), status: "Active", state: "Uttar Pradesh", region: "North", discom: "PVVNL", sanctionedLoadMW: 22,
    stageHistory: [{ stage: "Customer Onboarding", enteredAt: daysAgo(12), exitedAt: daysAgo(11), changedBy: "CRM-001" }, { stage: "Contact Scheduled", enteredAt: daysAgo(11), exitedAt: daysAgo(10), changedBy: "CRM-001" }, { stage: "Demo Scheduled", enteredAt: daysAgo(10), exitedAt: daysAgo(8), changedBy: "CRM-001" }, { stage: "Document Collection", enteredAt: daysAgo(8), exitedAt: daysAgo(6), changedBy: "CRM-001" }, { stage: "Document Review", enteredAt: daysAgo(6), exitedAt: daysAgo(5), changedBy: "CRM-001" }, { stage: "Ready for Installation", enteredAt: daysAgo(5), changedBy: "CRM-001" }],
    actionNotes: [
      { id: "AN-003", ticketId: "TKT-003", employeeId: "CRM-001", employeeName: "Nidhi Sharma", note: "Review approved. Collecting installation voltage & meter phase details", fromStage: "Document Review", toStage: "Ready for Installation", timestamp: daysAgo(5) },
      { id: "AN-003b", ticketId: "TKT-003", employeeId: "CRM-001", employeeName: "Nidhi Sharma", note: "Site survey scheduled with field team for meter installation. Coordinating with Ops for slot allocation", fromStage: "Ready for Installation", toStage: "Ready for Installation", timestamp: hoursAgo(2) },
    ],
    reassignmentHistory: [],
  },
  {
    id: "TKT-004", customerName: "Hindalco Aluminium", currentStage: "Customer Onboarding", assigneeId: "CRM-003", assigneeName: "Sneha Gupta",
    createdDate: daysAgo(1), lastStageChangeAt: hoursAgo(26), status: "Active", state: "Rajasthan", region: "North", discom: "JDVVNL", sanctionedLoadMW: 30,
    stageHistory: [{ stage: "Customer Onboarding", enteredAt: daysAgo(1), changedBy: "CRM-003" }],
    actionNotes: [],
    reassignmentHistory: [],
  },
  {
    id: "TKT-005", customerName: "Reliance Jio Infra", currentStage: "Installed", assigneeId: "CRM-004", assigneeName: "Vikram Joshi",
    createdDate: daysAgo(15), lastStageChangeAt: hoursAgo(10), status: "Active", state: "Maharashtra", region: "West", discom: "MSEDCL", sanctionedLoadMW: 18,
    stageHistory: [{ stage: "Customer Onboarding", enteredAt: daysAgo(15), exitedAt: daysAgo(14), changedBy: "CRM-004" }, { stage: "Contact Scheduled", enteredAt: daysAgo(14), exitedAt: daysAgo(13), changedBy: "CRM-004" }, { stage: "Demo Scheduled", enteredAt: daysAgo(13), exitedAt: daysAgo(11), changedBy: "CRM-004" }, { stage: "Document Collection", enteredAt: daysAgo(11), exitedAt: daysAgo(9), changedBy: "CRM-004" }, { stage: "Document Review", enteredAt: daysAgo(9), exitedAt: daysAgo(7), changedBy: "CRM-004" }, { stage: "Ready for Installation", enteredAt: daysAgo(7), exitedAt: daysAgo(4), changedBy: "CRM-004" }, { stage: "Installed", enteredAt: daysAgo(4), changedBy: "CRM-004" }],
    actionNotes: [{ id: "AN-005", ticketId: "TKT-005", employeeId: "CRM-004", employeeName: "Vikram Joshi", note: "Installation specs confirmed. 33kV supply, 3-phase meter", fromStage: "Ready for Installation", toStage: "Installed", timestamp: daysAgo(4) }],
    reassignmentHistory: [],
  },
  {
    id: "TKT-006", customerName: "Adani Green Energy", currentStage: "Document Collection", assigneeId: "CRM-005", assigneeName: "Priya Patel",
    createdDate: daysAgo(3), lastStageChangeAt: hoursAgo(70), status: "Escalated", state: "Gujarat", region: "West", discom: "UGVCL", sanctionedLoadMW: 25,
    stageHistory: [{ stage: "Customer Onboarding", enteredAt: daysAgo(3), exitedAt: daysAgo(2), changedBy: "CRM-005" }, { stage: "Contact Scheduled", enteredAt: daysAgo(2), exitedAt: daysAgo(2), changedBy: "CRM-005" }, { stage: "Document Collection", enteredAt: daysAgo(2), changedBy: "CRM-005" }],
    actionNotes: [{ id: "AN-006", ticketId: "TKT-006", employeeId: "CRM-005", employeeName: "Priya Patel", note: "Customer delayed on sending NOC. Following up", fromStage: "Contact Scheduled", toStage: "Document Collection", timestamp: daysAgo(2) }],
    reassignmentHistory: [],
  },
  {
    id: "TKT-007", customerName: "JSW Steel Works", currentStage: "Document Review", assigneeId: "CRM-006", assigneeName: "Arun Kumar",
    createdDate: daysAgo(7), lastStageChangeAt: hoursAgo(55), status: "Active", state: "Tamil Nadu", region: "South", discom: "TANGEDCO", sanctionedLoadMW: 12,
    stageHistory: [{ stage: "Customer Onboarding", enteredAt: daysAgo(7), exitedAt: daysAgo(6), changedBy: "CRM-006" }, { stage: "Contact Scheduled", enteredAt: daysAgo(6), exitedAt: daysAgo(5), changedBy: "CRM-006" }, { stage: "Demo Scheduled", enteredAt: daysAgo(5), exitedAt: daysAgo(4), changedBy: "CRM-006" }, { stage: "Document Collection", enteredAt: daysAgo(4), exitedAt: daysAgo(3), changedBy: "CRM-006" }, { stage: "Document Review", enteredAt: daysAgo(3), changedBy: "CRM-006" }],
    actionNotes: [{ id: "AN-007", ticketId: "TKT-007", employeeId: "CRM-006", employeeName: "Arun Kumar", note: "Docs verified. Awaiting review completion", fromStage: "Document Collection", toStage: "Document Review", timestamp: daysAgo(3) }],
    reassignmentHistory: [],
  },
  {
    id: "TKT-008", customerName: "Vedanta Resources", currentStage: "Customer Onboarding", assigneeId: "CRM-007", assigneeName: "Deepa Menon",
    createdDate: daysAgo(2), lastStageChangeAt: hoursAgo(50), status: "Parked", state: "Karnataka", region: "South", discom: "BESCOM", sanctionedLoadMW: 20,
    stageHistory: [{ stage: "Customer Onboarding", enteredAt: daysAgo(2), changedBy: "CRM-007" }],
    actionNotes: [],
    reassignmentHistory: [],
  },
  {
    id: "TKT-009", customerName: "ITC Manufacturing", currentStage: "Ready for Installation", assigneeId: "CRM-008", assigneeName: "Suresh Das",
    createdDate: daysAgo(10), lastStageChangeAt: hoursAgo(30), status: "Active", state: "West Bengal", region: "East", discom: "WBSEDCL", sanctionedLoadMW: 10,
    stageHistory: [{ stage: "Customer Onboarding", enteredAt: daysAgo(10), exitedAt: daysAgo(9), changedBy: "CRM-008" }, { stage: "Contact Scheduled", enteredAt: daysAgo(9), exitedAt: daysAgo(8), changedBy: "CRM-008" }, { stage: "Demo Scheduled", enteredAt: daysAgo(8), exitedAt: daysAgo(7), changedBy: "CRM-008" }, { stage: "Document Collection", enteredAt: daysAgo(7), exitedAt: daysAgo(6), changedBy: "CRM-008" }, { stage: "Document Review", enteredAt: daysAgo(6), exitedAt: daysAgo(4), changedBy: "CRM-008" }, { stage: "Ready for Installation", enteredAt: daysAgo(4), changedBy: "CRM-008" }],
    actionNotes: [{ id: "AN-009", ticketId: "TKT-009", employeeId: "CRM-008", employeeName: "Suresh Das", note: "Meter phase confirmed as 3-phase, awaiting voltage details", fromStage: "Document Review", toStage: "Ready for Installation", timestamp: daysAgo(4) }],
    reassignmentHistory: [],
  },
  {
    id: "TKT-010", customerName: "Ultratech Cement", currentStage: "Active", assigneeId: "CRM-002", assigneeName: "Rahul Verma",
    createdDate: daysAgo(20), lastStageChangeAt: daysAgo(1), status: "Active", state: "Uttar Pradesh", region: "North", discom: "KESCO", sanctionedLoadMW: 14,
    stageHistory: [{ stage: "Customer Onboarding", enteredAt: daysAgo(20), exitedAt: daysAgo(19), changedBy: "CRM-002" }, { stage: "Contact Scheduled", enteredAt: daysAgo(19), exitedAt: daysAgo(18), changedBy: "CRM-002" }, { stage: "Demo Scheduled", enteredAt: daysAgo(18), exitedAt: daysAgo(16), changedBy: "CRM-002" }, { stage: "Document Collection", enteredAt: daysAgo(16), exitedAt: daysAgo(14), changedBy: "CRM-002" }, { stage: "Document Review", enteredAt: daysAgo(14), exitedAt: daysAgo(10), changedBy: "CRM-002" }, { stage: "Ready for Installation", enteredAt: daysAgo(10), exitedAt: daysAgo(5), changedBy: "CRM-002" }, { stage: "Installed", enteredAt: daysAgo(5), exitedAt: daysAgo(1), changedBy: "CRM-002" }, { stage: "Active", enteredAt: daysAgo(1), changedBy: "CRM-002" }],
    actionNotes: [{ id: "AN-010", ticketId: "TKT-010", employeeId: "CRM-002", employeeName: "Rahul Verma", note: "Successfully onboarded. Meter installed and verified", fromStage: "Installed", toStage: "Active", timestamp: daysAgo(1) }],
    reassignmentHistory: [],
  },
  {
    id: "TKT-011", customerName: "Grasim Industries", currentStage: "Document Collection", assigneeId: "CRM-004", assigneeName: "Vikram Joshi",
    createdDate: daysAgo(4), lastStageChangeAt: hoursAgo(40), status: "Active", state: "Maharashtra", region: "West", discom: "BEST", sanctionedLoadMW: 16,
    stageHistory: [{ stage: "Customer Onboarding", enteredAt: daysAgo(4), exitedAt: daysAgo(3), changedBy: "CRM-004" }, { stage: "Contact Scheduled", enteredAt: daysAgo(3), exitedAt: daysAgo(2), changedBy: "CRM-004" }, { stage: "Document Collection", enteredAt: daysAgo(2), changedBy: "CRM-004" }],
    actionNotes: [{ id: "AN-011", ticketId: "TKT-011", employeeId: "CRM-004", employeeName: "Vikram Joshi", note: "Lead qualified, requesting electricity bills and NOC", fromStage: "Contact Scheduled", toStage: "Document Collection", timestamp: daysAgo(2) }],
    reassignmentHistory: [],
  },
  {
    id: "TKT-012", customerName: "Cipla Pharma Unit", currentStage: "Customer Onboarding", assigneeId: "CRM-006", assigneeName: "Arun Kumar",
    createdDate: daysAgo(1), lastStageChangeAt: hoursAgo(18), status: "Active", state: "Tamil Nadu", region: "South", discom: "TANGEDCO", sanctionedLoadMW: 6,
    stageHistory: [{ stage: "Customer Onboarding", enteredAt: daysAgo(1), changedBy: "CRM-006" }],
    actionNotes: [],
    reassignmentHistory: [],
  },
  // ── Completed tickets for Reports (Active = fully onboarded) ──
  {
    id: "TKT-013", customerName: "ACC Limited", currentStage: "Active", assigneeId: "CRM-001", assigneeName: "Nidhi Sharma",
    createdDate: daysAgo(18), lastStageChangeAt: daysAgo(0), status: "Active", state: "Uttar Pradesh", region: "North", discom: "DVVNL", sanctionedLoadMW: 11,
    tatBreachReason: "Document Collection delayed — customer took 3 extra days to provide NOC",
    stageHistory: [{ stage: "Customer Onboarding", enteredAt: daysAgo(18), exitedAt: daysAgo(17), changedBy: "CRM-001" }, { stage: "Contact Scheduled", enteredAt: daysAgo(17), exitedAt: daysAgo(15), changedBy: "CRM-001" }, { stage: "Demo Scheduled", enteredAt: daysAgo(15), exitedAt: daysAgo(13), changedBy: "CRM-001" }, { stage: "Document Collection", enteredAt: daysAgo(13), exitedAt: daysAgo(10), changedBy: "CRM-001" }, { stage: "Document Review", enteredAt: daysAgo(10), exitedAt: daysAgo(7), changedBy: "CRM-001" }, { stage: "Ready for Installation", enteredAt: daysAgo(7), exitedAt: daysAgo(5), changedBy: "CRM-001" }, { stage: "Installed", enteredAt: daysAgo(5), exitedAt: daysAgo(0), changedBy: "CRM-001" }, { stage: "Active", enteredAt: daysAgo(0), changedBy: "CRM-001" }],
    actionNotes: [
      { id: "AN-013", ticketId: "TKT-013", employeeId: "CRM-001", employeeName: "Nidhi Sharma", note: "Onboarding complete. Meter live and billing active", fromStage: "Installed", toStage: "Active", timestamp: daysAgo(3) },
      { id: "AN-013b", ticketId: "TKT-013", employeeId: "CRM-001", employeeName: "Nidhi Sharma", note: "Customer confirmed first OA settlement received. Welcome call done — introduced to Ops POC for daily trading support", fromStage: "Active", toStage: "Active", timestamp: hoursAgo(6) },
    ],
    reassignmentHistory: [],
  },
  {
    id: "TKT-014", customerName: "Ambuja Cements", currentStage: "Active", assigneeId: "CRM-001", assigneeName: "Nidhi Sharma",
    createdDate: daysAgo(25), lastStageChangeAt: daysAgo(1), status: "Active", state: "Uttar Pradesh", region: "North", discom: "PuVVNL", sanctionedLoadMW: 19,
    tatBreachReason: "Installation delayed — site access restricted for 4 days due to factory shutdown",
    stageHistory: [{ stage: "Customer Onboarding", enteredAt: daysAgo(25), exitedAt: daysAgo(24), changedBy: "CRM-001" }, { stage: "Contact Scheduled", enteredAt: daysAgo(24), exitedAt: daysAgo(22), changedBy: "CRM-001" }, { stage: "Demo Scheduled", enteredAt: daysAgo(22), exitedAt: daysAgo(19), changedBy: "CRM-001" }, { stage: "Document Collection", enteredAt: daysAgo(19), exitedAt: daysAgo(15), changedBy: "CRM-001" }, { stage: "Document Review", enteredAt: daysAgo(15), exitedAt: daysAgo(12), changedBy: "CRM-001" }, { stage: "Ready for Installation", enteredAt: daysAgo(12), exitedAt: daysAgo(8), changedBy: "CRM-001" }, { stage: "Installed", enteredAt: daysAgo(8), exitedAt: daysAgo(1), changedBy: "CRM-001" }, { stage: "Active", enteredAt: daysAgo(1), changedBy: "CRM-001" }],
    actionNotes: [
      { id: "AN-014", ticketId: "TKT-014", employeeId: "CRM-001", employeeName: "Nidhi Sharma", note: "All verifications passed. Customer live on OA", fromStage: "Installed", toStage: "Active", timestamp: daysAgo(5) },
      { id: "AN-014b", ticketId: "TKT-014", employeeId: "CRM-001", employeeName: "Nidhi Sharma", note: "Escalation resolved — billing discrepancy raised by customer was due to DISCOM meter reading lag. Shared clarification email with proof", fromStage: "Active", toStage: "Active", timestamp: hoursAgo(3) },
    ],
    reassignmentHistory: [],
  },
  {
    id: "TKT-015", customerName: "Dalmia Bharat Ltd", currentStage: "Active", assigneeId: "CRM-002", assigneeName: "Rahul Verma",
    createdDate: daysAgo(14), lastStageChangeAt: daysAgo(2), status: "Active", state: "Uttar Pradesh", region: "North", discom: "MVVNL", sanctionedLoadMW: 9,
    stageHistory: [{ stage: "Customer Onboarding", enteredAt: daysAgo(14), exitedAt: daysAgo(13), changedBy: "CRM-002" }, { stage: "Contact Scheduled", enteredAt: daysAgo(13), exitedAt: daysAgo(12), changedBy: "CRM-002" }, { stage: "Demo Scheduled", enteredAt: daysAgo(12), exitedAt: daysAgo(10), changedBy: "CRM-002" }, { stage: "Document Collection", enteredAt: daysAgo(10), exitedAt: daysAgo(8), changedBy: "CRM-002" }, { stage: "Document Review", enteredAt: daysAgo(8), exitedAt: daysAgo(5), changedBy: "CRM-002" }, { stage: "Ready for Installation", enteredAt: daysAgo(5), exitedAt: daysAgo(3), changedBy: "CRM-002" }, { stage: "Installed", enteredAt: daysAgo(3), exitedAt: daysAgo(2), changedBy: "CRM-002" }, { stage: "Active", enteredAt: daysAgo(2), changedBy: "CRM-002" }],
    actionNotes: [{ id: "AN-015", ticketId: "TKT-015", employeeId: "CRM-002", employeeName: "Rahul Verma", note: "Quick onboarding. Customer very cooperative", fromStage: "Installed", toStage: "Active", timestamp: daysAgo(2) }],
    reassignmentHistory: [],
  },
  {
    id: "TKT-016", customerName: "Mahindra Steel Service", currentStage: "Active", assigneeId: "CRM-004", assigneeName: "Vikram Joshi",
    createdDate: daysAgo(22), lastStageChangeAt: daysAgo(0), status: "Active", state: "Maharashtra", region: "West", discom: "Adani Electricity", sanctionedLoadMW: 17,
    tatBreachReason: "MSEDCL NOC took 5 extra days — government process delays",
    stageHistory: [{ stage: "Customer Onboarding", enteredAt: daysAgo(22), exitedAt: daysAgo(21), changedBy: "CRM-004" }, { stage: "Contact Scheduled", enteredAt: daysAgo(21), exitedAt: daysAgo(19), changedBy: "CRM-004" }, { stage: "Demo Scheduled", enteredAt: daysAgo(19), exitedAt: daysAgo(16), changedBy: "CRM-004" }, { stage: "Document Collection", enteredAt: daysAgo(16), exitedAt: daysAgo(12), changedBy: "CRM-004" }, { stage: "Document Review", enteredAt: daysAgo(12), exitedAt: daysAgo(9), changedBy: "CRM-004" }, { stage: "Ready for Installation", enteredAt: daysAgo(9), exitedAt: daysAgo(6), changedBy: "CRM-004" }, { stage: "Installed", enteredAt: daysAgo(6), exitedAt: daysAgo(0), changedBy: "CRM-004" }, { stage: "Active", enteredAt: daysAgo(0), changedBy: "CRM-004" }],
    actionNotes: [{ id: "AN-016", ticketId: "TKT-016", employeeId: "CRM-004", employeeName: "Vikram Joshi", note: "33kV meter installed. MSEDCL NOC received", fromStage: "Installed", toStage: "Active", timestamp: daysAgo(4) }],
    reassignmentHistory: [],
  },
  {
    id: "TKT-017", customerName: "Bajaj Auto Components", currentStage: "Active", assigneeId: "CRM-005", assigneeName: "Priya Patel",
    createdDate: daysAgo(16), lastStageChangeAt: daysAgo(2), status: "Active", state: "Gujarat", region: "West", discom: "MGVCL", sanctionedLoadMW: 13,
    stageHistory: [{ stage: "Customer Onboarding", enteredAt: daysAgo(16), exitedAt: daysAgo(15), changedBy: "CRM-005" }, { stage: "Contact Scheduled", enteredAt: daysAgo(15), exitedAt: daysAgo(13), changedBy: "CRM-005" }, { stage: "Demo Scheduled", enteredAt: daysAgo(13), exitedAt: daysAgo(11), changedBy: "CRM-005" }, { stage: "Document Collection", enteredAt: daysAgo(11), exitedAt: daysAgo(8), changedBy: "CRM-005" }, { stage: "Document Review", enteredAt: daysAgo(8), exitedAt: daysAgo(5), changedBy: "CRM-005" }, { stage: "Ready for Installation", enteredAt: daysAgo(5), exitedAt: daysAgo(3), changedBy: "CRM-005" }, { stage: "Installed", enteredAt: daysAgo(3), exitedAt: daysAgo(2), changedBy: "CRM-005" }, { stage: "Active", enteredAt: daysAgo(2), changedBy: "CRM-005" }],
    actionNotes: [{ id: "AN-017", ticketId: "TKT-017", employeeId: "CRM-005", employeeName: "Priya Patel", note: "Smooth onboarding. First billing cycle started", fromStage: "Installed", toStage: "Active", timestamp: daysAgo(2) }],
    reassignmentHistory: [],
  },
  {
    id: "TKT-018", customerName: "Ashok Leyland Plant", currentStage: "Active", assigneeId: "CRM-006", assigneeName: "Arun Kumar",
    createdDate: daysAgo(19), lastStageChangeAt: daysAgo(1), status: "Active", state: "Tamil Nadu", region: "South", discom: "TANGEDCO", sanctionedLoadMW: 21,
    stageHistory: [{ stage: "Customer Onboarding", enteredAt: daysAgo(19), exitedAt: daysAgo(18), changedBy: "CRM-006" }, { stage: "Contact Scheduled", enteredAt: daysAgo(18), exitedAt: daysAgo(16), changedBy: "CRM-006" }, { stage: "Demo Scheduled", enteredAt: daysAgo(16), exitedAt: daysAgo(14), changedBy: "CRM-006" }, { stage: "Document Collection", enteredAt: daysAgo(14), exitedAt: daysAgo(10), changedBy: "CRM-006" }, { stage: "Document Review", enteredAt: daysAgo(10), exitedAt: daysAgo(7), changedBy: "CRM-006" }, { stage: "Ready for Installation", enteredAt: daysAgo(7), exitedAt: daysAgo(5), changedBy: "CRM-006" }, { stage: "Installed", enteredAt: daysAgo(5), exitedAt: daysAgo(1), changedBy: "CRM-006" }, { stage: "Active", enteredAt: daysAgo(1), changedBy: "CRM-006" }],
    actionNotes: [{ id: "AN-018", ticketId: "TKT-018", employeeId: "CRM-006", employeeName: "Arun Kumar", note: "TANGEDCO clearance obtained. Meter commissioned", fromStage: "Installed", toStage: "Active", timestamp: daysAgo(3) }],
    reassignmentHistory: [],
  },
  {
    id: "TKT-019", customerName: "Larsen & Toubro Infra", currentStage: "Installed", assigneeId: "CRM-008", assigneeName: "Suresh Das",
    createdDate: daysAgo(17), lastStageChangeAt: daysAgo(0), status: "Active", state: "West Bengal", region: "East", discom: "CESC", sanctionedLoadMW: 24,
    stageHistory: [{ stage: "Customer Onboarding", enteredAt: daysAgo(17), exitedAt: daysAgo(16), changedBy: "CRM-008" }, { stage: "Contact Scheduled", enteredAt: daysAgo(16), exitedAt: daysAgo(14), changedBy: "CRM-008" }, { stage: "Demo Scheduled", enteredAt: daysAgo(14), exitedAt: daysAgo(12), changedBy: "CRM-008" }, { stage: "Document Collection", enteredAt: daysAgo(12), exitedAt: daysAgo(9), changedBy: "CRM-008" }, { stage: "Document Review", enteredAt: daysAgo(9), exitedAt: daysAgo(6), changedBy: "CRM-008" }, { stage: "Ready for Installation", enteredAt: daysAgo(6), exitedAt: daysAgo(1), changedBy: "CRM-008" }, { stage: "Installed", enteredAt: daysAgo(1), changedBy: "CRM-008" }],
    actionNotes: [{ id: "AN-019", ticketId: "TKT-019", employeeId: "CRM-008", employeeName: "Suresh Das", note: "Meter installed. Awaiting final activation", fromStage: "Ready for Installation", toStage: "Installed", timestamp: daysAgo(3) }],
    reassignmentHistory: [],
  },
  {
    id: "TKT-020", customerName: "Havells India Ltd", currentStage: "Active", assigneeId: "CRM-003", assigneeName: "Sneha Gupta",
    createdDate: daysAgo(12), lastStageChangeAt: daysAgo(1), status: "Active", state: "Rajasthan", region: "North", discom: "AVVNL", sanctionedLoadMW: 8,
    stageHistory: [{ stage: "Customer Onboarding", enteredAt: daysAgo(12), exitedAt: daysAgo(11), changedBy: "CRM-003" }, { stage: "Contact Scheduled", enteredAt: daysAgo(11), exitedAt: daysAgo(10), changedBy: "CRM-003" }, { stage: "Demo Scheduled", enteredAt: daysAgo(10), exitedAt: daysAgo(8), changedBy: "CRM-003" }, { stage: "Document Collection", enteredAt: daysAgo(8), exitedAt: daysAgo(6), changedBy: "CRM-003" }, { stage: "Document Review", enteredAt: daysAgo(6), exitedAt: daysAgo(4), changedBy: "CRM-003" }, { stage: "Ready for Installation", enteredAt: daysAgo(4), exitedAt: daysAgo(2), changedBy: "CRM-003" }, { stage: "Installed", enteredAt: daysAgo(2), exitedAt: daysAgo(1), changedBy: "CRM-003" }, { stage: "Active", enteredAt: daysAgo(1), changedBy: "CRM-003" }],
    actionNotes: [{ id: "AN-020", ticketId: "TKT-020", employeeId: "CRM-003", employeeName: "Sneha Gupta", note: "Fast-tracked onboarding. Customer live", fromStage: "Installed", toStage: "Active", timestamp: daysAgo(1) }],
    reassignmentHistory: [],
  },
  // ── Dropped ticket for report visibility ──
  {
    id: "TKT-021", customerName: "SAIL Steel Authority", currentStage: "Document Collection", assigneeId: "CRM-001", assigneeName: "Nidhi Sharma",
    createdDate: daysAgo(10), lastStageChangeAt: daysAgo(1), status: "Parked", state: "Uttar Pradesh", region: "North", discom: "DVVNL", sanctionedLoadMW: 28,
    tatBreachReason: "Customer unresponsive after multiple follow-ups. Internal restructuring at customer side",
    stageHistory: [{ stage: "Customer Onboarding", enteredAt: daysAgo(10), exitedAt: daysAgo(9), changedBy: "CRM-001" }, { stage: "Contact Scheduled", enteredAt: daysAgo(9), exitedAt: daysAgo(7), changedBy: "CRM-001" }, { stage: "Document Collection", enteredAt: daysAgo(7), changedBy: "CRM-001" }],
    actionNotes: [
      { id: "AN-021", ticketId: "TKT-021", employeeId: "CRM-001", employeeName: "Nidhi Sharma", note: "Customer unresponsive. Marking as dropped", fromStage: "Contact Scheduled", toStage: "Document Collection", timestamp: daysAgo(7) },
      { id: "AN-021b", ticketId: "TKT-021", employeeId: "CRM-001", employeeName: "Nidhi Sharma", note: "Customer called back — internal restructuring resolved. Re-activating ticket and scheduling fresh document collection call for tomorrow", fromStage: "Document Collection", toStage: "Document Collection", timestamp: hoursAgo(1), followUpDate: daysAgo(-1) },
    ],
    reassignmentHistory: [],
  },
  {
    id: "TKT-022", customerName: "Godrej Properties", currentStage: "Demo Scheduled", assigneeId: "CRM-004", assigneeName: "Vikram Joshi",
    createdDate: daysAgo(6), lastStageChangeAt: daysAgo(3), status: "Parked", state: "Maharashtra", region: "West", discom: "Adani Electricity", sanctionedLoadMW: 7,
    tatBreachReason: "Customer postponed demo indefinitely due to budget freeze",
    stageHistory: [{ stage: "Customer Onboarding", enteredAt: daysAgo(6), exitedAt: daysAgo(5), changedBy: "CRM-004" }, { stage: "Contact Scheduled", enteredAt: daysAgo(5), exitedAt: daysAgo(4), changedBy: "CRM-004" }, { stage: "Demo Scheduled", enteredAt: daysAgo(4), changedBy: "CRM-004" }],
    actionNotes: [{ id: "AN-022", ticketId: "TKT-022", employeeId: "CRM-004", employeeName: "Vikram Joshi", note: "Customer postponed demo indefinitely. Parked", fromStage: "Contact Scheduled", toStage: "Demo Scheduled", timestamp: daysAgo(4) }],
    reassignmentHistory: [],
  },
  // ── Escalated tickets for richer escalation tracking ──
  {
    id: "TKT-023", customerName: "Reliance Power Solutions", currentStage: "Document Review", assigneeId: "CRM-002", assigneeName: "Rahul Verma",
    createdDate: daysAgo(15), lastStageChangeAt: daysAgo(1), status: "Escalated", state: "Uttar Pradesh", region: "North", discom: "UPPCL", sanctionedLoadMW: 35,
    tatBreachReason: "Customer submitted incomplete documents twice — verification team flagged quality issues",
    stageHistory: [{ stage: "Customer Onboarding", enteredAt: daysAgo(15), exitedAt: daysAgo(14), changedBy: "CRM-002" }, { stage: "Contact Scheduled", enteredAt: daysAgo(14), exitedAt: daysAgo(12), changedBy: "CRM-002" }, { stage: "Demo Scheduled", enteredAt: daysAgo(12), exitedAt: daysAgo(10), changedBy: "CRM-002" }, { stage: "Document Collection", enteredAt: daysAgo(10), exitedAt: daysAgo(5), changedBy: "CRM-002" }, { stage: "Document Review", enteredAt: daysAgo(5), changedBy: "CRM-002" }],
    actionNotes: [{ id: "AN-023", ticketId: "TKT-023", employeeId: "CRM-002", employeeName: "Rahul Verma", note: "Escalated — customer docs rejected twice by Ops team. Needs State Head intervention", fromStage: "Document Collection", toStage: "Document Review", timestamp: daysAgo(3) }],
    reassignmentHistory: [],
  },
  {
    id: "TKT-024", customerName: "JSW Energy Plant", currentStage: "Active", assigneeId: "CRM-004", assigneeName: "Vikram Joshi",
    createdDate: daysAgo(28), lastStageChangeAt: daysAgo(1), status: "Active", state: "Maharashtra", region: "West", discom: "MSEDCL", sanctionedLoadMW: 40,
    tatBreachReason: "Ready for Installation stage delayed 6 days — MSEDCL grid synchronization issue",
    stageHistory: [{ stage: "Customer Onboarding", enteredAt: daysAgo(28), exitedAt: daysAgo(27), changedBy: "CRM-004" }, { stage: "Contact Scheduled", enteredAt: daysAgo(27), exitedAt: daysAgo(25), changedBy: "CRM-004" }, { stage: "Demo Scheduled", enteredAt: daysAgo(25), exitedAt: daysAgo(22), changedBy: "CRM-004" }, { stage: "Document Collection", enteredAt: daysAgo(22), exitedAt: daysAgo(18), changedBy: "CRM-004" }, { stage: "Document Review", enteredAt: daysAgo(18), exitedAt: daysAgo(14), changedBy: "CRM-004" }, { stage: "Ready for Installation", enteredAt: daysAgo(14), exitedAt: daysAgo(8), changedBy: "CRM-004" }, { stage: "Installed", enteredAt: daysAgo(8), exitedAt: daysAgo(1), changedBy: "CRM-004" }, { stage: "Active", enteredAt: daysAgo(1), changedBy: "CRM-004" }],
    actionNotes: [{ id: "AN-024", ticketId: "TKT-024", employeeId: "CRM-004", employeeName: "Vikram Joshi", note: "Grid sync resolved after MSEDCL intervention. Customer now active", fromStage: "Installed", toStage: "Active", timestamp: daysAgo(1) }],
    reassignmentHistory: [],
  },
  {
    id: "TKT-025", customerName: "Thermax Boiler Works", currentStage: "Ready for Installation", assigneeId: "CRM-005", assigneeName: "Priya Patel",
    createdDate: daysAgo(20), lastStageChangeAt: daysAgo(1), status: "Escalated", state: "Gujarat", region: "West", discom: "UGVCL", sanctionedLoadMW: 18,
    tatBreachReason: "Document Review took 5 days — Ops team backlog caused delay",
    stageHistory: [{ stage: "Customer Onboarding", enteredAt: daysAgo(20), exitedAt: daysAgo(19), changedBy: "CRM-005" }, { stage: "Contact Scheduled", enteredAt: daysAgo(19), exitedAt: daysAgo(17), changedBy: "CRM-005" }, { stage: "Demo Scheduled", enteredAt: daysAgo(17), exitedAt: daysAgo(14), changedBy: "CRM-005" }, { stage: "Document Collection", enteredAt: daysAgo(14), exitedAt: daysAgo(10), changedBy: "CRM-005" }, { stage: "Document Review", enteredAt: daysAgo(10), exitedAt: daysAgo(5), changedBy: "CRM-005" }, { stage: "Ready for Installation", enteredAt: daysAgo(5), changedBy: "CRM-005" }],
    actionNotes: [{ id: "AN-025", ticketId: "TKT-025", employeeId: "CRM-005", employeeName: "Priya Patel", note: "Escalated to Regional Head — UGVCL NOC stalled. Needs urgent follow-up with DISCOM office", fromStage: "Document Review", toStage: "Ready for Installation", timestamp: daysAgo(2) }],
    reassignmentHistory: [],
  },
  {
    id: "TKT-026", customerName: "TVS Motor Company", currentStage: "Active", assigneeId: "CRM-006", assigneeName: "Arun Kumar",
    createdDate: daysAgo(24), lastStageChangeAt: daysAgo(0), status: "Active", state: "Tamil Nadu", region: "South", discom: "TANGEDCO", sanctionedLoadMW: 25,
    tatBreachReason: "Contact Scheduled stage breached 72h — customer CFO was traveling internationally",
    stageHistory: [{ stage: "Customer Onboarding", enteredAt: daysAgo(24), exitedAt: daysAgo(23), changedBy: "CRM-006" }, { stage: "Contact Scheduled", enteredAt: daysAgo(23), exitedAt: daysAgo(20), changedBy: "CRM-006" }, { stage: "Demo Scheduled", enteredAt: daysAgo(20), exitedAt: daysAgo(17), changedBy: "CRM-006" }, { stage: "Document Collection", enteredAt: daysAgo(17), exitedAt: daysAgo(13), changedBy: "CRM-006" }, { stage: "Document Review", enteredAt: daysAgo(13), exitedAt: daysAgo(9), changedBy: "CRM-006" }, { stage: "Ready for Installation", enteredAt: daysAgo(9), exitedAt: daysAgo(5), changedBy: "CRM-006" }, { stage: "Installed", enteredAt: daysAgo(5), exitedAt: daysAgo(0), changedBy: "CRM-006" }, { stage: "Active", enteredAt: daysAgo(0), changedBy: "CRM-006" }],
    actionNotes: [{ id: "AN-026", ticketId: "TKT-026", employeeId: "CRM-006", employeeName: "Arun Kumar", note: "Resolved after escalation. Customer now fully onboarded despite initial contact delay", fromStage: "Installed", toStage: "Active", timestamp: daysAgo(0) }],
    reassignmentHistory: [],
  },
  {
    id: "TKT-027", customerName: "Chettinad Cement Corp", currentStage: "Document Collection", assigneeId: "CRM-007", assigneeName: "Deepa Menon",
    createdDate: daysAgo(9), lastStageChangeAt: daysAgo(1), status: "Escalated", state: "Karnataka", region: "South", discom: "BESCOM", sanctionedLoadMW: 12,
    tatBreachReason: "Demo Scheduled stage breached — customer rescheduled 3 times",
    stageHistory: [{ stage: "Customer Onboarding", enteredAt: daysAgo(9), exitedAt: daysAgo(8), changedBy: "CRM-007" }, { stage: "Contact Scheduled", enteredAt: daysAgo(8), exitedAt: daysAgo(6), changedBy: "CRM-007" }, { stage: "Demo Scheduled", enteredAt: daysAgo(6), exitedAt: daysAgo(3), changedBy: "CRM-007" }, { stage: "Document Collection", enteredAt: daysAgo(3), changedBy: "CRM-007" }],
    actionNotes: [{ id: "AN-027", ticketId: "TKT-027", employeeId: "CRM-007", employeeName: "Deepa Menon", note: "Customer rescheduled demo 3 times. Escalated for State Head attention", fromStage: "Demo Scheduled", toStage: "Document Collection", timestamp: daysAgo(2) }],
    reassignmentHistory: [],
  },
  {
    id: "TKT-028", customerName: "Tata Chemicals Plant", currentStage: "Installed", assigneeId: "CRM-008", assigneeName: "Suresh Das",
    createdDate: daysAgo(21), lastStageChangeAt: daysAgo(0), status: "Active", state: "West Bengal", region: "East", discom: "WBSEDCL", sanctionedLoadMW: 16,
    tatBreachReason: "Document Collection breached 96h — customer had no digital copies, needed physical scanning",
    stageHistory: [{ stage: "Customer Onboarding", enteredAt: daysAgo(21), exitedAt: daysAgo(20), changedBy: "CRM-008" }, { stage: "Contact Scheduled", enteredAt: daysAgo(20), exitedAt: daysAgo(18), changedBy: "CRM-008" }, { stage: "Demo Scheduled", enteredAt: daysAgo(18), exitedAt: daysAgo(15), changedBy: "CRM-008" }, { stage: "Document Collection", enteredAt: daysAgo(15), exitedAt: daysAgo(11), changedBy: "CRM-008" }, { stage: "Document Review", enteredAt: daysAgo(11), exitedAt: daysAgo(7), changedBy: "CRM-008" }, { stage: "Ready for Installation", enteredAt: daysAgo(7), exitedAt: daysAgo(3), changedBy: "CRM-008" }, { stage: "Installed", enteredAt: daysAgo(3), changedBy: "CRM-008" }],
    actionNotes: [{ id: "AN-028", ticketId: "TKT-028", employeeId: "CRM-008", employeeName: "Suresh Das", note: "Escalation — customer had only physical docs. Arranged scanning. Meter now installed, awaiting final activation", fromStage: "Ready for Installation", toStage: "Installed", timestamp: daysAgo(1) }],
    reassignmentHistory: [],
  },
  {
    id: "TKT-029", customerName: "Hindalco Copper Division", currentStage: "Active", assigneeId: "CRM-001", assigneeName: "Nidhi Sharma",
    createdDate: daysAgo(30), lastStageChangeAt: daysAgo(0), status: "Active", state: "Uttar Pradesh", region: "North", discom: "UPPCL", sanctionedLoadMW: 20,
    tatBreachReason: "Installation delayed 7 days — transformer upgrade required at customer site",
    stageHistory: [{ stage: "Customer Onboarding", enteredAt: daysAgo(30), exitedAt: daysAgo(29), changedBy: "CRM-001" }, { stage: "Contact Scheduled", enteredAt: daysAgo(29), exitedAt: daysAgo(27), changedBy: "CRM-001" }, { stage: "Demo Scheduled", enteredAt: daysAgo(27), exitedAt: daysAgo(24), changedBy: "CRM-001" }, { stage: "Document Collection", enteredAt: daysAgo(24), exitedAt: daysAgo(20), changedBy: "CRM-001" }, { stage: "Document Review", enteredAt: daysAgo(20), exitedAt: daysAgo(16), changedBy: "CRM-001" }, { stage: "Ready for Installation", enteredAt: daysAgo(16), exitedAt: daysAgo(10), changedBy: "CRM-001" }, { stage: "Installed", enteredAt: daysAgo(10), exitedAt: daysAgo(0), changedBy: "CRM-001" }, { stage: "Active", enteredAt: daysAgo(0), changedBy: "CRM-001" }],
    actionNotes: [{ id: "AN-029", ticketId: "TKT-029", employeeId: "CRM-001", employeeName: "Nidhi Sharma", note: "Transformer upgrade completed. Customer now live on OA with 20 MW load", fromStage: "Installed", toStage: "Active", timestamp: daysAgo(0) }],
    reassignmentHistory: [],
  },
  // ── TAT-Breached escalation tickets across all regions ──
  {
    id: "TKT-030", customerName: "Hero MotoCorp Plant", currentStage: "Contact Scheduled", assigneeId: "CRM-001", assigneeName: "Nidhi Sharma",
    createdDate: daysAgo(6), lastStageChangeAt: hoursAgo(80), status: "Active", state: "Uttar Pradesh", region: "North", discom: "DVVNL", sanctionedLoadMW: 18,
    stageHistory: [{ stage: "Customer Onboarding", enteredAt: daysAgo(6), exitedAt: daysAgo(4), changedBy: "CRM-001" }, { stage: "Contact Scheduled", enteredAt: daysAgo(4), changedBy: "CRM-001" }],
    actionNotes: [
      { id: "AN-030-1", ticketId: "TKT-030", employeeId: "CRM-001", employeeName: "Nidhi Sharma", note: "Customer onboarding initiated — lead received from marketing team", fromStage: "Customer Onboarding", toStage: "Customer Onboarding", timestamp: daysAgo(6) },
      { id: "AN-030-2", ticketId: "TKT-030", employeeId: "CRM-001", employeeName: "Nidhi Sharma", note: "First contact attempt — customer phone switched off", fromStage: "Customer Onboarding", toStage: "Customer Onboarding", timestamp: daysAgo(5.5) },
      { id: "AN-030-3", ticketId: "TKT-030", employeeId: "CRM-001", employeeName: "Nidhi Sharma", note: "Moved to Contact Scheduled after reaching plant manager via email", fromStage: "Customer Onboarding", toStage: "Contact Scheduled", timestamp: daysAgo(4) },
      { id: "AN-030-4", ticketId: "TKT-030", employeeId: "CRM-001", employeeName: "Nidhi Sharma", note: "Follow-up call #3 — customer POC unreachable. Tried 5 calls over 3 days", fromStage: "Contact Scheduled", toStage: "Contact Scheduled", timestamp: daysAgo(2) },
      { id: "AN-030-5", ticketId: "TKT-030", employeeId: "SH-001", employeeName: "State Head - UP", note: "Escalated to State Head — customer not responding. Will attempt through alternate contact", fromStage: "Contact Scheduled", toStage: "Contact Scheduled", timestamp: daysAgo(1) },
    ],
    reassignmentHistory: [],
  },
  {
    id: "TKT-031", customerName: "Orient Cement Factory", currentStage: "Document Collection", assigneeId: "CRM-003", assigneeName: "Sneha Gupta",
    createdDate: daysAgo(8), lastStageChangeAt: hoursAgo(100), status: "Escalated", state: "Rajasthan", region: "North", discom: "JDVVNL", sanctionedLoadMW: 22,
    tatBreachReason: "Customer legal team reviewing NOC clause — expected 2 more days",
    stageHistory: [{ stage: "Customer Onboarding", enteredAt: daysAgo(8), exitedAt: daysAgo(7), changedBy: "CRM-003" }, { stage: "Contact Scheduled", enteredAt: daysAgo(7), exitedAt: daysAgo(5), changedBy: "CRM-003" }, { stage: "Document Collection", enteredAt: daysAgo(5), changedBy: "CRM-003" }],
    actionNotes: [
      { id: "AN-031-1", ticketId: "TKT-031", employeeId: "CRM-003", employeeName: "Sneha Gupta", note: "Onboarding started — customer expressed interest in 22 MW open access", fromStage: "Customer Onboarding", toStage: "Customer Onboarding", timestamp: daysAgo(8) },
      { id: "AN-031-2", ticketId: "TKT-031", employeeId: "CRM-003", employeeName: "Sneha Gupta", note: "Contact call completed — moved to document collection", fromStage: "Contact Scheduled", toStage: "Document Collection", timestamp: daysAgo(5) },
      { id: "AN-031-3", ticketId: "TKT-031", employeeId: "CRM-003", employeeName: "Sneha Gupta", note: "Customer legal team reviewing NOC clause. Expected 2 more days", fromStage: "Document Collection", toStage: "Document Collection", timestamp: daysAgo(3) },
      { id: "AN-031-4", ticketId: "TKT-031", employeeId: "SH-002", employeeName: "State Head - Rajasthan", note: "Escalation review — contacted customer VP directly. Legal review in progress", fromStage: "Document Collection", toStage: "Document Collection", timestamp: daysAgo(1) },
    ],
    reassignmentHistory: [],
  },
  {
    id: "TKT-032", customerName: "Torrent Pharma Unit", currentStage: "Document Review", assigneeId: "CRM-005", assigneeName: "Priya Patel",
    createdDate: daysAgo(10), lastStageChangeAt: hoursAgo(75), status: "Escalated", state: "Gujarat", region: "West", discom: "MGVCL", sanctionedLoadMW: 14,
    stageHistory: [{ stage: "Customer Onboarding", enteredAt: daysAgo(10), exitedAt: daysAgo(9), changedBy: "CRM-005" }, { stage: "Contact Scheduled", enteredAt: daysAgo(9), exitedAt: daysAgo(7), changedBy: "CRM-005" }, { stage: "Demo Scheduled", enteredAt: daysAgo(7), exitedAt: daysAgo(5), changedBy: "CRM-005" }, { stage: "Document Collection", enteredAt: daysAgo(5), exitedAt: daysAgo(4), changedBy: "CRM-005" }, { stage: "Document Review", enteredAt: daysAgo(4), changedBy: "CRM-005" }],
    actionNotes: [
      { id: "AN-032-1", ticketId: "TKT-032", employeeId: "CRM-005", employeeName: "Priya Patel", note: "Customer onboarded — pharma unit with 14 MW requirement", fromStage: "Customer Onboarding", toStage: "Customer Onboarding", timestamp: daysAgo(10) },
      { id: "AN-032-2", ticketId: "TKT-032", employeeId: "CRM-005", employeeName: "Priya Patel", note: "Demo completed — customer impressed with savings projection", fromStage: "Demo Scheduled", toStage: "Document Collection", timestamp: daysAgo(5) },
      { id: "AN-032-3", ticketId: "TKT-032", employeeId: "CRM-005", employeeName: "Priya Patel", note: "All documents collected — sent for review", fromStage: "Document Collection", toStage: "Document Review", timestamp: daysAgo(4) },
      { id: "AN-032-4", ticketId: "TKT-032", employeeId: "CRM-005", employeeName: "Priya Patel", note: "Ops team backlogged — review pending for 3 days. Escalated to management", fromStage: "Document Review", toStage: "Document Review", timestamp: daysAgo(2) },
    ],
    reassignmentHistory: [],
  },
  {
    id: "TKT-033", customerName: "Kirloskar Motors", currentStage: "Ready for Installation", assigneeId: "CRM-004", assigneeName: "Vikram Joshi",
    createdDate: daysAgo(14), lastStageChangeAt: hoursAgo(120), status: "Escalated", state: "Maharashtra", region: "West", discom: "MSEDCL", sanctionedLoadMW: 28,
    tatBreachReason: "MSEDCL site clearance delayed — inspector unavailable",
    stageHistory: [{ stage: "Customer Onboarding", enteredAt: daysAgo(14), exitedAt: daysAgo(13), changedBy: "CRM-004" }, { stage: "Contact Scheduled", enteredAt: daysAgo(13), exitedAt: daysAgo(11), changedBy: "CRM-004" }, { stage: "Demo Scheduled", enteredAt: daysAgo(11), exitedAt: daysAgo(9), changedBy: "CRM-004" }, { stage: "Document Collection", enteredAt: daysAgo(9), exitedAt: daysAgo(7), changedBy: "CRM-004" }, { stage: "Document Review", enteredAt: daysAgo(7), exitedAt: daysAgo(6), changedBy: "CRM-004" }, { stage: "Ready for Installation", enteredAt: daysAgo(6), changedBy: "CRM-004" }],
    actionNotes: [
      { id: "AN-033-1", ticketId: "TKT-033", employeeId: "CRM-004", employeeName: "Vikram Joshi", note: "High-value 28 MW customer. Fast-tracked through demo and document stages", fromStage: "Customer Onboarding", toStage: "Contact Scheduled", timestamp: daysAgo(13) },
      { id: "AN-033-2", ticketId: "TKT-033", employeeId: "CRM-004", employeeName: "Vikram Joshi", note: "Document review completed. Sent to Ops for verification", fromStage: "Document Review", toStage: "Ready for Installation", timestamp: daysAgo(6) },
      { id: "AN-033-3", ticketId: "TKT-033", employeeId: "CRM-004", employeeName: "Vikram Joshi", note: "MSEDCL inspector hasn't visited site yet. Escalated to Regional Head for DISCOM liaison", fromStage: "Ready for Installation", toStage: "Ready for Installation", timestamp: daysAgo(3) },
      { id: "AN-033-4", ticketId: "TKT-033", employeeId: "RH-001", employeeName: "Regional Head - West", note: "Contacted MSEDCL zonal office. Inspector visit scheduled for next Tuesday", fromStage: "Ready for Installation", toStage: "Ready for Installation", timestamp: daysAgo(1) },
    ],
    reassignmentHistory: [],
  },
  {
    id: "TKT-034", customerName: "Sundaram Clayton Ltd", currentStage: "Customer Onboarding", assigneeId: "CRM-006", assigneeName: "Arun Kumar",
    createdDate: daysAgo(3), lastStageChangeAt: hoursAgo(55), status: "Active", state: "Tamil Nadu", region: "South", discom: "TANGEDCO", sanctionedLoadMW: 10,
    stageHistory: [{ stage: "Customer Onboarding", enteredAt: daysAgo(3), changedBy: "CRM-006" }],
    actionNotes: [{ id: "AN-034", ticketId: "TKT-034", employeeId: "CRM-006", employeeName: "Arun Kumar", note: "Initial call done but customer requested callback next week. Stage stuck", fromStage: "Customer Onboarding", toStage: "Customer Onboarding", timestamp: daysAgo(1) }],
    reassignmentHistory: [],
  },
  {
    id: "TKT-035", customerName: "Wipro Infrastructure", currentStage: "Demo Scheduled", assigneeId: "CRM-007", assigneeName: "Deepa Menon",
    createdDate: daysAgo(7), lastStageChangeAt: hoursAgo(65), status: "Active", state: "Karnataka", region: "South", discom: "BESCOM", sanctionedLoadMW: 15,
    stageHistory: [{ stage: "Customer Onboarding", enteredAt: daysAgo(7), exitedAt: daysAgo(6), changedBy: "CRM-007" }, { stage: "Contact Scheduled", enteredAt: daysAgo(6), exitedAt: daysAgo(4), changedBy: "CRM-007" }, { stage: "Demo Scheduled", enteredAt: daysAgo(4), changedBy: "CRM-007" }],
    actionNotes: [{ id: "AN-035", ticketId: "TKT-035", employeeId: "CRM-007", employeeName: "Deepa Menon", note: "Demo postponed twice by customer. Waiting for new date", fromStage: "Contact Scheduled", toStage: "Demo Scheduled", timestamp: daysAgo(4) }],
    reassignmentHistory: [],
  },
  {
    id: "TKT-036", customerName: "Haldia Petrochemicals", currentStage: "Document Collection", assigneeId: "CRM-008", assigneeName: "Suresh Das",
    createdDate: daysAgo(9), lastStageChangeAt: hoursAgo(90), status: "Escalated", state: "West Bengal", region: "East", discom: "WBSEDCL", sanctionedLoadMW: 32,
    tatBreachReason: "Customer plant manager on leave — no one authorized to sign NOC",
    stageHistory: [{ stage: "Customer Onboarding", enteredAt: daysAgo(9), exitedAt: daysAgo(8), changedBy: "CRM-008" }, { stage: "Contact Scheduled", enteredAt: daysAgo(8), exitedAt: daysAgo(6), changedBy: "CRM-008" }, { stage: "Document Collection", enteredAt: daysAgo(6), changedBy: "CRM-008" }],
    actionNotes: [{ id: "AN-036", ticketId: "TKT-036", employeeId: "CRM-008", employeeName: "Suresh Das", note: "Plant manager on leave till next Monday. NOC signing stalled. Escalated to State Head", fromStage: "Contact Scheduled", toStage: "Document Collection", timestamp: daysAgo(4) }],
    reassignmentHistory: [],
  },
  {
    id: "TKT-037", customerName: "Emami Paper Mills", currentStage: "Installed", assigneeId: "CRM-008", assigneeName: "Suresh Das",
    createdDate: daysAgo(18), lastStageChangeAt: hoursAgo(145), status: "Escalated", state: "West Bengal", region: "East", discom: "CESC", sanctionedLoadMW: 11,
    tatBreachReason: "Meter activation delayed — CESC backend system upgrade caused 5-day outage",
    stageHistory: [{ stage: "Customer Onboarding", enteredAt: daysAgo(18), exitedAt: daysAgo(17), changedBy: "CRM-008" }, { stage: "Contact Scheduled", enteredAt: daysAgo(17), exitedAt: daysAgo(15), changedBy: "CRM-008" }, { stage: "Demo Scheduled", enteredAt: daysAgo(15), exitedAt: daysAgo(13), changedBy: "CRM-008" }, { stage: "Document Collection", enteredAt: daysAgo(13), exitedAt: daysAgo(10), changedBy: "CRM-008" }, { stage: "Document Review", enteredAt: daysAgo(10), exitedAt: daysAgo(8), changedBy: "CRM-008" }, { stage: "Ready for Installation", enteredAt: daysAgo(8), exitedAt: daysAgo(7), changedBy: "CRM-008" }, { stage: "Installed", enteredAt: daysAgo(7), changedBy: "CRM-008" }],
    actionNotes: [{ id: "AN-037", ticketId: "TKT-037", employeeId: "CRM-008", employeeName: "Suresh Das", note: "Meter installed but CESC backend system down. Activation pending since 5 days", fromStage: "Ready for Installation", toStage: "Installed", timestamp: daysAgo(5) }],
    reassignmentHistory: [],
  },
  {
    id: "TKT-038", customerName: "Bharat Heavy Electricals", currentStage: "Contact Scheduled", assigneeId: "CRM-002", assigneeName: "Rahul Verma",
    createdDate: daysAgo(5), lastStageChangeAt: hoursAgo(72), status: "Active", state: "Uttar Pradesh", region: "North", discom: "PVVNL", sanctionedLoadMW: 45,
    stageHistory: [{ stage: "Customer Onboarding", enteredAt: daysAgo(5), exitedAt: daysAgo(4), changedBy: "CRM-002" }, { stage: "Contact Scheduled", enteredAt: daysAgo(4), changedBy: "CRM-002" }],
    actionNotes: [{ id: "AN-038", ticketId: "TKT-038", employeeId: "CRM-002", employeeName: "Rahul Verma", note: "High priority 45 MW lead. Customer GM wants to meet in person before proceeding. Scheduling site visit", fromStage: "Customer Onboarding", toStage: "Contact Scheduled", timestamp: daysAgo(4) }],
    reassignmentHistory: [],
  },
  {
    id: "TKT-039", customerName: "Piramal Glass Works", currentStage: "Document Review", assigneeId: "CRM-004", assigneeName: "Vikram Joshi",
    createdDate: daysAgo(11), lastStageChangeAt: hoursAgo(58), status: "Active", state: "Maharashtra", region: "West", discom: "BEST", sanctionedLoadMW: 9,
    stageHistory: [{ stage: "Customer Onboarding", enteredAt: daysAgo(11), exitedAt: daysAgo(10), changedBy: "CRM-004" }, { stage: "Contact Scheduled", enteredAt: daysAgo(10), exitedAt: daysAgo(8), changedBy: "CRM-004" }, { stage: "Demo Scheduled", enteredAt: daysAgo(8), exitedAt: daysAgo(6), changedBy: "CRM-004" }, { stage: "Document Collection", enteredAt: daysAgo(6), exitedAt: daysAgo(4), changedBy: "CRM-004" }, { stage: "Document Review", enteredAt: daysAgo(4), changedBy: "CRM-004" }],
    actionNotes: [{ id: "AN-039", ticketId: "TKT-039", employeeId: "CRM-004", employeeName: "Vikram Joshi", note: "Docs submitted but GST mismatch found. Awaiting corrected certificate from customer", fromStage: "Document Collection", toStage: "Document Review", timestamp: daysAgo(3) }],
    reassignmentHistory: [],
  },
  {
    id: "TKT-040", customerName: "Carborundum Universal", currentStage: "Ready for Installation", assigneeId: "CRM-006", assigneeName: "Arun Kumar",
    createdDate: daysAgo(13), lastStageChangeAt: hoursAgo(110), status: "Escalated", state: "Tamil Nadu", region: "South", discom: "TANGEDCO", sanctionedLoadMW: 19,
    tatBreachReason: "TANGEDCO NOC delayed — regional office backlog",
    stageHistory: [{ stage: "Customer Onboarding", enteredAt: daysAgo(13), exitedAt: daysAgo(12), changedBy: "CRM-006" }, { stage: "Contact Scheduled", enteredAt: daysAgo(12), exitedAt: daysAgo(10), changedBy: "CRM-006" }, { stage: "Demo Scheduled", enteredAt: daysAgo(10), exitedAt: daysAgo(8), changedBy: "CRM-006" }, { stage: "Document Collection", enteredAt: daysAgo(8), exitedAt: daysAgo(6), changedBy: "CRM-006" }, { stage: "Document Review", enteredAt: daysAgo(6), exitedAt: daysAgo(5), changedBy: "CRM-006" }, { stage: "Ready for Installation", enteredAt: daysAgo(5), changedBy: "CRM-006" }],
    actionNotes: [{ id: "AN-040", ticketId: "TKT-040", employeeId: "CRM-006", employeeName: "Arun Kumar", note: "TANGEDCO regional office has 15-day backlog on NOCs. Escalated for urgent follow-up", fromStage: "Document Review", toStage: "Ready for Installation", timestamp: daysAgo(3) }],
    reassignmentHistory: [],
  },
];

// ── TAT Breach Detection ──

export function getHoursInCurrentStage(ticket: OnboardingTicket): number {
  return (Date.now() - new Date(ticket.lastStageChangeAt).getTime()) / 3600000;
}

export function getDaysInCurrentStage(ticket: OnboardingTicket): number {
  return Math.floor(getHoursInCurrentStage(ticket) / 24);
}

export function isTATBreached(ticket: OnboardingTicket): boolean {
  if (ticket.currentStage === "Active") return false;
  return getHoursInCurrentStage(ticket) > getStageTATHours(ticket.currentStage);
}

export function getBreachedTickets(tickets: OnboardingTicket[]): OnboardingTicket[] {
  return tickets.filter(isTATBreached);
}

export function getHoursOverdue(ticket: OnboardingTicket): number {
  const hours = getHoursInCurrentStage(ticket) - getStageTATHours(ticket.currentStage);
  return Math.max(0, Math.round(hours));
}

// ── Visibility Filters (RBAC) ──

export function getVisibleTickets(
  tickets: OnboardingTicket[],
  role: SalesRole,
  employeeId: string,
  assignedState: string,
  assignedRegion: string
): OnboardingTicket[] {
  switch (role) {
    case "sales_crm":
      return tickets.filter(t => t.assigneeId === employeeId);
    case "state_head":
      return tickets.filter(t => t.state === assignedState);
    case "regional_head":
      return tickets.filter(t => t.region === assignedRegion);
    case "sales_head":
      return tickets; // God-mode
    default:
      return [];
  }
}

export function getVisibleEmployees(
  employees: SalesEmployee[],
  role: SalesRole,
  assignedState: string,
  assignedRegion: string
): SalesEmployee[] {
  switch (role) {
    case "state_head":
      return employees.filter(e => e.assignedState === assignedState && e.salesRole === "sales_crm");
    case "regional_head":
      return employees.filter(e => e.assignedRegion === assignedRegion && (e.salesRole === "sales_crm" || e.salesRole === "state_head"));
    case "sales_head":
      return employees; // God-mode
    default:
      return [];
  }
}

// ── Unavailable CRM Reallocation Warnings ──

export function getUnavailableCRMWarnings(
  employees: SalesEmployee[],
  tickets: OnboardingTicket[]
): { employee: SalesEmployee; activeTickets: OnboardingTicket[] }[] {
  return employees
    .filter(e => !e.available && e.salesRole === "sales_crm")
    .map(e => ({
      employee: e,
      activeTickets: tickets.filter(t => t.assigneeId === e.id && t.currentStage !== "Active"),
    }))
    .filter(w => w.activeTickets.length > 0);
}

// ── Funnel Analytics ──

export function getStageFunnelCounts(tickets: OnboardingTicket[]): Record<TicketStage, number> {
  const counts: Record<string, number> = {};
  for (const stage of TICKET_STAGES) counts[stage] = 0;
  for (const t of tickets) {
    const idx = TICKET_STAGES.indexOf(t.currentStage);
    for (let i = 0; i <= idx; i++) counts[TICKET_STAGES[i]]++;
  }
  return counts as Record<TicketStage, number>;
}

// ── Onboarding Velocity ──

export function getAvgOnboardingDays(tickets: OnboardingTicket[]): number {
  const onboarded = tickets.filter(t => t.currentStage === "Active");
  if (onboarded.length === 0) return 0;
  const totalDays = onboarded.reduce((sum, t) => {
    return sum + (new Date(t.lastStageChangeAt).getTime() - new Date(t.createdDate).getTime()) / 86400000;
  }, 0);
  return Math.round(totalDays / onboarded.length);
}

// ── Onboarding Overview ──

export interface OnboardingOverview {
  total: number;
  onboarded: number;
  inProgress: number;
  notStarted: number;
  stuck: number;
}

export function getOnboardingOverview(tickets: OnboardingTicket[]): OnboardingOverview {
  const onboarded = tickets.filter(t => t.currentStage === "Active").length;
  const active = tickets.filter(t => t.currentStage !== "Active");
  const notStarted = active.filter(t => t.currentStage === "Customer Onboarding" && getDaysInCurrentStage(t) < 1).length;
  const stuck = active.filter(t => getHoursInCurrentStage(t) > STAGE_TAT_HOURS).length;
  const inProgress = active.length - notStarted;
  return { total: tickets.length, onboarded, inProgress, notStarted, stuck };
}

// ── Load Metrics (MW) ──

export interface LoadMetrics {
  totalLoadMW: number;
  onboardedLoadMW: number;
  pipelineLoadMW: number;
  pendingLoadMW: number;
}

export function getLoadMetrics(tickets: OnboardingTicket[]): LoadMetrics {
  const onboardedLoadMW = tickets.filter(t => t.currentStage === "Active").reduce((s, t) => s + t.sanctionedLoadMW, 0);
  const totalLoadMW = tickets.reduce((s, t) => s + t.sanctionedLoadMW, 0);
  const activeTickets = tickets.filter(t => t.currentStage !== "Active");
  const advancedStages: TicketStage[] = ["Contact Scheduled", "Demo Scheduled", "Document Collection", "Document Review", "Ready for Installation", "Installed"];
  const pipelineLoadMW = activeTickets.filter(t => advancedStages.includes(t.currentStage)).reduce((s, t) => s + t.sanctionedLoadMW, 0);
  const pendingLoadMW = activeTickets.filter(t => t.currentStage === "Customer Onboarding").reduce((s, t) => s + t.sanctionedLoadMW, 0);
  return { totalLoadMW, onboardedLoadMW, pipelineLoadMW, pendingLoadMW };
}

// ── DISCOM Breakdown ──

export interface DiscomBreakdown {
  discom: string;
  total: number;
  onboarded: number;
  inProgress: number;
  stuck: number;
  loadMW: number;
}

export function getDiscomBreakdown(tickets: OnboardingTicket[]): DiscomBreakdown[] {
  const map: Record<string, DiscomBreakdown> = {};
  for (const t of tickets) {
    const d = t.discom || "Unknown";
    if (!map[d]) map[d] = { discom: d, total: 0, onboarded: 0, inProgress: 0, stuck: 0, loadMW: 0 };
    map[d].total++;
    map[d].loadMW += t.sanctionedLoadMW;
    if (t.currentStage === "Active") map[d].onboarded++;
    else {
      const isStuck = getHoursInCurrentStage(t) > getStageTATHours(t.currentStage);
      if (isStuck) map[d].stuck++;
      else map[d].inProgress++;
    }
  }
  return Object.values(map).sort((a, b) => b.loadMW - a.loadMW);
}

// ── Ticket persistence helpers (localStorage) ──

const RBAC_TICKETS_KEY = "salesRBACTickets";

export function loadTickets(): OnboardingTicket[] {
  const stored = localStorage.getItem(RBAC_TICKETS_KEY);
  if (stored) {
    try {
      const parsed = JSON.parse(stored) as OnboardingTicket[];
      // Check if tickets use old stage names or legacy DISCOMs — if so, reset to fresh mock data
      const hasOldStages = parsed.some(t =>
        ["Lead Capture", "Doc Collection", "Ops Review", "Installation Specs", "Final Review", "Onboarded"].includes(t.currentStage as string)
      );
      const hasLegacyDiscoms = parsed.some(t => t.discom === "UPPCL" || t.discom === "RVUNL");
      const missingEscalationTickets = !parsed.some(t => t.id === "TKT-040");
      if (hasOldStages || hasLegacyDiscoms || missingEscalationTickets) {
        localStorage.setItem(RBAC_TICKETS_KEY, JSON.stringify(MOCK_TICKETS));
        return [...MOCK_TICKETS];
      }
      // Migrate old tickets missing new fields
      return parsed.map(t => ({
        ...t,
        discom: t.discom || STATE_DISCOM_MAP[t.state] || "Unknown",
        reassignmentHistory: t.reassignmentHistory || [],
      }));
    } catch { /* fallthrough */ }
  }
  localStorage.setItem(RBAC_TICKETS_KEY, JSON.stringify(MOCK_TICKETS));
  return [...MOCK_TICKETS];
}

export function saveTickets(tickets: OnboardingTicket[]) {
  localStorage.setItem(RBAC_TICKETS_KEY, JSON.stringify(tickets));
}

export function advanceTicketStage(
  tickets: OnboardingTicket[],
  ticketId: string,
  newStage: TicketStage,
  note: string,
  employeeId: string,
  employeeName: string,
  followUpDate?: string
): OnboardingTicket[] {
  const next = tickets.map(t => {
    if (t.id !== ticketId) return t;
    const now = new Date().toISOString();
    const updatedHistory = t.stageHistory.map(h =>
      h.stage === t.currentStage && !h.exitedAt ? { ...h, exitedAt: now } : h
    );
    updatedHistory.push({ stage: newStage, enteredAt: now, changedBy: employeeId });
    const actionNote: ActionNote = {
      id: `AN-${Date.now()}`,
      ticketId,
      employeeId,
      employeeName,
      note,
      fromStage: t.currentStage,
      toStage: newStage,
      timestamp: now,
      followUpDate,
    };
    return {
      ...t,
      currentStage: newStage,
      lastStageChangeAt: now,
      stageHistory: updatedHistory,
      actionNotes: [...t.actionNotes, actionNote],
    };
  });
  // Mirror to consumer-facing onboarding store + drop bell notification.
  try {
    // Lazy import to avoid pulling browser-only modules during SSR / tests.
    import("./onboardingRequests").then(({ syncOnboardingFromTicket }) => {
      syncOnboardingFromTicket(ticketId, newStage);
    });
  } catch { /* noop */ }
  return next;
}

export function addRemarkToTicket(
  tickets: OnboardingTicket[],
  ticketId: string,
  remark: string,
  employeeId: string,
  employeeName: string,
): OnboardingTicket[] {
  return tickets.map(t => {
    if (t.id !== ticketId) return t;
    const now = new Date().toISOString();
    const actionNote: ActionNote = {
      id: `AN-RMK-${Date.now()}`,
      ticketId,
      employeeId,
      employeeName,
      note: remark,
      fromStage: t.currentStage,
      toStage: t.currentStage,
      timestamp: now,
    };
    return { ...t, actionNotes: [...t.actionNotes, actionNote] };
  });
}

export function reassignTicket(
  tickets: OnboardingTicket[],
  ticketId: string,
  newAssigneeId: string,
  newAssigneeName: string,
  reason?: string,
  changedBy?: string
): OnboardingTicket[] {
  return tickets.map(t => {
    if (t.id !== ticketId) return t;
    const now = new Date().toISOString();
    const historyEntry: ReassignmentHistoryEntry = {
      fromCrmId: t.assigneeId,
      fromCrmName: t.assigneeName,
      toCrmId: newAssigneeId,
      toCrmName: newAssigneeName,
      reason: reason || "No reason specified",
      timestamp: now,
      changedBy: changedBy || "Manager",
    };
    const actionNote: ActionNote = {
      id: `AN-REASSIGN-${Date.now()}`,
      ticketId,
      employeeId: changedBy || "Manager",
      employeeName: "Manager",
      note: `Reassigned from ${t.assigneeName} to ${newAssigneeName}. Reason: ${reason || "Not specified"}`,
      fromStage: t.currentStage,
      toStage: t.currentStage,
      timestamp: now,
    };
    return {
      ...t,
      assigneeId: newAssigneeId,
      assigneeName: newAssigneeName,
      reassignmentReason: reason,
      reassignmentHistory: [...(t.reassignmentHistory || []), historyEntry],
      actionNotes: [...t.actionNotes, actionNote],
    };
  });
}

export function setTATBreachReason(
  tickets: OnboardingTicket[],
  ticketId: string,
  reason: string,
  employeeId: string,
  employeeName: string
): OnboardingTicket[] {
  return tickets.map(t => {
    if (t.id !== ticketId) return t;
    const now = new Date().toISOString();
    const actionNote: ActionNote = {
      id: `AN-TAT-${Date.now()}`,
      ticketId,
      employeeId,
      employeeName,
      note: `TAT breach reason logged: ${reason}`,
      fromStage: t.currentStage,
      toStage: t.currentStage,
      timestamp: now,
    };
    return {
      ...t,
      tatBreachReason: reason,
      actionNotes: [...t.actionNotes, actionNote],
    };
  });
}

// ── Sales Role Persistence ──

const SALES_ROLE_KEY = "salesHierarchyRole";
const SALES_STATE_KEY = "salesAssignedState";
const SALES_REGION_KEY = "salesAssignedRegion";
const SALES_EMPLOYEE_ID_KEY = "salesEmployeeId";

export function setSalesRoleData(role: SalesRole, state: string, region: string, employeeId: string) {
  localStorage.setItem(SALES_ROLE_KEY, role);
  localStorage.setItem(SALES_STATE_KEY, state);
  localStorage.setItem(SALES_REGION_KEY, region);
  localStorage.setItem(SALES_EMPLOYEE_ID_KEY, employeeId);
}

export function getSalesRoleData() {
  return {
    salesRole: (localStorage.getItem(SALES_ROLE_KEY) || "sales_crm") as SalesRole,
    assignedState: localStorage.getItem(SALES_STATE_KEY) || "",
    assignedRegion: localStorage.getItem(SALES_REGION_KEY) || "",
    employeeId: localStorage.getItem(SALES_EMPLOYEE_ID_KEY) || "",
  };
}

export function clearSalesRoleData() {
  localStorage.removeItem(SALES_ROLE_KEY);
  localStorage.removeItem(SALES_STATE_KEY);
  localStorage.removeItem(SALES_REGION_KEY);
  localStorage.removeItem(SALES_EMPLOYEE_ID_KEY);
}

// ── State Breakdown (Regional Head) ──

export interface StateBreakdown {
  state: string;
  total: number;
  onboarded: number;
  inProgress: number;
  stuck: number;
  totalLoadMW: number;
  onboardedLoadMW: number;
  avgTAT: number;
  status: "Good" | "Warning" | "Critical";
}

export function getStateBreakdown(tickets: OnboardingTicket[]): StateBreakdown[] {
  const map: Record<string, OnboardingTicket[]> = {};
  for (const t of tickets) {
    if (!map[t.state]) map[t.state] = [];
    map[t.state].push(t);
  }
  return Object.entries(map).map(([state, stateTickets]) => {
    const onboarded = stateTickets.filter(t => t.currentStage === "Active");
    const active = stateTickets.filter(t => t.currentStage !== "Active");
    const stuck = active.filter(t => getHoursInCurrentStage(t) > STAGE_TAT_HOURS);
    const totalLoadMW = stateTickets.reduce((s, t) => s + t.sanctionedLoadMW, 0);
    const onboardedLoadMW = onboarded.reduce((s, t) => s + t.sanctionedLoadMW, 0);
    const avgTAT = active.length > 0
      ? Math.round(active.reduce((s, t) => s + getDaysInCurrentStage(t), 0) / active.length)
      : 0;
    const stuckPct = stateTickets.length > 0 ? (stuck.length / stateTickets.length) * 100 : 0;
    const status: "Good" | "Warning" | "Critical" = stuckPct > 30 ? "Critical" : stuckPct > 10 ? "Warning" : "Good";
    return { state, total: stateTickets.length, onboarded: onboarded.length, inProgress: active.length - stuck.length, stuck: stuck.length, totalLoadMW, onboardedLoadMW, avgTAT, status };
  }).sort((a, b) => b.totalLoadMW - a.totalLoadMW);
}

// ── State Head Performance (Regional Head) ──

export interface StateHeadPerformance {
  name: string;
  id: string;
  state: string;
  customersManaged: number;
  onboarded: number;
  pipeline: number;
  stuck: number;
  loadMW: number;
  conversionPct: number;
  avgTAT: number;
  status: "Good" | "Warning" | "Critical";
}

export function getStateHeadPerformance(tickets: OnboardingTicket[], employees: SalesEmployee[]): StateHeadPerformance[] {
  const stateHeads = employees.filter(e => e.salesRole === "state_head");
  return stateHeads.map(sh => {
    const stateTickets = tickets.filter(t => t.state === sh.assignedState);
    const onboarded = stateTickets.filter(t => t.currentStage === "Active");
    const active = stateTickets.filter(t => t.currentStage !== "Active");
    const stuck = active.filter(t => getHoursInCurrentStage(t) > STAGE_TAT_HOURS);
    const pipeline = active.length - stuck.length;
    const loadMW = stateTickets.reduce((s, t) => s + t.sanctionedLoadMW, 0);
    const conversionPct = stateTickets.length > 0 ? Math.round((onboarded.length / stateTickets.length) * 100) : 0;
    const avgTAT = active.length > 0 ? Math.round(active.reduce((s, t) => s + getDaysInCurrentStage(t), 0) / active.length) : 0;
    const stuckPct = stateTickets.length > 0 ? (stuck.length / stateTickets.length) * 100 : 0;
    const status: "Good" | "Warning" | "Critical" = stuckPct > 30 ? "Critical" : stuckPct > 10 ? "Warning" : "Good";
    return { name: sh.name, id: sh.id, state: sh.assignedState, customersManaged: stateTickets.length, onboarded: onboarded.length, pipeline, stuck: stuck.length, loadMW, conversionPct, avgTAT, status };
  });
}

// ── State Reallocation Alerts ──

export interface StateReallocationAlert {
  state: string;
  stuckCount: number;
  avgTAT: number;
  stateHeadName: string;
}

export function getStateReallocationAlerts(tickets: OnboardingTicket[], employees: SalesEmployee[]): StateReallocationAlert[] {
  const stateHeads = employees.filter(e => e.salesRole === "state_head");
  const alerts: StateReallocationAlert[] = [];
  for (const sh of stateHeads) {
    const stateTickets = tickets.filter(t => t.state === sh.assignedState && t.currentStage !== "Active");
    const stuck = stateTickets.filter(t => getHoursInCurrentStage(t) > STAGE_TAT_HOURS);
    const avgTAT = stateTickets.length > 0 ? Math.round(stateTickets.reduce((s, t) => s + getHoursInCurrentStage(t), 0) / stateTickets.length) : 0;
    if (stuck.length > 3 || avgTAT > 60) {
      alerts.push({ state: sh.assignedState, stuckCount: stuck.length, avgTAT, stateHeadName: sh.name });
    }
  }
  return alerts;
}

// ══════════════════════════════════════════════════
// ── Sales Head: National God-Mode Analytics ──
// ══════════════════════════════════════════════════

// ── Region Breakdown ──

export interface RegionBreakdown {
  region: string;
  total: number;
  onboarded: number;
  inProgress: number;
  stuck: number;
  totalLoadMW: number;
  onboardedLoadMW: number;
  avgTAT: number;
  status: "Good" | "Warning" | "Critical";
  states: StateBreakdown[];
}

export function getRegionBreakdown(tickets: OnboardingTicket[]): RegionBreakdown[] {
  return Object.entries(REGIONS).map(([region, regionStates]) => {
    const regionTickets = tickets.filter(t => t.region === region);
    const stateData = getStateBreakdown(regionTickets);
    const onboarded = regionTickets.filter(t => t.currentStage === "Active");
    const active = regionTickets.filter(t => t.currentStage !== "Active");
    const stuck = active.filter(t => getHoursInCurrentStage(t) > STAGE_TAT_HOURS);
    const totalLoadMW = regionTickets.reduce((s, t) => s + t.sanctionedLoadMW, 0);
    const onboardedLoadMW = onboarded.reduce((s, t) => s + t.sanctionedLoadMW, 0);
    const avgTAT = active.length > 0
      ? Math.round(active.reduce((s, t) => s + getDaysInCurrentStage(t), 0) / active.length)
      : 0;
    const stuckPct = regionTickets.length > 0 ? (stuck.length / regionTickets.length) * 100 : 0;
    const status: "Good" | "Warning" | "Critical" = stuckPct > 30 ? "Critical" : stuckPct > 10 ? "Warning" : "Good";
    return { region, total: regionTickets.length, onboarded: onboarded.length, inProgress: active.length - stuck.length, stuck: stuck.length, totalLoadMW, onboardedLoadMW, avgTAT, status, states: stateData };
  }).sort((a, b) => b.totalLoadMW - a.totalLoadMW);
}

// ── Critical Alerts (National) ──

export interface CriticalAlert {
  message: string;
  severity: "warning" | "critical";
  region?: string;
  state?: string;
}

export function getCriticalAlerts(tickets: OnboardingTicket[]): CriticalAlert[] {
  const alerts: CriticalAlert[] = [];
  const regions = getRegionBreakdown(tickets);
  for (const r of regions) {
    if (r.stuck > 3) alerts.push({ message: `${r.region}: ${r.stuck} cases stuck >48h`, severity: "critical", region: r.region });
    for (const s of r.states) {
      if (s.avgTAT > 3) alerts.push({ message: `${s.state}: Avg TAT ${s.avgTAT}d`, severity: "warning", region: r.region, state: s.state });
      const conv = s.total > 0 ? Math.round((s.onboarded / s.total) * 100) : 100;
      if (conv < 40 && s.total >= 2) alerts.push({ message: `${s.state}: Low conversion (${conv}%)`, severity: "warning", region: r.region, state: s.state });
    }
    // CRM overload check
    const regionCRMs = MOCK_EMPLOYEES.filter(e => e.salesRole === "sales_crm" && e.assignedRegion === r.region);
    for (const crm of regionCRMs) {
      const crmTickets = tickets.filter(t => t.assigneeId === crm.id && t.currentStage !== "Active");
      if (crmTickets.length > 4) alerts.push({ message: `${r.region}: CRM overload (${crm.name} — ${crmTickets.length} active)`, severity: "warning", region: r.region });
    }
  }
  return alerts.sort((a, b) => (a.severity === "critical" ? 0 : 1) - (b.severity === "critical" ? 0 : 1));
}

// ── Top vs Bottom Performers ──

export interface PerformerEntry {
  name: string;
  metric: string;
  level: "region" | "state" | "crm";
}

export interface TopBottomPerformers {
  top: PerformerEntry[];
  bottom: PerformerEntry[];
}

export function getTopBottomPerformers(tickets: OnboardingTicket[]): TopBottomPerformers {
  const regions = getRegionBreakdown(tickets);
  const states = getStateBreakdown(tickets);
  const crms = getCRMPerformanceAll(tickets);

  const top: PerformerEntry[] = [];
  const bottom: PerformerEntry[] = [];

  if (regions.length > 0) {
    const bestRegion = [...regions].sort((a, b) => b.onboarded - a.onboarded)[0];
    const worstRegion = [...regions].sort((a, b) => b.stuck - a.stuck)[0];
    top.push({ name: bestRegion.region, metric: `${bestRegion.onboarded} onboarded`, level: "region" });
    if (worstRegion.stuck > 0) bottom.push({ name: worstRegion.region, metric: `${worstRegion.stuck} stuck`, level: "region" });
  }
  if (states.length > 0) {
    const bestState = [...states].sort((a, b) => b.onboarded - a.onboarded)[0];
    const worstState = [...states].sort((a, b) => b.stuck - a.stuck)[0];
    top.push({ name: bestState.state, metric: `${bestState.onboarded} onboarded`, level: "state" });
    if (worstState.stuck > 0) bottom.push({ name: worstState.state, metric: `${worstState.stuck} stuck`, level: "state" });
  }
  if (crms.length > 0) {
    const bestCRM = [...crms].sort((a, b) => b.conversionPct - a.conversionPct)[0];
    const worstCRM = [...crms].sort((a, b) => a.conversionPct - b.conversionPct)[0];
    top.push({ name: bestCRM.name, metric: `${bestCRM.conversionPct}% conv`, level: "crm" });
    bottom.push({ name: worstCRM.name, metric: `${worstCRM.conversionPct}% conv`, level: "crm" });
  }

  return { top, bottom };
}

// ── CRM Performance (All visible) ──

export interface CRMPerformance {
  id: string;
  name: string;
  state: string;
  region: string;
  assignedCustomers: number;
  onboarded: number;
  pipeline: number;
  stuck: number;
  totalLoadMW: number;
  avgTAT: number;
  conversionPct: number;
}

export function getCRMPerformanceAll(tickets: OnboardingTicket[]): CRMPerformance[] {
  const crms = MOCK_EMPLOYEES.filter(e => e.salesRole === "sales_crm");
  return crms.map(crm => {
    const crmTickets = tickets.filter(t => t.assigneeId === crm.id);
    const onboarded = crmTickets.filter(t => t.currentStage === "Active");
    const active = crmTickets.filter(t => t.currentStage !== "Active");
    const stuck = active.filter(t => getHoursInCurrentStage(t) > STAGE_TAT_HOURS);
    const pipeline = active.length - stuck.length;
    const totalLoadMW = crmTickets.reduce((s, t) => s + t.sanctionedLoadMW, 0);
    const avgTAT = active.length > 0 ? Math.round(active.reduce((s, t) => s + getDaysInCurrentStage(t), 0) / active.length) : 0;
    const conversionPct = crmTickets.length > 0 ? Math.round((onboarded.length / crmTickets.length) * 100) : 0;
    return { id: crm.id, name: crm.name, state: crm.assignedState, region: crm.assignedRegion, assignedCustomers: crmTickets.length, onboarded: onboarded.length, pipeline, stuck: stuck.length, totalLoadMW, avgTAT, conversionPct };
  }).filter(c => c.assignedCustomers > 0).sort((a, b) => b.conversionPct - a.conversionPct);
}

// ── Regional Head Performance ──

export interface RegionalHeadPerformance {
  name: string;
  id: string;
  region: string;
  statesManaged: number;
  customersManaged: number;
  onboarded: number;
  stuck: number;
  loadMW: number;
  conversionPct: number;
  avgTAT: number;
}

export function getRegionalHeadPerformance(tickets: OnboardingTicket[]): RegionalHeadPerformance[] {
  const rhs = MOCK_EMPLOYEES.filter(e => e.salesRole === "regional_head");
  return rhs.map(rh => {
    const regionTickets = tickets.filter(t => t.region === rh.assignedRegion);
    const onboarded = regionTickets.filter(t => t.currentStage === "Active");
    const active = regionTickets.filter(t => t.currentStage !== "Active");
    const stuck = active.filter(t => getHoursInCurrentStage(t) > STAGE_TAT_HOURS);
    const loadMW = regionTickets.reduce((s, t) => s + t.sanctionedLoadMW, 0);
    const conversionPct = regionTickets.length > 0 ? Math.round((onboarded.length / regionTickets.length) * 100) : 0;
    const avgTAT = active.length > 0 ? Math.round(active.reduce((s, t) => s + getDaysInCurrentStage(t), 0) / active.length) : 0;
    const statesManaged = REGIONS[rh.assignedRegion]?.length || 0;
    return { name: rh.name, id: rh.id, region: rh.assignedRegion, statesManaged, customersManaged: regionTickets.length, onboarded: onboarded.length, stuck: stuck.length, loadMW, conversionPct, avgTAT };
  });
}

// ── Reassignment level types for Sales Head ──

export const REASSIGNMENT_LEVELS = [
  { value: "crm_to_crm", label: "CRM → CRM" },
  { value: "sh_to_sh", label: "State Head → State Head" },
  { value: "cross_region", label: "Cross-Region Support" },
] as const;

export const ESCALATION_OVERRIDE_REASONS = [
  "Performance issue",
  "Customer escalation",
  "TAT breach override",
  "Workload balancing",
  "Management decision",
  "Other",
] as const;

// ── Ticket Status Change (Active/Parked/Escalated) with mandatory note ──

export function changeTicketStatus(
  tickets: OnboardingTicket[],
  ticketId: string,
  newStatus: OnboardingTicketStatus,
  reason: string,
  employeeId: string,
  employeeName: string
): OnboardingTicket[] {
  return tickets.map(t => {
    if (t.id !== ticketId) return t;
    const now = new Date().toISOString();
    const actionNote: ActionNote = {
      id: `AN-STATUS-${Date.now()}`,
      ticketId,
      employeeId,
      employeeName,
      note: `Status changed from "${t.status}" to "${newStatus}". Reason: ${reason}`,
      fromStage: t.currentStage,
      toStage: t.currentStage,
      timestamp: now,
    };
    return {
      ...t,
      status: newStatus,
      actionNotes: [...t.actionNotes, actionNote],
    };
  });
}

// ── CRM Pipeline Stages (now 1:1 with TICKET_STAGES) ──

export const CRM_PIPELINE_STAGES = TICKET_STAGES;

export type CRMPipelineStage = TicketStage;

export const STAGE_TO_PIPELINE: Record<TicketStage, CRMPipelineStage> = {
  "Customer Onboarding": "Customer Onboarding",
  "Contact Scheduled": "Contact Scheduled",
  "Demo Scheduled": "Demo Scheduled",
  "Document Collection": "Document Collection",
  "Document Review": "Document Review",
  "Ready for Installation": "Ready for Installation",
  "Installed": "Installed",
  "Active": "Active",
};

export const CRM_TASK_STATUSES = ["In Progress", "On Hold", "Done", "Dropped"] as const;
export type CRMTaskStatus = (typeof CRM_TASK_STATUSES)[number];

export function isDroppedAllowed(currentStage: TicketStage | CRMPipelineStage): boolean {
  const notDroppable: (TicketStage | CRMPipelineStage)[] = ["Active", "Installed"];
  return !notDroppable.includes(currentStage);
}

// ══════════════════════════════════════════════════════
// ── Customer Support Tickets (Post-Onboarding) ──
// ══════════════════════════════════════════════════════

// Standardized categories — must match consumer Raise Request modal exactly
export type SupportTicketCategory =
  | "consumer_factory_info"
  | "power_connection"
  | "business_identity"
  | "trader_info"
  | "general_request";

export const SUPPORT_CATEGORY_LABELS: Record<SupportTicketCategory, string> = {
  consumer_factory_info: "Company Details",
  power_connection: "Power Connection",
  business_identity: "Company Identity",
  trader_info: "Trader Information",
  general_request: "General Request",
};

export type SupportTicketPriority = "high" | "medium" | "low";
export type SupportTicketStatus = "open" | "in_progress" | "awaiting_customer" | "resolved" | "closed";

export const SUPPORT_STATUS_LABELS: Record<SupportTicketStatus, string> = {
  open: "Open",
  in_progress: "In Progress",
  awaiting_customer: "Awaiting Customer",
  resolved: "Resolved",
  closed: "Closed",
};

export interface CustomerSupportTicket {
  id: string;
  ticketNumber: string;
  customerId: string; // matches OnboardingTicket.id
  customerName: string;
  assigneeId: string;
  assigneeName: string;
  category: SupportTicketCategory;
  subject: string;
  description: string;
  priority: SupportTicketPriority;
  status: SupportTicketStatus;
  state: string;
  region: string;
  discom: string;
  createdAt: string;
  updatedAt: string;
  resolvedAt?: string;
  remarks: string[];
}

const SUPPORT_TICKETS_KEY = "salesCustomerSupportTickets";

const seedSupportTickets = (): CustomerSupportTicket[] => {
  const now = new Date();
  const hoursAgo = (h: number) => new Date(now.getTime() - h * 3600000).toISOString();
  const daysAgo = (d: number) => new Date(now.getTime() - d * 86400000).toISOString();

  return [
    {
      id: "CST-001", ticketNumber: "SUP-2026-001",
      customerId: "TKT-010", customerName: "Ultratech Cement",
      assigneeId: "CRM-002", assigneeName: "Rahul Verma",
      category: "general_request", subject: "Incorrect energy units in March invoice",
      description: "Customer reports discrepancy in billed MU vs actual consumption as per their meter reading for March 2026.",
      priority: "high", status: "in_progress",
      state: "Uttar Pradesh", region: "North", discom: "DVVNL",
      createdAt: daysAgo(2), updatedAt: hoursAgo(4),
      remarks: ["Verified with Ops team — investigating meter data mismatch", "Requested customer to share their meter reading photo"],
    },
    {
      id: "CST-002", ticketNumber: "SUP-2026-002",
      customerId: "TKT-013", customerName: "ACC Limited",
      assigneeId: "CRM-001", assigneeName: "Nidhi Sharma",
      category: "power_connection", subject: "Meter showing error code E04",
      description: "Customer's ProLT meter is displaying error E04 since yesterday. Energy readings have stopped.",
      priority: "high", status: "open",
      state: "Uttar Pradesh", region: "North", discom: "PVVNL",
      createdAt: hoursAgo(6), updatedAt: hoursAgo(6),
      remarks: [],
    },
    {
      id: "CST-003", ticketNumber: "SUP-2026-003",
      customerId: "TKT-014", customerName: "Ambuja Cements",
      assigneeId: "CRM-001", assigneeName: "Nidhi Sharma",
      category: "power_connection", subject: "Load enhancement request from 19 MW to 25 MW",
      description: "Customer expanding plant capacity. Wants to increase sanctioned load from 19 MW to 25 MW. Needs revised OA agreement.",
      priority: "medium", status: "in_progress",
      state: "Uttar Pradesh", region: "North", discom: "MVVNL",
      createdAt: daysAgo(5), updatedAt: daysAgo(1),
      remarks: ["Forwarded to Ops for feasibility check", "Ops confirmed — new NOC required from UPPCL for enhanced load"],
    },
    {
      id: "CST-004", ticketNumber: "SUP-2026-004",
      customerId: "TKT-015", customerName: "Dalmia Bharat Ltd",
      assigneeId: "CRM-002", assigneeName: "Rahul Verma",
      category: "general_request", subject: "GST input credit mismatch on Feb invoice",
      description: "Customer's CA flagged GSTIN mismatch on our invoice. Needs corrected invoice for Feb 2026.",
      priority: "medium", status: "awaiting_customer",
      state: "Uttar Pradesh", region: "North", discom: "DVVNL",
      createdAt: daysAgo(3), updatedAt: hoursAgo(12),
      remarks: ["Generated corrected invoice with updated GSTIN", "Awaiting customer confirmation of corrected details"],
    },
    {
      id: "CST-005", ticketNumber: "SUP-2026-005",
      customerId: "TKT-016", customerName: "Mahindra Steel Service",
      assigneeId: "CRM-004", assigneeName: "Vikram Joshi",
      category: "power_connection", subject: "Power quality issue — voltage fluctuation",
      description: "Customer experiencing voltage dips during peak hours (6-9 PM). Affecting production quality.",
      priority: "high", status: "in_progress",
      state: "Maharashtra", region: "West", discom: "MSEDCL",
      createdAt: daysAgo(1), updatedAt: hoursAgo(3),
      remarks: ["Coordinating with MSEDCL for grid-side investigation", "Scheduled field visit for tomorrow"],
    },
    {
      id: "CST-006", ticketNumber: "SUP-2026-006",
      customerId: "TKT-017", customerName: "Bajaj Auto Components",
      assigneeId: "CRM-005", assigneeName: "Priya Patel",
      category: "general_request", subject: "Request for monthly savings report format change",
      description: "Customer wants the monthly savings report in Excel format instead of PDF.",
      priority: "low", status: "resolved",
      state: "Gujarat", region: "West", discom: "UGVCL",
      createdAt: daysAgo(7), updatedAt: daysAgo(2), resolvedAt: daysAgo(2),
      remarks: ["Confirmed with Ops — can provide Excel format", "Shared updated template with customer. Issue resolved"],
    },
    {
      id: "CST-007", ticketNumber: "SUP-2026-007",
      customerId: "TKT-018", customerName: "Ashok Leyland Plant",
      assigneeId: "CRM-006", assigneeName: "Arun Kumar",
      category: "power_connection", subject: "Tariff category change request — HT to EHT",
      description: "Customer upgrading transformer. Needs tariff reclassification from HT-Industrial to EHT.",
      priority: "medium", status: "open",
      state: "Tamil Nadu", region: "South", discom: "TANGEDCO",
      createdAt: hoursAgo(18), updatedAt: hoursAgo(18),
      remarks: [],
    },
    {
      id: "CST-008", ticketNumber: "SUP-2026-008",
      customerId: "TKT-024", customerName: "JSW Energy Plant",
      assigneeId: "CRM-004", assigneeName: "Vikram Joshi",
      category: "general_request", subject: "Duplicate charges in April billing",
      description: "Customer billed twice for scheduling charges in April. Needs credit note.",
      priority: "high", status: "open",
      state: "Maharashtra", region: "West", discom: "MSEDCL",
      createdAt: hoursAgo(2), updatedAt: hoursAgo(2),
      remarks: [],
    },
    {
      id: "CST-009", ticketNumber: "SUP-2026-009",
      customerId: "TKT-020", customerName: "Havells India Ltd",
      assigneeId: "CRM-003", assigneeName: "Sneha Gupta",
      category: "power_connection", subject: "Meter communication failure since 2 days",
      description: "ProLT meter not sending data to portal for last 48 hours. Customer can see local display working.",
      priority: "high", status: "in_progress",
      state: "Rajasthan", region: "North", discom: "JVVNL",
      createdAt: daysAgo(2), updatedAt: hoursAgo(8),
      remarks: ["Checked SIM connectivity — network issue confirmed", "Replacement SIM dispatched via courier"],
    },
    {
      id: "CST-010", ticketNumber: "SUP-2026-010",
      customerId: "TKT-029", customerName: "Hindalco Copper Division",
      assigneeId: "CRM-001", assigneeName: "Nidhi Sharma",
      category: "general_request", subject: "Annual contract renewal discussion",
      description: "Customer's OA agreement expires in 45 days. Wants to discuss renewal terms and possible rate renegotiation.",
      priority: "medium", status: "open",
      state: "Uttar Pradesh", region: "North", discom: "KESCO",
      createdAt: daysAgo(1), updatedAt: daysAgo(1),
      remarks: [],
    },
  ];
};

export function loadSupportTickets(): CustomerSupportTicket[] {
  const stored = localStorage.getItem(SUPPORT_TICKETS_KEY);
  if (stored) {
    try {
      const parsed = JSON.parse(stored) as CustomerSupportTicket[];
      // Force re-seed if discom field missing OR legacy categories detected
      const validCategories = new Set(["consumer_factory_info", "power_connection", "business_identity", "trader_info", "general_request"]);
      const needsReseed =
        parsed.length > 0 && (!parsed[0].discom || !validCategories.has(parsed[0].category as string));
      if (!needsReseed) return parsed;
    } catch { /* fallthrough */ }
  }
  const tickets = seedSupportTickets();
  localStorage.setItem(SUPPORT_TICKETS_KEY, JSON.stringify(tickets));
  return tickets;
}

export function saveSupportTickets(tickets: CustomerSupportTicket[]) {
  localStorage.setItem(SUPPORT_TICKETS_KEY, JSON.stringify(tickets));
}

export function getVisibleSupportTickets(
  tickets: CustomerSupportTicket[],
  role: SalesRole,
  employeeId: string,
  assignedState: string,
  assignedRegion: string
): CustomerSupportTicket[] {
  switch (role) {
    case "sales_crm":
      return tickets.filter(t => t.assigneeId === employeeId);
    case "state_head":
      return tickets.filter(t => t.state === assignedState);
    case "regional_head":
      return tickets.filter(t => t.region === assignedRegion);
    case "sales_head":
      return tickets;
    default:
      return [];
  }
}

export function updateSupportTicketStatus(
  tickets: CustomerSupportTicket[],
  ticketId: string,
  newStatus: SupportTicketStatus,
  remark?: string
): CustomerSupportTicket[] {
  return tickets.map(t => {
    if (t.id !== ticketId) return t;
    const now = new Date().toISOString();
    return {
      ...t,
      status: newStatus,
      updatedAt: now,
      resolvedAt: newStatus === "resolved" || newStatus === "closed" ? now : t.resolvedAt,
      remarks: remark ? [...t.remarks, remark] : t.remarks,
    };
  });
}
