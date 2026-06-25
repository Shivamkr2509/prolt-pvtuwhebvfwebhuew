// Operations & Trade Command Center — RBAC Data Layer

export type OpsRole = "ops_head" | "ptp_state_head" | "ops_crm" | "field_maintenance";

export const OPS_ROLE_LABELS: Record<OpsRole, string> = {
  ops_head: "Operations Head",
  ptp_state_head: "PTP / State Head",
  ops_crm: "Operations CRM",
  field_maintenance: "Field Maintenance",
};

// ── OA Application Journey Stages ──

export const OA_STAGES = [
  "Application Received",
  "Document Internal Review",
  "NOC Application Filed",
  "Awaiting Utility Approval",
  "Agreement Signing & Payment",
  "Account Set-up & Validated",
  "Active Trading State",
] as const;

export type OAStage = (typeof OA_STAGES)[number];

export const OA_STAGE_TAT_DAYS: Record<OAStage, number> = {
  "Application Received": 0,
  "Document Internal Review": 3,
  "NOC Application Filed": 5,
  "Awaiting Utility Approval": 30,
  "Agreement Signing & Payment": 7,
  "Account Set-up & Validated": 3,
  "Active Trading State": 0, // terminal
};

// ── Field Maintenance Stages ──

export const FIELD_STAGES = [
  "Survey Scheduled",
  "Survey Completed",
  "Equipment Dispatched",
  "Installation & Setup",
  "Validation & Comms Check",
  "Closed",
] as const;

export type FieldStage = (typeof FIELD_STAGES)[number];

export const FIELD_STAGE_TAT_DAYS: Record<FieldStage, number> = {
  "Survey Scheduled": 0,
  "Survey Completed": 2,
  "Equipment Dispatched": 0,
  "Installation & Setup": 1,
  "Validation & Comms Check": 2,
  "Closed": 0,
};

// ── Interfaces ──

export interface OpsStageHistoryEntry {
  stage: OAStage;
  enteredAt: string;
  exitedAt?: string;
  changedBy: string;
}

export interface OpsActionNote {
  id: string;
  ticketId: string;
  employeeId: string;
  employeeName: string;
  note: string;
  fromStage: OAStage;
  toStage: OAStage;
  timestamp: string;
  isRCA?: boolean;
}

export interface OpsReassignmentEntry {
  fromCrmId: string;
  fromCrmName: string;
  toCrmId: string;
  toCrmName: string;
  reason: string;
  timestamp: string;
  changedBy: string;
}

export type OpsTicketStatus = "Active" | "Breached" | "Reallocated" | "Completed";

export interface OpsTicket {
  id: string;
  customerName: string;
  currentStage: OAStage;
  assigneeId: string;
  assigneeName: string;
  ptpId: string;
  ptpName: string;
  createdDate: string;
  lastStageChangeAt: string;
  status: OpsTicketStatus;
  state: string;
  discom: string;
  sanctionedLoadMW: number;
  installationVoltage?: string;
  meterPhase?: string;
  meterNumber?: string;
  consumerNumber?: string;
  stageHistory: OpsStageHistoryEntry[];
  actionNotes: OpsActionNote[];
  reassignmentHistory: OpsReassignmentEntry[];
  fieldTicketId?: string;
  tatBreachReason?: string;
  rcaNote?: string;
}

// ── Field Ticket ──

export interface FieldStageHistoryEntry {
  stage: FieldStage;
  enteredAt: string;
  exitedAt?: string;
  changedBy: string;
}

export interface FieldTicket {
  id: string;
  parentTicketId: string;
  customerName: string;
  currentStage: FieldStage;
  assigneeId: string;
  assigneeName: string;
  createdDate: string;
  lastStageChangeAt: string;
  address: string;
  state: string;
  discom: string;
  taskType: "Survey" | "Installation" | "Validation";
  meterDetails?: {
    installationVoltage?: string;
    meterPhase?: string;
    meterNumber?: string;
  };
  sitePhotoUrl?: string;
  stageHistory: FieldStageHistoryEntry[];
  notes: string[];
  status: "Active" | "Completed";
}

// ── Employee Types ──

export interface OpsEmployee {
  id: string;
  name: string;
  opsRole: OpsRole;
  assignedState: string;
  email: string;
  available: boolean;
}

// ── Regions & States (shared) ──

export const OPS_REGIONS: Record<string, string[]> = {
  North: ["Uttar Pradesh", "Rajasthan", "Haryana", "Punjab"],
  South: ["Tamil Nadu", "Karnataka", "Andhra Pradesh", "Telangana"],
  West: ["Maharashtra", "Gujarat", "Madhya Pradesh"],
  East: ["West Bengal", "Odisha", "Bihar", "Jharkhand"],
};

export const OPS_ALL_STATES = Object.values(OPS_REGIONS).flat();

