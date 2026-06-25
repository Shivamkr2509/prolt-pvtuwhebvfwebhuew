// Tech Employee Command Center – Mock Data
// All data is deterministic pseudo-random seeded by customer ID + month

import { getCustomers, type CustomerRecord } from "./employeeMockData";

/* ─── Customer Metrics (extends existing CustomerRecord) ─── */

export interface CustomerMetrics {
  customerId: string;
  companyName: string;
  location: string;
  sanctionedLoadKVA: number;
  energyTradedMU: number;
  moneySpent: number;
  moneySaved: number;
  opportunityLost: number;
  isActive: boolean;
}

const seedNum = (s: string): number =>
  s.split("").reduce((a, c) => a + c.charCodeAt(0), 0);

export const getCustomerMetrics = (month: string): CustomerMetrics[] => {
  const customers = getCustomers();
  return customers.map((c) => {
    const s = seedNum(c.id + month);
    const energy = +(0.8 + (s % 50) * 0.12).toFixed(3);
    const spent = Math.round(energy * (3.8 + (s % 10) * 0.2) * 1e6);
    const saved = Math.round(50000 + (s % 400) * 1000);
    const opp = Math.round(saved * (0.15 + (s % 20) * 0.02));
    return {
      customerId: c.id,
      companyName: c.companyName,
      location: c.location,
      sanctionedLoadKVA: c.sanctionedLoadKVA,
      energyTradedMU: energy,
      moneySpent: spent,
      moneySaved: saved,
      opportunityLost: opp,
      isActive: s % 5 !== 0,
    };
  });
};

/* ─── Dashboard KPI aggregates ─── */

export interface DashboardKPIs {
  totalCustomers: number;
  activeCustomers: number;
  inactiveCustomers: number;
  mau: number;
  totalEnergyMTD: number;
  uniqueTradingCustomers: number;
  totalMonetaryMTD: number;
}

export const getDashboardKPIs = (month: string): DashboardKPIs => {
  const metrics = getCustomerMetrics(month);
  const active = metrics.filter((m) => m.isActive);
  return {
    totalCustomers: metrics.length,
    activeCustomers: active.length,
    inactiveCustomers: metrics.length - active.length,
    mau: Math.min(active.length, metrics.length - 1),
    totalEnergyMTD: +metrics.reduce((s, m) => s + m.energyTradedMU, 0).toFixed(3),
    uniqueTradingCustomers: active.length,
    totalMonetaryMTD: metrics.reduce((s, m) => s + m.moneySpent, 0),
  };
};

/* ─── Daily analytics for a single customer (for modal charts) ─── */

export interface DailyAnalyticsPoint {
  date: string;
  energyTraded: number;
  moneySpent: number;
  moneySaved: number;
  opportunityLost: number;
}

export const getCustomerDailyAnalytics = (
  customerId: string,
  month: string
): DailyAnalyticsPoint[] => {
  const [year, m] = month.split("-").map(Number);
  const daysInMonth = new Date(year, m, 0).getDate();
  const points: DailyAnalyticsPoint[] = [];

  for (let d = 1; d <= daysInMonth; d++) {
    const s = seedNum(`${customerId}${month}${d}`);
    const energy = +(0.02 + (s % 30) * 0.005).toFixed(4);
    const spent = Math.round(energy * (3.5 + (s % 8) * 0.3) * 1e6);
    const saved = Math.round(1500 + (s % 60) * 100);
    const opp = Math.round(saved * (0.1 + (s % 15) * 0.02));
    points.push({
      date: `${year}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`,
      energyTraded: energy,
      moneySpent: spent,
      moneySaved: saved,
      opportunityLost: opp,
    });
  }
  return points;
};

/* ─── MCP 96-slot data ─── */

export interface MCPSlot {
  slot: number; // 1-96
  time: string; // "00:00 - 00:15"
  price: number | null; // null = data gap
}

export const getMCPSlots = (date: string): MCPSlot[] => {
  const slots: MCPSlot[] = [];
  for (let i = 0; i < 96; i++) {
    const hr = Math.floor(i / 4);
    const mn = (i % 4) * 15;
    const endMn = mn + 15;
    const endHr = endMn === 60 ? hr + 1 : hr;
    const time = `${String(hr).padStart(2, "0")}:${String(mn).padStart(2, "0")} - ${String(endHr % 24).padStart(2, "0")}:${String(endMn % 60).padStart(2, "0")}`;
    const s = seedNum(date + String(i));
    const hasGap = s % 17 === 0; // ~6% gap rate
    slots.push({
      slot: i + 1,
      time,
      price: hasGap ? null : +(2.5 + (s % 80) * 0.08).toFixed(2),
    });
  }
  return slots;
};

