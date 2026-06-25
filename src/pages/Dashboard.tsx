import { useState, useCallback, useMemo, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronDown } from "lucide-react";
import { Sparkles, Calendar, IndianRupee, FileText, Pencil, Plus, AlertTriangle, ArrowLeft, Monitor, Search } from "lucide-react";
import ProfileMenu from "@/components/ProfileMenu";
import { NotificationBell } from "@/components/consumer/NotificationBell";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";

import { ThemeToggle } from "@/components/ThemeToggle";
import { useToast } from "@/hooks/use-toast";
import { ProltLogo } from "@/components/ProltLogo";
import { 
  isAuthenticated, 
  getActiveCalculation, 
  clearActiveCalculation,
  formatHistoryMonths, 
  CalculationHistoryEntry,
  getApplicationStatus,
  saveApplicationStatus,
  generateApplicationId,
  ApplicationStatus
} from "@/lib/auth";
import { formatCurrency } from "@/lib/calculatorUtils";
import { getSharedDemoData } from "@/lib/sharedProfileData";

// Dashboard Components
import { ApplicationTracker } from "@/components/dashboard";

// Savings Assistant Components
import { ManualEntryFlow } from "@/components/savings-assistant/ManualEntryFlow";
import { FileUploadFlow } from "@/components/savings-assistant/FileUploadFlow";
import { ConsumerMetadataCard } from "@/components/savings-assistant/ConsumerMetadataCard";
import { PreviewSummary } from "@/components/savings-assistant/PreviewSummary";
import { ConfirmationModal } from "@/components/savings-assistant/ConfirmationModal";
import { InlineProgress } from "@/components/savings-assistant/InlineProgress";
import { WelcomeCard } from "@/components/savings-assistant/WelcomeCard";

// Types
import { 
  ManualMonthEntry, 
  ConsumerMetadata, 
  PreviewItem,
  FileMapping,
} from "@/components/savings-assistant/types";

import { formatMonthLabel } from "@/lib/calculatorUtils";
import { toast } from "sonner";
import { InitialSetupModal } from "@/components/consumer/InitialSetupModal";
import { OnboardingRequestCard } from "@/components/shared/OnboardingRequestCard";
import { createRequest as createOnboardingRequest, getActiveRequest, advanceStage, type OnboardingStage } from "@/lib/onboardingRequests";
import { loadTickets as loadSalesTickets, saveTickets as saveSalesTickets, type OnboardingTicket } from "@/lib/salesRBACData";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

type DashboardStep = 'welcome' | 'metadata' | 'manual' | 'upload' | 'preview' | 'calculating';

