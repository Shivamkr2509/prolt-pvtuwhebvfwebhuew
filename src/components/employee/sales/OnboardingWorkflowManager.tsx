/**
 * Master CRM operations modal for the customer onboarding lifecycle.
 *
 * Replaces the old "View History" timeline-only modal with an end-to-end
 * workflow manager that:
 *   • shows the existing timeline (header)
 *   • exposes every workflow step as a collapsible section with uploads,
 *     CTAs, status controls and timestamps
 *   • simulates email triggers + customer notifications
 *   • persists all state to localStorage via crmWorkflowStore so updates
 *     reflect on /dashboard and /request-status
 *
 * Prototype-only — no real backend / email sends.
 */
import { useMemo, useState, useSyncExternalStore } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Check,
  Clock,
  ChevronDown,
  ChevronRight,
  Upload,
  FileText,
  Send,
  Mail,
  AlertTriangle,
  RotateCcw,
  Calendar,
  User,
  Wrench,
  ShieldCheck,
  Activity,
  XCircle,
  Cpu,
  ClipboardCheck,
  FileCheck2,
  Trash2,
  Bell,
} from "lucide-react";
import { format } from "date-fns";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { TICKET_STAGES, type OnboardingTicket } from "@/lib/salesRBACData";
import DemoDocumentVerification from "./DemoDocumentVerification";
import {
  WORKFLOW_STEP_LABELS,
  DOC_CATEGORY_LABELS,
  READY_INSTALL_STEPS,
  type WorkflowDocCategory,
  type WorkflowStepId,
  type SubStepState,
  type TicketWorkflow,
  type ReadyInstallStepId,
  getWorkflow,
  subscribeWorkflow,
  setCurrentStep,
  setMeeting,
  setDemo,
  addEmail,
  addDoc,
  removeDoc,
  setReadyStep,
  setInstallation,
  setMeterActivation,
  setTerminated,
  reinitiateWorkflow,
  logActivity,
} from "@/lib/crmWorkflowStore";

interface Props {
  ticket: OnboardingTicket | null;
  open: boolean;
  onClose: () => void;
  onAddRemark?: (ticketId: string, remark: string) => void;
}

const WORKFLOW_ORDER: WorkflowStepId[] = [
  "request_accepted",
  "crm_assigned",
  "demo",
  "proposal_sent",
  "kyc_collection",
  "document_review",
  "purchase_order",
  "ready_for_installation",
  "installation",
  "meter_active",
  "post_compliance",
];

const PROPOSAL_DOC_LABELS = ["PPA", "Trading in IEX Proposal", "ABT Meter Proposal"];
const KYC_DOC_LABELS = [
  "PAN Card",
  "GST Certificate",
  "Cancelled Cheque",
  "Incorporation Certificate",
  "Latest Electricity Bill",
];
const COMPLIANCE_DOC_LABELS = ["Enclosure ST-11", "Sealing Document", "Single Line Diagram"];
const TERMINATION_REASONS = [
  "Customer not interested",
  "Budget issue",
  "Delayed decision",
  "Internal approval pending",
  "Other",
];