const STATE_DISCOM_MAP: Record<string, string[]> = {
  "Uttar Pradesh": ["UPPCL", "DVVNL", "PVVNL"],
  "Rajasthan": ["RVUNL", "JVVNL", "AVVNL"],
  "Haryana": ["UHBVN", "DHBVN"],
  "Punjab": ["PSPCL"],
  "Tamil Nadu": ["TANGEDCO"],
  "Karnataka": ["BESCOM", "MESCOM", "HESCOM"],
  "Andhra Pradesh": ["APSPDCL", "APEPDCL"],
  "Telangana": ["TSSPDCL", "TSNPDCL"],
  "Maharashtra": ["MSEDCL", "BEST", "AEML"],
  "Gujarat": ["UGVCL", "DGVCL", "MGVCL", "PGVCL"],
  "Madhya Pradesh": ["MPEB", "MPPKVVCL"],
  "West Bengal": ["WBSEDCL", "CESC"],
  "Odisha": ["TPCODL", "TPNODL", "TPSODL"],
  "Bihar": ["BSPHCL", "NBPDCL", "SBPDCL"],
  "Jharkhand": ["JBVNL"],
};

export function getDiscomsForState(state: string): string[] {
  return STATE_DISCOM_MAP[state] || [];
}

// ── Reassignment & RCA Reason Constants ──

export const OPS_REASSIGNMENT_REASONS = [
  "Non-Availability",
  "Workload balancing",
  "CRM on leave",
  "Performance issue",
  "Customer request",
  "Other",
] as const;

export const OPS_TAT_BREACH_REASONS = [
  "Utility delay",
  "Customer not responsive",
  "Documents pending from customer",
  "Internal review backlog",
  "Technical issue",
  "Holiday/Weekend",
  "Other",
] as const;

// ── Mock Employees ──

export const OPS_MOCK_EMPLOYEES: OpsEmployee[] = [
  { id: "OPS-HEAD-001", name: "Vikram Singh", opsRole: "ops_head", assignedState: "", email: "vikram.singh@prolt.com", available: true },
  { id: "PTP-001", name: "Rajesh Kumar", opsRole: "ptp_state_head", assignedState: "Uttar Pradesh", email: "rajesh.k@prolt.com", available: true },
  { id: "PTP-002", name: "Sunita Reddy", opsRole: "ptp_state_head", assignedState: "Maharashtra", email: "sunita.r@prolt.com", available: true },
  { id: "PTP-003", name: "Anand Iyer", opsRole: "ptp_state_head", assignedState: "Tamil Nadu", email: "anand.i@prolt.com", available: true },
  { id: "PTP-004", name: "Meera Desai", opsRole: "ptp_state_head", assignedState: "Gujarat", email: "meera.d@prolt.com", available: true },
  { id: "OPS-CRM-001", name: "Pooja Tiwari", opsRole: "ops_crm", assignedState: "Uttar Pradesh", email: "pooja.t@prolt.com", available: true },
  { id: "OPS-CRM-002", name: "Sanjay Mehta", opsRole: "ops_crm", assignedState: "Uttar Pradesh", email: "sanjay.m@prolt.com", available: true },
  { id: "OPS-CRM-003", name: "Kavitha Nair", opsRole: "ops_crm", assignedState: "Maharashtra", email: "kavitha.n@prolt.com", available: true },
  { id: "OPS-CRM-004", name: "Amit Saxena", opsRole: "ops_crm", assignedState: "Tamil Nadu", email: "amit.s@prolt.com", available: true },
  { id: "OPS-CRM-005", name: "Divya Sharma", opsRole: "ops_crm", assignedState: "Gujarat", email: "divya.s@prolt.com", available: true },
  { id: "FM-001", name: "Raju Prasad", opsRole: "field_maintenance", assignedState: "Uttar Pradesh", email: "raju.p@prolt.com", available: true },
  { id: "FM-002", name: "Ganesh Patil", opsRole: "field_maintenance", assignedState: "Maharashtra", email: "ganesh.p@prolt.com", available: true },
  { id: "FM-003", name: "Subramaniam K", opsRole: "field_maintenance", assignedState: "Tamil Nadu", email: "subra.k@prolt.com", available: true },
  { id: "FM-004", name: "Kiran Patel", opsRole: "field_maintenance", assignedState: "Gujarat", email: "kiran.p@prolt.com", available: true },
];

// ── Mock Data Helpers ──

const now = new Date();
const daysAgo = (d: number) => new Date(now.getTime() - d * 86400000).toISOString();
const hoursAgo = (h: number) => new Date(now.getTime() - h * 3600000).toISOString();

// ── Mock OA Tickets ──