const Dashboard = ({ hideHero = false }: { hideHero?: boolean }) => {
  const navigate = useNavigate();
  const { toast: toastHook } = useToast();

  // Authentication check
  useEffect(() => {
    if (!isAuthenticated()) {
      navigate('/login', { replace: true });
    }
  }, []);

  // Initial setup modal - only shown when user clicks "Get Started"
  const [showSetupModal, setShowSetupModal] = useState(false);

  // Flow state
  const [step, setStep] = useState<DashboardStep>('welcome');
  const [inputPath, setInputPath] = useState<'upload' | 'manual'>('manual');
  
  // Data state
  const [manualEntries, setManualEntries] = useState<ManualMonthEntry[]>([]);
  const [fileMappings, setFileMappings] = useState<FileMapping[]>([]);
  const [uploadedMonths, setUploadedMonths] = useState<any[]>([]);
  
  const landingSanctionedLoad = localStorage.getItem('landingSanctionedLoad') || '';
  
  const [metadata, setMetadata] = useState<ConsumerMetadata>(() => {
    const defaultMetadata: ConsumerMetadata = {
      state: 'UP',
      discom: '',
      category: 'industrial_general',
      voltageLevel: '33',
      sanctionedLoad: '',
      usesOA: false,
      electricityDutyApplicable: undefined,
      tariff: 'hv2',
      hv1Category: '',
    };
    
    if (landingSanctionedLoad) {
      localStorage.removeItem('landingSanctionedLoad');
      return { ...defaultMetadata, sanctionedLoad: landingSanctionedLoad };
    }
    
    return defaultMetadata;
  });
  
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [activeCalculation, setActiveCalculation] = useState<CalculationHistoryEntry | null>(null);
  const [showOverrideModal, setShowOverrideModal] = useState(false);
  const [applicationStatus, setApplicationStatus] = useState<ApplicationStatus | null>(null);
  const [isEditLoading, setIsEditLoading] = useState(false);
  const [demoMode, setDemoMode] = useState<'auto' | 'first-time' | 'returning'>('auto');

  // Seed the onboarding store + CRM worklist so /request-status loads real data
  // and the customer shows up in /employee/sales. Idempotent per applicationId.
  const seedOnboardingArtifacts = (app: ApplicationStatus, stage: OnboardingStage = 'submitted') => {
    try {
      const setupRaw = localStorage.getItem('initialSetupData');
      const setup = setupRaw ? JSON.parse(setupRaw) : {};
      const companyName = setup.companyName || 'Sharma Steel Industries Pvt Ltd';
      const contactName = setup.contactName || setup.prefilledName || 'Rajesh Kumar';
      const contactPhone = setup.alternatePhone || (setup.prefilledPhone || '').replace(/\D/g, '').slice(-10) || '9876543210';

      let req = getActiveRequest();
      if (!req || req.crmTicketId !== app.applicationId) {
        req = createOnboardingRequest({
          companyName,
          state: setup.state || 'Uttar Pradesh',
          discom: setup.discom,
          crmTicketId: app.applicationId,
          primaryContact: { fullName: contactName, mobile: contactPhone, email: '', designation: '' },
        });
      }
      if (req && stage !== req.stage) advanceStage(req.id, stage);

      const tickets = loadSalesTickets();
      if (!tickets.some(t => t.id === app.applicationId)) {
        const now = new Date().toISOString();
        const newTicket: OnboardingTicket = {
          id: `TKT-${Date.now().toString(36).toUpperCase()}`,
          customerName: companyName,
          currentStage: 'Customer Onboarding',
          assigneeId: 'CRM-001',
          assigneeName: 'Nidhi Sharma',
          createdDate: now,
          lastStageChangeAt: now,
          status: 'Active',
          state: setup.state || 'Uttar Pradesh',
          region: 'North',
          discom: setup.discom || 'Unknown',
          sanctionedLoadMW: 0,
          stageHistory: [{ stage: 'Customer Onboarding', enteredAt: now, changedBy: 'system' }],
          actionNotes: [],
          reassignmentHistory: [],
        };
        tickets.unshift(newTicket);
        saveSalesTickets(tickets);
      }
    } catch (err) {
      console.error('Failed to seed onboarding artifacts', err);
    }
  };

  const handleDemoToggle = (isReturning: boolean) => {
    if (isReturning) {
      setDemoMode('returning');
      setShowSetupModal(false);
      const demoApp: ApplicationStatus = {
        applicationId: 'PROLT-DEMO-2026',
        status: 'document_collection',
        statusHistory: [
          { status: 'submitted', updatedAt: '2026-02-20T10:00:00Z' },
          { status: 'contact_scheduled', updatedAt: '2026-02-21T14:30:00Z' },
          { status: 'document_collection', updatedAt: '2026-02-22T09:00:00Z' },
        ],
        createdAt: '2026-02-20T10:00:00Z',
        updatedAt: '2026-02-22T09:00:00Z',
      };
      saveApplicationStatus(demoApp);
      setApplicationStatus(demoApp);
      seedOnboardingArtifacts(demoApp, 'document_collection');
      setActiveCalculation({
        id: Date.now(),
        date: '2026-02-18',
        months: ['2025-09', '2025-10', '2025-11'],
        totalSavings: 124500,
        savingsPercent: 18.5,
        metadata: { state: 'UP', discom: 'UPPCL', category: 'industrial_general', voltageLevel: '33', sanctionedLoad: '990', usesOA: true },
        entries: [
          { id: 'demo-1', month: '2025-09', tod1: '45000', tod2: '38000', tod3: '52000', tod4: '41000', billAmount: '1250000', expanded: false, peakDemandUnit: 'kw' as const },
          { id: 'demo-2', month: '2025-10', tod1: '47000', tod2: '39500', tod3: '54000', tod4: '42500', billAmount: '1310000', expanded: false, peakDemandUnit: 'kw' as const },
          { id: 'demo-3', month: '2025-11', tod1: '44000', tod2: '37000', tod3: '50000', tod4: '40000', billAmount: '1190000', expanded: false, peakDemandUnit: 'kw' as const },
        ],
      });
      setManualEntries([
        { id: 'demo-1', month: '2025-09', tod1: '45000', tod2: '38000', tod3: '52000', tod4: '41000', billAmount: '1250000', expanded: true, peakDemandUnit: 'kw' as const },
        { id: 'demo-2', month: '2025-10', tod1: '47000', tod2: '39500', tod3: '54000', tod4: '42500', billAmount: '1310000', expanded: false, peakDemandUnit: 'kw' as const },
        { id: 'demo-3', month: '2025-11', tod1: '44000', tod2: '37000', tod3: '50000', tod4: '40000', billAmount: '1190000', expanded: false, peakDemandUnit: 'kw' as const },
      ]);
      setMetadata({ state: 'UP', discom: 'UPPCL', category: 'industrial_general', voltageLevel: '33', sanctionedLoad: '990', usesOA: true });
      setStep('manual');
    } else {
      setDemoMode('first-time');
      setShowSetupModal(true);
      setApplicationStatus(null);
      setActiveCalculation(null);
      setManualEntries([]);
      setMetadata({ state: 'UP', discom: '', category: 'industrial_general', voltageLevel: '33', sanctionedLoad: '', usesOA: false });
      setStep('welcome');
    }
  };


  useEffect(() => {
    const saved = getActiveCalculation();
    if (saved) {
      setActiveCalculation(saved);
      setMetadata(prev => ({
        ...prev,
        state: saved.metadata.state || prev.state,
        discom: saved.metadata.discom || prev.discom,
        category: saved.metadata.category || prev.category,
        voltageLevel: saved.metadata.voltageLevel || prev.voltageLevel,
        sanctionedLoad: saved.metadata.sanctionedLoad || prev.sanctionedLoad,
        usesOA: saved.metadata.usesOA ?? prev.usesOA,
      }));
      if (saved.entries && saved.entries.length > 0) {
        setManualEntries(saved.entries);
      }
      // Keep the welcome step so the dashboard always opens at the welcome view.
      // The saved calculation is surfaced in the right sidebar "Your Saved Calculation" card.
    }
    setApplicationStatus(getApplicationStatus());
  }, []);

  // Handlers
  const handleUploadPath = () => { setInputPath('upload'); setStep('metadata'); };
  const handleManualPath = () => { setInputPath('manual'); setStep('metadata'); };
  const handleBackToWelcome = () => { setStep('welcome'); };

  const handleProceedToManual = () => {
    if (inputPath === 'manual' && metadata.electricityDutyApplicable === undefined) {
      toastHook({ title: "Missing Information", description: "Please select whether Electricity Duty is applicable", variant: "destructive" });
      return;
    }
    if (!isMetadataValid) {
      toastHook({ title: "Missing Information", description: "Please fill all consumer details before proceeding.", variant: "destructive" });
      return;
    }
    // HV-1 always uses the simplified manual flow (no ToD parsing)
    const isHv1 = (metadata.tariff || 'hv2') === 'hv1';
    setStep(inputPath === 'upload' && !isHv1 ? 'upload' : 'manual');
  };

  const handleBackToMetadata = () => { setStep('metadata'); };
  const handlePreview = () => { setStep('preview'); };

  // Bridge: convert upload entries into manual entries and go to preview
  const handleUploadToManual = (entries: any[]) => {
    const converted: ManualMonthEntry[] = entries.map((e) => ({
      id: e.id || (Date.now().toString() + Math.random()),
      month: e.month || e.selectedMonth || e.detectedMonth || '',
      tod1: e.tod1 || e.parsedData?.tod1 || '',
      tod2: e.tod2 || e.parsedData?.tod2 || '',
      tod3: e.tod3 || e.parsedData?.tod3 || '',
      tod4: e.tod4 || e.parsedData?.tod4 || '',
      billAmount: e.billAmount || e.parsedData?.billAmount || '',
      expanded: true,
      peakDemand: e.peakDemand || '',
      peakDemandUnit: (e.peakDemandUnit as 'kva' | 'kw') || 'kva',
      oaTod1: e.oaTod1 || '',
      oaTod2: e.oaTod2 || '',
      oaTod3: e.oaTod3 || '',
      oaTod4: e.oaTod4 || '',
      oaBillAmount: e.oaBillAmount || '',
    }));
    setManualEntries(converted);
    setStep('preview');
  };
  const handleBackToManual = () => { setStep(inputPath === 'upload' ? 'upload' : 'manual'); };

  const handleConfirmClick = () => {
    if (!metadata.sanctionedLoad || parseFloat(metadata.sanctionedLoad) <= 0) {
      toastHook({ title: "Missing Information", description: "Please enter a valid Sanctioned Load.", variant: "destructive" });
      return;
    }
    setConfirmOpen(true);
  };

  const handleStartCalculation = () => { setConfirmOpen(false); setStep('calculating'); };
  const handleCancelCalculation = () => { setStep('preview'); };
  
  const handleRequestCall = () => {
    const now = new Date().toISOString();
    const newApplication: ApplicationStatus = {
      applicationId: generateApplicationId(),
      status: 'submitted',
      statusHistory: [{ status: 'submitted', updatedAt: now }],
      createdAt: now,
      updatedAt: now,
    };
    saveApplicationStatus(newApplication);
    setApplicationStatus(newApplication);
    toast.success("Call request submitted! Our team will contact you soon.", {
      description: `Your Application ID: ${newApplication.applicationId}`,
      duration: 5000,
    });
  };

  const previewItems: PreviewItem[] = useMemo(() => {
    const tariff = metadata.tariff || 'hv2';
    return manualEntries.map(e => {
      const oaTotalKwh = parseFloat(e.oaTod1 || '0') + parseFloat(e.oaTod2 || '0') +
                         parseFloat(e.oaTod3 || '0') + parseFloat(e.oaTod4 || '0');

      let estimatedBill: number | null = null;
      const mbu = parseFloat(e.monthlyBilledUnits || '0') || 0;
      if (tariff === 'hv1' && metadata.hv1Category && mbu > 0) {
        const cat = metadata.hv1Category === 'b' ? 'b' : 'a';
        const isAt11kV = metadata.voltageLevel === '11';
        const HV1_TARIFF: Record<'a' | 'b', { at11kV: { fixed: number; energy: number }; above11kV: { fixed: number; energy: number } }> = {
          a: { at11kV: { fixed: 430, energy: 8.32 }, above11kV: { fixed: 400, energy: 8.12 } },
          b: { at11kV: { fixed: 380, energy: 7.70 }, above11kV: { fixed: 360, energy: 7.50 } },
        };
        const rates = isAt11kV ? HV1_TARIFF[cat].at11kV : HV1_TARIFF[cat].above11kV;
        const sanctionedLoadKva = (parseFloat(metadata.sanctionedLoad || '0') || 0) * 1000;
        estimatedBill = rates.fixed * sanctionedLoadKva + rates.energy * mbu;
      }

      return {
        month: e.month ? formatMonthLabel(e.month) : 'Unknown',
        totalKwh: parseFloat(e.tod1 || '0') + parseFloat(e.tod2 || '0') + 
                  parseFloat(e.tod3 || '0') + parseFloat(e.tod4 || '0'),
        totalBill: parseFloat(e.billAmount) || null,
        oaTotalKwh,
        oaBill: parseFloat(e.oaBillAmount || '0') || null,
        peakDemand: parseFloat(e.peakDemand || '0') || null,
        peakDemandUnit: e.peakDemandUnit || 'kva',
        monthlyBilledUnits: tariff === 'hv1' ? mbu : null,
        estimatedBill,
      };
    });
  }, [manualEntries, metadata]);

  const handleCalculationComplete = useCallback(() => {
    const savingsAssistantData = {
      inputPath,
      fileMappings: [],
      manualEntries,
      metadata,
      previewItems,
      hasOaBill: metadata.usesOA,
    };
    localStorage.setItem('savingsAssistantData', JSON.stringify(savingsAssistantData));
    navigate('/calculator');
  }, [manualEntries, metadata, previewItems, navigate, inputPath]);

  const isMetadataValid = (() => {
    const baseValid = !!(metadata.state && metadata.discom &&
      metadata.voltageLevel && metadata.sanctionedLoad &&
      parseFloat(metadata.sanctionedLoad) >= 0.01 &&
      (inputPath !== 'manual' || metadata.electricityDutyApplicable !== undefined));
    if (!baseValid) return false;
    const tariff = metadata.tariff || 'hv2';
    if (tariff === 'hv1') return !!metadata.hv1Category;
    return !!metadata.category;
  })();

  const handleEditCalculation = useCallback(() => {
    if (!activeCalculation || isEditLoading) return;
    setIsEditLoading(true);
    
    // Restore metadata
    setMetadata(prev => ({
      ...prev,
      state: activeCalculation.metadata.state || prev.state,
      discom: activeCalculation.metadata.discom || prev.discom,
      category: activeCalculation.metadata.category || prev.category,
      voltageLevel: activeCalculation.metadata.voltageLevel || prev.voltageLevel,
      sanctionedLoad: activeCalculation.metadata.sanctionedLoad || prev.sanctionedLoad,
      usesOA: activeCalculation.metadata.usesOA ?? prev.usesOA,
    }));
    
    // Restore entries
    if (activeCalculation.entries?.length > 0) {
      setManualEntries(activeCalculation.entries);
    }
    
    setStep('manual');
    window.scrollTo({ top: 0, behavior: 'smooth' });
    
    setTimeout(() => setIsEditLoading(false), 1500);
  }, [activeCalculation, isEditLoading]);

  const handleCreateNew = () => { setShowOverrideModal(true); };

  const handleConfirmCreateNew = () => {
    clearActiveCalculation();
    setActiveCalculation(null);
    setManualEntries([]);
    setMetadata({
      state: 'UP', discom: '', category: 'industrial_general',
      voltageLevel: '33', sanctionedLoad: '', usesOA: false,
    });
    setStep('welcome');
    setShowOverrideModal(false);
  };

  const isWorkspaceMode = step === 'manual' || step === 'upload';

  // "How It Works" inline card for welcome/metadata steps
  // Collapsible "How It Works"
  const [howItWorksOpen, setHowItWorksOpen] = useState(true);

  const howItWorksCard = (
    <Card className="border-border bg-card overflow-hidden">
      <button
        onClick={() => setHowItWorksOpen(prev => !prev)}
        className="w-full flex items-center justify-between p-4 text-left hover:bg-muted/30 transition-colors"
      >
        <h3 className="font-semibold text-sm">Steps to Get Your Savings</h3>
        <ChevronDown className={`w-4 h-4 text-muted-foreground transition-transform duration-200 ${howItWorksOpen ? 'rotate-180' : ''}`} />
      </button>
      <AnimatePresence initial={false}>
        {howItWorksOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            className="overflow-hidden"
          >
            <ol className="space-y-3 text-xs text-muted-foreground px-4 pb-4">
              <li className="flex gap-2">
                <span className="flex-shrink-0 w-5 h-5 rounded-full bg-secondary/20 text-secondary flex items-center justify-center text-[10px] font-bold">1</span>
                <div><strong className="text-foreground">Choose Your Method</strong><br/>Upload your DISCOM & OA bills for detailed automated analysis or enter your Time-of-Day (ToD) consumption manually.</div>
              </li>
              <li className="flex gap-2">
                <span className="flex-shrink-0 w-5 h-5 rounded-full bg-secondary/20 text-secondary flex items-center justify-center text-[10px] font-bold">2</span>
                <div><strong className="text-foreground">Enter Your Consumer Details</strong><br/>Select your State, DISCOM, Consumer Category, Voltage Level, and Sanctioned Load to personalize your savings calculation.</div>
              </li>
              <li className="flex gap-2">
                <span className="flex-shrink-0 w-5 h-5 rounded-full bg-secondary/20 text-secondary flex items-center justify-center text-[10px] font-bold">3</span>
                <div><strong className="text-foreground">Specify Whether You Use Open Access (OA)</strong><br/>If Yes, provide OA consumption and bill details.<br/>If No, continue with DISCOM consumption details only.</div>
              </li>
              <li className="flex gap-2">
                <span className="flex-shrink-0 w-5 h-5 rounded-full bg-secondary/20 text-secondary flex items-center justify-center text-[10px] font-bold">4</span>
                <div><strong className="text-foreground">Select Billing Month & Provide Data</strong><br/>Choose the billing month and either upload required files (DISCOM bill & daily obligation reports) or manually enter monthly ToD consumption values.</div>
              </li>
              <li className="flex gap-2">
                <span className="flex-shrink-0 w-5 h-5 rounded-full bg-secondary/20 text-secondary flex items-center justify-center text-[10px] font-bold">5</span>
                <div><strong className="text-foreground">Add Demand & Bill Information</strong><br/>Enter Peak Demand and total bill amounts, then review the extracted or manually entered values for accuracy.</div>
              </li>
              <li className="flex gap-2">
                <span className="flex-shrink-0 w-5 h-5 rounded-full bg-secondary/20 text-secondary flex items-center justify-center text-[10px] font-bold">6</span>
                <div><strong className="text-foreground">Confirm & Calculate</strong><br/>Submit your inputs to generate a detailed savings analysis and receive optimized purchase recommendations.</div>
              </li>
            </ol>
          </motion.div>
        )}
      </AnimatePresence>
    </Card>
  );

  // "Keep Documents Ready" card - only shown post-request-submission
  const documentsReadyCard = (
    <Card className="p-4 border-border bg-card">
      <h3 className="font-semibold text-sm mb-2 flex items-center gap-2">
        <FileText className="w-4 h-4 text-accent" />
        Keep These Documents Ready
      </h3>
      <ul className="space-y-1.5 text-xs text-muted-foreground">
        <li className="flex gap-1.5 items-start">
          <span className="text-accent mt-0.5">•</span>
          <span>Last 12 months <strong className="text-foreground">DISCOM electricity bills</strong></span>
        </li>
        <li className="flex gap-1.5 items-start">
          <span className="text-accent mt-0.5">•</span>
          <span><strong className="text-foreground">OA settlement / daily obligation reports</strong> (if using Open Access)</span>
        </li>
        <li className="flex gap-1.5 items-start">
          <span className="text-accent mt-0.5">•</span>
          <span><strong className="text-foreground">Sanctioned load details</strong> from your connection agreement</span>
        </li>
        <li className="flex gap-1.5 items-start">
          <span className="text-accent mt-0.5">•</span>
          <span>Factory / business <strong className="text-foreground">GST and PAN</strong> details</span>
        </li>
      </ul>
    </Card>
  );

  // Right column content
  const rightColumn = (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', height: '100%' }}>
      {/* Onboarding CTA — only on welcome state AND before request is created */}
      {step === 'welcome' && !applicationStatus && (
        <OnboardingRequestCard onRequestCall={() => setShowSetupModal(true)} />
      )}

      {/* Application Tracker */}
      {!hideHero && applicationStatus && (
        <div>
          <ApplicationTracker application={applicationStatus} />
        </div>
      )}


      {/* Saved Calculation */}
      {activeCalculation && (
        <Card className="p-4 bg-card border-border">
          <div className="flex items-center gap-2 mb-3">
            <Sparkles className="w-4 h-4 text-secondary" />
            <h3 className="font-semibold text-sm">Your Saved Calculation</h3>
          </div>
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <Calendar className="w-3.5 h-3.5" />
              <span>{formatHistoryMonths(activeCalculation.months)}</span>
            </div>
            <div className="flex items-center gap-2">
              <IndianRupee className="w-4 h-4 text-accent" />
              <span className="font-semibold text-accent text-base">
                {formatCurrency(activeCalculation.totalSavings)}
              </span>
              <span className="text-[10px] text-muted-foreground">
                ({activeCalculation.savingsPercent.toFixed(1)}% savings)
              </span>
            </div>
            <div className="flex flex-wrap gap-1 mt-1">
              {activeCalculation.metadata.state && (
                <span className="px-1.5 py-0.5 text-[10px] rounded-full bg-secondary/10 text-secondary">{activeCalculation.metadata.state}</span>
              )}
              {activeCalculation.metadata.voltageLevel && (
                <span className="px-1.5 py-0.5 text-[10px] rounded-full bg-secondary/10 text-secondary">{activeCalculation.metadata.voltageLevel} kV</span>
              )}
            </div>
            <p className="text-[10px] text-muted-foreground">
              Calculated on {new Date(activeCalculation.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
            </p>
          </div>
          <div className="mt-3 flex flex-col gap-1.5">
            <Button variant="default" size="sm" className="w-full gap-2 h-8 text-xs" onClick={() => {
              // Prepare savingsAssistantData from activeCalculation so /calculator loads it
              if (activeCalculation) {
                const savingsAssistantData = {
                  inputPath: 'manual',
                  fileMappings: [],
                  manualEntries: activeCalculation.entries || [],
                  metadata: activeCalculation.metadata,
                  previewItems: [],
                  hasOaBill: activeCalculation.metadata.usesOA,
                };
                localStorage.setItem('savingsAssistantData', JSON.stringify(savingsAssistantData));
              }
              navigate('/calculator');
            }}>
              <Sparkles className="w-3.5 h-3.5" /> View Saved Results
            </Button>
            <Button variant="outline" size="sm" className="w-full gap-2 h-8 text-xs" onClick={handleEditCalculation} disabled={isEditLoading}>
              <Pencil className="w-3.5 h-3.5" /> {isEditLoading ? 'Loading...' : 'Edit Calculation'}
            </Button>
            <Button variant="ghost" size="sm" className="w-full gap-2 h-8 text-xs text-destructive hover:text-destructive" onClick={handleCreateNew}>
              <Plus className="w-3.5 h-3.5" /> Create New Calculation
            </Button>
          </div>
        </Card>
      )}
    </div>
  );

  return (
    <>
    <div className={`min-h-screen bg-background font-outfit flex flex-col transition-all duration-300 ${showSetupModal ? 'blur-sm pointer-events-none select-none' : ''}`}>
      {/* Navigation */}
      <nav className="border-b border-border/30 bg-card/50 backdrop-blur-sm sticky top-0 z-50">
        <div className="max-w-[1400px] mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-8">
            {hideHero && (
              <Button variant="ghost" size="icon" onClick={() => navigate("/consumer-home")} className="mr-1">
                <ArrowLeft className="h-5 w-5" />
              </Button>
            )}
            <ProltLogo size="lg" onClick={() => navigate("/")} />
          </div>
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" onClick={() => navigate("/about")}>About</Button>
            <Button variant="ghost" size="sm" onClick={() => navigate("/help")}>Help</Button>
            <NotificationBell />
            <ThemeToggle />
            <ProfileMenu />
          </div>
        </div>
      </nav>

      {/* Demo Toggle Strip */}
      <div className="border-b border-border/20 bg-muted/30">
        <div className="max-w-[1400px] mx-auto px-4 py-2 flex items-center gap-3">
          <div className="flex items-center gap-1.5 text-muted-foreground">
            <Monitor className="w-3.5 h-3.5" />
            <span className="text-[11px] font-medium uppercase tracking-wider">Preview</span>
          </div>
          <div className="flex items-center gap-2">
            <Label htmlFor="request-toggle" className={`text-xs cursor-pointer ${!applicationStatus ? 'text-foreground font-medium' : 'text-muted-foreground'}`}>
              Before Request
            </Label>
            <Switch
              id="request-toggle"
              checked={!!applicationStatus}
              onCheckedChange={(checked) => {
                if (checked) {
                  const now = new Date().toISOString();
                  const demoApp: ApplicationStatus = {
                    applicationId: 'PROLT-DEMO-2026',
                    status: 'document_collection',
                    statusHistory: [
                      { status: 'submitted', updatedAt: '2026-02-20T10:00:00Z' },
                      { status: 'contact_scheduled', updatedAt: '2026-02-21T14:30:00Z' },
                      { status: 'document_collection', updatedAt: '2026-02-22T09:00:00Z' },
                    ],
                    createdAt: '2026-02-20T10:00:00Z',
                    updatedAt: now,
                  };
                  saveApplicationStatus(demoApp);
                  setApplicationStatus(demoApp);
                  seedOnboardingArtifacts(demoApp, 'document_collection');
                } else {
                  setApplicationStatus(null);
                }
              }}
            />
            <Label htmlFor="request-toggle" className={`text-xs cursor-pointer ${applicationStatus ? 'text-foreground font-medium' : 'text-muted-foreground'}`}>
              After Request
            </Label>
          </div>
          <span className="text-[10px] text-muted-foreground/60 ml-2">In-memory only · refresh to reset</span>
        </div>
      </div>


      <div className="max-w-[1400px] mx-auto px-4 py-5 flex-1 w-full">
        {/* Hero - personalized */}
        <div className="text-center mb-3">
          <h1 className="text-xl md:text-2xl font-bold text-foreground mb-0.5">
            Hi {getSharedDemoData().profile.full_name.split(' ')[0]}! Ready to see your real savings potential?
          </h1>
          <p className="text-sm text-muted-foreground max-w-2xl mx-auto">
            To give you an accurate roadmap for energy savings, we need a quick look at your current consumption. Choose the method that works best for you below.
          </p>
        </div>

        {/* === WORKSPACE MODE (manual step) === 3-column layout */}
        {isWorkspaceMode ? (
          <div className="grid grid-cols-12 gap-4 items-start transition-all duration-300 ease-in-out animate-fade-in">
            {/* Left: Consumer Summary - 3 cols */}
            <div className="col-span-12 lg:col-span-3 transition-all duration-300 ease-in-out">
              <ConsumerMetadataCard
                metadata={metadata}
                onChange={setMetadata}
                compact
                onEdit={handleBackToMetadata}
              />
            </div>

            {/* Center: Main Content - 6 cols */}
            <div
              className={`col-span-12 lg:col-span-6 min-w-0 overflow-y-auto transition-all duration-300 ease-in-out ${isEditLoading ? 'ring-2 ring-secondary/40 rounded-lg animate-pulse' : ''}`}
              style={{ maxHeight: '78vh' }}
            >
              {step === 'manual' && (
                <ManualEntryFlow
                  entries={manualEntries}
                  onEntriesChange={setManualEntries}
                  onBack={handleBackToMetadata}
                  onPreview={handlePreview}
                  usesOA={metadata.usesOA}
                  tariff={metadata.tariff || 'hv2'}
                  compact
                />
              )}
              {step === 'upload' && (
                 <FileUploadFlow
                   fileMappings={fileMappings}
                   onFilesChange={setFileMappings}
                   onBack={handleBackToMetadata}
                   onPreview={handlePreview}
                   usesOA={metadata.usesOA}
                   onEntriesReady={(mappings) => handleUploadToManual(mappings)}
                   savedMonths={uploadedMonths}
                   onMonthsChange={setUploadedMonths}
                 />
              )}
            </div>

            {/* Right: Status/Progress - 3 cols */}
            <div className="col-span-12 lg:col-span-3">
              {rightColumn}
            </div>
          </div>
        ) : (
          /* === STANDARD MODE === 2-column layout */
          <div
            className="transition-all duration-300 ease-in-out"
            style={{
              display: 'flex',
              alignItems: 'stretch',
              gap: '1.5rem',
              flexDirection: 'row',
            }}
          >
            {/* Left Column - Main Content */}
            <div style={{ flex: '2', minWidth: 0, display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {/* Welcome Step */}
              {step === 'welcome' && (
                <>
                  <motion.div
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.35, ease: 'easeOut' }}
                  >
                    <WelcomeCard onUploadPath={handleUploadPath} onManualPath={handleManualPath} />
                  </motion.div>
                  <motion.div
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.35, ease: 'easeOut', delay: 0.1 }}
                  >
                    {howItWorksCard}
                  </motion.div>
                  {applicationStatus && (
                    <motion.div
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.35, ease: 'easeOut', delay: 0.2 }}
                    >
                      {documentsReadyCard}
                    </motion.div>
                  )}
                </>
              )}

              {/* Consumer Metadata (full width) for metadata/upload/preview/calculating */}
              {step !== 'welcome' && (
                <>
                  <ConsumerMetadataCard metadata={metadata} onChange={setMetadata} />

                  {step === 'metadata' && (
                    <div className="flex gap-3">
                      <Button onClick={handleBackToWelcome} variant="outline" size="lg">Back</Button>
                      <Button
                        onClick={handleProceedToManual}
                        disabled={!isMetadataValid}
                        className="flex-1 bg-accent hover:bg-accent/90 text-accent-foreground"
                        size="lg"
                      >
                        {(metadata.tariff || 'hv2') === 'hv1'
                          ? 'Continue to Enter Monthly Consumption'
                          : inputPath === 'upload' ? 'Continue to Upload Bills' : 'Continue to Enter ToD Data'}
                      </Button>
                    </div>
                  )}
                </>
              )}

              {/* Preview Step */}
              {step === 'preview' && (
                <PreviewSummary
                  items={previewItems}
                  onBack={handleBackToManual}
                  onConfirm={handleConfirmClick}
                  usesOA={metadata.usesOA}
                  metadata={metadata}
                />
              )}

              {/* Inline Progress */}
              {step === 'calculating' && (
                <InlineProgress
                  isActive={step === 'calculating'}
                  onCancel={handleCancelCalculation}
                  onComplete={handleCalculationComplete}
                />
              )}
            </div>

            {/* Right Column */}
            <div style={{ flex: '1', minWidth: 0, display: 'flex', flexDirection: 'column' }}>
              {rightColumn}
            </div>
          </div>
        )}
      </div>
    </div>

    {/* Modals */}
    <ConfirmationModal open={confirmOpen} onOpenChange={setConfirmOpen} onConfirm={handleStartCalculation} />
    
    <AlertDialog open={showOverrideModal} onOpenChange={setShowOverrideModal}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle className="flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-destructive" />
            Replace Existing Calculation?
          </AlertDialogTitle>
          <AlertDialogDescription>
            Creating a new calculation will override your previous saved data. Do you want to continue?
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction onClick={handleConfirmCreateNew} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
            Yes, Create New
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>

    <InitialSetupModal open={showSetupModal} onComplete={() => {
      setShowSetupModal(false);
      try {
        const existing = getApplicationStatus();
        const now = new Date().toISOString();
        const app: ApplicationStatus = existing ?? {
          applicationId: generateApplicationId(),
          status: 'submitted',
          statusHistory: [{ status: 'submitted', updatedAt: now }],
          createdAt: now,
          updatedAt: now,
        };
        if (!existing) saveApplicationStatus(app);
        setApplicationStatus(app);
        seedOnboardingArtifacts(app, 'submitted');
        if (!existing) toast.success('Request created! Track progress on the right.');
      } catch (err) {
        console.error('Failed to seed onboarding request', err);
      }
    }} />

    </>
  );
};

export default Dashboard;
