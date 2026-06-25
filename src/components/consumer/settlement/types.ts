export interface TraderLedgerEntry {
  id: string;
  profile_id: string;
  entry_date: string;
  entry_type: 'credit' | 'debit';
  amount: number;
  reference_number: string | null;
  remarks: string | null;
  status: 'pending' | 'confirmed';
  running_balance: number;
  created_at: string;
  updated_at: string;
}

export interface SettlementKPIs {
  totalPaid: number;
  totalUtilized: number;
  currentBalance: number;
  avgDailySpend: number;
  daysOfBalanceLeft: number | null;
  lastPaymentDate: string | null;
  lastTransactionDate: string | null;
  unitsBoughtMTD: number;
}

export interface StatementData {
  openingBalance: number;
  totalCredits: number;
  totalDebits: number;
  closingBalance: number;
  entries: TraderLedgerEntry[];
}

export interface NewLedgerEntry {
  entry_date: string;
  entry_type: 'credit' | 'debit';
  amount: number;
  reference_number?: string;
  remarks?: string;
  status: 'pending' | 'confirmed';
}
