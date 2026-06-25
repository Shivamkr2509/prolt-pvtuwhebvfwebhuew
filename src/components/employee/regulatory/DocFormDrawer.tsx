import { useEffect, useRef, useState } from "react";
import {
  Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription, SheetFooter,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Upload, FileText, History as HistoryIcon } from "lucide-react";
import {
  REG_CATEGORIES, FY_OPTIONS, type RegDoc, formatDate,
} from "@/lib/regulatoryDocs";
import { toast } from "sonner";

interface Props {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  initial?: RegDoc | null; // edit mode if present
  onSubmit: (doc: RegDoc, fileSelected: boolean) => void;
  uploaderName: string;
}

const dateInputValue = (iso?: string) => {
  if (!iso) return "";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "";
  return d.toISOString().slice(0, 10);
};

const empty = (uploaderName: string): RegDoc => {
  const now = new Date();
  const in1y = new Date(); in1y.setFullYear(in1y.getFullYear() + 1);
  return {
    id: crypto.randomUUID(),
    name: "",
    fileName: "",
    subject: "",
    category: "Circular",
    financialYear: "FY 25-26",
    releaseDate: now.toISOString(),
    implementationDate: now.toISOString(),
    endDate: in1y.toISOString(),
    validFrom: now.toISOString(),
    validTo: in1y.toISOString(),
    description: "",
    fileSize: "",
    uploader: uploaderName,
    createdAt: now.toISOString(),
    updatedAt: now.toISOString(),
    archived: false,
    showToCustomer: true,
    notificationDays: 30,
    notificationExpiresAt: new Date(now.getTime() + 30 * 86400000).toISOString(),
    versions: [],
  };
};