export const OPS_MOCK_TICKETS: OpsTicket[] = [
  {
    id: "OA-001", customerName: "Shree Cement Ltd", currentStage: "Document Internal Review", assigneeId: "OPS-CRM-001", assigneeName: "Pooja Tiwari",
    ptpId: "PTP-001", ptpName: "Rajesh Kumar", createdDate: daysAgo(6), lastStageChangeAt: daysAgo(4), status: "Breached",
    state: "Uttar Pradesh", discom: "UPPCL", sanctionedLoadMW: 15, installationVoltage: "33kV", meterPhase: "3-Phase",
    stageHistory: [
      { stage: "Application Received", enteredAt: daysAgo(6), exitedAt: daysAgo(6), changedBy: "OPS-CRM-001" },
      { stage: "Document Internal Review", enteredAt: daysAgo(4), changedBy: "OPS-CRM-001" },
    ],
    actionNotes: [{ id: "ON-001", ticketId: "OA-001", employeeId: "OPS-CRM-001", employeeName: "Pooja Tiwari", note: "Sales handoff received. Docs forwarded to PTP for review.", fromStage: "Application Received", toStage: "Document Internal Review", timestamp: daysAgo(4) }],
    reassignmentHistory: [],
  },
  {
    id: "OA-002", customerName: "Bharat Forge Industries", currentStage: "NOC Application Filed", assigneeId: "OPS-CRM-002", assigneeName: "Sanjay Mehta",
    ptpId: "PTP-001", ptpName: "Rajesh Kumar", createdDate: daysAgo(12), lastStageChangeAt: daysAgo(3), status: "Active",
    state: "Uttar Pradesh", discom: "DVVNL", sanctionedLoadMW: 8, installationVoltage: "11kV",
    stageHistory: [
      { stage: "Application Received", enteredAt: daysAgo(12), exitedAt: daysAgo(12), changedBy: "OPS-CRM-002" },
      { stage: "Document Internal Review", enteredAt: daysAgo(12), exitedAt: daysAgo(8), changedBy: "PTP-001" },
      { stage: "NOC Application Filed", enteredAt: daysAgo(3), changedBy: "OPS-CRM-002" },
    ],
    actionNotes: [{ id: "ON-002", ticketId: "OA-002", employeeId: "OPS-CRM-002", employeeName: "Sanjay Mehta", note: "NOC filed with DVVNL. Tracking number: NOC-2024-1892", fromStage: "Document Internal Review", toStage: "NOC Application Filed", timestamp: daysAgo(3) }],
    reassignmentHistory: [],
  },
  {
    id: "OA-003", customerName: "Tata Steel Processing", currentStage: "Awaiting Utility Approval", assigneeId: "OPS-CRM-001", assigneeName: "Pooja Tiwari",
    ptpId: "PTP-001", ptpName: "Rajesh Kumar", createdDate: daysAgo(25), lastStageChangeAt: daysAgo(18), status: "Active",
    state: "Uttar Pradesh", discom: "UPPCL", sanctionedLoadMW: 22, installationVoltage: "33kV", meterPhase: "3-Phase", consumerNumber: "UP-100234",
    stageHistory: [
      { stage: "Application Received", enteredAt: daysAgo(25), exitedAt: daysAgo(25), changedBy: "OPS-CRM-001" },
      { stage: "Document Internal Review", enteredAt: daysAgo(25), exitedAt: daysAgo(22), changedBy: "PTP-001" },
      { stage: "NOC Application Filed", enteredAt: daysAgo(22), exitedAt: daysAgo(18), changedBy: "OPS-CRM-001" },
      { stage: "Awaiting Utility Approval", enteredAt: daysAgo(18), changedBy: "OPS-CRM-001" },
    ],
    actionNotes: [{ id: "ON-003", ticketId: "OA-003", employeeId: "OPS-CRM-001", employeeName: "Pooja Tiwari", note: "Utility feasibility study in progress. Expected response by next week.", fromStage: "NOC Application Filed", toStage: "Awaiting Utility Approval", timestamp: daysAgo(18) }],
    reassignmentHistory: [],
    fieldTicketId: "FT-001",
  },
  {
    id: "OA-004", customerName: "Reliance Jio Infra", currentStage: "Agreement Signing & Payment", assigneeId: "OPS-CRM-003", assigneeName: "Kavitha Nair",
    ptpId: "PTP-002", ptpName: "Sunita Reddy", createdDate: daysAgo(40), lastStageChangeAt: daysAgo(5), status: "Active",
    state: "Maharashtra", discom: "MSEDCL", sanctionedLoadMW: 18, installationVoltage: "33kV", meterPhase: "3-Phase",
    stageHistory: [
      { stage: "Application Received", enteredAt: daysAgo(40), exitedAt: daysAgo(40), changedBy: "OPS-CRM-003" },
      { stage: "Document Internal Review", enteredAt: daysAgo(40), exitedAt: daysAgo(37), changedBy: "PTP-002" },
      { stage: "NOC Application Filed", enteredAt: daysAgo(37), exitedAt: daysAgo(32), changedBy: "OPS-CRM-003" },
      { stage: "Awaiting Utility Approval", enteredAt: daysAgo(32), exitedAt: daysAgo(5), changedBy: "OPS-CRM-003" },
      { stage: "Agreement Signing & Payment", enteredAt: daysAgo(5), changedBy: "OPS-CRM-003" },
    ],
    actionNotes: [{ id: "ON-004", ticketId: "OA-004", employeeId: "OPS-CRM-003", employeeName: "Kavitha Nair", note: "Utility approval received. Agreement draft sent to customer.", fromStage: "Awaiting Utility Approval", toStage: "Agreement Signing & Payment", timestamp: daysAgo(5) }],
    reassignmentHistory: [],
    fieldTicketId: "FT-002",
  },
  {
    id: "OA-005", customerName: "Adani Green Energy", currentStage: "Account Set-up & Validated", assigneeId: "OPS-CRM-005", assigneeName: "Divya Sharma",
    ptpId: "PTP-004", ptpName: "Meera Desai", createdDate: daysAgo(55), lastStageChangeAt: daysAgo(2), status: "Active",
    state: "Gujarat", discom: "UGVCL", sanctionedLoadMW: 25, installationVoltage: "66kV", meterPhase: "3-Phase", consumerNumber: "GJ-500789",
    stageHistory: [
      { stage: "Application Received", enteredAt: daysAgo(55), exitedAt: daysAgo(55), changedBy: "OPS-CRM-005" },
      { stage: "Document Internal Review", enteredAt: daysAgo(55), exitedAt: daysAgo(52), changedBy: "PTP-004" },
      { stage: "NOC Application Filed", enteredAt: daysAgo(52), exitedAt: daysAgo(47), changedBy: "OPS-CRM-005" },
      { stage: "Awaiting Utility Approval", enteredAt: daysAgo(47), exitedAt: daysAgo(15), changedBy: "OPS-CRM-005" },
      { stage: "Agreement Signing & Payment", enteredAt: daysAgo(15), exitedAt: daysAgo(8), changedBy: "OPS-CRM-005" },
      { stage: "Account Set-up & Validated", enteredAt: daysAgo(2), changedBy: "OPS-CRM-005" },
    ],
    actionNotes: [{ id: "ON-005", ticketId: "OA-005", employeeId: "OPS-CRM-005", employeeName: "Divya Sharma", note: "Payment received. Setting up trading account.", fromStage: "Agreement Signing & Payment", toStage: "Account Set-up & Validated", timestamp: daysAgo(2) }],
    reassignmentHistory: [],
    fieldTicketId: "FT-003",
  },
  {
    id: "OA-006", customerName: "JSW Steel Works", currentStage: "Active Trading State", assigneeId: "OPS-CRM-004", assigneeName: "Amit Saxena",
    ptpId: "PTP-003", ptpName: "Anand Iyer", createdDate: daysAgo(65), lastStageChangeAt: daysAgo(1), status: "Completed",
    state: "Tamil Nadu", discom: "TANGEDCO", sanctionedLoadMW: 12, installationVoltage: "33kV", meterPhase: "3-Phase", consumerNumber: "TN-300456", meterNumber: "MTR-TN-9876",
    stageHistory: [
      { stage: "Application Received", enteredAt: daysAgo(65), exitedAt: daysAgo(65), changedBy: "OPS-CRM-004" },
      { stage: "Document Internal Review", enteredAt: daysAgo(65), exitedAt: daysAgo(62), changedBy: "PTP-003" },
      { stage: "NOC Application Filed", enteredAt: daysAgo(62), exitedAt: daysAgo(57), changedBy: "OPS-CRM-004" },
      { stage: "Awaiting Utility Approval", enteredAt: daysAgo(57), exitedAt: daysAgo(25), changedBy: "OPS-CRM-004" },
      { stage: "Agreement Signing & Payment", enteredAt: daysAgo(25), exitedAt: daysAgo(18), changedBy: "OPS-CRM-004" },
      { stage: "Account Set-up & Validated", enteredAt: daysAgo(18), exitedAt: daysAgo(1), changedBy: "PTP-003" },
      { stage: "Active Trading State", enteredAt: daysAgo(1), changedBy: "PTP-003" },
    ],
    actionNotes: [{ id: "ON-006", ticketId: "OA-006", employeeId: "PTP-003", employeeName: "Anand Iyer", note: "Account validated. Trading commenced.", fromStage: "Account Set-up & Validated", toStage: "Active Trading State", timestamp: daysAgo(1) }],
    reassignmentHistory: [],
    fieldTicketId: "FT-004",
  },
  {
    id: "OA-007", customerName: "Vedanta Resources", currentStage: "Application Received", assigneeId: "OPS-CRM-003", assigneeName: "Kavitha Nair",
    ptpId: "PTP-002", ptpName: "Sunita Reddy", createdDate: daysAgo(1), lastStageChangeAt: hoursAgo(12), status: "Active",
    state: "Maharashtra", discom: "AEML", sanctionedLoadMW: 20,
    stageHistory: [{ stage: "Application Received", enteredAt: hoursAgo(12), changedBy: "OPS-CRM-003" }],
    actionNotes: [], reassignmentHistory: [],
  },
  {
    id: "OA-008", customerName: "Hindalco Aluminium", currentStage: "Document Internal Review", assigneeId: "OPS-CRM-005", assigneeName: "Divya Sharma",
    ptpId: "PTP-004", ptpName: "Meera Desai", createdDate: daysAgo(5), lastStageChangeAt: daysAgo(2), status: "Active",
    state: "Gujarat", discom: "DGVCL", sanctionedLoadMW: 30, installationVoltage: "66kV",
    stageHistory: [
      { stage: "Application Received", enteredAt: daysAgo(5), exitedAt: daysAgo(5), changedBy: "OPS-CRM-005" },
      { stage: "Document Internal Review", enteredAt: daysAgo(2), changedBy: "OPS-CRM-005" },
    ],
    actionNotes: [{ id: "ON-008", ticketId: "OA-008", employeeId: "OPS-CRM-005", employeeName: "Divya Sharma", note: "Docs submitted to PTP for internal review", fromStage: "Application Received", toStage: "Document Internal Review", timestamp: daysAgo(2) }],
    reassignmentHistory: [],
  },
  {
    id: "OA-009", customerName: "Ultratech Cement", currentStage: "NOC Application Filed", assigneeId: "OPS-CRM-001", assigneeName: "Pooja Tiwari",
    ptpId: "PTP-001", ptpName: "Rajesh Kumar", createdDate: daysAgo(15), lastStageChangeAt: daysAgo(6), status: "Breached",
    state: "Uttar Pradesh", discom: "PVVNL", sanctionedLoadMW: 14,
    stageHistory: [
      { stage: "Application Received", enteredAt: daysAgo(15), exitedAt: daysAgo(15), changedBy: "OPS-CRM-001" },
      { stage: "Document Internal Review", enteredAt: daysAgo(15), exitedAt: daysAgo(12), changedBy: "PTP-001" },
      { stage: "NOC Application Filed", enteredAt: daysAgo(6), changedBy: "OPS-CRM-001" },
    ],
    actionNotes: [{ id: "ON-009", ticketId: "OA-009", employeeId: "OPS-CRM-001", employeeName: "Pooja Tiwari", note: "NOC application filed. PVVNL processing.", fromStage: "Document Internal Review", toStage: "NOC Application Filed", timestamp: daysAgo(6) }],
    reassignmentHistory: [],
    tatBreachReason: "Utility delay",
  },
  {
    id: "OA-010", customerName: "Grasim Industries", currentStage: "Awaiting Utility Approval", assigneeId: "OPS-CRM-003", assigneeName: "Kavitha Nair",
    ptpId: "PTP-002", ptpName: "Sunita Reddy", createdDate: daysAgo(30), lastStageChangeAt: daysAgo(10), status: "Active",
    state: "Maharashtra", discom: "BEST", sanctionedLoadMW: 16,
    stageHistory: [
      { stage: "Application Received", enteredAt: daysAgo(30), exitedAt: daysAgo(30), changedBy: "OPS-CRM-003" },
      { stage: "Document Internal Review", enteredAt: daysAgo(30), exitedAt: daysAgo(27), changedBy: "PTP-002" },
      { stage: "NOC Application Filed", enteredAt: daysAgo(27), exitedAt: daysAgo(22), changedBy: "OPS-CRM-003" },
      { stage: "Awaiting Utility Approval", enteredAt: daysAgo(10), changedBy: "OPS-CRM-003" },
    ],
    actionNotes: [{ id: "ON-010", ticketId: "OA-010", employeeId: "OPS-CRM-003", employeeName: "Kavitha Nair", note: "BEST processing feasibility. Site visit scheduled by utility.", fromStage: "NOC Application Filed", toStage: "Awaiting Utility Approval", timestamp: daysAgo(10) }],
    reassignmentHistory: [],
    fieldTicketId: "FT-005",
  },
  {
    id: "OA-011", customerName: "Cipla Pharma Unit", currentStage: "Application Received", assigneeId: "OPS-CRM-004", assigneeName: "Amit Saxena",
    ptpId: "PTP-003", ptpName: "Anand Iyer", createdDate: daysAgo(0), lastStageChangeAt: hoursAgo(4), status: "Active",
    state: "Tamil Nadu", discom: "TANGEDCO", sanctionedLoadMW: 6,
    stageHistory: [{ stage: "Application Received", enteredAt: hoursAgo(4), changedBy: "OPS-CRM-004" }],
    actionNotes: [], reassignmentHistory: [],
  },
  {
    id: "OA-012", customerName: "ITC Manufacturing", currentStage: "Agreement Signing & Payment", assigneeId: "OPS-CRM-002", assigneeName: "Sanjay Mehta",
    ptpId: "PTP-001", ptpName: "Rajesh Kumar", createdDate: daysAgo(50), lastStageChangeAt: daysAgo(8), status: "Breached",
    state: "Uttar Pradesh", discom: "UPPCL", sanctionedLoadMW: 10, installationVoltage: "11kV",
    stageHistory: [
      { stage: "Application Received", enteredAt: daysAgo(50), exitedAt: daysAgo(50), changedBy: "OPS-CRM-002" },
      { stage: "Document Internal Review", enteredAt: daysAgo(50), exitedAt: daysAgo(47), changedBy: "PTP-001" },
      { stage: "NOC Application Filed", enteredAt: daysAgo(47), exitedAt: daysAgo(42), changedBy: "OPS-CRM-002" },
      { stage: "Awaiting Utility Approval", enteredAt: daysAgo(42), exitedAt: daysAgo(12), changedBy: "OPS-CRM-002" },
      { stage: "Agreement Signing & Payment", enteredAt: daysAgo(8), changedBy: "OPS-CRM-002" },
    ],
    actionNotes: [{ id: "ON-012", ticketId: "OA-012", employeeId: "OPS-CRM-002", employeeName: "Sanjay Mehta", note: "Awaiting customer agreement sign-off. Follow-up call scheduled.", fromStage: "Awaiting Utility Approval", toStage: "Agreement Signing & Payment", timestamp: daysAgo(8) }],
    reassignmentHistory: [],
    tatBreachReason: "Customer not responsive",
    fieldTicketId: "FT-006",
  },
];

