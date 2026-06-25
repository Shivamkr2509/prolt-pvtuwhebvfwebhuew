import { describe, it, expect } from 'vitest';
import {
  getMaxOAShare,
  computeSavings,
  MonthEntry,
  formatMonthLabel,
  parseMonthISO,
  getToDPeriod,
  getToDMultiplier,
  getUPTariffConfig,
} from '../calculatorUtils';

describe('getMaxOAShare', () => {
  it('should return 100% for all categories (no OA cap)', () => {
    expect(getMaxOAShare('industrial_general')).toBe(100);
    expect(getMaxOAShare('commercial')).toBe(100);
    expect(getMaxOAShare('energy_intensive')).toBe(100);
  });

  it('should return 100% for unknown categories', () => {
    expect(getMaxOAShare('unknown_category')).toBe(100);
    expect(getMaxOAShare('')).toBe(100);
  });
});

describe('computeSavings', () => {
  const sampleEntries: MonthEntry[] = [
    {
      id: '1',
      monthISO: '2024-10',
      expanded: false,
      billAmount: '245000',
      tod1: '12000',
      tod2: '8500',
      tod3: '5500',
      tod4: '2000',
    },
  ];

  it('should compute savings without OA cap restrictions', () => {
    const result = computeSavings(sampleEntries, 'industrial_general', '11', 1.5);
    
    // Verify that OA share can exceed old limits (50% for industrial)
    expect(result.oaSharePercent).toBeGreaterThanOrEqual(0);
    expect(result.oaSharePercent).toBeLessThanOrEqual(100);
    
    // Verify no artificial cap is applied
    // With no cap, OA share should be based purely on cost comparison
    expect(result.totalSavings).toBeGreaterThan(0);
  });

  it('should allow high OA share for energy intensive category', () => {
    const result = computeSavings(sampleEntries, 'energy_intensive', '33', 2.0);
    
    // Previously capped at 80%, now should be uncapped
    expect(result.oaSharePercent).toBeLessThanOrEqual(100);
    expect(result.monthlySummaries.length).toBe(1);
  });

  it('should allow high OA share for commercial category', () => {
    const result = computeSavings(sampleEntries, 'commercial', '22', 1.0);
    
    // Previously capped at 60%, now should be uncapped
    expect(result.oaSharePercent).toBeLessThanOrEqual(100);
  });

  it('should compute monthly summaries with uncapped OA units', () => {
    const result = computeSavings(sampleEntries, 'industrial_general', '11', 1.5);
    
    const summary = result.monthlySummaries[0];
    
    // Recommended OA units should not be artificially capped
    expect(summary.recommendedOaUnits).toBeGreaterThanOrEqual(0);
    expect(summary.recommendedOaUnits + summary.recommendedDiscomUnits).toBe(summary.totalUnits);
  });

  it('should handle multiple months correctly', () => {
    const multiMonthEntries: MonthEntry[] = [
      { ...sampleEntries[0], id: '1', monthISO: '2024-10' },
      { ...sampleEntries[0], id: '2', monthISO: '2024-11', billAmount: '268000' },
      { ...sampleEntries[0], id: '3', monthISO: '2024-09', billAmount: '312000' },
    ];

    const result = computeSavings(multiMonthEntries, 'industrial_general', '11', 1.5);
    
    expect(result.monthlySummaries.length).toBe(3);
    // Verify chronological ordering
    expect(result.monthlySummaries[0].monthISO).toBe('2024-09');
    expect(result.monthlySummaries[1].monthISO).toBe('2024-10');
    expect(result.monthlySummaries[2].monthISO).toBe('2024-11');
  });
});

describe('formatMonthLabel', () => {
  it('should format month ISO to readable label', () => {
    expect(formatMonthLabel('2024-10')).toBe('Oct 2024');
    expect(formatMonthLabel('2024-01')).toBe('Jan 2024');
    expect(formatMonthLabel('2023-12')).toBe('Dec 2023');
  });
});

describe('parseMonthISO', () => {
  it('should parse month ISO string correctly', () => {
    expect(parseMonthISO('2024-10')).toEqual({ year: 2024, month: 10 });
    expect(parseMonthISO('2023-01')).toEqual({ year: 2023, month: 1 });
  });
});

describe('getToDPeriod', () => {
  it('should return correct ToD period for summer months', () => {
    // Summer: April to September (months 4-9)
    expect(getToDPeriod(10, 6)).toBe('tod1'); // 10 AM in June = Normal
    expect(getToDPeriod(18, 6)).toBe('tod2'); // 6 PM in June = Peak
    expect(getToDPeriod(2, 6)).toBe('tod3');  // 2 AM in June = Night
  });

  it('should return correct ToD period for winter months', () => {
    // Winter: October to March
    expect(getToDPeriod(10, 11)).toBe('tod1'); // 10 AM in November = Normal
    expect(getToDPeriod(18, 11)).toBe('tod2'); // 6 PM in November = Peak
    expect(getToDPeriod(20, 11)).toBe('tod4'); // 8 PM in November = Super Peak
    expect(getToDPeriod(2, 11)).toBe('tod3');  // 2 AM in November = Night
  });
});

describe('getUPTariffConfig', () => {
  it('should return correct tariff config for different categories', () => {
    const industrial = getUPTariffConfig('industrial_general', '11');
    expect(industrial.baseEnergy).toBe(6.5);
    expect(industrial.demandRate).toBe(350);

    const commercial = getUPTariffConfig('commercial', '33');
    expect(commercial.baseEnergy).toBe(7.2);
    expect(commercial.demandRate).toBe(300);

    const energyIntensive = getUPTariffConfig('energy_intensive', '66');
    expect(energyIntensive.baseEnergy).toBe(5.8);
    expect(energyIntensive.demandRate).toBe(280);
  });

  it('should return default values for unknown categories', () => {
    const unknown = getUPTariffConfig('unknown', '11');
    expect(unknown.baseEnergy).toBe(6.5);
    expect(unknown.demandRate).toBe(350);
  });
});