export const DocFormDrawer = ({ open, onOpenChange, initial, onSubmit, uploaderName }: Props) => {
  const editing = !!initial;
  const [step, setStep] = useState<1 | 2>(1);
  const [doc, setDoc] = useState<RegDoc>(initial ?? empty(uploaderName));
  const [file, setFile] = useState<File | null>(null);
  const [notifPreset, setNotifPreset] = useState<string>("30");
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setDoc(initial ?? empty(uploaderName));
      setFile(null);
      setStep(1);
      setNotifPreset(initial ? String(initial.notificationDays) : "30");
    }
  }, [open, initial, uploaderName]);

  const update = <K extends keyof RegDoc>(key: K, value: RegDoc[K]) =>
    setDoc((d) => ({ ...d, [key]: value }));

  const validateStep1 = () => {
    if (!doc.name.trim()) return "Document Name is required";
    if (!doc.subject.trim()) return "Subject is required";
    if (!doc.financialYear) return "Financial Year is required";
    if (new Date(doc.validTo).getTime() < new Date(doc.validFrom).getTime())
      return "Valid To must be after Valid From";
    return null;
  };

  const handleNext = () => {
    const err = validateStep1();
    if (err) { toast.error(err); return; }
    if (editing) {
      handleSubmit();
    } else {
      setStep(2);
    }
  };

  const handleSubmit = () => {
    if (!editing && !file) {
      toast.error("Please select a file");
      return;
    }
    const final: RegDoc = {
      ...doc,
      fileName: file ? file.name : doc.fileName || doc.name,
      fileSize: file
        ? file.size > 1e6
          ? `${(file.size / 1e6).toFixed(1)} MB`
          : `${(file.size / 1e3).toFixed(0)} KB`
        : doc.fileSize,
      updatedAt: new Date().toISOString(),
      notificationExpiresAt: new Date(
        Date.now() + (doc.notificationDays || 30) * 86400000,
      ).toISOString(),
    };
    onSubmit(final, !!file);
    onOpenChange(false);
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full sm:max-w-2xl overflow-y-auto">
        <SheetHeader>
          <SheetTitle>{editing ? "Edit Regulatory Document" : "Upload Regulatory Document"}</SheetTitle>
          <SheetDescription>
            {editing
              ? "Update metadata, validity, and customer visibility."
              : `Step ${step} of 2 — ${step === 1 ? "Document metadata" : "Upload file"}`}
          </SheetDescription>
        </SheetHeader>

        {editing ? (
          <Tabs defaultValue="meta" className="mt-4">
            <TabsList>
              <TabsTrigger value="meta">Metadata</TabsTrigger>
              <TabsTrigger value="history" className="gap-1.5"><HistoryIcon className="w-3.5 h-3.5" />History</TabsTrigger>
            </TabsList>
            <TabsContent value="meta" className="pt-4">
              <MetadataForm doc={doc} update={update} notifPreset={notifPreset} setNotifPreset={setNotifPreset} />
            </TabsContent>
            <TabsContent value="history" className="pt-4">
              {doc.versions.length === 0 ? (
                <p className="text-sm text-muted-foreground py-8 text-center">No edits yet.</p>
              ) : (
                <ul className="space-y-2">
                  {doc.versions.slice().reverse().map((v, i) => (
                    <li key={i} className="text-sm border-l-2 border-border pl-3 py-1">
                      <div className="font-medium">{v.change}</div>
                      <div className="text-xs text-muted-foreground">{formatDate(v.at)} · {v.by}</div>
                    </li>
                  ))}
                </ul>
              )}
            </TabsContent>
          </Tabs>
        ) : step === 1 ? (
          <div className="mt-4">
            <MetadataForm doc={doc} update={update} notifPreset={notifPreset} setNotifPreset={setNotifPreset} />
          </div>
        ) : (
          <div className="mt-6">
            <div
              className="border-2 border-dashed border-border rounded-lg p-10 text-center cursor-pointer hover:border-secondary transition-colors"
              onClick={() => fileRef.current?.click()}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                if (e.dataTransfer.files?.[0]) setFile(e.dataTransfer.files[0]);
              }}
            >
              <input
                ref={fileRef}
                type="file"
                className="hidden"
                onChange={(e) => setFile(e.target.files?.[0] ?? null)}
              />
              <Upload className="w-8 h-8 mx-auto text-muted-foreground mb-2" />
              <p className="text-sm font-medium">Drag & drop file or click to browse</p>
              <p className="text-xs text-muted-foreground mt-1">PDF, DOCX, XLSX up to 20 MB</p>
              {file && (
                <div className="mt-4 inline-flex items-center gap-2 px-3 py-1.5 bg-muted rounded-md text-sm">
                  <FileText className="w-4 h-4" />
                  {file.name}
                </div>
              )}
            </div>
          </div>
        )}

        <SheetFooter className="mt-6 flex-row justify-end gap-2">
          {!editing && step === 2 && (
            <Button variant="outline" onClick={() => setStep(1)}>Back</Button>
          )}
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          {editing ? (
            <Button onClick={handleSubmit}>Save Changes</Button>
          ) : step === 1 ? (
            <Button onClick={handleNext}>Next: Upload File</Button>
          ) : (
            <Button onClick={handleSubmit} disabled={!file}>Submit</Button>
          )}
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
};