const OnboardingWorkflowManager = ({ ticket, open, onClose, onAddRemark }: Props) => {
  // Always call hooks at the top before any conditional return.
  const ticketId = ticket?.id ?? "";
  const customerName = ticket?.customerName ?? "Customer";
  const ticketStage = ticket?.currentStage;

  // Initialise (or fetch) the workflow record for this ticket.
  const snapshot = useSyncExternalStore(
    subscribeWorkflow,
    () => {
      if (!ticketId) return "";
      const wf = getWorkflow(ticketId, { customerName, ticketStage });
      return wf.updatedAt;
    },
    () => ""
  );
  void snapshot;
  const wf: TicketWorkflow | null = ticketId
    ? getWorkflow(ticketId, { customerName, ticketStage })
    : null;

  const [openSection, setOpenSection] = useState<WorkflowStepId | null>(null);
  const [remark, setRemark] = useState("");

  const totalDays = useMemo(() => {
    if (!ticket) return 0;
    return Math.round((Date.now() - new Date(ticket.createdDate).getTime()) / 86400000);
  }, [ticket]);

  if (!ticket || !wf) return null;

  const currentStepIdx = WORKFLOW_ORDER.indexOf(wf.currentStep);

  const advanceTo = (step: WorkflowStepId, customerStatus?: string) => {
    setCurrentStep(ticketId, step, customerStatus);
    setOpenSection(step);
  };

  // ────────────────── handlers ──────────────────
  const handleUpload = (category: WorkflowDocCategory, label: string, variant?: "original" | "signed" | "approved_copy") => {
    addDoc(ticketId, {
      category,
      label,
      fileName: `${label.toLowerCase().replace(/[^a-z0-9]+/g, "_")}_${Date.now()}.pdf`,
      fileSize: Math.round(200 + Math.random() * 2000) * 1024,
      mimeType: "application/pdf",
      uploadedBy: "crm",
      status: "pending",
      variant,
    });
    logActivity(ticketId, `${label} uploaded to ${DOC_CATEGORY_LABELS[category]}`, "info", false);
    toast.success(`${label} uploaded (mock)`);
  };

  const handleSendEmail = (label: string, subStatus?: string) => {
    addEmail(ticketId, label);
    logActivity(ticketId, `${label} sent to customer`, "success", true, subStatus);
    toast.success(`${label} sent to ${customerName} (mock)`);
  };

  const docsByCategory = (cat: WorkflowDocCategory) => wf.docs.filter((d) => d.category === cat);

  // ────────────────── render ──────────────────
  return (
    <Dialog open={open} onOpenChange={() => onClose()}>
      <DialogContent className="max-w-4xl w-full h-[85vh] p-0 gap-0 !grid-rows-1 flex flex-col overflow-hidden">
        <div className="flex flex-col h-full">
        <DialogHeader className="p-5 pb-3 border-b border-border shrink-0 bg-background z-10">
          <DialogTitle className="text-base font-semibold flex items-center gap-2 flex-wrap pr-8">
            <Activity className="w-4 h-4 text-secondary" />
            Onboarding Workflow — {ticket.customerName}
            <Badge variant="outline" className="text-[10px] font-normal">{ticket.id}</Badge>
            <Badge className="text-[10px] font-normal bg-secondary/15 text-secondary border-secondary/30 border">
              Stage: {wf.currentStep ? WORKFLOW_STEP_LABELS[wf.currentStep] : ticket.currentStage}
            </Badge>
            {wf.terminated && (
              <Badge className="text-[10px] bg-destructive/15 text-destructive border-destructive/30 border">
                Terminated
              </Badge>
            )}
          </DialogTitle>
          <div className="flex items-center gap-3 text-xs text-muted-foreground mt-1 flex-wrap">
            <span>Started {format(new Date(ticket.createdDate), "dd MMM yyyy")}</span>
            <span>•</span>
            <span className="font-medium text-foreground">{totalDays} days total</span>
            <span>•</span>
            <span>{ticket.sanctionedLoadMW} MW</span>
            {wf.customerSubStatus && (
              <>
                <span>•</span>
                <span className="text-secondary">Customer sees: "{wf.customerSubStatus}"</span>
              </>
            )}
          </div>
        </DialogHeader>

        <div
          className="flex-1 min-h-0 overflow-y-auto scroll-smooth [&::-webkit-scrollbar]:w-2 [&::-webkit-scrollbar-thumb]:bg-border [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-track]:bg-transparent"
        >
          <div className="p-5 space-y-3">
            {/* ── Termination banner ── */}
            {wf.terminated && (
              <div className="rounded-lg border border-destructive/30 bg-destructive/5 p-3 flex items-start gap-3">
                <AlertTriangle className="w-4 h-4 text-destructive mt-0.5 shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-destructive">Request Terminated</p>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Reason: {wf.terminationReason ?? "Not specified"}
                  </p>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  className="h-8 gap-1.5 border-destructive/30 text-destructive"
                  onClick={() => {
                    reinitiateWorkflow(ticketId);
                    logActivity(ticketId, "Journey re-initiated by CRM", "info", true, "Journey re-initiated");
                    toast.success("Journey re-initiated");
                  }}
                >
                  <RotateCcw className="w-3.5 h-3.5" /> Re-initiate Journey
                </Button>
              </div>
            )}

            {/* ── 11 collapsible workflow sections ── */}
            {WORKFLOW_ORDER.map((stepId, idx) => {
              const isCompleted = idx < currentStepIdx;
              const isCurrent = idx === currentStepIdx;
              const isOpen = openSection === stepId || isCurrent;
              return (
                <Collapsible
                  key={stepId}
                  open={isOpen}
                  onOpenChange={(o) => setOpenSection(o ? stepId : null)}
                >
                  <div
                    className={cn(
                      "rounded-lg border transition-colors",
                      isCompleted && "border-emerald-500/30 bg-emerald-500/5",
                      isCurrent && "border-secondary/40 bg-secondary/5 ring-1 ring-secondary/20",
                      !isCompleted && !isCurrent && "border-border bg-muted/20"
                    )}
                  >
                    <CollapsibleTrigger asChild>
                      <button className="w-full flex items-center gap-3 p-3 text-left">
                        <div
                          className={cn(
                            "w-7 h-7 rounded-full flex items-center justify-center shrink-0 text-[11px] font-bold border-2",
                            isCompleted && "bg-emerald-500/20 border-emerald-500 text-emerald-600",
                            isCurrent && "bg-secondary/20 border-secondary text-secondary",
                            !isCompleted && !isCurrent && "bg-background border-border text-muted-foreground"
                          )}
                        >
                          {isCompleted ? <Check className="w-3.5 h-3.5" /> : idx + 1}
                        </div>
                        <span className="text-sm font-medium flex-1">
                          {WORKFLOW_STEP_LABELS[stepId]}
                        </span>
                        {isCurrent && (
                          <Badge className="text-[9px] bg-secondary/20 text-secondary border-secondary/30 border">
                            Current
                          </Badge>
                        )}
                        {isCompleted && (
                          <Badge className="text-[9px] bg-emerald-500/15 text-emerald-600 border-emerald-500/30 border">
                            Done
                          </Badge>
                        )}
                        {isOpen ? (
                          <ChevronDown className="w-4 h-4 text-muted-foreground" />
                        ) : (
                          <ChevronRight className="w-4 h-4 text-muted-foreground" />
                        )}
                      </button>
                    </CollapsibleTrigger>
                    <CollapsibleContent>
                      <div className="px-3 pb-4 pt-1 border-t border-border/50 mt-1">
                        <StepContent
                          step={stepId}
                          ticket={ticket}
                          wf={wf}
                          docsByCategory={docsByCategory}
                          onUpload={handleUpload}
                          onSendEmail={handleSendEmail}
                          onAdvance={advanceTo}
                          ticketId={ticketId}
                          customerName={customerName}
                        />
                      </div>
                    </CollapsibleContent>
                  </div>
                </Collapsible>
              );
            })}

            {/* ── Activity log ── */}
            <div className="rounded-lg border border-border bg-muted/10 p-3 mt-4">
              <div className="flex items-center gap-2 mb-2">
                <Clock className="w-3.5 h-3.5 text-muted-foreground" />
                <h5 className="text-[12px] font-semibold">Activity History</h5>
                <Badge variant="outline" className="text-[9px] ml-auto">
                  {wf.activity.length} entries
                </Badge>
              </div>
              <div className="space-y-1.5 max-h-[260px] overflow-y-auto pr-1">
                {wf.activity.map((a) => (
                  <div
                    key={a.id}
                    className={cn(
                      "flex items-start gap-2 p-2 rounded-md border text-[11px]",
                      a.tone === "success" && "bg-emerald-500/5 border-emerald-500/20",
                      a.tone === "warning" && "bg-amber-500/5 border-amber-500/20",
                      a.tone === "alert" && "bg-destructive/5 border-destructive/20",
                      a.tone === "info" && "bg-muted/30 border-border"
                    )}
                  >
                    <span className="flex-1">
                      <span className="font-medium">{a.message}</span>
                      <span className="text-muted-foreground"> — {a.author}</span>
                      {a.customerVisible && (
                        <Badge variant="outline" className="ml-2 text-[8px] px-1 py-0">
                          <Bell className="w-2.5 h-2.5 mr-0.5" />
                          synced to customer
                        </Badge>
                      )}
                    </span>
                    <span className="text-[10px] text-muted-foreground shrink-0">
                      {format(new Date(a.timestamp), "dd MMM, h:mm a")}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* ── Legacy doc-verification panel (mock + persisted) ── */}
            <DemoDocumentVerification stage={ticket.currentStage} customerName={ticket.customerName} />
          </div>
        </div>

        {/* Add Remark Input — fixed footer */}
        {onAddRemark && (
          <div className="border-t border-border p-4 flex gap-2 items-end shrink-0 bg-background">
            <Textarea
              placeholder="Add a remark or internal comment for this customer…"
              value={remark}
              onChange={(e) => setRemark(e.target.value)}
              className="min-h-[60px] max-h-[100px] text-sm resize-none flex-1"
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  if (remark.trim()) {
                    onAddRemark(ticketId, remark.trim());
                    logActivity(ticketId, `Remark: ${remark.trim()}`, "info");
                    setRemark("");
                  }
                }
              }}
            />
            <Button
              size="sm"
              disabled={!remark.trim()}
              onClick={() => {
                if (!remark.trim()) return;
                onAddRemark(ticketId, remark.trim());
                logActivity(ticketId, `Remark: ${remark.trim()}`, "info");
                setRemark("");
              }}
              className="h-9 gap-1.5"
            >
              <Send className="w-3.5 h-3.5" /> Add
            </Button>
          </div>
        )}
        </div>
      </DialogContent>
    </Dialog>
  );
};

