import { useState, useSyncExternalStore } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Check, Clock, ArrowRight, MessageSquare, User, Calendar, Send, FileCheck2, FileX2, X, ShieldCheck, Eye, Download, RotateCcw, FileText } from "lucide-react";
import { format } from "date-fns";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import {
  TICKET_STAGES,
  type OnboardingTicket,
} from "@/lib/salesRBACData";
import {
  DOCUMENT_LABELS,
  getRequestByCrmTicketId,
  setDocumentStatus,
  notifyConsumerDocumentReview,
  subscribe as subscribeOnboarding,
  type UploadedDocument,
  type OnboardingRequest,
} from "@/lib/onboardingRequests";
import DemoDocumentVerification from "./DemoDocumentVerification";

interface CustomerProgressDialogProps {
  ticket: OnboardingTicket | null;
  open: boolean;
  onClose: () => void;
  onAddRemark?: (ticketId: string, remark: string) => void;
}

const CustomerProgressDialog = ({ ticket, open, onClose, onAddRemark }: CustomerProgressDialogProps) => {
  const [remark, setRemark] = useState("");
  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [rejectMode, setRejectMode] = useState<"rejected" | "reupload_required">("rejected");
  const [rejectReason, setRejectReason] = useState("");
  const [previewDoc, setPreviewDoc] = useState<UploadedDocument | null>(null);

  // Subscribe to onboarding store so doc review updates re-render the panel.
  const reqSnapshot = useSyncExternalStore(
    subscribeOnboarding,
    () => {
      if (!ticket) return "";
      const r = getRequestByCrmTicketId(ticket.id);
      return r ? `${r.id}:${r.updatedAt}:${r.documents.length}` : "";
    },
    () => ""
  );
  const onboardingReq: OnboardingRequest | null = ticket
    ? getRequestByCrmTicketId(ticket.id)
    : null;
  void reqSnapshot;

  const handleApprove = (doc: UploadedDocument) => {
    if (!onboardingReq) return;
    setDocumentStatus(onboardingReq.id, doc.id, "approved", undefined, "CRM");
    notifyConsumerDocumentReview(onboardingReq, DOCUMENT_LABELS[doc.kind], "approved");
    toast.success(`${DOCUMENT_LABELS[doc.kind]} approved`);
  };

  const handleReject = (doc: UploadedDocument) => {
    if (!onboardingReq || !rejectReason.trim()) return;
    setDocumentStatus(onboardingReq.id, doc.id, rejectMode, rejectReason.trim(), "CRM");
    notifyConsumerDocumentReview(onboardingReq, DOCUMENT_LABELS[doc.kind], rejectMode, rejectReason.trim());
    toast.error(
      `${DOCUMENT_LABELS[doc.kind]} ${rejectMode === "reupload_required" ? "re-upload requested" : "rejected"} — customer notified`
    );
    setRejectingId(null);
    setRejectReason("");
  };

  const handleDownload = (doc: UploadedDocument) => {
    if (!doc.dataUrl) {
      toast.info("File preview unavailable in mock mode");
      return;
    }
    const a = document.createElement("a");
    a.href = doc.dataUrl;
    a.download = doc.fileName;
    a.click();
  };


  if (!ticket) return null;

  const currentIdx = TICKET_STAGES.indexOf(ticket.currentStage);

  const stageData = TICKET_STAGES.map((stage, idx) => {
    const historyEntry = ticket.stageHistory.find(h => h.stage === stage);
    const isCompleted = idx < currentIdx;
    const isCurrent = idx === currentIdx;
    const isPending = idx > currentIdx;

    let durationDays = 0;
    let durationHours = 0;
    if (historyEntry) {
      const exit = historyEntry.exitedAt ? new Date(historyEntry.exitedAt).getTime() : Date.now();
      const enter = new Date(historyEntry.enteredAt).getTime();
      const diffMs = exit - enter;
      durationDays = Math.floor(diffMs / 86400000);
      durationHours = Math.floor((diffMs % 86400000) / 3600000);
    }

    const stageNotes = ticket.actionNotes.filter(
      n => n.fromStage === stage || n.toStage === stage
    );

    return { stage, idx, isCompleted, isCurrent, isPending, historyEntry, durationDays, durationHours, stageNotes };
  });

  const totalDays = Math.round(
    (Date.now() - new Date(ticket.createdDate).getTime()) / 86400000
  );

  const handleSubmitRemark = () => {
    if (!remark.trim() || !onAddRemark) return;
    onAddRemark(ticket.id, remark.trim());
    setRemark("");
  };

  return (
    <Dialog open={open} onOpenChange={() => onClose()}>
      <DialogContent className="max-w-2xl max-h-[85vh] p-0 gap-0 flex flex-col">
        <DialogHeader className="p-5 pb-3 border-b border-border">
          <DialogTitle className="text-base font-semibold flex items-center gap-2">
            Onboarding History — {ticket.customerName}
            <Badge variant="outline" className="text-[10px] font-normal">
              {ticket.id}
            </Badge>
          </DialogTitle>
          <div className="flex items-center gap-3 text-xs text-muted-foreground mt-1">
            <span>Started {format(new Date(ticket.createdDate), "dd MMM yyyy")}</span>
            <span>•</span>
            <span className="font-medium text-foreground">{totalDays} days total</span>
            <span>•</span>
            <span>{ticket.sanctionedLoadMW} MW</span>
          </div>
        </DialogHeader>

        <ScrollArea className="flex-1 min-h-0 overflow-y-auto" style={{ maxHeight: "calc(85vh - 160px)" }}>
          <div className="p-5 space-y-1">
            {stageData.map((s, i) => {
              const isLast = i === TICKET_STAGES.length - 1;
              return (
                <div key={s.stage} className="relative">
                  {!isLast && (
                    <div
                      className={cn(
                        "absolute left-[15px] top-[32px] w-0.5 bottom-0",
                        s.isCompleted ? "bg-emerald-400" : "bg-border"
                      )}
                    />
                  )}
                  <div className="flex gap-3 pb-4">
                    <div
                      className={cn(
                        "w-8 h-8 rounded-full flex items-center justify-center shrink-0 text-xs font-bold border-2 z-10",
                        s.isCompleted && "bg-emerald-500/20 border-emerald-500 text-emerald-600",
                        s.isCurrent && "bg-yellow-400/20 border-yellow-500 text-yellow-700 ring-2 ring-yellow-400/40",
                        s.isPending && "bg-muted border-border text-muted-foreground"
                      )}
                    >
                      {s.isCompleted ? <Check className="w-4 h-4" /> : i + 1}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span
                          className={cn(
                            "text-sm font-medium",
                            s.isCurrent && "text-yellow-700",
                            s.isCompleted && "text-foreground",
                            s.isPending && "text-muted-foreground"
                          )}
                        >
                          {s.stage}
                        </span>
                        {s.isCurrent && (
                          <Badge className="bg-yellow-400/20 text-yellow-700 text-[9px] px-1.5">Current</Badge>
                        )}
                        {s.isCompleted && s.historyEntry && (
                          <span className="text-[10px] text-emerald-600 font-medium">
                            ✓ {s.durationDays > 0 ? `${s.durationDays}d ` : ""}{s.durationHours}h
                          </span>
                        )}
                        {s.isCurrent && s.historyEntry && (
                          <span className={cn(
                            "text-[10px] font-medium",
                            s.durationDays > 2 ? "text-destructive" : "text-amber-600"
                          )}>
                            <Clock className="w-3 h-3 inline mr-0.5" />
                            {s.durationDays > 0 ? `${s.durationDays}d ` : ""}{s.durationHours}h
                          </span>
                        )}
                      </div>
                      {s.historyEntry && (
                        <div className="flex items-center gap-3 mt-1 text-[10px] text-muted-foreground">
                          <span className="flex items-center gap-1">
                            <Calendar className="w-3 h-3" />
                            Entered: {format(new Date(s.historyEntry.enteredAt), "dd MMM, h:mm a")}
                          </span>
                          {s.historyEntry.exitedAt && (
                            <span>Exited: {format(new Date(s.historyEntry.exitedAt), "dd MMM, h:mm a")}</span>
                          )}
                        </div>
                      )}
                      {s.stageNotes.length > 0 && (
                        <div className="mt-2 space-y-1.5">
                          {s.stageNotes.map((note) => (
                            <div key={note.id} className="flex items-start gap-2 p-2 rounded-md bg-muted/40 border border-border/40">
                              <MessageSquare className="w-3.5 h-3.5 text-muted-foreground shrink-0 mt-0.5" />
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <span className="text-[11px] font-medium text-foreground flex items-center gap-1">
                                    <User className="w-3 h-3" /> {note.employeeName}
                                  </span>
                                  <span className="text-[10px] text-muted-foreground">
                                    {format(new Date(note.timestamp), "dd MMM, h:mm a")}
                                  </span>
                                  {note.fromStage !== note.toStage && (
                                    <span className="text-[10px] text-secondary flex items-center gap-0.5">
                                      <ArrowRight className="w-3 h-3" />{note.toStage}
                                    </span>
                                  )}
                                </div>
                                <p className="text-[11px] text-muted-foreground mt-0.5 leading-relaxed">{note.note}</p>
                                {note.followUpDate && (
                                  <p className="text-[10px] text-amber-600 mt-0.5">
                                    Follow-up: {format(new Date(note.followUpDate), "dd MMM yyyy")}
                                  </p>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                      {s.isPending && (
                        <p className="text-[11px] text-muted-foreground/60 mt-1 italic">Pending</p>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* ───────────── Prototype mock document verification ───────────── */}
          <DemoDocumentVerification
            stage={ticket.currentStage}
            customerName={ticket.customerName}
          />

          {/* ───────────── Document Review Panel ───────────── */}
          {onboardingReq && (
            <div className="px-5 pb-5">
              <div className="rounded-lg border border-border bg-muted/20 p-3">
                <div className="flex items-center gap-2 mb-2">
                  <ShieldCheck className="w-4 h-4 text-secondary" />
                  <h4 className="text-sm font-semibold">Document Verification</h4>
                  <Badge variant="outline" className="text-[10px] ml-auto">
                    {onboardingReq.documents.length} uploaded
                  </Badge>
                </div>
                {onboardingReq.documents.length === 0 ? (
                  <p className="text-[11px] text-muted-foreground italic">
                    Customer has not uploaded any KYC documents yet.
                  </p>
                ) : (
                  <div className="space-y-2 max-h-[320px] overflow-y-auto pr-1">
                    {onboardingReq.documents.map((doc) => {
                      const statusColor =
                        doc.status === "approved"
                          ? "bg-emerald-500/15 text-emerald-600 border-emerald-500/30"
                          : doc.status === "rejected" || doc.status === "reupload_required"
                          ? "bg-destructive/15 text-destructive border-destructive/30"
                          : "bg-amber-500/15 text-amber-600 border-amber-500/30";
                      const isPending = doc.status === "pending_verification";
                      return (
                        <div
                          key={doc.id}
                          className="rounded-md bg-background border border-border/60 p-2.5"
                        >
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-[12px] font-medium">
                              {DOCUMENT_LABELS[doc.kind]}
                            </span>
                            <Badge className={cn("text-[9px] px-1.5 border", statusColor)}>
                              {doc.status.replace(/_/g, " ")}
                            </Badge>
                            <span className="text-[10px] text-muted-foreground ml-auto">
                              {format(new Date(doc.uploadedAt), "dd MMM, h:mm a")}
                            </span>
                          </div>
                          <p className="text-[10px] text-muted-foreground mt-0.5 truncate">
                            {doc.fileName} • {(doc.fileSize / 1024).toFixed(0)} KB • Uploaded by {doc.uploadedBy === "crm" ? "CRM" : "Customer"}
                          </p>
                          {doc.rejectionReason && (
                            <p className="text-[10px] text-destructive mt-1 italic">
                              Reason: {doc.rejectionReason}
                            </p>
                          )}

                          {rejectingId !== doc.id && (
                            <div className="flex flex-wrap gap-1.5 mt-2">
                              <Button
                                size="sm"
                                variant="outline"
                                className="h-7 text-[11px] gap-1"
                                onClick={() => setPreviewDoc(doc)}
                              >
                                <Eye className="w-3 h-3" /> View
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                className="h-7 text-[11px] gap-1"
                                onClick={() => handleDownload(doc)}
                              >
                                <Download className="w-3 h-3" /> Download
                              </Button>
                              {isPending && (
                                <>
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    className="h-7 text-[11px] gap-1 border-emerald-500/30 text-emerald-600 hover:bg-emerald-500/10"
                                    onClick={() => handleApprove(doc)}
                                  >
                                    <FileCheck2 className="w-3 h-3" /> Verify
                                  </Button>
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    className="h-7 text-[11px] gap-1 border-destructive/30 text-destructive hover:bg-destructive/10"
                                    onClick={() => {
                                      setRejectingId(doc.id);
                                      setRejectMode("rejected");
                                      setRejectReason("");
                                    }}
                                  >
                                    <FileX2 className="w-3 h-3" /> Reject
                                  </Button>
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    className="h-7 text-[11px] gap-1 border-amber-500/40 text-amber-600 hover:bg-amber-500/10"
                                    onClick={() => {
                                      setRejectingId(doc.id);
                                      setRejectMode("reupload_required");
                                      setRejectReason("");
                                    }}
                                  >
                                    <RotateCcw className="w-3 h-3" /> Request Re-upload
                                  </Button>
                                </>
                              )}
                            </div>
                          )}

                          {rejectingId === doc.id && (
                            <div className="mt-2 space-y-1.5">
                              <Textarea
                                placeholder={
                                  rejectMode === "reupload_required"
                                    ? "Reason for re-upload request (e.g. image blurry, signature missing)…"
                                    : "Reason for rejection (visible to customer)…"
                                }
                                value={rejectReason}
                                onChange={(e) => setRejectReason(e.target.value)}
                                className="min-h-[50px] text-[11px] resize-none"
                                autoFocus
                              />
                              <div className="flex gap-2">
                                <Button
                                  size="sm"
                                  variant="destructive"
                                  className="h-7 text-[11px] gap-1"
                                  disabled={!rejectReason.trim()}
                                  onClick={() => handleReject(doc)}
                                >
                                  <Send className="w-3 h-3" />
                                  {rejectMode === "reupload_required" ? "Send Request" : "Send Rejection"}
                                </Button>
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  className="h-7 text-[11px] gap-1"
                                  onClick={() => {
                                    setRejectingId(null);
                                    setRejectReason("");
                                  }}
                                >
                                  <X className="w-3 h-3" /> Cancel
                                </Button>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}
        </ScrollArea>

        {/* Add Remark Input */}
        {onAddRemark && (
          <div className="border-t border-border p-4 flex gap-2 items-end">
            <Textarea
              placeholder="Add a remark or comment for this customer…"
              value={remark}
              onChange={(e) => setRemark(e.target.value)}
              className="min-h-[60px] max-h-[100px] text-sm resize-none flex-1"
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  handleSubmitRemark();
                }
              }}
            />
            <Button
              size="sm"
              disabled={!remark.trim()}
              onClick={handleSubmitRemark}
              className="h-9 gap-1.5"
            >
              <Send className="w-3.5 h-3.5" /> Add
            </Button>
          </div>
        )}
      </DialogContent>

      {/* Document Preview Modal */}
      <Dialog open={!!previewDoc} onOpenChange={(o) => !o && setPreviewDoc(null)}>
        <DialogContent className="max-w-3xl p-0 gap-0">
          <DialogHeader className="p-4 border-b border-border">
            <DialogTitle className="text-sm font-semibold flex items-center gap-2">
              <FileText className="w-4 h-4" />
              {previewDoc ? DOCUMENT_LABELS[previewDoc.kind] : ""}
              {previewDoc && (
                <span className="text-[10px] text-muted-foreground font-normal ml-2">
                  {previewDoc.fileName}
                </span>
              )}
            </DialogTitle>
          </DialogHeader>
          <div className="p-4 bg-muted/30 min-h-[400px] max-h-[70vh] overflow-auto flex items-center justify-center">
            {!previewDoc?.dataUrl ? (
              <div className="text-center text-muted-foreground text-sm">
                <FileText className="w-12 h-12 mx-auto mb-2 opacity-40" />
                <p>Preview unavailable in mock mode.</p>
                <p className="text-[11px] mt-1">{previewDoc?.fileName}</p>
              </div>
            ) : previewDoc.mimeType.startsWith("image/") ? (
              <img
                src={previewDoc.dataUrl}
                alt={previewDoc.fileName}
                className="max-w-full max-h-[60vh] object-contain rounded"
              />
            ) : previewDoc.mimeType === "application/pdf" ? (
              <iframe
                src={previewDoc.dataUrl}
                title={previewDoc.fileName}
                className="w-full h-[60vh] rounded border border-border bg-background"
              />
            ) : (
              <div className="text-center text-muted-foreground text-sm">
                <p>Inline preview not supported for this file type.</p>
                <Button
                  size="sm"
                  variant="outline"
                  className="mt-3"
                  onClick={() => previewDoc && handleDownload(previewDoc)}
                >
                  <Download className="w-3.5 h-3.5 mr-1" /> Download
                </Button>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </Dialog>
  );
};

export default CustomerProgressDialog;