const MetadataForm = ({
  doc, update, notifPreset, setNotifPreset,
}: {
  doc: RegDoc;
  update: <K extends keyof RegDoc>(key: K, value: RegDoc[K]) => void;
  notifPreset: string;
  setNotifPreset: (v: string) => void;
}) => (
  <div className="grid grid-cols-2 gap-4">
    <div className="col-span-2">
      <Label className="text-xs">Document Name *</Label>
      <Input value={doc.name} onChange={(e) => update("name", e.target.value)} placeholder="SERC Tariff Order FY 25-26" />
    </div>
    <div className="col-span-2">
      <Label className="text-xs">Subject *</Label>
      <Input value={doc.subject} onChange={(e) => update("subject", e.target.value)} placeholder="Annual Retail Supply Tariff Determination" />
    </div>
    <div>
      <Label className="text-xs">Category *</Label>
      <Select value={doc.category} onValueChange={(v) => update("category", v as RegDoc["category"])}>
        <SelectTrigger><SelectValue /></SelectTrigger>
        <SelectContent>
          {REG_CATEGORIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
        </SelectContent>
      </Select>
    </div>
    <div>
      <Label className="text-xs">Financial Year *</Label>
      <Select value={doc.financialYear} onValueChange={(v) => update("financialYear", v)}>
        <SelectTrigger><SelectValue /></SelectTrigger>
        <SelectContent>
          {FY_OPTIONS.map((f) => <SelectItem key={f} value={f}>{f}</SelectItem>)}
        </SelectContent>
      </Select>
    </div>
    <DateField label="Release Date" value={doc.releaseDate} onChange={(v) => update("releaseDate", v)} />
    <DateField label="Implementation Date" value={doc.implementationDate} onChange={(v) => update("implementationDate", v)} />
    <DateField label="End Date" value={doc.endDate} onChange={(v) => update("endDate", v)} />
    <div />
    <DateField label="Valid From *" value={doc.validFrom} onChange={(v) => update("validFrom", v)} />
    <DateField label="Valid To *" value={doc.validTo} onChange={(v) => update("validTo", v)} />
    <div className="col-span-2">
      <Label className="text-xs">Description / Notes</Label>
      <Textarea
        value={doc.description ?? ""}
        onChange={(e) => update("description", e.target.value)}
        rows={3}
        placeholder="Optional context, scope, or key clauses..."
      />
    </div>
    <div className="col-span-2 border-t pt-4">
      <div className="flex items-center justify-between mb-3">
        <div>
          <Label className="text-sm font-medium">Show to Customer</Label>
          <p className="text-xs text-muted-foreground">Surface this document as a notification to consumers.</p>
        </div>
        <Switch checked={doc.showToCustomer} onCheckedChange={(v) => update("showToCustomer", v)} />
      </div>
      {doc.showToCustomer && (
        <div className="grid grid-cols-2 gap-3">
          <div>
            <Label className="text-xs">Notification Visibility</Label>
            <Select
              value={notifPreset}
              onValueChange={(v) => {
                setNotifPreset(v);
                if (v !== "custom") update("notificationDays", parseInt(v, 10));
              }}
            >
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="7">7 days</SelectItem>
                <SelectItem value="15">15 days</SelectItem>
                <SelectItem value="30">30 days</SelectItem>
                <SelectItem value="custom">Custom</SelectItem>
              </SelectContent>
            </Select>
          </div>
          {notifPreset === "custom" && (
            <div>
              <Label className="text-xs">Custom days</Label>
              <Input
                type="number"
                min={1}
                value={doc.notificationDays}
                onChange={(e) => update("notificationDays", parseInt(e.target.value || "0", 10))}
              />
            </div>
          )}
        </div>
      )}
    </div>
    <div className="col-span-2">
      <Label className="text-xs">Status Override</Label>
      <Select
        value={doc.archived ? "Archived" : doc.manualStatus === "Disabled" ? "Disabled" : "Auto"}
        onValueChange={(v) => {
          if (v === "Archived") {
            update("archived", true);
          } else if (v === "Disabled") {
            update("archived", false);
            update("manualStatus", "Disabled");
          } else {
            update("archived", false);
            update("manualStatus", "Enabled");
          }
        }}
      >
        <SelectTrigger><SelectValue /></SelectTrigger>
        <SelectContent>
          <SelectItem value="Auto">Auto (from validity dates)</SelectItem>
          <SelectItem value="Disabled">Disabled</SelectItem>
          <SelectItem value="Archived">Archived</SelectItem>
        </SelectContent>
      </Select>
    </div>
  </div>
);

const DateField = ({
  label, value, onChange,
}: {
  label: string;
  value?: string;
  onChange: (iso: string) => void;
}) => (
  <div>
    <Label className="text-xs">{label}</Label>
    <Input
      type="date"
      value={dateInputValue(value)}
      onChange={(e) => {
        const v = e.target.value;
        if (!v) return;
        onChange(new Date(v).toISOString());
      }}
    />
  </div>
);
