import { useState, useMemo, useRef, useCallback, DragEvent } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import {
  getLeadById, updateLeadStatus, updateLeadChecklist, getChecklistCompletionPercent,
  LEAD_STATUS_LABELS, type LeadStatus, type LeadChecklist,
  addAuditEntry,
} from "@/lib/salesMockData";
import { getPriorityFromLoad } from "@/lib/salesMockData";
import {
  ArrowLeft, Building2, MapPin, Zap, Mail, Phone, Lightbulb,
  FileUp, CheckCircle2, Circle, Clock, Bell, Send, Upload, Loader2, File,
  X, Image as ImageIcon, FileText,
} from "lucide-react";
import { format } from "date-fns";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { Progress } from "@/components/ui/progress";
import { supabase } from "@/integrations/supabase/client";
import { ScrollArea } from "@/components/ui/scroll-area";

const CONNECTION_TYPES = ["11kV", "33kV", "132kV"];
const INDUSTRY_CATEGORIES = ["Textile", "Steel", "Chemical", "Cement", "Pharma", "Other"];

const STATUS_ORDER: LeadStatus[] = ['claimed', 'contact_initiated', 'awaiting_documents', 'data_verified', 'proposal_ready'];

// Notification templates
const STATUS_NOTIFICATION_TEMPLATES: Partial<Record<LeadStatus, { subject: string; body: string }>> = {
  claimed: { subject: "Your request has been received", body: "Our sales team has picked up your request and will be reaching out shortly. A dedicated representative has been assigned to your case." },
  contact_initiated: { subject: "We're reaching out to you", body: "Our sales representative has initiated contact. Please check your email and phone for our outreach. We look forward to understanding your energy needs." },
  awaiting_documents: { subject: "Action Required: Please share your documents", body: "To proceed with your savings analysis, we need your 12-month DISCOM bills and OA settlement reports. Please share these at your earliest convenience." },
  data_verified: { subject: "Your data has been verified", body: "Great news! All your submitted documents have been verified. Our AI engine is now running the Forensic Audit to calculate your potential savings." },
  proposal_ready: { subject: "Your Savings Report is ready!", body: "Your customized savings proposal has been prepared. Our representative will schedule a call to walk you through the findings and next steps." },
};

// Notification history stored per-lead in localStorage
interface LeadNotification {
  id: string;
  status: LeadStatus;
  subject: string;
  body: string;
  sentAt: string;
  sentBy: string;
}

const NOTIF_STORAGE_KEY = "lead_notifications";

function getLeadNotifications(leadId: string): LeadNotification[] {
  try {
    const raw = localStorage.getItem(NOTIF_STORAGE_KEY);
    const all: Record<string, LeadNotification[]> = raw ? JSON.parse(raw) : {};
    return (all[leadId] || []).sort((a, b) => new Date(b.sentAt).getTime() - new Date(a.sentAt).getTime());
  } catch { return []; }
}

function addLeadNotification(leadId: string, notif: Omit<LeadNotification, "id" | "sentAt">): LeadNotification {
  const raw = localStorage.getItem(NOTIF_STORAGE_KEY);
  const all: Record<string, LeadNotification[]> = raw ? JSON.parse(raw) : {};
  const entry: LeadNotification = { ...notif, id: `LN${Date.now()}`, sentAt: new Date().toISOString() };
  all[leadId] = [...(all[leadId] || []), entry];
  localStorage.setItem(NOTIF_STORAGE_KEY, JSON.stringify(all));
  return entry;
}

// File preview type
interface UploadedFile {
  name: string;
  type: string;
  previewUrl?: string; // for images
  size: number;
}

