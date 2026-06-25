import { useState } from "react";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import {
  Bell, CheckCircle2, XCircle, Forward,
  BellOff, Check, Trash2, Info,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { formatDistanceToNow } from "date-fns";
import {
  useSalesNotifications, DECLINE_REASONS,
  type SalesNotification, type SalesNotificationType,
} from "@/contexts/SalesNotificationContext";
import { toast } from "sonner";

// Role-based color dots
const ROLE_COLORS: Record<string, string> = {
  sales_head: "bg-red-500",
  regional_head: "bg-orange-500",
  state_head: "bg-blue-500",
  sales_crm: "bg-emerald-500",
};

const getRoleColor = (senderRole?: string): string => {
  if (!senderRole) return "bg-muted-foreground";
  return ROLE_COLORS[senderRole] || "bg-muted-foreground";
};

interface Props {
  open: boolean;
  onOpenChange: (v: boolean) => void;
}

const SalesNotificationPanel = ({ open, onOpenChange }: Props) => {
  const {
    visibleNotifications, unreadCount, actionRequiredCount,
    respondToNotification, markAsRead, markAllAsRead, clearAll,
    mutedInfo, setMutedInfo,
  } = useSalesNotifications();

  const [declineModalId, setDeclineModalId] = useState<string | null>(null);
  const [declineReason, setDeclineReason] = useState("");
  const [declineText, setDeclineText] = useState("");

  const sorted = [...visibleNotifications].sort(
    (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
  );

  const handleAccept = (id: string) => {
    respondToNotification(id, "accept");
    toast.success("Assignment accepted");
  };

  const handleDeclineOpen = (id: string) => {
    setDeclineModalId(id);
    setDeclineReason("");
    setDeclineText("");
  };

  const handleDeclineConfirm = () => {
    if (!declineModalId || !declineReason) return;
    const finalText = declineReason === "Other" ? declineText.trim() || "Other" : declineReason;
    respondToNotification(declineModalId, "decline", declineReason, finalText);
    setDeclineModalId(null);
    toast.info("Assignment declined with reason logged");
  };

  const handleForward = (id: string) => {
    respondToNotification(id, "forward");
    toast.info("Forwarded to State Head");
  };

  const renderNotification = (n: SalesNotification) => {
    const senderRole = (n as any).senderRole as string | undefined;
    const senderName = (n as any).senderName as string | undefined;
    const roleColor = getRoleColor(senderRole);

    return (
      <div
        key={n.id}
        className={cn(
          "p-3 rounded-lg border transition-colors cursor-pointer",
          !n.read ? "bg-secondary/5 border-secondary/20" : "bg-card border-border/40",
        )}
        onClick={() => markAsRead(n.id)}
      >
        <div className="flex items-start gap-2.5">
          {/* Role color dot */}
          <div className={cn("w-2.5 h-2.5 rounded-full mt-1.5 shrink-0", roleColor)} />
          <div className="flex-1 min-w-0 space-y-1">
            <div className="flex items-center gap-1.5 flex-wrap">
              {senderName && (
                <span className="text-xs font-semibold text-foreground">{senderName}</span>
              )}
              <span className="text-xs text-muted-foreground">→</span>
              <span className="text-sm text-foreground truncate">{n.message}</span>
            </div>
            {n.customerName && (
              <div className="flex items-center gap-2 text-[10px] text-muted-foreground">
                {n.customerName && <span>🏭 {n.customerName}</span>}
                {n.loadMW && <span>⚡ {n.loadMW} MW</span>}
              </div>
            )}
            <span className="text-[10px] text-muted-foreground/70">
              {formatDistanceToNow(new Date(n.timestamp), { addSuffix: true })}
            </span>
            {/* Response actions */}
            {n.responseRequired && n.status === "pending" && (
              <div className="flex items-center gap-1.5 pt-1">
                <Button size="sm" variant="default" className="h-6 text-[10px] px-2" onClick={(e) => { e.stopPropagation(); handleAccept(n.id); }}>
                  <CheckCircle2 className="w-3 h-3 mr-1" /> Accept
                </Button>
                <Button size="sm" variant="destructive" className="h-6 text-[10px] px-2" onClick={(e) => { e.stopPropagation(); handleDeclineOpen(n.id); }}>
                  <XCircle className="w-3 h-3 mr-1" /> Decline
                </Button>
                <Button size="sm" variant="outline" className="h-6 text-[10px] px-2" onClick={(e) => { e.stopPropagation(); handleForward(n.id); }}>
                  <Forward className="w-3 h-3 mr-1" /> Forward
                </Button>
              </div>
            )}
            {/* Response data display */}
            {n.responseData && (
              <div className="text-[10px] text-muted-foreground mt-1 p-1.5 bg-muted/30 rounded">
                {n.responseData.action === "accept" && "✅ Accepted"}
                {n.responseData.action === "decline" && `❌ Declined — ${n.responseData.reasonText || n.responseData.reason}`}
                {n.responseData.action === "forward" && "↗️ Forwarded to State Head"}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <>
      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetContent className="w-full sm:max-w-md p-0 flex flex-col">
          <SheetHeader className="p-4 pb-2 border-b border-border/40">
            <div className="flex items-center justify-between">
              <SheetTitle className="text-base flex items-center gap-2">
                <Bell className="w-4 h-4 text-secondary" /> Notifications
                {unreadCount > 0 && <Badge className="bg-destructive text-destructive-foreground text-[10px]">{unreadCount}</Badge>}
              </SheetTitle>
              <div className="flex items-center gap-1">
                <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setMutedInfo(!mutedInfo)} title={mutedInfo ? "Unmute info alerts" : "Mute info alerts"}>
                  {mutedInfo ? <BellOff className="w-3.5 h-3.5 text-muted-foreground" /> : <Info className="w-3.5 h-3.5 text-muted-foreground" />}
                </Button>
                <Button variant="ghost" size="sm" className="h-7 text-[10px]" onClick={markAllAsRead}>
                  <Check className="w-3 h-3 mr-1" /> Read all
                </Button>
                <Button variant="ghost" size="sm" className="h-7 text-[10px] text-destructive" onClick={clearAll}>
                  <Trash2 className="w-3 h-3 mr-1" /> Clear
                </Button>
              </div>
            </div>
            {/* Role color legend */}
            <div className="flex items-center gap-3 mt-2 text-[10px] text-muted-foreground">
              <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-red-500" /> Sales Head</span>
              <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-orange-500" /> Regional</span>
              <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-blue-500" /> State</span>
              <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-emerald-500" /> CRM</span>
            </div>
          </SheetHeader>

          {/* Simple chronological list — no tabs */}
          <div className="flex-1 overflow-y-auto px-4 py-3 space-y-2">
            {sorted.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
                <Bell className="w-8 h-8 mb-2 opacity-30" />
                <p className="text-sm">No notifications</p>
              </div>
            ) : (
              sorted.map(renderNotification)
            )}
          </div>
        </SheetContent>
      </Sheet>

      {/* Decline Reason Modal */}
      <Dialog open={!!declineModalId} onOpenChange={(v) => !v && setDeclineModalId(null)}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle className="text-sm">Decline Assignment — Reason Required</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <Select value={declineReason} onValueChange={setDeclineReason}>
              <SelectTrigger><SelectValue placeholder="Select reason" /></SelectTrigger>
              <SelectContent>
                {DECLINE_REASONS.map(r => <SelectItem key={r} value={r}>{r}</SelectItem>)}
              </SelectContent>
            </Select>
            {declineReason === "Other" && (
              <Textarea placeholder="Provide details…" value={declineText} onChange={e => setDeclineText(e.target.value)} rows={2} />
            )}
          </div>
          <DialogFooter>
            <Button variant="ghost" size="sm" onClick={() => setDeclineModalId(null)}>Cancel</Button>
            <Button variant="destructive" size="sm" disabled={!declineReason} onClick={handleDeclineConfirm}>Decline</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
};

export default SalesNotificationPanel;