// ── Mock Field Tickets ──

export const OPS_MOCK_FIELD_TICKETS: FieldTicket[] = [
  {
    id: "FT-001", parentTicketId: "OA-003", customerName: "Tata Steel Processing", currentStage: "Survey Completed", assigneeId: "FM-001", assigneeName: "Raju Prasad",
    createdDate: daysAgo(16), lastStageChangeAt: daysAgo(14), address: "Plot 45, UPSIDC Industrial Area, Noida, UP - 201301",
    state: "Uttar Pradesh", discom: "UPPCL", taskType: "Survey",
    meterDetails: { installationVoltage: "33kV", meterPhase: "3-Phase" },
    stageHistory: [
      { stage: "Survey Scheduled", enteredAt: daysAgo(16), exitedAt: daysAgo(15), changedBy: "FM-001" },
      { stage: "Survey Completed", enteredAt: daysAgo(14), changedBy: "FM-001" },
    ],
    notes: ["Survey completed. Site suitable for 33kV installation."],
    status: "Active",
  },
  {
    id: "FT-002", parentTicketId: "OA-004", customerName: "Reliance Jio Infra", currentStage: "Equipment Dispatched", assigneeId: "FM-002", assigneeName: "Ganesh Patil",
    createdDate: daysAgo(10), lastStageChangeAt: daysAgo(2), address: "Reliance Corporate Park, Ghansoli, Navi Mumbai - 400701",
    state: "Maharashtra", discom: "MSEDCL", taskType: "Installation",
    meterDetails: { installationVoltage: "33kV", meterPhase: "3-Phase" },
    stageHistory: [
      { stage: "Survey Scheduled", enteredAt: daysAgo(10), exitedAt: daysAgo(9), changedBy: "FM-002" },
      { stage: "Survey Completed", enteredAt: daysAgo(9), exitedAt: daysAgo(5), changedBy: "FM-002" },
      { stage: "Equipment Dispatched", enteredAt: daysAgo(2), changedBy: "FM-002" },
    ],
    notes: ["Equipment dispatched via courier. ETA 2 days."],
    status: "Active",
  },
  {
    id: "FT-003", parentTicketId: "OA-005", customerName: "Adani Green Energy", currentStage: "Validation & Comms Check", assigneeId: "FM-004", assigneeName: "Kiran Patel",
    createdDate: daysAgo(20), lastStageChangeAt: daysAgo(1), address: "Adani House, Shantigram, Ahmedabad - 382421",
    state: "Gujarat", discom: "UGVCL", taskType: "Validation",
    meterDetails: { installationVoltage: "66kV", meterPhase: "3-Phase", meterNumber: "MTR-GJ-5432" },
    stageHistory: [
      { stage: "Survey Scheduled", enteredAt: daysAgo(20), exitedAt: daysAgo(19), changedBy: "FM-004" },
      { stage: "Survey Completed", enteredAt: daysAgo(19), exitedAt: daysAgo(15), changedBy: "FM-004" },
      { stage: "Equipment Dispatched", enteredAt: daysAgo(15), exitedAt: daysAgo(8), changedBy: "FM-004" },
      { stage: "Installation & Setup", enteredAt: daysAgo(8), exitedAt: daysAgo(3), changedBy: "FM-004" },
      { stage: "Validation & Comms Check", enteredAt: daysAgo(1), changedBy: "FM-004" },
    ],
    notes: ["Meter installed. Running comms validation test."],
    status: "Active",
  },
  {
    id: "FT-004", parentTicketId: "OA-006", customerName: "JSW Steel Works", currentStage: "Closed", assigneeId: "FM-003", assigneeName: "Subramaniam K",
    createdDate: daysAgo(30), lastStageChangeAt: daysAgo(5), address: "JSW Township, Salem, TN - 636453",
    state: "Tamil Nadu", discom: "TANGEDCO", taskType: "Installation",
    meterDetails: { installationVoltage: "33kV", meterPhase: "3-Phase", meterNumber: "MTR-TN-9876" },
    stageHistory: [
      { stage: "Survey Scheduled", enteredAt: daysAgo(30), exitedAt: daysAgo(29), changedBy: "FM-003" },
      { stage: "Survey Completed", enteredAt: daysAgo(29), exitedAt: daysAgo(25), changedBy: "FM-003" },
      { stage: "Equipment Dispatched", enteredAt: daysAgo(25), exitedAt: daysAgo(18), changedBy: "FM-003" },
      { stage: "Installation & Setup", enteredAt: daysAgo(18), exitedAt: daysAgo(10), changedBy: "FM-003" },
      { stage: "Validation & Comms Check", enteredAt: daysAgo(10), exitedAt: daysAgo(5), changedBy: "FM-003" },
      { stage: "Closed", enteredAt: daysAgo(5), changedBy: "FM-003" },
    ],
    notes: ["Installation complete. Meter reading validated. Handed off to Ops CRM."],
    status: "Completed",
  },
  {
    id: "FT-005", parentTicketId: "OA-010", customerName: "Grasim Industries", currentStage: "Survey Scheduled", assigneeId: "FM-002", assigneeName: "Ganesh Patil",
    createdDate: daysAgo(3), lastStageChangeAt: daysAgo(3), address: "Grasim Colony, Nagda, Madhya Pradesh - 456331",
    state: "Maharashtra", discom: "BEST", taskType: "Survey",
    stageHistory: [{ stage: "Survey Scheduled", enteredAt: daysAgo(3), changedBy: "FM-002" }],
    notes: [], status: "Active",
  },
  {
    id: "FT-006", parentTicketId: "OA-012", customerName: "ITC Manufacturing", currentStage: "Installation & Setup", assigneeId: "FM-001", assigneeName: "Raju Prasad",
    createdDate: daysAgo(15), lastStageChangeAt: daysAgo(2), address: "ITC Green Centre, Saharanpur, UP - 247001",
    state: "Uttar Pradesh", discom: "UPPCL", taskType: "Installation",
    meterDetails: { installationVoltage: "11kV", meterPhase: "3-Phase" },
    stageHistory: [
      { stage: "Survey Scheduled", enteredAt: daysAgo(15), exitedAt: daysAgo(14), changedBy: "FM-001" },
      { stage: "Survey Completed", enteredAt: daysAgo(14), exitedAt: daysAgo(10), changedBy: "FM-001" },
      { stage: "Equipment Dispatched", enteredAt: daysAgo(10), exitedAt: daysAgo(5), changedBy: "FM-001" },
      { stage: "Installation & Setup", enteredAt: daysAgo(2), changedBy: "FM-001" },
    ],
    notes: ["Equipment received. Installation in progress."],
    status: "Active",
  },
];

