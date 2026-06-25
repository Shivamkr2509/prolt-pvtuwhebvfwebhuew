import { useEffect, useState, useCallback } from "react";
import { useNavigate, useSearchParams, useLocation } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ArrowLeft, Lightbulb, ChevronLeft, ChevronRight, FileDown, Upload, FileText, Loader2, CheckCircle2, XCircle, BarChart3, Activity } from "lucide-react";
import { ThemeToggle } from "@/components/ThemeToggle";
import ProfileMenu from "@/components/ProfileMenu";
import NotificationCenter from "@/components/NotificationCenter";
import { ProltLogo } from "@/components/ProltLogo";
import { isAuthenticated } from "@/lib/auth";
import { formatMonthLabel, parseMonthISO, CalculationResult, getMaxOAShare } from "@/lib/calculatorUtils";

import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

// Import all insight components
import { CostStructureBreakdown } from "@/components/insights/CostStructureBreakdown";
import { SanctionedLoadGauge } from "@/components/insights/SanctionedLoadGauge";
import { OADiscomSeparateInsights } from "@/components/insights/OADiscomSeparateInsights";
import { ConsumerConnectionCard } from "@/components/insights/ConsumerConnectionCard";
import { BillingSummaryCard } from "@/components/insights/BillingSummaryCard";

import { DiscomDetailTables } from "@/components/insights/DiscomDetailTables";
import { OnboardedSummaryCard } from "@/components/insights/OnboardedSummaryCard";
import { ProcurementExecutionSummary } from "@/components/insights/ProcurementExecutionSummary";
import { OptimizationImpactCard } from "@/components/insights/OptimizationImpactCard";
import { OptimizationTrendChart } from "@/components/insights/OptimizationTrendChart";
import { DownloadActions } from "@/components/savings-assistant/DownloadActions";
import { OnboardingRequestCard } from "@/components/shared/OnboardingRequestCard";
import { InitialSetupModal } from "@/components/consumer/InitialSetupModal";
interface MonthData {
  monthISO: string;
  monthLabel: string;
  actualCost: number;
  recCost: number;
  savings: number;
  savingsPercent: number;
  oaShare: number;
  totalUnits: number;
  tod1: number;
  tod2: number;
  tod3: number;
  tod4: number;
  // Actual units breakdown
  actualOaUnits: number;
  actualDiscomUnits: number;
  recommendedOaUnits: number;
  recommendedDiscomUnits: number;
  // Additional bill data for CustomerSummaryCards
  billAmount?: number;
}

interface InsightsData {
  monthlySummaries: MonthData[];
  sanctionedLoad: number;
  category: string;
  hasOaBill: boolean;
  totalActualCost: number;
  totalRecCost: number;
  totalSavings: number;
  totalUnits: number;
  // OA data for insights
  totalOaMwh?: number;
  totalOaSpend?: number;
}