const SalesLeadDetail = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [lead, setLead] = useState(() => getLeadById(id || ""));
  const [showNotificationPreview, setShowNotificationPreview] = useState(false);
  const [pendingStatus, setPendingStatus] = useState<LeadStatus | null>(null);
  const [uploadingBills, setUploadingBills] = useState(false);
  const [uploadingOA, setUploadingOA] = useState(false);
  const [billFiles, setBillFiles] = useState<UploadedFile[]>([]);
  const [oaFiles, setOaFiles] = useState<UploadedFile[]>([]);
  const [dragOverBills, setDragOverBills] = useState(false);
  const [dragOverOA, setDragOverOA] = useState(false);
  const [notifications, setNotifications] = useState<LeadNotification[]>(() => getLeadNotifications(id || ""));
  const billInputRef = useRef<HTMLInputElement>(null);
  const oaInputRef = useRef<HTMLInputElement>(null);

  const priority = lead ? getPriorityFromLoad(lead.sanctionedLoadMW) : 'low';
  const completionPercent = lead ? getChecklistCompletionPercent(lead.checklist) : 0;

  const handleStatusChangeRequest = (newStatus: LeadStatus) => {
    setPendingStatus(newStatus);
    setShowNotificationPreview(true);
  };

  const confirmStatusChange = () => {
    if (!lead || !pendingStatus) return;
    const updated = updateLeadStatus(lead.id, pendingStatus);
    const found = updated.find(l => l.id === lead.id);
    if (found) setLead(found);
    addAuditEntry({ customerId: lead.id, action: `Lead status changed to "${LEAD_STATUS_LABELS[pendingStatus]}"`, employeeId: "EMP-S01", employeeName: "Rajesh Kumar" });
    
    // Save notification to history
    const template = STATUS_NOTIFICATION_TEMPLATES[pendingStatus];
    if (template) {
      const notif = addLeadNotification(lead.id, { status: pendingStatus, subject: template.subject, body: template.body, sentBy: "Rajesh Kumar" });
      setNotifications(prev => [notif, ...prev]);
    }

    toast.success(`Status updated to "${LEAD_STATUS_LABELS[pendingStatus]}"`, {
      description: `Notification sent to ${lead.companyName}`,
      icon: <Bell className="w-4 h-4" />,
    });
    setShowNotificationPreview(false);
    setPendingStatus(null);
  };

  const processFiles = (fileList: File[]): UploadedFile[] => {
    return fileList.map(f => ({
      name: f.name,
      type: f.type,
      size: f.size,
      previewUrl: f.type.startsWith('image/') ? URL.createObjectURL(f) : undefined,
    }));
  };

  const handleFileUpload = async (files: FileList | null, type: 'bills' | 'oa') => {
    if (!files || !lead) return;
    const setUploading = type === 'bills' ? setUploadingBills : setUploadingOA;
    const setFileList = type === 'bills' ? setBillFiles : setOaFiles;
    const fileArray = Array.from(files);
    setUploading(true);

    try {
      const uploaded: UploadedFile[] = [];
      for (const file of fileArray) {
        const path = `${lead.id}/${type}/${Date.now()}_${file.name}`;
        const { error } = await supabase.storage.from('lead-documents').upload(path, file);
        if (error) throw error;
        uploaded.push({
          name: file.name,
          type: file.type,
          size: file.size,
          previewUrl: file.type.startsWith('image/') ? URL.createObjectURL(file) : undefined,
        });
      }
      
      setFileList(prev => [...prev, ...uploaded]);
      handleChecklistUpdate(type === 'bills' ? { billsUploaded: true } : { oaReportsUploaded: true });
      toast.success(`${uploaded.length} file(s) uploaded successfully`);
    } catch (err: any) {
      toast.error(`Upload failed: ${err.message}`);
    } finally {
      setUploading(false);
    }
  };

  const handleDrop = useCallback((e: DragEvent<HTMLDivElement>, type: 'bills' | 'oa') => {
    e.preventDefault();
    e.stopPropagation();
    type === 'bills' ? setDragOverBills(false) : setDragOverOA(false);
    const dt = e.dataTransfer;
    if (dt?.files?.length) handleFileUpload(dt.files, type);
  }, [lead]);

  const handleDragOver = (e: DragEvent<HTMLDivElement>) => { e.preventDefault(); e.stopPropagation(); };

  const removeFile = (type: 'bills' | 'oa', index: number) => {
    const setFileList = type === 'bills' ? setBillFiles : setOaFiles;
    setFileList(prev => { const next = [...prev]; if (next[index]?.previewUrl) URL.revokeObjectURL(next[index].previewUrl!); next.splice(index, 1); return next; });
  };

  const handleChecklistUpdate = (updates: Partial<LeadChecklist>) => {
    if (!lead) return;
    const updated = updateLeadChecklist(lead.id, updates);
    const found = updated.find(l => l.id === lead.id);
    if (found) setLead(found);
  };

  const statusTimeline = useMemo(() => {
    const currentIdx = STATUS_ORDER.indexOf(lead?.status || 'claimed');
    return STATUS_ORDER.map((s, i) => ({
      status: s,
      label: LEAD_STATUS_LABELS[s],
      completed: i < currentIdx,
      current: i === currentIdx,
      pending: i > currentIdx,
    }));
  }, [lead?.status]);

  if (!lead) {
    return (
      <div className="space-y-4">
        <Button variant="ghost" size="sm" onClick={() => navigate("/employee/sales")} className="gap-1.5">
          <ArrowLeft className="w-4 h-4" /> Back
        </Button>
        <p className="text-muted-foreground text-center py-12">Lead not found.</p>
      </div>
    );
  }

  const notificationTemplate = pendingStatus ? STATUS_NOTIFICATION_TEMPLATES[pendingStatus] : null;

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <Button variant="ghost" size="sm" onClick={() => navigate("/employee/sales")} className="gap-1.5">
          <ArrowLeft className="w-4 h-4" /> Back
        </Button>
        <div className="flex items-center gap-3">
          <span className="text-xs text-muted-foreground">Status:</span>
          <Select value={lead.status} onValueChange={(v) => handleStatusChangeRequest(v as LeadStatus)}>
            <SelectTrigger className="w-[200px] h-9 text-sm">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {STATUS_ORDER.map(s => (
                <SelectItem key={s} value={s}>{LEAD_STATUS_LABELS[s]}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Split screen */}
      <div className="grid grid-cols-1 lg:grid-cols-[340px_1fr] gap-4">
        {/* Left Panel – Customer Profile */}
        <div className="space-y-4">
          <Card className="border-border">
            <CardContent className="p-5 space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-full bg-secondary/20 flex items-center justify-center">
                  <Building2 className="w-6 h-6 text-secondary" />
                </div>
                <div>
                  <h2 className="text-base font-semibold text-foreground">{lead.companyName}</h2>
                  <div className="flex items-center gap-2 mt-0.5">
                    <Badge variant="outline" className="text-[10px]">{lead.requestType === 'forensic_audit' ? 'Forensic Audit' : 'Expert Consultation'}</Badge>
                    <Badge className={cn("text-[10px]", priority === 'high' ? 'bg-destructive/15 text-destructive' : priority === 'medium' ? 'bg-amber-500/15 text-amber-600' : 'bg-muted text-muted-foreground')}>
                      {priority.toUpperCase()}
                    </Badge>
                  </div>
                </div>
              </div>

              <div className="space-y-2 text-sm">
                <div className="flex items-center gap-2 text-muted-foreground"><MapPin className="w-3.5 h-3.5" /> {lead.region}</div>
                <div className="flex items-center gap-2 text-muted-foreground"><Zap className="w-3.5 h-3.5" /> {lead.sanctionedLoadMW} MW Sanctioned Load</div>
                <div className="flex items-center gap-2 text-muted-foreground"><Mail className="w-3.5 h-3.5" /> {lead.contactEmail}</div>
                <div className="flex items-center gap-2 text-muted-foreground"><Phone className="w-3.5 h-3.5" /> {lead.contactPhone}</div>
              </div>
            </CardContent>
          </Card>

          {/* Activity Timeline */}
          <Card className="border-border">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">Status Timeline</CardTitle>
            </CardHeader>
            <CardContent className="pb-4">
              <div className="relative">
                <div className="absolute left-[15px] top-0 bottom-0 w-0.5 bg-border" />
                <div className="space-y-3">
                  {statusTimeline.map((step) => (
                    <div key={step.status} className="relative flex items-center gap-3">
                      <div className={cn(
                        "relative z-10 w-8 h-8 rounded-full flex items-center justify-center shrink-0",
                        step.completed && "bg-accent/20 text-accent",
                        step.current && "bg-secondary/20 text-secondary ring-2 ring-secondary/50",
                        step.pending && "bg-muted text-muted-foreground"
                      )}>
                        {step.completed ? <CheckCircle2 className="w-3.5 h-3.5" /> : step.current ? <Clock className="w-3.5 h-3.5" /> : <Circle className="w-3.5 h-3.5" />}
                      </div>
                      <span className={cn("text-xs", step.current ? "font-medium text-foreground" : "text-muted-foreground")}>
                        {step.label}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
              <p className="text-[10px] text-muted-foreground mt-3 pt-2 border-t border-border">
                Submitted {format(new Date(lead.submittedAt), "MMM d, yyyy 'at' h:mm a")}
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Right Panel – Action Required */}
        <div className="space-y-4">
          {/* Pro-Tip Box */}
          <Card className="border-amber-500/30 bg-amber-500/5">
            <CardContent className="p-4 flex items-start gap-3">
              <Lightbulb className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-medium text-foreground mb-0.5">Pro-Tip</p>
                <p className="text-xs text-muted-foreground">
                  Ask the customer for their 'Sanctioned Load' document if the bills don't show the TOD breakdown clearly. This helps the forecasting engine map consumption patterns accurately.
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Checklist Progress */}
          <Card className="border-border">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-medium">Mandatory Data Checklist</CardTitle>
                <span className="text-xs text-muted-foreground">{completionPercent}% complete</span>
              </div>
              <Progress value={completionPercent} className="h-1.5 mt-1" />
            </CardHeader>
            <CardContent className="space-y-4">
              {/* 12-Month Bills - Drag & Drop Upload */}
              <div
                className={cn(
                  "p-3 rounded-lg border transition-colors",
                  dragOverBills ? "border-secondary bg-secondary/10 border-dashed" : "bg-muted/20 border-border/40"
                )}
                onDrop={(e) => handleDrop(e, 'bills')}
                onDragOver={handleDragOver}
                onDragEnter={(e) => { e.preventDefault(); setDragOverBills(true); }}
                onDragLeave={(e) => { e.preventDefault(); setDragOverBills(false); }}
              >
                <div className="flex items-start gap-3">
                  <div className={cn("w-6 h-6 rounded-full flex items-center justify-center shrink-0 mt-0.5", lead.checklist.billsUploaded ? "bg-accent/20 text-accent" : "bg-muted text-muted-foreground")}>
                    {lead.checklist.billsUploaded ? <CheckCircle2 className="w-3.5 h-3.5" /> : <FileUp className="w-3.5 h-3.5" />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-foreground">12-Month DISCOM Bills</p>
                    <p className="text-xs text-muted-foreground">Drag & drop or click to upload PDF/images</p>
                    {billFiles.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-2">
                        {billFiles.map((f, i) => (
                          <div key={i} className="relative group w-16 h-16 rounded-md border border-border overflow-hidden bg-muted/30 flex items-center justify-center">
                            {f.previewUrl ? (
                              <img src={f.previewUrl} alt={f.name} className="w-full h-full object-cover" />
                            ) : (
                              <FileText className="w-6 h-6 text-muted-foreground" />
                            )}
                            <button onClick={() => removeFile('bills', i)} className="absolute top-0 right-0 bg-destructive text-destructive-foreground rounded-bl-md p-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                              <X className="w-3 h-3" />
                            </button>
                            <span className="absolute bottom-0 left-0 right-0 bg-background/80 text-[8px] px-1 truncate text-center">{f.name}</span>
                          </div>
                        ))}
                      </div>
                    )}
                    <div className="mt-2">
                      <input ref={billInputRef} type="file" multiple accept=".pdf,.jpg,.jpeg,.png" className="hidden" onChange={(e) => handleFileUpload(e.target.files, 'bills')} />
                      <Button size="sm" variant={lead.checklist.billsUploaded ? "outline" : "default"} className="text-xs h-7 gap-1.5" onClick={() => billInputRef.current?.click()} disabled={uploadingBills}>
                        {uploadingBills ? <><Loader2 className="w-3 h-3 animate-spin" /> Uploading...</> : lead.checklist.billsUploaded ? <><CheckCircle2 className="w-3 h-3" /> Upload More</> : <><Upload className="w-3 h-3" /> Upload Files</>}
                      </Button>
                    </div>
                  </div>
                </div>
              </div>

              {/* OA Reports - Drag & Drop Upload */}
              <div
                className={cn(
                  "p-3 rounded-lg border transition-colors",
                  dragOverOA ? "border-secondary bg-secondary/10 border-dashed" : "bg-muted/20 border-border/40"
                )}
                onDrop={(e) => handleDrop(e, 'oa')}
                onDragOver={handleDragOver}
                onDragEnter={(e) => { e.preventDefault(); setDragOverOA(true); }}
                onDragLeave={(e) => { e.preventDefault(); setDragOverOA(false); }}
              >
                <div className="flex items-start gap-3">
                  <div className={cn("w-6 h-6 rounded-full flex items-center justify-center shrink-0 mt-0.5", lead.checklist.oaReportsUploaded ? "bg-accent/20 text-accent" : "bg-muted text-muted-foreground")}>
                    {lead.checklist.oaReportsUploaded ? <CheckCircle2 className="w-3.5 h-3.5" /> : <FileUp className="w-3.5 h-3.5" />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-foreground">OA Settlement Reports</p>
                    <p className="text-xs text-muted-foreground">Drag & drop or click to upload PDF/CSV/images</p>
                    {oaFiles.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-2">
                        {oaFiles.map((f, i) => (
                          <div key={i} className="relative group w-16 h-16 rounded-md border border-border overflow-hidden bg-muted/30 flex items-center justify-center">
                            {f.previewUrl ? (
                              <img src={f.previewUrl} alt={f.name} className="w-full h-full object-cover" />
                            ) : (
                              <FileText className="w-6 h-6 text-muted-foreground" />
                            )}
                            <button onClick={() => removeFile('oa', i)} className="absolute top-0 right-0 bg-destructive text-destructive-foreground rounded-bl-md p-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                              <X className="w-3 h-3" />
                            </button>
                            <span className="absolute bottom-0 left-0 right-0 bg-background/80 text-[8px] px-1 truncate text-center">{f.name}</span>
                          </div>
                        ))}
                      </div>
                    )}
                    <div className="mt-2">
                      <input ref={oaInputRef} type="file" multiple accept=".pdf,.csv,.xlsx,.jpg,.jpeg,.png" className="hidden" onChange={(e) => handleFileUpload(e.target.files, 'oa')} />
                      <Button size="sm" variant={lead.checklist.oaReportsUploaded ? "outline" : "default"} className="text-xs h-7 gap-1.5" onClick={() => oaInputRef.current?.click()} disabled={uploadingOA}>
                        {uploadingOA ? <><Loader2 className="w-3 h-3 animate-spin" /> Uploading...</> : lead.checklist.oaReportsUploaded ? <><CheckCircle2 className="w-3 h-3" /> Upload More</> : <><Upload className="w-3 h-3" /> Upload Files</>}
                      </Button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Meter Lat/Long */}
              <div className="flex items-start gap-3 p-3 rounded-lg bg-muted/20 border border-border/40">
                <div className={cn("w-6 h-6 rounded-full flex items-center justify-center shrink-0 mt-0.5", (lead.checklist.meterLat && lead.checklist.meterLong) ? "bg-accent/20 text-accent" : "bg-muted text-muted-foreground")}>
                  {(lead.checklist.meterLat && lead.checklist.meterLong) ? <CheckCircle2 className="w-3.5 h-3.5" /> : <MapPin className="w-3.5 h-3.5" />}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-foreground">Meter Lat/Long</p>
                  <p className="text-xs text-muted-foreground">Precise coordinates for Weather Widget integration</p>
                  <div className="mt-2 flex gap-2">
                    <Input placeholder="Latitude" value={lead.checklist.meterLat} onChange={(e) => handleChecklistUpdate({ meterLat: e.target.value })} className="h-8 text-xs" />
                    <Input placeholder="Longitude" value={lead.checklist.meterLong} onChange={(e) => handleChecklistUpdate({ meterLong: e.target.value })} className="h-8 text-xs" />
                  </div>
                </div>
              </div>

              {/* Connection Type */}
              <div className="flex items-start gap-3 p-3 rounded-lg bg-muted/20 border border-border/40">
                <div className={cn("w-6 h-6 rounded-full flex items-center justify-center shrink-0 mt-0.5", lead.checklist.connectionType ? "bg-accent/20 text-accent" : "bg-muted text-muted-foreground")}>
                  {lead.checklist.connectionType ? <CheckCircle2 className="w-3.5 h-3.5" /> : <Zap className="w-3.5 h-3.5" />}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-foreground">Connection Type</p>
                  <p className="text-xs text-muted-foreground">Affects wheeling charges calculation</p>
                  <div className="mt-2">
                    <Select value={lead.checklist.connectionType} onValueChange={(v) => handleChecklistUpdate({ connectionType: v })}>
                      <SelectTrigger className="h-8 text-xs w-[160px]"><SelectValue placeholder="Select type" /></SelectTrigger>
                      <SelectContent>{CONNECTION_TYPES.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                </div>
              </div>

              {/* Industry Category */}
              <div className="flex items-start gap-3 p-3 rounded-lg bg-muted/20 border border-border/40">
                <div className={cn("w-6 h-6 rounded-full flex items-center justify-center shrink-0 mt-0.5", lead.checklist.industryCategory ? "bg-accent/20 text-accent" : "bg-muted text-muted-foreground")}>
                  {lead.checklist.industryCategory ? <CheckCircle2 className="w-3.5 h-3.5" /> : <Building2 className="w-3.5 h-3.5" />}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-foreground">Industry Category</p>
                  <p className="text-xs text-muted-foreground">To predict load curves accurately</p>
                  <div className="mt-2">
                    <Select value={lead.checklist.industryCategory} onValueChange={(v) => handleChecklistUpdate({ industryCategory: v })}>
                      <SelectTrigger className="h-8 text-xs w-[160px]"><SelectValue placeholder="Select category" /></SelectTrigger>
                      <SelectContent>{INDUSTRY_CATEGORIES.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Recent Notifications */}
          <Card className="border-border">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <Bell className="w-4 h-4 text-secondary" /> Recent Notifications
              </CardTitle>
            </CardHeader>
            <CardContent>
              {notifications.length === 0 ? (
                <p className="text-xs text-muted-foreground text-center py-4">No notifications sent yet. Change the lead status to trigger a notification.</p>
              ) : (
                <ScrollArea className="max-h-[240px]">
                  <div className="space-y-2">
                    {notifications.map((n) => (
                      <div key={n.id} className="p-2.5 rounded-lg bg-muted/20 border border-border/40 space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <Badge variant="outline" className="text-[10px]">{LEAD_STATUS_LABELS[n.status]}</Badge>
                          <span className="text-[10px] text-muted-foreground">{format(new Date(n.sentAt), "MMM d, h:mm a")}</span>
                        </div>
                        <p className="text-xs font-medium text-foreground">{n.subject}</p>
                        <p className="text-[11px] text-muted-foreground leading-relaxed">{n.body}</p>
                        <p className="text-[10px] text-muted-foreground/60">Sent by {n.sentBy}</p>
                      </div>
                    ))}
                  </div>
                </ScrollArea>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Notification Preview Modal */}
      <Dialog open={showNotificationPreview} onOpenChange={setShowNotificationPreview}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Bell className="w-4 h-4 text-secondary" /> Notification Preview
            </DialogTitle>
          </DialogHeader>
          {notificationTemplate && (
            <div className="space-y-4">
              <div className="text-xs text-muted-foreground">
                The following notification will be sent to <span className="font-medium text-foreground">{lead.companyName}</span> ({lead.contactEmail}):
              </div>
              <Card className="border-border bg-muted/20">
                <CardContent className="p-4 space-y-2">
                  <p className="text-sm font-semibold text-foreground">{notificationTemplate.subject}</p>
                  <p className="text-xs text-muted-foreground leading-relaxed">{notificationTemplate.body}</p>
                </CardContent>
              </Card>
              <div className="flex items-center gap-2 text-[10px] text-muted-foreground">
                <Bell className="w-3 h-3" />
                Status will change from <Badge variant="outline" className="text-[10px] mx-0.5">{LEAD_STATUS_LABELS[lead.status]}</Badge> to <Badge variant="secondary" className="text-[10px] mx-0.5">{pendingStatus ? LEAD_STATUS_LABELS[pendingStatus] : ''}</Badge>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => { setShowNotificationPreview(false); setPendingStatus(null); }}>Cancel</Button>
            <Button onClick={confirmStatusChange} className="gap-1.5">
              <Send className="w-3.5 h-3.5" /> Confirm & Notify
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default SalesLeadDetail;