// ── TAT Calculations ──

export function getDaysInCurrentStageOps(ticket: OpsTicket): number {
  return Math.floor((Date.now() - new Date(ticket.lastStageChangeAt).getTime()) / 86400000);
}

export function isOATATBreached(ticket: OpsTicket): boolean {
  if (ticket.currentStage === "Active Trading State") return false;
  const tatDays = OA_STAGE_TAT_DAYS[ticket.currentStage];
  if (tatDays === 0) return false;
  return getDaysInCurrentStageOps(ticket) > tatDays;
}

export function getDaysOverdueOps(ticket: OpsTicket): number {
  const tatDays = OA_STAGE_TAT_DAYS[ticket.currentStage];
  return Math.max(0, getDaysInCurrentStageOps(ticket) - tatDays);
}

export function getFieldDaysInStage(ticket: FieldTicket): number {
  return Math.floor((Date.now() - new Date(ticket.lastStageChangeAt).getTime()) / 86400000);
}

export function isFieldTATBreached(ticket: FieldTicket): boolean {
  if (ticket.currentStage === "Closed") return false;
  const tatDays = FIELD_STAGE_TAT_DAYS[ticket.currentStage];
  if (tatDays === 0) return false;
  return getFieldDaysInStage(ticket) > tatDays;
}

