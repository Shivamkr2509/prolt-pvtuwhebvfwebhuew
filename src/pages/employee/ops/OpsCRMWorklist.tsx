import { useNavigate } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { getOpsRoleData, getVisibleOpsTickets, isOATATBreached, getDaysInCurrentStageOps, getOARAGStatus, OA_STAGE_TAT_DAYS } from "@/lib/opsRBACData";
import { useOpsTickets } from "@/contexts/OpsTicketContext";
import TATCountdown from "@/components/employee/ops/TATCountdown";
import { ClipboardList, Eye } from "lucide-react";
import { cn } from "@/lib/utils";

const ragBadgeClass = (rag: string) => {
  if (rag === "red") return "bg-destructive/15 text-destructive border-destructive/30";
  if (rag === "amber") return "bg-amber-500/15 text-amber-700 border-amber-500/30";
  return "bg-emerald-500/15 text-emerald-700 border-emerald-500/30";
};

const OpsCRMWorklist = () => {
  const navigate = useNavigate();
  const { opsRole, assignedState, employeeId } = getOpsRoleData();
  const { oaTickets } = useOpsTickets();
  const tickets = getVisibleOpsTickets(oaTickets, opsRole, employeeId, assignedState)
    .filter(t => t.currentStage !== "Active Trading State");

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground font-outfit">
          {opsRole === "ops_crm" ? "My Worklist" : "OA Tickets"}
        </h1>
        <p className="text-sm text-muted-foreground">{tickets.length} active tickets</p>
      </div>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base flex items-center gap-2"><ClipboardList className="w-4 h-4" /> Fulfillment Queue</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="text-xs">ID</TableHead>
                  <TableHead className="text-xs">Customer</TableHead>
                  <TableHead className="text-xs">DISCOM</TableHead>
                  <TableHead className="text-xs">Current Stage</TableHead>
                  <TableHead className="text-xs text-right">Days in Stage</TableHead>
                  <TableHead className="text-xs text-center">TAT Countdown</TableHead>
                  <TableHead className="text-xs text-center">TAT Status</TableHead>
                  <TableHead className="text-xs text-center">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {tickets.map(ticket => {
                  const daysIn = getDaysInCurrentStageOps(ticket);
                  const rag = getOARAGStatus(ticket);
                  const tatDays = OA_STAGE_TAT_DAYS[ticket.currentStage];
                  return (
                    <TableRow key={ticket.id} className="hover:bg-muted/50 cursor-pointer" onClick={() => navigate(`/employee/ops/ticket/${ticket.id}`)}>
                      <TableCell className="text-xs font-mono">{ticket.id}</TableCell>
                      <TableCell className="text-sm font-medium">{ticket.customerName}</TableCell>
                      <TableCell className="text-xs font-mono">{ticket.discom}</TableCell>
                      <TableCell className="text-xs">{ticket.currentStage}</TableCell>
                      <TableCell className={cn("text-sm text-right font-mono", rag === "red" && "text-destructive font-bold")}>{daysIn}d</TableCell>
                      <TableCell className="text-center">
                        <TATCountdown
                          lastStageChangeAt={ticket.lastStageChangeAt}
                          tatDays={tatDays}
                          compact
                        />
                      </TableCell>
                      <TableCell className="text-center">
                        <Badge className={cn("text-[10px]", ragBadgeClass(rag))}>
                          {rag === "red" ? "BREACHED" : rag === "amber" ? "AT RISK" : "ON TRACK"}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-center">
                        <Button variant="ghost" size="sm" className="h-7 text-xs">
                          <Eye className="w-3.5 h-3.5 mr-1" /> View
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })}
                {tickets.length === 0 && (
                  <TableRow><TableCell colSpan={8} className="text-center text-sm text-muted-foreground py-8">No tickets assigned</TableCell></TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default OpsCRMWorklist;
