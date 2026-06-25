import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { AlertTriangle, Users, Clock, TrendingUp } from "lucide-react";
import { cn } from "@/lib/utils";
import { MOCK_EMPLOYEES, loadTickets, getDaysInCurrentStage, type SalesEmployee } from "@/lib/salesRBACData";

interface Props {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  targetEmployeeId: string;
  ticketId: string;
  customerName: string;
  onConfirm: () => void;
}

const ReassignConfirmationModal = ({ open, onOpenChange, targetEmployeeId, ticketId, customerName, onConfirm }: Props) => {
  const employee = MOCK_EMPLOYEES.find(e => e.id === targetEmployeeId);
  if (!employee) return null;

  const tickets = loadTickets();
  const empTickets = tickets.filter(t => t.assigneeId === targetEmployeeId && t.currentStage !== "Active");
  const activeCount = empTickets.length;
  const avgTAT = activeCount > 0
    ? Math.round(empTickets.reduce((s, t) => s + getDaysInCurrentStage(t), 0) / activeCount)
    : 0;

  const performanceLevel = activeCount > 8 ? "high" : activeCount > 4 ? "medium" : "low";
  const perfColor = performanceLevel === "high" ? "text-destructive" : performanceLevel === "medium" ? "text-amber-500" : "text-emerald-500";
  const perfBg = performanceLevel === "high" ? "bg-destructive/10" : performanceLevel === "medium" ? "bg-amber-500/10" : "bg-emerald-500/10";
  const perfLabel = performanceLevel === "high" ? "Heavy Load" : performanceLevel === "medium" ? "Moderate" : "Available";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle className="text-sm flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-500" /> Confirm Reassignment
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-3">
          <p className="text-xs text-muted-foreground">
            You are about to assign <span className="font-semibold text-foreground">"{customerName}"</span> to{" "}
            <span className="font-semibold text-foreground">{employee.name}</span>.
          </p>

          <div className="grid grid-cols-3 gap-2">
            <div className="p-2 rounded-md bg-muted/50 text-center">
              <Users className="w-3.5 h-3.5 mx-auto text-muted-foreground mb-0.5" />
              <div className="text-lg font-bold">{activeCount}</div>
              <div className="text-[10px] text-muted-foreground">Active Customers</div>
            </div>
            <div className="p-2 rounded-md bg-muted/50 text-center">
              <Clock className="w-3.5 h-3.5 mx-auto text-muted-foreground mb-0.5" />
              <div className="text-lg font-bold">{avgTAT}d</div>
              <div className="text-[10px] text-muted-foreground">Avg TAT</div>
            </div>
            <div className={cn("p-2 rounded-md text-center", perfBg)}>
              <TrendingUp className={cn("w-3.5 h-3.5 mx-auto mb-0.5", perfColor)} />
              <div className={cn("text-sm font-bold", perfColor)}>{perfLabel}</div>
              <div className="text-[10px] text-muted-foreground">Load Status</div>
            </div>
          </div>

          {activeCount > 6 && (
            <div className="flex items-start gap-2 p-2 rounded-md bg-amber-500/10 text-xs text-amber-700 dark:text-amber-400">
              <AlertTriangle className="w-3.5 h-3.5 mt-0.5 shrink-0" />
              <span>This CRM already has {activeCount} active customers. Consider workload before proceeding.</span>
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="ghost" size="sm" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button size="sm" onClick={() => { onConfirm(); onOpenChange(false); }}>Proceed with Assignment</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default ReassignConfirmationModal;
