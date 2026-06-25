import { useState, useEffect } from "react";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Plus, Wallet, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { SettlementKPICards } from "./SettlementKPICards";
import { AddTransactionModal } from "./AddTransactionModal";
import { LedgerTable } from "./LedgerTable";
import { StatementView } from "./StatementView";
import { SettlementAlerts } from "./SettlementAlerts";
import { TraderLedgerEntry, NewLedgerEntry, SettlementKPIs } from "./types";
import { calculateKPIs, calculateRunningBalances } from "./utils";

interface SettlementDashboardProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  profileId: string | null;
}

export const SettlementDashboard = ({
  open,
  onOpenChange,
  profileId,
}: SettlementDashboardProps) => {
  const [entries, setEntries] = useState<TraderLedgerEntry[]>([]);
  const [kpis, setKpis] = useState<SettlementKPIs>({
    totalPaid: 0,
    totalUtilized: 0,
    currentBalance: 0,
    avgDailySpend: 0,
    daysOfBalanceLeft: null,
    lastPaymentDate: null,
    lastTransactionDate: null,
    unitsBoughtMTD: 0,
  });
  const [isLoading, setIsLoading] = useState(false);
  const [addModalOpen, setAddModalOpen] = useState(false);

  // Fetch entries when opened
  useEffect(() => {
    if (open && profileId) {
      fetchEntries();
    }
  }, [open, profileId]);

  const fetchEntries = async () => {
    if (!profileId) return;
    
    setIsLoading(true);
    try {
      const { data, error } = await supabase
        .from('trader_ledger_entries')
        .select('*')
        .eq('profile_id', profileId)
        .order('entry_date', { ascending: true });

      if (error) throw error;

      // Calculate running balances
      const entriesWithBalance = calculateRunningBalances(data as TraderLedgerEntry[] || []);
      setEntries(entriesWithBalance);
      setKpis(calculateKPIs(entriesWithBalance));
    } catch (error) {
      console.error('Error fetching ledger entries:', error);
      toast.error('Failed to load settlement data');
    } finally {
      setIsLoading(false);
    }
  };

  const handleAddEntry = async (newEntry: NewLedgerEntry) => {
    if (!profileId) return;

    try {
      // Calculate running balance for the new entry
      const currentKpis = calculateKPIs(entries);
      let newBalance = currentKpis.currentBalance;
      if (newEntry.entry_type === 'credit') {
        newBalance += newEntry.amount;
      } else {
        newBalance -= newEntry.amount;
      }

      const { error } = await supabase
        .from('trader_ledger_entries')
        .insert({
          profile_id: profileId,
          entry_date: newEntry.entry_date,
          entry_type: newEntry.entry_type,
          amount: newEntry.amount,
          reference_number: newEntry.reference_number || null,
          remarks: newEntry.remarks || null,
          status: newEntry.status,
          running_balance: newBalance,
        });

      if (error) throw error;

      toast.success('Transaction added successfully');
      fetchEntries(); // Refresh data
    } catch (error) {
      console.error('Error adding entry:', error);
      toast.error('Failed to add transaction');
    }
  };

  const handleDeleteEntry = async (id: string) => {
    try {
      const { error } = await supabase
        .from('trader_ledger_entries')
        .delete()
        .eq('id', id);

      if (error) throw error;

      toast.success('Transaction deleted');
      fetchEntries(); // Refresh and recalculate balances
    } catch (error) {
      console.error('Error deleting entry:', error);
      toast.error('Failed to delete transaction');
    }
  };

  return (
    <>
      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetContent side="right" className="w-full sm:max-w-2xl lg:max-w-4xl p-0">
          <SheetHeader className="p-6 pb-4 border-b">
            <div className="flex items-center justify-between">
              <div>
                <SheetTitle className="flex items-center gap-2">
                  <Wallet className="w-5 h-5" />
                  Settlement Summary
                </SheetTitle>
                <SheetDescription>
                  View payments made to your trader and how they've been utilized
                </SheetDescription>
              </div>
              <Button
                variant="ghost"
                size="icon"
                onClick={fetchEntries}
                disabled={isLoading}
              >
                <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
              </Button>
            </div>
          </SheetHeader>

          <ScrollArea className="h-[calc(100vh-100px)]">
            <div className="p-6 space-y-6">
              {/* KPI Cards */}
              <SettlementKPICards kpis={kpis} />

              {/* Add Transaction Button */}
              <div className="flex justify-end">
                <Button onClick={() => setAddModalOpen(true)}>
                  <Plus className="w-4 h-4 mr-2" />
                  Add Transaction
                </Button>
              </div>

              {/* Ledger Table */}
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-base">Transaction Ledger</CardTitle>
                </CardHeader>
                <CardContent>
                  {isLoading ? (
                    <div className="flex items-center justify-center py-8">
                      <RefreshCw className="w-6 h-6 animate-spin text-muted-foreground" />
                    </div>
                  ) : (
                    <LedgerTable
                      entries={entries}
                      onDelete={handleDeleteEntry}
                    />
                  )}
                </CardContent>
              </Card>

              {/* Statement View */}
              <StatementView entries={entries} />

              {/* Alerts & Insights */}
              <SettlementAlerts kpis={kpis} />
            </div>
          </ScrollArea>
        </SheetContent>
      </Sheet>

      {/* Add Transaction Modal */}
      <AddTransactionModal
        open={addModalOpen}
        onOpenChange={setAddModalOpen}
        onSubmit={handleAddEntry}
      />
    </>
  );
};
