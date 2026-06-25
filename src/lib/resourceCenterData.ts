// Mock data for Resource Center

export interface Circular {
  id: string;
  date: string;
  circularNumber: string;
  title: string;
  type: 'exchange' | 'membership' | 'ldc';
  downloadUrl: string;
}

export interface RegulationDocument {
  id: string;
  title: string;
  date: string;
  downloadUrl: string;
}

export interface BusinessRuleItem {
  id: string;
  title: string;
  description: string;
  downloadUrl: string;
}

export const circulars: Circular[] = [
  // Exchange Related
  { id: 'ex-001', date: '2026-01-15', circularNumber: 'IEX/2026/001', title: 'Revised Trading Hours for DAM and RTM Markets', type: 'exchange', downloadUrl: '#' },
  { id: 'ex-002', date: '2026-01-10', circularNumber: 'IEX/2026/002', title: 'Implementation of New Price Discovery Mechanism', type: 'exchange', downloadUrl: '#' },
  { id: 'ex-003', date: '2025-12-20', circularNumber: 'IEX/2025/089', title: 'Green Energy Certificate Trading Guidelines', type: 'exchange', downloadUrl: '#' },
  { id: 'ex-004', date: '2025-12-15', circularNumber: 'IEX/2025/088', title: 'Updated Settlement Process for Cross-Border Transactions', type: 'exchange', downloadUrl: '#' },
  { id: 'ex-005', date: '2025-11-28', circularNumber: 'IEX/2025/082', title: 'Ancillary Services Market Launch Notification', type: 'exchange', downloadUrl: '#' },
  { id: 'ex-006', date: '2025-11-15', circularNumber: 'IEX/2025/078', title: 'Revised Margin Requirements for High Volume Traders', type: 'exchange', downloadUrl: '#' },
  { id: 'ex-007', date: '2025-10-30', circularNumber: 'IEX/2025/072', title: 'Introduction of 15-Minute Block Trading', type: 'exchange', downloadUrl: '#' },
  { id: 'ex-008', date: '2025-10-10', circularNumber: 'IEX/2025/068', title: 'System Maintenance Schedule Q4 2025', type: 'exchange', downloadUrl: '#' },
  
  // Membership Related
  { id: 'mem-001', date: '2026-01-12', circularNumber: 'IEX/MEM/2026/001', title: 'Updated KYC Requirements for New Member Registration', type: 'membership', downloadUrl: '#' },
  { id: 'mem-002', date: '2025-12-18', circularNumber: 'IEX/MEM/2025/045', title: 'Annual Membership Fee Revision Notice', type: 'membership', downloadUrl: '#' },
  { id: 'mem-003', date: '2025-11-25', circularNumber: 'IEX/MEM/2025/042', title: 'Member Portal Security Enhancement Guidelines', type: 'membership', downloadUrl: '#' },
  { id: 'mem-004', date: '2025-10-20', circularNumber: 'IEX/MEM/2025/038', title: 'New API Access Protocols for Trading Members', type: 'membership', downloadUrl: '#' },
  { id: 'mem-005', date: '2025-09-15', circularNumber: 'IEX/MEM/2025/032', title: 'Member Compliance Audit Schedule 2025-26', type: 'membership', downloadUrl: '#' },
  
  // LDC Circulars
  { id: 'ldc-001', date: '2026-01-18', circularNumber: 'LDC/2026/003', title: 'Revised Load Dispatch Procedures for Peak Hours', type: 'ldc', downloadUrl: '#' },
  { id: 'ldc-002', date: '2025-12-22', circularNumber: 'LDC/2025/098', title: 'Grid Stability Requirements During Festival Season', type: 'ldc', downloadUrl: '#' },
  { id: 'ldc-003', date: '2025-12-05', circularNumber: 'LDC/2025/092', title: 'Updated SCADA System Integration Guidelines', type: 'ldc', downloadUrl: '#' },
  { id: 'ldc-004', date: '2025-11-18', circularNumber: 'LDC/2025/086', title: 'Renewable Energy Forecasting Submission Deadlines', type: 'ldc', downloadUrl: '#' },
  { id: 'ldc-005', date: '2025-10-25', circularNumber: 'LDC/2025/078', title: 'Inter-State Transmission Scheduling Modifications', type: 'ldc', downloadUrl: '#' },
  { id: 'ldc-006', date: '2025-09-30', circularNumber: 'LDC/2025/070', title: 'Emergency Protocol Updates for Grid Disturbances', type: 'ldc', downloadUrl: '#' },
];

