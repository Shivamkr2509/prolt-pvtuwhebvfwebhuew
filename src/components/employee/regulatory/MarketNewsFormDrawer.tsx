import { useEffect, useState } from "react";
import {
  Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  NEWS_CATEGORIES, TARGET_AUDIENCES, type MarketNews,
} from "@/lib/marketNews";

interface Props {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  editing: MarketNews | null;
  currentUser: string;
  onSave: (n: MarketNews, asDraft: boolean) => void;
}

const toInputDate = (iso?: string) => (iso ? new Date(iso).toISOString().slice(0, 10) : "");
const fromInputDate = (s: string) => (s ? new Date(s).toISOString() : "");
const addDaysISO = (baseIso: string, days: number) => {
  const d = new Date(baseIso || new Date().toISOString());
  d.setDate(d.getDate() + days);
  return d.toISOString();
};

const empty = (user: string): MarketNews => {
  const now = new Date().toISOString();
  return {
    id: crypto.randomUUID(),
    title: "",
    subject: "",
    description: "",
    category: "Market Update",
    releaseDate: now,
    validFrom: now,
    validTo: addDaysISO(now, 30),
    pushToDashboard: true,
    popupNotification: false,
    highPriority: false,
    showInBell: true,
    targetAudience: "All Customers",
    targetDetail: "",
    manualStatus: "Enabled",
    isDraft: false,
    archived: false,
    createdBy: user,
    updatedBy: user,
    createdAt: now,
    updatedAt: now,
  };
};

export const MarketNewsFormDrawer = ({ open, onOpenChange, editing, currentUser, onSave }: Props) => {
  const [form, setForm] = useState<MarketNews>(empty(currentUser));

  useEffect(() => {
    if (open) setForm(editing ? { ...editing } : empty(currentUser));
  }, [open, editing, currentUser]);

  const set = <K extends keyof MarketNews>(k: K, v: MarketNews[K]) =>
    setForm((f) => ({ ...f, [k]: v }));

  const handleReleaseChange = (s: string) => {
    const iso = fromInputDate(s);
    setForm((f) => ({
      ...f,
      releaseDate: iso,
      validFrom: iso,
      validTo: addDaysISO(iso, 30),
    }));
  };

  const handleSubmit = (asDraft: boolean) => {
    if (!asDraft && !form.title.trim()) return;
    const subject = form.subject.trim() || form.title.trim();
    onSave(
      { ...form, subject, isDraft: asDraft, updatedBy: currentUser, updatedAt: new Date().toISOString() },
      asDraft,
    );
    onOpenChange(false);
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full sm:max-w-xl overflow-y-auto">
        <SheetHeader>
          <SheetTitle>{editing ? "Edit Market News" : "Add New Message"}</SheetTitle>
          <SheetDescription>
            Create market updates, regulatory announcements and customer-facing market information.
          </SheetDescription>
        </SheetHeader>

        <div className="space-y-5 mt-5">
          <section className="space-y-3">
            <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Basic Details</div>
            <div className="space-y-2">
              <Label>News Title</Label>
              <Input value={form.title} onChange={(e) => set("title", e.target.value)} placeholder="e.g. SERC Tariff Hike Notification FY 25-26" />
            </div>
            <div className="space-y-2">
              <Label>Description</Label>
              <Textarea rows={5} value={form.description} onChange={(e) => set("description", e.target.value)} placeholder="Full message body shown to customers..." />
            </div>
            <div className="space-y-2">
              <Label>Category</Label>
              <Select value={form.category} onValueChange={(v) => set("category", v as MarketNews["category"])}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {NEWS_CATEGORIES.map((c) => (
                    <SelectItem key={c} value={c}>{c}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </section>

          <section className="space-y-3">
            <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Date Controls</div>
            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-2">
                <Label>Release Date</Label>
                <Input type="date" value={toInputDate(form.releaseDate)} onChange={(e) => handleReleaseChange(e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label>Valid From</Label>
                <Input type="date" value={toInputDate(form.validFrom)} onChange={(e) => set("validFrom", fromInputDate(e.target.value))} />
              </div>
              <div className="space-y-2">
                <Label>Valid To</Label>
                <Input type="date" value={toInputDate(form.validTo)} onChange={(e) => set("validTo", fromInputDate(e.target.value))} />
              </div>
            </div>
            <p className="text-[11px] text-muted-foreground">Valid To auto-defaults to 30 days after Release Date. Adjust as needed.</p>
          </section>

          <section className="space-y-3">
            <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Target Audience</div>
            <Select value={form.targetAudience} onValueChange={(v) => set("targetAudience", v as MarketNews["targetAudience"])}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {TARGET_AUDIENCES.map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}
              </SelectContent>
            </Select>
            {form.targetAudience !== "All Customers" && (
              <Input
                placeholder="Specify state / DISCOM / category / group..."
                value={form.targetDetail || ""}
                onChange={(e) => set("targetDetail", e.target.value)}
              />
            )}
          </section>

          <section className="space-y-3">
            <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Status</div>
            <div className="flex items-center justify-between border border-border/40 rounded-lg px-3 py-2">
              <div>
                <Label className="text-sm font-normal cursor-pointer">Enable for customer dashboards</Label>
                <p className="text-[11px] text-muted-foreground">Disabled entries are hidden from customers until re-enabled.</p>
              </div>
              <Switch
                checked={form.manualStatus === "Enabled"}
                onCheckedChange={(v) => set("manualStatus", v ? "Enabled" : "Disabled")}
              />
            </div>
            <div className="text-[11px] text-muted-foreground">
              Created by <span className="text-foreground font-medium">{form.createdBy}</span>
            </div>
          </section>

          <div className="flex items-center justify-end gap-2 pt-2 pb-6 sticky bottom-0 bg-background border-t border-border/40">
            <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button variant="secondary" onClick={() => handleSubmit(true)}>Save Draft</Button>
            <Button onClick={() => handleSubmit(false)}>{editing ? "Update" : "Publish"}</Button>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
};