/* ─────────────────────────────────────────────
 * Per-step content blocks
 * ──────────────────────────────────────────── */
interface StepContentProps {
  step: WorkflowStepId;
  ticket: OnboardingTicket;
  wf: TicketWorkflow;
  docsByCategory: (cat: WorkflowDocCategory) => TicketWorkflow["docs"];
  onUpload: (category: WorkflowDocCategory, label: string, variant?: "original" | "signed" | "approved_copy") => void;
  onSendEmail: (label: string, subStatus?: string) => void;
  onAdvance: (step: WorkflowStepId, customerStatus?: string) => void;
  ticketId: string;
  customerName: string;
}

const StepContent = ({ step, ticket, wf, docsByCategory, onUpload, onSendEmail, onAdvance, ticketId, customerName }: StepContentProps) => {
  switch (step) {
    case "request_accepted":
      return (
        <div className="space-y-2 text-[12px]">
          <KV label="Company" value={ticket.customerName} />
          <KV label="Request ID" value={ticket.id} />
          <KV label="Request Date" value={format(new Date(ticket.createdDate), "dd MMM yyyy, h:mm a")} />
          <KV label="Assigned CRM" value={ticket.assigneeName ?? "Nidhi Sharma"} />
          <KV label="Sanctioned Load" value={`${ticket.sanctionedLoadMW} MW`} />
          <KV label="Status" value="Accepted — Added to CRM Worklist" />
        </div>
      );
    case "crm_assigned":
      return (
        <StepMeeting
          ticketId={ticketId}
          wf={wf}
          onAdvance={() => onAdvance("demo", "Meeting completed — demo scheduled")}
        />
      );
    case "demo":
      return (
        <StepDemo
          ticketId={ticketId}
          wf={wf}
          onAdvance={() => onAdvance("proposal_sent", "Proposal documents being prepared")}
        />
      );
    case "proposal_sent":
      return (
        <StepProposal
          ticketId={ticketId}
          wf={wf}
          docsByCategory={docsByCategory}
          onUpload={onUpload}
          onSendEmail={onSendEmail}
          onAdvance={() => onAdvance("kyc_collection", "Awaiting customer KYC documents")}
        />
      );
    case "kyc_collection":
      return (
        <StepKYC
          docsByCategory={docsByCategory}
          onUpload={onUpload}
          ticketId={ticketId}
          onAdvance={() => onAdvance("document_review", "Documents under verification")}
        />
      );
    case "document_review":
      return (
        <div className="text-[12px] text-muted-foreground space-y-2">
          <p>
            Use the <strong>Uploaded Documents for Verification</strong> panel below to verify, reject or request re-uploads.
            Rejections automatically notify the customer and reopen the upload slot on /request-status.
          </p>
          <Button
            size="sm"
            className="h-8 gap-1.5"
            onClick={() => onAdvance("purchase_order", "Documents approved — Purchase Order in progress")}
          >
            <FileCheck2 className="w-3.5 h-3.5" /> Mark Review Complete & Advance
          </Button>
        </div>
      );
    case "purchase_order":
      return (
        <StepPurchaseOrder
          ticketId={ticketId}
          docsByCategory={docsByCategory}
          onUpload={onUpload}
          onSendEmail={onSendEmail}
          onAdvance={() => onAdvance("ready_for_installation", "Purchase Order completed — preparing for installation")}
        />
      );
    case "ready_for_installation":
      return (
        <StepReadyInstall
          ticketId={ticketId}
          wf={wf}
          onAdvance={() => onAdvance("installation", "Installation scheduled")}
        />
      );
    case "installation":
      return (
        <StepInstallation
          ticketId={ticketId}
          wf={wf}
          onAdvance={() => onAdvance("meter_active", "Installation complete — meter being activated")}
        />
      );
    case "meter_active":
      return (
        <StepMeterActive
          ticketId={ticketId}
          wf={wf}
          onAdvance={() => onAdvance("post_compliance", "Meter active — post-installation compliance pending")}
        />
      );
    case "post_compliance":
      return (
        <StepCompliance
          ticketId={ticketId}
          docsByCategory={docsByCategory}
          onUpload={onUpload}
          onSendEmail={onSendEmail}
        />
      );
    default:
      return null;
  }
};

