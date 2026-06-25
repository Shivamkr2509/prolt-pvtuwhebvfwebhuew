import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { OPS_REASSIGNMENT_REASONS, OPS_MOCK_EMPLOYEES, OPS_ROLE_LABELS, type OpsRole, type OpsEmployee } from "@/lib/opsRBACData";
import { UserCog } from "lucide-react";

interface ReallocationModalProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (targetId: string, reason: string, note: string) => void;
  ticketId: string;
  customerName: string;
  currentAssigneeId: string;
  state: string;
  targetRole?: OpsRole;
}

const ReallocationModal = ({
  open, onClose, onSubmit,
  ticketId, customerName, currentAssigneeId, state,
  targetRole = "ops_crm",
}: ReallocationModalProps) => {
  const [targetId, setTargetId] = useState("");
  const [reason, setReason] = useState("");
  const [note, setNote] = useState("");

  useEffect(() => {
    if (open) {
      setTargetId("");
      setReason("");
      setNote("");
    }
  }, [open]);

  // Get available employees of the target role in the same state, excluding current assignee
  const availableTargets = OPS_MOCK_EMPLOYEES.filter(
    e => e.opsRole === targetRole && e.id !== currentAssigneeId && e.available &&
    (targetRole === "ptp_state_head" ? true : e.assignedState === state)
  );

  const roleLabel = targetRole === "ptp_state_head"
    ? "Power Trading Person (PTP)"
    : targetRole === "field_maintenance"
      ? "Field Person"
      : "Operations CRM";

  const canSubmit = targetId && reason && note.trim().length > 0;

  const handleSubmit = () => {
    if (!canSubmit) return;
    onSubmit(targetId, reason, note.trim());
  };

  return (
    <Dialog open={open} onOpenChange={(isOpen) => { if (!isOpen) onClose(); }}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-foreground">
            <UserCog className="w-5 h-5 text-amber-500" />
            Reassign {roleLabel}
          </DialogTitle>
          <p className="text-sm text-muted-foreground mt-1">
            Reassign <span className="font-medium text-foreground">{ticketId}</span> — {customerName}
          </p>
        </DialogHeader>

        <div className="space-y-4 py-2">
          {/* Target selection */}
          <div className="space-y-2">
            <Label className="text-sm font-medium">Assign To ({roleLabel}) *</Label>
            <Select value={targetId} onValueChange={setTargetId}>
              <SelectTrigger>
                <SelectValue placeholder={`Select ${roleLabel}`} />
              </SelectTrigger>
              <SelectContent>
                {availableTargets.map(emp => (
                  <SelectItem key={emp.id} value={emp.id}>
                    {emp.name} — {emp.assignedState || "National"} ({emp.id})
                  </SelectItem>
                ))}
                {availableTargets.length === 0 && (
                  <div className="px-2 py-3 text-sm text-muted-foreground text-center">
                    No other {roleLabel}s available{state ? ` in ${state}` : ""}
                  </div>
                )}
              </SelectContent>
            </Select>
          </div>

          {/* Reason */}
          <div className="space-y-2">
            <Label className="text-sm font-medium">Reassignment Reason *</Label>
            <Select value={reason} onValueChange={setReason}>
              <SelectTrigger>
                <SelectValue placeholder="Select reason" />
              </SelectTrigger>
              <SelectContent>
                {OPS_REASSIGNMENT_REASONS.map(r => (
                  <SelectItem key={r} value={r}>{r}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Note */}
          <div className="space-y-2">
            <Label className="text-sm font-medium">Reassignment Note *</Label>
            <Textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Provide context for this reassignment..."
              rows={3}
              className="resize-none"
            />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button
            onClick={handleSubmit}
            disabled={!canSubmit}
            className="bg-amber-600 hover:bg-amber-700 text-white"
          >
            Confirm Reassignment
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default ReallocationModal;