// ── RAG Status ──

export type RAGStatus = "green" | "amber" | "red";

export function getOARAGStatus(ticket: OpsTicket): RAGStatus {
  if (ticket.currentStage === "Active Trading State") return "green";
  const tatDays = OA_STAGE_TAT_DAYS[ticket.currentStage];
  if (tatDays === 0) return "green";
  const daysIn = getDaysInCurrentStageOps(ticket);
  if (daysIn > tatDays) return "red";
  if (daysIn >= tatDays * 0.7) return "amber";
  return "green";
}

export function getFieldRAGStatus(ticket: FieldTicket): RAGStatus {
  if (ticket.currentStage === "Closed") return "green";
  const tatDays = FIELD_STAGE_TAT_DAYS[ticket.currentStage];
  if (tatDays === 0) return "green";
  const daysIn = getFieldDaysInStage(ticket);
  if (daysIn > tatDays) return "red";
  if (daysIn >= tatDays * 0.7) return "amber";
  return "green";
}

// ── Visibility Filters (RBAC) ──

export function getVisibleOpsTickets(
  tickets: OpsTicket[],
  role: OpsRole,
  employeeId: string,
  assignedState: string,
): OpsTicket[] {
  switch (role) {
    case "ops_head": return tickets;
    case "ptp_state_head": return tickets.filter(t => t.state === assignedState);
    case "ops_crm": return tickets.filter(t => t.assigneeId === employeeId);
    case "field_maintenance": return [];
    default: return [];
  }
}

