import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { ProltLogo } from "@/components/ProltLogo";
import { ThemeToggle } from "@/components/ThemeToggle";
import ProfileMenu from "@/components/ProfileMenu";
import { ArrowLeft } from "lucide-react";
import { 
  TraderOnboardingStep, 
  TraderCustomer, 
  ProcessedCustomer,
  ProcessedCustomerMonth 
} from "@/components/trader/types";
import {
  TraderOnboardingWelcome,
  TraderManualOnboard,
  TraderBulkOnboard,
  TraderParsingProgress,
  TraderPortfolioTable,
  TraderCustomerDetail,
} from "@/components/trader/onboarding";

// Generate dummy processed data for a customer
// Prolt Optimized Spend is always 10-15% less than actual spend
const generateProcessedCustomer = (customer: TraderCustomer): ProcessedCustomer => {
  const idealOaShare = customer.category.toLowerCase() === 'industrial' ? 0.30 : 0.20;
  
  // Random savings percentage between 10% and 15%
  const savingsPercentage = 0.10 + Math.random() * 0.05;

  const monthsData: ProcessedCustomerMonth[] = customer.months.map(month => {
    const totalConsumption = month.tod1Kwh + month.tod2Kwh + month.tod3Kwh + month.tod4Kwh || month.billedUnitsKwh || 50000;
    const actualTotal = month.totalBillAmount;
    
    // Split actual bill into DISCOM and OA portions (assume 70% DISCOM, 30% OA if no OA uploaded)
    const actualOaShare = 0.30;
    const actualDiscomBill = actualTotal * (1 - actualOaShare);
    const actualOaBill = actualTotal * actualOaShare;
    
    // Prolt recommended spend is 10-15% less than actual
    const recommendedTotal = actualTotal * (1 - savingsPercentage);
    const recommendedOaBill = recommendedTotal * idealOaShare;
    const recommendedDiscomBill = recommendedTotal * (1 - idealOaShare);
    
    return {
      month: month.month,
      totalConsumptionKwh: totalConsumption,
      tod1Kwh: month.tod1Kwh,
      tod2Kwh: month.tod2Kwh,
      tod3Kwh: month.tod3Kwh,
      tod4Kwh: month.tod4Kwh,
      actualDiscomBill,
      actualOaBill,
      actualTotalSpend: actualTotal,
      recommendedDiscomBill,
      recommendedOaBill,
      recommendedTotalSpend: recommendedTotal,
      savingsOpportunity: actualTotal - recommendedTotal,
      oaPercentActual: actualTotal > 0 ? Math.round((actualOaBill / actualTotal) * 100) : 0,
      oaPercentRecommended: Math.round(idealOaShare * 100),
    };
  });

  const actualSpend = monthsData.reduce((sum, m) => sum + m.actualTotalSpend, 0);
  const recommendedSpend = monthsData.reduce((sum, m) => sum + m.recommendedTotalSpend, 0);
  const totalOaActual = monthsData.reduce((sum, m) => sum + m.actualOaBill, 0);

  return {
    customerId: customer.customerId,
    customerName: customer.consumerName,
    state: customer.state,
    discom: customer.discom,
    category: customer.category,
    voltageLevel: customer.voltageLevel,
    sanctionedLoadMw: customer.sanctionedLoadMw,
    monthsAvailable: customer.months.length,
    actualSpend,
    recommendedSpend,
    savingsOpportunity: actualSpend - recommendedSpend,
    oaPercentActual: actualSpend > 0 ? Math.round((totalOaActual / actualSpend) * 100) : 0,
    oaPercentRecommended: Math.round(idealOaShare * 100),
    months: monthsData,
  };
};

export default function TraderOnboarding() {
  const navigate = useNavigate();
  const [step, setStep] = useState<TraderOnboardingStep>('welcome');
  const [customers, setCustomers] = useState<TraderCustomer[]>([]);
  const [processedCustomers, setProcessedCustomers] = useState<ProcessedCustomer[]>([]);
  const [selectedCustomer, setSelectedCustomer] = useState<ProcessedCustomer | null>(null);
  const [pendingCustomers, setPendingCustomers] = useState<TraderCustomer[]>([]);

  const handleManualAdd = () => setStep('manual');
  const handleBulkUpload = () => setStep('bulk');

  const handleSaveCustomer = (customer: TraderCustomer) => {
    const updatedCustomers = [...customers, customer];
    setCustomers(updatedCustomers);
    const processed = updatedCustomers.map(generateProcessedCustomer);
    setProcessedCustomers(processed);
    setStep('portfolio');
  };

  const handleSaveAndAddAnother = (customer: TraderCustomer) => {
    const updatedCustomers = [...customers, customer];
    setCustomers(updatedCustomers);
    // Stay on manual form for another entry - form will reset itself
  };

  const handleBulkConfirm = (bulkCustomers: TraderCustomer[]) => {
    setPendingCustomers(bulkCustomers);
    setStep('parsing');
  };

  const handleParsingComplete = () => {
    const allCustomers = [...customers, ...pendingCustomers];
    setCustomers(allCustomers);
    const processed = allCustomers.map(generateProcessedCustomer);
    setProcessedCustomers(processed);
    setPendingCustomers([]);
    setStep('portfolio');
  };

  const handleViewDetails = (customer: ProcessedCustomer) => {
    setSelectedCustomer(customer);
    setStep('detail');
  };

  const handleBackFromDetail = () => {
    setSelectedCustomer(null);
    setStep('portfolio');
  };

  const handleAddMore = () => {
    setStep('welcome');
  };

  const getBackAction = () => {
    switch (step) {
      case 'manual':
      case 'bulk':
        return () => setStep('welcome');
      case 'parsing':
        return () => setStep('bulk');
      case 'detail':
        return handleBackFromDetail;
      case 'portfolio':
        return () => navigate('/trader-dashboard');
      default:
        return () => navigate('/trader-dashboard');
    }
  };

  const getBackLabel = () => {
    switch (step) {
      case 'manual':
      case 'bulk':
        return 'Back to Options';
      case 'parsing':
        return 'Back to Upload';
      case 'detail':
        return 'Back to Portfolio';
      case 'portfolio':
        return 'Dashboard';
      default:
        return 'Dashboard';
    }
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
              onClick={getBackAction()}
              className="text-muted-foreground hover:text-foreground"
            >
              <ArrowLeft className="w-4 h-4 mr-2" />
              {getBackLabel()}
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

      {/* Main Content */}
      <main className="max-w-[1600px] mx-auto">
        {step === 'welcome' && (
          <TraderOnboardingWelcome
            onManualAdd={handleManualAdd}
            onBulkUpload={handleBulkUpload}
          />
        )}

        {step === 'manual' && (
          <TraderManualOnboard
            onSave={handleSaveCustomer}
            onSaveAndAddAnother={handleSaveAndAddAnother}
            onBack={() => setStep('welcome')}
          />
        )}

        {step === 'bulk' && (
          <TraderBulkOnboard
            onConfirm={handleBulkConfirm}
            onBack={() => setStep('welcome')}
          />
        )}

        {step === 'parsing' && (
          <TraderParsingProgress
            onComplete={handleParsingComplete}
            onCancel={() => setStep('bulk')}
          />
        )}

        {step === 'portfolio' && (
          <TraderPortfolioTable
            customers={processedCustomers}
            onViewDetails={handleViewDetails}
            onAddMore={handleAddMore}
          />
        )}

        {step === 'detail' && selectedCustomer && (
          <TraderCustomerDetail
            customer={selectedCustomer}
            onBack={handleBackFromDetail}
          />
        )}
      </main>
    </div>
  );
}
