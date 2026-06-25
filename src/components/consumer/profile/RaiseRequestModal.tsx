import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Building2, Zap, FileText, Briefcase, MessageSquare, CheckCircle2, HelpCircle } from "lucide-react";
import { saveSupportTicket } from "@/lib/auth";
import { toast } from "sonner";
import { SupportTicketCategory } from "./types";

interface RaiseRequestModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onTicketCreated: () => void;
}

interface QuickAction {
  id: SupportTicketCategory;
  label: string;
  description: string;
  icon: typeof Building2;
  placeholder: string;
}

const quickActions: QuickAction[] = [
  {
    id: "consumer_factory_info",
    label: "Company Details",
    description: "Update company name, contact details, or address",
    icon: Building2,
    placeholder: "Describe your Company Details request…",
  },
  {
    id: "power_connection",
    label: "Power Connection",
    description: "Update state, DISCOM, voltage, tariff, or meter details",
    icon: Zap,
    placeholder: "Describe your Power Connection request…",
  },
  {
    id: "business_identity",
    label: "Company Identity",
    description: "Update GSTIN or PAN number",
    icon: FileText,
    placeholder: "Describe your Company Identity request…",
  },
  {
    id: "trader_info",
    label: "Trader Information",
    description: "Update trader company or contact details",
    icon: Briefcase,
    placeholder: "Describe your Trader Information request…",
  },
  {
    id: "general_request",
    label: "Other",
    description: "For requests that don't fit the categories above",
    icon: HelpCircle,
    placeholder: "Describe your issue or request…",
  },
];

export const RaiseRequestModal = ({
  open,
  onOpenChange,
  onTicketCreated,
}: RaiseRequestModalProps) => {
  const [selectedAction, setSelectedAction] = useState<SupportTicketCategory | null>(null);
  const [categoryInput, setCategoryInput] = useState("");
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [createdTicketId, setCreatedTicketId] = useState("");

  const handleActionToggle = (actionId: SupportTicketCategory) => {
    if (selectedAction === actionId) {
      setSelectedAction(null);
      setCategoryInput("");
    } else {
      setSelectedAction(actionId);
      setCategoryInput("");
    }
  };

  const selectedActionMeta = quickActions.find((a) => a.id === selectedAction);

  const handleSubmit = () => {
    if (!selectedAction || !categoryInput.trim()) {
      toast.error("Please select a category and describe your request");
      return;
    }
    setShowConfirmation(true);
  };

  const handleConfirm = () => {
    if (!selectedAction || !selectedActionMeta) return;

    const ticket = saveSupportTicket({
      category: selectedAction,
      categoryLabel: selectedActionMeta.label,
      description: categoryInput.trim(),
      status: "open",
    });

    setCreatedTicketId(ticket?.ticketNumber || "");
    setShowConfirmation(false);
    setShowSuccess(true);
  };

  const handleClose = () => {
    setSelectedAction(null);
    setCategoryInput("");
    setShowSuccess(false);
    setCreatedTicketId("");
    onOpenChange(false);
    onTicketCreated();
  };

  return (
    <>
      <Dialog open={open && !showSuccess} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <MessageSquare className="w-5 h-5 text-primary" />
              Raise a Request
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-6 py-4">
            {/* Quick Actions */}
            <div className="space-y-3">
              <Label className="text-sm font-medium">Quick Actions</Label>
              <p className="text-xs text-muted-foreground">
                Select a category for your request
              </p>
              <div className="space-y-2">
                {quickActions.map((action) => {
                  const Icon = action.icon;
                  const isSelected = selectedAction === action.id;
                  return (
                    <div key={action.id} className="space-y-2">
                      <div
                        className={`flex items-start gap-3 p-3 rounded-lg border cursor-pointer transition-all ${
                          isSelected
                            ? "border-primary bg-primary/5"
                            : "border-border hover:border-muted-foreground/40"
                        }`}
                        onClick={() => handleActionToggle(action.id)}
                      >
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <Icon className="w-4 h-4 text-primary" />
                            <span className="font-medium text-sm">{action.label}</span>
                          </div>
                          <p className="text-xs text-muted-foreground mt-0.5">
                            {action.description}
                          </p>
                        </div>
                      </div>
                      {isSelected && (
                        <div className="pl-3 pr-1 space-y-1">
                          <Textarea
                            placeholder={action.placeholder}
                            value={categoryInput}
                            onChange={(e) => setCategoryInput(e.target.value.slice(0, 500))}
                            className="min-h-[80px] resize-none"
                            autoFocus
                          />
                          <p className="text-xs text-muted-foreground text-right">
                            {categoryInput.length}/500 characters
                          </p>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Submit Button */}
            <Button onClick={handleSubmit} className="w-full">
              Submit Request
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Confirmation Dialog */}
      <AlertDialog open={showConfirmation} onOpenChange={setShowConfirmation}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Confirm Request</AlertDialogTitle>
            <AlertDialogDescription>
              Do you want to raise a request for: <strong>{selectedActionMeta?.label}</strong>?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>No, Go Back</AlertDialogCancel>
            <AlertDialogAction onClick={handleConfirm}>Yes, Submit</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Success Dialog */}
      <Dialog open={showSuccess} onOpenChange={() => handleClose()}>
        <DialogContent className="sm:max-w-md text-center">
          <div className="flex flex-col items-center gap-4 py-6">
            <div className="w-16 h-16 rounded-full bg-green-500/20 flex items-center justify-center">
              <CheckCircle2 className="w-8 h-8 text-green-500" />
            </div>
            <DialogTitle>Request Submitted!</DialogTitle>
            <p className="text-sm text-muted-foreground">
              Your request has been submitted successfully. You can track the progress below.
            </p>
            <div className="bg-muted/50 rounded-lg px-4 py-3 w-full">
              <p className="text-xs text-muted-foreground">Ticket ID</p>
              <p className="text-lg font-mono font-semibold text-primary">
                {createdTicketId}
              </p>
            </div>
            <Button onClick={handleClose} className="w-full mt-2">
              Done
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
};