const KV = ({ label, value }: { label: string; value: string }) => (
  <div className="flex gap-2">
    <span className="text-muted-foreground w-32 shrink-0">{label}:</span>
    <span className="font-medium">{value}</span>
  </div>
);

/* ───────── Step 2: meeting ───────── */
const StepMeeting = ({ ticketId, wf, onAdvance }: { ticketId: string; wf: TicketWorkflow; onAdvance: () => void }) => {
  const [date, setDate] = useState(wf.meeting?.date ?? "");
  const [time, setTime] = useState(wf.meeting?.time ?? "");
  const [notes, setNotes] = useState(wf.meeting?.notes ?? "");
  return (
    <div className="space-y-2 text-[12px]">
      <div className="grid grid-cols-2 gap-2">
        <div>
          <label className="text-[10px] text-muted-foreground">Meeting Date</label>
          <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="h-8 text-[12px]" />
        </div>
        <div>
          <label className="text-[10px] text-muted-foreground">Meeting Time</label>
          <Input type="time" value={time} onChange={(e) => setTime(e.target.value)} className="h-8 text-[12px]" />
        </div>
      </div>
      <div>
        <label className="text-[10px] text-muted-foreground">CRM Remarks / Meeting Notes</label>
        <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} className="min-h-[60px] text-[12px]" />
      </div>
      <div className="flex gap-2">
        <Button
          size="sm"
          variant="outline"
          className="h-8"
          onClick={() => {
            setMeeting(ticketId, { date, time, notes });
            logActivity(ticketId, `Meeting saved for ${date || "TBD"} ${time || ""}`, "info", true, "Meeting scheduled with CRM");
            toast.success("Meeting details saved");
          }}
        >
          Save Meeting
        </Button>
        <Button
          size="sm"
          className="h-8 gap-1.5"
          onClick={() => {
            setMeeting(ticketId, { date, time, notes, completedAt: new Date().toISOString() });
            logActivity(ticketId, "Meeting marked completed", "success", true, "Meeting completed — demo scheduled");
            onAdvance();
          }}
        >
          <Check className="w-3.5 h-3.5" /> Mark Meeting Completed
        </Button>
      </div>
    </div>
  );
};

