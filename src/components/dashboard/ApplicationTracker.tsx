import { useState, useEffect, useSyncExternalStore } from "react";
import { useNavigate } from "react-router-dom";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import {
  ClipboardCheck,
  Phone,
  FileText,
  ShieldCheck,
  ShoppingCart,
  HardHat,
  Wrench,
  CheckCircle2,
  Copy,
  Check,
  ChevronDown,
  ChevronUp,
  AlertTriangle,
  RotateCcw,
  XCircle,
  HelpCircle,
} from "lucide-react";
import { ApplicationStatus, saveApplicationStatus, getAllApplicationStatuses, saveAllApplicationStatuses, type ApplicationStatusStep } from "@/lib/auth";
import { format } from "date-fns";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { getActiveRequest, subscribe, advanceStage, terminateRequest, reInitiateRequest, STAGE_TIMELINES, type OnboardingStage } from "@/lib/onboardingRequests";
import { getLatestWorkflowFor, subscribeWorkflow } from "@/lib/crmWorkflowStore";

interface ApplicationTrackerProps {
  application: ApplicationStatus;
}

const STATUS_STEPS: { id: ApplicationStatusStep; label: string; icon: typeof ClipboardCheck; description: string; timeline: string }[] = [
  { id: 'submitted', label: 'Submitted', icon: ClipboardCheck, description: 'Request received, awaiting team assignment', timeline: STAGE_TIMELINES.submitted },
  { id: 'contact_scheduled', label: 'Contact Scheduled', icon: Phone, description: 'Our onboarding team will contact you shortly.', timeline: STAGE_TIMELINES.contact_scheduled },
  { id: 'document_collection', label: 'Document Collection', icon: FileText, description: 'Upload your KYC documents to proceed.', timeline: STAGE_TIMELINES.document_collection },
  { id: 'document_review', label: 'Document Review', icon: ShieldCheck, description: 'Our team is reviewing your documents.', timeline: STAGE_TIMELINES.document_review },
  { id: 'purchase_order', label: 'Purchase Order', icon: ShoppingCart, description: 'Purchase order and installation planning in progress.', timeline: STAGE_TIMELINES.purchase_order },
  { id: 'ready_for_installation', label: 'Ready for Installation', icon: HardHat, description: 'Site cleared — installation scheduling in progress.', timeline: STAGE_TIMELINES.ready_for_installation },
  { id: 'installation', label: 'Installation', icon: Wrench, description: 'Field installation and meter setup in progress.', timeline: STAGE_TIMELINES.installation },
  { id: 'active', label: 'Active', icon: CheckCircle2, description: 'Meter installed successfully and system is now active.', timeline: STAGE_TIMELINES.active },
];

// Map removed legacy stage to its replacement.
const normalizeStatus = (s: ApplicationStatusStep): ApplicationStatusStep =>
  (s as string) === 'under_processing' ? 'document_collection' : s;