export function getVisibleFieldTickets(
  tickets: FieldTicket[],
  role: OpsRole,
  employeeId: string,
  assignedState: string,
): FieldTicket[] {
  switch (role) {
    case "ops_head": return tickets;
    case "ptp_state_head": return tickets.filter(t => t.state === assignedState);
    case "ops_crm": return tickets; // can see all field tickets for their OA tickets
    case "field_maintenance": return tickets.filter(t => t.assigneeId === employeeId);
    default: return [];
  }
}

// ── localStorage persistence ──

const OPS_ROLE_KEY = "opsRole";
const OPS_SUB_ROLE_KEY = "opsSubRole";

export function setOpsRoleData(opsRole: OpsRole, assignedState: string, employeeId: string) {
  localStorage.setItem(OPS_ROLE_KEY, "operations");
  localStorage.setItem(OPS_SUB_ROLE_KEY, opsRole);
  localStorage.setItem("opsAssignedState", assignedState);
  localStorage.setItem("opsEmployeeId", employeeId);
}

export function getOpsRoleData(): { opsRole: OpsRole; assignedState: string; employeeId: string } {
  return {
    opsRole: (localStorage.getItem(OPS_SUB_ROLE_KEY) || "ops_crm") as OpsRole,
    assignedState: localStorage.getItem("opsAssignedState") || "",
    employeeId: localStorage.getItem("opsEmployeeId") || "",
  };
}

