import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ArrowLeft, Plus, Wallet, RefreshCw, HelpCircle, Settings, Info, Phone, FileText } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { isAuthenticated } from "@/lib/auth";
import { ThemeToggle } from "@/components/ThemeToggle";
import { ProltLogo } from "@/components/ProltLogo";
import { SettlementKPICards } from "@/components/consumer/settlement/SettlementKPICards";
import { AddTransactionModal } from "@/components/consumer/settlement/AddTransactionModal";
import { LedgerTable } from "@/components/consumer/settlement/LedgerTable";
import { StatementView } from "@/components/consumer/settlement/StatementView";
// InvoiceRepository moved to dedicated /invoices page
import { SettlementAlerts } from "@/components/consumer/settlement/SettlementAlerts";
import { TraderLedgerEntry, NewLedgerEntry, SettlementKPIs } from "@/components/consumer/settlement/types";
import { calculateKPIs, calculateRunningBalances } from "@/components/consumer/settlement/utils";

// Demo data for display
const generateDemoEntries = (): TraderLedgerEntry[] => {
  const demoData: Omit<TraderLedgerEntry, 'running_balance'>[] = [
    {
      id: 'demo-1',
      profile_id: 'demo',
      entry_date: '2025-12-15',
      entry_type: 'credit',
      amount: 500000,
      reference_number: 'UTR123456789012',
      remarks: 'Initial deposit for energy procurement',
      status: 'confirmed',
      created_at: '2025-12-15T10:00:00Z',
      updated_at: '2025-12-15T10:00:00Z',
    },
    {
      id: 'demo-2',
      profile_id: 'demo',
      entry_date: '2025-12-18',
      entry_type: 'debit',
      amount: 45000,
      reference_number: 'IEX-DAM-181225',
      remarks: 'DAM purchase - 500 units @ ₹9/unit',
      status: 'confirmed',
      created_at: '2025-12-18T14:30:00Z',
      updated_at: '2025-12-18T14:30:00Z',
    },
    {
      id: 'demo-3',
      profile_id: 'demo',
      entry_date: '2025-12-22',
      entry_type: 'debit',
      amount: 62000,
      reference_number: 'IEX-DAM-221225',
      remarks: 'DAM purchase - 620 units @ ₹10/unit',
      status: 'confirmed',
      created_at: '2025-12-22T09:15:00Z',
      updated_at: '2025-12-22T09:15:00Z',
    },
    {
      id: 'demo-4',
      profile_id: 'demo',
      entry_date: '2025-12-28',
      entry_type: 'debit',
      amount: 48500,
      reference_number: 'IEX-DAM-281225',
      remarks: 'DAM purchase - 485 units @ ₹10/unit',
      status: 'confirmed',
      created_at: '2025-12-28T11:00:00Z',
      updated_at: '2025-12-28T11:00:00Z',
    },
    {
      id: 'demo-5',
      profile_id: 'demo',
      entry_date: '2026-01-05',
      entry_type: 'credit',
      amount: 300000,
      reference_number: 'UTR987654321098',
      remarks: 'Top-up payment via NEFT',
      status: 'confirmed',
      created_at: '2026-01-05T16:45:00Z',
      updated_at: '2026-01-05T16:45:00Z',
    },
    {
      id: 'demo-6',
      profile_id: 'demo',
      entry_date: '2026-01-08',
      entry_type: 'debit',
      amount: 55000,
      reference_number: 'IEX-DAM-080126',
      remarks: 'DAM purchase - 500 units @ ₹11/unit',
      status: 'confirmed',
      created_at: '2026-01-08T10:30:00Z',
      updated_at: '2026-01-08T10:30:00Z',
    },
    {
      id: 'demo-7',
      profile_id: 'demo',
      entry_date: '2026-01-15',
      entry_type: 'debit',
      amount: 72000,
      reference_number: 'IEX-DAM-150126',
      remarks: 'DAM purchase - 600 units @ ₹12/unit',
      status: 'confirmed',
      created_at: '2026-01-15T08:20:00Z',
      updated_at: '2026-01-15T08:20:00Z',
    },
    {
      id: 'demo-8',
      profile_id: 'demo',
      entry_date: '2026-01-22',
      entry_type: 'debit',
      amount: 58000,
      reference_number: 'IEX-DAM-220126',
      remarks: 'DAM purchase - 580 units @ ₹10/unit',
      status: 'confirmed',
      created_at: '2026-01-22T13:00:00Z',
      updated_at: '2026-01-22T13:00:00Z',
    },
    {
      id: 'demo-9',
      profile_id: 'demo',
      entry_date: '2026-01-28',
      entry_type: 'credit',
      amount: 200000,
      reference_number: 'UTR456789012345',
      remarks: 'Monthly top-up',
      status: 'confirmed',
      created_at: '2026-01-28T09:00:00Z',
      updated_at: '2026-01-28T09:00:00Z',
    },
    {
      id: 'demo-10',
      profile_id: 'demo',
      entry_date: '2026-02-01',
      entry_type: 'debit',
      amount: 65000,
      reference_number: 'IEX-DAM-010226',
      remarks: 'DAM purchase - 650 units @ ₹10/unit',
      status: 'confirmed',
      created_at: '2026-02-01T11:30:00Z',
      updated_at: '2026-02-01T11:30:00Z',
    },
    {
      id: 'demo-11',
      profile_id: 'demo',
      entry_date: '2026-02-02',
      entry_type: 'debit',
      amount: 42000,
      reference_number: 'IEX-RTM-020226',
      remarks: 'RTM purchase - Peak hour',
      status: 'pending',
      created_at: '2026-02-02T18:00:00Z',
      updated_at: '2026-02-02T18:00:00Z',
    },
  ];

  return calculateRunningBalances(demoData as TraderLedgerEntry[]);
};

