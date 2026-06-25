/**
 * Prototype-only document verification panel rendered inside the
 * Sales CRM "View History" modal. Uses purely in-component state so
 * stakeholders can demo verify / reject / re-upload flows without
 * touching the persisted onboarding store.
 *
 * Renders only when the ticket sits at "Document Collection" or
 * "Document Review".
 */
import { useMemo, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Progress } from "@/components/ui/progress";
import {
  ShieldCheck,
  Eye,
  Download,
  FileCheck2,
  FileX2,
  RotateCcw,
  X,
  Send,
  FileText,
  Bell,
  Clock,
} from "lucide-react";
import { format } from "date-fns";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

type DocStatus = "pending" | "verified" | "rejected" | "reupload";

interface MockDoc {
  id: string;
  label: string;
  fileName: string;
  uploadedBy: string;
  uploadedAt: string; // ISO
  sizeKB: number;
  mimeType: "image/jpeg" | "image/png" | "application/pdf";
  status: DocStatus;
  rejectionReason?: string;
  reviewedBy?: string;
  reviewedAt?: string;
  /** Public placeholder used for the preview pane. */
  previewSrc: string;
}

interface ActivityEntry {
  id: string;
  message: string;
  author: string;
  timestamp: string;
  tone: "verified" | "rejected" | "reupload" | "info";
}

interface NotificationEntry {
  id: string;
  title: string;
  body: string;
  timestamp: string;
  tone: "success" | "warning" | "alert";
}

const REVIEWER = "Nidhi Sharma";
const CUSTOMER_UPLOADER = "Rajesh Kumar";

const IMG_PLACEHOLDER =
  "https://images.unsplash.com/photo-1601933470928-c4b6f8a9b9f4?auto=format&fit=crop&w=800&q=60";
const PDF_PLACEHOLDER =
  "https://images.unsplash.com/photo-1568667256549-094345857637?auto=format&fit=crop&w=800&q=60";
const CHEQUE_PLACEHOLDER =
  "https://images.unsplash.com/photo-1554224155-6726b3ff858f?auto=format&fit=crop&w=800&q=60";
const BILL_PLACEHOLDER =
  "https://images.unsplash.com/photo-1554224154-26032cdc0b21?auto=format&fit=crop&w=800&q=60";

const SEED_DOCS = (): MockDoc[] => [
  {
    id: "DOC-PAN-F",
    label: "PAN Card — Front",
    fileName: "pan_front_shreecement.pdf",
    uploadedBy: CUSTOMER_UPLOADER,
    uploadedAt: "2026-05-21T16:15:00.000Z",
    sizeKB: 482,
    mimeType: "application/pdf",
    status: "pending",
    previewSrc: PDF_PLACEHOLDER,
  },
  {
    id: "DOC-PAN-B",
    label: "PAN Card — Back",
    fileName: "pan_back_shreecement.pdf",
    uploadedBy: CUSTOMER_UPLOADER,
    uploadedAt: "2026-05-21T16:16:00.000Z",
    sizeKB: 451,
    mimeType: "application/pdf",
    status: "pending",
    previewSrc: PDF_PLACEHOLDER,
  },
  {
    id: "DOC-GST",
    label: "GST Certificate",
    fileName: "gst_certificate_29AABCS1429B1ZP.pdf",
    uploadedBy: CUSTOMER_UPLOADER,
    uploadedAt: "2026-05-21T17:02:00.000Z",
    sizeKB: 1248,
    mimeType: "application/pdf",
    status: "pending",
    previewSrc: PDF_PLACEHOLDER,
  },
  {
    id: "DOC-CHQ",
    label: "Cancelled Cheque",
    fileName: "cancelled_cheque_hdfc.pdf",
    uploadedBy: CUSTOMER_UPLOADER,
    uploadedAt: "2026-05-22T10:30:00.000Z",
    sizeKB: 612,
    mimeType: "application/pdf",
    status: "pending",
    previewSrc: PDF_PLACEHOLDER,
  },
  {
    id: "DOC-INC",
    label: "Incorporation Certificate",
    fileName: "incorporation_certificate.pdf",
    uploadedBy: CUSTOMER_UPLOADER,
    uploadedAt: "2026-05-22T11:05:00.000Z",
    sizeKB: 1820,
    mimeType: "application/pdf",
    status: "pending",
    previewSrc: PDF_PLACEHOLDER,
  },
  {
    id: "DOC-EB1",
    label: "Latest Electricity Bill",
    fileName: "electricity_bill_apr2026.pdf",
    uploadedBy: CUSTOMER_UPLOADER,
    uploadedAt: "2026-05-22T14:45:00.000Z",
    sizeKB: 974,
    mimeType: "application/pdf",
    status: "pending",
    previewSrc: BILL_PLACEHOLDER,
  },
  {
    id: "DOC-EB2",
    label: "Additional Electricity Bill",
    fileName: "electricity_bill_mar2026.pdf",
    uploadedBy: CUSTOMER_UPLOADER,
    uploadedAt: "2026-05-22T14:46:00.000Z",
    sizeKB: 968,
    mimeType: "application/pdf",
    status: "pending",
    previewSrc: BILL_PLACEHOLDER,
  },
  {
    id: "DOC-SIG",
    label: "Authorized Signatory ID",
    fileName: "auth_signatory_aadhaar.pdf",
    uploadedBy: CUSTOMER_UPLOADER,
    uploadedAt: "2026-05-22T15:20:00.000Z",
    sizeKB: 720,
    mimeType: "application/pdf",
    status: "pending",
    previewSrc: PDF_PLACEHOLDER,
  },
];