/* ───────── Step 3: demo ───────── */
const StepDemo = ({ ticketId, wf, onAdvance }: { ticketId: string; wf: TicketWorkflow; onAdvance: () => void }) => {
  const [interest, setInterest] = useState<"interested" | "not_interested" | "follow_up" | "">(wf.demo?.interest ?? "");
  const [reason, setReason] = useState(wf.demo?.reason ?? "");
  const [notes, setNotes] = useState(wf.demo?.notes ?? "");
  return (
    <div className="space-y-2 text-[12px]">
      <p className="text-muted-foreground">
        Demo covers: Prolt platform · ABT meter process · savings model · IEX onboarding.
      </p>
      <div>
        <label className="text-[10px] text-muted-foreground">Customer Interest</label>
        <Select value={interest} onValueChange={(v) => setInterest(v as typeof interest)}>
          <SelectTrigger className="h-8 text-[12px]"><SelectValue placeholder="Select outcome" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="interested">Interested</SelectItem>
            <SelectItem value="not_interested">Not Interested</SelectItem>
            <SelectItem value="follow_up">Follow-up Required</SelectItem>
          </SelectContent>
        </Select>
      </div>
      {interest === "not_interested" && (
        <div>
          <label className="text-[10px] text-muted-foreground">Termination Reason</label>
          <Select value={reason} onValueChange={setReason}>
            <SelectTrigger className="h-8 text-[12px]"><SelectValue placeholder="Pick reason" /></SelectTrigger>
            <SelectContent>
              {TERMINATION_REASONS.map((r) => <SelectItem key={r} value={r}>{r}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
      )}
      <div>
        <label className="text-[10px] text-muted-foreground">Demo Notes</label>
        <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} className="min-h-[60px] text-[12px]" />
      </div>
      <div className="flex flex-wrap gap-2">
        <Button
          size="sm"
          variant="outline"
          className="h-8"
          onClick={() => {
            setDemo(ticketId, { completed: true, interest: interest || undefined, reason, notes });
            logActivity(ticketId, `Demo completed — ${interest || "outcome pending"}`, "info", true, `Demo completed (${interest || "pending"})`);
            toast.success("Demo outcome saved");
          }}
        >
          Save Outcome
        </Button>
        {interest === "interested" && (
          <Button size="sm" className="h-8 gap-1.5" onClick={onAdvance}>
            <Check className="w-3.5 h-3.5" /> Proceed to Proposal Documents
          </Button>
        )}
        {interest === "not_interested" && (
          <Button
            size="sm"
            variant="destructive"
            className="h-8 gap-1.5"
            onClick={() => {
              setTerminated(ticketId, reason || "Customer not interested");
              logActivity(ticketId, `Request terminated — ${reason || "Customer not interested"}`, "alert", true, "Request terminated");
              toast.error("Request terminated");
            }}
          >
            <XCircle className="w-3.5 h-3.5" /> Terminate Request
          </Button>
        )}
      </div>
    </div>
  );
};

/* ───────── Step 4: proposal ───────── */
const StepProposal = ({
  ticketId,
  wf,
  docsByCategory,
  onUpload,
  onSendEmail,
  onAdvance,
}: {
  ticketId: string;
  wf: TicketWorkflow;
  docsByCategory: (cat: WorkflowDocCategory) => TicketWorkflow["docs"];
  onUpload: (cat: WorkflowDocCategory, label: string, variant?: "original" | "signed" | "approved_copy") => void;
  onSendEmail: (label: string, subStatus?: string) => void;
  onAdvance: () => void;
}) => {
  const proposalDocs = docsByCategory("proposal");
  const approvedDocs = docsByCategory("approved_proposal");
  return (
    <div className="space-y-3 text-[12px]">
      <div>
        <h6 className="font-semibold text-[12px] mb-1.5">Proposal Docs (CRM upload)</h6>
        <div className="grid sm:grid-cols-3 gap-2">
          {PROPOSAL_DOC_LABELS.map((label) => (
            <UploadCard
              key={label}
              label={label}
              docs={proposalDocs.filter((d) => d.label === label)}
              onUpload={() => onUpload("proposal", label, "original")}
              ticketId={ticketId}
            />
          ))}
        </div>
      </div>
      <div className="flex flex-wrap gap-2 pt-1">
        <Button
          size="sm"
          className="h-8 gap-1.5"
          disabled={proposalDocs.length === 0}
          onClick={() => {
            onSendEmail("Proposal documents", "Proposal documents sent — awaiting approval");
            if (!wf.proposalSentAt) {
              // best-effort: emit advance is left to CRM
            }
          }}
        >
          <Mail className="w-3.5 h-3.5" /> Send Proposal Documents to Customer
        </Button>
        <Button size="sm" variant="outline" className="h-8 gap-1.5" onClick={onAdvance}>
          <ChevronRight className="w-3.5 h-3.5" /> Move to Customer Document Collection
        </Button>
      </div>
      <div>
        <h6 className="font-semibold text-[12px] mb-1.5 mt-2">Approved Proposal Documents (signed copies from customer)</h6>
        <div className="grid sm:grid-cols-3 gap-2">
          {PROPOSAL_DOC_LABELS.map((label) => (
            <UploadCard
              key={`approved-${label}`}
              label={`${label} — Approved`}
              docs={approvedDocs.filter((d) => d.label === `${label} — Approved`)}
              onUpload={() => onUpload("approved_proposal", `${label} — Approved`, "approved_copy")}
              ticketId={ticketId}
            />
          ))}
        </div>
      </div>
    </div>
  );
};

/* ───────── Step 5: KYC by CRM ───────── */
const StepKYC = ({
  docsByCategory,
  onUpload,
  ticketId,
  onAdvance,
}: {
  docsByCategory: (cat: WorkflowDocCategory) => TicketWorkflow["docs"];
  onUpload: (cat: WorkflowDocCategory, label: string) => void;
  ticketId: string;
  onAdvance: () => void;
}) => {
  const kyc = docsByCategory("kyc");
  return (
    <div className="space-y-2 text-[12px]">
      <p className="text-muted-foreground">
        Use this if the customer sends KYC docs over email instead of uploading from /request-status. Uploads here also sync to the customer's tracker.
      </p>
      <div className="grid sm:grid-cols-2 gap-2">
        {KYC_DOC_LABELS.map((label) => (
          <UploadCard
            key={label}
            label={label}
            docs={kyc.filter((d) => d.label === label)}
            onUpload={() => onUpload("kyc", label)}
            ticketId={ticketId}
          />
        ))}
      </div>
      <Button size="sm" className="h-8 gap-1.5" onClick={onAdvance}>
        <ChevronRight className="w-3.5 h-3.5" /> Move to Document Review
      </Button>
    </div>
  );
};

/* ───────── Step 7: PO ───────── */
const StepPurchaseOrder = ({
  ticketId,
  docsByCategory,
  onUpload,
  onSendEmail,
  onAdvance,
}: {
  ticketId: string;
  docsByCategory: (cat: WorkflowDocCategory) => TicketWorkflow["docs"];
  onUpload: (cat: WorkflowDocCategory, label: string) => void;
  onSendEmail: (label: string, subStatus?: string) => void;
  onAdvance: () => void;
}) => {
  return (
    <div className="space-y-3 text-[12px]">
      <p className="text-muted-foreground">
        Customer sees only "Purchase Order In Progress". All sub-sections below are internal CRM workflow.
      </p>

      <Subsection title="A. Vendor Registration">
        <div className="grid sm:grid-cols-2 gap-2">
          <UploadCard
            label="Vendor Registration Pack (.zip)"
            docs={docsByCategory("vendor_registration")}
            onUpload={() => onUpload("vendor_registration", "Vendor Registration Pack")}
            ticketId={ticketId}
          />
        </div>
        <Button
          size="sm"
          className="h-8 gap-1.5 mt-2"
          onClick={() => onSendEmail("Vendor Registration Pack", "Purchase Order In Progress — vendor pack shared")}
        >
          <Mail className="w-3.5 h-3.5" /> Send Vendor Registration Pack
        </Button>
      </Subsection>

      <Subsection title="B. Purchase Order Received">
        <div className="grid sm:grid-cols-2 gap-2">
          <UploadCard
            label="Customer Purchase Order"
            docs={docsByCategory("purchase_order").filter((d) => d.label === "Customer Purchase Order")}
            onUpload={() => onUpload("purchase_order", "Customer Purchase Order")}
            ticketId={ticketId}
          />
          <UploadCard
            label="Signed PO Docs"
            docs={docsByCategory("purchase_order").filter((d) => d.label === "Signed PO Docs")}
            onUpload={() => onUpload("purchase_order", "Signed PO Docs")}
            ticketId={ticketId}
          />
        </div>
      </Subsection>

      <Subsection title="C. Purchase Invoice">
        <UploadCard
          label="Invoice Copy"
          docs={docsByCategory("purchase_invoice")}
          onUpload={() => onUpload("purchase_invoice", "Invoice Copy")}
          ticketId={ticketId}
        />
        <Button
          size="sm"
          className="h-8 gap-1.5 mt-2"
          onClick={() => onSendEmail("Invoice", "Purchase Order In Progress — invoice shared")}
        >
          <Mail className="w-3.5 h-3.5" /> Send Invoice to Customer
        </Button>
      </Subsection>

      <Subsection title="D. Payment Transaction">
        <div className="grid sm:grid-cols-2 gap-2">
          <UploadCard
            label="Payment Proof / Bank Receipt"
            docs={docsByCategory("transaction").filter((d) => d.label === "Payment Proof / Bank Receipt")}
            onUpload={() => onUpload("transaction", "Payment Proof / Bank Receipt")}
            ticketId={ticketId}
          />
          <UploadCard
            label="Transaction Screenshot"
            docs={docsByCategory("transaction").filter((d) => d.label === "Transaction Screenshot")}
            onUpload={() => onUpload("transaction", "Transaction Screenshot")}
            ticketId={ticketId}
          />
        </div>
      </Subsection>

      <Button size="sm" className="h-8 gap-1.5 mt-2" onClick={onAdvance}>
        <Check className="w-3.5 h-3.5" /> Mark PO Complete & Advance to Installation
      </Button>
    </div>
  );
};

const Subsection = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <div className="rounded-md border border-border/60 bg-background p-2.5">
    <p className="text-[11px] font-semibold mb-2">{title}</p>
    {children}
  </div>
);