export const ApplicationTracker = ({ application }: ApplicationTrackerProps) => {
  const navigate = useNavigate();
  const [copied, setCopied] = useState(false);
  const [isOpen, setIsOpen] = useState(true);
  const [localStatus, setLocalStatus] = useState<ApplicationStatusStep>(normalizeStatus(application.status));

  useEffect(() => {
    setLocalStatus(normalizeStatus(application.status));
  }, [application.status]);

  // Subscribe to onboarding request store for document rejection state + termination
  const storeSnapshot = useSyncExternalStore(
    subscribe,
    () => {
      const r = getActiveRequest();
      const count = r?.documents.filter(d => d.status === 'rejected' || d.status === 'reupload_required').length ?? 0;
      return `${count}|${r?.terminated ? '1' : '0'}|${r?.id ?? ''}`;
    },
    () => "0|0|"
  );
  const [rejectedDocsStr, terminatedFlag, activeReqId] = storeSnapshot.split('|');
  const hasRejection = parseInt(rejectedDocsStr, 10) > 0;
  const isTerminated = terminatedFlag === '1';

  // CRM workflow sub-status injection (keyed off the application/ticket id)
  const crmSubStatus = useSyncExternalStore(
    subscribeWorkflow,
    () => getLatestWorkflowFor(application.applicationId)?.customerSubStatus ?? "",
    () => ""
  );

  const effectiveApplication = { ...application, status: localStatus };
  const trackerTitle = `Your Journey to Savings: Track Your Request`;
  const currentStepIndex = STATUS_STEPS.findIndex(s => s.id === effectiveApplication.status);
  const safeIdx = currentStepIndex < 0 ? 0 : currentStepIndex;
  const progressValue = ((safeIdx + 1) / STATUS_STEPS.length) * 100;

  const getStepTimestamp = (stepId: string): string | null => {
    const entry = application.statusHistory?.find(h => h.status === stepId);
    return entry?.updatedAt || null;
  };

  const copyApplicationId = async (e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await navigator.clipboard.writeText(application.applicationId);
      setCopied(true);
      toast.success("Application ID copied!");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Failed to copy");
    }
  };

  const persistStatus = (next: ApplicationStatusStep) => {
    const now = new Date().toISOString();
    const updated: ApplicationStatus = {
      ...application,
      status: next,
      updatedAt: now,
      statusHistory: [...(application.statusHistory || []), { status: next, updatedAt: now }],
    };
    try {
      saveApplicationStatus(updated);
      const all = getAllApplicationStatuses();
      const idx = all.findIndex(a => a.applicationId === application.applicationId);
      if (idx >= 0) {
        all[idx] = updated;
        saveAllApplicationStatuses(all);
      }
    } catch {}
  };

  const moveStage = (delta: number, e: React.MouseEvent) => {
    e.stopPropagation();
    const target = Math.max(0, Math.min(STATUS_STEPS.length - 1, safeIdx + delta));
    if (target === safeIdx) return;
    const next = STATUS_STEPS[target].id;
    setLocalStatus(next);
    persistStatus(next);
    // Mirror into onboarding store so /request-status timeline + progress ring stay in sync.
    try {
      const req = getActiveRequest();
      if (req) advanceStage(req.id, next as OnboardingStage);
    } catch {}
    toast.success(`Stage → ${STATUS_STEPS[target].label}`);
  };


  const currentStep = STATUS_STEPS[safeIdx];

  // SVG circular progress
  const radius = 40;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (progressValue / 100) * circumference;

  return (
    <Card className="border-border bg-card overflow-hidden">
      <Collapsible open={isOpen} onOpenChange={setIsOpen}>
        <CollapsibleTrigger asChild>
          <div className="p-4 cursor-pointer hover:bg-muted/30 transition-colors">
            <div className="flex items-center gap-4">
              <div className="relative flex-shrink-0 w-24 h-24">
                <svg className="w-24 h-24 -rotate-90" viewBox="0 0 96 96">
                  <circle cx="48" cy="48" r={radius} fill="none" stroke="hsl(var(--border))" strokeWidth="6" />
                  <circle
                    cx="48" cy="48" r={radius} fill="none"
                    stroke="hsl(var(--secondary))"
                    strokeWidth="6"
                    strokeLinecap="round"
                    strokeDasharray={circumference}
                    strokeDashoffset={strokeDashoffset}
                    className="transition-all duration-700"
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-lg font-bold text-foreground tabular-nums">{safeIdx + 1}/{STATUS_STEPS.length}</span>
                </div>
              </div>

              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-foreground mb-0.5">{trackerTitle}</p>
                <div className="flex items-center gap-2 flex-wrap mb-1">
                  <span className="font-mono text-xs text-muted-foreground">
                    {application.applicationId}
                  </span>
                  <Button variant="ghost" size="sm" onClick={copyApplicationId} className="h-5 w-5 p-0">
                    {copied ? <Check className="w-3 h-3 text-accent" /> : <Copy className="w-3 h-3 text-muted-foreground" />}
                  </Button>
                </div>
                <Badge
                  variant="secondary"
                  className={cn(
                    "capitalize mb-1",
                    isTerminated
                      ? "bg-destructive/15 text-destructive border-destructive/30"
                      : "bg-secondary/20 text-secondary border-secondary/30",
                  )}
                >
                  {isTerminated ? "Terminated" : currentStep?.label || 'Unknown'}
                </Badge>
                <p className="text-xs text-muted-foreground mt-1">
                  {isTerminated ? "Request terminated after onboarding review." : currentStep?.description}
                </p>
                {!isTerminated && crmSubStatus && (
                  <p className="text-[11px] text-foreground/80 mt-1 italic">
                    CRM update: {crmSubStatus}
                  </p>
                )}
                {!isTerminated && currentStep?.timeline && (
                  <p className="text-[11px] text-secondary mt-0.5">⏱ {currentStep.timeline}</p>
                )}
              </div>

              {/* Manual stage simulation controls (prototype) */}
              <div className="flex flex-col gap-1 flex-shrink-0" onClick={(e) => e.stopPropagation()}>
                <Button
                  variant="outline"
                  size="icon"
                  className="h-6 w-6"
                  onClick={(e) => moveStage(1, e)}
                  disabled={safeIdx >= STATUS_STEPS.length - 1}
                  title="Advance stage (demo)"
                >
                  <ChevronUp className="w-3.5 h-3.5" />
                </Button>
                <Button
                  variant="outline"
                  size="icon"
                  className="h-6 w-6"
                  onClick={(e) => moveStage(-1, e)}
                  disabled={safeIdx <= 0}
                  title="Rewind stage (demo)"
                >
                  <ChevronDown className="w-3.5 h-3.5" />
                </Button>
                <Button
                  variant="outline"
                  size="icon"
                  className={cn("h-6 w-6", isTerminated ? "text-secondary" : "text-destructive")}
                  onClick={(e) => {
                    e.stopPropagation();
                    if (!activeReqId) return;
                    if (isTerminated) {
                      reInitiateRequest(activeReqId);
                      toast.success("Request re-initiated — Contact Scheduled");
                    } else {
                      terminateRequest(activeReqId);
                      toast.error("Request terminated (demo)");
                    }
                  }}
                  disabled={!activeReqId}
                  title={isTerminated ? "Re-initiate request (demo)" : "Terminate request (demo)"}
                >
                  {isTerminated ? <RotateCcw className="w-3.5 h-3.5" /> : <XCircle className="w-3.5 h-3.5" />}
                </Button>
              </div>

              <ChevronDown className={cn("w-5 h-5 text-muted-foreground transition-transform flex-shrink-0", isOpen && "rotate-180")} />
            </div>

            {isTerminated && (
              <div className="mt-3 flex items-start justify-between gap-2 rounded-md border border-destructive/50 bg-destructive/5 px-3 py-2">
                <div className="flex items-start gap-2 min-w-0">
                  <AlertTriangle className="w-4 h-4 text-destructive shrink-0 mt-0.5" />
                  <p className="text-xs text-foreground leading-snug">
                    Request terminated after onboarding review. Re-initiate to restart the flow.
                  </p>
                </div>
                <Button
                  size="sm"
                  variant="destructive"
                  className="gap-1 h-7 shrink-0"
                  onClick={(e) => {
                    e.stopPropagation();
                    if (activeReqId) {
                      reInitiateRequest(activeReqId);
                      toast.success("Request re-initiated — Contact Scheduled");
                    }
                  }}
                >
                  <RotateCcw className="w-3 h-3" /> Re-Initiate
                </Button>
              </div>
            )}

            {hasRejection && !isTerminated && (
              <div className="mt-3 flex items-start gap-2 rounded-md border border-destructive/40 bg-destructive/5 px-3 py-2">
                <AlertTriangle className="w-4 h-4 text-destructive shrink-0 mt-0.5" />
                <p className="text-xs text-foreground leading-snug">
                  There is an issue with one of your documents. Please check{" "}
                  <span className="font-semibold">Full Status</span> and re-upload the required document.
                </p>
              </div>
            )}
          </div>
        </CollapsibleTrigger>

        <CollapsibleContent>
          <div className="px-4 pb-4 pt-0 border-t border-border">
            <div className="relative mt-4">
              <div className="absolute left-[19px] top-0 bottom-0 w-0.5 bg-border" />
              <div className="space-y-4">
                {STATUS_STEPS.map((step, index) => {
                  const isCompleted = index < safeIdx;
                  const isCurrent = index === safeIdx;
                  const isPending = index > safeIdx;
                  const StepIcon = step.icon;
                  const timestamp = getStepTimestamp(step.id);
                  const highlightReview = hasRejection && step.id === 'document_review';

                  return (
                    <div key={step.id} className="relative flex items-center gap-4">
                      <div className={cn(
                        "relative z-10 flex-shrink-0 w-10 h-10 rounded-full flex items-center justify-center",
                        isCompleted && "bg-accent/20 text-accent",
                        isCurrent && "bg-secondary/20 text-secondary ring-2 ring-secondary/50",
                        isPending && "bg-muted text-muted-foreground",
                        highlightReview && "bg-destructive/15 text-destructive ring-2 ring-destructive/50"
                      )}>
                        <StepIcon className="w-4 h-4" />
                      </div>
                      <div className={cn("flex-1", isPending && !highlightReview && "opacity-50")}>
                        <div className="flex items-center gap-1.5">
                          <p className={cn(
                            "text-sm font-medium",
                            isCurrent ? "text-foreground" : "text-muted-foreground",
                            highlightReview && "text-destructive font-semibold"
                          )}>
                            {step.label}
                            {highlightReview && (
                              <span className="ml-2 text-[10px] uppercase tracking-wider">Attention</span>
                            )}
                          </p>
                          <TooltipProvider delayDuration={150}>
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <HelpCircle className="w-3 h-3 text-muted-foreground/60 hover:text-muted-foreground cursor-help" />
                              </TooltipTrigger>
                              <TooltipContent side="right" className="max-w-[240px] text-xs">
                                <p className="font-semibold">{step.label}</p>
                                <p className="text-muted-foreground mt-0.5">{step.description}</p>
                                <p className="mt-1 font-semibold text-secondary">⏱ {step.timeline}</p>
                                {timestamp && (
                                  <p className="mt-1 text-[10px] text-muted-foreground">
                                    Last updated {format(new Date(timestamp), "MMM d, yyyy 'at' h:mm a")}
                                  </p>
                                )}
                              </TooltipContent>
                            </Tooltip>
                          </TooltipProvider>
                        </div>
                        <p className="text-xs text-muted-foreground">{step.description}</p>
                        <p className="text-[11px] text-secondary mt-0.5">⏱ {step.timeline}</p>
                        {timestamp && (isCompleted || isCurrent) && (
                          <p className="text-xs text-muted-foreground mt-0.5">
                            {format(new Date(timestamp), "MMM d, yyyy 'at' h:mm a")}
                          </p>
                        )}
                      </div>
                      {isCompleted && <Check className="w-4 h-4 text-accent" />}
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="mt-4 pt-4 border-t border-border flex flex-col items-center gap-2">
              <p className="text-xs text-muted-foreground">
                Last updated: {format(new Date(application.updatedAt), "MMM d, yyyy 'at' h:mm a")}
              </p>
              <Button variant="outline" size="sm" className="gap-1.5" onClick={() => navigate("/request-status")}>
                View Full Status
              </Button>
            </div>
          </div>
        </CollapsibleContent>
      </Collapsible>
    </Card>
  );
};