const STATUS_BADGE: Record<DocStatus, string> = {
  pending: "bg-amber-500/15 text-amber-600 border-amber-500/30",
  verified: "bg-emerald-500/15 text-emerald-600 border-emerald-500/30",
  rejected: "bg-destructive/15 text-destructive border-destructive/30",
  reupload: "bg-blue-500/15 text-blue-600 border-blue-500/30",
};

const STATUS_LABEL: Record<DocStatus, string> = {
  pending: "Pending Verification",
  verified: "Verified",
  rejected: "Rejected",
  reupload: "Re-upload Requested",
};

interface Props {
  stage: string;
  customerName: string;
}

const DemoDocumentVerification = ({ stage, customerName }: Props) => {
  const [docs, setDocs] = useState<MockDoc[]>(() => SEED_DOCS());
  const [activity, setActivity] = useState<ActivityEntry[]>([]);
  const [notifications, setNotifications] = useState<NotificationEntry[]>([]);
  const [previewDoc, setPreviewDoc] = useState<MockDoc | null>(null);
  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [rejectMode, setRejectMode] = useState<"rejected" | "reupload">("rejected");
  const [rejectReason, setRejectReason] = useState("");

  if (stage !== "Document Collection" && stage !== "Document Review") return null;

  const summary = useMemo(() => {
    const verified = docs.filter((d) => d.status === "verified").length;
    const pending = docs.filter((d) => d.status === "pending").length;
    const rejected = docs.filter((d) => d.status === "rejected").length;
    const reupload = docs.filter((d) => d.status === "reupload").length;
    return { verified, pending, rejected, reupload, total: docs.length };
  }, [docs]);

  const pushActivity = (entry: Omit<ActivityEntry, "id" | "timestamp">) => {
    setActivity((prev) => [
      {
        ...entry,
        id: `ACT-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        timestamp: new Date().toISOString(),
      },
      ...prev,
    ]);
  };

  const pushNotification = (entry: Omit<NotificationEntry, "id" | "timestamp">) => {
    setNotifications((prev) => [
      {
        ...entry,
        id: `NOTIF-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        timestamp: new Date().toISOString(),
      },
      ...prev,
    ]);
  };

  const handleVerify = (doc: MockDoc) => {
    const now = new Date().toISOString();
    setDocs((prev) =>
      prev.map((d) =>
        d.id === doc.id
          ? { ...d, status: "verified", reviewedBy: REVIEWER, reviewedAt: now, rejectionReason: undefined }
          : d
      )
    );
    pushActivity({
      message: `${doc.label} verified successfully`,
      author: REVIEWER,
      tone: "verified",
    });
    pushNotification({
      title: `${doc.label} verified`,
      body: `${doc.label} has been verified successfully by our review team.`,
      tone: "success",
    });
    toast.success(`${doc.label} verified — customer notified`);
  };

  const handleReject = (doc: MockDoc) => {
    if (!rejectReason.trim()) return;
    const now = new Date().toISOString();
    const status: DocStatus = rejectMode === "reupload" ? "reupload" : "rejected";
    setDocs((prev) =>
      prev.map((d) =>
        d.id === doc.id
          ? { ...d, status, reviewedBy: REVIEWER, reviewedAt: now, rejectionReason: rejectReason.trim() }
          : d
      )
    );
    pushActivity({
      message:
        status === "reupload"
          ? `Re-upload requested for ${doc.label}`
          : `${doc.label} rejected by ${REVIEWER}`,
      author: REVIEWER,
      tone: status,
    });
    pushNotification({
      title:
        status === "reupload"
          ? `${doc.label} needs re-upload`
          : `${doc.label} was rejected`,
      body: `${rejectReason.trim()} Please re-upload at your earliest convenience.`,
      tone: status === "reupload" ? "warning" : "alert",
    });
    toast.error(
      `${doc.label} ${status === "reupload" ? "re-upload requested" : "rejected"} — customer notified`
    );
    setRejectingId(null);
    setRejectReason("");
  };

  const handleDownload = (doc: MockDoc) => {
    toast.info(`Downloading ${doc.fileName} (mock)`);
  };

  const progressValue = summary.total ? (summary.verified / summary.total) * 100 : 0;

  return (
    <div className="px-5 pb-5 space-y-3">
      {/* ───── header & progress summary ───── */}
      <div className="rounded-lg border border-border bg-muted/20 p-3">
        <div className="flex items-center gap-2 mb-2">
          <ShieldCheck className="w-4 h-4 text-secondary" />
          <h4 className="text-sm font-semibold">Uploaded Documents for Verification</h4>
          <Badge variant="outline" className="text-[10px] ml-auto">
            {customerName}
          </Badge>
        </div>

        <div className="grid grid-cols-4 gap-2 mb-3">
          <SummaryStat label="Verified" value={`${summary.verified}/${summary.total}`} tone="verified" />
          <SummaryStat label="Pending Review" value={summary.pending} tone="pending" />
          <SummaryStat label="Rejected" value={summary.rejected} tone="rejected" />
          <SummaryStat label="Re-upload" value={summary.reupload} tone="reupload" />
        </div>
        <Progress value={progressValue} className="h-1.5" />
        <p className="text-[10px] text-muted-foreground mt-1">
          {summary.verified} of {summary.total} documents verified
        </p>

        {/* ───── document cards ───── */}
        <div className="mt-3 space-y-2 max-h-[360px] overflow-y-auto pr-1">
          {docs.map((doc) => (
            <div key={doc.id} className="rounded-md bg-background border border-border/60 p-2.5">
              <div className="flex items-center gap-2 flex-wrap">
                <FileText className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                <span className="text-[12px] font-medium">{doc.label}</span>
                <Badge className={cn("text-[9px] px-1.5 border", STATUS_BADGE[doc.status])}>
                  {STATUS_LABEL[doc.status]}
                </Badge>
                <span className="text-[10px] text-muted-foreground ml-auto">
                  {format(new Date(doc.uploadedAt), "dd MMM yyyy, h:mm a")}
                </span>
              </div>
              <p className="text-[10px] text-muted-foreground mt-0.5 truncate">
                {doc.fileName} • {doc.sizeKB} KB • Uploaded by {doc.uploadedBy}
              </p>
              {doc.rejectionReason && (
                <p className="text-[10px] text-destructive mt-1 italic">
                  Reason: {doc.rejectionReason}
                  {doc.reviewedBy ? ` — ${doc.reviewedBy}` : ""}
                </p>
              )}
              {doc.status === "verified" && doc.reviewedBy && (
                <p className="text-[10px] text-emerald-600 mt-1">
                  Verified by {doc.reviewedBy}
                </p>
              )}

              {rejectingId !== doc.id ? (
                <div className="flex flex-wrap gap-1.5 mt-2">
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-7 text-[11px] gap-1"
                    onClick={() => setPreviewDoc(doc)}
                  >
                    <Eye className="w-3 h-3" /> Preview
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-7 text-[11px] gap-1"
                    onClick={() => handleDownload(doc)}
                  >
                    <Download className="w-3 h-3" /> Download
                  </Button>
                  {doc.status !== "verified" && (
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-7 text-[11px] gap-1 border-emerald-500/30 text-emerald-600 hover:bg-emerald-500/10"
                      onClick={() => handleVerify(doc)}
                    >
                      <FileCheck2 className="w-3 h-3" /> Verify
                    </Button>
                  )}
                  {doc.status !== "rejected" && (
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
                  )}
                  {doc.status !== "reupload" && (
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-7 text-[11px] gap-1 border-blue-500/40 text-blue-600 hover:bg-blue-500/10"
                      onClick={() => {
                        setRejectingId(doc.id);
                        setRejectMode("reupload");
                        setRejectReason("");
                      }}
                    >
                      <RotateCcw className="w-3 h-3" /> Request Re-upload
                    </Button>
                  )}
                </div>
              ) : (
                <div className="mt-2 space-y-1.5">
                  <Textarea
                    placeholder={
                      rejectMode === "reupload"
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
                      {rejectMode === "reupload" ? "Send Request" : "Send Rejection"}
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
          ))}
        </div>
      </div>

      {/* ───── inline activity log ───── */}
      {activity.length > 0 && (
        <div className="rounded-lg border border-border bg-muted/10 p-3">
          <div className="flex items-center gap-2 mb-2">
            <Clock className="w-3.5 h-3.5 text-muted-foreground" />
            <h5 className="text-[12px] font-semibold">Verification Activity</h5>
            <Badge variant="outline" className="text-[9px] ml-auto">
              {activity.length} {activity.length === 1 ? "entry" : "entries"}
            </Badge>
          </div>
          <div className="space-y-1.5 max-h-[160px] overflow-y-auto pr-1">
            {activity.map((a) => (
              <div
                key={a.id}
                className={cn(
                  "flex items-start gap-2 p-2 rounded-md border text-[11px]",
                  a.tone === "verified" && "bg-emerald-500/5 border-emerald-500/20",
                  a.tone === "rejected" && "bg-destructive/5 border-destructive/20",
                  a.tone === "reupload" && "bg-blue-500/5 border-blue-500/20",
                  a.tone === "info" && "bg-muted/30 border-border"
                )}
              >
                <span className="flex-1">
                  <span className="font-medium">{a.message}</span>
                  <span className="text-muted-foreground"> — {a.author}</span>
                </span>
                <span className="text-[10px] text-muted-foreground shrink-0">
                  {format(new Date(a.timestamp), "h:mm a")}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ───── simulated customer notifications ───── */}
      {notifications.length > 0 && (
        <div className="rounded-lg border border-border bg-muted/10 p-3">
          <div className="flex items-center gap-2 mb-2">
            <Bell className="w-3.5 h-3.5 text-muted-foreground" />
            <h5 className="text-[12px] font-semibold">Customer Notifications (Preview)</h5>
            <Badge variant="outline" className="text-[9px] ml-auto">
              Sent to {customerName}
            </Badge>
          </div>
          <div className="space-y-1.5 max-h-[140px] overflow-y-auto pr-1">
            {notifications.map((n) => (
              <div
                key={n.id}
                className={cn(
                  "p-2 rounded-md border text-[11px]",
                  n.tone === "success" && "bg-emerald-500/5 border-emerald-500/20",
                  n.tone === "warning" && "bg-blue-500/5 border-blue-500/20",
                  n.tone === "alert" && "bg-destructive/5 border-destructive/20"
                )}
              >
                <div className="flex items-center gap-2">
                  <span className="font-medium">{n.title}</span>
                  <span className="text-[10px] text-muted-foreground ml-auto">
                    {format(new Date(n.timestamp), "h:mm a")}
                  </span>
                </div>
                <p className="text-muted-foreground mt-0.5 leading-relaxed">{n.body}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ───── preview dialog ───── */}
      <Dialog open={!!previewDoc} onOpenChange={(o) => !o && setPreviewDoc(null)}>
        <DialogContent className="max-w-3xl p-0 gap-0">
          <DialogHeader className="p-4 border-b border-border">
            <DialogTitle className="text-sm font-semibold flex items-center gap-2">
              <FileText className="w-4 h-4" />
              {previewDoc?.label}
              {previewDoc && (
                <span className="text-[10px] text-muted-foreground font-normal ml-2">
                  {previewDoc.fileName}
                </span>
              )}
            </DialogTitle>
          </DialogHeader>
          <div className="p-4 bg-muted/30 min-h-[400px] max-h-[70vh] overflow-auto flex items-center justify-center">
            {previewDoc && (
              <div className="relative w-full flex items-center justify-center">
                <img
                  src={previewDoc.previewSrc}
                  alt={previewDoc.label}
                  className="max-w-full max-h-[60vh] object-contain rounded blur-[1px] opacity-90"
                />
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                  <span className="bg-background/80 border border-border px-3 py-1 rounded-full text-[10px] font-medium text-muted-foreground">
                    Demo preview — {previewDoc.mimeType}
                  </span>
                </div>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

const SummaryStat = ({
  label,
  value,
  tone,
}: {
  label: string;
  value: string | number;
  tone: "verified" | "pending" | "rejected" | "reupload";
}) => (
  <div
    className={cn(
      "rounded-md border p-2",
      tone === "verified" && "bg-emerald-500/5 border-emerald-500/20",
      tone === "pending" && "bg-amber-500/5 border-amber-500/20",
      tone === "rejected" && "bg-destructive/5 border-destructive/20",
      tone === "reupload" && "bg-blue-500/5 border-blue-500/20"
    )}
  >
    <div className="text-[16px] font-semibold leading-none">{value}</div>
    <div className="text-[10px] text-muted-foreground mt-1">{label}</div>
  </div>
);

export default DemoDocumentVerification;