/* ─── Landed Cost Parameters ─── */

export interface LandedCostParams {
  state: string;
  ctuCharges: number;
  stuCharges: number;
  distributionWheeling: number;
  crossSubsidy: number;
  istsLosses: number;
  stuLosses: number;
  wheelingLosses: number;
}

const LANDED_COST_KEY = "techLandedCostParams";

const defaultParams: LandedCostParams[] = [
  { state: "Uttar Pradesh", ctuCharges: 0.42, stuCharges: 0.35, distributionWheeling: 1.20, crossSubsidy: 1.58, istsLosses: 3.50, stuLosses: 4.00, wheelingLosses: 7.50 },
  { state: "Haryana", ctuCharges: 0.40, stuCharges: 0.38, distributionWheeling: 1.15, crossSubsidy: 1.45, istsLosses: 3.20, stuLosses: 3.80, wheelingLosses: 7.00 },
  { state: "Gujarat", ctuCharges: 0.45, stuCharges: 0.30, distributionWheeling: 1.10, crossSubsidy: 1.30, istsLosses: 3.00, stuLosses: 3.50, wheelingLosses: 6.50 },
  { state: "Rajasthan", ctuCharges: 0.48, stuCharges: 0.40, distributionWheeling: 1.25, crossSubsidy: 1.65, istsLosses: 3.80, stuLosses: 4.20, wheelingLosses: 8.00 },
  { state: "Maharashtra", ctuCharges: 0.44, stuCharges: 0.36, distributionWheeling: 1.18, crossSubsidy: 1.50, istsLosses: 3.40, stuLosses: 3.90, wheelingLosses: 7.20 },
  { state: "Tamil Nadu", ctuCharges: 0.46, stuCharges: 0.34, distributionWheeling: 1.22, crossSubsidy: 1.55, istsLosses: 3.60, stuLosses: 4.10, wheelingLosses: 7.80 },
  { state: "Telangana", ctuCharges: 0.43, stuCharges: 0.33, distributionWheeling: 1.12, crossSubsidy: 1.40, istsLosses: 3.10, stuLosses: 3.60, wheelingLosses: 6.80 },
  { state: "Punjab", ctuCharges: 0.41, stuCharges: 0.37, distributionWheeling: 1.08, crossSubsidy: 1.35, istsLosses: 3.00, stuLosses: 3.40, wheelingLosses: 6.40 },
];

export const getLandedCostParams = (): LandedCostParams[] => {
  const data = localStorage.getItem(LANDED_COST_KEY);
  if (data) return JSON.parse(data);
  localStorage.setItem(LANDED_COST_KEY, JSON.stringify(defaultParams));
  return defaultParams;
};

export const saveLandedCostParams = (params: LandedCostParams[]) => {
  localStorage.setItem(LANDED_COST_KEY, JSON.stringify(params));
};

/* ─── IEX Exchange Fee (global) ─── */

const IEX_FEE_KEY = "techIEXFee";

export const getIEXFee = (): number => {
  const data = localStorage.getItem(IEX_FEE_KEY);
  return data ? parseFloat(data) : 0.04;
};

export const saveIEXFee = (fee: number) => {
  localStorage.setItem(IEX_FEE_KEY, String(fee));
};

/* ─── TOD Rates ─── */

export interface TODSlotRate {
  slotName: string;
  timeRange: string;
  rate: number;
}

export interface TODConfig {
  state: string;
  season: "summer" | "winter";
  slots: TODSlotRate[];
  year?: number;
}

const TOD_KEY = "techTODRates";
const TOD_HISTORY_KEY = "techTODHistory";

