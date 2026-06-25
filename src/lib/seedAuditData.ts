import type { ActivityLogEntry } from "./employeeAuth";

const hoursAgo = (h: number) => new Date(Date.now() - h * 3600000).toISOString();

// Dummy audit entries keyed by employeeId
const SEED_DATA: Record<string, ActivityLogEntry[]> = {
  // Sales CRM — CRM-001 (Nidhi Sharma)
  "CRM-001": [
    { id: "SEED-CRM-01", timestamp: hoursAgo(2), actionType: "Status Change", object: "Changed 'Contact Scheduled' → Done for ACC Limited", status: "success", employeeId: "CRM-001", category: "Workflow", oldValue: "Contact Scheduled – In Progress", newValue: "Contact Scheduled – Done" },
    { id: "SEED-CRM-02", timestamp: hoursAgo(5), actionType: "Status Update", object: "Updated 'Demo Scheduled' → In Progress for JSW Steel", status: "success", employeeId: "CRM-001", category: "Workflow", oldValue: "Demo Scheduled – Pending", newValue: "Demo Scheduled – In Progress" },
    { id: "SEED-CRM-03", timestamp: hoursAgo(10), actionType: "Status Change", object: "Marked 'Document Collection' → On Hold for Tata Steel (Pending docs from client)", status: "pending", employeeId: "CRM-001", category: "Ticket-Status", oldValue: "Document Collection – In Progress", newValue: "Document Collection – On Hold" },
    { id: "SEED-CRM-04", timestamp: hoursAgo(18), actionType: "Document Submission", object: "Submitted documents for verification – Tata Steel", status: "success", employeeId: "CRM-001", category: "Document" },
    { id: "SEED-CRM-05", timestamp: hoursAgo(26), actionType: "Stage Transition", object: "Moved customer 'Birla Corp' to 'Ready for Installation'", status: "success", employeeId: "CRM-001", category: "Workflow", oldValue: "Document Review", newValue: "Ready for Installation" },
    { id: "SEED-CRM-06", timestamp: hoursAgo(32), actionType: "Installation Complete", object: "Completed 'Installation' for UltraTech Cement", status: "success", employeeId: "CRM-001", category: "Customer-Onboarding", oldValue: "Ready for Installation", newValue: "Installed" },
    { id: "SEED-CRM-07", timestamp: hoursAgo(40), actionType: "Stage Transition", object: "Moved ACC Limited from 'Customer Onboarding' → 'Contact Scheduled'", status: "success", employeeId: "CRM-001", category: "Workflow", oldValue: "Customer Onboarding", newValue: "Contact Scheduled" },
    { id: "SEED-CRM-08", timestamp: hoursAgo(48), actionType: "Document Upload", object: "Uploaded KYC documents for JSW Steel", status: "success", employeeId: "CRM-001", category: "Document" },
    { id: "SEED-CRM-09", timestamp: hoursAgo(55), actionType: "Status Update", object: "Updated 'Customer Onboarding' → Done for Hindalco Industries", status: "success", employeeId: "CRM-001", category: "Ticket-Status", oldValue: "Customer Onboarding – In Progress", newValue: "Customer Onboarding – Done" },
    { id: "SEED-CRM-10", timestamp: hoursAgo(60), actionType: "Remark Added", object: "Added follow-up note for Birla Corp – 'Client confirmed site readiness'", status: "success", employeeId: "CRM-001", category: "Workflow" },
  ],

  // State Head — SH-001 (Aditya Mishra)
  "SH-001": [
    { id: "SEED-SH-01", timestamp: hoursAgo(1), actionType: "Reassignment", object: "Reassigned ACC Limited to Nidhi Sharma (CRM-001)", status: "success", employeeId: "SH-001", category: "Assignment", oldValue: "Rahul Verma", newValue: "Nidhi Sharma" },
    { id: "SEED-SH-02", timestamp: hoursAgo(4), actionType: "Approval", object: "Approved document verification for JSW Steel", status: "success", employeeId: "SH-001", category: "Approval" },
    { id: "SEED-SH-03", timestamp: hoursAgo(8), actionType: "Escalation", object: "Escalated Tata Steel due to TAT breach (48h+)", status: "failed", employeeId: "SH-001", category: "Escalation" },
    { id: "SEED-SH-04", timestamp: hoursAgo(20), actionType: "Delay Reason Logged", object: "Marked 'Demo Delay' reason – Customer unavailable for Hindalco", status: "pending", employeeId: "SH-001", category: "Ticket-Status" },
    { id: "SEED-SH-05", timestamp: hoursAgo(30), actionType: "Progress Review", object: "Reviewed onboarding progress for Birla Corp – 62% complete", status: "success", employeeId: "SH-001", category: "Approval" },
    { id: "SEED-SH-06", timestamp: hoursAgo(42), actionType: "Approval", object: "Approved installation readiness for UltraTech Cement", status: "success", employeeId: "SH-001", category: "Approval" },
    { id: "SEED-SH-07", timestamp: hoursAgo(50), actionType: "Reassignment", object: "Reassigned 3 tickets from Sneha Gupta (unavailable) to Rahul Verma", status: "success", employeeId: "SH-001", category: "Assignment", oldValue: "Sneha Gupta", newValue: "Rahul Verma" },
    { id: "SEED-SH-08", timestamp: hoursAgo(58), actionType: "Escalation", object: "Escalated JSW Steel – document review pending >48h", status: "failed", employeeId: "SH-001", category: "Escalation" },
  ],

  // Regional Head — RH-001 (Manish Tiwari)
  "RH-001": [
    { id: "SEED-RH-01", timestamp: hoursAgo(3), actionType: "Regional Reassignment", object: "Reassigned 2 customers from UP to Rajasthan CRM", status: "success", employeeId: "RH-001", category: "Reassignment", oldValue: "UP (Nidhi Sharma)", newValue: "Rajasthan (Sneha Gupta)" },
    { id: "SEED-RH-02", timestamp: hoursAgo(7), actionType: "TAT Flag", object: "Flagged high TAT in Rajasthan – Avg 5 days across 4 tickets", status: "failed", employeeId: "RH-001", category: "Monitoring" },
    { id: "SEED-RH-03", timestamp: hoursAgo(14), actionType: "State Review", object: "Reviewed state performance – Uttar Pradesh (85% on track)", status: "success", employeeId: "RH-001", category: "Monitoring" },
    { id: "SEED-RH-04", timestamp: hoursAgo(24), actionType: "Escalation Initiated", object: "Initiated escalation for stuck cases >72h in North region", status: "pending", employeeId: "RH-001", category: "Escalation" },
    { id: "SEED-RH-05", timestamp: hoursAgo(36), actionType: "Workload Redistribution", object: "Redistributed workload across CRMs – North region rebalanced", status: "success", employeeId: "RH-001", category: "Reassignment" },
    { id: "SEED-RH-06", timestamp: hoursAgo(44), actionType: "Override", object: "Overrode TAT breach threshold for ACC Limited – extended to 72h", status: "success", employeeId: "RH-001", category: "Override" },
    { id: "SEED-RH-07", timestamp: hoursAgo(52), actionType: "State Review", object: "Reviewed Rajasthan CRM pipeline – 3 tickets in Document Collection", status: "success", employeeId: "RH-001", category: "Monitoring" },
  ],

  // Sales Head — NH-001 (Rajiv Kapoor)
  "NH-001": [
    { id: "SEED-NH-01", timestamp: hoursAgo(1), actionType: "Global Override", object: "Reassigned Tata Steel to Nidhi Sharma (Override)", status: "success", employeeId: "NH-001", category: "Global-Override", oldValue: "Vikram Joshi", newValue: "Nidhi Sharma" },
    { id: "SEED-NH-02", timestamp: hoursAgo(6), actionType: "Priority Change", object: "Changed priority to 'High' for JSW Steel", status: "success", employeeId: "NH-001", category: "Priority-Change", oldValue: "Normal", newValue: "High" },
    { id: "SEED-NH-03", timestamp: hoursAgo(12), actionType: "Force Escalation", object: "Forced escalation for ACC Limited – TAT breach 72h", status: "failed", employeeId: "NH-001", category: "Escalation" },
    { id: "SEED-NH-04", timestamp: hoursAgo(22), actionType: "Regional Reassignment Approved", object: "Approved regional reassignment for Maharashtra cluster", status: "success", employeeId: "NH-001", category: "Reassignment" },
    { id: "SEED-NH-05", timestamp: hoursAgo(34), actionType: "Priority Change", object: "Updated onboarding priority for UltraTech Cement → Critical", status: "success", employeeId: "NH-001", category: "Priority-Change", oldValue: "Medium", newValue: "Critical" },
    { id: "SEED-NH-06", timestamp: hoursAgo(46), actionType: "Global Override", object: "Force-moved Birla Corp from Document Review → Ready for Installation", status: "success", employeeId: "NH-001", category: "Global-Override", oldValue: "Document Review", newValue: "Ready for Installation" },
    { id: "SEED-NH-07", timestamp: hoursAgo(54), actionType: "Escalation Review", object: "Reviewed and closed 5 national escalations – all resolved", status: "success", employeeId: "NH-001", category: "Escalation" },
    { id: "SEED-NH-08", timestamp: hoursAgo(62), actionType: "Reassignment", object: "Redistributed South region tickets due to Deepa Menon unavailability", status: "success", employeeId: "NH-001", category: "Reassignment", oldValue: "Deepa Menon", newValue: "Arun Kumar" },
  ],
};

export function getSeedAuditLogs(employeeId: string): ActivityLogEntry[] {
  return SEED_DATA[employeeId] || [];
}
