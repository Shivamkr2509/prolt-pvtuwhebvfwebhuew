/**
 * Onboarding Request Store (frontend-only mock).
 *
 * Single source of truth for the customer-facing onboarding pipeline.
 * Persists to localStorage and broadcasts updates via a simple subscription
 * model + the browser `storage` event so /dashboard, /request-status, and
 * /employee/sales stay in sync within and across tabs.
 */

export const ONBOARDING_STAGES = [
  "submitted",
  "contact_scheduled",
  "document_collection",
  "document_review",
  "purchase_order",
  "ready_for_installation",
  "installation",
  "active",
] as const;

export type OnboardingStage = (typeof ONBOARDING_STAGES)[number];

export const STAGE_LABELS: Record<OnboardingStage, string> = {
  submitted: "Submitted",
  contact_scheduled: "Contact Scheduled",
  document_collection: "Document Collection",
  document_review: "Document Review",
  purchase_order: "Purchase Order",
  ready_for_installation: "Ready for Installation",
  installation: "Installation",
  active: "Active",
};

export const STAGE_DESCRIPTIONS: Record<OnboardingStage, string> = {
  submitted: "Request received, awaiting team assignment",
  contact_scheduled: "Our onboarding team will contact you shortly.",
  document_collection: "Upload your KYC documents to proceed.",
  document_review: "Our team is reviewing your documents.",
  purchase_order: "Purchase order and installation planning in progress.",
  ready_for_installation: "Site cleared — installation scheduling in progress.",
  installation: "Field installation and meter setup in progress.",
  active: "Meter installed successfully and system is now active.",
};

export const STAGE_TIMELINES: Record<OnboardingStage, string> = {
  submitted: "Expected within 2–3 business days",
  contact_scheduled: "2–3 business days from submission",
  document_collection: "Immediate — upload anytime",
  document_review: "1–2 business days",
  purchase_order: "Approx. 7 business days",
  ready_for_installation: "Approx. 20 days",
  installation: "Approx. 35 days",
  active: "Completed",
};

export type DocumentKind =
  | "pan_front"
  | "pan_back"
  | "gst_certificate"
  | "cancelled_cheque"
  | "incorporation_certificate"
  | "electricity_bill";

export const DOCUMENT_LABELS: Record<DocumentKind, string> = {
  pan_front: "PAN Card — Front",
  pan_back: "PAN Card — Back",
  gst_certificate: "GST Certificate",
  cancelled_cheque: "Cancelled Cheque",
  incorporation_certificate: "Incorporation Certificate",
  electricity_bill: "Latest Electricity Bill",
};

export type DocumentStatus =
  | "pending_verification"
  | "approved"
  | "rejected"
  | "reupload_required";

export interface UploadedDocument {
  id: string;
  kind: DocumentKind;
  fileName: string;
  fileSize: number;
  mimeType: string;
  /** Base64 / object URL kept locally for preview in mock mode. */
  dataUrl?: string;
  status: DocumentStatus;
  uploadedAt: string;
  uploadedBy: "customer" | "crm";
  rejectionReason?: string;
  reviewedAt?: string;
  reviewedBy?: string;
}

export interface ContactPerson {
  fullName: string;
  designation: string;
  mobile: string;
  email: string;
}

export interface OnboardingRequest {
  id: string;
  /** Mirrored to legacy applicationStatus / CRM ticket id for cross-sync. */
  crmTicketId?: string;
  companyName: string;
  stage: OnboardingStage;
  createdAt: string;
  updatedAt: string;
  stageHistory: { stage: OnboardingStage; updatedAt: string }[];
  documents: UploadedDocument[];
  primaryContact: ContactPerson;
  secondaryContact: ContactPerson;
  sanctionedLoadMW?: number;
  state?: string;
  discom?: string;
  /** When true, the request was terminated during onboarding review and is awaiting customer re-initiation. */
  terminated?: boolean;
  terminatedAt?: string;
  terminationReason?: string;
}

const STORAGE_KEY = "prolt_onboarding_requests";
const EVENT_NAME = "prolt:onboarding-updated";

/* ───────────────── persistence ───────────────── */

function read(): OnboardingRequest[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as OnboardingRequest[]) : [];
  } catch {
    return [];
  }
}