const defaultTOD: TODConfig[] = [
  { state: "Uttar Pradesh", season: "summer", slots: [
    { slotName: "TOD 1 (Peak)", timeRange: "06:00 - 09:00 & 18:00 - 22:00", rate: 7.85 },
    { slotName: "TOD 2 (Normal)", timeRange: "09:00 - 18:00", rate: 6.50 },
    { slotName: "TOD 3 (Off-Peak)", timeRange: "22:00 - 06:00", rate: 5.20 },
    { slotName: "TOD 4 (Super Off-Peak)", timeRange: "00:00 - 05:00", rate: 4.10 },
  ]},
  { state: "Uttar Pradesh", season: "winter", slots: [
    { slotName: "TOD 1 (Peak)", timeRange: "06:00 - 09:00 & 17:00 - 21:00", rate: 7.45 },
    { slotName: "TOD 2 (Normal)", timeRange: "09:00 - 17:00", rate: 6.20 },
    { slotName: "TOD 3 (Off-Peak)", timeRange: "21:00 - 06:00", rate: 5.00 },
    { slotName: "TOD 4 (Super Off-Peak)", timeRange: "00:00 - 05:00", rate: 3.90 },
  ]},
  { state: "Haryana", season: "summer", slots: [
    { slotName: "TOD 1 (Peak)", timeRange: "06:00 - 10:00 & 18:00 - 22:00", rate: 8.10 },
    { slotName: "TOD 2 (Normal)", timeRange: "10:00 - 18:00", rate: 6.80 },
    { slotName: "TOD 3 (Off-Peak)", timeRange: "22:00 - 06:00", rate: 5.40 },
    { slotName: "TOD 4 (Super Off-Peak)", timeRange: "01:00 - 05:00", rate: 4.30 },
  ]},
  { state: "Haryana", season: "winter", slots: [
    { slotName: "TOD 1 (Peak)", timeRange: "06:00 - 09:00 & 17:00 - 21:00", rate: 7.70 },
    { slotName: "TOD 2 (Normal)", timeRange: "09:00 - 17:00", rate: 6.50 },
    { slotName: "TOD 3 (Off-Peak)", timeRange: "21:00 - 06:00", rate: 5.10 },
    { slotName: "TOD 4 (Super Off-Peak)", timeRange: "01:00 - 05:00", rate: 4.00 },
  ]},
];

export const getTODConfigs = (): TODConfig[] => {
  const data = localStorage.getItem(TOD_KEY);
  if (data) return JSON.parse(data);
  localStorage.setItem(TOD_KEY, JSON.stringify(defaultTOD));
  return defaultTOD;
};

export const saveTODConfigs = (configs: TODConfig[]) => {
  localStorage.setItem(TOD_KEY, JSON.stringify(configs));
};

/* ─── Historical TOD Rates (3-Year) ─── */

const generateHistoricalSeed = (state: string, season: string, year: number): TODConfig => {
  const s = seedNum(`${state}${season}${year}`);
  const baseRate = 5.0 + (s % 30) * 0.1;
  return {
    state,
    season: season as "summer" | "winter",
    year,
    slots: [
      { slotName: "TOD 1 (Peak)", timeRange: "06:00 - 09:00 & 18:00 - 22:00", rate: +(baseRate + 2.0 + (s % 10) * 0.05).toFixed(2) },
      { slotName: "TOD 2 (Normal)", timeRange: "09:00 - 18:00", rate: +(baseRate + 0.8 + (s % 8) * 0.05).toFixed(2) },
      { slotName: "TOD 3 (Off-Peak)", timeRange: "22:00 - 06:00", rate: +(baseRate - 0.5 + (s % 6) * 0.05).toFixed(2) },
      { slotName: "TOD 4 (Super Off-Peak)", timeRange: "00:00 - 05:00", rate: +(baseRate - 1.2 + (s % 5) * 0.05).toFixed(2) },
    ],
  };
};

export const getHistoricalTODConfigs = (state: string, season: "summer" | "winter", year: number): TODConfig | null => {
  const data = localStorage.getItem(TOD_HISTORY_KEY);
  const all: TODConfig[] = data ? JSON.parse(data) : [];
  const found = all.find((t) => t.state === state && t.season === season && t.year === year);
  if (found) return found;

  // Generate seed data if not found
  const generated = generateHistoricalSeed(state, season, year);
  all.push(generated);
  localStorage.setItem(TOD_HISTORY_KEY, JSON.stringify(all));
  return generated;
};

export const saveHistoricalTODConfig = (config: TODConfig) => {
  const data = localStorage.getItem(TOD_HISTORY_KEY);
  const all: TODConfig[] = data ? JSON.parse(data) : [];
  const idx = all.findIndex((t) => t.state === config.state && t.season === config.season && t.year === config.year);
  if (idx >= 0) {
    all[idx] = config;
  } else {
    all.push(config);
  }
  localStorage.setItem(TOD_HISTORY_KEY, JSON.stringify(all));
};

/* ─── Bill Calculation Constants ─── */