const InsightsExplorer = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const [insightsData, setInsightsData] = useState<InsightsData | null>(null);
  const [selectedMonthISO, setSelectedMonthISO] = useState<string>("");
  const navState = (location.state as { from?: string } | null) || null;
  const initialSource = navState?.from || '/calculator';
  const [sourceRoute, setSourceRoute] = useState<string>(initialSource);
  const [viewMode, setViewMode] = useState<'not_onboarded' | 'onboarded'>('not_onboarded');
  const [tariff, setTariff] = useState<'HV-1' | 'HV-2'>('HV-2');
  
  // Bill upload state
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [uploadStatus, setUploadStatus] = useState<'idle' | 'success' | 'error'>('idle');
  const [showSetupModal, setShowSetupModal] = useState(false);

  useEffect(() => {
    if (!isAuthenticated()) {
      navigate('/login');
      return;
    }

    // Load data from localStorage
    const data = localStorage.getItem('insightsExplorerData');
    if (data) {
      try {
        const parsed = JSON.parse(data);
        
        // Only fall back to stored sourceRoute when navigation state didn't provide one.
        // location.state.from (set by the page that navigated here) always wins so the
        // back button reflects the actual entry point for THIS visit.
        if (!navState?.from && parsed.sourceRoute) {
          setSourceRoute(parsed.sourceRoute);
        }
        
        // Check if this is the expected InsightsData format (from calculator)
        // or the energy timeline format (from dashboard - can be billData or energyTimeline)
        if (parsed.monthlySummaries && Array.isArray(parsed.monthlySummaries)) {
          setInsightsData(parsed as InsightsData);
          
          // Initialize selected month from URL or default to first month (no overall)
          const monthParam = searchParams.get('month');
          if (monthParam && parsed.monthlySummaries.some((m: MonthData) => m.monthISO === monthParam)) {
            setSelectedMonthISO(monthParam);
          } else if (parsed.monthlySummaries.length > 0) {
            // Default to first month instead of overall
            setSelectedMonthISO(parsed.monthlySummaries[0].monthISO);
          }
        } else if (parsed.billData || parsed.energyTimeline) {
          // Handle energy timeline data from dashboard - supports both billData and energyTimeline keys
          const timelineData = parsed.billData || parsed.energyTimeline;
          const currentDate = parsed.selectedDate ? new Date(parsed.selectedDate) : new Date();
          const monthISO = `${currentDate.getFullYear()}-${String(currentDate.getMonth() + 1).padStart(2, '0')}`;
          
          // Extract data from timeline for more accurate insights
          const dayData = timelineData?.day;
          const monthData = timelineData?.month;
          const lifetimeData = timelineData?.lifetime;
          
          // Calculate costs from available data
          const totalUnits = monthData?.totalLoadKwh || (dayData?.totalLoadKwh ? dayData.totalLoadKwh * 30 : 10000);
          const actualCost = totalUnits * 7; // Avg ₹7/unit
          const recCost = totalUnits * 5.5; // Recommended with OA
          const savings = monthData?.totalSavingsRs || (dayData?.totalSavingsRs ? dayData.totalSavingsRs * 30 : actualCost - recCost);
          const oaShare = monthData?.oaPercentage || (parsed.usesOpenAccess !== false ? 60 : 0);
          
          // Create a summary from the energy timeline data
          const mockSummary: MonthData = {
            monthISO,
            monthLabel: currentDate.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' }),
            actualCost,
            recCost,
            savings,
            savingsPercent: actualCost > 0 ? Math.round((savings / actualCost) * 100) : 20,
            oaShare,
            totalUnits,
            tod1: Math.round(totalUnits * 0.25),
            tod2: Math.round(totalUnits * 0.40),
            tod3: Math.round(totalUnits * 0.25),
            tod4: Math.round(totalUnits * 0.10),
            actualOaUnits: Math.round(totalUnits * (oaShare / 100)),
            actualDiscomUnits: Math.round(totalUnits * (1 - oaShare / 100)),
            recommendedOaUnits: Math.round(totalUnits * 0.70),
            recommendedDiscomUnits: Math.round(totalUnits * 0.30)
          };
          
          const mockInsightsData: InsightsData = {
            monthlySummaries: [mockSummary],
            sanctionedLoad: parsed.profile?.sanctionedLoad || 2500,
            category: parsed.profile?.category || "HT Industrial",
            hasOaBill: parsed.usesOpenAccess !== false,
            totalActualCost: mockSummary.actualCost,
            totalRecCost: mockSummary.recCost,
            totalSavings: mockSummary.savings,
            totalUnits: mockSummary.totalUnits,
            totalOaMwh: mockSummary.actualOaUnits / 1000,
            totalOaSpend: mockSummary.actualOaUnits * 4
          };
          
          setInsightsData(mockInsightsData);
          setSelectedMonthISO(monthISO);
        }
      } catch (e) {
        console.error('Error parsing insights data:', e);
      }
    }
  }, [navigate, searchParams]);

  const handleMonthChange = (monthISO: string) => {
    setSelectedMonthISO(monthISO);
    setSearchParams({ month: monthISO });
  };

  const handleBack = () => {
    // Navigate back to source page based on entry context
    if (sourceRoute === '/document-repository') {
      navigate('/document-repository');
    } else if (sourceRoute === '/consumer-home') {
      navigate('/consumer-home');
    } else if (sourceRoute === '/calculator') {
      navigate(`/calculator?section=monthly&month=${selectedMonthISO}`);
    } else {
      navigate('/consumer-home');
    }
  };
  
  const backButtonText =
    sourceRoute === '/document-repository' ? 'Back to Documents' :
    sourceRoute === '/consumer-home' ? 'Back to Dashboard' :
    sourceRoute === '/calculator' ? 'Back to Calculator' :
    'Back to Dashboard';

  // Bill upload handlers
  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const files = e.dataTransfer.files;
    if (files.length > 0) {
      processBillFile(files[0]);
    }
  }, []);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      processBillFile(files[0]);
    }
  };

  const fileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => {
        const result = reader.result as string;
        const base64 = result.split(',')[1];
        resolve(base64);
      };
      reader.onerror = reject;
    });
  };

  const processBillFile = async (file: File) => {
    if (file.type !== 'application/pdf') {
      toast.error('Please upload a PDF file only');
      setUploadStatus('error');
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      toast.error('File size must be less than 10MB');
      setUploadStatus('error');
      return;
    }

    setUploadedFile(file);
    setIsUploading(true);
    setUploadStatus('idle');

    try {
      const base64 = await fileToBase64(file);
      
      const { data: result, error } = await supabase.functions.invoke('parse-utility-bill', {
        body: { pdf_base64: base64 }
      });

      if (error) throw error;

      if (result.success && result.data) {
        setUploadStatus('success');
        toast.success('Bill processed! Generating insights...');
        
        // Extract data and create insights from OCR result
        const extractedData = result.data;
        const currentDate = new Date();
        const monthISO = `${currentDate.getFullYear()}-${String(currentDate.getMonth() + 1).padStart(2, '0')}`;
        
        // Parse extracted values
        const sanctionedLoad = parseFloat(extractedData.sanctioned_load?.replace(/[^\d.]/g, '') || '2500');
        const totalUnits = sanctionedLoad * 200; // Estimate based on sanctioned load
        const actualCost = totalUnits * 7;
        const recCost = totalUnits * 5.5;
        const savings = actualCost - recCost;
        const oaShare = 60;
        
        const newMonthData: MonthData = {
          monthISO,
          monthLabel: currentDate.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' }),
          actualCost,
          recCost,
          savings,
          savingsPercent: Math.round((savings / actualCost) * 100),
          oaShare,
          totalUnits,
          tod1: Math.round(totalUnits * 0.25),
          tod2: Math.round(totalUnits * 0.40),
          tod3: Math.round(totalUnits * 0.25),
          tod4: Math.round(totalUnits * 0.10),
          actualOaUnits: Math.round(totalUnits * 0.6),
          actualDiscomUnits: Math.round(totalUnits * 0.4),
          recommendedOaUnits: Math.round(totalUnits * 0.70),
          recommendedDiscomUnits: Math.round(totalUnits * 0.30)
        };
        
        const newInsightsData: InsightsData = {
          monthlySummaries: [newMonthData],
          sanctionedLoad,
          category: "HT Industrial",
          hasOaBill: true,
          totalActualCost: actualCost,
          totalRecCost: recCost,
          totalSavings: savings,
          totalUnits,
          totalOaMwh: newMonthData.actualOaUnits / 1000,
          totalOaSpend: newMonthData.actualOaUnits * 4
        };
        
        setInsightsData(newInsightsData);
        setSelectedMonthISO(monthISO);
        
        // Store in localStorage
        localStorage.setItem('insightsExplorerData', JSON.stringify({
          ...newInsightsData,
          sourceRoute
        }));
      } else {
        throw new Error(result.message || 'Failed to extract bill data');
      }
    } catch (error) {
      console.error('Bill parsing error:', error);
      setUploadStatus('error');
      toast.error('Failed to process bill. Please try again.');
    } finally {
      setIsUploading(false);
    }
  };

  const resetUpload = () => {
    setUploadedFile(null);
    setUploadStatus('idle');
  };

  if (!insightsData || insightsData.monthlySummaries.length === 0) {
    return (
      <div className="min-h-screen bg-background font-outfit">
        {/* Navigation */}
        <nav className="border-b border-border/40 bg-card/80 backdrop-blur-sm sticky top-0 z-50">
          <div className="max-w-[1600px] mx-auto px-4 py-4 flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Button variant="ghost" size="sm" onClick={handleBack} className="text-foreground hover:text-accent">
                <ArrowLeft className="w-4 h-4 mr-2" />
                {backButtonText}
              </Button>
              <ProltLogo size="lg" />
            </div>
            <div className="flex items-center gap-3">
              <NotificationCenter />
              <ThemeToggle />
              <ProfileMenu />
            </div>
          </div>
        </nav>
        
        <div className="max-w-[1600px] mx-auto px-4 py-12">
          <Card className="max-w-xl mx-auto border-0 shadow-lg">
            <CardHeader className="text-center pb-2">
              <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-primary/10 flex items-center justify-center">
                <Lightbulb className="w-8 h-8 text-primary" />
              </div>
              <CardTitle className="text-2xl">Upload Bill to View Insights</CardTitle>
              <p className="text-muted-foreground mt-2">
                Upload your electricity bill PDF to generate detailed energy insights and savings analysis
              </p>
            </CardHeader>
            <CardContent className="pt-6">
              {!uploadedFile ? (
                <div
                  onDragOver={handleDragOver}
                  onDragLeave={handleDragLeave}
                  onDrop={handleDrop}
                  className={`
                    relative rounded-xl border-2 border-dashed p-8 text-center transition-all cursor-pointer
                    ${isDragging 
                      ? 'border-primary bg-primary/10' 
                      : 'border-muted-foreground/25 hover:border-primary/50 hover:bg-muted/30'
                    }
                  `}
                >
                  <input
                    type="file"
                    accept="application/pdf"
                    onChange={handleFileSelect}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                  />
                  <div className="flex flex-col items-center gap-4">
                    <div className="w-14 h-14 rounded-full bg-gradient-to-br from-primary/20 to-accent/20 flex items-center justify-center">
                      <Upload className="w-7 h-7 text-primary" />
                    </div>
                    <div>
                      <p className="font-semibold text-lg">Drop your bill here</p>
                      <p className="text-sm text-muted-foreground mt-1">
                        or click to browse • PDF only • Max 10MB
                      </p>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="rounded-xl border bg-muted/30 p-4">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                      <FileText className="w-6 h-6 text-primary" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium truncate">{uploadedFile.name}</p>
                      <p className="text-sm text-muted-foreground">
                        {(uploadedFile.size / 1024).toFixed(1)} KB
                      </p>
                    </div>
                    {isUploading && (
                      <div className="flex items-center gap-2 text-primary">
                        <Loader2 className="w-5 h-5 animate-spin" />
                        <span className="text-sm">Processing...</span>
                      </div>
                    )}
                    {uploadStatus === 'error' && (
                      <div className="flex items-center gap-2 text-destructive">
                        <XCircle className="w-5 h-5" />
                        <span className="text-sm">Failed</span>
                      </div>
                    )}
                    {!isUploading && (
                      <Button variant="ghost" size="sm" onClick={resetUpload}>
                        Change
                      </Button>
                    )}
                  </div>
                </div>
              )}
              
              <div className="mt-6 text-center">
                <Button variant="outline" onClick={handleBack}>
                  <ArrowLeft className="w-4 h-4 mr-2" />
                  {backButtonText}
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  // Get current month data (no overall option)
  const currentMonthData = insightsData.monthlySummaries.find(m => m.monthISO === selectedMonthISO);

  // If no current month data found, use first month
  const displayData = currentMonthData || insightsData.monthlySummaries[0];

  const monthLabel = formatMonthLabel(displayData.monthISO || selectedMonthISO);
  const { month: monthNum } = parseMonthISO(displayData.monthISO || selectedMonthISO);
  const estimatedMaxDemand = insightsData.sanctionedLoad * 0.75;

  // All months for navigation (individual months only, no overall)
  const allMonthOptions = insightsData.monthlySummaries.map(m => ({ 
    monthISO: m.monthISO, 
    label: formatMonthLabel(m.monthISO) 
  }));

  const currentIndex = allMonthOptions.findIndex(m => m.monthISO === selectedMonthISO);

  const handlePrevMonth = () => {
    if (currentIndex > 0) {
      handleMonthChange(allMonthOptions[currentIndex - 1].monthISO);
    }
  };

  const handleNextMonth = () => {
    if (currentIndex < allMonthOptions.length - 1) {
      handleMonthChange(allMonthOptions[currentIndex + 1].monthISO);
    }
  };

  return (
    <div className="min-h-screen bg-background font-outfit">
      {/* Navigation */}
      <nav className="border-b border-border/40 bg-card/80 backdrop-blur-sm sticky top-0 z-50">
        <div className="max-w-[1600px] mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="sm" onClick={handleBack} className="text-foreground hover:text-accent">
              <ArrowLeft className="w-4 h-4 mr-2" />
              {backButtonText}
            </Button>
            <ProltLogo size="lg" />
            {/* View Mode Toggle */}
            <div className="flex items-center bg-muted rounded-lg p-0.5 gap-0.5">
              <button
                onClick={() => setViewMode('not_onboarded')}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-all ${
                  viewMode === 'not_onboarded'
                    ? 'bg-background text-foreground shadow-sm'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                Not Onboarded
              </button>
              <button
                onClick={() => setViewMode('onboarded')}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-all ${
                  viewMode === 'onboarded'
                    ? 'bg-accent text-accent-foreground shadow-sm'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                Onboarded
              </button>
            </div>
            {/* Tariff Toggle (HV-1 / HV-2) */}
            <div className="flex items-center bg-muted rounded-lg p-0.5 gap-0.5">
              <button
                onClick={() => setTariff('HV-1')}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-all ${
                  tariff === 'HV-1'
                    ? 'bg-background text-foreground shadow-sm'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                HV-1
              </button>
              <button
                onClick={() => setTariff('HV-2')}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-all ${
                  tariff === 'HV-2'
                    ? 'bg-background text-foreground shadow-sm'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                HV-2
              </button>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <NotificationCenter />
            <ThemeToggle />
            <ProfileMenu />
          </div>
        </div>
      </nav>

      {/* Hero Section with Month Selector */}
      <div className="bg-gradient-to-br from-[hsl(159,67%,12%)] via-[hsl(159,60%,18%)] to-[hsl(178,80%,25%)] dark:from-[hsl(159,67%,8%)] dark:via-[hsl(159,60%,14%)] dark:to-[hsl(178,70%,20%)] py-6">
        <div className="max-w-[1600px] mx-auto px-4">
          <div className="max-w-4xl mx-auto text-center">
            <h1 className="text-2xl md:text-3xl font-bold mb-4 font-display text-[hsl(60,62%,96%)]">
              <Lightbulb className="inline-block w-7 h-7 mr-2 text-accent" />
              Energy Insights Explorer
            </h1>
            
            {/* Month Selector Tabs */}
            <div className="flex items-center justify-center gap-2 mb-4">
              <Button 
                variant="ghost" 
                size="icon"
                onClick={handlePrevMonth}
                disabled={currentIndex === 0}
                className="text-[hsl(60,62%,96%)] hover:bg-white/10 disabled:opacity-30"
              >
                <ChevronLeft className="w-5 h-5" />
              </Button>
              
              <div className="flex gap-2 overflow-x-auto py-2 px-4 max-w-2xl">
                {allMonthOptions.map((option) => (
                  <Button
                    key={option.monthISO}
                    variant={selectedMonthISO === option.monthISO ? "default" : "ghost"}
                    size="sm"
                    onClick={() => handleMonthChange(option.monthISO)}
                    className={`whitespace-nowrap transition-all ${
                      selectedMonthISO === option.monthISO
                        ? "bg-accent text-accent-foreground shadow-lg"
                        : "text-[hsl(60,62%,96%)] hover:bg-white/10"
                    }`}
                  >
                    {option.label}
                  </Button>
                ))}
              </div>
              
              <Button 
                variant="ghost" 
                size="icon"
                onClick={handleNextMonth}
                disabled={currentIndex === allMonthOptions.length - 1}
                className="text-[hsl(60,62%,96%)] hover:bg-white/10 disabled:opacity-30"
              >
                <ChevronRight className="w-5 h-5" />
              </Button>
            </div>
            
            {/* Summary Stats */}
            {viewMode === 'not_onboarded' ? null : (
              <div className="flex items-center justify-center gap-4 text-sm flex-wrap">
                <div className="bg-[hsl(60,62%,96%)]/10 px-4 py-2 rounded-lg">
                  <span className="text-[hsl(60,40%,80%)]">Total Energy Cost: </span>
                  <span className="text-[hsl(60,62%,96%)] font-semibold">₹{displayData.actualCost.toLocaleString()}</span>
                </div>
                <div className="bg-[hsl(142,70%,60%)]/20 px-4 py-2 rounded-lg">
                  <span className="text-[hsl(60,40%,80%)]">Savings Achieved: </span>
                  <span className="text-[hsl(142,70%,60%)] font-semibold">₹{displayData.savings.toLocaleString()} ({displayData.savingsPercent}%)</span>
                </div>
                <div className="bg-[hsl(60,62%,96%)]/10 px-4 py-2 rounded-lg">
                  <span className="text-[hsl(60,40%,80%)]">Optimization Efficiency: </span>
                  <span className="text-[hsl(142,70%,60%)] font-semibold">97.8% adherence</span>
                </div>
              </div>
            )}
            
            {/* CTA Button - only for onboarded */}
            {viewMode === 'onboarded' && (
              <div className="mt-4 flex justify-center">
                <Button
                  variant="outline"
                  size="sm"
                  className="bg-white/10 border-white/20 text-[hsl(60,62%,96%)] hover:bg-white/20"
                >
                  <Activity className="w-4 h-4 mr-2" />
                  Download Optimization Report
                </Button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Main Content - Insight Cards */}
      <div className="max-w-[1600px] mx-auto px-4 py-8">
        <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
          <div className="min-w-0">


        {viewMode === 'not_onboarded' ? (
          <>
            <p className="text-sm text-muted-foreground mb-6 text-center">
              Transparent breakdown of your DISCOM electricity bill — showing exactly where your money is going.
            </p>

            <div className="space-y-6">
              <ConsumerConnectionCard tariff={tariff === 'HV-1' ? 'HV-1 Commercial' : 'HV-2 Industrial'} />
              <BillingSummaryCard
                billMonth={monthLabel}
                netBilledUnits={displayData.totalUnits}
                payableAmount={displayData.actualCost}
                netCurrentBill={Math.round(displayData.actualCost * 0.38)}
                arrearAmount={Math.round(displayData.actualCost * 0.62)}
                currentLPSC={Math.round(displayData.actualCost * 0.004)}
              />
              <OADiscomSeparateInsights
                discomTotalUnits={displayData.totalUnits}
                discomTotalCost={displayData.actualCost}
                discomTod1={displayData.tod1}
                discomTod2={displayData.tod2}
                discomTod3={displayData.tod3}
                discomTod4={displayData.tod4}
                monthISO={selectedMonthISO}
                tariff={tariff}
                billingDays={(() => {
                  const [y, m] = displayData.monthISO.split('-').map(Number);
                  return new Date(y, m, 0).getDate();
                })()}
                totalBillAmount={displayData.actualCost}
              />
              <div className="grid gap-6 md:grid-cols-2">
                <CostStructureBreakdown
                  totalBill={displayData.actualCost}
                  discomOnly={true}
                  tariff={tariff}
                  consumedUnits={displayData.totalUnits}
                  ratePerUnit={displayData.totalUnits > 0 ? (displayData.actualCost * 0.42) / displayData.totalUnits : 0}
                />
                <SanctionedLoadGauge sanctionedLoad={insightsData.sanctionedLoad} estimatedMaxDemand={estimatedMaxDemand} fixedChargePerUnit={350} />
              </div>
              <DiscomDetailTables monthISO={selectedMonthISO} tariff={tariff} />
            </div>
          </>

        ) : (
          /* ===== ONBOARDED VIEW ===== */
          <>
            {/* Performance Summary */}
            <div className="mb-6">
              <OnboardedSummaryCard
                monthLabel={monthLabel}
                totalUnits={displayData.totalUnits}
                discomUnits={displayData.actualDiscomUnits || displayData.totalUnits * ((100 - displayData.oaShare) / 100)}
                oaUnits={displayData.actualOaUnits || displayData.totalUnits * (displayData.oaShare / 100)}
                totalCost={displayData.actualCost}
                savingsVsBaseline={displayData.savings}
                blendedRate={displayData.actualCost / displayData.totalUnits}
                contractDemandUtilization={Math.round((estimatedMaxDemand / insightsData.sanctionedLoad) * 100)}
              />
            </div>

            <div className="grid gap-6 md:grid-cols-2">
              {/* Procurement Execution Summary (full width) */}
              <div className="md:col-span-2">
                <ProcurementExecutionSummary
                  discomUnits={displayData.actualDiscomUnits || displayData.totalUnits * ((100 - displayData.oaShare) / 100)}
                  discomCost={displayData.actualCost * ((100 - displayData.oaShare) / 100)}
                  oaUnits={displayData.actualOaUnits || displayData.totalUnits * (displayData.oaShare / 100)}
                  oaCost={displayData.actualCost * (displayData.oaShare / 100)}
                  totalUnits={displayData.totalUnits}
                  plannedOaShare={Math.min(displayData.oaShare + 3, 70)}
                  tod1={displayData.tod1}
                  tod2={displayData.tod2}
                  tod3={displayData.tod3}
                  tod4={displayData.tod4}
                />
              </div>

              {/* Row 1 Left: Cost Composition Analysis */}
              <div className="flex flex-col gap-3">
                <CostStructureBreakdown totalBill={displayData.actualCost} discomOnly={!insightsData.hasOaBill} />
                <div className="p-3 bg-muted/30 rounded-xl border border-border/30 text-sm space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">vs Last Month</span>
                    <span className="text-success font-medium">↓ 3.2% vs Dec 2025</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">Optimized Energy Portion</span>
                    <span className="font-medium">{displayData.oaShare.toFixed(1)}% from OA</span>
                  </div>
                </div>
              </div>

              {/* Row 1 Right: Contract Demand Optimization */}
              <SanctionedLoadGauge
                sanctionedLoad={insightsData.sanctionedLoad}
                estimatedMaxDemand={estimatedMaxDemand}
                fixedChargePerUnit={350}
                isOnboarded
              />

              {/* Row 2 Left: Optimization Impact Analysis */}
              <OptimizationImpactCard
                savingsFromOA={displayData.savings * 0.85}
                costAvoidedVsDiscom={displayData.savings}
                ytdSavings={displayData.savings * 5.2}
                blendedRateImprovement={displayData.savingsPercent}
                totalCost={displayData.actualCost}
              />

              {/* Row 2 Right: Download Reports */}
              <Card className="border-0 shadow-lg h-fit">
                <CardHeader className="pb-3">
                  <CardTitle className="text-lg flex items-center gap-2">
                    <FileDown className="w-5 h-5 text-accent" />
                    Download Reports
                  </CardTitle>
                  <p className="text-sm text-muted-foreground">Export analysis and settlement reports for {monthLabel}</p>
                </CardHeader>
                <CardContent className="pt-0">
                  <DownloadActions
                    mode="onboarded"
                    slotData={[]}
                    totalActualCost={displayData.actualCost}
                    totalSuggestedCost={displayData.recCost}
                    totalSavings={displayData.savings}
                    oaUnits={displayData.actualOaUnits || displayData.totalUnits * (displayData.oaShare / 100)}
                    discomUnits={displayData.actualDiscomUnits || displayData.totalUnits * ((100 - displayData.oaShare) / 100)}
                    hasOaBill={insightsData.hasOaBill}
                    totalUnits={displayData.totalUnits}
                    monthLabel={monthLabel}
                    monthISO={displayData.monthISO}
                    sanctionedLoad={insightsData.sanctionedLoad}
                  />
                </CardContent>
              </Card>

              {/* Optimization Performance Trend (full width) */}
              <div className="md:col-span-2">
                <OptimizationTrendChart />
              </div>
            </div>
          </>
        )}

        {/* Back Button */}
        <div className="mt-8 text-center">
          <Button variant="outline" onClick={handleBack} className="px-8">
            <ArrowLeft className="w-4 h-4 mr-2" />
            {backButtonText}
          </Button>
        </div>
          </div>

          {/* Right sticky sidebar — onboarding CTA */}
          <aside className="lg:sticky lg:top-24 lg:self-start space-y-4">
            <OnboardingRequestCard onRequestCall={() => setShowSetupModal(true)} />
          </aside>
        </div>
      </div>

      <InitialSetupModal open={showSetupModal} onComplete={() => setShowSetupModal(false)} />
    </div>
  );
};

export default InsightsExplorer;
