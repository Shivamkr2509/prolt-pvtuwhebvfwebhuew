/**
 * CRM Workflow Store (frontend-only mock).
 *
 * Per-ticket workspace data backing the Sales CRM "Onboarding Workflow
 * Manager" modal. Persists to localStorage so updates survive reloads
 * and broadcasts via the shared onboarding update event so customer
 * screens (/dashboard, /request-status) can show the latest CRM action.
 *
 * The customer-facing onboarding pipeline still lives in
 * `onboardingRequests.ts` — this store layers richer CRM workflow data
 * (proposal docs, PO sub-stages, installation sub-steps, compliance,
 * activity log) on top of it without mutating the canonical pipeline.
 */

export type WorkflowStepId =
  | "request_accepted"
  | "crm_assigned"
  | "demo"
  | "proposal_sent"
  | "kyc_collection"
  | "document_review"
  | "purchase_order"
  | "ready_for_installation"
  | "installation"
  | "meter_active"
  | "post_compliance";

export const WORKFLOW_STEP_LABELS: Record<WorkflowStepId, string> = {
  request_accepted: "Customer Request Accepted",
  crm_assigned: "CRM Assigned for Meeting",
  demo: "Demo Scheduled",
  proposal_sent: "Proposal Documents Shared",
  kyc_collection: "Customer Document Collection",
  document_review: "Document Review",
  purchase_order: "Purchase Order",
  ready_for_installation: "Ready for Installation",
  installation: "Installation",
  meter_active: "Meter Active / Data Live",
  post_compliance: "Post-Installation Compliance",
};

/** Mapping from sales TICKET_STAGES → workflow step (for default current step). */
export const TICKET_STAGE_TO_WORKFLOW: Record<string, WorkflowStepId> = {
  "Customer Onboarding": "request_accepted",
  "Contact Scheduled": "crm_assigned",
  "Demo Scheduled": "demo",
  "Document Collection": "kyc_collection",
  "Document Review": "document_review",
  "Ready for Installation": "ready_for_installation",
  "Installed": "meter_active",
  "Active": "post_compliance",
};

export interface WorkflowDoc {
  id: string;
  /** Category slug used for the Document Repository grouping. */
  category: WorkflowDocCategory;
  /** Display label (e.g. "PPA"). */
  label: string;
  fileName: string;
  fileSize: number;
  mimeType: string;
  uploadedBy: "crm" | "customer";
  uploadedAt: string;
  /** Optional verification/approval state. */
  status?: "pending" | "approved" | "rejected";
  rejectionReason?: string;
  /** Optional source mark — used for "approved copy returned by customer". */
  variant?: "original" | "signed" | "approved_copy";
}

export type WorkflowDocCategory =
  | "proposal"
  | "approved_proposal"
  | "kyc"
  | "vendor_registration"
  | "purchase_order"
  | "purchase_invoice"
  | "transaction"
  | "authorization"
  | "compliance"
  | "installation";

export const DOC_CATEGORY_LABELS: Record<WorkflowDocCategory, string> = {
  proposal: "Proposal Docs",
  approved_proposal: "Approved Proposal Docs",
  kyc: "KYC Docs",
  vendor_registration: "Vendor Registration",
  purchase_order: "Purchase Order",
  purchase_invoice: "Purchase Invoice",
  transaction: "Transaction Proofs",
  authorization: "Authorization Letters",
  compliance: "ABT Compliance Docs",
  installation: "Installation Docs",
};

export interface ActivityEntry {
  id: string;
  message: string;
  author: string;
  timestamp: string;
  tone: "info" | "success" | "warning" | "alert";
  /** Optional sub-status snapshot shown to the customer. */
  customerVisible?: boolean;
}

export interface SubStepState {
  status: "pending" | "in_progress" | "completed" | "delayed";
  startedAt?: string;
  completedAt?: string;
  delayReason?: string;
  expectedCompletion?: string;
  notes?: string;
}

export type ReadyInstallStepId =
  | "apply_abt"
  | "meter_order"
  | "site_inspection"
  | "meter_delivery";