export interface BillCalcConstants {
  state: string;
  demandCharges: number;
  electricityDuty: number;
  excessDemandPenaltyMultiple: number;
  lowPFSurchargeMultiple: number;
  ltMeteringEnergySurcharge: number;
  miscChargesPercent: number;
}

const BILL_CONST_KEY = "techBillCalcConstants";

const defaultBillConsts: BillCalcConstants[] = [
  { state: "Uttar Pradesh", demandCharges: 350, electricityDuty: 0.05, excessDemandPenaltyMultiple: 2.0, lowPFSurchargeMultiple: 1.5, ltMeteringEnergySurcharge: 0.02, miscChargesPercent: 1.5 },
  { state: "Haryana", demandCharges: 380, electricityDuty: 0.06, excessDemandPenaltyMultiple: 2.5, lowPFSurchargeMultiple: 1.8, ltMeteringEnergySurcharge: 0.03, miscChargesPercent: 2.0 },
];

export const getBillCalcConstants = (): BillCalcConstants[] => {
  const data = localStorage.getItem(BILL_CONST_KEY);
  if (data) return JSON.parse(data);
  localStorage.setItem(BILL_CONST_KEY, JSON.stringify(defaultBillConsts));
  return defaultBillConsts;
};

export const saveBillCalcConstants = (consts: BillCalcConstants[]) => {
  localStorage.setItem(BILL_CONST_KEY, JSON.stringify(consts));
};

/* ─── Available months for time filter ─── */

export const getAvailableMonths = (): string[] => [
  "2026-02", "2026-01", "2025-12", "2025-11", "2025-10", "2025-09",
];

/* ─── Trading States (dynamic, Tech-managed) ─── */

const TRADING_STATES_KEY = "techTradingStates";

const DEFAULT_TRADING_STATES = ["Uttar Pradesh", "Haryana", "Gujarat", "Rajasthan", "Maharashtra", "Tamil Nadu", "Telangana", "Punjab"];

export const getTradingStates = (): string[] => {
  const data = localStorage.getItem(TRADING_STATES_KEY);
  if (data) return JSON.parse(data);
  localStorage.setItem(TRADING_STATES_KEY, JSON.stringify(DEFAULT_TRADING_STATES));
  return [...DEFAULT_TRADING_STATES];
};

export const addTradingState = (state: string) => {
  const states = getTradingStates();
  if (!states.includes(state)) {
    states.push(state);
    localStorage.setItem(TRADING_STATES_KEY, JSON.stringify(states));
  }
};

export const removeTradingState = (state: string) => {
  const states = getTradingStates().filter((s) => s !== state);
  localStorage.setItem(TRADING_STATES_KEY, JSON.stringify(states));
};

/** @deprecated Use getTradingStates() instead */
export const getAvailableStates = (): string[] => getTradingStates();

/* ─── Historical Landed Cost Parameters (3-Year) ─── */

const LANDED_COST_HISTORY_KEY = "techLandedCostHistory";

export interface HistoricalLandedCostEntry {
  state: string;
  year: number;
  params: Omit<LandedCostParams, "state">;
}

const generateHistoricalLandedCost = (state: string, year: number): HistoricalLandedCostEntry => {
  const s = seedNum(`${state}lc${year}`);
  return {
    state, year,
    params: {
      ctuCharges: +(0.30 + (s % 20) * 0.02).toFixed(2),
      stuCharges: +(0.25 + (s % 18) * 0.02).toFixed(2),
      distributionWheeling: +(0.90 + (s % 25) * 0.02).toFixed(2),
      crossSubsidy: +(1.10 + (s % 30) * 0.02).toFixed(2),
      istsLosses: +(2.5 + (s % 15) * 0.1).toFixed(2) as unknown as number,
      stuLosses: +(2.8 + (s % 12) * 0.1).toFixed(2) as unknown as number,
      wheelingLosses: +(5.5 + (s % 20) * 0.15).toFixed(2) as unknown as number,
    },
  };
};

export const getHistoricalLandedCost = (state: string, year: number): HistoricalLandedCostEntry => {
  const data = localStorage.getItem(LANDED_COST_HISTORY_KEY);
  const all: HistoricalLandedCostEntry[] = data ? JSON.parse(data) : [];
  const found = all.find((e) => e.state === state && e.year === year);
  if (found) return found;
  const generated = generateHistoricalLandedCost(state, year);
  all.push(generated);
  localStorage.setItem(LANDED_COST_HISTORY_KEY, JSON.stringify(all));
  return generated;
};

