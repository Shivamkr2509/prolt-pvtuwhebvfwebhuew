import { createContext, useContext, useState, useCallback, type ReactNode } from "react";
import {
  OPS_MOCK_TICKETS, OPS_MOCK_FIELD_TICKETS, OPS_MOCK_EMPLOYEES,
  OA_STAGES, FIELD_STAGES,
  type OpsTicket, type FieldTicket, type OpsActionNote, type OpsReassignmentEntry,
  type OAStage, type FieldStage, type OpsEmployee,
} from "@/lib/opsRBACData";

// ── Unified action log entry (covers all action types) ──
export interface UnifiedActionLog {
  id: string;
  ticketId: string;
  ticketType: "oa" | "field";
  action: "stage_advance" | "reassignment" | "dispatch" | "field_advance" | "field_complete";
  performedById: string;
  performedByName: string;
  performedByRole: string;
  timestamp: string;
  note: string;
  reason?: string;
  // Stage advance
  fromStage?: string;
  toStage?: string;
  // Reassignment
  fromAssigneeId?: string;
  fromAssigneeName?: string;
  toAssigneeId?: string;
  toAssigneeName?: string;
}

interface OpsTicketContextType {
  oaTickets: OpsTicket[];
  fieldTickets: FieldTicket[];
  actionLogs: UnifiedActionLog[];

  // OA ticket actions
  advanceOAStage: (ticketId: string, performerId: string, note: string, reason?: string) => boolean;
  reassignOATicket: (ticketId: string, targetId: string, performerId: string, reason: string, note: string) => boolean;
  dispatchFieldTeam: (ticketId: string, targetFieldPersonId: string, performerId: string, reason: string, note: string) => boolean;

  // Field ticket actions
  advanceFieldStage: (ticketId: string, performerId: string, note: string) => boolean;

  // Reassign field ticket
  reassignFieldTicket: (ticketId: string, targetId: string, performerId: string, reason: string, note: string) => boolean;

  // Get logs for a ticket
  getLogsForTicket: (ticketId: string) => UnifiedActionLog[];
}

const OpsTicketContext = createContext<OpsTicketContextType | null>(null);

export const useOpsTickets = () => {
  const ctx = useContext(OpsTicketContext);
  if (!ctx) throw new Error("useOpsTickets must be used within OpsTicketProvider");
  return ctx;
};

const getEmployee = (id: string): OpsEmployee | undefined =>
  OPS_MOCK_EMPLOYEES.find(e => e.id === id);