/* ───────── Step 7b: Ready for installation ───────── */
const StepReadyInstall = ({ ticketId, wf, onAdvance }: { ticketId: string; wf: TicketWorkflow; onAdvance: () => void }) => (
  <div className="space-y-2 text-[12px]">
    {READY_INSTALL_STEPS.map((s) => (
      <ReadySubStep key={s.id} ticketId={ticketId} stepId={s.id} label={s.label} duration={s.duration} state={wf.readySteps[s.id]} />
    ))}
    <Button size="sm" className="h-8 gap-1.5 mt-1" onClick={onAdvance}>
      <ChevronRight className="w-3.5 h-3.5" /> Site Ready — Schedule Installation
    </Button>
  </div>
);

const ReadySubStep = ({ ticketId, stepId, label, duration, state }: { ticketId: string; stepId: ReadyInstallStepId; label: string; duration: string; state: SubStepState }) => {
  const [status, setStatus] = useState<SubStepState["status"]>(state.status);
  const [delayReason, setDelayReason] = useState(state.delayReason ?? "");
  const [expected, setExpected] = useState(state.expectedCompletion ?? "");
  return (
    <div className="rounded-md border border-border/60 bg-background p-2.5">
      <div className="flex items-center gap-2 flex-wrap">
        <span className="text-[12px] font-medium">{label}</span>
        <Badge variant="outline" className="text-[9px]">{duration}</Badge>
        <Select value={status} onValueChange={(v) => setStatus(v as SubStepState["status"])}>
          <SelectTrigger className="h-7 w-[130px] text-[11px] ml-auto"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="pending">Pending</SelectItem>
            <SelectItem value="in_progress">In Progress</SelectItem>
            <SelectItem value="completed">Completed</SelectItem>
            <SelectItem value="delayed">Delayed</SelectItem>
          </SelectContent>
        </Select>
      </div>
      {status === "delayed" && (
        <div className="grid sm:grid-cols-2 gap-2 mt-2">
          <Input
            placeholder="Delay reason"
            value={delayReason}
            onChange={(e) => setDelayReason(e.target.value)}
            className="h-7 text-[11px]"
          />
          <Input
            type="date"
            value={expected}
            onChange={(e) => setExpected(e.target.value)}
            className="h-7 text-[11px]"
          />
        </div>
      )}
      <div className="flex gap-2 mt-2">
        <Button
          size="sm"
          variant="outline"
          className="h-7 text-[11px]"
          onClick={() => {
            setReadyStep(ticketId, stepId, { status, delayReason, expectedCompletion: expected, startedAt: status === "in_progress" ? new Date().toISOString() : state.startedAt, completedAt: status === "completed" ? new Date().toISOString() : undefined });
            logActivity(ticketId, `${label} → ${status}${status === "delayed" ? ` (delay: ${delayReason})` : ""}`, status === "delayed" ? "warning" : "info", true);
            toast.success(`${label} updated`);
          }}
        >
          Save
        </Button>
        {status === "delayed" && (
          <Button
            size="sm"
            variant="outline"
            className="h-7 text-[11px] gap-1"
            onClick={() => {
              logActivity(ticketId, `Customer notified about delay in ${label}`, "warning", true, `${label} delayed — ${delayReason || "reason pending"}`);
              toast.info("Customer notified about delay");
            }}
          >
            <Bell className="w-3 h-3" /> Notify Customer
          </Button>
        )}
      </div>
    </div>
  );
};

