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
import { Badge } from "@/components/ui/badge";
import { Zap, Clock, AlertTriangle } from "lucide-react";

interface EnergyRequestConfirmModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void;
  marketType: 'DAM' | 'RTM';
  summaryData: {
    market: string;
    deliveryPeriod: string;
    duration: string;
    totalLoad: string;
    totalEnergy: string;
    estimatedCost: number;
  };
  isSubmitting: boolean;
}

export function EnergyRequestConfirmModal({ 
  open, 
  onOpenChange, 
  onConfirm,
  marketType,
  summaryData,
  isSubmitting
}: EnergyRequestConfirmModalProps) {
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent className="max-w-md">
        <AlertDialogHeader>
          <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-4">
            <Zap className="w-6 h-6 text-primary" />
          </div>
          <AlertDialogTitle className="text-center">
            Confirm {marketType === 'RTM' ? 'RTM' : 'DAM'} Request?
          </AlertDialogTitle>
          <AlertDialogDescription className="text-center space-y-3">
            {marketType === 'RTM' ? (
              <div className="flex items-center justify-center gap-2 text-destructive">
                <AlertTriangle className="w-4 h-4" />
                <span className="text-sm font-medium">Real-Time Market - Time Sensitive</span>
              </div>
            ) : (
              <div className="flex items-center justify-center gap-2 text-muted-foreground">
                <Clock className="w-4 h-4" />
                <span className="text-sm">Day-Ahead Market Request</span>
              </div>
            )}
            <p>
              You are about to send a request for <strong>{summaryData.totalEnergy}</strong> at{' '}
              <strong>{summaryData.totalLoad}</strong>.
            </p>
          </AlertDialogDescription>
        </AlertDialogHeader>

        {/* Summary Preview */}
        <div className="my-4 p-4 rounded-lg bg-muted/50 space-y-2">
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">Market</span>
            <Badge variant="outline">{summaryData.market}</Badge>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">Delivery</span>
            <span className="font-medium text-right max-w-[200px]">{summaryData.deliveryPeriod}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">Duration</span>
            <span className="font-medium">{summaryData.duration}</span>
          </div>
          <div className="flex justify-between text-sm border-t border-border pt-2">
            <span className="text-muted-foreground">Est. Cost</span>
            <span className="font-semibold text-primary">
              ₹{new Intl.NumberFormat('en-IN').format(summaryData.estimatedCost)}
            </span>
          </div>
        </div>

        <AlertDialogFooter className="sm:justify-center gap-3">
          <AlertDialogCancel disabled={isSubmitting}>Cancel</AlertDialogCancel>
          <AlertDialogAction
            onClick={onConfirm}
            disabled={isSubmitting}
            className="bg-primary hover:bg-primary/90 text-primary-foreground"
          >
            {isSubmitting ? 'Sending...' : 'Confirm & Send'}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
