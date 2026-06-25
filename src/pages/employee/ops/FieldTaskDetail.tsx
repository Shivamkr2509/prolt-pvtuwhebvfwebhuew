import { useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  getFieldDaysInStage, isFieldTATBreached, getFieldRAGStatus, FIELD_STAGES,
  getOpsRoleData, OPS_MOCK_EMPLOYEES, OPS_REASSIGNMENT_REASONS,
} from "@/lib/opsRBACData";
import { useOpsTickets } from "@/contexts/OpsTicketContext";
import FieldStageStepper from "@/components/employee/ops/FieldStageStepper";
import MandatoryCommentModal from "@/components/employee/ops/MandatoryCommentModal";
import ReallocationModal from "@/components/employee/ops/ReallocationModal";
import { ArrowLeft, MapPin, Wrench, Zap, ChevronRight, Camera, User, Clock, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const FieldTaskDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { opsRole, employeeId } = getOpsRoleData();
  const { fieldTickets, advanceFieldStage, reassignFieldTicket } = useOpsTickets();

  const ticket = fieldTickets.find(t => t.id === id);
  const [showAdvanceModal, setShowAdvanceModal] = useState(false);
  const [showReallocateModal, setShowReallocateModal] = useState(false);

  if (!ticket) {
    return (
      <div className="flex flex-col items-center justify-center h-64 gap-4">
        <p className="text-muted-foreground">Field task not found</p>
        <Button variant="outline" onClick={() => navigate(-1)}><ArrowLeft className="w-4 h-4 mr-2" /> Go Back</Button>
      </div>
    );
  }

  const daysIn = getFieldDaysInStage(ticket);
  const breached = isFieldTATBreached(ticket);
  const currentIdx = FIELD_STAGES.indexOf(ticket.currentStage);
  const canAdvance = ticket.currentStage !== "Closed";

  // Reassignment: Only Ops CRM (who dispatched) can reassign field person
  const canReallocate = opsRole === "ops_crm" || opsRole === "ptp_state_head" || opsRole === "ops_head";

  const handleAdvance = (note: string) => {
    const success = advanceFieldStage(ticket.id, employeeId, note);
    if (success) {
      const nextStage = FIELD_STAGES[Math.min(currentIdx + 1, FIELD_STAGES.length - 1)];
      toast.success(`Task advanced to "${nextStage}". Action logged.`);
    } else {
      toast.error("Failed to advance task.");
    }
    setShowAdvanceModal(false);
  };

  const handleReallocate = (targetId: string, reason: string, note: string) => {
    const success = reassignFieldTicket(ticket.id, targetId, employeeId, reason, note);
    if (success) {
      const target = OPS_MOCK_EMPLOYEES.find(e => e.id === targetId);
      toast.success(`Field task reassigned to ${target?.name}. Action logged.`);
    } else {
      toast.error("Failed to reassign field task.");
    }
    setShowReallocateModal(false);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" onClick={() => navigate(-1)}><ArrowLeft className="w-5 h-5" /></Button>
        <div className="flex-1">
          <div className="flex items-center gap-3">
            <h1 className="text-xl font-bold text-foreground">{ticket.customerName}</h1>
            <Badge variant="outline" className="text-xs font-mono">{ticket.id}</Badge>
            <Badge variant="outline" className="text-xs">{ticket.taskType}</Badge>
          </div>
          <p className="text-sm text-muted-foreground">{ticket.discom} • {ticket.state}</p>
        </div>
      </div>

      {/* Field Stepper */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Field Maintenance Journey</CardTitle>
        </CardHeader>
        <CardContent>
          <FieldStageStepper currentStage={ticket.currentStage} daysInCurrentStage={daysIn} isBreached={breached} />
        </CardContent>
      </Card>

      {/* Actions */}
      <div className="flex flex-wrap gap-3">
        {canAdvance && (
          <Button onClick={() => setShowAdvanceModal(true)} className="bg-emerald-600 hover:bg-emerald-700 text-white text-sm">
            <ChevronRight className="w-4 h-4 mr-1" /> Advance to {FIELD_STAGES[Math.min(currentIdx + 1, FIELD_STAGES.length - 1)]}
          </Button>
        )}
        {canReallocate && ticket.currentStage !== "Closed" && (
          <Button variant="outline" onClick={() => setShowReallocateModal(true)} className="text-sm">
            <RefreshCw className="w-4 h-4 mr-1" /> Reassign Field Person
          </Button>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Meter Details */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2"><Zap className="w-4 h-4" /> Meter Details</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <DetailRow label="Installation Voltage" value={ticket.meterDetails?.installationVoltage || "—"} />
            <DetailRow label="Meter Phase" value={ticket.meterDetails?.meterPhase || "—"} />
            <DetailRow label="Meter Number" value={ticket.meterDetails?.meterNumber || "—"} />
            <DetailRow label="Assigned To" value={ticket.assigneeName} />
            <DetailRow label="Days in Stage" value={`${daysIn}d`} />
          </CardContent>
        </Card>

        {/* Address & Site */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2"><MapPin className="w-4 h-4" /> Site Details</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label className="text-xs text-muted-foreground">Address</Label>
              <p className="text-sm text-foreground mt-1">{ticket.address || "—"}</p>
            </div>

            <div>
              <Label className="text-xs text-muted-foreground mb-2 block">Site Photo</Label>
              {ticket.sitePhotoUrl ? (
                <div className="border border-border rounded-lg p-2">
                  <p className="text-xs text-emerald-600">Photo uploaded</p>
                </div>
              ) : (
                <div className="border-2 border-dashed border-border rounded-lg p-6 text-center hover:border-secondary/50 transition-colors cursor-pointer">
                  <Camera className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
                  <p className="text-xs text-muted-foreground">Drag & drop or click to upload</p>
                  <p className="text-[10px] text-muted-foreground mt-1">JPG, PNG • Max 10MB</p>
                  <Input type="file" accept="image/jpeg,image/png" className="hidden" />
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Action History / Notes */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base flex items-center gap-2"><Clock className="w-4 h-4" /> Action History</CardTitle>
        </CardHeader>
        <CardContent>
          {ticket.notes.length > 0 ? (
            <div className="space-y-3">
              {[...ticket.notes].reverse().map((note, i) => (
                <div key={i} className="border-l-2 border-secondary/40 pl-4 py-2">
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <User className="w-3 h-3" />
                    <span>{new Date().toLocaleString("en-IN")}</span>
                  </div>
                  <p className="text-sm text-foreground mt-1">{note}</p>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground text-center py-4">No action history yet</p>
          )}
        </CardContent>
      </Card>

      {/* Stage History */}
      {ticket.stageHistory.length > 0 && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2"><Wrench className="w-4 h-4" /> Stage History</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {ticket.stageHistory.map((sh, i) => {
                const performer = OPS_MOCK_EMPLOYEES.find(e => e.id === sh.changedBy);
                return (
                  <div key={i} className="flex items-center justify-between text-sm border-l-2 border-emerald-500/30 pl-3 py-1">
                    <div>
                      <span className="font-medium text-foreground">{sh.stage}</span>
                      <span className="text-xs text-muted-foreground ml-2">by {performer?.name || sh.changedBy}</span>
                    </div>
                    <div className="text-xs text-muted-foreground text-right">
                      <div>{new Date(sh.enteredAt).toLocaleDateString("en-IN")}</div>
                      {sh.exitedAt && <div className="text-[10px]">→ {new Date(sh.exitedAt).toLocaleDateString("en-IN")}</div>}
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Modals */}
      <MandatoryCommentModal
        open={showAdvanceModal}
        onClose={() => setShowAdvanceModal(false)}
        onSubmit={handleAdvance}
        title={`Advance to "${FIELD_STAGES[Math.min(currentIdx + 1, FIELD_STAGES.length - 1)]}"`}
        description="Provide context for this stage transition."
      />

      {canReallocate && (
        <ReallocationModal
          open={showReallocateModal}
          onClose={() => setShowReallocateModal(false)}
          onSubmit={handleReallocate}
          ticketId={ticket.id}
          customerName={ticket.customerName}
          currentAssigneeId={ticket.assigneeId}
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

export default FieldTaskDetail;
