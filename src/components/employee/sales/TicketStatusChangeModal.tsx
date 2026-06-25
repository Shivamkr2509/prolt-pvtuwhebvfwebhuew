import { useState, useEffect } from "react";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { AlertTriangle } from "lucide-react";
import { type OnboardingTicket, type OnboardingTicketStatus } from "@/lib/salesRBACData";
import { cn } from "@/lib/utils";

const TICKET_STATUSES: OnboardingTicketStatus[] = ["Active", "Parked", "Escalated"];

const STATUS_COLORS: Record<string, string> = {
  Active: "bg-emerald-500/15 text-emerald-600",
  Parked: "bg-amber-500/15 text-amber-600",
  Escalated: "bg-destructive/15 text-destructive",
};

interface TicketStatusChangeModalProps {
  ticket: OnboardingTicket | null;
  open: boolean;
  onClose: () => void;
  onConfirm: (ticketId: string, newStatus: OnboardingTicketStatus, reason: string) => void;
}

const TicketStatusChangeModal = ({ ticket, open, onClose, onConfirm }: TicketStatusChangeModalProps) => {
  const [newStatus, setNewStatus] = useState<string>("");
  const [reason, setReason] = useState("");

  useEffect(() => {
    if (open) {
      setNewStatus("");
      setReason("");
    }
  }, [open]);

  if (!ticket) return null;

  const handleSubmit = () => {
    if (!newStatus) return;
    if (!reason.trim()) return;
    onConfirm(ticket.id, newStatus as OnboardingTicketStatus, reason.trim());
    onClose();
  };

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-base flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-500" />
            Change Ticket Status
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            Every status change requires a mandatory reason for audit trail.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-2">
          {/* Ticket Info */}
          <div className="p-3 rounded-lg bg-muted/30 border border-border/40 space-y-1">
            <p className="text-sm font-medium text-foreground">{ticket.customerName}</p>
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <Badge variant="outline" className="text-[10px]">{ticket.currentStage}</Badge>
              <span>·</span>
              <span>{ticket.sanctionedLoadMW} MW</span>
              <span>·</span>
              <Badge className={cn("text-[10px]", STATUS_COLORS[ticket.status])}>{ticket.status}</Badge>
            </div>
          </div>

          {/* New Status */}
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">New Status <span className="text-destructive">*</span></Label>
            <Select value={newStatus} onValueChange={setNewStatus}>
              <SelectTrigger className="h-9">
                <SelectValue placeholder="Select new status" />
              </SelectTrigger>
              <SelectContent>
                {TICKET_STATUSES
                  .filter(s => s !== ticket.status)
                  .map(s => (
                    <SelectItem key={s} value={s}>
                      <span className="flex items-center gap-2">
                        <span className={cn("w-2 h-2 rounded-full",
                          s === "Active" && "bg-emerald-500",
                          s === "Parked" && "bg-amber-500",
                          s === "Escalated" && "bg-destructive",
                        )} />
                        {s}
                      </span>
                    </SelectItem>
                  ))}
              </SelectContent>
            </Select>
          </div>

          {/* Mandatory Reason */}
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">
              Reason <span className="text-destructive">*</span>
            </Label>
            <Textarea
              placeholder="Provide a reason for this status change (required)..."
              value={reason}
              onChange={e => setReason(e.target.value)}
              rows={3}
              className="text-sm"
            />
            {!reason.trim() && newStatus && (
              <p className="text-[10px] text-destructive">
                A reason is mandatory for all status changes.
              </p>
            )}
          </div>
        </div>

        <DialogFooter className="gap-2">
          <Button variant="ghost" size="sm" onClick={onClose}>Cancel</Button>
          <Button
            size="sm"
            disabled={!newStatus || !reason.trim()}
            onClick={handleSubmit}
          >
            Confirm & Log
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default TicketStatusChangeModal;