export const saveHistoricalLandedCost = (entry: HistoricalLandedCostEntry) => {
  const data = localStorage.getItem(LANDED_COST_HISTORY_KEY);
  const all: HistoricalLandedCostEntry[] = data ? JSON.parse(data) : [];
  const idx = all.findIndex((e) => e.state === entry.state && e.year === entry.year);
  if (idx >= 0) all[idx] = entry; else all.push(entry);
  localStorage.setItem(LANDED_COST_HISTORY_KEY, JSON.stringify(all));
};

/* ─── Historical IEX Fee (3-Year) ─── */

const IEX_FEE_HISTORY_KEY = "techIEXFeeHistory";

export interface HistoricalIEXFee { year: number; fee: number; }

const generateHistoricalIEXFee = (year: number): number => {
  const s = seedNum(`iex${year}`);
  return +(0.02 + (s % 10) * 0.005).toFixed(3);
};

export const getHistoricalIEXFees = (): HistoricalIEXFee[] => {
  const data = localStorage.getItem(IEX_FEE_HISTORY_KEY);
  if (data) return JSON.parse(data);
  const currentYear = new Date().getFullYear();
  const defaults: HistoricalIEXFee[] = [
    { year: currentYear - 1, fee: generateHistoricalIEXFee(currentYear - 1) },
    { year: currentYear - 2, fee: generateHistoricalIEXFee(currentYear - 2) },
    { year: currentYear - 3, fee: generateHistoricalIEXFee(currentYear - 3) },
  ];
  localStorage.setItem(IEX_FEE_HISTORY_KEY, JSON.stringify(defaults));
  return defaults;
};

export const saveHistoricalIEXFees = (fees: HistoricalIEXFee[]) => {
  localStorage.setItem(IEX_FEE_HISTORY_KEY, JSON.stringify(fees));
};

/* ─── Historical Bill Calculation Constants (3-Year) ─── */

const BILL_CONST_HISTORY_KEY = "techBillCalcHistory";

export interface HistoricalBillCalcEntry {
  state: string;
  year: number;
  constants: Omit<BillCalcConstants, "state">;
}

const generateHistoricalBillCalc = (state: string, year: number): HistoricalBillCalcEntry => {
  const s = seedNum(`${state}bc${year}`);
  return {
    state, year,
    constants: {
      demandCharges: 280 + (s % 120),
      electricityDuty: +(0.03 + (s % 5) * 0.01).toFixed(2) as unknown as number,
      excessDemandPenaltyMultiple: +(1.5 + (s % 10) * 0.1).toFixed(1) as unknown as number,
      lowPFSurchargeMultiple: +(1.2 + (s % 8) * 0.1).toFixed(1) as unknown as number,
      ltMeteringEnergySurcharge: +(0.01 + (s % 5) * 0.005).toFixed(3) as unknown as number,
      miscChargesPercent: +(1.0 + (s % 10) * 0.2).toFixed(1) as unknown as number,
    },
  };
};

export const getHistoricalBillCalc = (state: string, year: number): HistoricalBillCalcEntry => {
  const data = localStorage.getItem(BILL_CONST_HISTORY_KEY);
  const all: HistoricalBillCalcEntry[] = data ? JSON.parse(data) : [];
  const found = all.find((e) => e.state === state && e.year === year);
  if (found) return found;
  const generated = generateHistoricalBillCalc(state, year);
  all.push(generated);
  localStorage.setItem(BILL_CONST_HISTORY_KEY, JSON.stringify(all));
  return generated;
};

export const saveHistoricalBillCalc = (entry: HistoricalBillCalcEntry) => {
  const data = localStorage.getItem(BILL_CONST_HISTORY_KEY);
  const all: HistoricalBillCalcEntry[] = data ? JSON.parse(data) : [];
  const idx = all.findIndex((e) => e.state === entry.state && e.year === entry.year);
  if (idx >= 0) all[idx] = entry; else all.push(entry);
  localStorage.setItem(BILL_CONST_HISTORY_KEY, JSON.stringify(all));
};

/* ─────────────────────────────────────────────────────────────────
   Tariff-aware Parameter Revisions (append-only)
   Phase 2: HV-1/HV-2 tariffs, supply types, update frequencies,
   FPPA charges, and unified audit-log feed.
   ───────────────────────────────────────────────────────────────── */

export type TariffType = "HV-1" | "HV-2";
export type SupplyType = "11kV" | "33kV" | "66kV" | "132kV";
export type HV1SupplyType = "11kV" | "Above 11kV";
export type UpdateFrequency = "weekly" | "monthly" | "annually";

