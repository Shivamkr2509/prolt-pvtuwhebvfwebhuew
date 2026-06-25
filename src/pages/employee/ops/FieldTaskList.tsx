import { useNavigate } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { getOpsRoleData, getVisibleFieldTickets, getFieldDaysInStage, getFieldRAGStatus, FIELD_STAGE_TAT_DAYS } from "@/lib/opsRBACData";
import { useOpsTickets } from "@/contexts/OpsTicketContext";
import TATCountdown from "@/components/employee/ops/TATCountdown";
import { Wrench, Eye } from "lucide-react";
import { cn } from "@/lib/utils";

const ragBadgeClass = (rag: string) => {
  if (rag === "red") return "bg-destructive/15 text-destructive border-destructive/30";
  if (rag === "amber") return "bg-amber-500/15 text-amber-700 border-amber-500/30";
  return "bg-emerald-500/15 text-emerald-700 border-emerald-500/30";
};

const FieldTaskList = () => {
  const navigate = useNavigate();
  const { opsRole, assignedState, employeeId } = getOpsRoleData();
  const { fieldTickets: allFieldTickets } = useOpsTickets();
  const tickets = getVisibleFieldTickets(allFieldTickets, opsRole, employeeId, assignedState)
    .filter(t => t.status !== "Completed");

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground font-outfit">
          {opsRole === "field_maintenance" ? "My Tasks" : "Field Tickets"}
        </h1>
        <p className="text-sm text-muted-foreground">{tickets.length} active field tasks</p>
      </div>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base flex items-center gap-2"><Wrench className="w-4 h-4" /> Active Field Tasks</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="text-xs">ID</TableHead>
                  <TableHead className="text-xs">Customer</TableHead>
                  <TableHead className="text-xs">Address</TableHead>
                  <TableHead className="text-xs">Task Type</TableHead>
                  <TableHead className="text-xs">Stage</TableHead>
                  <TableHead className="text-xs text-right">Days</TableHead>
                  <TableHead className="text-xs text-center">TAT Countdown</TableHead>
                  <TableHead className="text-xs text-center">Status</TableHead>
                  <TableHead className="text-xs text-center">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {tickets.map(ticket => {
                  const daysIn = getFieldDaysInStage(ticket);
                  const rag = getFieldRAGStatus(ticket);
                  const tatDays = FIELD_STAGE_TAT_DAYS[ticket.currentStage];
                  return (
                    <TableRow key={ticket.id} className="hover:bg-muted/50 cursor-pointer" onClick={() => navigate(`/employee/ops/field-task/${ticket.id}`)}>
                      <TableCell className="text-xs font-mono">{ticket.id}</TableCell>
                      <TableCell className="text-sm font-medium">{ticket.customerName}</TableCell>
                      <TableCell className="text-xs text-muted-foreground max-w-[200px] truncate">{ticket.address}</TableCell>
                      <TableCell className="text-xs">
                        <Badge variant="outline" className="text-[10px]">{ticket.taskType}</Badge>
                      </TableCell>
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
                          {rag === "red" ? "OVERDUE" : rag === "amber" ? "AT RISK" : "ON TRACK"}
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
                  <TableRow><TableCell colSpan={9} className="text-center text-sm text-muted-foreground py-8">No active tasks</TableCell></TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default FieldTaskList;
