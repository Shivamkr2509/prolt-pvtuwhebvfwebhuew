import { TraderLedgerEntry, SettlementKPIs, StatementData } from './types';
import { format, subDays, parseISO, startOfMonth, endOfMonth, isWithinInterval, startOfDay } from 'date-fns';

// Parse units from remarks like "500 kWh purchased" or "Energy: 1.5 MWh"
export const parseUnitsFromRemarks = (remarks: string | null): number => {
  if (!remarks) return 0;
  
  // Try to match patterns like "500 kWh", "1.5 MWh", "2000 units"
  const kwhMatch = remarks.match(/(\d+(?:\.\d+)?)\s*kWh/i);
  const mwhMatch = remarks.match(/(\d+(?:\.\d+)?)\s*MWh/i);
  const unitsMatch = remarks.match(/(\d+(?:\.\d+)?)\s*units/i);
  
  if (mwhMatch) return parseFloat(mwhMatch[1]) * 1000; // Convert MWh to kWh
  if (kwhMatch) return parseFloat(kwhMatch[1]);
  if (unitsMatch) return parseFloat(unitsMatch[1]);
  
  return 0;
};

export const calculateKPIs = (entries: TraderLedgerEntry[]): SettlementKPIs => {
  const sortedEntries = [...entries].sort(
    (a, b) => new Date(a.entry_date).getTime() - new Date(b.entry_date).getTime()
  );

  const totalPaid = entries
    .filter(e => e.entry_type === 'credit')
    .reduce((sum, e) => sum + Number(e.amount), 0);

  const totalUtilized = entries
    .filter(e => e.entry_type === 'debit')
    .reduce((sum, e) => sum + Number(e.amount), 0);

  const currentBalance = totalPaid - totalUtilized;

  // Calculate average daily spend from last 30 days
  const thirtyDaysAgo = subDays(new Date(), 30);
  const recentDebits = entries.filter(
    e => e.entry_type === 'debit' && new Date(e.entry_date) >= thirtyDaysAgo
  );
  const last30DaysDebitTotal = recentDebits.reduce((sum, e) => sum + Number(e.amount), 0);
  const avgDailySpend = last30DaysDebitTotal / 30;

  // Days of balance left
  const daysOfBalanceLeft = avgDailySpend > 0 ? Math.floor(currentBalance / avgDailySpend) : null;

  // Last payment date (credit)
  const creditEntries = sortedEntries.filter(e => e.entry_type === 'credit');
  const lastPaymentDate = creditEntries.length > 0 
    ? creditEntries[creditEntries.length - 1].entry_date 
    : null;

  // Last transaction date (any)
  const lastTransactionDate = sortedEntries.length > 0 
    ? sortedEntries[sortedEntries.length - 1].entry_date 
    : null;

  // Calculate units bought month-to-date
  const now = new Date();
  const monthStart = startOfMonth(now);
  const monthEnd = endOfMonth(now);
  
  const mtdDebits = entries.filter(e => {
    if (e.entry_type !== 'debit') return false;
    const entryDate = new Date(e.entry_date);
    return isWithinInterval(entryDate, { start: monthStart, end: monthEnd });
  });
  
  const unitsBoughtMTD = mtdDebits.reduce((sum, e) => sum + parseUnitsFromRemarks(e.remarks), 0);

  return {
    totalPaid,
    totalUtilized,
    currentBalance,
    avgDailySpend,
    daysOfBalanceLeft,
    lastPaymentDate,
    lastTransactionDate,
    unitsBoughtMTD,
  };
};

export const calculateRunningBalances = (entries: TraderLedgerEntry[]): TraderLedgerEntry[] => {
  const sortedEntries = [...entries].sort(
    (a, b) => new Date(a.entry_date).getTime() - new Date(b.entry_date).getTime()
  );

  let balance = 0;
  return sortedEntries.map(entry => {
    if (entry.entry_type === 'credit') {
      balance += Number(entry.amount);
    } else {
      balance -= Number(entry.amount);
    }
    return { ...entry, running_balance: balance };
  });
};

export const getMonthlyStatement = (
  entries: TraderLedgerEntry[],
  month: Date
): StatementData => {
  const sortedEntries = [...entries].sort(
    (a, b) => new Date(a.entry_date).getTime() - new Date(b.entry_date).getTime()
  );

  const monthStart = startOfMonth(month);
  const monthEnd = endOfMonth(month);

  // Calculate opening balance (sum of all entries before this month)
  let openingBalance = 0;
  const entriesBeforeMonth = sortedEntries.filter(
    e => new Date(e.entry_date) < monthStart
  );
  entriesBeforeMonth.forEach(e => {
    if (e.entry_type === 'credit') openingBalance += Number(e.amount);
    else openingBalance -= Number(e.amount);
  });

  // Entries in this month
  const monthEntries = sortedEntries.filter(e => 
    isWithinInterval(new Date(e.entry_date), { start: monthStart, end: monthEnd })
  );

  const totalCredits = monthEntries
    .filter(e => e.entry_type === 'credit')
    .reduce((sum, e) => sum + Number(e.amount), 0);

  const totalDebits = monthEntries
    .filter(e => e.entry_type === 'debit')
    .reduce((sum, e) => sum + Number(e.amount), 0);

  const closingBalance = openingBalance + totalCredits - totalDebits;

  return {
    openingBalance,
    totalCredits,
    totalDebits,
    closingBalance,
    entries: monthEntries,
  };
};

export const getFYStatement = (
  entries: TraderLedgerEntry[],
  fyStartYear: number
): StatementData => {
  const sortedEntries = [...entries].sort(
    (a, b) => new Date(a.entry_date).getTime() - new Date(b.entry_date).getTime()
  );

  // FY runs from April 1st to March 31st
  const fyStart = new Date(fyStartYear, 3, 1); // April 1st
  const fyEnd = new Date(fyStartYear + 1, 2, 31, 23, 59, 59); // March 31st

  // Calculate opening balance (sum of all entries before FY)
  let openingBalance = 0;
  const entriesBeforeFY = sortedEntries.filter(
    e => new Date(e.entry_date) < fyStart
  );
  entriesBeforeFY.forEach(e => {
    if (e.entry_type === 'credit') openingBalance += Number(e.amount);
    else openingBalance -= Number(e.amount);
  });

  // Entries in this FY
  const fyEntries = sortedEntries.filter(e => {
    const entryDate = new Date(e.entry_date);
    return entryDate >= fyStart && entryDate <= fyEnd;
  });

  const totalCredits = fyEntries
    .filter(e => e.entry_type === 'credit')
    .reduce((sum, e) => sum + Number(e.amount), 0);

  const totalDebits = fyEntries
    .filter(e => e.entry_type === 'debit')
    .reduce((sum, e) => sum + Number(e.amount), 0);

  const closingBalance = openingBalance + totalCredits - totalDebits;

  return {
    openingBalance,
    totalCredits,
    totalDebits,
    closingBalance,
    entries: fyEntries,
  };
};

export const formatCurrency = (amount: number): string => {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
};

export const isLowBalance = (currentBalance: number, avgDailySpend: number): boolean => {
  if (avgDailySpend <= 0) return false;
  const threshold = avgDailySpend * 5; // 5 days worth
  return currentBalance < threshold;
};
