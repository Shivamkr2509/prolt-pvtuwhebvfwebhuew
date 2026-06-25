// Insights Engine - Determines which insights to show based on upload type

export type UploadType = 'discom_and_oa' | 'discom_only' | 'tod_only';

export interface CostBreakdownSubItem {
  name: string;
  value: number;
  unit?: 'kWh' | 'rate';
}

export interface CostBreakdownItem {
  name: string;
  value: number;
  color: string;
  tooltip: string;
  subItems?: CostBreakdownSubItem[];
}

export interface HeatmapCell {
  hour: number;
  day: number;
  price: number;
  consumption: number;
  isHighConsumption: boolean;
}

export interface SankeyNode {
  name: string;
  value: number;
}

export interface SankeyLink {
  source: string;
  target: string;
  value: number;
}

export interface AssumedData {
  totalBill: number;
  actualBill: number;
  possibleBill: number;
  oaPercent: number;
  discomPercent: number;
  recommendedOaPercent: number;
  sanctionedLoad: number;
  estimatedMaxDemand: number;
  fixedChargePerUnit: number;
  tod1: number;
  tod2: number;
  tod3: number;
  tod4: number;
  currentRate: number;
  isEstimated: boolean;
  estimationReason: string;
}

// Determine upload type from wizard data
export function detectUploadType(
  hasDiscomBills: boolean,
  hasOaBills: boolean,
  hasTodData: boolean
): UploadType {
  if (hasDiscomBills && hasOaBills) return 'discom_and_oa';
  if (hasDiscomBills) return 'discom_only';
  return 'tod_only';
}

// Generate assumed data when inputs are missing
export function generateAssumedData(params: {
  sanctionedLoad?: number;
  workingHours?: number;
  category?: string;
  voltageLevel?: string;
  hasTodData?: boolean;
  hasDiscomBill?: boolean;
  hasOaBill?: boolean;
  tod1?: number;
  tod2?: number;
  tod3?: number;
  tod4?: number;
  billAmount?: number;
}): AssumedData {
  const {
    sanctionedLoad = 1,
    workingHours = 8,
    category = 'industrial_general',
    voltageLevel = '11',
    hasTodData = false,
    hasDiscomBill = false,
    hasOaBill = false,
    tod1 = 0,
    tod2 = 0,
    tod3 = 0,
    tod4 = 0,
    billAmount = 0,
  } = params;

  let estimationReason = '';
  if (!hasDiscomBill && !hasOaBill && !hasTodData) {
    estimationReason = 'Using sample data to demonstrate Prolt capabilities. Upload bills or enter ToD values for accurate insights.';
  } else if (!hasOaBill && hasDiscomBill) {
    estimationReason = 'OA charges estimated using standard regional benchmarks and historical IEX patterns.';
  } else if (!hasDiscomBill && hasTodData) {
    estimationReason = 'DISCOM charges estimated using UP tariff schedule based on entered ToD distribution.';
  } else if (hasTodData && !hasDiscomBill && !hasOaBill) {
    estimationReason = 'Bill amounts estimated using entered ToD distribution and UP tariff benchmarks.';
  }

  const load = sanctionedLoad || 1;
  const hours = workingHours || 8;
  const monthlyConsumption = load * hours * 30 * 1000;

  const finalTod1 = tod1 > 0 ? tod1 : monthlyConsumption * 0.35;
  const finalTod2 = tod2 > 0 ? tod2 : monthlyConsumption * 0.25;
  const finalTod3 = tod3 > 0 ? tod3 : monthlyConsumption * 0.25;
  const finalTod4 = tod4 > 0 ? tod4 : monthlyConsumption * 0.15;

  const totalConsumption = finalTod1 + finalTod2 + finalTod3 + finalTod4;

  const categoryRates: Record<string, { base: number }> = {
    industrial_general: { base: 6.5 },
    commercial: { base: 7.2 },
    energy_intensive: { base: 5.8 },
  };
  const rates = categoryRates[category] || categoryRates.industrial_general;

  const estimatedDiscomBill = billAmount > 0 ? billAmount : totalConsumption * rates.base;
  const estimatedOaBill = totalConsumption * 4.5;
  const optimizedBill = estimatedDiscomBill * 0.85;

  const isEstimated = !hasDiscomBill || !hasOaBill || !hasTodData;
  const optimalOaPercent = 75;

  return {
    totalBill: estimatedDiscomBill,
    actualBill: estimatedDiscomBill,
    possibleBill: optimizedBill,
    oaPercent: hasOaBill ? 45 : optimalOaPercent * 0.7,
    discomPercent: hasOaBill ? 55 : 100 - optimalOaPercent * 0.7,
    recommendedOaPercent: optimalOaPercent,
    sanctionedLoad: load,
    estimatedMaxDemand: load * 0.75,
    fixedChargePerUnit: 350,
    tod1: finalTod1,
    tod2: finalTod2,
    tod3: finalTod3,
    tod4: finalTod4,
    currentRate: rates.base,
    isEstimated,
    estimationReason,
  };
}

// Global color tokens for energy source
export const OA_GREEN = 'hsl(142 55% 40%)';
export const DISCOM_BLUE = 'hsl(217 65% 50%)';

