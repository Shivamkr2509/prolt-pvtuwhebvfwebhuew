import { useState, useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { ProltLogo } from "@/components/ProltLogo";
import { ThemeToggle } from "@/components/ThemeToggle";
import ProfileMenu from "@/components/ProfileMenu";
import { ArrowLeft, Briefcase } from "lucide-react";
import { isAuthenticated, getUserType } from "@/lib/auth";

import { PortfolioSettings } from "@/components/trader/PortfolioSettings";
import { BulkUpload } from "@/components/trader/BulkUpload";
import { PreRunConfirmation } from "@/components/trader/PreRunConfirmation";
import { ProcessingAnimation } from "@/components/trader/ProcessingAnimation";
import { 
  PortfolioSettings as PortfolioSettingsType,
  ConsumerRow,
  OARow,
  CsvValidationError,
  OAMatchResult,
  MergedMonthData,
  TraderSummary
} from "@/components/trader/types";

export default function TraderCalculator() {
  const navigate = useNavigate();
  const [settings, setSettings] = useState<PortfolioSettingsType>({
    groupingPreference: 'portfolio',
    showLostSavingsRanking: true,
    showAnomalies: true,
  });
  
  // Dual CSV state
  const [discomRows, setDiscomRows] = useState<ConsumerRow[]>([]);
  const [oaRows, setOaRows] = useState<OARow[]>([]);
  const [discomErrors, setDiscomErrors] = useState<CsvValidationError[]>([]);
  const [oaMatchResult, setOaMatchResult] = useState<OAMatchResult | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);

  useEffect(() => {
    if (!isAuthenticated()) {
      navigate('/login', { replace: true });
      return;
    }
    if (getUserType() !== 'trader') {
      navigate('/dashboard', { replace: true });
    }
  }, [navigate]);

  // Handle DISCOM CSV upload
  const handleDiscomCsvUpload = (rows: ConsumerRow[], errors: CsvValidationError[]) => {
    setDiscomRows(rows);
    setDiscomErrors(errors);
    // Reset OA data when DISCOM changes
    setOaRows([]);
    setOaMatchResult(null);
  };

  // Handle OA CSV upload
  const handleOaCsvUpload = (rows: OARow[], matchResult: OAMatchResult) => {
    setOaRows(rows);
    setOaMatchResult(matchResult);
  };

  // Merge DISCOM and OA data and compute savings
  const mergedData = useMemo((): MergedMonthData[] => {
    if (discomRows.length === 0) return [];

    // Create OA lookup by consumer_id + bill_month
    const oaLookup = new Map<string, OARow>();
    if (oaMatchResult) {
      oaMatchResult.matchedRows.forEach(oaRow => {
        const key = `${oaRow.consumer_id}_${oaRow.bill_month}`;
        oaLookup.set(key, oaRow);
      });
    }

    return discomRows.map(discomRow => {
      const key = `${discomRow.consumer_id}_${discomRow.bill_month}`;
      const oaRow = oaLookup.get(key);
      
      const totalConsumption = discomRow.tod1_kwh + discomRow.tod2_kwh + discomRow.tod3_kwh + discomRow.tod4_kwh;
      const actualDiscomBill = discomRow.total_bill_amount;
      const actualOaBill = oaRow ? oaRow.total_oa_amount : 0;
      const oaEnergyKwh = oaRow ? oaRow.iex_energy_kwh : 0;
      const oaShare = totalConsumption > 0 ? oaEnergyKwh / totalConsumption : 0;
      const actualTotalSpend = actualDiscomBill + actualOaBill;

      // Dummy processing for prototype
      const isCommercial = discomRow.consumer_category?.toLowerCase() === 'commercial';
      const idealOaShare = isCommercial ? 0.20 : 0.30;
      const oaLandedRate = 4.2;
      
      const idealOaUnits = totalConsumption * idealOaShare;
      const idealOaCost = idealOaUnits * oaLandedRate;
      const idealDiscomUnits = totalConsumption - idealOaUnits;
      const discomRatePerKwh = totalConsumption > 0 ? actualDiscomBill / totalConsumption : 0;
      const idealDiscomCost = idealDiscomUnits * discomRatePerKwh;
      const idealTotalCost = idealOaCost + idealDiscomCost;
      const savingsOpportunity = actualTotalSpend - idealTotalCost;

      return {
        consumer_id: discomRow.consumer_id,
        consumer_name: discomRow.consumer_name,
        state: discomRow.state,
        discom: discomRow.discom,
        consumer_category: discomRow.consumer_category,
        voltage_level_kv: discomRow.voltage_level_kv,
        sanctioned_load_mw: discomRow.sanctioned_load_mw,
        bill_month: discomRow.bill_month,
        total_consumption_kwh: totalConsumption,
        actual_discom_bill: actualDiscomBill,
        tod1_kwh: discomRow.tod1_kwh,
        tod2_kwh: discomRow.tod2_kwh,
        tod3_kwh: discomRow.tod3_kwh,
        tod4_kwh: discomRow.tod4_kwh,
        oa_energy_kwh: oaEnergyKwh,
        actual_oa_bill: actualOaBill,
        oa_share: oaShare,
        hasOaData: !!oaRow,
        actual_total_spend: actualTotalSpend,
        ideal_oa_units: idealOaUnits,
        ideal_oa_cost: idealOaCost,
        ideal_discom_units: idealDiscomUnits,
        ideal_discom_cost: idealDiscomCost,
        ideal_total_cost: idealTotalCost,
        savings_opportunity: savingsOpportunity,
      };
    });
  }, [discomRows, oaMatchResult]);

  // Calculate summary
  const summary: TraderSummary = useMemo(() => ({
    totalConsumers: new Set(discomRows.map(r => r.consumer_id)).size,
    totalMonths: new Set(discomRows.map(r => r.bill_month)).size,
    discomBillsDetected: discomRows.length,
    oaBillsDetected: oaMatchResult?.matchedRows.length || 0,
    missingOaBills: discomRows.length - (oaMatchResult?.matchedRows.length || 0),
  }), [discomRows, oaMatchResult]);

  const hasErrors = discomErrors.length > 0;
  const showPreRun = discomRows.length > 0 && !hasErrors;

  const handleRunEngine = () => {
    setIsProcessing(true);
  };

  const handleCancelProcessing = () => {
    setIsProcessing(false);
  };

  const handleProcessingComplete = () => {
    setIsProcessing(false);
    // Save merged data and settings to localStorage for dashboard
    localStorage.setItem('traderMergedData', JSON.stringify(mergedData));
    localStorage.setItem('traderPortfolioSettings', JSON.stringify(settings));
    navigate('/trader-dashboard');
  };

  return (
    <div className="min-h-screen bg-background font-outfit">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-background/95 backdrop-blur-sm border-b border-border/40">
        <div className="max-w-[1600px] mx-auto px-4 md:px-6 py-3 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => navigate("/")}
              className="text-muted-foreground hover:text-foreground"
            >
              <ArrowLeft className="w-4 h-4 mr-2" />
              Home
            </Button>
            <div className="h-6 w-px bg-border" />
            <div onClick={() => navigate("/")} className="cursor-pointer">
              <ProltLogo size="md" />
            </div>
          </div>
          <div className="flex items-center gap-3">
            <ThemeToggle />
            <ProfileMenu />
          </div>
        </div>
      </header>

      {/* Hero Banner */}
      <div className="bg-gradient-to-r from-secondary/20 via-secondary/10 to-transparent border-b border-border/40">
        <div className="max-w-[1600px] mx-auto px-4 md:px-6 py-6">
          <div className="flex items-center gap-3">
            <div className="p-3 rounded-xl bg-secondary/20">
              <Briefcase className="w-7 h-7 text-secondary" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-foreground">Trader Savings Calculator</h1>
              <p className="text-sm text-muted-foreground">
                Portfolio-wide savings analytics for multiple industrial consumers
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <main className="max-w-[1600px] mx-auto px-4 md:px-6 py-6 space-y-6">
        {/* Section 1: Portfolio Settings */}
        <PortfolioSettings settings={settings} onSettingsChange={setSettings} />

        {/* Section 2: Bulk Upload with Dual CSV */}
        <BulkUpload 
          onDiscomCsvUpload={handleDiscomCsvUpload}
          onOaCsvUpload={handleOaCsvUpload}
          discomRows={discomRows}
          oaRows={oaRows}
          discomErrors={discomErrors}
          oaMatchResult={oaMatchResult}
        />

        {/* Section 3: Pre-Run Confirmation */}
        {showPreRun && !isProcessing && (
          <PreRunConfirmation 
            summary={summary} 
            onRunEngine={handleRunEngine}
            hasErrors={hasErrors}
          />
        )}

        {/* Section 4: Inline Processing Animation */}
        {isProcessing && (
          <ProcessingAnimation 
            isActive={isProcessing}
            onCancel={handleCancelProcessing}
            onComplete={handleProcessingComplete} 
          />
        )}
      </main>
    </div>
  );
}
