import { useState } from "react";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import {
  type SalesTicket, type TicketStatus, TICKET_TYPE_LABELS, TICKET_STATUS_LABELS,
  updateTicket, addAuditEntry,
} from "@/lib/salesMockData";
import { getSalesRoleData, type SalesRole, MOCK_EMPLOYEES } from "@/lib/salesRBACData";
import { useSalesNotifications, computeTargets } from "@/contexts/SalesNotificationContext";
import { format } from "date-fns";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

const PRIORITY_COLORS: Record<string, string> = {
  high: "bg-destructive/15 text-destructive",
  medium: "bg-amber-500/15 text-amber-600",
  low: "bg-muted text-muted-foreground",
};

interface TaskResolutionModalProps {
  ticket: SalesTicket | null;
  open: boolean;
  onClose: () => void;
  onUpdated: (tickets: SalesTicket[]) => void;
}

const TaskResolutionModal = ({ ticket, open, onClose, onUpdated }: TaskResolutionModalProps) => {
  const [newStatus, setNewStatus] = useState<TicketStatus | "">("");
  const [actionSummary, setActionSummary] = useState("");
  const [notes, setNotes] = useState("");
  const [statusChangeReason, setStatusChangeReason] = useState("");
  const { addNotification } = useSalesNotifications();
  const { salesRole, employeeId } = getSalesRoleData();
  const currentEmployee = MOCK_EMPLOYEES.find(e => e.id === employeeId);

  const isDroppedOrHold = newStatus === "dropped" || newStatus === "on_hold";
  const isDone = newStatus === "done" || newStatus === "in_progress";

  const handleSubmit = () => {
    if (!ticket || !newStatus) return;

    if (isDroppedOrHold && !statusChangeReason.trim()) {
      toast.error("Please provide a reason for the status change.");
      return;
    }
    if (isDone && (!actionSummary.trim() || !notes.trim())) {
      toast.error("Please fill in both the summary and interaction notes.");
      return;
    }

    const updated = updateTicket(ticket.id, {
      status: newStatus as TicketStatus,
      actionSummary: isDone ? actionSummary.trim() : undefined,
      resolutionNotes: isDone ? notes.trim() : undefined,
      statusChangeReason: isDroppedOrHold ? statusChangeReason.trim() : undefined,
    });

    // Log the status change
    addAuditEntry({
      customerId: ticket.customerId,
      ticketId: ticket.id,
      action: isDroppedOrHold
        ? `Ticket ${ticket.id} status changed to "${TICKET_STATUS_LABELS[newStatus as TicketStatus]}". Reason: ${statusChangeReason.trim()}`
        : `Ticket ${ticket.id} status changed to "${TICKET_STATUS_LABELS[newStatus as TicketStatus]}". Summary: ${actionSummary.trim()}`,
      employeeId: ticket.assignedTo,
      employeeName: ticket.assignedTo === "EMP-S01" ? "Rajesh Kumar" : "Priya Sharma",
    });

    // Log interaction note if provided (only for Done/In Progress)
    if (isDone && notes.trim()) {
      addAuditEntry({
        customerId: ticket.customerId,
        ticketId: ticket.id,
        action: `Interaction Note added against Ticket ${ticket.id}: "${notes.trim()}"`,
        employeeId: ticket.assignedTo,
        employeeName: ticket.assignedTo === "EMP-S01" ? "Rajesh Kumar" : "Priya Sharma",
      });
    }

    toast.success(`Ticket ${ticket.id} updated to ${TICKET_STATUS_LABELS[newStatus as TicketStatus]}`);

    // Fire notification for CRM status change → notify State + Regional (NOT Sales Head)
    if (currentEmployee) {
      const targets = computeTargets(salesRole as SalesRole, "", "");
      const statusLabel = TICKET_STATUS_LABELS[newStatus as TicketStatus];
      const isHighPriority = newStatus === "dropped" || newStatus === "on_hold";
      addNotification({
        type: isHighPriority ? "action_required" : "update",
        priority: isHighPriority ? "action" : "info",
        title: isHighPriority
          ? `Ticket ${newStatus === "dropped" ? "Dropped" : "Put On Hold"} — ${ticket.customerName}`
          : `Status Update — ${ticket.customerName}`,
        message: isHighPriority
          ? `${currentEmployee.name} changed "${ticket.customerName}" (${ticket.sanctionedLoadMW} MW) to "${statusLabel}". Reason: ${statusChangeReason.trim()}`
          : `${currentEmployee.name} updated "${ticket.customerName}" (${ticket.sanctionedLoadMW} MW) to "${statusLabel}". Summary: ${actionSummary.trim()}`,
        sourceRole: salesRole as SalesRole,
        sourceEmployeeId: employeeId,
        sourceName: currentEmployee.name,
        ...targets,
        ticketId: ticket.id,
        customerName: ticket.customerName,
        loadMW: ticket.sanctionedLoadMW,
        responseRequired: false,
      });
    }

    setNewStatus("");
    setActionSummary("");
    setNotes("");
    setStatusChangeReason("");
    onUpdated(updated);
    onClose();
  };

  const handleOpenChange = (isOpen: boolean) => {
    if (!isOpen) {
      setNewStatus("");
      setActionSummary("");
      setNotes("");
      setStatusChangeReason("");
      onClose();
    }
  };

  if (!ticket) return null;

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="text-lg">Resolve Task — {ticket.id}</DialogTitle>
          <DialogDescription>Review and update this task with required details.</DialogDescription>
        </DialogHeader>

        {/* Task Details */}
        <div className="space-y-3 py-2">
          <div className="grid grid-cols-2 gap-3 text-sm">
            <div>
              <span className="text-muted-foreground">Customer</span>
              <p className="font-medium text-foreground">{ticket.customerName}</p>
            </div>
            <div>
              <span className="text-muted-foreground">Type</span>
              <p className="font-medium text-foreground">{TICKET_TYPE_LABELS[ticket.type]}</p>
            </div>
            <div>
              <span className="text-muted-foreground">Priority</span>
              <Badge className={cn("text-xs mt-0.5", PRIORITY_COLORS[ticket.priority])}>{ticket.priority}</Badge>
            </div>
            <div>
              <span className="text-muted-foreground">Capacity</span>
              <p className="font-medium text-foreground">{ticket.sanctionedLoadMW} MW</p>
            </div>
            <div className="col-span-2">
              <span className="text-muted-foreground">Due Date</span>
              <p className="font-medium text-foreground">{format(new Date(ticket.dueDate), "dd MMM yyyy · h:mm a")}</p>
            </div>
          </div>

          <div className="space-y-2 pt-2">
            <Label htmlFor="status">New Status <span className="text-destructive">*</span></Label>
            <Select value={newStatus} onValueChange={(v) => setNewStatus(v as TicketStatus)}>
              <SelectTrigger id="status">
                <SelectValue placeholder="Select status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="in_progress">In Progress</SelectItem>
                <SelectItem value="on_hold">On Hold</SelectItem>
                <SelectItem value="done">Done</SelectItem>
                <SelectItem value="dropped">Dropped</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Conditional: Dropped / On Hold → Show Reason field */}
          {isDroppedOrHold && (
            <div className="space-y-2">
              <Label htmlFor="reason">Reason for Status Change <span className="text-destructive">*</span></Label>
              <Textarea
                id="reason"
                placeholder={newStatus === "dropped" ? "e.g. Pricing too high, competitor selected..." : "e.g. Awaiting budget approval, internal restructuring..."}
                value={statusChangeReason}
                onChange={(e) => setStatusChangeReason(e.target.value)}
                rows={3}
              />
            </div>
          )}

          {/* Conditional: Done / In Progress → Show Action Summary + Notes */}
          {isDone && (
            <>
              <div className="space-y-2">
                <Label htmlFor="summary">Summary of Action Taken <span className="text-destructive">*</span></Label>
                <Input
                  id="summary"
                  placeholder="e.g. Conducted product demo, client requested proposal"
                  value={actionSummary}
                  onChange={(e) => setActionSummary(e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="notes">Interaction Notes <span className="text-destructive">*</span></Label>
                <Textarea
                  id="notes"
                  placeholder="Detailed notes about the interaction..."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  rows={3}
                />
              </div>
            </>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button
            onClick={handleSubmit}
            disabled={
              !newStatus ||
              (isDroppedOrHold && !statusChangeReason.trim()) ||
              (isDone && (!actionSummary.trim() || !notes.trim()))
            }
          >
            Update Task
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default TaskResolutionModal;