function write(list: OnboardingRequest[]): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  try {
    window.dispatchEvent(new CustomEvent(EVENT_NAME));
  } catch {
    /* SSR / non-browser */
  }
}

export function subscribe(cb: () => void): () => void {
  const handler = () => cb();
  window.addEventListener(EVENT_NAME, handler);
  window.addEventListener("storage", (e) => {
    if (e.key === STORAGE_KEY) handler();
  });
  return () => {
    window.removeEventListener(EVENT_NAME, handler);
  };
}

/* ───────────────── helpers ───────────────── */

const emptyContact = (): ContactPerson => ({
  fullName: "",
  designation: "",
  mobile: "",
  email: "",
});

function makeId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36).toUpperCase()}${Math.random()
    .toString(36)
    .slice(2, 5)
    .toUpperCase()}`;
}

export function getRequests(): OnboardingRequest[] {
  return read();
}

export function getActiveRequest(): OnboardingRequest | null {
  const list = read();
  if (!list.length) return null;
  // Most recent that isn't fully active
  const sorted = [...list].sort(
    (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
  );
  return sorted.find((r) => r.stage !== "active") ?? sorted[0];
}

export function getRequestById(id: string): OnboardingRequest | null {
  return read().find((r) => r.id === id) ?? null;
}

export function getRequestByCrmTicketId(crmTicketId: string): OnboardingRequest | null {
  return read().find((r) => r.crmTicketId === crmTicketId) ?? null;
}

export interface CreateRequestInput {
  companyName: string;
  state?: string;
  discom?: string;
  sanctionedLoadMW?: number;
  primaryContact?: Partial<ContactPerson>;
  crmTicketId?: string;
}

export function createRequest(input: CreateRequestInput): OnboardingRequest {
  const now = new Date().toISOString();
  const req: OnboardingRequest = {
    id: makeId("REQ"),
    crmTicketId: input.crmTicketId,
    companyName: input.companyName,
    stage: "submitted",
    createdAt: now,
    updatedAt: now,
    stageHistory: [{ stage: "submitted", updatedAt: now }],
    documents: [],
    primaryContact: { ...emptyContact(), ...(input.primaryContact ?? {}) },
    secondaryContact: emptyContact(),
    sanctionedLoadMW: input.sanctionedLoadMW,
    state: input.state,
    discom: input.discom,
  };
  const list = read();
  list.unshift(req);
  write(list);
  return req;
}

export function updateRequest(
  id: string,
  patch: Partial<OnboardingRequest>
): OnboardingRequest | null {
  const list = read();
  const idx = list.findIndex((r) => r.id === id);
  if (idx < 0) return null;
  const next: OnboardingRequest = {
    ...list[idx],
    ...patch,
    updatedAt: new Date().toISOString(),
  };
  list[idx] = next;
  write(list);
  return next;
}

export function terminateRequest(id: string, reason?: string): OnboardingRequest | null {
  return updateRequest(id, {
    terminated: true,
    terminatedAt: new Date().toISOString(),
    terminationReason: reason ?? "Request terminated after onboarding review.",
  });
}

export function reInitiateRequest(id: string): OnboardingRequest | null {
  const list = read();
  const idx = list.findIndex((r) => r.id === id);
  if (idx < 0) return null;
  const now = new Date().toISOString();
  list[idx] = {
    ...list[idx],
    terminated: false,
    terminatedAt: undefined,
    terminationReason: undefined,
    stage: "contact_scheduled",
    updatedAt: now,
    stageHistory: [...list[idx].stageHistory, { stage: "contact_scheduled", updatedAt: now }],
  };
  write(list);
  return list[idx];
}



export function advanceStage(id: string, stage: OnboardingStage): OnboardingRequest | null {
  const list = read();
  const idx = list.findIndex((r) => r.id === id);
  if (idx < 0) return null;
  const now = new Date().toISOString();
  const r = list[idx];
  if (r.stage === stage) return r;
  list[idx] = {
    ...r,
    stage,
    updatedAt: now,
    stageHistory: [...r.stageHistory, { stage, updatedAt: now }],
  };
  write(list);
  return list[idx];
}

export function setContact(
  id: string,
  which: "primary" | "secondary",
  contact: ContactPerson
): OnboardingRequest | null {
  return updateRequest(id, {
    [which === "primary" ? "primaryContact" : "secondaryContact"]: contact,
  } as Partial<OnboardingRequest>);
}

export interface AddDocumentInput {
  kind: DocumentKind;
  file: { name: string; size: number; type: string; dataUrl?: string };
}

export function addDocument(
  requestId: string,
  input: AddDocumentInput
): OnboardingRequest | null {
  const list = read();
  const idx = list.findIndex((r) => r.id === requestId);
  if (idx < 0) return null;
  const doc: UploadedDocument = {
    id: makeId("DOC"),
    kind: input.kind,
    fileName: input.file.name,
    fileSize: input.file.size,
    mimeType: input.file.type,
    dataUrl: input.file.dataUrl,
    status: "pending_verification",
    uploadedAt: new Date().toISOString(),
    uploadedBy: "customer",
  };
  // For non-multi types, replace the existing doc of same kind.
  const isMulti = input.kind === "electricity_bill";
  const existing = list[idx].documents;
  const cleaned = isMulti
    ? existing
    : existing.filter((d) => d.kind !== input.kind);
  list[idx] = {
    ...list[idx],
    documents: [...cleaned, doc],
    updatedAt: new Date().toISOString(),
  };
  write(list);
  return list[idx];
}

export function setDocumentStatus(
  requestId: string,
  documentId: string,
  status: DocumentStatus,
  rejectionReason?: string,
  reviewedBy?: string
): OnboardingRequest | null {
  const list = read();
  const idx = list.findIndex((r) => r.id === requestId);
  if (idx < 0) return null;
  const r = list[idx];
  const now = new Date().toISOString();
  list[idx] = {
    ...r,
    documents: r.documents.map((d) =>
      d.id === documentId
        ? {
            ...d,
            status,
            rejectionReason:
              status === "rejected" || status === "reupload_required"
                ? rejectionReason
                : undefined,
            reviewedAt: now,
            reviewedBy,
          }
        : d
    ),
    updatedAt: now,
  };
  write(list);
  return list[idx];
}

export function removeDocument(
  requestId: string,
  documentId: string
): OnboardingRequest | null {
  const list = read();
  const idx = list.findIndex((r) => r.id === requestId);
  if (idx < 0) return null;
  list[idx] = {
    ...list[idx],
    documents: list[idx].documents.filter((d) => d.id !== documentId),
    updatedAt: new Date().toISOString(),
  };
  write(list);
  return list[idx];
}

/* ───────────────── stage gating ───────────────── */

const DOC_UNLOCK_STAGES: OnboardingStage[] = [
  "document_collection",
  "document_review",
  "ready_for_installation",
  "installation",
  "active",
];

export function isDocumentUploadEnabled(stage: OnboardingStage): boolean {
  return DOC_UNLOCK_STAGES.includes(stage);
}

export function stageIndex(stage: OnboardingStage): number {
  return ONBOARDING_STAGES.indexOf(stage);
}

export function progressPercent(stage: OnboardingStage): number {
  const i = stageIndex(stage);
  return Math.round(((i + 1) / ONBOARDING_STAGES.length) * 100);
}

/* ───────────────── document notifications ───────────────── */

export interface DocumentNotificationPayload {
  requestId: string;
  documentId: string;
  documentLabel: string;
  status: DocumentStatus;
  reason?: string;
  createdAt: string;
}

const NOTIF_KEY = "prolt_doc_notifications";

export function pushDocumentNotification(p: DocumentNotificationPayload): void {
  try {
    const raw = localStorage.getItem(NOTIF_KEY);
    const list = raw ? (JSON.parse(raw) as DocumentNotificationPayload[]) : [];
    list.unshift(p);
    localStorage.setItem(NOTIF_KEY, JSON.stringify(list.slice(0, 50)));
    window.dispatchEvent(new CustomEvent(EVENT_NAME));
  } catch {
    /* noop */
  }
}

export function getDocumentNotifications(): DocumentNotificationPayload[] {
  try {
    const raw = localStorage.getItem(NOTIF_KEY);
    return raw ? (JSON.parse(raw) as DocumentNotificationPayload[]) : [];
  } catch {
    return [];
  }
}

/* ───────────── consumer bell injection ───────────── */
/**
 * Inject a notification directly into the consumer `prolt_notifications`
 * inbox so the bell icon updates without requiring a page reload. Fires a
 * custom event the NotificationProvider listens to for same-tab pickup, and
 * relies on the `storage` event for cross-tab sync.
 */
export function notifyConsumerDocumentReview(
  req: OnboardingRequest,
  documentLabel: string,
  status: DocumentStatus,
  reason?: string
): void {
  const KEY = "prolt_notifications";
  const isReject = status === "rejected" || status === "reupload_required";
  const entry = {
    id: `doc-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    type: isReject ? "alert" : "success",
    priority: isReject ? "high" : "medium",
    category: "document_action",
    channels: ["in_app", "email"],
    tag: isReject ? "Action Required" : "Document Approved",
    criticalColor: isReject ? "orange" : undefined,
    title: isReject
      ? `${documentLabel} needs re-upload`
      : `${documentLabel} approved`,
    message: isReject
      ? `Our team flagged your ${documentLabel}. ${reason ?? "Please re-upload at your earliest convenience."}`
      : `Your ${documentLabel} has been verified successfully.`,
    timestamp: new Date().toISOString(),
    read: false,
    deepLink: "/request-status",
    actionLabel: isReject ? "Re-upload" : "View Status",
    cta: { label: isReject ? "Re-upload" : "View Status", link: "/request-status" },
    audience: "not_onboarded",
    metadata: { requestId: req.id, entityType: "onboarding_document" },
  };
  try {
    const raw = localStorage.getItem(KEY);
    const list = raw ? JSON.parse(raw) : [];
    list.unshift(entry);
    localStorage.setItem(KEY, JSON.stringify(list.slice(0, 50)));
    window.dispatchEvent(new CustomEvent("prolt:notifications-changed"));
  } catch {
    /* noop */
  }
}