export type LandedParamName =
  | "ctuCharges" | "stuCharges" | "distributionWheeling" | "crossSubsidy"
  | "istsLosses" | "stuLosses" | "wheelingLosses" | "fppaCharges";

export interface LandedParamMeta {
  key: LandedParamName;
  label: string;
  unit: string;
  freq: UpdateFrequency;
  isPercent?: boolean;
  na132kV?: boolean; // forced to 0 for 132kV supply
}

export const LANDED_PARAM_REGISTRY: LandedParamMeta[] = [
  { key: "ctuCharges",          label: "CTU Charges",            unit: "₹/kWh", freq: "monthly"   },
  { key: "stuCharges",          label: "STU Charges",            unit: "₹/kWh", freq: "annually"  },
  { key: "distributionWheeling",label: "Distribution/Wheeling",  unit: "₹/kWh", freq: "annually", na132kV: true },
  { key: "crossSubsidy",        label: "Cross Subsidy",          unit: "₹/kWh", freq: "annually"  },
  { key: "istsLosses",          label: "ISTS Losses",            unit: "%",     freq: "weekly",   isPercent: true },
  { key: "stuLosses",           label: "STU Losses",             unit: "%",     freq: "annually", isPercent: true },
  { key: "wheelingLosses",      label: "Wheeling Losses",        unit: "%",     freq: "annually", isPercent: true, na132kV: true },
  { key: "fppaCharges",         label: "FPPA Charges",           unit: "₹/kWh", freq: "monthly"   },
];

export interface ParameterRevision {
  id: string;
  module: "LandedCost" | "IEX" | "BillConstants" | "TOD" | "FPPA";
  state: string;
  tariffType?: TariffType;
  supplyType?: SupplyType | HV1SupplyType;
  parameterName: string;        // human label or key
  parameterKey?: string;        // machine key
  oldValue: number | string | null;
  newValue: number | string | null;
  effectiveFrom: string;        // ISO date (yyyy-mm-dd)
  updatedBy: string;
  updatedAt: string;            // ISO datetime
  remarks?: string;
}

const PARAM_REV_KEY = "techParameterRevisions";
const TOD_REV_KEY = "techTODRevisions";
const BILL_REV_KEY = "techBillRevisions";

const readJson = <T>(key: string): T[] => {
  try { return JSON.parse(localStorage.getItem(key) || "[]") as T[]; } catch { return []; }
};
const writeJson = (key: string, val: unknown) => localStorage.setItem(key, JSON.stringify(val));

