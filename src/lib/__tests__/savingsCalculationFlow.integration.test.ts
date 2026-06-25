import { describe, it, expect, beforeEach } from 'vitest';
import {
  computeSavings,
  MonthEntry,
  getMaxOAShare,
  formatMonthLabel,
} from '../calculatorUtils';
import { ParsedBillData, ParsedOABillData, FileMapping } from '@/components/savings-assistant/types';

/**
 * Integration tests for the full savings calculation flow
 * Tests the complete path from parsed file data to final savings results
 */

describe('Savings Calculation Integration Flow', () => {
  // Simulate parsed DISCOM bill data
  const parsedDiscomData: ParsedBillData = {
    tod1: '12500',
    tod2: '8200',
    tod3: '5800',
    tod4: '2100',
    billAmount: '245000',
  };

  // Simulate parsed OA bill data
  const parsedOaData: ParsedOABillData = {
    slots: [
      { deliveryDate: '2024-10-01', periodStart: '00:00', periodEnd: '00:15', qtyMw: 2.5, rateMwh: 3500, amount: 145.83 },
      { deliveryDate: '2024-10-01', periodStart: '00:15', periodEnd: '00:30', qtyMw: 2.4, rateMwh: 3480, amount: 139.20 },
      { deliveryDate: '2024-10-01', periodStart: '00:30', periodEnd: '00:45', qtyMw: 2.3, rateMwh: 3450, amount: 132.25 },
    ],
    totalMwh: 50,
    totalSpend: 175000,
    totalUnits: 50000,
  };

  describe('End-to-end calculation with DISCOM data only', () => {
    it('should calculate savings correctly from DISCOM bill data', () => {
      const entries: MonthEntry[] = [{
        id: '1',
        monthISO: '2024-10',
        expanded: false,
        billAmount: parsedDiscomData.billAmount,
        tod1: parsedDiscomData.tod1,
        tod2: parsedDiscomData.tod2,
        tod3: parsedDiscomData.tod3,
        tod4: parsedDiscomData.tod4,
      }];

      const result = computeSavings(entries, 'industrial_general', '11', 1.5);

      // Verify result structure
      expect(result).toHaveProperty('totalActualCost');
      expect(result).toHaveProperty('totalRecCost');
      expect(result).toHaveProperty('totalSavings');
      expect(result).toHaveProperty('monthlySummaries');
      expect(result).toHaveProperty('slotData');

      // Verify savings are positive (OA should be cheaper in some slots)
      expect(result.totalSavings).toBeGreaterThan(0);
      
      // Verify total units match input
      const expectedUnits = 12500 + 8200 + 5800 + 2100;
      expect(result.totalUnits).toBe(expectedUnits);
      
      // Verify calibration to actual bill amount
      expect(result.totalActualCost).toBe(245000);
    });

    it('should handle multi-month data correctly', () => {
      const entries: MonthEntry[] = [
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
        {
          id: '2',
          monthISO: '2024-11',
          expanded: false,
          billAmount: '268000',
          tod1: '13500',
          tod2: '9200',
          tod3: '6100',
          tod4: '2300',
        },
        {
          id: '3',
          monthISO: '2024-09',
          expanded: false,
          billAmount: '312000',
          tod1: '15000',
          tod2: '11000',
          tod3: '7000',
          tod4: '0', // No ToD4 in summer
        },
      ];

      const result = computeSavings(entries, 'industrial_general', '11', 1.5);

      // Verify monthly summaries are sorted chronologically
      expect(result.monthlySummaries.length).toBe(3);
      expect(result.monthlySummaries[0].monthISO).toBe('2024-09');
      expect(result.monthlySummaries[1].monthISO).toBe('2024-10');
      expect(result.monthlySummaries[2].monthISO).toBe('2024-11');

      // Verify total actual cost matches sum of bills
      expect(result.totalActualCost).toBe(245000 + 268000 + 312000);
    });
  });

  describe('OA cap removal verification', () => {
    it('should allow 100% OA for industrial_general (previously 50%)', () => {
      const maxOA = getMaxOAShare('industrial_general');
      expect(maxOA).toBe(100);

      const entries: MonthEntry[] = [{
        id: '1',
        monthISO: '2024-10',
        expanded: false,
        billAmount: '100000',
        tod1: '5000',
        tod2: '3000',
        tod3: '4000', // High off-peak usage
        tod4: '1000',
      }];

      const result = computeSavings(entries, 'industrial_general', '11', 1.0);
      
      // OA share should not be artificially capped
      // Can now exceed old 50% limit
      expect(result.oaSharePercent).toBeLessThanOrEqual(100);
    });

    it('should allow 100% OA for commercial (previously 60%)', () => {
      const maxOA = getMaxOAShare('commercial');
      expect(maxOA).toBe(100);
    });

    it('should allow 100% OA for energy_intensive (previously 80%)', () => {
      const maxOA = getMaxOAShare('energy_intensive');
      expect(maxOA).toBe(100);
    });
  });

  describe('File mapping to calculation flow', () => {
    it('should correctly map parsed file data to MonthEntry format', () => {
      // Simulate file mapping after parsing
      const fileMapping: FileMapping = {
        id: '1',
        file: new File([''], 'discom_oct2024.csv'),
        detectedMonth: '2024-10',
        selectedMonth: '2024-10',
        fileType: 'discom',
        hasDiscomBill: true,
        hasOaBill: false,
        parsedData: parsedDiscomData,
      };

      // Transform to MonthEntry (as done in the actual flow)
      const monthEntry: MonthEntry = {
        id: fileMapping.id,
        monthISO: fileMapping.selectedMonth,
        expanded: false,
        billAmount: fileMapping.parsedData?.billAmount || '',
        tod1: fileMapping.parsedData?.tod1 || '',
        tod2: fileMapping.parsedData?.tod2 || '',
        tod3: fileMapping.parsedData?.tod3 || '',
        tod4: fileMapping.parsedData?.tod4 || '',
      };

      const result = computeSavings([monthEntry], 'industrial_general', '11', 1.5);

      expect(result.totalActualCost).toBe(245000);
      expect(result.monthlySummaries[0].monthLabel).toBe('Oct 2024');
    });

    it('should handle merged DISCOM + OA file mapping', () => {
      // Simulate merged file mapping (both DISCOM and OA for same month)
      const mergedMapping: FileMapping = {
        id: '1',
        file: new File([''], 'merged_oct2024.csv'),
        detectedMonth: '2024-10',
        selectedMonth: '2024-10',
        fileType: 'discom', // Primary type
        hasDiscomBill: true,
        hasOaBill: true,
        parsedData: parsedDiscomData,
        parsedOaData: parsedOaData,
      };

      // Verify both data sources are present
      expect(mergedMapping.hasDiscomBill).toBe(true);
      expect(mergedMapping.hasOaBill).toBe(true);
      expect(mergedMapping.parsedData).toBeDefined();
      expect(mergedMapping.parsedOaData).toBeDefined();

      // Transform to MonthEntry
      const monthEntry: MonthEntry = {
        id: mergedMapping.id,
        monthISO: mergedMapping.selectedMonth,
        expanded: false,
        billAmount: mergedMapping.parsedData?.billAmount || '',
        tod1: mergedMapping.parsedData?.tod1 || '',
        tod2: mergedMapping.parsedData?.tod2 || '',
        tod3: mergedMapping.parsedData?.tod3 || '',
        tod4: mergedMapping.parsedData?.tod4 || '',
      };

      const result = computeSavings([monthEntry], 'industrial_general', '11', 1.5);

      expect(result.totalActualCost).toBe(245000);
      // When OA bill is present, actual OA units should be tracked
      // This is handled separately in the Calculator page
    });
  });

  describe('Result display data validation', () => {
    it('should produce valid data for chart rendering', () => {
      const entries: MonthEntry[] = [{
        id: '1',
        monthISO: '2024-10',
        expanded: false,
        billAmount: '245000',
        tod1: '12000',
        tod2: '8500',
        tod3: '5500',
        tod4: '2000',
      }];

      const result = computeSavings(entries, 'industrial_general', '11', 1.5);

      // Verify monthly summary has all required fields for charts
      const summary = result.monthlySummaries[0];
      expect(summary).toHaveProperty('monthLabel');
      expect(summary).toHaveProperty('actualCost');
      expect(summary).toHaveProperty('recCost');
      expect(summary).toHaveProperty('savings');
      expect(summary).toHaveProperty('savingsPercent');
      expect(summary).toHaveProperty('oaShare');
      expect(summary).toHaveProperty('totalUnits');
      expect(summary).toHaveProperty('actualOaUnits');
      expect(summary).toHaveProperty('actualDiscomUnits');
      expect(summary).toHaveProperty('recommendedOaUnits');
      expect(summary).toHaveProperty('recommendedDiscomUnits');

      // Verify units breakdown sums to total
      expect(summary.recommendedOaUnits + summary.recommendedDiscomUnits).toBe(summary.totalUnits);
    });

    it('should generate valid slot data for detailed breakdown', () => {
      const entries: MonthEntry[] = [{
        id: '1',
        monthISO: '2024-10',
        expanded: false,
        billAmount: '245000',
        tod1: '12000',
        tod2: '8500',
        tod3: '5500',
        tod4: '2000',
      }];

      const result = computeSavings(entries, 'industrial_general', '11', 1.5);

      // Verify slot data structure
      expect(result.slotData.length).toBeGreaterThan(0);
      
      const slot = result.slotData[0];
      expect(slot).toHaveProperty('month');
      expect(slot).toHaveProperty('date');
      expect(slot).toHaveProperty('hour');
      expect(slot).toHaveProperty('block');
      expect(slot).toHaveProperty('interval');
      expect(slot).toHaveProperty('slot_kwh');
      expect(slot).toHaveProperty('actual_source');
      expect(slot).toHaveProperty('actual_cost');
      expect(slot).toHaveProperty('pred_price_kwh');
      expect(slot).toHaveProperty('rec_source');
      expect(slot).toHaveProperty('rec_cost');
      expect(slot).toHaveProperty('discom_rate');
      expect(slot).toHaveProperty('slot_saving');
    });
  });

  describe('Edge cases and error handling', () => {
    it('should handle empty ToD values gracefully', () => {
      const entries: MonthEntry[] = [{
        id: '1',
        monthISO: '2024-10',
        expanded: false,
        billAmount: '0',
        tod1: '0',
        tod2: '0',
        tod3: '0',
        tod4: '0',
      }];

      const result = computeSavings(entries, 'industrial_general', '11', 1.5);

      expect(result.totalUnits).toBe(0);
      expect(result.monthlySummaries.length).toBe(0); // Empty months are skipped
    });

    it('should handle missing bill amount', () => {
      const entries: MonthEntry[] = [{
        id: '1',
        monthISO: '2024-10',
        expanded: false,
        billAmount: '', // Empty
        tod1: '12000',
        tod2: '8500',
        tod3: '5500',
        tod4: '2000',
      }];

      const result = computeSavings(entries, 'industrial_general', '11', 1.5);

      // Should still calculate based on tariff rates
      expect(result.totalUnits).toBe(28000);
      expect(result.totalSavings).toBeGreaterThan(0);
    });

    it('should handle very large consumption values', () => {
      const entries: MonthEntry[] = [{
        id: '1',
        monthISO: '2024-10',
        expanded: false,
        billAmount: '50000000', // 5 Crore
        tod1: '500000',
        tod2: '350000',
        tod3: '250000',
        tod4: '100000',
      }];

      const result = computeSavings(entries, 'energy_intensive', '220', 50);

      expect(result.totalUnits).toBe(1200000);
      expect(result.totalActualCost).toBe(50000000);
    });
  });
});
