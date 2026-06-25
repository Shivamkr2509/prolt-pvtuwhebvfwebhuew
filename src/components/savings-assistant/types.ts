export interface ParsedBillData {
  tod1: string;
  tod2: string;
  tod3: string;
  tod4: string;
  billAmount: string;
}

// OA Slot-level data from CSV
export interface OASlotData {
  deliveryDate: string;
  periodStart: string;
  periodEnd: string;
  qtyMw: number;
  rateMwh: number;
  amount: number;
}

// Parsed OA bill with aggregated data
export interface ParsedOABillData {
  slots: OASlotData[];
  totalMwh: number;
  totalSpend: number;
  totalUnits: number; // kWh
}

export interface FileMapping {
  id: string;
  file: File;
  detectedMonth: string;
  selectedMonth: string;
  fileType: 'discom' | 'oa';
  parsedData?: ParsedBillData;
  parsedOaData?: ParsedOABillData;
  hasDiscomBill?: boolean;
  hasOaBill?: boolean;
}

export interface MergedMonthEntry {
  monthISO: string;
  hasDiscomBill: boolean;
  hasOaBill: boolean;
  discomData?: ParsedBillData;
  oaData?: ParsedOABillData;
  totalKwh: number;
  totalBill: number;
}

export interface ManualMonthEntry {
  id: string;
  month: string;
  tod1: string;
  tod2: string;
  tod3: string;
  tod4: string;
  billAmount: string;
  expanded: boolean;
  oaTod1?: string;
  oaTod2?: string;
  oaTod3?: string;
  oaTod4?: string;
  oaBillAmount?: string;
  peakDemand?: string;
  peakDemandUnit?: 'kva' | 'kw';
  /** HV-1: monthly billed units in kVAh */
  monthlyBilledUnits?: string;
}

export type Tariff = 'hv1' | 'hv2';
export type Hv1Category = '' | 'a' | 'b';

export interface ConsumerMetadata {
  state: string;
  discom: string;
  category: string;
  voltageLevel: string;
  sanctionedLoad: string;
  usesOA: boolean;
  /** Whether Electricity Duty is applicable for the connection */
  electricityDutyApplicable?: boolean;
  /** HV-1 or HV-2 (defaults to hv2 for backward compatibility) */
  tariff?: Tariff;
  /** Consumer category when tariff = HV-1 */
  hv1Category?: Hv1Category;
}

export interface PreviewItem {
  month: string;
  totalKwh: number;
  totalBill: number | null;
  oaTotalKwh: number;
  oaBill: number | null;
  peakDemand: number | null;
  peakDemandUnit: string;
  /** HV-1: monthly billed units (kVAh) */
  monthlyBilledUnits?: number | null;
  /** HV-1: computed estimated bill */
  estimatedBill?: number | null;
}

export interface CalculationStep {
  id: number;
  title: string;
  description: string;
  duration: number;
  completed: boolean;
}

export interface DayWiseData {
  day: string;
  date: string;
  actualPaid: number;
  proltSuggested: number;
  oaActual: number;
  discomActual: number;
  oaSuggested: number;
  discomSuggested: number;
}

export interface SlotDrilldownData {
  date: string;
  hour: number;
  block: number;
  interval: string;
  kwh: number;
  actualSource: string;
  actualCost: number;
  predOaPrice: number;
  recSource: string;
  recCost: number;
  slotSaving: number;
}

export interface InsightData {
  type: 'peak-hours' | 'peak-months' | 'cost-consumption';
  title: string;
  description: string;
  suggestion: string;
}

export type FlowStep = 'welcome' | 'upload' | 'manual' | 'preview' | 'calculating' | 'results';

/** HV-1 tariff rates: { fixedCharge (Rs/kVA/month), energyCharge (Rs/kVAh) } */
export const HV1_TARIFF: Record<'a' | 'b', { at11kV: { fixed: number; energy: number }; above11kV: { fixed: number; energy: number } }> = {
  a: {
    at11kV: { fixed: 430, energy: 8.32 },
    above11kV: { fixed: 400, energy: 8.12 },
  },
  b: {
    at11kV: { fixed: 380, energy: 7.70 },
    above11kV: { fixed: 360, energy: 7.50 },
  },
};

export function calculateHv1Bill(params: {
  hv1Category: Hv1Category;
  voltageLevel: string;
  sanctionedLoadMW: number; // MW from form
  monthlyBilledUnits: number; // kVAh
}): number {
  const cat = params.hv1Category === 'b' ? 'b' : 'a';
  const isAt11kV = params.voltageLevel === '11';
  const rates = isAt11kV ? HV1_TARIFF[cat].at11kV : HV1_TARIFF[cat].above11kV;
  // Sanctioned load is captured in MW on dashboard; convert to kVA (≈ 1000 kVA per MW)
  const sanctionedLoadKva = params.sanctionedLoadMW * 1000;
  return rates.fixed * sanctionedLoadKva + rates.energy * params.monthlyBilledUnits;
}
