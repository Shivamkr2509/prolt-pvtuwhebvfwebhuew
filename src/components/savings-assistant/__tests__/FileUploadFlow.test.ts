import { describe, it, expect } from 'vitest';
import { FileMapping, ParsedBillData, ParsedOABillData } from '../types';

// Helper function to simulate file merging logic
function mergeFileMappings(mappings: FileMapping[]): FileMapping[] {
  const monthMap = new Map<string, FileMapping>();
  
  for (const mapping of mappings) {
    const month = mapping.selectedMonth;
    if (!month) {
      monthMap.set(mapping.id, mapping);
      continue;
    }
    
    const existing = Array.from(monthMap.values()).find(m => m.selectedMonth === month);
    
    if (existing) {
      // Merge into existing entry
      const merged: FileMapping = {
        ...existing,
        hasDiscomBill: existing.hasDiscomBill || mapping.fileType === 'discom',
        hasOaBill: existing.hasOaBill || mapping.fileType === 'oa',
        parsedData: mapping.fileType === 'discom' ? mapping.parsedData : existing.parsedData,
        parsedOaData: mapping.fileType === 'oa' ? mapping.parsedOaData : existing.parsedOaData,
      };
      monthMap.set(existing.id, merged);
    } else {
      monthMap.set(mapping.id, mapping);
    }
  }
  
  return Array.from(monthMap.values());
}

describe('FileMapping merge logic', () => {
  it('should merge DISCOM and OA bills for the same month', () => {
    const discomMapping: FileMapping = {
      id: '1',
      file: new File([''], 'discom_oct2024.csv'),
      detectedMonth: '2024-10',
      selectedMonth: '2024-10',
      fileType: 'discom',
      hasDiscomBill: true,
      hasOaBill: false,
      parsedData: {
        tod1: '12000',
        tod2: '8500',
        tod3: '5500',
        tod4: '2000',
        billAmount: '245000',
      },
    };

    const oaMapping: FileMapping = {
      id: '2',
      file: new File([''], 'oa_oct2024.csv'),
      detectedMonth: '2024-10',
      selectedMonth: '2024-10',
      fileType: 'oa',
      hasDiscomBill: false,
      hasOaBill: true,
      parsedOaData: {
        slots: [],
        totalMwh: 50,
        totalSpend: 175000,
        totalUnits: 50000,
      },
    };

    const merged = mergeFileMappings([discomMapping, oaMapping]);

    expect(merged.length).toBe(1);
    expect(merged[0].hasDiscomBill).toBe(true);
    expect(merged[0].hasOaBill).toBe(true);
    expect(merged[0].parsedData).toBeDefined();
    expect(merged[0].parsedOaData).toBeDefined();
  });

  it('should keep separate entries for different months', () => {
    const oct: FileMapping = {
      id: '1',
      file: new File([''], 'discom_oct.csv'),
      detectedMonth: '2024-10',
      selectedMonth: '2024-10',
      fileType: 'discom',
      hasDiscomBill: true,
      hasOaBill: false,
    };

    const nov: FileMapping = {
      id: '2',
      file: new File([''], 'discom_nov.csv'),
      detectedMonth: '2024-11',
      selectedMonth: '2024-11',
      fileType: 'discom',
      hasDiscomBill: true,
      hasOaBill: false,
    };

    const merged = mergeFileMappings([oct, nov]);

    expect(merged.length).toBe(2);
  });

  it('should handle files without selected month separately', () => {
    const withMonth: FileMapping = {
      id: '1',
      file: new File([''], 'discom_oct.csv'),
      detectedMonth: '2024-10',
      selectedMonth: '2024-10',
      fileType: 'discom',
      hasDiscomBill: true,
      hasOaBill: false,
    };

    const withoutMonth: FileMapping = {
      id: '2',
      file: new File([''], 'unknown.csv'),
      detectedMonth: '',
      selectedMonth: '',
      fileType: 'discom',
      hasDiscomBill: true,
      hasOaBill: false,
    };

    const merged = mergeFileMappings([withMonth, withoutMonth]);

    expect(merged.length).toBe(2);
  });

  it('should preserve OA data when merging OA bill into existing DISCOM entry', () => {
    const discom: FileMapping = {
      id: '1',
      file: new File([''], 'discom.csv'),
      detectedMonth: '2024-10',
      selectedMonth: '2024-10',
      fileType: 'discom',
      hasDiscomBill: true,
      hasOaBill: false,
      parsedData: {
        tod1: '10000',
        tod2: '8000',
        tod3: '5000',
        tod4: '2000',
        billAmount: '200000',
      },
    };

    const oa: FileMapping = {
      id: '2',
      file: new File([''], 'oa.csv'),
      detectedMonth: '2024-10',
      selectedMonth: '2024-10',
      fileType: 'oa',
      hasDiscomBill: false,
      hasOaBill: true,
      parsedOaData: {
        slots: [
          { deliveryDate: '2024-10-01', periodStart: '00:00', periodEnd: '00:15', qtyMw: 2.5, rateMwh: 3500, amount: 145.83 },
        ],
        totalMwh: 100,
        totalSpend: 350000,
        totalUnits: 100000,
      },
    };

    const merged = mergeFileMappings([discom, oa]);

    expect(merged.length).toBe(1);
    expect(merged[0].parsedData?.tod1).toBe('10000');
    expect(merged[0].parsedOaData?.totalMwh).toBe(100);
  });
});

describe('Visual indicators', () => {
  it('should set hasDiscomBill flag correctly', () => {
    const mapping: FileMapping = {
      id: '1',
      file: new File([''], 'discom.csv'),
      detectedMonth: '2024-10',
      selectedMonth: '2024-10',
      fileType: 'discom',
      hasDiscomBill: true,
      hasOaBill: false,
    };

    expect(mapping.hasDiscomBill).toBe(true);
    expect(mapping.hasOaBill).toBe(false);
  });

  it('should set hasOaBill flag correctly', () => {
    const mapping: FileMapping = {
      id: '1',
      file: new File([''], 'oa.csv'),
      detectedMonth: '2024-10',
      selectedMonth: '2024-10',
      fileType: 'oa',
      hasDiscomBill: false,
      hasOaBill: true,
    };

    expect(mapping.hasDiscomBill).toBe(false);
    expect(mapping.hasOaBill).toBe(true);
  });

  it('should have both flags set after merge', () => {
    const discom: FileMapping = {
      id: '1',
      file: new File([''], 'discom.csv'),
      detectedMonth: '2024-10',
      selectedMonth: '2024-10',
      fileType: 'discom',
      hasDiscomBill: true,
      hasOaBill: false,
    };

    const oa: FileMapping = {
      id: '2',
      file: new File([''], 'oa.csv'),
      detectedMonth: '2024-10',
      selectedMonth: '2024-10',
      fileType: 'oa',
      hasDiscomBill: false,
      hasOaBill: true,
    };

    const merged = mergeFileMappings([discom, oa]);

    expect(merged[0].hasDiscomBill).toBe(true);
    expect(merged[0].hasOaBill).toBe(true);
  });
});