export const READY_INSTALL_STEPS: { id: ReadyInstallStepId; label: string; duration: string }[] = [
  { id: "apply_abt", label: "Apply for ABT Meter", duration: "3–4 days" },
  { id: "meter_order", label: "Meter + CT/PT Ordering", duration: "20 days" },
  { id: "site_inspection", label: "Site Inspection", duration: "Parallel" },
  { id: "meter_delivery", label: "Meter Delivery", duration: "Parallel" },
];

export interface TicketWorkflow {
  ticketId: string;
  customerName: string;
  /** Latest workflow step reached. */
  currentStep: WorkflowStepId;
  /** Meeting details — Step 2. */
  meeting?: {
    date?: string;
    time?: string;
    notes?: string;
    completedAt?: string;
  };
  /** Demo outcome — Step 3. */
  demo?: {
    completed?: boolean;
    interest?: "interested" | "not_interested" | "follow_up";
    reason?: string;
    notes?: string;
  };
  /** Proposal email — Step 4. */
  proposalSentAt?: string;
  /** Email simulation log for proposal/invoice/vendor packs. */
  emailsSent: { id: string; label: string; sentAt: string }[];
  /** Documents uploaded across all categories. */
  docs: WorkflowDoc[];
  /** Step 7 — Ready for installation sub-step states. */
  readySteps: Record<ReadyInstallStepId, SubStepState>;
  /** Step 8 — Installation details. */
  installation?: {
    scheduledDate?: string;
    engineerName?: string;
    notes?: string;
    completionRemarks?: string;
    completedAt?: string;
  };
  /** Step 9 — Meter activation. */
  meterActivation?: {
    activatedAt?: string;
    firstDataAt?: string;
    meterId?: string;
    abtMeterId?: string;
  };
  /** Sub-status string the customer sees on /dashboard + /request-status. */
  customerSubStatus?: string;
  /** Activity timeline. */
  activity: ActivityEntry[];
  updatedAt: string;
  /** True when the request was terminated after demo. */
  terminated?: boolean;
  terminationReason?: string;
}

const STORAGE_KEY = "prolt_crm_workflow_v1";
const EVENT_NAME = "prolt:onboarding-updated";

function readAll(): Record<string, TicketWorkflow> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Record<string, TicketWorkflow>) : {};
  } catch {
    return {};
  }
}

function writeAll(map: Record<string, TicketWorkflow>): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(map));
  try {
    window.dispatchEvent(new CustomEvent(EVENT_NAME));
  } catch {
    /* noop */
  }
}

export function subscribeWorkflow(cb: () => void): () => void {
  const handler = () => cb();
  window.addEventListener(EVENT_NAME, handler);
  const storage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY) handler();
  };
  window.addEventListener("storage", storage);
  return () => {
    window.removeEventListener(EVENT_NAME, handler);
    window.removeEventListener("storage", storage);
  };
}

function emptyReady(): TicketWorkflow["readySteps"] {
  return {
    apply_abt: { status: "pending" },
    meter_order: { status: "pending" },
    site_inspection: { status: "pending" },
    meter_delivery: { status: "pending" },
  };
}

