import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { getOpsRoleData, OPS_MOCK_EMPLOYEES, MOCK_TRADE_RECORDS, getVisibleOpsTickets, isOATATBreached, getDaysInCurrentStageOps, getOARAGStatus, OA_STAGE_TAT_DAYS, type OpsTicket } from "@/lib/opsRBACData";
import { useOpsTickets } from "@/contexts/OpsTicketContext";
import TATCountdown from "@/components/employee/ops/TATCountdown";
import ReallocationModal from "@/components/employee/ops/ReallocationModal";
import { Zap, DollarSign, Users, AlertTriangle, UserCog, Eye } from "lucide-react";
import { ResponsiveContainer, AreaChart, Area } from "recharts";
import { toast } from "sonner";
import { useNavigate } from "react-router-dom";
import { cn } from "@/lib/utils";

const ragBadgeClass = (rag: string) => {
  if (rag === "red") return "bg-destructive/15 text-destructive border-destructive/30";
  if (rag === "amber") return "bg-amber-500/15 text-amber-700 border-amber-500/30";
  return "bg-emerald-500/15 text-emerald-700 border-emerald-500/30";
};

const PTPDashboard = () => {
  const navigate = useNavigate();
  const { opsRole, assignedState, employeeId } = getOpsRoleData();
  const { oaTickets, reassignOATicket } = useOpsTickets();
  const tickets = getVisibleOpsTickets(oaTickets, opsRole, employeeId, assignedState);
  const trades = MOCK_TRADE_RECORDS.filter(t => t.state === assignedState);

  const [reallocTicket, setReallocTicket] = useState<OpsTicket | null>(null);

  const stateActiveMW = tickets.reduce((s, t) => s + t.sanctionedLoadMW, 0);
  const stateSavings = trades.filter(t => t.status === "Executed").reduce((s, t) => s + t.savingsLakhs, 0);
  const breachedCount = tickets.filter(isOATATBreached).length;

  const sparkData = Array.from({ length: 7 }, (_, i) => ({ d: i, v: Math.floor(40 + Math.random() * 40) }));

  // Team progress table
  const opsCRMs = OPS_MOCK_EMPLOYEES.filter(e => e.opsRole === "ops_crm" && e.assignedState === assignedState);
  const crmData = opsCRMs.map(crm => {
    const crmTickets = tickets.filter(t => t.assigneeId === crm.id);
    const overdueTATs = crmTickets.filter(isOATATBreached).length;
    const rcaNeeded = crmTickets.filter(t => isOATATBreached(t) && !t.rcaNote).length;
    return { ...crm, customers: crmTickets.length, overdueTATs, rcaNeeded };
  });

  // Breached tickets for reallocation
  const breachedTickets = tickets.filter(t => t.currentStage !== "Active Trading State");

  const handleReallocate = (targetCrmId: string, reason: string, note: string) => {
    if (!reallocTicket) return;
    const success = reassignOATicket(reallocTicket.id, targetCrmId, employeeId, reason, note);
    if (success) {
      const targetCrm = OPS_MOCK_EMPLOYEES.find(e => e.id === targetCrmId);
      toast.success(`Ticket ${reallocTicket.id} reassigned to ${targetCrm?.name}. Action logged.`);
    } else {
      toast.error("Failed to reassign ticket.");
    }
    setReallocTicket(null);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground font-outfit">State Operations — {assignedState || "N/A"}</h1>
        <p className="text-sm text-muted-foreground">PTP State Cockpit</p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="border-border/60">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground uppercase tracking-wider">State Active Load</p>
                <p className="text-2xl font-bold font-mono text-foreground">{stateActiveMW} MW</p>
              </div>
              <div className="flex flex-col items-end gap-1">
                <Zap className="w-5 h-5 text-amber-500" />
                <div className="w-16 h-6">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={sparkData}>
                      <Area type="monotone" dataKey="v" stroke="hsl(var(--secondary))" fill="hsl(var(--secondary) / 0.15)" strokeWidth={1.5} />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-border/60">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground uppercase tracking-wider">State Savings</p>
                <p className="text-2xl font-bold font-mono text-foreground">₹{stateSavings.toFixed(1)}L</p>
              </div>
              <DollarSign className="w-5 h-5 text-emerald-500" />
            </div>
          </CardContent>
        </Card>

        <Card className={`border-border/60 ${breachedCount > 0 ? "border-destructive/50 bg-destructive/5" : ""}`}>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground uppercase tracking-wider">TAT Breaches</p>
                <p className={`text-2xl font-bold font-mono ${breachedCount > 0 ? "text-destructive" : "text-foreground"}`}>{breachedCount}</p>
              </div>
              <AlertTriangle className={`w-5 h-5 ${breachedCount > 0 ? "text-destructive" : "text-muted-foreground"}`} />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Team Progress Table */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base flex items-center gap-2"><Users className="w-4 h-4" /> Ops CRM Team Progress</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="text-xs">Ops CRM</TableHead>
                <TableHead className="text-xs text-right">Customers</TableHead>
                <TableHead className="text-xs text-right">Overdue TATs</TableHead>
                <TableHead className="text-xs text-right">RCA Needed</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {crmData.map(crm => (
                <TableRow key={crm.id} className="hover:bg-muted/50">
                  <TableCell className="text-sm font-medium">{crm.name}</TableCell>
                  <TableCell className="text-sm text-right font-mono">{crm.customers}</TableCell>
                  <TableCell className="text-right">
                    {crm.overdueTATs > 0 ? (
                      <Badge variant="destructive" className="text-[10px]">{crm.overdueTATs}</Badge>
                    ) : (
                      <span className="text-emerald-600 font-mono text-sm">0</span>
                    )}
                  </TableCell>
                  <TableCell className="text-right">
                    {crm.rcaNeeded > 0 ? (
                      <Badge className="text-[10px] bg-amber-500/15 text-amber-700 border-amber-500/30">{crm.rcaNeeded}</Badge>
                    ) : (
                      <span className="text-emerald-600 font-mono text-sm">0</span>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Ticket Reallocation Panel */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base flex items-center gap-2"><UserCog className="w-4 h-4" /> Ticket Management & Reallocation</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="text-xs">ID</TableHead>
                  <TableHead className="text-xs">Customer</TableHead>
                  <TableHead className="text-xs">Assigned CRM</TableHead>
                  <TableHead className="text-xs">Stage</TableHead>
                  <TableHead className="text-xs text-center">TAT Countdown</TableHead>
                  <TableHead className="text-xs text-center">Status</TableHead>
                  <TableHead className="text-xs text-center">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {breachedTickets.map(ticket => {
                  const rag = getOARAGStatus(ticket);
                  const tatDays = OA_STAGE_TAT_DAYS[ticket.currentStage];
                  return (
                    <TableRow key={ticket.id} className="hover:bg-muted/50">
                      <TableCell className="text-xs font-mono">{ticket.id}</TableCell>
                      <TableCell className="text-sm font-medium">{ticket.customerName}</TableCell>
                      <TableCell className="text-xs">{ticket.assigneeName}</TableCell>
                      <TableCell className="text-xs">{ticket.currentStage}</TableCell>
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
                        <div className="flex items-center justify-center gap-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-7 text-xs"
                            onClick={() => navigate(`/employee/ops/ticket/${ticket.id}`)}
                          >
                            <Eye className="w-3.5 h-3.5 mr-1" /> View
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            className="h-7 text-xs border-amber-500/30 text-amber-700 hover:bg-amber-500/10"
                            onClick={() => setReallocTicket(ticket)}
                          >
                            <UserCog className="w-3.5 h-3.5 mr-1" /> Reallocate
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
                {breachedTickets.length === 0 && (
                  <TableRow><TableCell colSpan={7} className="text-center text-sm text-muted-foreground py-8">No active tickets</TableCell></TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* Reallocation Modal */}
      {reallocTicket && (
        <ReallocationModal
          open={!!reallocTicket}
          onClose={() => setReallocTicket(null)}
          onSubmit={handleReallocate}
          ticketId={reallocTicket.id}
          customerName={reallocTicket.customerName}
          currentAssigneeId={reallocTicket.assigneeId}
          state={reallocTicket.state}
          targetRole="ops_crm"
        />
      )}
    </div>
  );
};

export default PTPDashboard;
