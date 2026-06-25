import { useEffect, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Gauge, Clock, CheckCircle2, MapPin, Wrench, Sparkles, Copy, ExternalLink } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { format } from "date-fns";

interface MeterRequestTicket {
  id: string;
  ticket_number: string;
  status: string;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

interface MeterRequestTrackerProps {
  profileId: string;
}

const STATUS_STEPS = [
  { id: "pending", label: "Pending", icon: Clock, description: "Request received" },
  { id: "in_review", label: "In Review", icon: Sparkles, description: "Sales team reviewing" },
  { id: "site_visit_scheduled", label: "Site Visit", icon: MapPin, description: "Visit scheduled" },
  { id: "installation", label: "Installation", icon: Wrench, description: "Meter being installed" },
  { id: "complete", label: "Complete", icon: CheckCircle2, description: "Meter activated" },
];

const getStatusIndex = (status: string): number => {
  const index = STATUS_STEPS.findIndex((s) => s.id === status);
  return index === -1 ? 0 : index;
};

const getProgressPercentage = (status: string): number => {
  const index = getStatusIndex(status);
  return ((index + 1) / STATUS_STEPS.length) * 100;
};

const getStatusBadgeVariant = (status: string) => {
  switch (status) {
    case "pending":
      return "secondary";
    case "in_review":
      return "outline";
    case "site_visit_scheduled":
      return "default";
    case "installation":
      return "default";
    case "complete":
      return "default";
    default:
      return "secondary";
  }
};

export const MeterRequestTracker = ({ profileId }: MeterRequestTrackerProps) => {
  const [ticket, setTicket] = useState<MeterRequestTicket | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchTicket = async () => {
      if (profileId === "demo") {
        // Demo mode - show mock data
        setTicket({
          id: "demo-ticket",
          ticket_number: "PROLT-MR-DEMO123",
          status: "in_review",
          notes: "Demo ticket for testing",
          created_at: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
          updated_at: new Date().toISOString(),
        });
        setIsLoading(false);
        return;
      }

      try {
        const { data, error } = await supabase
          .from("meter_request_tickets")
          .select("*")
          .eq("profile_id", profileId)
          .order("created_at", { ascending: false })
          .limit(1)
          .maybeSingle();

        if (error) throw error;
        setTicket(data);
      } catch (e) {
        console.error("Error fetching ticket:", e);
      } finally {
        setIsLoading(false);
      }
    };

    fetchTicket();
  }, [profileId]);

  const copyTicketId = () => {
    if (ticket?.ticket_number) {
      navigator.clipboard.writeText(ticket.ticket_number);
      toast.success("Ticket ID copied to clipboard");
    }
  };

  if (isLoading) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="animate-pulse space-y-4">
            <div className="h-4 bg-muted rounded w-3/4" />
            <div className="h-8 bg-muted rounded" />
            <div className="h-4 bg-muted rounded w-1/2" />
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!ticket) {
    return (
      <Card className="border-dashed">
        <CardContent className="p-6 text-center">
          <Gauge className="w-10 h-10 mx-auto text-muted-foreground mb-3" />
          <p className="text-sm text-muted-foreground">
            No meter installation request found
          </p>
          <p className="text-xs text-muted-foreground mt-1">
            Request a Prolt meter during onboarding
          </p>
        </CardContent>
      </Card>
    );
  }

  const currentStepIndex = getStatusIndex(ticket.status);
  const progressPercentage = getProgressPercentage(ticket.status);

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2 text-base">
            <Gauge className="w-4 h-4" />
            Meter Installation Request
          </CardTitle>
          <Badge variant={getStatusBadgeVariant(ticket.status)} className="capitalize">
            {ticket.status.replace(/_/g, " ")}
          </Badge>
        </div>
        <CardDescription className="text-xs">
          Track your Prolt meter installation progress
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Ticket ID */}
        <div className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
          <div>
            <p className="text-xs text-muted-foreground">Ticket ID</p>
            <p className="font-mono font-semibold text-sm">{ticket.ticket_number}</p>
          </div>
          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={copyTicketId}>
            <Copy className="w-4 h-4" />
          </Button>
        </div>

        {/* Progress Bar */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="text-muted-foreground">Progress</span>
            <span className="font-medium">
              {currentStepIndex + 1}/{STATUS_STEPS.length}
            </span>
          </div>
          <Progress value={progressPercentage} className="h-2" />
        </div>

        {/* Status Timeline */}
        <div className="space-y-1">
          {STATUS_STEPS.map((step, index) => {
            const isCompleted = index <= currentStepIndex;
            const isCurrent = index === currentStepIndex;
            const StepIcon = step.icon;

            return (
              <div
                key={step.id}
                className={cn(
                  "flex items-center gap-3 p-2 rounded-lg transition-colors",
                  isCurrent && "bg-primary/10 border border-primary/20",
                  isCompleted && !isCurrent && "opacity-70"
                )}
              >
                <div
                  className={cn(
                    "w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0",
                    isCompleted ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"
                  )}
                >
                  {isCompleted ? (
                    <CheckCircle2 className="w-3.5 h-3.5" />
                  ) : (
                    <StepIcon className="w-3.5 h-3.5" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p
                    className={cn(
                      "text-sm font-medium",
                      !isCompleted && "text-muted-foreground"
                    )}
                  >
                    {step.label}
                  </p>
                  <p className="text-xs text-muted-foreground">{step.description}</p>
                </div>
                {isCurrent && (
                  <Badge variant="secondary" className="text-xs">
                    Current
                  </Badge>
                )}
              </div>
            );
          })}
        </div>

        {/* Request Date */}
        <div className="text-xs text-muted-foreground border-t pt-3">
          <p>
            Requested on: {format(new Date(ticket.created_at), "MMM dd, yyyy 'at' h:mm a")}
          </p>
        </div>

        {/* Help Text */}
        <div className="text-xs text-muted-foreground bg-muted/30 p-3 rounded-lg">
          <p className="font-medium mb-1">Need help?</p>
          <p>Share your Ticket ID with our sales team for quick support.</p>
        </div>
      </CardContent>
    </Card>
  );
};

export default MeterRequestTracker;