/* ───────── Step 8: Installation ───────── */
const StepInstallation = ({ ticketId, wf, onAdvance }: { ticketId: string; wf: TicketWorkflow; onAdvance: () => void }) => {
  const [date, setDate] = useState(wf.installation?.scheduledDate ?? "");
  const [engineer, setEngineer] = useState(wf.installation?.engineerName ?? "");
  const [notes, setNotes] = useState(wf.installation?.notes ?? "");
  const [remarks, setRemarks] = useState(wf.installation?.completionRemarks ?? "");
  return (
    <div className="space-y-2 text-[12px]">
      <div className="grid sm:grid-cols-2 gap-2">
        <div>
          <label className="text-[10px] text-muted-foreground">Scheduled Date</label>
          <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="h-8 text-[12px]" />
        </div>
        <div>
          <label className="text-[10px] text-muted-foreground">Field Engineer</label>
          <Input value={engineer} onChange={(e) => setEngineer(e.target.value)} placeholder="Engineer name" className="h-8 text-[12px]" />
        </div>
      </div>
      <div>
        <label className="text-[10px] text-muted-foreground">Installation Notes</label>
        <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} className="min-h-[50px] text-[12px]" />
      </div>
      <div>
        <label className="text-[10px] text-muted-foreground">Completion Remarks</label>
        <Textarea value={remarks} onChange={(e) => setRemarks(e.target.value)} className="min-h-[50px] text-[12px]" />
      </div>
      <div className="flex gap-2">
        <Button
          size="sm"
          variant="outline"
          className="h-8"
          onClick={() => {
            setInstallation(ticketId, { scheduledDate: date, engineerName: engineer, notes, completionRemarks: remarks });
            logActivity(ticketId, `Installation scheduled ${date || "TBD"} — ${engineer || "engineer TBD"}`, "info", true, "Installation scheduled");
            toast.success("Installation details saved");
          }}
        >
          Save
        </Button>
        <Button
          size="sm"
          className="h-8 gap-1.5"
          onClick={() => {
            setInstallation(ticketId, { scheduledDate: date, engineerName: engineer, notes, completionRemarks: remarks, completedAt: new Date().toISOString() });
            logActivity(ticketId, "Installation marked completed", "success", true, "Installation complete");
            onAdvance();
          }}
        >
          <Wrench className="w-3.5 h-3.5" /> Mark Installation Completed
        </Button>
      </div>
    </div>
  );
};

