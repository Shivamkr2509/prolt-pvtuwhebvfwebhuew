import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { AlertTriangle } from "lucide-react";

interface MandatoryCommentModalProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (note: string, reason?: string) => void;
  title: string;
  description?: string;
  showReasonDropdown?: boolean;
  reasons?: readonly string[];
  reasonLabel?: string;
  isRCA?: boolean;
}

const MandatoryCommentModal = ({
  open, onClose, onSubmit, title, description,
  showReasonDropdown, reasons, reasonLabel = "Reason", isRCA,
}: MandatoryCommentModalProps) => {
  const [note, setNote] = useState("");
  const [reason, setReason] = useState("");

  // Reset state whenever modal opens
  useEffect(() => {
    if (open) {
      setNote("");
      setReason("");
    }
  }, [open]);

  const handleSubmit = () => {
    if (!note.trim()) return;
    if (showReasonDropdown && !reason) return;
    onSubmit(note.trim(), reason || undefined);
  };

  const canSubmit = note.trim().length > 0 && (!showReasonDropdown || reason.length > 0);

  return (
    <Dialog open={open} onOpenChange={(isOpen) => { if (!isOpen) onClose(); }}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-foreground">
            {isRCA && <AlertTriangle className="w-5 h-5 text-destructive" />}
            {title}
          </DialogTitle>
          {description && <p className="text-sm text-muted-foreground mt-1">{description}</p>}
        </DialogHeader>

        <div className="space-y-4 py-2">
          {showReasonDropdown && reasons && (
            <div className="space-y-2">
              <Label className="text-sm font-medium">{reasonLabel} *</Label>
              <Select value={reason} onValueChange={(val) => setReason(val)}>
                <SelectTrigger><SelectValue placeholder={`Select ${reasonLabel.toLowerCase()}`} /></SelectTrigger>
                <SelectContent>
                  {reasons.map(r => (
                    <SelectItem key={r} value={r}>{r}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          <div className="space-y-2">
            <Label className="text-sm font-medium">
              {isRCA ? "RCA Note" : "Comment"} *
            </Label>
            <Textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder={isRCA ? "Provide root cause analysis..." : "Add context for this action..."}
              rows={4}
              className="resize-none"
            />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button onClick={handleSubmit} disabled={!canSubmit} className="bg-secondary hover:bg-secondary/90 text-secondary-foreground">
            Confirm
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default MandatoryCommentModal;