// ── Mock Trade Data (for dashboards) ──

export interface TradeRecord {
  id: string;
  customerName: string;
  state: string;
  discom: string;
  volumeMW: number;
  executedDate: string;
  status: "Executed" | "Pending" | "Failed";
  savingsLakhs: number;
}

export const MOCK_TRADE_RECORDS: TradeRecord[] = [
  { id: "TR-001", customerName: "Tata Steel Processing", state: "Uttar Pradesh", discom: "UPPCL", volumeMW: 22, executedDate: daysAgo(1), status: "Executed", savingsLakhs: 4.5 },
  { id: "TR-002", customerName: "JSW Steel Works", state: "Tamil Nadu", discom: "TANGEDCO", volumeMW: 12, executedDate: daysAgo(1), status: "Executed", savingsLakhs: 2.8 },
  { id: "TR-003", customerName: "Adani Green Energy", state: "Gujarat", discom: "UGVCL", volumeMW: 25, executedDate: daysAgo(0), status: "Pending", savingsLakhs: 0 },
  { id: "TR-004", customerName: "Reliance Jio Infra", state: "Maharashtra", discom: "MSEDCL", volumeMW: 18, executedDate: daysAgo(2), status: "Executed", savingsLakhs: 3.2 },
  { id: "TR-005", customerName: "Ultratech Cement", state: "Uttar Pradesh", discom: "PVVNL", volumeMW: 14, executedDate: daysAgo(0), status: "Pending", savingsLakhs: 0 },
  { id: "TR-006", customerName: "Shree Cement Ltd", state: "Uttar Pradesh", discom: "UPPCL", volumeMW: 15, executedDate: daysAgo(3), status: "Executed", savingsLakhs: 3.0 },
  { id: "TR-007", customerName: "Hindalco Aluminium", state: "Gujarat", discom: "DGVCL", volumeMW: 30, executedDate: daysAgo(1), status: "Executed", savingsLakhs: 6.1 },
  { id: "TR-008", customerName: "Grasim Industries", state: "Maharashtra", discom: "BEST", volumeMW: 16, executedDate: daysAgo(4), status: "Executed", savingsLakhs: 2.9 },
  { id: "TR-009", customerName: "ITC Manufacturing", state: "Uttar Pradesh", discom: "UPPCL", volumeMW: 10, executedDate: daysAgo(0), status: "Pending", savingsLakhs: 0 },
  { id: "TR-010", customerName: "Cipla Pharma Unit", state: "Tamil Nadu", discom: "TANGEDCO", volumeMW: 6, executedDate: daysAgo(5), status: "Executed", savingsLakhs: 1.2 },
];