const uid = () => `rev_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

export const appendParameterRevision = (entry: Omit<ParameterRevision, "id" | "updatedAt"> & { updatedAt?: string }) => {
  const all = readJson<ParameterRevision>(PARAM_REV_KEY);
  const row: ParameterRevision = { ...entry, id: uid(), updatedAt: entry.updatedAt || new Date().toISOString() };
  all.push(row);
  writeJson(PARAM_REV_KEY, all);
  return row;
};

export const getParameterRevisions = (filters?: Partial<Pick<ParameterRevision, "module" | "state" | "tariffType" | "supplyType" | "parameterKey" | "parameterName">>): ParameterRevision[] => {
  const all = readJson<ParameterRevision>(PARAM_REV_KEY);
  return all
    .filter((r) => !filters || Object.entries(filters).every(([k, v]) => v == null || (r as any)[k] === v))
    .sort((a, b) => (a.effectiveFrom < b.effectiveFrom ? 1 : -1));
};

export const getCurrentParameter = (
  state: string, tariffType: TariffType, supplyType: SupplyType | HV1SupplyType, parameterKey: LandedParamName
): number | null => {
  const meta = LANDED_PARAM_REGISTRY.find((m) => m.key === parameterKey);
  if (meta?.na132kV && supplyType === "132kV") return 0;
  const list = getParameterRevisions({ module: "LandedCost", state, tariffType, supplyType, parameterKey });
  if (list.length === 0) return null;
  const v = list[0].newValue;
  return typeof v === "number" ? v : (v == null ? null : parseFloat(String(v)));
};

/* ─── TOD Revisions ─── */

export interface TODRevision {
  id: string;
  state: string;
  tariffType: TariffType;
  supplyType: SupplyType | HV1SupplyType;
  season: "summer" | "winter";
  slots: TODSlotRate[];
  effectiveFrom: string;
  updatedBy: string;
  updatedAt: string;
  remarks?: string;
}

export const appendTODRevision = (entry: Omit<TODRevision, "id" | "updatedAt">) => {
  const all = readJson<TODRevision>(TOD_REV_KEY);
  const row: TODRevision = { ...entry, id: uid(), updatedAt: new Date().toISOString() };
  all.push(row);
  writeJson(TOD_REV_KEY, all);
  return row;
};

export const getTODRevisions = (filters?: Partial<Pick<TODRevision, "state" | "tariffType" | "supplyType" | "season">>): TODRevision[] => {
  const all = readJson<TODRevision>(TOD_REV_KEY);
  return all
    .filter((r) => !filters || Object.entries(filters).every(([k, v]) => v == null || (r as any)[k] === v))
    .sort((a, b) => (a.effectiveFrom < b.effectiveFrom ? 1 : -1));
};

export const getCurrentTOD = (state: string, tariffType: TariffType, supplyType: SupplyType | HV1SupplyType, season: "summer" | "winter"): TODSlotRate[] => {
  const list = getTODRevisions({ state, tariffType, supplyType, season });
  return list[0]?.slots || [];
};

/* ─── Bill Constants Revisions (incl. FPPA) ─── */

export interface BillConstantsRevision {
  id: string;
  state: string;
  tariffType: TariffType;
  supplyType: SupplyType | HV1SupplyType;
  fields: Record<string, number>;     // field key -> value snapshot
  effectiveFrom: string;
  updatedBy: string;
  updatedAt: string;
  remarks?: string;
}

export const appendBillConstantsRevision = (entry: Omit<BillConstantsRevision, "id" | "updatedAt">) => {
  const all = readJson<BillConstantsRevision>(BILL_REV_KEY);
  const row: BillConstantsRevision = { ...entry, id: uid(), updatedAt: new Date().toISOString() };
  all.push(row);
  writeJson(BILL_REV_KEY, all);
  return row;
};

export const getBillConstantsRevisions = (filters?: Partial<Pick<BillConstantsRevision, "state" | "tariffType" | "supplyType">>): BillConstantsRevision[] => {
  const all = readJson<BillConstantsRevision>(BILL_REV_KEY);
  return all
    .filter((r) => !filters || Object.entries(filters).every(([k, v]) => v == null || (r as any)[k] === v))
    .sort((a, b) => (a.effectiveFrom < b.effectiveFrom ? 1 : -1));
};

export const getCurrentBillConstants = (state: string, tariffType: TariffType, supplyType: SupplyType | HV1SupplyType): Record<string, number> | null => {
  const list = getBillConstantsRevisions({ state, tariffType, supplyType });
  return list[0]?.fields || null;
};

/* ─── HV-2 Demand/Energy default matrix ─── */

export const HV2_DEFAULTS: Record<SupplyType, { demandCharges: number; energyCharges: number }> = {
  "11kV":  { demandCharges: 300, energyCharges: 7.10 },
  "33kV":  { demandCharges: 290, energyCharges: 6.80 },
  "66kV":  { demandCharges: 290, energyCharges: 6.80 },
  "132kV": { demandCharges: 270, energyCharges: 6.40 },
  // ">132kV" handled separately if needed
};

/* ─── Validation ─── */

export interface ValidationResult { ok: boolean; error?: string; }

export const validateRevision = (
  newValue: number, isPercent: boolean | undefined,
  effectiveFrom: string,
  existingRevisions: { effectiveFrom: string }[]
): ValidationResult => {
  if (Number.isNaN(newValue)) return { ok: false, error: "Value must be a number" };
  if (newValue < 0) return { ok: false, error: "Value cannot be negative" };
  if (isPercent && newValue > 100) return { ok: false, error: "Percent cannot exceed 100" };
  if (existingRevisions.some((r) => r.effectiveFrom === effectiveFrom)) {
    return { ok: false, error: "A revision already exists for this effective date" };
  }
  return { ok: true };
};

export const validateTODNonOverlap = (slots: TODSlotRate[]): ValidationResult => {
  // Light check: ensure no two slots have identical timeRange
  const seen = new Set<string>();
  for (const s of slots) {
    if (seen.has(s.timeRange)) return { ok: false, error: `Overlapping TOD window: ${s.timeRange}` };
    seen.add(s.timeRange);
  }
  return { ok: true };
};

/* ─── Seed: deterministic 3-year revision backlog ─── */

const REV_SEED_FLAG = "techRevisionsSeededV2";

const isoDate = (d: Date) => d.toISOString().slice(0, 10);

const seedRevisions = () => {
  if (localStorage.getItem(REV_SEED_FLAG)) return;
  const states = ["Uttar Pradesh", "Haryana", "Gujarat", "Maharashtra"];
  const tariffs: TariffType[] = ["HV-1", "HV-2"];
  const supplies: SupplyType[] = ["11kV", "33kV", "66kV", "132kV"];
  const now = new Date();

  const params: ParameterRevision[] = [];

  states.forEach((st) => {
    tariffs.forEach((tar) => {
      supplies.forEach((sup) => {
        LANDED_PARAM_REGISTRY.forEach((meta) => {
          // Determine intervals
          let stepsBack: number[];
          if (meta.freq === "weekly") stepsBack = [0, 7, 14, 30, 60, 120, 240, 365];
          else if (meta.freq === "monthly") stepsBack = [0, 30, 60, 90, 180, 365, 730];
          else stepsBack = [0, 365, 730, 1095];

          let prev: number | null = null;
          [...stepsBack].reverse().forEach((daysAgo, idx) => {
            const d = new Date(now); d.setDate(d.getDate() - daysAgo);
            const seed = seedNum(`${st}${tar}${sup}${meta.key}${daysAgo}`);
            let val: number;
            if (meta.isPercent) val = +(2 + (seed % 80) * 0.05).toFixed(2);
            else val = +(0.20 + (seed % 100) * 0.025).toFixed(3);
            if (meta.na132kV && sup === "132kV") val = 0;
            params.push({
              id: uid(),
              module: "LandedCost",
              state: st, tariffType: tar, supplyType: sup,
              parameterName: meta.label, parameterKey: meta.key,
              oldValue: prev, newValue: val,
              effectiveFrom: isoDate(d),
              updatedBy: "system.seed",
              updatedAt: d.toISOString(),
              remarks: idx === stepsBack.length - 1 ? "Current value" : `${meta.freq} update`,
            });
            prev = val;
          });
        });
      });
    });
  });

  writeJson(PARAM_REV_KEY, params);
  localStorage.setItem(REV_SEED_FLAG, "1");
};

// Auto-seed on import (browser only)
if (typeof window !== "undefined") {
  try { seedRevisions(); } catch { /* noop */ }
}

/* ─── Unified audit feed for the Audit Logs screen ─── */

export interface UnifiedAuditRow {
  id: string;
  module: string;
  state: string;
  tariffType?: string;
  supplyType?: string;
  parameter: string;
  oldValue: string;
  newValue: string;
  changedBy: string;
  changedAt: string;     // ISO
  effectiveFrom: string; // yyyy-mm-dd
  remarks?: string;
}

export const getUnifiedAuditFeed = (): UnifiedAuditRow[] => {
  const rows: UnifiedAuditRow[] = [];

  readJson<ParameterRevision>(PARAM_REV_KEY).forEach((r) => rows.push({
    id: r.id, module: r.module, state: r.state,
    tariffType: r.tariffType, supplyType: r.supplyType as string | undefined,
    parameter: r.parameterName,
    oldValue: r.oldValue == null ? "—" : String(r.oldValue),
    newValue: r.newValue == null ? "—" : String(r.newValue),
    changedBy: r.updatedBy, changedAt: r.updatedAt,
    effectiveFrom: r.effectiveFrom, remarks: r.remarks,
  }));

  readJson<TODRevision>(TOD_REV_KEY).forEach((r) => rows.push({
    id: r.id, module: "TOD", state: r.state,
    tariffType: r.tariffType, supplyType: r.supplyType as string,
    parameter: `TOD ${r.season} (${r.slots.length} slots)`,
    oldValue: "—",
    newValue: r.slots.map((s) => `${s.slotName}:${s.rate}`).join(", "),
    changedBy: r.updatedBy, changedAt: r.updatedAt,
    effectiveFrom: r.effectiveFrom, remarks: r.remarks,
  }));

  readJson<BillConstantsRevision>(BILL_REV_KEY).forEach((r) => rows.push({
    id: r.id, module: "BillConstants", state: r.state,
    tariffType: r.tariffType, supplyType: r.supplyType as string,
    parameter: Object.keys(r.fields).join(", "),
    oldValue: "—",
    newValue: Object.entries(r.fields).map(([k, v]) => `${k}:${v}`).join(", "),
    changedBy: r.updatedBy, changedAt: r.updatedAt,
    effectiveFrom: r.effectiveFrom, remarks: r.remarks,
  }));

  return rows.sort((a, b) => (a.changedAt < b.changedAt ? 1 : -1));
};