/* ───────── Step 9: Meter active ───────── */
const StepMeterActive = ({ ticketId, wf, onAdvance }: { ticketId: string; wf: TicketWorkflow; onAdvance: () => void }) => {
  const [activated, setActivated] = useState(wf.meterActivation?.activatedAt ?? "");
  const [firstData, setFirstData] = useState(wf.meterActivation?.firstDataAt ?? "");
  const [meterId, setMeterId] = useState(wf.meterActivation?.meterId ?? "");
  const [abtId, setAbtId] = useState(wf.meterActivation?.abtMeterId ?? "");
  return (
    <div className="space-y-2 text-[12px]">
      <div className="grid sm:grid-cols-2 gap-2">
        <div>
          <label className="text-[10px] text-muted-foreground">Activation Timestamp</label>
          <Input type="datetime-local" value={activated} onChange={(e) => setActivated(e.target.value)} className="h-8 text-[12px]" />
        </div>
        <div>
          <label className="text-[10px] text-muted-foreground">First Data Received</label>
          <Input type="datetime-local" value={firstData} onChange={(e) => setFirstData(e.target.value)} className="h-8 text-[12px]" />
        </div>
        <div>
          <label className="text-[10px] text-muted-foreground">Meter ID</label>
          <Input value={meterId} onChange={(e) => setMeterId(e.target.value)} placeholder="PROLT-XXXX" className="h-8 text-[12px]" />
        </div>
        <div>
          <label className="text-[10px] text-muted-foreground">ABT Meter ID</label>
          <Input value={abtId} onChange={(e) => setAbtId(e.target.value)} placeholder="ABT-XXXX" className="h-8 text-[12px]" />
        </div>
      </div>
      <div className="flex gap-2">
        <Button
          size="sm"
          className="h-8 gap-1.5"
          onClick={() => {
            setMeterActivation(ticketId, { activatedAt: activated, firstDataAt: firstData, meterId, abtMeterId: abtId });
            logActivity(ticketId, `Meter ${meterId || ""} activated — data live`, "success", true, "Meter Active — Live Data Started");
            toast.success("Meter activation saved");
            onAdvance();
          }}
        >
          <Cpu className="w-3.5 h-3.5" /> Save & Mark Meter Active
        </Button>
      </div>
    </div>
  );
};

/* ───────── Step 10: Compliance ───────── */
const StepCompliance = ({
  ticketId,
  docsByCategory,
  onUpload,
  onSendEmail,
}: {
  ticketId: string;
  docsByCategory: (cat: WorkflowDocCategory) => TicketWorkflow["docs"];
  onUpload: (cat: WorkflowDocCategory, label: string, variant?: "original" | "signed" | "approved_copy") => void;
  onSendEmail: (label: string, subStatus?: string) => void;
}) => {
  const compliance = docsByCategory("compliance");
  const auth = docsByCategory("authorization");
  return (
    <div className="space-y-3 text-[12px]">
      <Badge variant="outline" className="text-[10px]">Expected Completion: 30–45 Days</Badge>
      <div>
        <h6 className="font-semibold text-[12px] mb-1.5">Customer Compliance Docs</h6>
        <div className="grid sm:grid-cols-3 gap-2">
          {COMPLIANCE_DOC_LABELS.map((label) => (
            <UploadCard
              key={label}
              label={label}
              docs={compliance.filter((d) => d.label === label)}
              onUpload={() => onUpload("compliance", label)}
              ticketId={ticketId}
            />
          ))}
        </div>
      </div>
      <div>
        <h6 className="font-semibold text-[12px] mb-1.5">Authorization Letter</h6>
        <div className="grid sm:grid-cols-2 gap-2">
          <UploadCard
            label="Authorization Letter (Original)"
            docs={auth.filter((d) => d.variant === "original")}
            onUpload={() => onUpload("authorization", "Authorization Letter", "original")}
            ticketId={ticketId}
          />
          <UploadCard
            label="Authorization Letter (Signed by Customer)"
            docs={auth.filter((d) => d.variant === "signed")}
            onUpload={() => onUpload("authorization", "Authorization Letter", "signed")}
            ticketId={ticketId}
          />
        </div>
        <Button
          size="sm"
          className="h-8 gap-1.5 mt-2"
          disabled={auth.filter((d) => d.variant === "original").length === 0}
          onClick={() => onSendEmail("Authorization Letter", "Authorization letter sent — awaiting signature")}
        >
          <Mail className="w-3.5 h-3.5" /> Send Authorization Letter
        </Button>
      </div>
    </div>
  );
};

/* ───────── Generic upload card ───────── */
const UploadCard = ({
  label,
  docs,
  onUpload,
  ticketId,
}: {
  label: string;
  docs: TicketWorkflow["docs"];
  onUpload: () => void;
  ticketId: string;
}) => (
  <div className="rounded-md border border-border/60 bg-background p-2.5">
    <div className="flex items-center gap-2 mb-1.5">
      <FileText className="w-3.5 h-3.5 text-muted-foreground" />
      <span className="text-[11px] font-medium flex-1 truncate">{label}</span>
      <Badge variant="outline" className="text-[9px]">{docs.length} file{docs.length === 1 ? "" : "s"}</Badge>
    </div>
    {docs.map((d) => (
      <div key={d.id} className="flex items-center gap-1.5 text-[10px] text-muted-foreground py-0.5">
        <FileCheck2 className="w-3 h-3 text-emerald-600 shrink-0" />
        <span className="truncate flex-1">{d.fileName}</span>
        <span>{format(new Date(d.uploadedAt), "dd MMM, h:mm a")}</span>
        <button
          className="text-destructive hover:opacity-80"
          onClick={() => {
            removeDoc(ticketId, d.id);
            logActivity(ticketId, `${d.label} removed`, "info");
          }}
          aria-label="Remove file"
        >
          <Trash2 className="w-3 h-3" />
        </button>
      </div>
    ))}
    <Button size="sm" variant="outline" className="h-7 text-[11px] gap-1 mt-1.5 w-full" onClick={onUpload}>
      <Upload className="w-3 h-3" /> Upload (mock)
    </Button>
  </div>
);

export default OnboardingWorkflowManager;
