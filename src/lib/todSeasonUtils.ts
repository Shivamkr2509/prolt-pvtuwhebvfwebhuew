// Season-based ToD slot definitions

export type Season = 'summer' | 'winter';

export interface TodSlot {
  label: string;       // e.g. "ToD-1 (Off Peak – 05:00–10:00)"
  shortLabel: string;  // e.g. "ToD-1 (Off Peak)"
  chartLabel: string;  // e.g. "ToD1 (Off Peak, 05-10h)"
  name: string;        // e.g. "Off Peak"
  startHour: number;
  endHour: number;
  timeRange: string;   // e.g. "05:00–10:00"
}

export function getSeasonFromMonth(monthISO: string): Season {
  const month = parseInt(monthISO.split('-')[1], 10); // 1-12
  // Summer: Apr(4) to Sep(9), Winter: Oct(10) to Mar(3)
  return month >= 4 && month <= 9 ? 'summer' : 'winter';
}

export function getTodSlots(monthISO: string): TodSlot[] {
  const season = getSeasonFromMonth(monthISO);

  if (season === 'summer') {
    return [
      { label: 'ToD-1 (Off Peak – 05:00–10:00)', shortLabel: 'ToD-1 (Off Peak)', chartLabel: 'ToD1 (Off Peak, 05-10h)', name: 'Off Peak', startHour: 5, endHour: 10, timeRange: '05:00–10:00' },
      { label: 'ToD-2 (Normal – 10:00–19:00)', shortLabel: 'ToD-2 (Normal)', chartLabel: 'ToD2 (Normal, 10-19h)', name: 'Normal', startHour: 10, endHour: 19, timeRange: '10:00–19:00' },
      { label: 'ToD-3 (Peak – 19:00–03:00)', shortLabel: 'ToD-3 (Peak)', chartLabel: 'ToD3 (Peak, 19-03h)', name: 'Peak', startHour: 19, endHour: 3, timeRange: '19:00–03:00' },
      { label: 'ToD-4 (Normal – 03:00–05:00)', shortLabel: 'ToD-4 (Normal)', chartLabel: 'ToD4 (Normal, 03-05h)', name: 'Normal', startHour: 3, endHour: 5, timeRange: '03:00–05:00' },
    ];
  } else {
    return [
      { label: 'ToD-1 (Normal – 05:00–11:00)', shortLabel: 'ToD-1 (Normal)', chartLabel: 'ToD1 (Normal, 05-11h)', name: 'Normal', startHour: 5, endHour: 11, timeRange: '05:00–11:00' },
      { label: 'ToD-2 (Normal – 11:00–17:00)', shortLabel: 'ToD-2 (Normal)', chartLabel: 'ToD2 (Normal, 11-17h)', name: 'Normal', startHour: 11, endHour: 17, timeRange: '11:00–17:00' },
      { label: 'ToD-3 (Peak – 17:00–23:00)', shortLabel: 'ToD-3 (Peak)', chartLabel: 'ToD3 (Peak, 17-23h)', name: 'Peak', startHour: 17, endHour: 23, timeRange: '17:00–23:00' },
      { label: 'ToD-4 (Off-Peak – 23:00–05:00)', shortLabel: 'ToD-4 (Off-Peak)', chartLabel: 'ToD4 (Off-Peak, 23-05h)', name: 'Off-Peak', startHour: 23, endHour: 5, timeRange: '23:00–05:00' },
    ];
  }
}

/** Check if an hour falls within a ToD slot (handles overnight spans) */
export function isHourInSlot(hour: number, startHour: number, endHour: number): boolean {
  if (startHour < endHour) {
    return hour >= startHour && hour < endHour;
  } else {
    // Overnight span (e.g. 19-03 or 23-05)
    return hour >= startHour || hour < endHour;
  }
}

/** Get number of hours in a slot */
export function getSlotHours(startHour: number, endHour: number): number {
  if (startHour < endHour) return endHour - startHour;
  return (24 - startHour) + endHour;
}
