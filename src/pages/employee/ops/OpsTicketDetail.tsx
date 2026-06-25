import { useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  OPS_MOCK_EMPLOYEES, getDaysInCurrentStageOps, isOATATBreached, getOARAGStatus,
  OA_STAGES, OA_STAGE_TAT_DAYS, OPS_TAT_BREACH_REASONS, OPS_REASSIGNMENT_REASONS,
  getFieldDaysInStage, isFieldTATBreached, getOpsRoleData,
  type OAStage,
} from "@/lib/opsRBACData";
import { useOpsTickets } from "@/contexts/OpsTicketContext";
import OAStagesStepper from "@/components/employee/ops/OAStagesStepper";
import FieldStageStepper from "@/components/employee/ops/FieldStageStepper";
import MandatoryCommentModal from "@/components/employee/ops/MandatoryCommentModal";
import ReallocationModal from "@/components/employee/ops/ReallocationModal";
import TATCountdown from "@/components/employee/ops/TATCountdown";
import { ArrowLeft, AlertTriangle, ChevronRight, Wrench, MapPin, User, Clock, FileText, RefreshCw } from "lucide-react";
import { toast } from "sonner";

const OpsTicketDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { opsRole, employeeId } = getOpsRoleData();
  const { oaTickets, fieldTickets, advanceOAStage, reassignOATicket, dispatchFieldTeam, reassignFieldTicket } = useOpsTickets();

  const ticket = oaTickets.find(t => t.id === id);
  const fieldTicket = ticket?.fieldTicketId ? fieldTickets.find(f => f.id === ticket.fieldTicketId) : null;

  const [showAdvanceModal, setShowAdvanceModal] = useState(false);
  const [showReallocateModal, setShowReallocateModal] = useState(false);
  const [showDispatchModal, setShowDispatchModal] = useState(false);
  const [showFieldReassignModal, setShowFieldReassignModal] = useState(false);

  if (!ticket) {
    return (
      <div className="flex flex-col items-center justify-center h-64 gap-4">
        <p className="text-muted-foreground">Ticket not found</p>
        <Button variant="outline" onClick={() => navigate(-1)}><ArrowLeft className="w-4 h-4 mr-2" /> Go Back</Button>
      </div>
    );
  }

  const daysIn = getDaysInCurrentStageOps(ticket);
  const breached = isOATATBreached(ticket);
  const currentIdx = OA_STAGES.indexOf(ticket.currentStage);
  const canAdvance = currentIdx < OA_STAGES.length - 1;
  const canDispatchField = (ticket.currentStage === "NOC Application Filed" || ticket.currentStage === "Awaiting Utility Approval") && !ticket.fieldTicketId;

  // Reassignment rules:
  // Ops Head can reassign PTP (State Head)
  // PTP can reassign Ops CRM
  // Ops CRM can reassign Field Person
  // Nobody can self-reassign at same level
  const canReallocate = opsRole === "ptp_state_head" || opsRole === "ops_head" || opsRole === "ops_crm";

  // Ops CRM can reassign the field ticket linked to this OA ticket
  const canReassignFieldTicket = opsRole === "ops_crm" && fieldTicket && fieldTicket.currentStage !== "Closed";

  const handleAdvance = (note: string, reason?: string) => {
    const success = advanceOAStage(ticket.id, employeeId, note, reason);
    if (success) {
      toast.success(`Ticket advanced to "${OA_STAGES[currentIdx + 1]}". Action logged.`);
    } else {
      toast.error("Failed to advance ticket.");
    }
    setShowAdvanceModal(false);
  };

  const handleReallocate = (targetId: string, reason: string, note: string) => {
    const success = reassignOATicket(ticket.id, targetId, employeeId, reason, note);
    if (success) {
      const target = OPS_MOCK_EMPLOYEES.find(e => e.id === targetId);
      toast.success(`Ticket reassigned to ${target?.name}. Action logged.`);
    } else {
      toast.error("Failed to reassign ticket.");
    }
    setShowReallocateModal(false);
  };

  const handleDispatch = (targetId: string, reason: string, note: string) => {
    const success = dispatchFieldTeam(ticket.id, targetId, employeeId, reason, note);
    if (success) {
      const target = OPS_MOCK_EMPLOYEES.find(e => e.id === targetId);
      toast.success(`Field ticket created. Assigned to ${target?.name}. Action logged.`);
    } else {
      toast.error("Failed to dispatch field team.");
    }
    setShowDispatchModal(false);
  };

  const handleFieldReassign = (targetId: string, reason: string, note: string) => {
    if (!fieldTicket) return;
    const success = reassignFieldTicket(fieldTicket.id, targetId, employeeId, reason, note);
    if (success) {
      const target = OPS_MOCK_EMPLOYEES.find(e => e.id === targetId);
      toast.success(`Field task reassigned to ${target?.name}. Action logged.`);
    } else {
      toast.error("Failed to reassign field task.");
    }
    setShowFieldReassignModal(false);
  };

  // Determine reassignment target role based on current user's role
  const getReallocationTargetRole = () => {
    if (opsRole === "ops_head") return "ptp_state_head" as const;
    if (opsRole === "ptp_state_head") return "ops_crm" as const;
    if (opsRole === "ops_crm") return "field_maintenance" as const;
    return "ops_crm" as const;
  };

  const targetRole = getReallocationTargetRole();
  const currentAssigneeId = targetRole === "ptp_state_head" ? ticket.ptpId : ticket.assigneeId;

  // For Ops CRM: show reassign for subordinate role (field) only, not same-level OA reassignment
  const canReallocateOA = opsRole === "ptp_state_head" || opsRole === "ops_head";
  const oaTargetRole = opsRole === "ops_head" ? "ptp_state_head" as const : "ops_crm" as const;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" onClick={() => navigate(-1)}><ArrowLeft className="w-5 h-5" /></Button>
        <div className="flex-1">
          <div className="flex items-center gap-3">
            <h1 className="text-xl font-bold text-foreground">{ticket.customerName}</h1>
            <Badge variant="outline" className="text-xs font-mono">{ticket.id}</Badge>
            {breached && <Badge variant="destructive" className="text-[10px] animate-pulse">TAT BREACHED</Badge>}
          </div>
          <p className="text-sm text-muted-foreground">{ticket.discom} • {ticket.state} • {ticket.sanctionedLoadMW} MW</p>
        </div>
      </div>

      {/* TAT Breach Banner */}
      {breached && (
        <div className="bg-destructive/10 border border-destructive/30 rounded-lg p-4 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-destructive shrink-0 mt-0.5" />
          <div className="flex-1">
            <p className="text-sm font-semibold text-destructive">TAT Breached — {daysIn} days in "{ticket.currentStage}"</p>
            <p className="text-xs text-muted-foreground mt-1">
              {ticket.tatBreachReason ? `Reason: ${ticket.tatBreachReason}` : "RCA note required before advancing this ticket."}
            </p>
          </div>
          <TATCountdown lastStageChangeAt={ticket.lastStageChangeAt} tatDays={OA_STAGE_TAT_DAYS[ticket.currentStage]} />
        </div>
      )}

      {/* TAT Countdown (non-breached) */}
      {!breached && OA_STAGE_TAT_DAYS[ticket.currentStage] > 0 && (
        <TATCountdown lastStageChangeAt={ticket.lastStageChangeAt} tatDays={OA_STAGE_TAT_DAYS[ticket.currentStage]} />
      )}

      {/* OA Stages Stepper */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">OA Application Journey</CardTitle>
        </CardHeader>
        <CardContent>
          <OAStagesStepper currentStage={ticket.currentStage} daysInCurrentStage={daysIn} isBreached={breached} />
        </CardContent>
      </Card>

      {/* Actions */}
      <div className="flex flex-wrap gap-3">
        {canAdvance && (
          <Button onClick={() => setShowAdvanceModal(true)} className="bg-secondary hover:bg-secondary/90 text-secondary-foreground text-sm">
            <ChevronRight className="w-4 h-4 mr-1" /> Advance to {OA_STAGES[currentIdx + 1]}
          </Button>
        )}
        {canReallocateOA && (
          <Button variant="outline" onClick={() => setShowReallocateModal(true)} className="text-sm">
            <RefreshCw className="w-4 h-4 mr-1" /> Reassign {oaTargetRole === "ptp_state_head" ? "Power Trading Person" : "Ops CRM"}
          </Button>
        )}
        {canDispatchField && (
          <Button variant="outline" onClick={() => setShowDispatchModal(true)} className="text-sm">
            <Wrench className="w-4 h-4 mr-1" /> Dispatch Field Team
          </Button>
        )}
        {canReassignFieldTicket && (
          <Button variant="outline" onClick={() => setShowFieldReassignModal(true)} className="text-sm">
            <RefreshCw className="w-4 h-4 mr-1" /> Reassign Field Person
          </Button>
        )}
      </div>

      {/* Details Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2"><FileText className="w-4 h-4" /> Ticket Details</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <DetailRow label="Assigned Ops CRM" value={ticket.assigneeName} />
            <DetailRow label="Power Trading Person (PTP)" value={ticket.ptpName} />
            <DetailRow label="Created" value={new Date(ticket.createdDate).toLocaleDateString("en-IN")} />
            <DetailRow label="Days in Stage" value={`${daysIn} days`} />
            {ticket.installationVoltage && <DetailRow label="Installation Voltage" value={ticket.installationVoltage} />}
            {ticket.meterPhase && <DetailRow label="Meter Phase" value={ticket.meterPhase} />}
            {ticket.meterNumber && <DetailRow label="Meter Number" value={ticket.meterNumber} />}
            {ticket.consumerNumber && <DetailRow label="Consumer Number" value={ticket.consumerNumber} />}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2"><Wrench className="w-4 h-4" /> Field Maintenance</CardTitle>
          </CardHeader>
          <CardContent>
            {fieldTicket ? (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <Badge variant="outline" className="text-xs font-mono">{fieldTicket.id}</Badge>
                  <Badge className={`text-[10px] ${fieldTicket.status === "Completed" ? "bg-emerald-500/15 text-emerald-700" : "bg-amber-500/15 text-amber-700"}`}>{fieldTicket.status}</Badge>
                </div>
                <FieldStageStepper currentStage={fieldTicket.currentStage} daysInCurrentStage={getFieldDaysInStage(fieldTicket)} isBreached={isFieldTATBreached(fieldTicket)} />
                <DetailRow label="Assigned" value={fieldTicket.assigneeName} />
                <DetailRow label="Task Type" value={fieldTicket.taskType} />
                {fieldTicket.address && (
                  <div className="flex items-start gap-2 text-sm">
                    <MapPin className="w-4 h-4 text-muted-foreground shrink-0 mt-0.5" />
                    <span className="text-muted-foreground">{fieldTicket.address}</span>
                  </div>
                )}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground py-4 text-center">No field ticket linked</p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Reassignment History */}
      {ticket.reassignmentHistory.length > 0 && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2"><RefreshCw className="w-4 h-4" /> Reassignment History</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {ticket.reassignmentHistory.map((r, i) => (
                <div key={i} className="border-l-2 border-amber-500/40 pl-4 py-2">
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <RefreshCw className="w-3 h-3" />
                    <span className="font-medium">By {r.changedBy}</span>
                    <span>•</span>
                    <span>{new Date(r.timestamp).toLocaleString("en-IN")}</span>
                  </div>
                  <p className="text-sm text-foreground mt-1">
                    {r.fromCrmName} → {r.toCrmName}
                  </p>
                  <p className="text-[10px] text-muted-foreground mt-1">Reason: {r.reason}</p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Action Notes Timeline */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base flex items-center gap-2"><Clock className="w-4 h-4" /> Action History</CardTitle>
        </CardHeader>
        <CardContent>
          {ticket.actionNotes.length > 0 ? (
            <div className="space-y-3">
              {[...ticket.actionNotes].reverse().map(note => (
                <div key={note.id} className={`border-l-2 pl-4 py-2 ${note.isRCA ? "border-destructive/40" : "border-secondary/40"}`}>
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <User className="w-3 h-3" />
                    <span className="font-medium">{note.employeeName}</span>
                    {note.isRCA && <Badge variant="destructive" className="text-[8px] px-1 py-0">RCA</Badge>}
                    <span>•</span>
                    <span>{new Date(note.timestamp).toLocaleString("en-IN")}</span>
                  </div>
                  <p className="text-sm text-foreground mt-1">{note.note}</p>
                  {note.fromStage !== note.toStage && (
                    <p className="text-[10px] text-muted-foreground mt-1">{note.fromStage} → {note.toStage}</p>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground text-center py-4">No action notes yet</p>
          )}
        </CardContent>
      </Card>

      {/* Modals */}
      <MandatoryCommentModal
        open={showAdvanceModal}
        onClose={() => setShowAdvanceModal(false)}
        onSubmit={handleAdvance}
        title={`Advance to "${OA_STAGES[Math.min(currentIdx + 1, OA_STAGES.length - 1)]}"`}
        description="Provide context for this stage transition."
        showReasonDropdown={breached}
        reasons={OPS_TAT_BREACH_REASONS}
        reasonLabel="Delay Reason"
        isRCA={breached}
      />

      {canReallocateOA && (
        <ReallocationModal
          open={showReallocateModal}
          onClose={() => setShowReallocateModal(false)}
          onSubmit={handleReallocate}
          ticketId={ticket.id}
          customerName={ticket.customerName}
          currentAssigneeId={currentAssigneeId}
          state={ticket.state}
          targetRole={oaTargetRole}
        />
      )}

      <ReallocationModal
        open={showDispatchModal}
        onClose={() => setShowDispatchModal(false)}
        onSubmit={handleDispatch}
        ticketId={ticket.id}
        customerName={ticket.customerName}
        currentAssigneeId=""
        state={ticket.state}
        targetRole="field_maintenance"
      />

      {canReassignFieldTicket && fieldTicket && (
        <ReallocationModal
          open={showFieldReassignModal}
          onClose={() => setShowFieldReassignModal(false)}
          onSubmit={handleFieldReassign}
          ticketId={fieldTicket.id}
          customerName={ticket.customerName}
          currentAssigneeId={fieldTicket.assigneeId}
          state={ticket.state}
          targetRole="field_maintenance"
        />
      )}
    </div>
  );
};

const DetailRow = ({ label, value }: { label: string; value: string }) => (
  <div className="flex items-center justify-between text-sm">
    <span className="text-muted-foreground">{label}</span>
    <span className="font-medium text-foreground font-mono">{value}</span>
  </div>
);

export default OpsTicketDetail;