const Statements = () => {
  const navigate = useNavigate();
  const [profileId, setProfileId] = useState<string | null>(null);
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
  const [isLoading, setIsLoading] = useState(true);
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [isDemo, setIsDemo] = useState(false);
  // Check authentication and fetch profile
  useEffect(() => {
    const loadProfile = async () => {
      if (!isAuthenticated()) {
        navigate("/login", { replace: true });
        return;
      }

      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (user) {
          const { data: profileData } = await supabase
            .from("consumer_profiles")
            .select("id")
            .eq("user_id", user.id)
            .maybeSingle();

          if (profileData) {
            setProfileId(profileData.id);
          } else {
            // No profile, use demo data
            loadDemoData();
          }
        } else {
          // Not logged in, use demo data
          loadDemoData();
        }
      } catch (error) {
        console.error("Error fetching profile:", error);
        loadDemoData();
      }
    };

    loadProfile();
  }, [navigate]);

  const loadDemoData = () => {
    const demoEntries = generateDemoEntries();
    setEntries(demoEntries);
    setKpis(calculateKPIs(demoEntries));
    setIsDemo(true);
    setIsLoading(false);
  };

  // Fetch entries when profileId is available
  useEffect(() => {
    if (profileId) {
      fetchEntries();
    }
  }, [profileId]);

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

      // If no data from DB, load demo data
      if (!data || data.length === 0) {
        loadDemoData();
        return;
      }

      const entriesWithBalance = calculateRunningBalances(data as TraderLedgerEntry[]);
      setEntries(entriesWithBalance);
      setKpis(calculateKPIs(entriesWithBalance));
      setIsDemo(false);
    } catch (error) {
      console.error('Error fetching ledger entries:', error);
      loadDemoData();
    } finally {
      setIsLoading(false);
    }
  };

  const handleAddEntry = async (newEntry: NewLedgerEntry) => {
    // Create the new entry object
    const newEntryObj: TraderLedgerEntry = {
      id: `local-${Date.now()}`,
      profile_id: profileId || 'demo',
      entry_date: newEntry.entry_date,
      entry_type: newEntry.entry_type,
      amount: newEntry.amount,
      reference_number: newEntry.reference_number || null,
      remarks: newEntry.remarks || null,
      status: newEntry.status,
      running_balance: 0,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    // Add to local state immediately for instant feedback
    const updatedEntries = [...entries, newEntryObj];
    const entriesWithBalance = calculateRunningBalances(updatedEntries);
    setEntries(entriesWithBalance);
    setKpis(calculateKPIs(entriesWithBalance));

    // If we have a real profile, also save to database
    if (profileId && !isDemo) {
      try {
        const currentKpis = calculateKPIs(entries);
        let newBalance = currentKpis.currentBalance;
        if (newEntry.entry_type === 'credit') {
          newBalance += newEntry.amount;
        } else {
          newBalance -= newEntry.amount;
        }

        const { data, error } = await supabase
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
          })
          .select()
          .single();

        if (error) throw error;

        // Update the entry with the real ID from database
        if (data) {
          const finalEntries = entriesWithBalance.map(e => 
            e.id === newEntryObj.id ? { ...e, id: data.id } : e
          );
          setEntries(finalEntries);
        }

        toast.success('Transaction saved to database');
      } catch (error) {
        console.error('Error saving entry:', error);
        toast.info('Transaction added locally (demo mode)');
      }
    } else {
      toast.success('Transaction added successfully');
    }
  };

  const handleDeleteEntry = async (id: string) => {
    // Remove from local state immediately
    const updatedEntries = entries.filter(e => e.id !== id);
    const entriesWithBalance = calculateRunningBalances(updatedEntries);
    setEntries(entriesWithBalance);
    setKpis(calculateKPIs(entriesWithBalance));

    // If it's a real entry (not demo), also delete from database
    if (profileId && !id.startsWith('demo-') && !id.startsWith('local-')) {
      try {
        const { error } = await supabase
          .from('trader_ledger_entries')
          .delete()
          .eq('id', id);

        if (error) throw error;
        toast.success('Transaction deleted');
      } catch (error) {
        console.error('Error deleting entry:', error);
        toast.error('Failed to delete from database');
      }
    } else {
      toast.success('Transaction removed');
    }
  };

  return (
    <div className="min-h-screen bg-background font-outfit">
      {/* Global Header */}
      <header className="bg-card border-b border-border px-4 lg:px-8 py-3 sticky top-0 z-50">
        <div className="wide-container">
          <div className="flex items-center justify-between">
            {/* Left: Back + Logo + Page Title */}
            <div className="flex items-center gap-3">
              <Button
                variant="ghost"
                size="icon"
                onClick={() => navigate("/consumer-home")}
                className="text-muted-foreground hover:text-foreground hover:bg-muted h-8 w-8"
              >
                <ArrowLeft className="w-4 h-4" />
              </Button>
              <ProltLogo className="h-7" />
              <div className="hidden sm:flex items-center gap-3">
                <span className="text-muted-foreground/40">|</span>
                <span className="text-foreground font-medium">Statements</span>
              </div>
            </div>

            {/* Right: Nav Links + Icons */}
            <div className="flex items-center gap-1 sm:gap-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => navigate("/about")}
                className="hidden md:flex items-center gap-1.5 text-muted-foreground hover:text-foreground hover:bg-muted"
              >
                <Info className="w-4 h-4" />
                About
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => navigate("/contact")}
                className="hidden md:flex items-center gap-1.5 text-muted-foreground hover:text-foreground hover:bg-muted"
              >
                <Phone className="w-4 h-4" />
                Contact
              </Button>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => navigate("/help")}
                className="text-muted-foreground hover:text-foreground hover:bg-muted h-9 w-9"
              >
                <HelpCircle className="w-4 h-4" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => navigate("/settings")}
                className="text-muted-foreground hover:text-foreground hover:bg-muted h-9 w-9"
              >
                <Settings className="w-4 h-4" />
              </Button>
              <ThemeToggle />
            </div>
          </div>
        </div>
      </header>

      {/* Page Content */}
      <main className="wide-container px-4 lg:px-8 py-6">
        {/* Page Header */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
              <Wallet className="w-6 h-6" />
              Statements
            </h1>
            <p className="text-sm text-muted-foreground mt-1">
              View payments made to your trader and how they've been utilized
            </p>
          </div>
          <Button
            variant="ghost"
            size="icon"
            onClick={profileId ? fetchEntries : loadDemoData}
            disabled={isLoading}
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
          </Button>
        </div>

        <div className="space-y-6">
          {/* KPI Cards */}
          <SettlementKPICards kpis={kpis} />

          {/* Action Buttons */}
          <div className="flex justify-end gap-2">
            <Button
              variant="outline"
              onClick={() => navigate("/invoices")}
            >
              <FileText className="w-4 h-4 mr-2" />
              Invoices
            </Button>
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

          {/* Two Column Layout for Statement and Alerts */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Statement View */}
            <StatementView entries={entries} />

            {/* Alerts & Insights */}
            <SettlementAlerts kpis={kpis} />
          </div>
        </div>
      </main>

      {/* Add Transaction Modal */}
      <AddTransactionModal
        open={addModalOpen}
        onOpenChange={setAddModalOpen}
        onSubmit={handleAddEntry}
      />
    </div>
  );
};

export default Statements;