function makeId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36).toUpperCase()}${Math.random().toString(36).slice(2, 5).toUpperCase()}`;
}

export function getWorkflow(ticketId: string, defaults?: { customerName?: string; ticketStage?: string }): TicketWorkflow {
  const map = readAll();
  if (map[ticketId]) return map[ticketId];
  const initial: TicketWorkflow = {
    ticketId,
    customerName: defaults?.customerName ?? "Customer",
    currentStep: defaults?.ticketStage ? (TICKET_STAGE_TO_WORKFLOW[defaults.ticketStage] ?? "request_accepted") : "request_accepted",
    emailsSent: [],
    docs: [],
    readySteps: emptyReady(),
    activity: [
      {
        id: makeId("ACT"),
        message: "Customer request accepted — added to CRM worklist",
        author: "System",
        timestamp: new Date().toISOString(),
        tone: "info",
        customerVisible: true,
      },
    ],
    updatedAt: new Date().toISOString(),
    customerSubStatus: "Request accepted — onboarding in progress",
  };
  map[ticketId] = initial;
  writeAll(map);
  return initial;
}

export function getAllWorkflows(): TicketWorkflow[] {
  return Object.values(readAll());
}

export function getLatestWorkflowFor(crmTicketId: string): TicketWorkflow | null {
  return readAll()[crmTicketId] ?? null;
}

function persist(wf: TicketWorkflow): TicketWorkflow {
  const map = readAll();
  wf.updatedAt = new Date().toISOString();
  map[wf.ticketId] = wf;
  writeAll(map);
  return wf;
}

export function logActivity(
  ticketId: string,
  message: string,
  tone: ActivityEntry["tone"] = "info",
  customerVisible = false,
  customerSubStatus?: string,
  author = "Nidhi Sharma (CRM)"
): TicketWorkflow {
  const wf = getWorkflow(ticketId);
  wf.activity = [
    {
      id: makeId("ACT"),
      message,
      author,
      timestamp: new Date().toISOString(),
      tone,
      customerVisible,
    },
    ...wf.activity,
  ];
  if (customerSubStatus) wf.customerSubStatus = customerSubStatus;
  return persist(wf);
}

export function setCurrentStep(ticketId: string, step: WorkflowStepId, customerSubStatus?: string): TicketWorkflow {
  const wf = getWorkflow(ticketId);
  wf.currentStep = step;
  if (customerSubStatus) wf.customerSubStatus = customerSubStatus;
  return persist(wf);
}

export function setMeeting(ticketId: string, meeting: TicketWorkflow["meeting"]): TicketWorkflow {
  const wf = getWorkflow(ticketId);
  wf.meeting = { ...(wf.meeting ?? {}), ...meeting };
  return persist(wf);
}

export function setDemo(ticketId: string, demo: TicketWorkflow["demo"]): TicketWorkflow {
  const wf = getWorkflow(ticketId);
  wf.demo = { ...(wf.demo ?? {}), ...demo };
  return persist(wf);
}

export function addEmail(ticketId: string, label: string): TicketWorkflow {
  const wf = getWorkflow(ticketId);
  wf.emailsSent = [{ id: makeId("EMAIL"), label, sentAt: new Date().toISOString() }, ...wf.emailsSent];
  return persist(wf);
}

export function addDoc(
  ticketId: string,
  doc: Omit<WorkflowDoc, "id" | "uploadedAt"> & { uploadedAt?: string }
): TicketWorkflow {
  const wf = getWorkflow(ticketId);
  wf.docs = [
    {
      ...doc,
      id: makeId("DOC"),
      uploadedAt: doc.uploadedAt ?? new Date().toISOString(),
    },
    ...wf.docs,
  ];
  return persist(wf);
}

export function removeDoc(ticketId: string, docId: string): TicketWorkflow {
  const wf = getWorkflow(ticketId);
  wf.docs = wf.docs.filter((d) => d.id !== docId);
  return persist(wf);
}

export function setReadyStep(
  ticketId: string,
  step: ReadyInstallStepId,
  state: Partial<SubStepState>
): TicketWorkflow {
  const wf = getWorkflow(ticketId);
  wf.readySteps[step] = { ...wf.readySteps[step], ...state };
  return persist(wf);
}

export function setInstallation(ticketId: string, install: TicketWorkflow["installation"]): TicketWorkflow {
  const wf = getWorkflow(ticketId);
  wf.installation = { ...(wf.installation ?? {}), ...install };
  return persist(wf);
}

export function setMeterActivation(ticketId: string, m: TicketWorkflow["meterActivation"]): TicketWorkflow {
  const wf = getWorkflow(ticketId);
  wf.meterActivation = { ...(wf.meterActivation ?? {}), ...m };
  return persist(wf);
}

export function setTerminated(ticketId: string, reason: string): TicketWorkflow {
  const wf = getWorkflow(ticketId);
  wf.terminated = true;
  wf.terminationReason = reason;
  wf.customerSubStatus = "Request terminated — re-initiation pending";
  return persist(wf);
}

export function reinitiateWorkflow(ticketId: string): TicketWorkflow {
  const wf = getWorkflow(ticketId);
  wf.terminated = false;
  wf.terminationReason = undefined;
  wf.currentStep = "crm_assigned";
  wf.customerSubStatus = "Journey re-initiated — CRM contacting customer";
  return persist(wf);
}