export const cercRegulations: RegulationDocument[] = [
  { id: 'cerc-001', title: 'CERC (Terms and Conditions of Tariff) Regulations, 2024', date: '2024-03-15', downloadUrl: '#' },
  { id: 'cerc-002', title: 'CERC (Indian Electricity Grid Code) Regulations, 2023', date: '2023-07-01', downloadUrl: '#' },
  { id: 'cerc-003', title: 'CERC (Connectivity and General Network Access) Regulations, 2022', date: '2022-11-20', downloadUrl: '#' },
  { id: 'cerc-004', title: 'CERC (Deviation Settlement Mechanism) Regulations, 2022', date: '2022-08-15', downloadUrl: '#' },
  { id: 'cerc-005', title: 'CERC (Ancillary Services) Regulations, 2022', date: '2022-06-30', downloadUrl: '#' },
  { id: 'cerc-006', title: 'CERC (Open Access in Inter-State Transmission) Regulations, 2021', date: '2021-12-01', downloadUrl: '#' },
];

export const ceaRegulations: RegulationDocument[] = [
  { id: 'cea-001', title: 'CEA (Technical Standards for Connectivity) Regulations, 2024', date: '2024-02-20', downloadUrl: '#' },
  { id: 'cea-002', title: 'CEA (Grid Standards) Regulations, 2023', date: '2023-09-10', downloadUrl: '#' },
  { id: 'cea-003', title: 'CEA (Safety Requirements for Operation of Electric Plants) Regulations, 2023', date: '2023-04-25', downloadUrl: '#' },
  { id: 'cea-004', title: 'CEA (Technical Standards for Communication System) Regulations, 2022', date: '2022-10-15', downloadUrl: '#' },
  { id: 'cea-005', title: 'CEA (Technical Standards for Construction of Electrical Plants) Regulations, 2022', date: '2022-05-08', downloadUrl: '#' },
];

export const sercRegulations: RegulationDocument[] = [
  { id: 'serc-001', title: 'MERC (Distribution Open Access) Regulations, 2024', date: '2024-01-10', downloadUrl: '#' },
  { id: 'serc-002', title: 'UPERC (Intra-State Open Access) Regulations, 2023', date: '2023-11-05', downloadUrl: '#' },
  { id: 'serc-003', title: 'GERC (Power Procurement from Renewable Sources) Regulations, 2023', date: '2023-08-22', downloadUrl: '#' },
  { id: 'serc-004', title: 'TSERC (Terms and Conditions for Open Access) Regulations, 2023', date: '2023-06-14', downloadUrl: '#' },
  { id: 'serc-005', title: 'RERC (Renewable Energy Tariff) Regulations, 2023', date: '2023-03-30', downloadUrl: '#' },
  { id: 'serc-006', title: 'KERC (Wheeling and Banking of Energy) Regulations, 2022', date: '2022-12-18', downloadUrl: '#' },
];

export const procedures: RegulationDocument[] = [
  { id: 'proc-001', title: 'Standard Operating Procedure for Market Coupling', date: '2024-04-01', downloadUrl: '#' },
  { id: 'proc-002', title: 'Procedure for Registration of Open Access Consumers', date: '2024-02-15', downloadUrl: '#' },
  { id: 'proc-003', title: 'Settlement Procedure for Day-Ahead Market', date: '2023-12-20', downloadUrl: '#' },
  { id: 'proc-004', title: 'Procedure for Scheduling and Dispatch of Power', date: '2023-10-10', downloadUrl: '#' },
  { id: 'proc-005', title: 'Grievance Redressal Procedure for Market Participants', date: '2023-07-05', downloadUrl: '#' },
  { id: 'proc-006', title: 'Procedure for Energy Accounting and Settlement', date: '2023-04-18', downloadUrl: '#' },
];

export const businessRules: BusinessRuleItem[] = [
  { id: 'br-001', title: 'Business Rules', description: 'Comprehensive business rules governing exchange operations and member conduct', downloadUrl: '#' },
  { id: 'br-002', title: 'Rules', description: 'General rules for participation in power exchange markets', downloadUrl: '#' },
  { id: 'br-003', title: 'Bye Laws', description: 'Bye laws of the power exchange for member governance', downloadUrl: '#' },
  { id: 'br-004', title: 'Price Discovery Algorithm', description: 'Technical documentation of the price discovery mechanism used in trading', downloadUrl: '#' },
];

export const circularTypes = [
  { value: 'all', label: 'All Types' },
  { value: 'exchange', label: 'Exchange Related' },
  { value: 'membership', label: 'Membership Related' },
  { value: 'ldc', label: 'LDC Circulars' },
];

export const availableYears = ['2026', '2025', '2024', '2023', '2022', '2021', '2020'];