const genId = () => `LOG-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

export const OpsTicketProvider = ({ children }: { children: ReactNode }) => {
  const [oaTickets, setOaTickets] = useState<OpsTicket[]>(() => JSON.parse(JSON.stringify(OPS_MOCK_TICKETS)));
  const [fieldTickets, setFieldTickets] = useState<FieldTicket[]>(() => JSON.parse(JSON.stringify(OPS_MOCK_FIELD_TICKETS)));
  const [actionLogs, setActionLogs] = useState<UnifiedActionLog[]>([]);

  const addLog = useCallback((log: Omit<UnifiedActionLog, "id" | "timestamp">) => {
    const entry: UnifiedActionLog = { ...log, id: genId(), timestamp: new Date().toISOString() };
    setActionLogs(prev => [entry, ...prev]);
    return entry;
  }, []);

  const advanceOAStage = useCallback((ticketId: string, performerId: string, note: string, reason?: string): boolean => {
    const performer = getEmployee(performerId);
    if (!performer) return false;

    setOaTickets(prev => prev.map(t => {
      if (t.id !== ticketId) return t;
      const currentIdx = OA_STAGES.indexOf(t.currentStage);
      if (currentIdx >= OA_STAGES.length - 1) return t;
      const nextStage = OA_STAGES[currentIdx + 1];
      const now = new Date().toISOString();

      const actionNote: OpsActionNote = {
        id: genId(),
        ticketId,
        employeeId: performerId,
        employeeName: performer.name,
        note: reason ? `[RCA: ${reason}] ${note}` : note,
        fromStage: t.currentStage,
        toStage: nextStage,
        timestamp: now,
        isRCA: !!reason,
      };

      return {
        ...t,
        currentStage: nextStage,
        lastStageChangeAt: now,
        status: nextStage === "Active Trading State" ? "Completed" as const : "Active" as const,
        stageHistory: [
          ...t.stageHistory.map((sh, i) =>
            i === t.stageHistory.length - 1 && !sh.exitedAt
              ? { ...sh, exitedAt: now }
              : sh
          ),
          { stage: nextStage, enteredAt: now, changedBy: performerId },
        ],
        actionNotes: [...t.actionNotes, actionNote],
        tatBreachReason: reason || t.tatBreachReason,
      };
    }));

    const ticket = oaTickets.find(t => t.id === ticketId);
    if (ticket) {
      const currentIdx = OA_STAGES.indexOf(ticket.currentStage);
      const nextStage = OA_STAGES[Math.min(currentIdx + 1, OA_STAGES.length - 1)];
      addLog({
        ticketId,
        ticketType: "oa",
        action: "stage_advance",
        performedById: performerId,
        performedByName: performer.name,
        performedByRole: performer.opsRole,
        note: reason ? `[RCA: ${reason}] ${note}` : note,
        fromStage: ticket.currentStage,
        toStage: nextStage,
        reason,
      });
    }

    return true;
  }, [oaTickets, addLog]);

  const reassignOATicket = useCallback((ticketId: string, targetId: string, performerId: string, reason: string, note: string): boolean => {
    const performer = getEmployee(performerId);
    const target = getEmployee(targetId);
    if (!performer || !target) return false;

    setOaTickets(prev => prev.map(t => {
      if (t.id !== ticketId) return t;
      const now = new Date().toISOString();

      const reassignment: OpsReassignmentEntry = {
        fromCrmId: t.assigneeId,
        fromCrmName: t.assigneeName,
        toCrmId: targetId,
        toCrmName: target.name,
        reason,
        timestamp: now,
        changedBy: performer.name,
      };

      const actionNote: OpsActionNote = {
        id: genId(),
        ticketId,
        employeeId: performerId,
        employeeName: performer.name,
        note: `Reassigned from ${t.assigneeName} to ${target.name}. Reason: ${reason}. ${note}`,
        fromStage: t.currentStage,
        toStage: t.currentStage,
        timestamp: now,
      };

      // Determine what's being reassigned based on target role
      const updates: Partial<OpsTicket> = {};
      if (target.opsRole === "ops_crm") {
        updates.assigneeId = targetId;
        updates.assigneeName = target.name;
      } else if (target.opsRole === "ptp_state_head") {
        updates.ptpId = targetId;
        updates.ptpName = target.name;
      }

      return {
        ...t,
        ...updates,
        reassignmentHistory: [...t.reassignmentHistory, reassignment],
        actionNotes: [...t.actionNotes, actionNote],
        status: "Active" as const,
      };
    }));

    const ticket = oaTickets.find(t => t.id === ticketId);
    if (ticket) {
      addLog({
        ticketId,
        ticketType: "oa",
        action: "reassignment",
        performedById: performerId,
        performedByName: performer.name,
        performedByRole: performer.opsRole,
        note,
        reason,
        fromAssigneeId: ticket.assigneeId,
        fromAssigneeName: ticket.assigneeName,
        toAssigneeId: targetId,
        toAssigneeName: target.name,
      });
    }

    return true;
  }, [oaTickets, addLog]);

  const dispatchFieldTeam = useCallback((ticketId: string, targetFieldPersonId: string, performerId: string, reason: string, note: string): boolean => {
    const performer = getEmployee(performerId);
    const oaTicket = oaTickets.find(t => t.id === ticketId);
    if (!performer || !oaTicket) return false;

    // Use the selected field person
    const fieldPerson = getEmployee(targetFieldPersonId);
    if (!fieldPerson || fieldPerson.opsRole !== "field_maintenance") return false;

    const now = new Date().toISOString();
    const ftId = `FT-${Date.now().toString().slice(-4)}`;

    const newFieldTicket: FieldTicket = {
      id: ftId,
      parentTicketId: ticketId,
      customerName: oaTicket.customerName,
      currentStage: "Survey Scheduled",
      assigneeId: fieldPerson.id,
      assigneeName: fieldPerson.name,
      createdDate: now,
      lastStageChangeAt: now,
      address: "",
      state: oaTicket.state,
      discom: oaTicket.discom,
      taskType: "Survey",
      stageHistory: [{ stage: "Survey Scheduled", enteredAt: now, changedBy: performerId }],
      notes: [note],
      status: "Active",
    };

    setFieldTickets(prev => [...prev, newFieldTicket]);
    setOaTickets(prev => prev.map(t =>
      t.id === ticketId
        ? {
          ...t,
          fieldTicketId: ftId,
          actionNotes: [...t.actionNotes, {
            id: genId(), ticketId, employeeId: performerId, employeeName: performer.name,
            note: `Field team dispatched (${ftId}). Assigned to ${fieldPerson.name}. ${note}`,
            fromStage: t.currentStage, toStage: t.currentStage, timestamp: now,
          }],
        }
        : t
    ));

    addLog({
      ticketId,
      ticketType: "oa",
      action: "dispatch",
      performedById: performerId,
      performedByName: performer.name,
      performedByRole: performer.opsRole,
      note: `Field ticket ${ftId} created. Assigned to ${fieldPerson.name}. ${note}`,
    });

    return true;
  }, [oaTickets, addLog]);

  const advanceFieldStage = useCallback((ticketId: string, performerId: string, note: string): boolean => {
    const performer = getEmployee(performerId);
    if (!performer) return false;

    setFieldTickets(prev => prev.map(t => {
      if (t.id !== ticketId) return t;
      const currentIdx = FIELD_STAGES.indexOf(t.currentStage);
      if (currentIdx >= FIELD_STAGES.length - 1) return t;
      const nextStage = FIELD_STAGES[currentIdx + 1];
      const now = new Date().toISOString();

      return {
        ...t,
        currentStage: nextStage,
        lastStageChangeAt: now,
        status: nextStage === "Closed" ? "Completed" as const : "Active" as const,
        stageHistory: [
          ...t.stageHistory.map((sh, i) =>
            i === t.stageHistory.length - 1 && !sh.exitedAt
              ? { ...sh, exitedAt: now }
              : sh
          ),
          { stage: nextStage, enteredAt: now, changedBy: performerId },
        ],
        notes: [...t.notes, `[${performer.name}] ${note}`],
      };
    }));

    const ticket = fieldTickets.find(t => t.id === ticketId);
    if (ticket) {
      const currentIdx = FIELD_STAGES.indexOf(ticket.currentStage);
      const nextStage = FIELD_STAGES[Math.min(currentIdx + 1, FIELD_STAGES.length - 1)];
      addLog({
        ticketId,
        ticketType: "field",
        action: "field_advance",
        performedById: performerId,
        performedByName: performer.name,
        performedByRole: performer.opsRole,
        note,
        fromStage: ticket.currentStage,
        toStage: nextStage,
      });
    }

    return true;
  }, [fieldTickets, addLog]);

  const reassignFieldTicket = useCallback((ticketId: string, targetId: string, performerId: string, reason: string, note: string): boolean => {
    const performer = getEmployee(performerId);
    const target = getEmployee(targetId);
    if (!performer || !target) return false;

    setFieldTickets(prev => prev.map(t => {
      if (t.id !== ticketId) return t;
      const now = new Date().toISOString();
      return {
        ...t,
        assigneeId: targetId,
        assigneeName: target.name,
        notes: [...t.notes, `[Reassigned by ${performer.name}] From ${t.assigneeName} to ${target.name}. Reason: ${reason}. ${note}`],
      };
    }));

    const ticket = fieldTickets.find(t => t.id === ticketId);
    if (ticket) {
      addLog({
        ticketId,
        ticketType: "field",
        action: "reassignment",
        performedById: performerId,
        performedByName: performer.name,
        performedByRole: performer.opsRole,
        note,
        reason,
        fromAssigneeId: ticket.assigneeId,
        fromAssigneeName: ticket.assigneeName,
        toAssigneeId: targetId,
        toAssigneeName: target.name,
      });
    }

    return true;
  }, [fieldTickets, addLog]);

  const getLogsForTicket = useCallback((ticketId: string) => {
    return actionLogs.filter(l => l.ticketId === ticketId);
  }, [actionLogs]);

  return (
    <OpsTicketContext.Provider value={{
      oaTickets, fieldTickets, actionLogs,
      advanceOAStage, reassignOATicket, dispatchFieldTeam,
      advanceFieldStage, reassignFieldTicket, getLogsForTicket,
    }}>
      {children}
    </OpsTicketContext.Provider>
  );
};