// Generate cost structure breakdown data — 5 DISCOM groups
export function generateCostBreakdown(
  totalBill: number,
  discomOnly: boolean = false,
  options?: { tariff?: 'HV-1' | 'HV-2'; consumedUnits?: number; ratePerUnit?: number }
): CostBreakdownItem[] {
  const energyTotal = totalBill * 0.42;
  const taxesTotal = totalBill * 0.12;
  const todSum = 277752 + 844971 + 770612 + 495895;
  const tariff = options?.tariff ?? 'HV-2';
  const isHV1 = tariff === 'HV-1';
  const consumedUnits = options?.consumedUnits ?? 0;
  const ratePerUnit = options?.ratePerUnit ?? (consumedUnits > 0 ? energyTotal / consumedUnits : 0);

  const energySubItems = isHV1
    ? [
        { name: 'Consumed Units', value: consumedUnits, unit: 'kWh' as const },
        { name: 'Rate per Unit', value: ratePerUnit, unit: 'rate' as const },
        { name: 'Energy Charges', value: energyTotal },
      ]
    : [
        { name: 'TOD-1', value: energyTotal * (277752 / todSum) },
        { name: 'TOD-2', value: energyTotal * (844971 / todSum) },
        { name: 'TOD-3', value: energyTotal * (770612 / todSum) },
        { name: 'TOD-4', value: energyTotal * (495895 / todSum) },
      ];

  return [
    {
      name: 'Energy Charges',
      value: energyTotal,
      color: 'hsl(217 65% 50%)',
      tooltip: isHV1 ? 'Energy charge calculation' : 'TOD Charges Breakdown',
      subItems: energySubItems,
    },
    {
      name: 'Demand & Fixed',
      value: totalBill * 0.22,
      color: 'hsl(217 65% 55%)',
      tooltip: 'Capacity and contract-related costs including demand charges.',
      subItems: [
        { name: 'Demand Charges', value: totalBill * 0.14 },
        { name: 'Minimum Charges', value: totalBill * 0.08 },
      ],
    },
    {
      name: 'Penalties & Adjustments',
      value: totalBill * 0.11,
      color: 'hsl(217 65% 65%)',
      tooltip: 'Penalties for exceeding demand or low power factor, and late payment surcharges.',
      subItems: [
        { name: 'Excess Demand Penalty', value: totalBill * 0.04 },
        { name: 'Low PF Surcharge', value: totalBill * 0.04 },
        { name: 'LPSC', value: totalBill * 0.03 },
      ],
    },
    {
      name: 'Miscellaneous',
      value: totalBill * 0.13 + taxesTotal,
      color: 'hsl(217 65% 70%)',
      tooltip: 'Other operational charges and adjustments.',
      subItems: [
        { name: 'LT Metering Surcharge', value: totalBill * 0.04 },
        { name: 'Misc Charges', value: totalBill * 0.05 },
        { name: 'Green Energy Charges', value: totalBill * 0.04 },
        // Aggregated Government & Taxes (Electricity Duty + CGST + SGST + TCS + TDS)
        { name: 'Government & Taxes', value: taxesTotal },
      ],
    },
  ];
}

// Generate heatmap data for slot-level visualization
export function generateHeatmapData(month: number, avgConsumption: number): HeatmapCell[] {
  const cells: HeatmapCell[] = [];
  const daysInMonth = new Date(2024, month, 0).getDate();
  
  for (let day = 1; day <= Math.min(daysInMonth, 7); day++) {
    for (let hour = 0; hour < 24; hour++) {
      let price = 3.5;
      if (hour >= 6 && hour < 10) price = 4.5;
      if (hour >= 17 && hour < 22) price = 6.0;
      if (hour >= 22 || hour < 6) price = 2.8;
      
      price *= (0.9 + Math.random() * 0.2);
      
      let consumption = avgConsumption / 24;
      if (hour >= 9 && hour < 17) consumption *= 1.5;
      if (hour >= 22 || hour < 6) consumption *= 0.3;
      
      const isHighConsumption = consumption > (avgConsumption / 24) * 1.3;
      
      cells.push({ hour, day, price, consumption, isHighConsumption });
    }
  }
  
  return cells;
}

// Calculate shiftability index based on ToD distribution
export function calculateShiftabilityIndex(
  tod1: number,
  tod2: number,
  tod3: number,
  tod4: number
): number {
  const total = tod1 + tod2 + tod3 + tod4;
  if (total === 0) return 50;
  
  const peakShare = (tod2 + tod4) / total;
  const offPeakShare = tod3 / total;
  
  const score = Math.round((offPeakShare * 0.3 + (1 - peakShare) * 0.7) * 100);
  return Math.min(100, Math.max(0, score));
}

// Calculate load utilization percentage
export function calculateLoadUtilization(
  actualMaxDemand: number,
  sanctionedLoad: number
): { utilization: number; status: 'under' | 'optimal' | 'over' } {
  if (sanctionedLoad === 0) return { utilization: 0, status: 'under' };
  
  const utilization = (actualMaxDemand / sanctionedLoad) * 100;
  
  let status: 'under' | 'optimal' | 'over' = 'optimal';
  if (utilization < 60) status = 'under';
  if (utilization > 90) status = 'over';
  
  return { utilization: Math.round(utilization), status };
}

// Generate Sankey diagram data for OA settlement
export function generateSankeyData(totalBill: number): { nodes: SankeyNode[]; links: SankeyLink[] } {
  return {
    nodes: [
      { name: 'DISCOM Bill', value: totalBill * 0.6 },
      { name: 'OA Energy', value: totalBill * 0.25 },
      { name: 'Transmission', value: totalBill * 0.15 },
      { name: 'Consumer Bill', value: totalBill },
    ],
    links: [
      { source: 'DISCOM Bill', target: 'Consumer Bill', value: totalBill * 0.6 },
      { source: 'OA Energy', target: 'Consumer Bill', value: totalBill * 0.25 },
      { source: 'Transmission', target: 'Consumer Bill', value: totalBill * 0.15 },
    ],
  };
}
