import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Send, MessageSquare, Clock, User, Play, PauseCircle, CheckCircle } from "lucide-react";
import { Separator } from "@/components/ui/separator";
import { format } from "date-fns";
import { cn } from "@/lib/utils";
import {
  type CustomerSupportTicket,
  SUPPORT_CATEGORY_LABELS,
  SUPPORT_STATUS_LABELS,
} from "@/lib/salesRBACData";

interface SupportTicketDetailDialogProps {
  ticket: CustomerSupportTicket | null;
  open: boolean;
  onClose: () => void;
  onAddRemark?: (ticketId: string, remark: string) => void;
  onStatusChange?: (ticketId: string, newStatus: string, remark?: string) => void;
}

const SupportTicketDetailDialog = ({ ticket, open, onClose, onAddRemark, onStatusChange }: SupportTicketDetailDialogProps) => {
  const [remark, setRemark] = useState("");

  if (!ticket) return null;

  const priorityColors: Record<string, string> = {
    high: "bg-destructive/15 text-destructive",
    medium: "bg-amber-500/15 text-amber-600",
    low: "bg-muted text-muted-foreground",
  };
  const statusColors: Record<string, string> = {
    open: "bg-blue-500/15 text-blue-600",
    in_progress: "bg-amber-500/15 text-amber-600",
    awaiting_customer: "bg-orange-500/15 text-orange-600",
    resolved: "bg-emerald-500/15 text-emerald-600",
    closed: "bg-muted text-muted-foreground",
  };

  const handleSubmitRemark = () => {
    if (!remark.trim() || !onAddRemark) return;
    onAddRemark(ticket.id, remark.trim());
    setRemark("");
  };

  return (
    <Dialog open={open} onOpenChange={() => onClose()}>
      <DialogContent className="max-w-2xl max-h-[85vh] p-0 gap-0 flex flex-col">
        <DialogHeader className="p-5 pb-3 border-b border-border">
          <DialogTitle className="text-base font-semibold flex items-center gap-2">
            Support Ticket — {ticket.customerName}
            <Badge variant="outline" className="text-[10px] font-normal">
              {ticket.ticketNumber}
            </Badge>
          </DialogTitle>
          <div className="flex items-center gap-2 flex-wrap text-xs text-muted-foreground mt-1">
            <Badge className={cn("text-[10px] px-1.5", statusColors[ticket.status])}>
              {SUPPORT_STATUS_LABELS[ticket.status]}
            </Badge>
            <Badge className={cn("text-[10px] px-1.5", priorityColors[ticket.priority])}>
              {ticket.priority}
            </Badge>
            <span>•</span>
            <Badge variant="outline" className="text-[10px]">
              {SUPPORT_CATEGORY_LABELS[ticket.category]}
            </Badge>
            <span>•</span>
            <span>Created {format(new Date(ticket.createdAt), "dd MMM yyyy, h:mm a")}</span>
          </div>
        </DialogHeader>

        <ScrollArea className="flex-1 min-h-0 max-h-[50vh]">
          <div className="p-5 space-y-4">
            {/* Subject & Description */}
            <div>
              <h3 className="text-sm font-semibold text-foreground">{ticket.subject}</h3>
            </div>

            {/* Assignee & Meta */}
            <div className="flex items-center gap-4 text-xs text-muted-foreground p-2.5 rounded-md bg-muted/30 border border-border/40">
              <span className="flex items-center gap-1">
                <User className="w-3 h-3" /> Assignee: <span className="font-medium text-foreground">{ticket.assigneeName}</span>
              </span>
              <span>•</span>
              <span>{ticket.state}, {ticket.region}</span>
              {ticket.resolvedAt && (
                <>
                  <span>•</span>
                  <span className="text-emerald-600">Resolved {format(new Date(ticket.resolvedAt), "dd MMM, h:mm a")}</span>
                </>
              )}
            </div>

            {/* Remarks / Activity Log */}
            <div>
              <h4 className="text-xs font-semibold text-foreground mb-2 flex items-center gap-1.5">
                <MessageSquare className="w-3.5 h-3.5 text-muted-foreground" />
                Activity Log ({ticket.remarks.length} entries)
              </h4>
              {ticket.remarks.length === 0 ? (
                <p className="text-xs text-muted-foreground/60 italic py-3 text-center">No remarks logged yet.</p>
              ) : (
                <div className="space-y-2">
                  {ticket.remarks.map((r, idx) => (
                    <div key={idx} className="flex items-start gap-2 p-2 rounded-md bg-muted/40 border border-border/40">
                      <Clock className="w-3.5 h-3.5 text-muted-foreground shrink-0 mt-0.5" />
                      <p className="text-[11px] text-muted-foreground leading-relaxed flex-1">{r}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </ScrollArea>

        {/* Action Buttons */}
        {onStatusChange && ticket.status !== "resolved" && ticket.status !== "closed" && (
          <div className="border-t border-border px-5 py-3 flex items-center gap-2">
            <span className="text-xs text-muted-foreground mr-auto">Quick Actions:</span>
            {ticket.status === "open" && (
              <Button size="sm" variant="outline" className="h-7 text-xs gap-1.5" onClick={() => onStatusChange(ticket.id, "in_progress", "Started working on ticket")}>
                <Play className="w-3 h-3" /> Start
              </Button>
            )}
            {ticket.status === "in_progress" && (
              <Button size="sm" variant="outline" className="h-7 text-xs gap-1.5" onClick={() => onStatusChange(ticket.id, "awaiting_customer", "Waiting for customer response")}>
                <PauseCircle className="w-3 h-3" /> Await Customer
              </Button>
            )}
            {(ticket.status === "in_progress" || ticket.status === "awaiting_customer") && (
              <Button size="sm" variant="outline" className="h-7 text-xs gap-1.5 bg-emerald-500/10 text-emerald-600 hover:bg-emerald-500/20" onClick={() => onStatusChange(ticket.id, "resolved", "Issue resolved")}>
                <CheckCircle className="w-3 h-3" /> Resolve
              </Button>
            )}
          </div>
        )}

        {/* Add Remark Input */}
        {onAddRemark && ticket.status !== "resolved" && ticket.status !== "closed" && (
          <div className="border-t border-border p-4 flex gap-2 items-end">
            <Textarea
              placeholder="Add a remark or update for this support ticket…"
              value={remark}
              onChange={(e) => setRemark(e.target.value)}
              className="min-h-[60px] max-h-[100px] text-sm resize-none flex-1"
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  handleSubmitRemark();
                }
              }}
            />
            <Button
              size="sm"
              disabled={!remark.trim()}
              onClick={handleSubmitRemark}
              className="h-9 gap-1.5"
            >
              <Send className="w-3.5 h-3.5" /> Add
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default SupportTicketDetailDialog;
