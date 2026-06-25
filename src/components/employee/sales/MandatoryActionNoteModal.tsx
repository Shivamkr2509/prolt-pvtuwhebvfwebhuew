import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { AlertTriangle, ArrowRight } from "lucide-react";
import { TICKET_STAGES, type TicketStage, type OnboardingTicket } from "@/lib/salesRBACData";

interface MandatoryActionNoteModalProps {
  open: boolean;
  onClose: () => void;
  ticket: OnboardingTicket | null;
  targetStage: TicketStage;
  onConfirm: (note: string, followUpDate?: string) => void;
}

const MandatoryActionNoteModal = ({ open, onClose, ticket, targetStage, onConfirm }: MandatoryActionNoteModalProps) => {
  const [note, setNote] = useState("");
  const [followUpDate, setFollowUpDate] = useState("");
  const [error, setError] = useState(false);

  const handleSubmit = () => {
    if (!note.trim()) {
      setError(true);
      return;
    }
    onConfirm(note.trim(), followUpDate || undefined);
    setNote("");
    setFollowUpDate("");
    setError(false);
    onClose();
  };

  const handleClose = () => {
    setNote("");
    setFollowUpDate("");
    setError(false);
    onClose();
  };

  if (!ticket) return null;

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-base">
            <AlertTriangle className="w-4 h-4 text-amber-500" />
            Mandatory Action Note
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div className="bg-muted/50 rounded-lg p-3 space-y-2">
            <p className="text-sm font-medium text-foreground">{ticket.customerName}</p>
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <Badge variant="outline" className="text-xs">{ticket.currentStage}</Badge>
              <ArrowRight className="w-3 h-3" />
              <Badge className="bg-secondary/15 text-secondary text-xs">{targetStage}</Badge>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label className="text-sm font-medium">
              Action Note <span className="text-destructive">*</span>
            </Label>
            <Textarea
              placeholder="Describe the reason for this status change and any relevant details..."
              value={note}
              onChange={(e) => { setNote(e.target.value); setError(false); }}
              className={`min-h-[100px] resize-none ${error ? "border-destructive" : ""}`}
            />
            {error && <p className="text-xs text-destructive">A note is required to change status</p>}
          </div>

          <div className="space-y-1.5">
            <Label className="text-sm font-medium">Next Follow-up Date (Optional)</Label>
            <Input
              type="date"
              value={followUpDate}
              onChange={(e) => setFollowUpDate(e.target.value)}
            />
          </div>
        </div>

        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={handleClose}>Cancel</Button>
          <Button onClick={handleSubmit} className="bg-secondary hover:bg-secondary/90 text-secondary-foreground">
            Confirm & Log
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default MandatoryActionNoteModal;
