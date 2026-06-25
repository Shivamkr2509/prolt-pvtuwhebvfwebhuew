import { useState, useEffect } from "react";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { CRM_TASK_STATUSES, isDroppedAllowed, STAGE_TO_PIPELINE, type OnboardingTicket, type CRMTaskStatus } from "@/lib/salesRBACData";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

const STATUS_COLORS: Record<string, string> = {
  "In Progress": "bg-blue-500/15 text-blue-600",
  "On Hold": "bg-orange-500/15 text-orange-600",
  "Done": "bg-emerald-500/15 text-emerald-600",
  "Dropped": "bg-muted text-muted-foreground",
};

interface CRMStatusChangeModalProps {
  ticket: OnboardingTicket | null;
  currentStatus: string;
  open: boolean;
  onClose: () => void;
  onConfirm: (ticketId: string, newStatus: string, remarks: string) => void;
}

const CRMStatusChangeModal = ({ ticket, currentStatus, open, onClose, onConfirm }: CRMStatusChangeModalProps) => {
  const [newStatus, setNewStatus] = useState<string>("");
  const [remarks, setRemarks] = useState("");

  useEffect(() => {
    if (open) {
      setNewStatus("");
      setRemarks("");
    }
  }, [open]);

  if (!ticket) return null;

  const pipelineStage = STAGE_TO_PIPELINE[ticket.currentStage] || ticket.currentStage;
  const canDrop = isDroppedAllowed(ticket.currentStage);
  const requiresReason = true; // Remarks are always mandatory

  const handleSubmit = () => {
    if (!newStatus) {
      toast.error("Please select a status.");
      return;
    }
    if (requiresReason && !remarks.trim()) {
      toast.error("Please provide a reason for this status change.");
      return;
    }
    onConfirm(ticket.id, newStatus, remarks.trim());
    onClose();
  };

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-base">Update Task Status</DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            Change the status for this customer task.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-2">
          {/* Customer Info */}
          <div className="p-3 rounded-lg bg-muted/30 border border-border/40 space-y-1">
            <p className="text-sm font-medium text-foreground">{ticket.customerName}</p>
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <Badge variant="outline" className="text-[10px]">{pipelineStage}</Badge>
              <span>·</span>
              <span>{ticket.sanctionedLoadMW} MW</span>
              <span>·</span>
              <Badge className={cn("text-[10px]", STATUS_COLORS[currentStatus])}>{currentStatus}</Badge>
            </div>
          </div>

          {/* New Status */}
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">New Status</Label>
            <Select value={newStatus} onValueChange={setNewStatus}>
              <SelectTrigger className="h-9">
                <SelectValue placeholder="Select new status" />
              </SelectTrigger>
              <SelectContent>
                {CRM_TASK_STATUSES
                  .filter(s => s !== "Dropped" || canDrop)
                  .filter(s => s !== currentStatus)
                  .map(s => (
                    <SelectItem key={s} value={s}>
                      <span className="flex items-center gap-2">
                        <span className={cn("w-2 h-2 rounded-full",
                          s === "In Progress" && "bg-blue-500",
                          s === "On Hold" && "bg-orange-500",
                          s === "Done" && "bg-emerald-500",
                          s === "Dropped" && "bg-muted-foreground",
                        )} />
                        {s}
                      </span>
                    </SelectItem>
                  ))}
              </SelectContent>
            </Select>
          </div>

          {/* Remarks */}
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">
              Remarks <span className="text-destructive">*</span>
            </Label>
            <Textarea
              placeholder="Provide remarks for this status change (required)..."
              value={remarks}
              onChange={e => setRemarks(e.target.value)}
              rows={3}
              className="text-sm"
            />
            {!remarks.trim() && newStatus && (
              <p className="text-[10px] text-destructive">
                Remarks are required for all status changes.
              </p>
            )}
          </div>
        </div>

        <DialogFooter className="gap-2">
          <Button variant="ghost" size="sm" onClick={onClose}>Cancel</Button>
          <Button
            size="sm"
            disabled={!newStatus || (requiresReason && !remarks.trim())}
            onClick={handleSubmit}
          >
            Update Status
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default CRMStatusChangeModal;