/* ───────────── CRM ↔ onboarding stage sync ───────────── */

/** Map sales CRM ticket stage labels → onboarding pipeline stage. */
const TICKET_TO_ONBOARDING: Record<string, OnboardingStage> = {
  "Customer Onboarding": "submitted",
  "Contact Scheduled": "contact_scheduled",
  "Demo Scheduled": "document_collection",
  "Document Collection": "document_collection",
  "Document Review": "document_review",
  "Ready for Installation": "ready_for_installation",
  "Installed": "installation",
  "Active": "active",
};

export function mapTicketStageToOnboarding(ticketStage: string): OnboardingStage | null {
  return TICKET_TO_ONBOARDING[ticketStage] ?? null;
}

/**
 * Called by the sales CRM whenever a ticket stage advances — mirrors the
 * change into the consumer-facing onboarding store and drops a notification
 * into the consumer bell.
 */
export function syncOnboardingFromTicket(crmTicketId: string, ticketStage: string): void {
  const req = getRequestByCrmTicketId(crmTicketId);
  if (!req) return;
  const next = mapTicketStageToOnboarding(ticketStage);
  if (!next || next === req.stage) return;
  const updated = advanceStage(req.id, next);
  if (!updated) return;
  notifyConsumerStageChange(updated, STAGE_LABELS[next]);
}

export function notifyConsumerStageChange(req: OnboardingRequest, stageLabel: string): void {
  const KEY = "prolt_notifications";
  const entry = {
    id: `stage-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    type: "info",
    priority: "medium",
    category: "onboarding_stage",
    channels: ["in_app", "email"],
    tag: "Onboarding Update",
    title: `Onboarding moved to ${stageLabel}`,
    message: `Your onboarding request ${req.id} has advanced to ${stageLabel}.`,
    timestamp: new Date().toISOString(),
    read: false,
    deepLink: "/request-status",
    actionLabel: "View Status",
    cta: { label: "View Status", link: "/request-status" },
    audience: "not_onboarded",
    metadata: { requestId: req.id, entityType: "onboarding_stage" },
  };
  try {
    const raw = localStorage.getItem(KEY);
    const list = raw ? JSON.parse(raw) : [];
    list.unshift(entry);
    localStorage.setItem(KEY, JSON.stringify(list.slice(0, 50)));
    window.dispatchEvent(new CustomEvent("prolt:notifications-changed"));
  } catch {
    /* noop */
  }
}
