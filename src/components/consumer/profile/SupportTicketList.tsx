import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Ticket, ChevronDown, ChevronUp, Clock, CheckCircle2, AlertCircle, Loader2, XCircle } from "lucide-react";
import { getSupportTickets, updateTicketStatus, SupportTicket } from "@/lib/auth";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { format } from "date-fns";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

interface SupportTicketListProps {
  refreshTrigger?: number;
}

const statusConfig: Record<SupportTicket['status'], { label: string; className: string; icon: typeof Clock }> = {
  open: {
    label: "Open",
    className: "bg-blue-500/20 text-blue-400 border-blue-500/30",
    icon: AlertCircle,
  },
  pending: {
    label: "Pending",
    className: "bg-amber-500/20 text-amber-400 border-amber-500/30",
    icon: Clock,
  },
  in_progress: {
    label: "In Progress",
    className: "bg-green-500/20 text-green-400 border-green-500/30",
    icon: Loader2,
  },
  closed: {
    label: "Closed",
    className: "bg-muted text-muted-foreground border-border",
    icon: CheckCircle2,
  },
  cancelled: {
    label: "Cancelled",
    className: "bg-red-500/10 text-red-400 border-red-500/20",
    icon: XCircle,
  },
};

export const SupportTicketList = ({ refreshTrigger }: SupportTicketListProps) => {
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [expandedTickets, setExpandedTickets] = useState<Set<string>>(new Set());

  useEffect(() => {
    setTickets(getSupportTickets());
  }, [refreshTrigger]);

  const toggleExpand = (ticketId: string) => {
    setExpandedTickets((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(ticketId)) {
        newSet.delete(ticketId);
      } else {
        newSet.add(ticketId);
      }
      return newSet;
    });
  };

  const handleCancelTicket = (ticketId: string, ticketNumber: string) => {
    updateTicketStatus(ticketId, 'cancelled');
    setTickets(getSupportTickets());
    toast.success(`Ticket ${ticketNumber} cancelled successfully`);
  };

  if (tickets.length === 0) {
    return (
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <Ticket className="w-4 h-4 text-primary" />
            Your Support Tickets
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground text-center py-4">
            No support tickets yet. Click "Raise a Request" to get started.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base flex items-center gap-2">
          <Ticket className="w-4 h-4 text-primary" />
          Your Support Tickets
          <Badge variant="secondary" className="ml-auto">
            {tickets.length}
          </Badge>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        {tickets.map((ticket) => {
          const status = statusConfig[ticket.status];
          const StatusIcon = status.icon;
          const isExpanded = expandedTickets.has(ticket.id);
          const canCancel = ticket.status !== 'cancelled' && ticket.status !== 'closed';

          return (
            <Collapsible
              key={ticket.id}
              open={isExpanded}
              onOpenChange={() => toggleExpand(ticket.id)}
            >
              <CollapsibleTrigger className="w-full">
                <div className="flex items-center justify-between p-3 rounded-lg border border-border hover:bg-muted/30 transition-colors">
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <div className="text-left min-w-0 flex-1">
                      <p className="text-sm font-medium truncate">{ticket.categoryLabel}</p>
                      <p className="text-xs text-muted-foreground font-mono">
                        {ticket.ticketNumber}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className={status.className}>
                      <StatusIcon className="w-3 h-3 mr-1" />
                      {status.label}
                    </Badge>
                    {isExpanded ? (
                      <ChevronUp className="w-4 h-4 text-muted-foreground" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-muted-foreground" />
                    )}
                  </div>
                </div>
              </CollapsibleTrigger>
              <CollapsibleContent>
                <div className="px-3 py-2 mt-1 rounded-lg bg-muted/30 text-sm space-y-2">
                  {ticket.description && (
                    <p className="text-muted-foreground">{ticket.description}</p>
                  )}
                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <span>Created: {format(new Date(ticket.createdAt), "MMM d, yyyy h:mm a")}</span>
                    <span>Updated: {format(new Date(ticket.updatedAt), "MMM d, yyyy h:mm a")}</span>
                  </div>
                  {canCancel && (
                    <div className="flex justify-end pt-2 border-t border-border/50">
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="text-amber-500 hover:text-amber-600 hover:bg-amber-500/10 gap-1.5"
                          >
                            <XCircle className="w-3.5 h-3.5" />
                            Cancel Ticket
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>Cancel Support Ticket?</AlertDialogTitle>
                            <AlertDialogDescription>
                              Are you sure you want to cancel ticket <span className="font-mono font-medium">{ticket.ticketNumber}</span>? 
                              This action cannot be undone.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Go Back</AlertDialogCancel>
                            <AlertDialogAction
                              onClick={() => handleCancelTicket(ticket.id, ticket.ticketNumber)}
                              className="bg-amber-500 text-white hover:bg-amber-600"
                            >
                              Confirm
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </div>
                  )}
                </div>
              </CollapsibleContent>
            </Collapsible>
          );
        })}
      </CardContent>
    </Card>
  );
};
