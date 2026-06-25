import { useState, useEffect, useRef, useSyncExternalStore, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import {
  ClipboardCheck, Phone, FileText, ShieldCheck, HardHat, Wrench, CheckCircle2,
  Copy, Check, AlertTriangle, Upload, ChevronLeft, Mail, Bell, Smartphone,
  HelpCircle, Info, MessageCircle, PhoneCall, X, Eye, ShoppingCart, RotateCcw,
} from "lucide-react";
import { format } from "date-fns";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import {
  ONBOARDING_STAGES,
  STAGE_LABELS,
  STAGE_DESCRIPTIONS,
  STAGE_TIMELINES,
  DOCUMENT_LABELS,
  type OnboardingStage,
  type OnboardingRequest,
  type DocumentKind,
  type UploadedDocument,
  getActiveRequest,
  subscribe,
  addDocument,
  removeDocument,
  setContact,
  progressPercent,
  reInitiateRequest,
  type ContactPerson,
} from "@/lib/onboardingRequests";
import { getLatestWorkflowFor, subscribeWorkflow } from "@/lib/crmWorkflowStore";

/* ───────────── stage meta ───────────── */

const STAGE_META: Record<OnboardingStage, { icon: typeof ClipboardCheck }> = {
  submitted: { icon: ClipboardCheck },
  contact_scheduled: { icon: Phone },
  document_collection: { icon: FileText },
  document_review: { icon: ShieldCheck },
  purchase_order: { icon: ShoppingCart },
  ready_for_installation: { icon: HardHat },
  installation: { icon: Wrench },
  active: { icon: CheckCircle2 },
};

/* ───────────── store hook ───────────── */

function useActiveRequest(): OnboardingRequest | null {
  return useSyncExternalStore(
    subscribe,
    () => {
      const r = getActiveRequest();
      return r ? JSON.stringify(r) : "";
    },
    () => ""
  ) ? getActiveRequest() : getActiveRequest();
}

/* ───────────── timeline ───────────── */

function ProgressRing({ stage, subStatus }: { stage: OnboardingStage; subStatus?: string }) {
  const pct = progressPercent(stage);
  const idx = ONBOARDING_STAGES.indexOf(stage);
  const radius = 48;
  const circ = 2 * Math.PI * radius;
  const offset = circ - (pct / 100) * circ;
  return (
    <div className="flex flex-col items-center mb-6">
      <div className="relative w-28 h-28">
        <svg className="w-28 h-28 -rotate-90" viewBox="0 0 112 112">
          <circle cx="56" cy="56" r={radius} fill="none" stroke="hsl(var(--border))" strokeWidth="7" />
          <circle
            cx="56" cy="56" r={radius} fill="none"
            stroke="hsl(var(--secondary))"
            strokeWidth="7"
            strokeLinecap="round"
            strokeDasharray={circ}
            strokeDashoffset={offset}
            className="transition-all duration-700"
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-xl font-bold text-foreground tabular-nums">
            {idx + 1}/{ONBOARDING_STAGES.length}
          </span>
          <span className="text-[10px] text-muted-foreground">steps</span>
        </div>
      </div>
      <p className="mt-3 text-sm font-medium text-foreground">{STAGE_LABELS[stage]}</p>
      <p className="text-xs text-muted-foreground text-center max-w-[260px]">{STAGE_DESCRIPTIONS[stage]}</p>
      {subStatus && (
        <p className="mt-2 text-xs text-secondary text-center max-w-[280px] italic">
          CRM update: {subStatus}
        </p>
      )}
    </div>
  );
}

function Timeline({ request }: { request: OnboardingRequest }) {
  const currentIdx = ONBOARDING_STAGES.indexOf(request.stage);
  const getTimestamp = (stage: OnboardingStage) =>
    request.stageHistory.find((h) => h.stage === stage)?.updatedAt ?? null;

  return (
    <div className="relative max-w-md mx-auto">
      <div className="absolute left-[19px] top-0 bottom-0 w-0.5 bg-border" />
      <div className="space-y-5">
        {ONBOARDING_STAGES.map((stage, i) => {
          const isCompleted = i < currentIdx;
          const isCurrent = i === currentIdx;
          const isPending = i > currentIdx;
          const meta = STAGE_META[stage];
          const StepIcon = meta.icon;
          const ts = getTimestamp(stage);
          return (
            <div key={stage} className="relative flex items-start gap-4">
              <div
                className={cn(
                  "relative z-10 flex-shrink-0 w-10 h-10 rounded-full flex items-center justify-center",
                  isCompleted && "bg-accent/20 text-accent",
                  isCurrent && "bg-secondary/20 text-secondary ring-2 ring-secondary/50",
                  isPending && "bg-muted text-muted-foreground"
                )}
              >
                {isCompleted ? <Check className="w-4 h-4" /> : <StepIcon className="w-4 h-4" />}
              </div>
              <div className={cn("flex-1 pt-1", isPending && "opacity-60")}>
                <div className="flex items-center gap-1.5">
                  <p className={cn("text-sm font-medium", isCurrent ? "text-foreground" : "text-muted-foreground")}>
                    {STAGE_LABELS[stage]}
                  </p>
                  <TooltipProvider delayDuration={200}>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <HelpCircle className="w-3.5 h-3.5 text-muted-foreground/50 hover:text-muted-foreground cursor-help" />
                      </TooltipTrigger>
                      <TooltipContent side="right" className="max-w-[240px] text-xs">
                        <p className="font-semibold">{STAGE_LABELS[stage]}</p>
                        <p className="text-muted-foreground mt-0.5">{STAGE_DESCRIPTIONS[stage]}</p>
                        <p className="mt-1 font-semibold text-secondary">⏱ {STAGE_TIMELINES[stage]}</p>
                        {ts && (isCompleted || isCurrent) && (
                          <p className="mt-1 text-[10px] text-muted-foreground">
                            Last updated {format(new Date(ts), "MMM d, yyyy 'at' h:mm a")}
                          </p>
                        )}
                      </TooltipContent>
                    </Tooltip>
                  </TooltipProvider>
                </div>
                <p className="text-xs text-muted-foreground">{STAGE_DESCRIPTIONS[stage]}</p>
                {ts && (isCompleted || isCurrent) && (
                  <p className="text-xs text-secondary mt-0.5">
                    {format(new Date(ts), "MMM d, yyyy 'at' h:mm a")}
                  </p>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ───────────── documents ───────────── */

const DOC_KINDS: { kind: DocumentKind; multi?: boolean; accept: string }[] = [
  { kind: "pan_front", accept: "application/pdf" },
  { kind: "pan_back", accept: "application/pdf" },
  { kind: "gst_certificate", accept: "application/pdf" },
  { kind: "cancelled_cheque", accept: "application/pdf" },
  { kind: "incorporation_certificate", accept: "application/pdf" },
  { kind: "electricity_bill", multi: true, accept: "application/pdf" },
];

const STATUS_BADGE: Record<UploadedDocument["status"], { label: string; cls: string }> = {
  pending_verification: { label: "Pending Verification", cls: "bg-amber-500/15 text-amber-600 border-amber-500/30" },
  approved: { label: "Approved", cls: "bg-emerald-500/15 text-emerald-600 border-emerald-500/30" },
  rejected: { label: "Rejected", cls: "bg-destructive/15 text-destructive border-destructive/30" },
  reupload_required: { label: "Re-upload Required", cls: "bg-destructive/15 text-destructive border-destructive/30" },
};

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result));
    r.onerror = reject;
    r.readAsDataURL(file);
  });
}

function DocumentUploadRow({
  request,
  kind,
  multi,
  accept,
  highlight,
}: {
  request: OnboardingRequest;
  kind: DocumentKind;
  multi?: boolean;
  accept: string;
  highlight: boolean;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const docsOfKind = request.documents.filter((d) => d.kind === kind);
  const latest = docsOfKind[docsOfKind.length - 1];
  const hasRejection = docsOfKind.some(
    (d) => d.status === "rejected" || d.status === "reupload_required"
  );

  const handlePick = async (files: FileList | null) => {
    if (!files?.length) return;
    for (const f of Array.from(files)) {
      const isPdf = f.type === "application/pdf" || f.name.toLowerCase().endsWith(".pdf");
      if (!isPdf) {
        toast.error("Only PDF files are allowed.");
        continue;
      }
      if (f.size > 20 * 1024 * 1024) {
        toast.error(`${f.name} exceeds 20 MB`);
        continue;
      }
      const dataUrl = await readFileAsDataUrl(f);
      addDocument(request.id, {
        kind,
        file: { name: f.name, size: f.size, type: f.type || "application/pdf", dataUrl },
      });
    }
    toast.success("Uploaded — awaiting verification");
    if (inputRef.current) inputRef.current.value = "";
  };

  return (
    <div
      className={cn(
        "rounded-lg border p-4 transition-colors",
        hasRejection || highlight
          ? "border-destructive/40 bg-destructive/5"
          : "border-border"
      )}
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
        <div className="min-w-0 space-y-1">
          <p className="text-sm font-semibold text-foreground">{DOCUMENT_LABELS[kind]}</p>
          <p className="text-xs text-muted-foreground">
            {multi ? "Upload one or more files" : "Single file"} · PDF
          </p>
        </div>
        <Button
          size="sm"
          variant={hasRejection ? "destructive" : "outline"}
          className="gap-1.5 w-full sm:w-auto"
          onClick={() => inputRef.current?.click()}
        >
          <Upload className="w-3.5 h-3.5" />
          {hasRejection ? "Re-upload" : latest ? "Replace" : "Upload"}
        </Button>
        <input
          ref={inputRef}
          type="file"
          className="hidden"
          accept={accept}
          multiple={multi}
          onChange={(e) => handlePick(e.target.files)}
        />
      </div>
      {docsOfKind.length > 0 && (
        <ul className="space-y-1.5 mt-2">
          {docsOfKind.map((d) => {
            const badge = STATUS_BADGE[d.status];
            return (
              <li
                key={d.id}
                className="flex items-center justify-between gap-2 text-xs bg-background/50 rounded px-2 py-1.5 border border-border/40"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <FileText className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                  <span className="truncate font-medium text-foreground">{d.fileName}</span>
                  <span className="text-muted-foreground shrink-0">
                    {(d.fileSize / 1024).toFixed(0)} KB
                  </span>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {d.dataUrl && (
                    <a
                      href={d.dataUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="text-muted-foreground hover:text-foreground"
                      title="Preview"
                    >
                      <Eye className="w-3.5 h-3.5" />
                    </a>
                  )}
                  <Badge variant="outline" className={cn("text-[10px] py-0 h-5", badge.cls)}>
                    {badge.label}
                  </Badge>
                  <button
                    type="button"
                    onClick={() => {
                      removeDocument(request.id, d.id);
                      toast.success("File removed");
                    }}
                    className="text-muted-foreground hover:text-destructive"
                    title="Delete"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              </li>
            );
          })}
          {hasRejection && latest?.rejectionReason && (
            <li className="text-xs text-destructive bg-destructive/5 border border-destructive/20 rounded px-2 py-1.5">
              <span className="font-semibold">CRM note:</span> {latest.rejectionReason}
            </li>
          )}
        </ul>
      )}
    </div>
  );
}

function DocumentRows({ request }: { request: OnboardingRequest }) {
  return (
    <div className="space-y-4">
      {DOC_KINDS.map((d) => (
        <DocumentUploadRow
          key={d.kind}
          request={request}
          kind={d.kind}
          multi={d.multi}
          accept={d.accept}
          highlight={false}
        />
      ))}
    </div>
  );
}

/* ───────────── unified onboarding submission form ───────────── */

const emptyContactForm = (): ContactPerson => ({
  fullName: "",
  designation: "",
  mobile: "",
  email: "",
});

type ContactErrors = Partial<Record<keyof ContactPerson, string>>;

function validateContact(c: ContactPerson): ContactErrors {
  const errs: ContactErrors = {};
  if (!c.fullName.trim()) errs.fullName = "Required";
  if (!c.designation.trim()) errs.designation = "Required";
  if (!c.mobile.trim()) errs.mobile = "Required";
  else if (!/^(\+?\d[\d\s-]{8,14})$/.test(c.mobile.trim())) errs.mobile = "Invalid mobile number";
  if (!c.email.trim()) errs.email = "Required";
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c.email.trim())) errs.email = "Invalid email";
  return errs;
}

function ContactFields({
  title,
  value,
  errors,
  onChange,
}: {
  title: string;
  value: ContactPerson;
  errors: ContactErrors;
  onChange: (v: ContactPerson) => void;
}) {
  const field = (
    key: keyof ContactPerson,
    label: string,
    type: string = "text",
    placeholder?: string,
  ) => (
    <div className="space-y-1.5">
      <Label className="text-xs">
        {label} <span className="text-destructive">*</span>
      </Label>
      <Input
        type={type}
        placeholder={placeholder}
        value={value[key]}
        onChange={(e) => onChange({ ...value, [key]: e.target.value })}
        className={cn(errors[key] && "border-destructive focus-visible:ring-destructive")}
      />
      {errors[key] && <p className="text-[11px] text-destructive">{errors[key]}</p>}
    </div>
  );
  return (
    <div className="space-y-3">
      <p className="text-sm font-semibold text-foreground">{title}</p>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {field("fullName", "Full Name", "text", "e.g. Rajesh Kumar")}
        {field("designation", "Designation", "text", "e.g. Plant Manager")}
        {field("mobile", "Mobile Number", "tel", "+91 9876543210")}
        {field("email", "Email ID", "email", "name@company.com")}
      </div>
    </div>
  );
}

function OnboardingSubmissionForm({ request }: { request: OnboardingRequest }) {
  const [primary, setPrimary] = useState<ContactPerson>(emptyContactForm);
  const [secondary, setSecondary] = useState<ContactPerson>(emptyContactForm);
  const [primaryErrors, setPrimaryErrors] = useState<ContactErrors>({});
  const [secondaryErrors, setSecondaryErrors] = useState<ContactErrors>({});
  const [docsError, setDocsError] = useState<string | null>(null);

  const requiredKinds = DOC_KINDS.map((d) => d.kind);
  const missingDocs = requiredKinds.filter(
    (k) => !request.documents.some((d) => d.kind === k),
  );

  const handleSubmit = () => {
    const pErr = validateContact(primary);
    const sErr = validateContact(secondary);
    setPrimaryErrors(pErr);
    setSecondaryErrors(sErr);

    let docMsg: string | null = null;
    if (missingDocs.length > 0) {
      docMsg = `Please upload all required documents (${missingDocs.length} missing).`;
    }
    setDocsError(docMsg);

    if (docMsg || Object.keys(pErr).length || Object.keys(sErr).length) {
      toast.error("Please fix the highlighted fields before submitting.");
      return;
    }

    setContact(request.id, "primary", primary);
    setContact(request.id, "secondary", secondary);
    toast.success("Details submitted to Sales CRM for review.");
  };

  return (
    <Card className="mt-6">
      <CardHeader className="pb-3 space-y-2">
        <CardTitle className="text-base font-semibold flex items-center gap-2">
          <FileText className="w-4 h-4 text-secondary" />
          Onboarding Submission Form
        </CardTitle>
        <p className="text-xs text-muted-foreground leading-relaxed">
          Complete all sections below — KYC documents and contact details — then submit the full
          package to your Sales CRM in one step.
        </p>
      </CardHeader>
      <CardContent className="space-y-8">
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <p className="text-sm font-semibold text-foreground">1. KYC Document Upload</p>
            <span className="text-[11px] text-muted-foreground">PDF only · max 20 MB each</span>
          </div>
          <DocumentRows request={request} />
          {docsError && (
            <p className="text-xs text-destructive flex items-center gap-1.5">
              <AlertTriangle className="w-3.5 h-3.5" /> {docsError}
            </p>
          )}
        </section>

        <div className="border-t border-border" />

        <section>
          <ContactFields
            title="2. Primary Contact Details"
            value={primary}
            errors={primaryErrors}
            onChange={setPrimary}
          />
        </section>

        <div className="border-t border-border" />

        <section>
          <ContactFields
            title="3. Secondary Contact Details"
            value={secondary}
            errors={secondaryErrors}
            onChange={setSecondary}
          />
        </section>

        <div className="pt-2 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-t border-border">
          <p className="text-xs text-muted-foreground">
            All fields marked <span className="text-destructive">*</span> are mandatory.
          </p>
          <Button onClick={handleSubmit} size="lg" className="gap-1.5">
            <Upload className="w-4 h-4" />
            Submit Details to Sales CRM
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

/* ───────────── notification prefs ───────────── */

const NOTIF_PREFS_KEY = "request_status_notif_prefs";
interface NotifPrefs { email: boolean; push: boolean; sms: boolean; }
function useNotifPrefs(): [NotifPrefs, (p: NotifPrefs) => void] {
  const [prefs, setPrefs] = useState<NotifPrefs>(() => {
    try {
      const stored = localStorage.getItem(NOTIF_PREFS_KEY);
      if (stored) return JSON.parse(stored);
    } catch {}
    return { email: true, push: false, sms: false };
  });
  const save = (next: NotifPrefs) => {
    setPrefs(next);
    localStorage.setItem(NOTIF_PREFS_KEY, JSON.stringify(next));
  };
  return [prefs, save];
}

function NotificationPreferences() {
  const [prefs, save] = useNotifPrefs();
  const toggle = (key: keyof NotifPrefs) => {
    const next = { ...prefs, [key]: !prefs[key] };
    save(next);
    toast.success(`${key} notifications ${next[key] ? "enabled" : "disabled"}`);
  };
  const channels: { key: keyof NotifPrefs; label: string; desc: string; icon: typeof Mail }[] = [
    { key: "email", label: "Email Alerts", desc: "Receive status updates via email", icon: Mail },
    { key: "push", label: "Push Notifications", desc: "Browser push alerts for milestones", icon: Bell },
    { key: "sms", label: "SMS Updates", desc: "Text message alerts for key changes", icon: Smartphone },
  ];
  return (
    <Card className="mt-6">
      <CardHeader className="pb-3">
        <CardTitle className="text-base font-semibold flex items-center gap-2">
          <Bell className="w-4 h-4 text-secondary" />
          Status Update Notifications
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {channels.map(({ key, label, desc, icon: Icon }) => (
          <div key={key} className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center">
                <Icon className="w-4 h-4 text-muted-foreground" />
              </div>
              <div className="min-w-0">
                <Label className="text-sm font-medium cursor-pointer">{label}</Label>
                <p className="text-xs text-muted-foreground">{desc}</p>
              </div>
            </div>
            <Switch checked={prefs[key]} onCheckedChange={() => toggle(key)} />
          </div>
        ))}
      </CardContent>
    </Card>
  );
}

/* ───────────── page ───────────── */

export default function RequestStatus() {
  const navigate = useNavigate();
  const request = useActiveRequest();
  const [copied, setCopied] = useState(false);

  // CRM workflow sub-status (keyed off the request's CRM ticket id)
  const crmSubStatus = useSyncExternalStore(
    subscribeWorkflow,
    () => {
      const key = request?.crmTicketId ?? request?.id ?? "";
      return key ? (getLatestWorkflowFor(key)?.customerSubStatus ?? "") : "";
    },
    () => ""
  );

  const rejectedDocs = useMemo(
    () =>
      request?.documents.filter(
        (d) => d.status === "rejected" || d.status === "reupload_required"
      ) ?? [],
    [request]
  );

  if (!request) {
    return (
      <main className="min-h-screen bg-background">
        <div className="max-w-2xl mx-auto px-4 py-12">
          <button
            onClick={() => navigate("/dashboard")}
            className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground mb-6"
          >
            <ChevronLeft className="w-4 h-4" /> Back to Dashboard
          </button>
          <Card>
            <CardContent className="p-10 text-center">
              <ClipboardCheck className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
              <h2 className="text-lg font-semibold mb-1">No active onboarding request</h2>
              <p className="text-sm text-muted-foreground mb-4">
                Create a request from your dashboard to start onboarding with Prolt.
              </p>
              <Button onClick={() => navigate("/dashboard")}>Go to Dashboard</Button>
            </CardContent>
          </Card>
        </div>
      </main>
    );
  }

  const copyId = async () => {
    try {
      await navigator.clipboard.writeText(request.id);
      setCopied(true);
      toast.success("Copied!");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Failed to copy");
    }
  };

  return (
    <main className="min-h-screen bg-background">
      <div className="max-w-3xl mx-auto px-4 py-8">
        <button
          onClick={() => navigate("/dashboard")}
          className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground mb-6"
        >
          <ChevronLeft className="w-4 h-4" /> Back to Dashboard
        </button>

        <div className="flex items-start justify-between mb-6 gap-4">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Your Onboarding</h1>
            <p className="text-sm text-muted-foreground">
              Track every step from request to activation.
            </p>
          </div>
          <button
            onClick={copyId}
            className="flex items-center gap-1.5 text-xs font-mono text-muted-foreground hover:text-foreground transition-colors shrink-0"
          >
            {request.id}
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
          </button>
        </div>

        {request.terminated && (
          <Card className="border-destructive/50 bg-destructive/5 mb-6">
            <CardContent className="flex flex-col sm:flex-row sm:items-center gap-4 p-4">
              <div className="flex items-start gap-3 flex-1 min-w-0">
                <AlertTriangle className="w-5 h-5 text-destructive shrink-0 mt-0.5" />
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-destructive">Request Terminated</p>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {request.terminationReason || "Request terminated after onboarding review."}
                  </p>
                </div>
              </div>
              <Button
                size="sm"
                variant="destructive"
                className="gap-1.5 shrink-0"
                onClick={() => {
                  reInitiateRequest(request.id);
                  toast.success("Request re-initiated — Contact Scheduled");
                }}
              >
                <RotateCcw className="w-3.5 h-3.5" /> Re-Initiate Request
              </Button>
            </CardContent>
          </Card>
        )}



        {rejectedDocs.length > 0 && (
          <Card className="border-destructive/40 bg-destructive/5 mb-6">
            <CardContent className="flex items-start gap-3 p-4">
              <AlertTriangle className="w-5 h-5 text-destructive shrink-0 mt-0.5" />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-foreground">
                  {rejectedDocs.length} document{rejectedDocs.length > 1 ? "s" : ""} need your attention
                </p>
                <ul className="mt-1 text-xs text-muted-foreground space-y-0.5">
                  {rejectedDocs.map((d) => (
                    <li key={d.id}>
                      <span className="font-medium text-foreground">{DOCUMENT_LABELS[d.kind]}:</span>{" "}
                      {d.rejectionReason || "Please re-upload."}
                    </li>
                  ))}
                </ul>
              </div>
            </CardContent>
          </Card>
        )}

        <Card>
          <CardContent className="p-6">
            <ProgressRing stage={request.stage} subStatus={crmSubStatus} />
            <Timeline request={request} />
            <div className="mt-6 pt-4 border-t border-border text-xs text-muted-foreground text-center">
              Last updated {format(new Date(request.updatedAt), "MMM d, yyyy 'at' h:mm a")}
            </div>
          </CardContent>
        </Card>

        <OnboardingSubmissionForm request={request} />


        <Card className="mt-6">
          <CardHeader className="pb-3">
            <CardTitle className="text-base font-semibold flex items-center gap-2">
              <Info className="w-4 h-4 text-secondary" />
              Frequently Asked Questions
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Accordion type="single" collapsible className="w-full">
              <AccordionItem value="timeline">
                <AccordionTrigger className="text-sm">How long does the entire process take?</AccordionTrigger>
                <AccordionContent className="text-sm text-muted-foreground">
                  The typical end-to-end timeline is 21–30 days from submission to activation. Document collection and review usually take 5–10 days combined.
                </AccordionContent>
              </AccordionItem>
              <AccordionItem value="docs">
                <AccordionTrigger className="text-sm">When can I upload documents?</AccordionTrigger>
                <AccordionContent className="text-sm text-muted-foreground">
                  Document upload is automatically enabled once your request reaches the <strong>Document Collection</strong> stage.
                </AccordionContent>
              </AccordionItem>
              <AccordionItem value="rejected">
                <AccordionTrigger className="text-sm">A document was rejected — what now?</AccordionTrigger>
                <AccordionContent className="text-sm text-muted-foreground">
                  Open the rejected row above, read the CRM note, then click <strong>Re-upload</strong> to submit a fresh copy. Status will reset to "Pending Verification".
                </AccordionContent>
              </AccordionItem>
            </Accordion>
          </CardContent>
        </Card>

        <Card className="mt-6 border-secondary/30 bg-secondary/5">
          <CardContent className="flex flex-col sm:flex-row items-start gap-4 p-6">
            <div className="flex-shrink-0 w-12 h-12 rounded-full bg-secondary/20 flex items-center justify-center">
              <MessageCircle className="w-6 h-6 text-secondary" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-foreground">Need Help With Your Onboarding?</p>
              <p className="text-xs text-muted-foreground mt-0.5">
                Contact your assigned Sales CRM for document assistance, onboarding updates, or installation support.
              </p>
              <div className="mt-3 rounded-md bg-background/60 border border-border/40 p-3 space-y-1">
                <p className="text-sm font-semibold text-foreground">Nidhi Sharma</p>
                <p className="text-xs text-muted-foreground flex items-center gap-1.5">
                  <Mail className="w-3 h-3" /> nidhi.sharma@probus.io
                </p>
                <p className="text-xs text-muted-foreground flex items-center gap-1.5">
                  <PhoneCall className="w-3 h-3" /> +91 98765 43210
                </p>
              </div>
            </div>
            <div className="flex flex-col gap-2 shrink-0">
              <Button size="sm" variant="outline" className="gap-1.5" asChild>
                <a href="mailto:nidhi.sharma@probus.io"><Mail className="w-3.5 h-3.5" /> Email CRM</a>
              </Button>
              <Button size="sm" variant="secondary" className="gap-1.5" asChild>
                <a href="tel:+919876543210"><PhoneCall className="w-3.5 h-3.5" /> Call CRM</a>
              </Button>
            </div>
          </CardContent>
        </Card>


        <NotificationPreferences />
      </div>
    </main>
  );
}
