import { useState, useMemo, useEffect, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ArrowLeft, Download, FileText, Calculator as CalcIcon, Zap, TrendingUp, PieChart, Info, Database, IndianRupee, Lightbulb, Clock, BarChart3, FileDown, AlertTriangle, AlertCircle } from "lucide-react";
import { Tooltip as UITooltip, TooltipContent, TooltipTrigger, TooltipProvider } from "@/components/ui/tooltip";
import { toast } from "@/hooks/use-toast";
import { ConsumerMetadataCard } from "@/components/savings-assistant/ConsumerMetadataCard";
import { ManualEntryFlow } from "@/components/savings-assistant/ManualEntryFlow";
import { ConsumerMetadata, ManualMonthEntry } from "@/components/savings-assistant/types";
import { useNavigate, useSearchParams } from "react-router-dom";
import { SummaryCardsWithSelector } from "@/components/savings-assistant/SummaryCardsWithSelector";
import { TariffSensitivitySlider } from "@/components/insights/TariffSensitivitySlider";
import { DownloadActions } from "@/components/savings-assistant/DownloadActions";
import { InlineProgress } from "@/components/savings-assistant/InlineProgress";
import { 
  LineChart, Line, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, 
  ComposedChart, BarChart, Bar, PieChart as RechartsPieChart, Pie, Cell, Legend 
} from "recharts";
import Breadcrumb from "@/components/Breadcrumb";
import { ThemeToggle } from "@/components/ThemeToggle";
import ProfileMenu from "@/components/ProfileMenu";
import NotificationCenter from "@/components/NotificationCenter";

import { ProltLogo } from "@/components/ProltLogo";
import { isAuthenticated, saveActiveCalculation } from "@/lib/auth";
import {
  MonthEntry,
  SlotData,
  CalculationResult,
  MonthSummary,
  computeSavings,
  generateDemoData,
  exportToCSV,
  downloadCSV,
  formatCurrency,
  formatMonthLabel,
  parseMonthISO,
  predictIEXPrice,
  getUPTariffConfig,
  getToDMultiplier,
} from "@/lib/calculatorUtils";

// HV-1 tariff rate table (Rs/kVA fixed, Rs/kVAh energy)
const HV1_TARIFF_TABLE = {
  a: { at11kV: { fixed: 430, energy: 8.32 }, above11kV: { fixed: 400, energy: 8.12 } },
  b: { at11kV: { fixed: 380, energy: 7.70 }, above11kV: { fixed: 360, energy: 7.50 } },
} as const;

function computeHv1Result(
  entries: ManualMonthEntry[],
  metadata: ConsumerMetadata,
): CalculationResult {
  const cat: 'a' | 'b' = metadata.hv1Category === 'b' ? 'b' : 'a';
  const isAt11kV = metadata.voltageLevel === '11';
  const rates = isAt11kV ? HV1_TARIFF_TABLE[cat].at11kV : HV1_TARIFF_TABLE[cat].above11kV;
  const sanctionedLoadKva = (parseFloat(metadata.sanctionedLoad || '0') || 0) * 1000;
  // Simplified OA optimization: ~18% saving on energy component
  const oaSavingFactor = 0.18;

  const validEntries = entries.filter(
    (e) => e.month && parseFloat(e.monthlyBilledUnits || '0') > 0,
  );

  const monthlySummaries: MonthSummary[] = validEntries.map((e) => {
    const mbu = parseFloat(e.monthlyBilledUnits || '0');
    const fixed = rates.fixed * sanctionedLoadKva;
    const energy = rates.energy * mbu;
    const computed = fixed + energy;
    const entered = parseFloat(e.billAmount || '0');
    const actualCost = entered > 0 ? entered : computed;
    // Always show potential Prolt-optimized cost (OA savings on energy component)
    const recCost = fixed + energy * (1 - oaSavingFactor);
    return {
      monthISO: e.month,
      monthLabel: formatMonthLabel(e.month),
      actualCost: Math.round(actualCost),
      recCost: Math.round(recCost),
      savings: Math.round(actualCost - recCost),
      savingsPercent:
        actualCost > 0 ? Math.round(((actualCost - recCost) / actualCost) * 100) : 0,
      oaShare: 50,
      totalUnits: Math.round(mbu),
      actualOaUnits: 0,
      actualDiscomUnits: Math.round(mbu),
      recommendedOaUnits: Math.round(mbu * 0.5),
      recommendedDiscomUnits: Math.round(mbu * 0.5),
    };
  });

  const totalActualCost = monthlySummaries.reduce((s, m) => s + m.actualCost, 0);
  const totalRecCost = monthlySummaries.reduce((s, m) => s + m.recCost, 0);
  const totalSavings = totalActualCost - totalRecCost;
  const totalUnits = monthlySummaries.reduce((s, m) => s + m.totalUnits, 0);

  return {
    totalActualCost,
    totalRecCost,
    totalSavings,
    adjustedSavings: Math.round(totalSavings * 0.9),
    savingsPercent: totalActualCost > 0 ? Math.round((totalSavings / totalActualCost) * 100) : 0,
    totalUnits,
    oaSharePercent: 50,
    discomSharePercent: 50,
    actualOaSharePercent: 0,
    actualDiscomSharePercent: 100,
    monthlySummaries,
    slotData: [],
    iexRowsCount: 0,
    hasOaBills: false,
  };
}

// Source Mix colors - green shades for OA/DISCOM breakdown
const SOURCE_MIX_COLORS = ['hsl(142, 55%, 40%)', 'hsl(142, 55%, 65%)']; // Dark green for OA, Light green for DISCOM
// Savings comparison colors - red for actual, green for recommended
const MONTHLY_COLORS = { actual: 'hsl(0, 72%, 51%)', recommended: 'hsl(142, 55%, 45%)' };
// Day-wise breakdown colors - greens for actual vs suggested
const DAY_WISE_COLORS = { actualPaid: 'hsl(142, 71%, 75%)', proltSuggested: 'hsl(142, 71%, 35%)' };

const Calculator = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const fromHistory = searchParams.get('fromHistory') === 'true';
  const sectionParam = searchParams.get('section');
  const monthParam = searchParams.get('month');
  
  // Configuration state - initialize from localStorage sources (prioritized)
  const getInitialConfig = () => {
    const hasSectionParam = !!sectionParam;

    // Priority 1: New data from Savings Assistant wizard (Dashboard flow)
    const savedAssistant = !hasSectionParam
      ? localStorage.getItem('savingsAssistantData')
      : null;
    if (savedAssistant) {
      try {
        const data = JSON.parse(savedAssistant);
        if (data.metadata) {
          return {
            state: data.metadata.state?.toLowerCase() || 'up',
            discom: data.metadata.discom || '',
            category: data.metadata.category || 'industrial_general',
            voltageLevel: data.metadata.voltageLevel || '11',
            sanctionedLoad: data.metadata.sanctionedLoad || '',
            usesOA: data.metadata.usesOA || data.hasOaBill || false,
            tariff: data.metadata.tariff || 'hv2',
            hv1Category: data.metadata.hv1Category || '',
            monthEntries: [] as MonthEntry[],
          };
        }
      } catch {}
    }
    
    const persistedState = localStorage.getItem('calculatorPersistentState');
    if (persistedState) {
      try {
        const parsed = JSON.parse(persistedState);
        return {
          state: parsed.config?.state || 'up',
          discom: parsed.config?.discom || '',
          category: parsed.config?.category || 'industrial_general',
          voltageLevel: parsed.config?.voltageLevel || '11',
          sanctionedLoad: parsed.config?.sanctionedLoad || '',
          usesOA: parsed.config?.usesOA || false,
          tariff: parsed.config?.tariff || 'hv2',
          hv1Category: parsed.config?.hv1Category || '',
          monthEntries: parsed.monthEntries || [],
        };
      } catch {}
    }
    
    const dashboardData = localStorage.getItem('dashboardCalculatorData');
    if (dashboardData) {
      try {
        const data = JSON.parse(dashboardData);
        return {
          state: data.state || 'up',
          discom: data.discom || '',
          category: data.category || 'industrial_general',
          voltageLevel: data.voltageLevel || '11',
          sanctionedLoad: data.sanctionedLoad || '',
          usesOA: data.usesOA || false,
          tariff: data.tariff || 'hv2',
          hv1Category: data.hv1Category || '',
          monthEntries: data.monthEntries || [],
        };
      } catch {}
    }
    
    const landingData = localStorage.getItem('landingCalculatorData');
    if (landingData) {
      try {
        const data = JSON.parse(landingData);
        return {
          state: data.state || 'up',
          discom: '',
          category: data.customerType === 'commercial' ? 'commercial' : 
                   data.customerType === 'energy-intensive' ? 'energy_intensive' : 'industrial_general',
          voltageLevel: data.voltageLevel || '11',
          sanctionedLoad: data.sanctionedLoad || '',
          usesOA: false,
          tariff: 'hv2',
          hv1Category: '',
          monthEntries: [],
        };
      } catch {}
    }
    
    return {
      state: 'up', discom: '', category: 'industrial_general',
      voltageLevel: '11', sanctionedLoad: '', usesOA: false,
      tariff: 'hv2', hv1Category: '', monthEntries: [],
    };
  };
  
  const initialConfig = getInitialConfig();
  
  const [state, setState] = useState(initialConfig.state);
  const [category, setCategory] = useState(initialConfig.category);
  const [voltageLevel, setVoltageLevel] = useState(initialConfig.voltageLevel);
  const [sanctionedLoad, setSanctionedLoad] = useState(initialConfig.sanctionedLoad);
  
  const [metadata, setMetadata] = useState<ConsumerMetadata>({
    state: initialConfig.state === 'up' ? 'UP' : initialConfig.state,
    discom: (initialConfig as any).discom || '',
    category: initialConfig.category,
    voltageLevel: initialConfig.voltageLevel,
    sanctionedLoad: initialConfig.sanctionedLoad,
    usesOA: (initialConfig as any).usesOA || false,
    tariff: ((initialConfig as any).tariff || 'hv2') as 'hv1' | 'hv2',
    hv1Category: ((initialConfig as any).hv1Category || '') as '' | 'a' | 'b',
  });

  const isHv1 = (metadata.tariff || 'hv2') === 'hv1';
  
  // Monthly entries state
  const [monthEntries, setMonthEntries] = useState<MonthEntry[]>(initialConfig.monthEntries);
  
  // ManualMonthEntry adapter for ManualEntryFlow
  const [manualEntries, setManualEntries] = useState<ManualMonthEntry[]>(() => {
    return initialConfig.monthEntries.map((e: MonthEntry) => ({
      id: e.id,
      month: e.monthISO,
      tod1: e.tod1,
      tod2: e.tod2,
      tod3: e.tod3,
      tod4: e.tod4,
      billAmount: e.billAmount,
      expanded: e.expanded ?? true,
      oaTod1: '',
      oaTod2: '',
      oaTod3: '',
      oaTod4: '',
      oaBillAmount: '',
      peakDemand: '',
      peakDemandUnit: 'kw' as const,
    }));
  });
  
  // Sync metadata changes back to individual state variables
  const handleMetadataChange = useCallback((newMeta: ConsumerMetadata) => {
    setMetadata(newMeta);
    setState(newMeta.state.toLowerCase());
    setCategory(newMeta.category);
    setVoltageLevel(newMeta.voltageLevel);
    setSanctionedLoad(newMeta.sanctionedLoad);
    setHasOaBill(newMeta.usesOA);
  }, []);
  
  // Sync ManualMonthEntry changes to MonthEntry
  const handleManualEntriesChange = useCallback((newEntries: ManualMonthEntry[]) => {
    setManualEntries(newEntries);
    const converted: MonthEntry[] = newEntries.map(e => ({
      id: e.id,
      monthISO: e.month,
      expanded: e.expanded,
      billAmount: e.billAmount,
      tod1: e.tod1,
      tod2: e.tod2,
      tod3: e.tod3,
      tod4: e.tod4,
      oaUnits: (parseFloat(e.oaTod1 || '0') + parseFloat(e.oaTod2 || '0') + parseFloat(e.oaTod3 || '0') + parseFloat(e.oaTod4 || '0')) || 0,
      oaSpend: parseFloat(e.oaBillAmount || '0') || 0,
    }));
    setMonthEntries(converted);
  }, []);
  
  // Results state - initialize from localStorage if returning to calculator (any section)
  const [results, setResults] = useState<CalculationResult | null>(() => {
    // Always try to restore results if we have them (for both overall and monthly sections)
    const persistedResults = localStorage.getItem('calculatorPersistentResults');
    if (persistedResults) {
      try {
        return JSON.parse(persistedResults);
      } catch (e) {
        console.error('Error parsing persisted results:', e);
      }
    }
    return null;
  });
  
  const [selectedMonth, setSelectedMonth] = useState<string>(() => {
    if (monthParam) return monthParam;
    // Try to get first month from persisted results
    const persistedResults = localStorage.getItem('calculatorPersistentResults');
    if (persistedResults) {
      try {
        const parsed = JSON.parse(persistedResults);
        if (parsed.monthlySummaries?.length > 0) {
          return parsed.monthlySummaries[0].monthISO;
        }
      } catch (e) {}
    }
    return "";
  });
  
  // Section toggle: 'overall' or 'monthly'
  const [currentSection, setCurrentSection] = useState<'overall' | 'monthly'>(
    sectionParam === 'monthly' ? 'monthly' : 'overall'
  );
  
  // Formula modal state
  const [selectedSlot, setSelectedSlot] = useState<SlotData | null>(null);
  const [showFormulaModal, setShowFormulaModal] = useState(false);

  // NEW: Submission and calculation state - also check persisted results
  const [hasSubmitted, setHasSubmitted] = useState(() => {
    // If we have persisted results, consider the form as submitted
    const persistedResults = localStorage.getItem('calculatorPersistentResults');
    return !!persistedResults;
  });
  const [isCalculating, setIsCalculating] = useState(false);
  const [shouldAutoCalculate, setShouldAutoCalculate] = useState(false);
  const [hasOaBill, setHasOaBill] = useState(false);
  const [hasDiscomBill, setHasDiscomBill] = useState(false);

  // Persist state to localStorage whenever results change
  useEffect(() => {
    if (results) {
      try {
        localStorage.setItem('calculatorPersistentResults', JSON.stringify(results));
        localStorage.setItem('calculatorPersistentState', JSON.stringify({
          config: { state, category, voltageLevel, sanctionedLoad, discom: metadata.discom, usesOA: metadata.usesOA },
          monthEntries
        }));
      } catch (e) {
        console.error('Error persisting results:', e);
      }
    }
  }, [results, state, category, voltageLevel, sanctionedLoad, monthEntries, metadata.discom, metadata.usesOA]);

  // Authentication check
  useEffect(() => {
    if (!isAuthenticated()) {
      navigate('/login');
    }
  }, [navigate]);

  // Sync selectedMonth with monthParam when it changes (for browser back/forward)
  useEffect(() => {
    if (monthParam && results?.monthlySummaries?.length > 0) {
      const monthExists = results.monthlySummaries.some(m => m.monthISO === monthParam);
      if (monthExists && selectedMonth !== monthParam) {
        setSelectedMonth(monthParam);
      }
    }
  }, [monthParam]);

  // Pre-fill data from history, savings assistant, dashboard, or landing page
  useEffect(() => {
    // If we already have both results and month entries (e.g., returning from Insights or browser back)
    // and this is not a history reload, skip all pre-fill logic.
    if (!fromHistory && results && monthEntries.length > 0) {
      console.log('Using existing calculatorPersistentState and results, skipping pre-fill');
      return;
    }
    
    // Check for calculation history data first (from Dashboard Recent Calculations)
    if (fromHistory) {
      const historyData = localStorage.getItem('calculationHistoryEntry');
      if (historyData) {
        try {
          const entry = JSON.parse(historyData);
          
          // Set metadata
          if (entry.metadata) {
            if (entry.metadata.state) setState(entry.metadata.state.toLowerCase());
            if (entry.metadata.category) setCategory(entry.metadata.category);
            if (entry.metadata.voltageLevel) setVoltageLevel(entry.metadata.voltageLevel);
            if (entry.metadata.sanctionedLoad) setSanctionedLoad(entry.metadata.sanctionedLoad);
          }
          
          // Set entries
          if (entry.entries && entry.entries.length > 0) {
            setMonthEntries(entry.entries);
          }
          
          // Restore results if available
          if (entry.results) {
            setResults(entry.results);
            setHasSubmitted(true);
            if (entry.results.monthlySummaries?.length > 0) {
              setSelectedMonth(entry.results.monthlySummaries[0].monthISO);
            }
            // Persist to localStorage for back navigation
            localStorage.setItem('calculatorPersistentResults', JSON.stringify(entry.results));
            localStorage.setItem('calculatorPersistentState', JSON.stringify({
              config: { 
                state: entry.metadata?.state?.toLowerCase() || 'up', 
                category: entry.metadata?.category || 'industrial_general', 
                voltageLevel: entry.metadata?.voltageLevel || '11', 
                sanctionedLoad: entry.metadata?.sanctionedLoad || '' 
              },
              monthEntries: entry.entries || []
            }));
          }
          
          // Trigger recalculation to regenerate slotData (which is stripped from history for storage)
          setShouldAutoCalculate(true);
          
          localStorage.removeItem('calculationHistoryEntry');
          return;
        } catch (e) {
          console.error('Error parsing calculation history data:', e);
        }
      }
    }
    
    // Check for savings assistant data first (from Dashboard wizard)
    const savingsAssistantData = localStorage.getItem('savingsAssistantData');
    if (savingsAssistantData) {
      try {
        const data = JSON.parse(savingsAssistantData);
        console.log('Loading savings assistant data:', data);
        
        // Set metadata
        if (data.metadata) {
          if (data.metadata.state) setState(data.metadata.state.toLowerCase());
          if (data.metadata.category) setCategory(data.metadata.category);
          if (data.metadata.voltageLevel) setVoltageLevel(data.metadata.voltageLevel);
          if (data.metadata.sanctionedLoad) setSanctionedLoad(data.metadata.sanctionedLoad);
        }
        
        // Convert wizard data to MonthEntry format
        let entries: MonthEntry[] = [];
        let oaBillUploaded = false;
        
        if (data.inputPath === 'upload' && data.fileMappings?.length > 0) {
          // Group file mappings by month to handle merged entries
          const monthDataMap = new Map<string, { 
            discomData?: any; 
            oaData?: any;
            hasDiscom: boolean;
            hasOa: boolean;
          }>();
          
          data.fileMappings
            .filter((fm: any) => fm.selectedMonth)
            .forEach((fm: any) => {
              const month = fm.selectedMonth;
              const existing = monthDataMap.get(month) || { hasDiscom: false, hasOa: false };
              
              // Check if this file mapping has both types (merged)
              if (fm.hasDiscomBill && fm.hasOaBill) {
                existing.discomData = fm.parsedData;
                existing.oaData = fm.parsedOaData;
                existing.hasDiscom = true;
                existing.hasOa = true;
              } else if (fm.fileType === 'oa' || fm.hasOaBill) {
                existing.oaData = fm.parsedOaData;
                existing.hasOa = true;
              } else {
                existing.discomData = fm.parsedData;
                existing.hasDiscom = true;
              }
              
              monthDataMap.set(month, existing);
            });
          
          // Create entries from the grouped data
          entries = Array.from(monthDataMap.entries()).map(([monthISO, monthData]) => {
            // Track OA bill uploads
            if (monthData.hasOa && monthData.oaData) {
              oaBillUploaded = true;
            }
            
            // Prefer DISCOM data for ToD breakdown, supplement with OA units
            const discom = monthData.discomData;
            const oa = monthData.oaData;
            
            // If we have DISCOM data, use it for ToD; if OA only, distribute by standard pattern
            const tod1 = discom?.tod1 || (oa ? String(Math.round((oa.totalUnits || 0) * 0.35)) : '');
            const tod2 = discom?.tod2 || (oa ? String(Math.round((oa.totalUnits || 0) * 0.30)) : '');
            const tod3 = discom?.tod3 || (oa ? String(Math.round((oa.totalUnits || 0) * 0.25)) : '');
            const tod4 = discom?.tod4 || (oa ? String(Math.round((oa.totalUnits || 0) * 0.10)) : '');
            
            // Bill amount: prefer DISCOM, fallback to OA spend
            const billAmount = discom?.billAmount || (oa ? String(Math.round(oa.totalSpend || 0)) : '');
            
            return {
              id: `${Date.now()}-${Math.random()}`,
              monthISO,
              expanded: true,
              billAmount,
              tod1,
              tod2,
              tod3,
              tod4,
              // Store OA data for later reference
              oaUnits: oa?.totalUnits || 0,
              oaSpend: oa?.totalSpend || 0,
            } as MonthEntry;
          });
          
          console.log('Created entries from file uploads (merged):', entries);
        } else if (
          (data.inputPath === 'manual' || data.metadata?.tariff === 'hv1' ||
            (!data.fileMappings?.length && data.manualEntries?.length > 0)) &&
          data.manualEntries?.length > 0
        ) {
          entries = data.manualEntries
            .filter((e: any) => e.month)
            .map((e: any) => ({
              id: e.id || `${Date.now()}-${Math.random()}`,
              monthISO: e.month,
              expanded: true,
              billAmount: e.billAmount || '',
              tod1: e.tod1 || '',
              tod2: e.tod2 || '',
              tod3: e.tod3 || '',
              tod4: e.tod4 || '',
            }));
          // Preserve full manualEntries (incl. HV-1 fields: monthlyBilledUnits, peakDemand)
          setManualEntries(
            data.manualEntries.filter((e: any) => e.month).map((e: any) => ({
              id: e.id || `${Date.now()}-${Math.random()}`,
              month: e.month,
              tod1: e.tod1 || '',
              tod2: e.tod2 || '',
              tod3: e.tod3 || '',
              tod4: e.tod4 || '',
              billAmount: e.billAmount || '',
              expanded: true,
              oaTod1: e.oaTod1 || '',
              oaTod2: e.oaTod2 || '',
              oaTod3: e.oaTod3 || '',
              oaTod4: e.oaTod4 || '',
              oaBillAmount: e.oaBillAmount || '',
              peakDemand: e.peakDemand || '',
              peakDemandUnit: e.peakDemandUnit || 'kw',
              monthlyBilledUnits: e.monthlyBilledUnits || '',
            }))
          );
          // Sync metadata with tariff info from dashboard payload
          if (data.metadata) {
            setMetadata(prev => ({
              ...prev,
              tariff: data.metadata.tariff || prev.tariff || 'hv2',
              hv1Category: data.metadata.hv1Category || prev.hv1Category || '',
              discom: data.metadata.discom || prev.discom,
              usesOA: data.metadata.usesOA ?? prev.usesOA,
            }));
          }
          console.log('Created entries from manual input:', entries);
        }

        
        if (entries.length > 0) {
          setMonthEntries(entries);
          // Auto-calculate since user already went through progress on Dashboard
          setShouldAutoCalculate(true);
          // Track upload-based bill flags. Manual entries do NOT enable insights.
          if (data.inputPath === 'upload' && data.fileMappings?.length > 0) {
            const discomDetected = data.fileMappings.some(
              (fm: any) => fm.hasDiscomBill || fm.fileType === 'discom'
            );
            const oaDetected = data.fileMappings.some(
              (fm: any) => fm.hasOaBill || fm.fileType === 'oa'
            );
            setHasDiscomBill(discomDetected);
            if (oaDetected || data.hasOaBill) {
              setHasOaBill(true);
            }
          } else {
            // Manual entry path → no insights
            setHasDiscomBill(false);
            setHasOaBill(false);
          }
        } else {
          console.warn('No valid entries found in savings assistant data');
        }
        
        localStorage.removeItem('savingsAssistantData');
        return;
      } catch (e) {
        console.error('Error parsing savings assistant data:', e);
      }
    }
    
    // Check for dashboard data
    const dashboardData = localStorage.getItem('dashboardCalculatorData');
    if (dashboardData) {
      try {
        const data = JSON.parse(dashboardData);
        if (data.state) setState(data.state);
        if (data.category) setCategory(data.category);
        if (data.voltageLevel) setVoltageLevel(data.voltageLevel);
        if (data.sanctionedLoad) setSanctionedLoad(data.sanctionedLoad);
        if (data.monthEntries && data.monthEntries.length > 0) {
          setMonthEntries(data.monthEntries);
        }
        localStorage.removeItem('dashboardCalculatorData');
        return;
      } catch (e) {
        console.error('Error parsing dashboard calculator data:', e);
      }
    }

    // Check for landing page data
    const savedData = localStorage.getItem('landingCalculatorData');
    const landingResults = localStorage.getItem('landingCalculatorResults');
    
    if (savedData) {
      try {
        const data = JSON.parse(savedData);
        // Map landing page data to calculator config
        if (data.state === 'up') setState('up');
        
        // Map customer type
        if (data.customerType === 'commercial') setCategory('commercial');
        else if (data.customerType === 'energy-intensive') setCategory('energy_intensive');
        else if (data.customerType === 'industrial-general') setCategory('industrial_general');
        
        // Set voltage level
        if (data.voltageLevel) setVoltageLevel(data.voltageLevel);
        
        // Set sanctioned load - landing page already uses MW
        if (data.sanctionedLoad) {
          setSanctionedLoad(data.sanctionedLoad);
        }
        
        // Generate month entries from landing page data
        const workingHours = parseFloat(data.workingHours) || 10;
        const demandMW = parseFloat(data.averageDemand) || 1.0;
        const demandKW = demandMW * 1000;
        const monthlyConsumption = demandKW * workingHours * 30;
        
        // Create a default month entry based on landing data
        const currentMonth = new Date().toISOString().slice(0, 7);
        const defaultEntry: MonthEntry = {
          id: `landing-${Date.now()}`,
          monthISO: currentMonth,
          expanded: false,
          billAmount: String(Math.round(monthlyConsumption * 7.5)), // Approximate bill
          tod1: String(Math.round(monthlyConsumption * 0.35)),
          tod2: String(Math.round(monthlyConsumption * 0.30)),
          tod3: String(Math.round(monthlyConsumption * 0.25)),
          tod4: String(Math.round(monthlyConsumption * 0.10)),
        };
        setMonthEntries([defaultEntry]);
        
        // If we have landing results, convert and display them
        if (landingResults) {
          const parsedResults = JSON.parse(landingResults);
          
          // Convert landing results to CalculationResult format
          const convertedResults: CalculationResult = {
            totalActualCost: parsedResults.current,
            totalRecCost: parsedResults.optimized,
            totalSavings: parsedResults.savings,
            adjustedSavings: Math.round(parsedResults.savings * 0.9),
            savingsPercent: Math.round((parsedResults.savings / parsedResults.current) * 100),
            totalUnits: parsedResults.unitsConsumed,
            oaSharePercent: 50, // Recommended OA capped at 50% for industrial_general
            discomSharePercent: 50,
            actualOaSharePercent: 0, // No OA bills uploaded from landing
            actualDiscomSharePercent: 100,
            monthlySummaries: [{
              monthISO: currentMonth,
              monthLabel: new Date(currentMonth + '-01').toLocaleDateString('en-US', { month: 'short', year: 'numeric' }),
              actualCost: parsedResults.current,
              recCost: parsedResults.optimized,
              savings: parsedResults.savings,
              savingsPercent: Math.round((parsedResults.savings / parsedResults.current) * 100),
              oaShare: 50,
              totalUnits: parsedResults.unitsConsumed,
              actualOaUnits: 0,
              actualDiscomUnits: parsedResults.unitsConsumed,
              recommendedOaUnits: Math.round(parsedResults.unitsConsumed * 0.5),
              recommendedDiscomUnits: Math.round(parsedResults.unitsConsumed * 0.5),
            }],
            slotData: [],
            iexRowsCount: 0,
            hasOaBills: false,
          };
          
          setResults(convertedResults);
          setHasSubmitted(true);
          setSelectedMonth(currentMonth);
          localStorage.removeItem('landingCalculatorResults');
        }
        
        // Clear localStorage after reading
        localStorage.removeItem('landingCalculatorData');
      } catch (e) {
        console.error('Error parsing landing calculator data:', e);
      }
    }
  }, [fromHistory]);

  // Auto-calculate when coming from Dashboard wizard
  useEffect(() => {
    const hasEntries = isHv1 ? manualEntries.length > 0 : monthEntries.length > 0;
    if (shouldAutoCalculate && hasEntries && sanctionedLoad) {
      setShouldAutoCalculate(false);
      const load = parseFloat(sanctionedLoad) || 0.5;
      const result = isHv1
        ? computeHv1Result(manualEntries, metadata)
        : computeSavings(monthEntries, category, voltageLevel, load);
      setResults(result);
      setHasSubmitted(true);
      if (result.monthlySummaries.length > 0) {
        setSelectedMonth(result.monthlySummaries[0].monthISO);
      }
      if (result.totalSavings > 0) {
        const months = (isHv1 ? manualEntries.map(e => e.month) : monthEntries.map(e => e.monthISO)).filter(Boolean);
        const savedAssistant = (() => { try { return JSON.parse(localStorage.getItem('savingsAssistantData') || '{}'); } catch { return {}; } })();
        saveActiveCalculation({
          months,
          totalSavings: result.totalSavings,
          savingsPercent: result.savingsPercent,
          metadata: { state, category, voltageLevel, sanctionedLoad, discom: savedAssistant.metadata?.discom, usesOA: savedAssistant.hasOaBill, tariff: metadata.tariff, hv1Category: metadata.hv1Category },
          entries: monthEntries,
          results: result,
        });
      }
    }
  }, [shouldAutoCalculate, monthEntries, manualEntries, sanctionedLoad, category, voltageLevel, state, isHv1, metadata]);

  
  // Generate timeline data from user inputs or results - sorted chronologically
  const timelineData = useMemo(() => {
    const config = getUPTariffConfig(category, voltageLevel);
    
    // If we have results, use actual data - sorted chronologically
    if (results && results.monthlySummaries.length > 0) {
      const sortedSummaries = [...results.monthlySummaries].sort((a, b) => 
        a.monthISO.localeCompare(b.monthISO)
      );
      return sortedSummaries.map(summary => {
        const { month } = parseMonthISO(summary.monthISO);
        const avgPrice = predictIEXPrice(12, month); // Noon price as average
        const avgDemand = summary.totalUnits / 30; // Daily average
        return {
          month: summary.monthLabel,
          monthISO: summary.monthISO,
          demand: Math.round(avgDemand),
          price: avgPrice,
          discomRate: config.baseEnergy * getToDMultiplier(12, month, config),
        };
      });
    }
    
    // If we have month entries with data, generate preview - sorted chronologically
    if (monthEntries.length > 0) {
      const sortedEntries = [...monthEntries]
        .filter(entry => entry.monthISO)
        .sort((a, b) => a.monthISO.localeCompare(b.monthISO));
      return sortedEntries.map(entry => {
          const { month } = parseMonthISO(entry.monthISO);
          const totalUnits = (parseFloat(entry.tod1) || 0) + (parseFloat(entry.tod2) || 0) + 
                           (parseFloat(entry.tod3) || 0) + (parseFloat(entry.tod4) || 0);
          const avgPrice = predictIEXPrice(12, month);
          return {
            month: formatMonthLabel(entry.monthISO),
            monthISO: entry.monthISO,
            demand: totalUnits > 0 ? Math.round(totalUnits / 30) : 0,
            price: avgPrice,
            discomRate: config.baseEnergy * getToDMultiplier(12, month, config),
          };
        });
    }
    
    // Default empty state with sample months
    const defaultMonths = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'];
    return defaultMonths.map((m, idx) => ({
      month: m,
      demand: 0,
      price: predictIEXPrice(12, idx + 1),
      discomRate: config.baseEnergy,
    }));
  }, [monthEntries, results, category, voltageLevel]);

  // REMOVED: Auto-calculation - now triggered only on Submit button click
  // Calculation is handled by calculateSavings function called on submit

  // Sync monthEntries back to manualEntries when prefilled from localStorage/history
  useEffect(() => {
    if (monthEntries.length > 0 && manualEntries.length === 0) {
      setManualEntries(monthEntries.map(e => ({
        id: e.id,
        month: e.monthISO,
        tod1: e.tod1,
        tod2: e.tod2,
        tod3: e.tod3,
        tod4: e.tod4,
        billAmount: e.billAmount,
        expanded: e.expanded ?? true,
        oaTod1: '',
        oaTod2: '',
        oaTod3: '',
        oaTod4: '',
        oaBillAmount: '',
        peakDemand: '',
        peakDemandUnit: 'kw' as const,
      })));
    }
  }, [monthEntries.length]);

  // Clear all entries
  const clearEntries = () => {
    setMonthEntries([]);
    setResults(null);
  };

  // Load demo data
  const loadDemoData = () => {
    const demoData = generateDemoData();
    setMonthEntries(demoData);
    setSanctionedLoad("0.5");
  };

  // Calculate savings - triggered only on Submit button click
  const calculateSavings = () => {
    if (isHv1) {
      const valid = manualEntries.filter(
        (e) => e.month && parseFloat(e.monthlyBilledUnits || '0') > 0,
      );
      if (valid.length === 0) {
        toast({
          title: "Missing Data",
          description: "Please enter Monthly Billed Units for at least one month.",
          variant: "destructive",
        });
        return;
      }
      if (!metadata.hv1Category) {
        toast({
          title: "Missing Consumer Category",
          description: "Please select HV-1 Consumer Category (A or B).",
          variant: "destructive",
        });
        return;
      }
      setIsCalculating(true);
      setHasSubmitted(true);
      return;
    }

    // HV-2 path
    if (monthEntries.length === 0) {
      toast({ title: "No Data", description: "Please add at least one month entry to calculate savings.", variant: "destructive" });
      return;
    }
    const validEntries = monthEntries.filter(e => e.monthISO && e.monthISO.trim() !== '');
    if (validEntries.length === 0) {
      toast({ title: "Invalid Data", description: "Please select a valid month for at least one entry.", variant: "destructive" });
      return;
    }
    const hasConsumption = validEntries.some(e => {
      const total = (parseFloat(e.tod1) || 0) + (parseFloat(e.tod2) || 0) +
                    (parseFloat(e.tod3) || 0) + (parseFloat(e.tod4) || 0);
      return total > 0;
    });
    if (!hasConsumption) {
      toast({ title: "Missing Consumption Data", description: "Please enter ToD consumption values for at least one month.", variant: "destructive" });
      return;
    }
    setIsCalculating(true);
    setHasSubmitted(true);
  };

  // Handle progress completion - run actual calculation
  const handleProgressComplete = () => {
    const load = parseFloat(sanctionedLoad) || 0.5;
    const result = isHv1
      ? computeHv1Result(manualEntries, metadata)
      : computeSavings(monthEntries, category, voltageLevel, load);
    setResults(result);
    if (result.monthlySummaries.length > 0) {
      const sortedMonths = [...result.monthlySummaries].sort((a, b) =>
        a.monthISO.localeCompare(b.monthISO)
      );
      setSelectedMonth(sortedMonths[0].monthISO);
    }
    setIsCalculating(false);

    if (result.totalSavings > 0) {
      const months = (isHv1 ? manualEntries.map(e => e.month) : monthEntries.map(e => e.monthISO)).filter(Boolean);
      const savedAssistant2 = (() => { try { return JSON.parse(localStorage.getItem('savingsAssistantData') || '{}'); } catch { return {}; } })();
      saveActiveCalculation({
        months,
        totalSavings: result.totalSavings,
        savingsPercent: result.savingsPercent,
        metadata: { state, category, voltageLevel, sanctionedLoad, discom: savedAssistant2.metadata?.discom, usesOA: savedAssistant2.hasOaBill, tariff: metadata.tariff, hv1Category: metadata.hv1Category },
        entries: monthEntries,
        results: result,
      });
    }

    toast({
      title: "Calculation Complete",
      description: `Potential savings of ${formatCurrency(result.totalSavings)} identified.`,
    });

  };

  // Handle progress cancellation
  const handleProgressCancel = () => {
    setIsCalculating(false);
    toast({
      title: "Calculation Cancelled",
      description: "You can restart the calculation anytime.",
    });
  };

  // Export CSV
  const handleExportCSV = () => {
    if (results) {
      const csv = exportToCSV(results.slotData);
      downloadCSV(csv, 'prolt-proposed-settlement-bill.csv');
    }
  };

  // Export PDF (simplified version - creates downloadable report)
  const handleExportPDF = () => {
    if (!results) return;
    
    // Create a simple text-based report that can be saved
    const report = `
PROPOSED SETTLEMENT BILL - PROLT ENERGY
========================================
Generated: ${new Date().toLocaleDateString()}

SUMMARY
-------
Total DISCOM Cost: ₹${results.totalActualCost.toLocaleString()}
Proposed OA Cost: ₹${results.totalRecCost.toLocaleString()}
Potential Savings: ₹${results.adjustedSavings.toLocaleString()} (${results.savingsPercent}%)
Total Units: ${results.totalUnits.toLocaleString()} kWh

ENERGY SOURCE BREAKDOWN
-----------------------
OA Share: ${results.oaSharePercent}%
DISCOM Share: ${results.discomSharePercent}%

MONTHLY BREAKDOWN
-----------------
${results.monthlySummaries.map(s => 
  `${s.monthLabel}: DISCOM ₹${s.actualCost.toLocaleString()} → OA ₹${s.recCost.toLocaleString()} (Save ₹${s.savings.toLocaleString()})`
).join('\n')}

NOTES
-----
- This is a proposed settlement showing potential savings with Open Access
- Calculations based on predicted IEX prices with 90% accuracy factor
- Cross Subsidy Surcharge and Transmission Charges included
- Final settlement subject to actual market conditions

========================================
Report generated by Prolt Energy Platform
    `.trim();

    // Create blob and download
    const blob = new Blob([report], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'prolt-proposed-settlement-bill.txt';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  // Open formula modal
  const openFormulaModal = (slot: SlotData) => {
    setSelectedSlot(slot);
    setShowFormulaModal(true);
  };

  // Get day-wise data for selected month - shows ALL days with units and source breakdown
  const getDayWiseData = () => {
    if (!results || !selectedMonth) return [];
    
    const monthSlots = results.slotData.filter(s => 
      s.month === formatMonthLabel(selectedMonth)
    );
    
    if (monthSlots.length === 0) {
      console.log('No slots found for month:', formatMonthLabel(selectedMonth));
      return [];
    }
    
    const dayMap = new Map<string, { 
      actualPaid: number; 
      proltSuggested: number; 
      units: number;
      // Actual consumption (from uploaded data)
      actualOaUnits: number;
      actualDiscomUnits: number;
      // Recommended by Prolt
      recommendedOaUnits: number;
      recommendedDiscomUnits: number;
    }>();
    
    monthSlots.forEach(slot => {
      const existing = dayMap.get(slot.date) || { 
        actualPaid: 0, 
        proltSuggested: 0, 
        units: 0,
        actualOaUnits: 0,
        actualDiscomUnits: 0,
        recommendedOaUnits: 0,
        recommendedDiscomUnits: 0,
      };
      
      // For actual: if OA bill uploaded, use actual source; otherwise all is DISCOM
      const isActualOa = hasOaBill && slot.actual_source === 'OA';
      
      dayMap.set(slot.date, {
        actualPaid: existing.actualPaid + slot.actual_cost,
        proltSuggested: existing.proltSuggested + slot.rec_cost,
        units: existing.units + slot.slot_kwh,
        // Actual mix: if no OA bill, all energy is from DISCOM
        actualOaUnits: existing.actualOaUnits + (isActualOa ? slot.slot_kwh : 0),
        actualDiscomUnits: existing.actualDiscomUnits + (isActualOa ? 0 : slot.slot_kwh),
        // Recommended mix from Prolt
        recommendedOaUnits: existing.recommendedOaUnits + (slot.rec_source === 'OA' ? slot.slot_kwh : 0),
        recommendedDiscomUnits: existing.recommendedDiscomUnits + (slot.rec_source === 'DISCOM' ? slot.slot_kwh : 0),
      });
    });

    // Return ALL days, sorted by day number
    return Array.from(dayMap.entries())
      .sort((a, b) => parseInt(a[0].split('-')[2]) - parseInt(b[0].split('-')[2]))
      .map(([date, values]) => ({
        day: `Day ${parseInt(date.split('-')[2])}`,
        date: date.split('-')[2],
        actualPaid: Math.round(values.actualPaid),
        proltSuggested: Math.round(values.proltSuggested),
        units: Math.round(values.units),
        actualOaUnits: Math.round(values.actualOaUnits),
        actualDiscomUnits: Math.round(values.actualDiscomUnits),
        recommendedOaUnits: Math.round(values.recommendedOaUnits),
        recommendedDiscomUnits: Math.round(values.recommendedDiscomUnits),
      }));
  };

  // Pie chart data - Current (actual usage from bills)
  const getCurrentPieData = () => {
    if (!results) return [];
    return [
      { name: 'OA', value: results.actualOaSharePercent },
      { name: 'DISCOM', value: results.actualDiscomSharePercent },
    ];
  };

  // Pie chart data - Recommended (Prolt optimized mix)
  const getRecommendedPieData = () => {
    if (!results) return [];
    return [
      { name: 'OA', value: results.oaSharePercent },
      { name: 'DISCOM', value: results.discomSharePercent },
    ];
  };

  // Navigate to monthly insights page
  const handleViewMonthlyInsights = () => {
    if (!selectedMonth || !results) return;
    
    const selectedMonthData = results.monthlySummaries.find(m => m.monthISO === selectedMonth);
    const monthEntry = monthEntries.find(e => e.monthISO === selectedMonth);
    
    if (selectedMonthData) {
      const insightsData = {
        monthISO: selectedMonth,
        actualCost: selectedMonthData.actualCost,
        recCost: selectedMonthData.recCost,
        savings: selectedMonthData.savings,
        savingsPercent: selectedMonthData.savingsPercent,
        oaShare: selectedMonthData.oaShare,
        totalUnits: selectedMonthData.totalUnits,
        tod1: parseFloat(monthEntry?.tod1 || '0'),
        tod2: parseFloat(monthEntry?.tod2 || '0'),
        tod3: parseFloat(monthEntry?.tod3 || '0'),
        tod4: parseFloat(monthEntry?.tod4 || '0'),
        sanctionedLoad: parseFloat(sanctionedLoad) || 0.5,
        category,
        hasOaBill,
      };
      localStorage.setItem('monthlyInsightsData', JSON.stringify(insightsData));
      navigate(`/calculator/insights/${selectedMonth}`);
    }
  };

  // Navigate to overall insights page
  const handleViewOverallInsights = () => {
    if (!results) return;
    
    // Aggregate data across all months
    const totalTod1 = monthEntries.reduce((sum, e) => sum + (parseFloat(e.tod1) || 0), 0);
    const totalTod2 = monthEntries.reduce((sum, e) => sum + (parseFloat(e.tod2) || 0), 0);
    const totalTod3 = monthEntries.reduce((sum, e) => sum + (parseFloat(e.tod3) || 0), 0);
    const totalTod4 = monthEntries.reduce((sum, e) => sum + (parseFloat(e.tod4) || 0), 0);
    
    const insightsData = {
      monthISO: 'overall',
      actualCost: results.totalActualCost,
      recCost: results.totalRecCost,
      savings: results.totalSavings,
      savingsPercent: results.savingsPercent,
      oaShare: results.oaSharePercent,
      totalUnits: results.totalUnits,
      tod1: totalTod1,
      tod2: totalTod2,
      tod3: totalTod3,
      tod4: totalTod4,
      sanctionedLoad: parseFloat(sanctionedLoad) || 0.5,
      category,
      hasOaBill,
    };
    localStorage.setItem('monthlyInsightsData', JSON.stringify(insightsData));
    navigate('/calculator/insights/overall');
  };

  // Navigate to Insights Explorer page (new enhanced insights page)
  const handleExploreInsights = () => {
    if (!results) return;
    
    // Prepare data for all months with ToD breakdowns AND actual OA/DISCOM units
    const monthlySummariesWithTod = results.monthlySummaries.map(summary => {
      const monthEntry = monthEntries.find(e => e.monthISO === summary.monthISO);
      return {
        monthISO: summary.monthISO,
        monthLabel: summary.monthLabel,
        actualCost: summary.actualCost,
        recCost: summary.recCost,
        savings: summary.savings,
        savingsPercent: summary.savingsPercent,
        oaShare: summary.oaShare,
        totalUnits: summary.totalUnits,
        tod1: parseFloat(monthEntry?.tod1 || '0'),
        tod2: parseFloat(monthEntry?.tod2 || '0'),
        tod3: parseFloat(monthEntry?.tod3 || '0'),
        tod4: parseFloat(monthEntry?.tod4 || '0'),
        // Include actual units breakdown from results
        actualOaUnits: summary.actualOaUnits || 0,
        actualDiscomUnits: summary.actualDiscomUnits || summary.totalUnits,
        recommendedOaUnits: summary.recommendedOaUnits || 0,
        recommendedDiscomUnits: summary.recommendedDiscomUnits || summary.totalUnits,
        billAmount: parseFloat(monthEntry?.billAmount || '0'),
      };
    });
    
    // Calculate total OA spend from file mappings if available
    const savingsAssistantData = localStorage.getItem('savingsAssistantData');
    let totalOaMwh = 0;
    let totalOaSpend = 0;
    if (savingsAssistantData) {
      try {
        const data = JSON.parse(savingsAssistantData);
        if (data.fileMappings) {
          data.fileMappings.forEach((fm: any) => {
            if (fm.parsedOaData) {
              totalOaMwh += fm.parsedOaData.totalMwh || 0;
              totalOaSpend += fm.parsedOaData.totalSpend || 0;
            }
          });
        }
      } catch {}
    }
    
    const insightsData = {
      monthlySummaries: monthlySummariesWithTod,
      sanctionedLoad: parseFloat(sanctionedLoad) || 0.5,
      category,
      hasOaBill: hasOaBill || results.hasOaBills,
      totalActualCost: results.totalActualCost,
      totalRecCost: results.totalRecCost,
      totalSavings: results.totalSavings,
      totalUnits: results.totalUnits,
      totalOaMwh,
      totalOaSpend,
    };
    localStorage.setItem('insightsExplorerData', JSON.stringify(insightsData));
    // Context-aware: pass selected month in monthly view
    if (currentSection === 'monthly' && selectedMonth) {
      navigate(`/insights?month=${selectedMonth}`, { state: { from: '/calculator' } });
    } else {
      navigate('/insights', { state: { from: '/calculator' } });
    }
  };

  return (
    <div className="min-h-screen bg-background font-outfit">
      {/* Navigation */}
      <nav className="border-b border-border/40 bg-card/80 backdrop-blur-sm sticky top-0 z-50">
        <div className="max-w-[1600px] mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="sm" onClick={() => {
              localStorage.removeItem('calculatorPersistentResults');
              localStorage.removeItem('calculatorPersistentState');
              navigate('/dashboard');
            }} className="text-foreground hover:text-accent">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Dashboard
            </Button>
            <ProltLogo size="lg" onClick={() => navigate("/")} />
          </div>
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="sm" onClick={() => navigate("/about")}>
              About
            </Button>
            <Button variant="ghost" size="sm" onClick={() => navigate("/help")}>
              Help
            </Button>
            <NotificationCenter />
            <ThemeToggle />
            <ProfileMenu />
          </div>
        </div>
      </nav>

      {/* Hero Section - Compact */}
      <div className="bg-gradient-to-br from-muted via-background to-muted/60 border-b border-border/40 py-3">
        <div className="max-w-[1800px] mx-auto px-2">
          <div className="max-w-4xl mx-auto text-center">
            {/* Dynamic Header based on results */}
            {results && results.totalSavings > 0 ? (
              <div className="text-center">
                <h1 className="text-xl md:text-2xl font-bold animate-fade-in font-display text-foreground leading-tight">
                  Great news! Your bill could drop by{' '}
                  <span className="text-secondary">{formatCurrency(results.totalSavings)}</span>
                  {' '}<span className="text-secondary font-semibold">({results.savingsPercent}% reduction)</span>.
                </h1>
                <p className="text-sm text-muted-foreground font-body">
                  Total potential savings across {results.monthlySummaries.length} month{results.monthlySummaries.length !== 1 ? 's' : ''}.
                </p>
              </div>
            ) : (
              <>
                <h1 className="text-xl md:text-2xl font-bold animate-fade-in font-display text-foreground">
                  Prolt Energy — Savings Calculator
                </h1>
                <p className="text-xs text-muted-foreground font-body">
                  Calculate potential savings with Open Access trading using your actual bill data
                </p>
              </>
            )}
            
            {/* Section Toggle - Centered */}
            {hasSubmitted && !isCalculating && results && results.monthlySummaries.length >= 1 && (
              <div className="mt-2 flex justify-center">
                <div className="bg-card/80 backdrop-blur-md rounded-full p-0.5 border border-border/50 inline-flex shadow-sm">
                  <button
                    onClick={() => setCurrentSection('overall')}
                    className={`px-5 py-1.5 rounded-full text-sm font-medium transition-all ${
                      currentSection === 'overall'
                        ? 'bg-primary text-primary-foreground'
                        : 'text-foreground hover:bg-muted'
                    }`}
                  >
                    Overall
                  </button>
                  <button
                    onClick={() => setCurrentSection('monthly')}
                    className={`px-5 py-1.5 rounded-full text-sm font-medium transition-all ${
                      currentSection === 'monthly'
                        ? 'bg-primary text-primary-foreground'
                        : 'text-foreground hover:bg-muted'
                    }`}
                  >
                    Monthly Details
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Main Content */}
        <div className="max-w-[1800px] mx-auto px-1 py-4">
        <div className="grid gap-4 lg:grid-cols-12">
          
          {/* Left Column - Configuration & Inputs - Always visible */}
          <div className="lg:col-span-3 space-y-4">
            <ConsumerMetadataCard compact metadata={metadata} onChange={handleMetadataChange} />
            <ManualEntryFlow
              compact
              entries={manualEntries}
              onEntriesChange={handleManualEntriesChange}
              onBack={() => {}}
              onPreview={calculateSavings}
              usesOA={metadata.usesOA}
              tariff={metadata.tariff || 'hv2'}
            />
            <div className="flex gap-2">
              <Button variant="outline" className="flex-1" onClick={loadDemoData}>
                Load Demo Data
              </Button>
              <Button variant="ghost" className="flex-1" onClick={clearEntries} disabled={monthEntries.length === 0}>
                Clear All
              </Button>
            </div>
          </div>

          {/* Center Column - Results */}
          <div className={`space-y-4 ${hasSubmitted && !isCalculating && results && results.monthlySummaries.length >= 1 ? (currentSection === 'monthly' ? 'lg:col-span-9' : 'lg:col-span-6') : 'lg:col-span-9'}`}>
            
            {/* Progress Animation */}
            {isCalculating && (
              <InlineProgress 
                isActive={isCalculating} 
                onCancel={handleProgressCancel}
                onComplete={handleProgressComplete}
              />
            )}

            {/* Pre-Submit Placeholder */}
            {!hasSubmitted && !isCalculating && (
              <Card className="p-12 text-center border-dashed border-2">
                <CalcIcon className="w-16 h-16 mx-auto text-muted-foreground/50 mb-4" />
                <h3 className="text-xl font-semibold mb-2">Ready to Calculate Your Savings</h3>
                <p className="text-muted-foreground mb-6 max-w-md mx-auto">
                  {isHv1
                    ? 'Enter your consumer details and monthly billed units on the left, then click "Submit & Calculate Savings".'
                    : 'Enter your configuration and monthly ToD data on the left, then click "Submit & Calculate Savings" to view your personalized analysis.'}
                </p>
                <div className="flex items-center justify-center gap-4 text-sm text-muted-foreground">
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full bg-accent" />
                    <span>Configuration</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full bg-muted" />
                    <span>Monthly Data</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full bg-muted" />
                    <span>Submit</span>
                  </div>
                </div>
              </Card>
            )}
            
            {/* Summary Cards - Overall shows totals, Monthly shows selected month data */}
            {hasSubmitted && !isCalculating && results && (
              <>
                {/* Month Tabs for Monthly Section */}
                {currentSection === 'monthly' && (
                  <div className="flex flex-wrap gap-2 mb-4">
                    {results.monthlySummaries.map((m) => (
                      <Button
                        key={m.monthISO}
                        variant={selectedMonth === m.monthISO ? "default" : "outline"}
                        size="sm"
                        onClick={() => setSelectedMonth(m.monthISO)}
                        className={selectedMonth === m.monthISO ? "bg-accent hover:bg-accent/90" : ""}
                      >
                        {m.monthLabel}
                      </Button>
                    ))}
                  </div>
                )}
                
                {/* Summary Cards - Show overall for multi-month overall view, otherwise show monthly */}
                {currentSection === 'overall' && results.monthlySummaries.length > 1 ? (
                  <SummaryCardsWithSelector
                    totalActualCost={results.totalActualCost}
                    totalRecCost={results.totalRecCost}
                    totalSavings={results.totalSavings}
                    savingsPercent={results.savingsPercent}
                    totalUnits={results.totalUnits}
                  />
                ) : currentSection === 'monthly' ? (
                  (() => {
                    const monthToShow = results.monthlySummaries.length === 1 
                      ? results.monthlySummaries[0].monthISO 
                      : selectedMonth;
                    const monthData = results.monthlySummaries.find(m => m.monthISO === monthToShow);
                    if (!monthData) return null;
                    return (
                      <div className="grid grid-cols-1 lg:grid-cols-[1fr_auto] gap-4 items-start">
                        <SummaryCardsWithSelector
                          totalActualCost={monthData.actualCost}
                          totalRecCost={monthData.recCost}
                          totalSavings={monthData.savings}
                          savingsPercent={monthData.savingsPercent}
                          totalUnits={monthData.totalUnits}
                        />
                        {/* Inline Insights Card for Monthly View */}
                        <Card className="relative overflow-hidden border-secondary/30 bg-gradient-to-br from-secondary/10 via-background to-accent/5 w-full lg:w-[260px]">
                          <div className="absolute top-0 right-0 w-24 h-24 bg-secondary/10 rounded-full -translate-y-1/2 translate-x-1/2 blur-2xl" />
                          <div className="relative px-4 py-3 space-y-2">
                            <div>
                              <div className="flex items-center gap-1.5 mb-1">
                                <Lightbulb className="w-3.5 h-3.5 text-secondary" />
                                <span className="text-[10px] font-bold text-foreground uppercase tracking-wider">Explore Insights</span>
                              </div>
                              <h3 className="text-sm font-semibold text-foreground leading-snug">
                                Do you want to view your bill insights?
                              </h3>
                            </div>
                            <TooltipProvider>
                              <div className="flex gap-2">
                                <UITooltip>
                                  <TooltipTrigger asChild>
                                    <span className="flex-1">
                                      <Button
                                        onClick={hasDiscomBill ? handleExploreInsights : undefined}
                                        size="sm"
                                        disabled={!hasDiscomBill}
                                        className={`w-full bg-secondary hover:bg-secondary/90 text-secondary-foreground gap-1.5 shadow-md hover:shadow-lg transition-all ${!hasDiscomBill ? 'opacity-50 cursor-not-allowed' : ''}`}
                                      >
                                        View DISCOM
                                        <TrendingUp className="w-3.5 h-3.5" />
                                      </Button>
                                    </span>
                                  </TooltipTrigger>
                                  {!hasDiscomBill && (
                                    <TooltipContent>Upload DISCOM bill to enable insights</TooltipContent>
                                  )}
                                </UITooltip>
                                <UITooltip>
                                  <TooltipTrigger asChild>
                                    <span className="flex-1">
                                      <Button
                                        onClick={hasOaBill ? () => navigate('/insights/oa', { state: { from: '/calculator' } }) : undefined}
                                        size="sm"
                                        variant="outline"
                                        disabled={!hasOaBill}
                                        className={`w-full gap-1.5 ${!hasOaBill ? 'opacity-50 cursor-not-allowed' : ''}`}
                                      >
                                        View OA
                                        <TrendingUp className="w-3.5 h-3.5" />
                                      </Button>
                                    </span>
                                  </TooltipTrigger>
                                  {!hasOaBill && (
                                    <TooltipContent>Upload OA reports to enable insights</TooltipContent>
                                  )}
                                </UITooltip>
                              </div>
                            </TooltipProvider>
                            {!hasDiscomBill && !hasOaBill && (
                              <div className="flex gap-1.5 pt-1">
                                <AlertCircle className="w-3 h-3 text-muted-foreground flex-shrink-0 mt-0.5" />
                                <div className="space-y-0.5">
                                  <p className="text-[10px] font-medium text-foreground leading-tight">
                                    Upload your bill to unlock detailed insights
                                  </p>
                                  <p className="text-[9px] text-muted-foreground leading-tight">
                                    Insights are generated by analyzing your uploaded bill data. Manual inputs do not support detailed insights.
                                  </p>
                                </div>
                              </div>
                            )}
                          </div>
                        </Card>
                      </div>
                    );
                  })()
                ) : (
                  (() => {
                    const monthToShow = results.monthlySummaries.length === 1 
                      ? results.monthlySummaries[0].monthISO 
                      : selectedMonth;
                    const monthData = results.monthlySummaries.find(m => m.monthISO === monthToShow);
                    if (!monthData) return null;
                    return (
                      <SummaryCardsWithSelector
                        totalActualCost={monthData.actualCost}
                        totalRecCost={monthData.recCost}
                        totalSavings={monthData.savings}
                        savingsPercent={monthData.savingsPercent}
                        totalUnits={monthData.totalUnits}
                      />
                    );
                  })()
                )}
              </>
            )}

            {/* ==================== OVERALL SECTION ==================== */}
            {/* Show overall when there are one or more months AND user selected overall */}
            {currentSection === 'overall' && results && results.monthlySummaries.length >= 1 && (<>

            {/* HV-1 Bill Breakdown - Fixed/Energy charges, Annual projection */}
            {isHv1 && hasSubmitted && !isCalculating && results && results.monthlySummaries.length > 0 && (() => {
              const cat: 'a' | 'b' = (metadata.hv1Category === 'b' ? 'b' : 'a');
              const isAt11kV = metadata.voltageLevel === '11';
              const rates = isAt11kV ? HV1_TARIFF_TABLE[cat].at11kV : HV1_TARIFF_TABLE[cat].above11kV;
              const loadKva = (parseFloat(sanctionedLoad || '0') || 0) * 1000;
              const fixedPerMonth = rates.fixed * loadKva;
              const energyPerMonth = results.monthlySummaries.reduce((s, m) => s + rates.energy * m.totalUnits, 0) / results.monthlySummaries.length;
              const months = results.monthlySummaries.length;
              const avgActual = results.totalActualCost / months;
              const avgRec = results.totalRecCost / months;
              const annualActual = Math.round(avgActual * 12);
              const annualRec = Math.round(avgRec * 12);
              const annualSavings = annualActual - annualRec;
              const effectiveOaRate = results.totalUnits > 0
                ? (results.totalRecCost / results.totalUnits).toFixed(2)
                : '0.00';
              return (
                <Card className="p-6">
                  <div className="flex items-center gap-2 mb-4">
                    <CalcIcon className="w-5 h-5 text-accent" />
                    <h3 className="font-semibold text-lg">HV-1 Bill Breakdown & Annual Projection</h3>
                    <span className="text-[10px] bg-muted px-2 py-0.5 rounded-full font-medium text-muted-foreground uppercase">
                      Category {cat.toUpperCase()} • {isAt11kV ? '11 kV' : '> 11 kV'}
                    </span>
                  </div>
                  <div className="grid md:grid-cols-3 lg:grid-cols-6 gap-3">
                    <div className="p-3 bg-muted/30 rounded-lg">
                      <p className="text-[11px] text-muted-foreground mb-1">Fixed Charges</p>
                      <p className="text-base font-bold">{formatCurrency(Math.round(fixedPerMonth))}</p>
                      <p className="text-[10px] text-muted-foreground">₹{rates.fixed}/kVA × {(loadKva).toLocaleString()} kVA</p>
                    </div>
                    <div className="p-3 bg-muted/30 rounded-lg">
                      <p className="text-[11px] text-muted-foreground mb-1">Energy Charges (avg)</p>
                      <p className="text-base font-bold">{formatCurrency(Math.round(energyPerMonth))}</p>
                      <p className="text-[10px] text-muted-foreground">₹{rates.energy}/kVAh</p>
                    </div>
                    <div className="p-3 bg-muted/30 rounded-lg">
                      <p className="text-[11px] text-muted-foreground mb-1">Effective OA Rate</p>
                      <p className="text-base font-bold text-success">₹{effectiveOaRate}/kVAh</p>
                      <p className="text-[10px] text-muted-foreground">Blended optimized</p>
                    </div>
                    <div className="p-3 bg-destructive/10 rounded-lg">
                      <p className="text-[11px] text-muted-foreground mb-1">Annual DISCOM Cost</p>
                      <p className="text-base font-bold text-destructive">{formatCurrency(annualActual)}</p>
                      <p className="text-[10px] text-muted-foreground">Projected (12 mo)</p>
                    </div>
                    <div className="p-3 bg-success/10 rounded-lg">
                      <p className="text-[11px] text-muted-foreground mb-1">Annual Prolt Cost</p>
                      <p className="text-base font-bold text-success">{formatCurrency(annualRec)}</p>
                      <p className="text-[10px] text-muted-foreground">With OA optimization</p>
                    </div>
                    <div className="p-3 bg-success/15 rounded-lg border border-success/30">
                      <p className="text-[11px] text-muted-foreground mb-1">Estimated Annual Savings</p>
                      <p className="text-base font-bold text-success">{formatCurrency(annualSavings)}</p>
                      <p className="text-[10px] text-success">{results.savingsPercent}% reduction</p>
                    </div>
                  </div>
                </Card>
              );
            })()}

            {/* Monthly Consumption Mix - OA vs DISCOM - Overall Section (HV-2 only) */}
            {!isHv1 && hasSubmitted && !isCalculating && results && results.monthlySummaries.length > 0 && (
            <Card className="p-6">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="font-semibold text-lg flex items-center gap-2">
                    <BarChart3 className="w-5 h-5 text-accent" />
                    Monthly Consumption Mix - DISCOM vs OA
                  </h3>
                  <p className="text-xs text-muted-foreground mt-1">Compare your actual energy source mix with Prolt's recommended distribution</p>
                </div>
                 {/* Duplicate legend removed - using Legend component below chart */}
              </div>
              <ResponsiveContainer width="100%" height={200}>
                <BarChart 
                  data={results.monthlySummaries.map(m => ({
                    monthLabel: m.monthLabel,
                    actualDiscom: m.actualDiscomUnits,
                    actualOa: m.actualOaUnits,
                    recDiscom: m.recommendedDiscomUnits,
                    recOa: m.recommendedOaUnits,
                    totalUnits: m.totalUnits,
                  }))}
                  barCategoryGap="20%"
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis dataKey="monthLabel" stroke="hsl(var(--muted-foreground))" fontSize={12} />
                  <YAxis stroke="hsl(var(--muted-foreground))" fontSize={12} tickFormatter={(v) => `${(v/1000).toFixed(0)}k`} />
                  <Tooltip 
                    contentStyle={{ 
                      backgroundColor: 'hsl(var(--popover))',
                      border: '1px solid hsl(var(--border))',
                      borderRadius: '8px',
                      padding: '12px'
                    }}
                    content={({ active, payload, label }) => {
                      if (!active || !payload || payload.length === 0) return null;
                      const data = payload[0]?.payload;
                      if (!data) return null;
                      
                      const totalUnits = data.totalUnits || 1;
                      const actualOaPct = Math.round((data.actualOa / totalUnits) * 100);
                      const actualDiscomPct = Math.round((data.actualDiscom / totalUnits) * 100);
                      const recOaPct = Math.round((data.recOa / totalUnits) * 100);
                      const recDiscomPct = Math.round((data.recDiscom / totalUnits) * 100);
                      
                      return (
                        <div className="bg-popover border border-border rounded-lg p-3 shadow-lg">
                          <p className="font-semibold text-sm mb-2">{label}</p>
                          <p className="text-xs text-muted-foreground mb-1">Total: {totalUnits.toLocaleString()} kWh</p>
                          <div className="space-y-2 mt-2">
                            <div>
                              <p className="text-xs font-medium text-muted-foreground">Actual Mix</p>
                              <div className="flex gap-3 text-xs">
                                <span style={{ color: 'hsl(217, 55%, 70%)' }}>DISCOM: {data.actualDiscom.toLocaleString()} kWh ({actualDiscomPct}%)</span>
                                <span style={{ color: 'hsl(142, 55%, 70%)' }}>OA: {data.actualOa.toLocaleString()} kWh ({actualOaPct}%)</span>
                              </div>
                            </div>
                            <div>
                              <p className="text-xs font-medium text-muted-foreground">Prolt Optimized Mix</p>
                              <div className="flex gap-3 text-xs">
                                <span style={{ color: 'hsl(217, 55%, 45%)' }}>DISCOM: {data.recDiscom.toLocaleString()} kWh ({recDiscomPct}%)</span>
                                <span style={{ color: 'hsl(142, 55%, 40%)' }}>OA: {data.recOa.toLocaleString()} kWh ({recOaPct}%)</span>
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    }}
                  />
                  <Legend 
                    wrapperStyle={{ fontSize: '11px', paddingTop: '8px' }}
                    formatter={(value) => {
                      const labels: Record<string, string> = {
                        actualDiscom: 'Actual DISCOM',
                        actualOa: 'Actual OA',
                        recDiscom: 'Prolt DISCOM',
                        recOa: 'Prolt OA',
                      };
                      return labels[value] || value;
                    }}
                  />
                  {/* Actual Mix - lighter colors */}
                  <Bar dataKey="actualDiscom" stackId="actual" fill="hsl(217, 55%, 70%)" radius={[0, 0, 0, 0]} />
                  <Bar dataKey="actualOa" stackId="actual" fill="hsl(142, 55%, 70%)" radius={[4, 4, 0, 0]} />
                  {/* Recommended Mix - darker colors */}
                  <Bar dataKey="recDiscom" stackId="recommended" fill="hsl(217, 55%, 45%)" radius={[0, 0, 0, 0]} />
                  <Bar dataKey="recOa" stackId="recommended" fill="hsl(142, 55%, 40%)" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </Card>
            )}

            {/* Monthly Comparison & Source Mix */}
            {results && results.monthlySummaries.length > 0 && (
              <div className="grid lg:grid-cols-1 gap-6">
                {/* Spend Comparison Chart - Full Width */}
                <Card className="p-6">
                  <h3 className="font-semibold text-lg mb-4 flex items-center gap-2">
                    <TrendingUp className="w-5 h-5 text-accent" />
                    Monthly Spend Comparison
                  </h3>
                  <ResponsiveContainer width="100%" height={160}>
                    <BarChart data={results.monthlySummaries}>
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                      <XAxis dataKey="monthLabel" stroke="hsl(var(--muted-foreground))" fontSize={12} />
                      <YAxis stroke="hsl(var(--muted-foreground))" fontSize={12} />
                      <Tooltip 
                        contentStyle={{ 
                          backgroundColor: 'hsl(var(--popover))',
                          border: '1px solid hsl(var(--border))',
                          borderRadius: '8px'
                        }}
                        formatter={(value: number) => formatCurrency(value)}
                      />
                      <Bar dataKey="actualCost" name="Actual" fill={MONTHLY_COLORS.actual} radius={[4, 4, 0, 0]} />
                      <Bar dataKey="recCost" name="Prolt Optimized" fill={MONTHLY_COLORS.recommended} radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </Card>
              </div>
            )}

            {/* Peak Month Analysis - Above Monthly Summary */}
            {hasSubmitted && !isCalculating && results && results.monthlySummaries.length > 1 && (
              <Card className="p-6">
                <div className="flex items-center gap-2 mb-4">
                  <TrendingUp className="w-5 h-5 text-accent" />
                  <h3 className="font-semibold text-lg">Peak Month Analysis</h3>
                </div>
                {(() => {
                  const peakMonth = results.monthlySummaries.reduce((prev, curr) => 
                    curr.actualCost > prev.actualCost ? curr : prev
                  );
                  const lowestMonth = results.monthlySummaries.reduce((prev, curr) => 
                    curr.actualCost < prev.actualCost ? curr : prev
                  );
                  const totalCost = results.monthlySummaries.reduce((sum, m) => sum + m.actualCost, 0);
                  const peakPercent = Math.round((peakMonth.actualCost / totalCost) * 100);
                  return (
                    <div className="grid md:grid-cols-2 gap-4">
                      <div className="p-4 bg-destructive/10 border border-destructive/20 rounded-lg">
                        <p className="text-sm text-muted-foreground mb-1">Highest Spend Month</p>
                        <p className="text-xl font-bold">{peakMonth.monthLabel}</p>
                        <p className="text-lg font-semibold text-destructive">{formatCurrency(peakMonth.actualCost)}</p>
                        <p className="text-xs text-muted-foreground mt-2">
                          {peakPercent}% of total spend. Potential savings: {formatCurrency(peakMonth.savings)}
                        </p>
                      </div>
                      <div className="p-4 bg-success/10 border border-success/20 rounded-lg">
                        <p className="text-sm text-muted-foreground mb-1">Lowest Spend Month</p>
                        <p className="text-xl font-bold">{lowestMonth.monthLabel}</p>
                        <p className="text-lg font-semibold text-success">{formatCurrency(lowestMonth.actualCost)}</p>
                        <p className="text-xs text-muted-foreground mt-2">
                          Replicate this pattern for maximum efficiency
                        </p>
                      </div>
                    </div>
                  );
                })()}
              </Card>
            )}

            {/* Monthly Summary Table */}
            {results && results.monthlySummaries.length > 1 && (
              <Card className="p-6">
                <h3 className="font-semibold text-lg mb-4">Monthly Summary</h3>
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Month</TableHead>
                        <TableHead className="text-right">Actual Bill</TableHead>
                        <TableHead className="text-right">Recommended</TableHead>
                        <TableHead className="text-right">Savings</TableHead>
                        <TableHead className="text-right">% Saved</TableHead>
                        <TableHead className="text-right">OA Share</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {results.monthlySummaries.map((summary) => (
                        <TableRow key={summary.monthISO}>
                          <TableCell className="font-medium">{summary.monthLabel}</TableCell>
                          <TableCell className="text-right">{formatCurrency(summary.actualCost)}</TableCell>
                          <TableCell className="text-right text-success">{formatCurrency(summary.recCost)}</TableCell>
                          <TableCell className="text-right text-success">{formatCurrency(summary.savings)}</TableCell>
                          <TableCell className="text-right">{summary.savingsPercent}%</TableCell>
                          <TableCell className="text-right">{summary.oaShare}%</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </Card>
            )}


            </>)}

            {/* ==================== MONTHLY SECTION ==================== */}
            {/* Show monthly when user explicitly selects monthly tab */}
            {currentSection === 'monthly' && hasSubmitted && !isCalculating && results && (<>

            {/* Source Mix Pie Charts removed from Monthly Section */}

            {/* Day-Wise Breakdown - Split into 2 Charts (HV-2 only) */}
            {!isHv1 && (() => {
              const displayMonth = results.monthlySummaries.length === 1 
                ? results.monthlySummaries[0].monthISO 
                : selectedMonth;
              if (!displayMonth) return null;
              const dayData = getDayWiseData();
              return (
              <div className="space-y-6">
                {/* Chart 1: Daily Savings Comparison */}
                <Card className="p-6">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="font-semibold text-lg flex items-center gap-2">
                      <IndianRupee className="w-5 h-5 text-accent" />
                      Daily Savings Opportunity - {formatMonthLabel(displayMonth)}
                    </h3>
                    <p className="text-xs text-muted-foreground">How much you could save each day</p>
                  </div>
                  
                  <div className="overflow-x-auto">
                    <div style={{ minWidth: `${Math.max(800, dayData.length * 50)}px` }}>
                      <ResponsiveContainer width="100%" height={220}>
                        <BarChart data={dayData}>
                          <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                          <XAxis dataKey="day" stroke="hsl(var(--muted-foreground))" fontSize={10} angle={-45} textAnchor="end" height={50} />
                          <YAxis stroke="hsl(var(--muted-foreground))" fontSize={11} tickFormatter={(v) => `₹${(v/1000).toFixed(0)}k`} />
                          <Tooltip 
                            content={({ active, payload, label }) => {
                              if (active && payload && payload.length) {
                                const data = payload[0]?.payload;
                                return (
                                  <div className="bg-popover border rounded-lg shadow-lg p-3 text-sm">
                                    <p className="font-medium mb-2">{label}</p>
                                    <div className="space-y-1">
                                      <div className="flex justify-between gap-4">
                                        <span className="text-muted-foreground">You Paid:</span>
                                        <span className="font-mono">{formatCurrency(data?.actualPaid || 0)}</span>
                                      </div>
                                      <div className="flex justify-between gap-4">
                                        <span className="text-muted-foreground">Prolt Suggested:</span>
                                        <span className="font-mono text-success">{formatCurrency(data?.proltSuggested || 0)}</span>
                                      </div>
                                      <div className="flex justify-between gap-4 pt-1 border-t text-success">
                                        <span className="font-semibold">Potential Saving:</span>
                                        <span className="font-mono font-bold">{formatCurrency((data?.actualPaid || 0) - (data?.proltSuggested || 0))}</span>
                                      </div>
                                    </div>
                                  </div>
                                );
                              }
                              return null;
                            }}
                          />
                          <Legend />
                          <Bar dataKey="actualPaid" name="What You Paid" fill="hsl(0, 72%, 51%)" radius={[2, 2, 0, 0]} />
                          <Bar dataKey="proltSuggested" name="Prolt Suggested Cost" fill="hsl(142, 71%, 45%)" radius={[2, 2, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                </Card>

                {/* Chart 2: Energy Source Mix - Actual vs Recommended (Side by Side) */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  {/* Part 1: Actual Energy Mix by Day */}
                  <Card className="p-6">
                    <div className="mb-4">
                      <h3 className="font-semibold text-base flex items-center gap-2">
                        <Zap className="w-4 h-4 text-muted-foreground" />
                        How You Actually Purchased
                      </h3>
                      <p className="text-xs text-muted-foreground mt-1">
                        {hasOaBill ? "Your actual DISCOM + OA energy mix" : "All energy purchased from DISCOM"}
                      </p>
                    </div>
                    
                    <div className="overflow-x-auto">
                      <div style={{ minWidth: `${Math.max(400, dayData.length * 25)}px` }}>
                        <ResponsiveContainer width="100%" height={200}>
                          <BarChart data={dayData}>
                            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                            <XAxis dataKey="day" stroke="hsl(var(--muted-foreground))" fontSize={9} angle={-45} textAnchor="end" height={45} />
                            <YAxis stroke="hsl(var(--muted-foreground))" fontSize={10} tickFormatter={(v) => `${(v/1000).toFixed(0)}k`} />
                            <Tooltip 
                              content={({ active, payload, label }) => {
                                if (active && payload && payload.length) {
                                  const data = payload[0]?.payload;
                                  const oaPercent = data?.units > 0 ? Math.round((data?.actualOaUnits / data?.units) * 100) : 0;
                                  const discomPercent = 100 - oaPercent;
                                  return (
                                    <div className="bg-popover border rounded-lg shadow-lg p-3 text-sm">
                                      <p className="font-medium mb-2">{label}</p>
                                      <div className="space-y-1">
                                        <div className="flex justify-between gap-4">
                                          <span className="text-muted-foreground">Total:</span>
                                          <span className="font-mono font-semibold">{data?.units?.toLocaleString()} kWh</span>
                                        </div>
                                        {hasOaBill && (
                                          <div className="flex justify-between gap-4">
                                            <span className="text-muted-foreground">From OA:</span>
                                            <span className="font-mono">{data?.actualOaUnits?.toLocaleString()} kWh ({oaPercent}%)</span>
                                          </div>
                                        )}
                                        <div className="flex justify-between gap-4">
                                          <span className="text-muted-foreground">From DISCOM:</span>
                                          <span className="font-mono">{data?.actualDiscomUnits?.toLocaleString()} kWh ({discomPercent}%)</span>
                                        </div>
                                        <div className="flex justify-between gap-4 pt-1 border-t">
                                          <span className="text-muted-foreground">You Paid:</span>
                                          <span className="font-mono font-semibold">{formatCurrency(data?.actualPaid)}</span>
                                        </div>
                                      </div>
                                    </div>
                                  );
                                }
                                return null;
                              }}
                            />
                            <Legend wrapperStyle={{ fontSize: '10px' }} />
                            {hasOaBill && (
                              <Bar dataKey="actualOaUnits" name="OA Energy" stackId="a" fill="hsl(200, 50%, 50%)" radius={[0, 0, 0, 0]} />
                            )}
                            <Bar dataKey="actualDiscomUnits" name="DISCOM Energy" stackId="a" fill="hsl(220, 45%, 60%)" radius={[2, 2, 0, 0]} />
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    </div>
                    <div className="mt-3 p-2 bg-muted/30 rounded text-center">
                      <p className="text-xs text-muted-foreground">
                        Total Paid: <span className="font-semibold text-foreground">{formatCurrency(dayData.reduce((s, d) => s + d.actualPaid, 0))}</span>
                      </p>
                    </div>
                  </Card>

                  {/* Visual Connector Arrow (hidden on mobile) */}
                  <div className="hidden lg:flex absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-10 pointer-events-none" style={{ display: 'none' }}>
                    <div className="bg-accent text-accent-foreground px-3 py-1 rounded-full text-xs font-medium shadow-lg">
                      →
                    </div>
                  </div>

                  {/* Part 2: Prolt Recommended Energy Mix by Day */}
                  <Card className="p-6 ring-2 ring-accent/20">
                    <div className="mb-4">
                      <h3 className="font-semibold text-base flex items-center gap-2">
                        <Zap className="w-4 h-4 text-accent" />
                        How You Should Purchase
                        <span className="text-[10px] bg-accent/20 text-accent px-2 py-0.5 rounded-full font-medium">RECOMMENDED</span>
                      </h3>
                      <p className="text-xs text-muted-foreground mt-1">
                        Prolt's optimal DISCOM + OA mix for savings
                      </p>
                    </div>
                    
                    <div className="overflow-x-auto">
                      <div style={{ minWidth: `${Math.max(400, dayData.length * 25)}px` }}>
                        <ResponsiveContainer width="100%" height={200}>
                          <BarChart data={dayData}>
                            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                            <XAxis dataKey="day" stroke="hsl(var(--muted-foreground))" fontSize={9} angle={-45} textAnchor="end" height={45} />
                            <YAxis stroke="hsl(var(--muted-foreground))" fontSize={10} tickFormatter={(v) => `${(v/1000).toFixed(0)}k`} />
                            <Tooltip 
                              content={({ active, payload, label }) => {
                                if (active && payload && payload.length) {
                                  const data = payload[0]?.payload;
                                  const oaPercent = data?.units > 0 ? Math.round((data?.recommendedOaUnits / data?.units) * 100) : 0;
                                  const discomPercent = 100 - oaPercent;
                                  return (
                                    <div className="bg-popover border rounded-lg shadow-lg p-3 text-sm">
                                      <p className="font-medium mb-2">{label}</p>
                                      <div className="space-y-1">
                                        <div className="flex justify-between gap-4">
                                          <span className="text-muted-foreground">Total:</span>
                                          <span className="font-mono font-semibold">{data?.units?.toLocaleString()} kWh</span>
                                        </div>
                                        <div className="flex justify-between gap-4">
                                          <span className="text-muted-foreground">Buy OA:</span>
                                          <span className="font-mono text-success">{data?.recommendedOaUnits?.toLocaleString()} kWh ({oaPercent}%)</span>
                                        </div>
                                        <div className="flex justify-between gap-4">
                                          <span className="text-muted-foreground">Buy DISCOM:</span>
                                          <span className="font-mono">{data?.recommendedDiscomUnits?.toLocaleString()} kWh ({discomPercent}%)</span>
                                        </div>
                                        <div className="flex justify-between gap-4 pt-1 border-t">
                                          <span className="text-muted-foreground">You'd Pay:</span>
                                          <span className="font-mono font-semibold text-success">{formatCurrency(data?.proltSuggested)}</span>
                                        </div>
                                      </div>
                                    </div>
                                  );
                                }
                                return null;
                              }}
                            />
                            <Legend wrapperStyle={{ fontSize: '10px' }} />
                            <Bar dataKey="recommendedOaUnits" name="Buy from OA" stackId="a" fill="hsl(142, 55%, 40%)" radius={[0, 0, 0, 0]} />
                            <Bar dataKey="recommendedDiscomUnits" name="Buy from DISCOM" stackId="a" fill="hsl(217, 55%, 50%)" radius={[2, 2, 0, 0]} />
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    </div>
                    <div className="mt-3 p-2 bg-success/10 rounded text-center">
                      <p className="text-xs text-muted-foreground">
                        You'd Pay: <span className="font-semibold text-success">{formatCurrency(dayData.reduce((s, d) => s + d.proltSuggested, 0))}</span>
                        <span className="ml-2 text-success font-medium">
                          (Save {formatCurrency(dayData.reduce((s, d) => s + (d.actualPaid - d.proltSuggested), 0))})
                        </span>
                      </p>
                    </div>
                  </Card>
                </div>
                

                {/* Day-wise Table with Units and Source */}
                <Card className="p-6">
                  <h3 className="font-semibold text-lg mb-4">Prolt Suggested Daily Breakdown</h3>
                  <div className="overflow-x-auto max-h-[300px]">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Day</TableHead>
                          <TableHead className="text-right">Total Units</TableHead>
                          <TableHead className="text-right">OA Units</TableHead>
                          <TableHead className="text-right">DISCOM Units</TableHead>
                          <TableHead className="text-right">You Paid</TableHead>
                          <TableHead className="text-right">Prolt Suggested</TableHead>
                          <TableHead className="text-right">Saving</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {dayData.map((day, idx) => (
                          <TableRow key={idx}>
                            <TableCell className="font-medium">{day.day}</TableCell>
                            <TableCell className="text-right">{day.units.toLocaleString()}</TableCell>
                            <TableCell className="text-right text-success">{day.recommendedOaUnits.toLocaleString()}</TableCell>
                            <TableCell className="text-right">{day.recommendedDiscomUnits.toLocaleString()}</TableCell>
                            <TableCell className="text-right">{formatCurrency(day.actualPaid)}</TableCell>
                            <TableCell className="text-right text-success">{formatCurrency(day.proltSuggested)}</TableCell>
                            <TableCell className="text-right text-success font-medium">{formatCurrency(day.actualPaid - day.proltSuggested)}</TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                </Card>
              </div>
              );
            })()}

            {/* ==================== HV-1 MONTHLY DETAILS ==================== */}
            {isHv1 && (() => {
              const displayMonth = results.monthlySummaries.length === 1
                ? results.monthlySummaries[0].monthISO
                : selectedMonth;
              if (!displayMonth) return null;
              const monthData = results.monthlySummaries.find(m => m.monthISO === displayMonth);
              if (!monthData) return null;

              const [yr, mo] = displayMonth.split('-').map(Number);
              const billingDays = new Date(yr, mo, 0).getDate();
              const recOaShare = results.oaSharePercent || 30;
              const recDiscomShare = 100 - recOaShare;

              const baseDailyUnits = monthData.totalUnits / billingDays;
              const baseDailyActual = monthData.actualCost / billingDays;
              const baseDailyRec = monthData.recCost / billingDays;
              const hv1DayData = Array.from({ length: billingDays }, (_, i) => {
                const variation = 1 + 0.12 * Math.sin((i / billingDays) * Math.PI * 2);
                const units = Math.round(baseDailyUnits * variation);
                const actualPaid = Math.round(baseDailyActual * variation);
                const proltSuggested = Math.round(baseDailyRec * variation);
                return {
                  day: `Day ${i + 1}`,
                  units,
                  actualPaid,
                  proltSuggested,
                  recommendedOaUnits: Math.round(units * (recOaShare / 100)),
                  recommendedDiscomUnits: Math.round(units * (recDiscomShare / 100)),
                  actualDiscomUnits: units,
                };
              });
              const totalActualPaid = hv1DayData.reduce((s, d) => s + d.actualPaid, 0);
              const totalProltSuggested = hv1DayData.reduce((s, d) => s + d.proltSuggested, 0);
              const totalSavingsDaily = totalActualPaid - totalProltSuggested;

              return (
                <div className="space-y-6">
                  <Card className="p-6">
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="font-semibold text-lg flex items-center gap-2">
                        <IndianRupee className="w-5 h-5 text-accent" />
                        Daily Savings Opportunity - {formatMonthLabel(displayMonth)}
                      </h3>
                      <p className="text-xs text-muted-foreground">Monthly bill distributed across {billingDays} billing days</p>
                    </div>
                    <div className="overflow-x-auto">
                      <div style={{ minWidth: `${Math.max(800, hv1DayData.length * 50)}px` }}>
                        <ResponsiveContainer width="100%" height={220}>
                          <BarChart data={hv1DayData}>
                            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                            <XAxis dataKey="day" stroke="hsl(var(--muted-foreground))" fontSize={10} angle={-45} textAnchor="end" height={50} />
                            <YAxis stroke="hsl(var(--muted-foreground))" fontSize={11} tickFormatter={(v) => `₹${(v/1000).toFixed(0)}k`} />
                            <Tooltip
                              content={({ active, payload, label }) => {
                                if (active && payload && payload.length) {
                                  const d = payload[0]?.payload;
                                  return (
                                    <div className="bg-popover border rounded-lg shadow-lg p-3 text-sm">
                                      <p className="font-medium mb-2">{label}</p>
                                      <div className="space-y-1">
                                        <div className="flex justify-between gap-4"><span className="text-muted-foreground">You Paid:</span><span className="font-mono">{formatCurrency(d?.actualPaid || 0)}</span></div>
                                        <div className="flex justify-between gap-4"><span className="text-muted-foreground">Prolt Suggested:</span><span className="font-mono text-success">{formatCurrency(d?.proltSuggested || 0)}</span></div>
                                        <div className="flex justify-between gap-4 pt-1 border-t text-success"><span className="font-semibold">Potential Saving:</span><span className="font-mono font-bold">{formatCurrency((d?.actualPaid || 0) - (d?.proltSuggested || 0))}</span></div>
                                      </div>
                                    </div>
                                  );
                                }
                                return null;
                              }}
                            />
                            <Legend />
                            <Bar dataKey="actualPaid" name="What You Paid" fill="hsl(0, 72%, 51%)" radius={[2, 2, 0, 0]} />
                            <Bar dataKey="proltSuggested" name="Prolt Suggested Cost" fill="hsl(142, 71%, 45%)" radius={[2, 2, 0, 0]} />
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    </div>
                  </Card>

                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    <Card className="p-6">
                      <div className="mb-4">
                        <h3 className="font-semibold text-base flex items-center gap-2">
                          <Zap className="w-4 h-4 text-muted-foreground" />
                          How You Actually Purchased
                        </h3>
                        <p className="text-xs text-muted-foreground mt-1">
                          100% DISCOM energy ({monthData.totalUnits.toLocaleString()} kWh)
                        </p>
                      </div>
                      <div className="overflow-x-auto">
                        <div style={{ minWidth: `${Math.max(400, hv1DayData.length * 25)}px` }}>
                          <ResponsiveContainer width="100%" height={200}>
                            <BarChart data={hv1DayData}>
                              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                              <XAxis dataKey="day" stroke="hsl(var(--muted-foreground))" fontSize={9} angle={-45} textAnchor="end" height={45} />
                              <YAxis stroke="hsl(var(--muted-foreground))" fontSize={10} tickFormatter={(v) => `${(v/1000).toFixed(0)}k`} />
                              <Tooltip
                                content={({ active, payload, label }) => {
                                  if (active && payload && payload.length) {
                                    const d = payload[0]?.payload;
                                    return (
                                      <div className="bg-popover border rounded-lg shadow-lg p-3 text-sm">
                                        <p className="font-medium mb-2">{label}</p>
                                        <div className="space-y-1">
                                          <div className="flex justify-between gap-4"><span className="text-muted-foreground">Total:</span><span className="font-mono font-semibold">{d?.units?.toLocaleString()} kWh</span></div>
                                          <div className="flex justify-between gap-4"><span className="text-muted-foreground">From DISCOM:</span><span className="font-mono">{d?.actualDiscomUnits?.toLocaleString()} kWh (100%)</span></div>
                                          <div className="flex justify-between gap-4 pt-1 border-t"><span className="text-muted-foreground">You Paid:</span><span className="font-mono font-semibold">{formatCurrency(d?.actualPaid)}</span></div>
                                        </div>
                                      </div>
                                    );
                                  }
                                  return null;
                                }}
                              />
                              <Legend wrapperStyle={{ fontSize: '10px' }} />
                              <Bar dataKey="actualDiscomUnits" name="DISCOM Energy" stackId="a" fill="hsl(220, 45%, 60%)" radius={[2, 2, 0, 0]} />
                            </BarChart>
                          </ResponsiveContainer>
                        </div>
                      </div>
                      <div className="mt-3 p-2 bg-muted/30 rounded text-center">
                        <p className="text-xs text-muted-foreground">
                          Total Paid: <span className="font-semibold text-foreground">{formatCurrency(totalActualPaid)}</span>
                        </p>
                      </div>
                    </Card>

                    <Card className="p-6 ring-2 ring-accent/20">
                      <div className="mb-4">
                        <h3 className="font-semibold text-base flex items-center gap-2">
                          <Zap className="w-4 h-4 text-accent" />
                          How You Should Purchase
                          <span className="text-[10px] bg-accent/20 text-accent px-2 py-0.5 rounded-full font-medium">RECOMMENDED</span>
                        </h3>
                        <p className="text-xs text-muted-foreground mt-1">
                          Prolt's optimal mix: {recOaShare}% OA + {recDiscomShare}% DISCOM
                        </p>
                      </div>
                      <div className="overflow-x-auto">
                        <div style={{ minWidth: `${Math.max(400, hv1DayData.length * 25)}px` }}>
                          <ResponsiveContainer width="100%" height={200}>
                            <BarChart data={hv1DayData}>
                              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                              <XAxis dataKey="day" stroke="hsl(var(--muted-foreground))" fontSize={9} angle={-45} textAnchor="end" height={45} />
                              <YAxis stroke="hsl(var(--muted-foreground))" fontSize={10} tickFormatter={(v) => `${(v/1000).toFixed(0)}k`} />
                              <Tooltip
                                content={({ active, payload, label }) => {
                                  if (active && payload && payload.length) {
                                    const d = payload[0]?.payload;
                                    return (
                                      <div className="bg-popover border rounded-lg shadow-lg p-3 text-sm">
                                        <p className="font-medium mb-2">{label}</p>
                                        <div className="space-y-1">
                                          <div className="flex justify-between gap-4"><span className="text-muted-foreground">Total:</span><span className="font-mono font-semibold">{d?.units?.toLocaleString()} kWh</span></div>
                                          <div className="flex justify-between gap-4"><span className="text-muted-foreground">Buy OA:</span><span className="font-mono text-success">{d?.recommendedOaUnits?.toLocaleString()} kWh ({recOaShare}%)</span></div>
                                          <div className="flex justify-between gap-4"><span className="text-muted-foreground">Buy DISCOM:</span><span className="font-mono">{d?.recommendedDiscomUnits?.toLocaleString()} kWh ({recDiscomShare}%)</span></div>
                                          <div className="flex justify-between gap-4 pt-1 border-t"><span className="text-muted-foreground">You'd Pay:</span><span className="font-mono font-semibold text-success">{formatCurrency(d?.proltSuggested)}</span></div>
                                        </div>
                                      </div>
                                    );
                                  }
                                  return null;
                                }}
                              />
                              <Legend wrapperStyle={{ fontSize: '10px' }} />
                              <Bar dataKey="recommendedOaUnits" name="Buy from OA" stackId="a" fill="hsl(142, 55%, 40%)" radius={[0, 0, 0, 0]} />
                              <Bar dataKey="recommendedDiscomUnits" name="Buy from DISCOM" stackId="a" fill="hsl(217, 55%, 50%)" radius={[2, 2, 0, 0]} />
                            </BarChart>
                          </ResponsiveContainer>
                        </div>
                      </div>
                      <div className="mt-3 p-2 bg-success/10 rounded text-center">
                        <p className="text-xs text-muted-foreground">
                          You'd Pay <span className="font-semibold text-success">{formatCurrency(totalProltSuggested)}</span> instead of <span className="font-semibold">{formatCurrency(totalActualPaid)}</span>
                          <span className="ml-2 text-success font-medium">— Save {formatCurrency(totalSavingsDaily)}</span>
                        </p>
                      </div>
                    </Card>
                  </div>

                  <Card className="p-6">
                    <h3 className="font-semibold text-lg mb-4">Prolt Suggested Daily Breakdown</h3>
                    <div className="overflow-x-auto max-h-[300px]">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>Day</TableHead>
                            <TableHead className="text-right">Total Units</TableHead>
                            <TableHead className="text-right">Suggested OA Units</TableHead>
                            <TableHead className="text-right">Suggested DISCOM Units</TableHead>
                            <TableHead className="text-right">Current Cost</TableHead>
                            <TableHead className="text-right">Optimized Cost</TableHead>
                            <TableHead className="text-right">Savings</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {hv1DayData.map((day, idx) => (
                            <TableRow key={idx}>
                              <TableCell className="font-medium">{day.day}</TableCell>
                              <TableCell className="text-right">{day.units.toLocaleString()}</TableCell>
                              <TableCell className="text-right text-success">{day.recommendedOaUnits.toLocaleString()}</TableCell>
                              <TableCell className="text-right">{day.recommendedDiscomUnits.toLocaleString()}</TableCell>
                              <TableCell className="text-right">{formatCurrency(day.actualPaid)}</TableCell>
                              <TableCell className="text-right text-success">{formatCurrency(day.proltSuggested)}</TableCell>
                              <TableCell className="text-right text-success font-medium">{formatCurrency(day.actualPaid - day.proltSuggested)}</TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>
                  </Card>
                </div>
              );
            })()}

            {/* 2-Column Grid: Insights and Actions for Monthly Section */}
            {(() => {
              const displayMonth = results.monthlySummaries.length === 1 
                ? results.monthlySummaries[0].monthISO 
                : selectedMonth;
              if (!displayMonth) return null;
              const monthEntry = monthEntries.find(e => e.monthISO === displayMonth);
              return (
              <div className="grid md:grid-cols-2 gap-6">
                {/* Shiftability Gauge - HV-2 only (ToD dependent) */}
                {!isHv1 && (() => {
                  return (
                    <Card className="p-6">
                      <div className="flex items-center gap-2 mb-4">
                        <BarChart3 className="w-5 h-5 text-accent" />
                        <h3 className="font-semibold">How Much of Your Load Is Shiftable?</h3>
                      </div>
                      {(() => {
                        const tod1 = parseFloat(monthEntry?.tod1 || '0');
                        const tod2 = parseFloat(monthEntry?.tod2 || '0');
                        const tod3 = parseFloat(monthEntry?.tod3 || '0');
                        const tod4 = parseFloat(monthEntry?.tod4 || '0');
                        const total = tod1 + tod2 + tod3 + tod4;
                        const offPeakRatio = total > 0 ? ((tod3 + tod1) / total) * 100 : 0;
                        const score = Math.round(offPeakRatio * 0.8);
                        const level = score < 40 ? 'Low' : score > 65 ? 'High' : 'Medium';
                        const levelColor = level === 'Low' ? 'text-destructive' : level === 'High' ? 'text-success' : 'text-warning';
                        return (
                          <div className="text-center">
                            <div className="text-4xl font-bold mb-2">{score}<span className="text-xl text-muted-foreground">/100</span></div>
                            <p className={`font-semibold ${levelColor}`}>{level} Flexibility</p>
                            <p className="text-xs text-muted-foreground mt-2">Based on ToD distribution pattern</p>
                          </div>
                        );
                      })()}
                    </Card>
                  );
                })()}

                {/* Shiftability Gauge - HV-1 (peak demand vs sanctioned load) */}
                {isHv1 && (() => {
                  const peak = parseFloat((monthEntry as any)?.peakDemand || '0');
                  const sanctioned = parseFloat(sanctionedLoad || '0');
                  const utilization = sanctioned > 0 ? Math.min(100, (peak / sanctioned) * 100) : 75;
                  const score = Math.max(10, Math.min(95, Math.round(100 - utilization * 0.6)));
                  const level = score < 40 ? 'Low' : score > 65 ? 'High' : 'Medium';
                  const levelColor = level === 'Low' ? 'text-destructive' : level === 'High' ? 'text-success' : 'text-warning';
                  return (
                    <Card className="p-6">
                      <div className="flex items-center gap-2 mb-4">
                        <BarChart3 className="w-5 h-5 text-accent" />
                        <h3 className="font-semibold">How Much of Your Load Is Shiftable?</h3>
                      </div>
                      <div className="text-center">
                        <div className="text-4xl font-bold mb-2">{score}<span className="text-xl text-muted-foreground">/100</span></div>
                        <p className={`font-semibold ${levelColor}`}>{level} Flexibility</p>
                        <p className="text-xs text-muted-foreground mt-2">
                          Based on peak demand vs sanctioned load{sanctioned > 0 ? ` (${utilization.toFixed(0)}% utilization)` : ''}
                        </p>
                      </div>
                    </Card>
                  );
                })()}




                {/* Cost vs Consumption - replaced Peak Month Analysis which moved to Overall */}

                {/* Cost vs Consumption */}
                <Card className="p-6">
                  <div className="flex items-center gap-2 mb-4">
                    <IndianRupee className="w-5 h-5 text-accent" />
                    <h3 className="font-semibold">Cost vs Consumption</h3>
                  </div>
                  {(() => {
                    const monthData = results.monthlySummaries.find(m => m.monthISO === displayMonth);
                    const costPerUnit = monthData ? (monthData.actualCost / monthData.totalUnits).toFixed(2) : '0';
                    const optCostPerUnit = monthData ? (monthData.recCost / monthData.totalUnits).toFixed(2) : '0';
                    return (
                      <div className="space-y-3">
                        <div className="grid grid-cols-2 gap-3">
                          <div className="p-3 bg-muted/30 rounded-lg text-center">
                            <p className="text-xs text-muted-foreground">Current Rate</p>
                            <p className="text-lg font-bold">₹{costPerUnit}/kWh</p>
                          </div>
                          <div className="p-3 bg-success/10 rounded-lg text-center">
                            <p className="text-xs text-muted-foreground">Optimized Rate</p>
                            <p className="text-lg font-bold text-success">₹{optCostPerUnit}/kWh</p>
                          </div>
                        </div>
                        <p className="text-xs text-muted-foreground text-center">
                          Total units: {(monthData?.totalUnits || 0).toLocaleString()} kWh
                        </p>
                      </div>
                    );
                  })()}
                </Card>


                {/* Download Reports removed - now in InsightsExplorer page */}
              </div>
              );
            })()}


            </>)}
          </div>

          {/* Right Column - Sticky Insights Card (in-grid for overall, fixed floating for monthly) */}
          {hasSubmitted && !isCalculating && results && results.monthlySummaries.length >= 1 && currentSection === 'overall' && (
            <div className="lg:col-span-3">
              <div className="sticky top-24">
                <Card className="relative overflow-hidden border-secondary/30 bg-gradient-to-br from-secondary/10 via-background to-accent/5">
                  <div className="absolute top-0 right-0 w-24 h-24 bg-secondary/10 rounded-full -translate-y-1/2 translate-x-1/2 blur-2xl" />
                  <div className="relative px-5 py-4 space-y-3">
                    <div>
                      <div className="flex items-center gap-1.5 mb-1">
                        <Lightbulb className="w-3.5 h-3.5 text-secondary" />
                        <span className="text-xs font-bold text-foreground uppercase tracking-wider">Explore Insights</span>
                      </div>
                      <h3 className="text-base font-semibold text-foreground leading-snug">
                        Do you want to view your bill insights?
                      </h3>
                    </div>
                    <TooltipProvider>
                      <div className="flex gap-3 pt-1">
                        <UITooltip>
                          <TooltipTrigger asChild>
                            <span className="flex-1">
                              <Button
                                onClick={hasDiscomBill ? handleExploreInsights : undefined}
                                disabled={!hasDiscomBill}
                                className={`w-full bg-secondary hover:bg-secondary/90 text-secondary-foreground gap-2 shadow-md hover:shadow-lg transition-all ${!hasDiscomBill ? 'opacity-50 cursor-not-allowed' : ''}`}
                              >
                                View DISCOM
                                <TrendingUp className="w-4 h-4" />
                              </Button>
                            </span>
                          </TooltipTrigger>
                          {!hasDiscomBill && (
                            <TooltipContent>Upload DISCOM bill to enable insights</TooltipContent>
                          )}
                        </UITooltip>
                        <UITooltip>
                          <TooltipTrigger asChild>
                            <span className="flex-1">
                              <Button
                                onClick={hasOaBill ? () => navigate('/insights/oa', { state: { from: '/calculator' } }) : undefined}
                                variant="outline"
                                disabled={!hasOaBill}
                                className={`w-full gap-2 ${!hasOaBill ? 'opacity-50 cursor-not-allowed' : ''}`}
                              >
                                View OA
                                <TrendingUp className="w-4 h-4" />
                              </Button>
                            </span>
                          </TooltipTrigger>
                          {!hasOaBill && (
                            <TooltipContent>Upload OA reports to enable insights</TooltipContent>
                          )}
                        </UITooltip>
                      </div>
                    </TooltipProvider>
                    {!hasDiscomBill && !hasOaBill && (
                      <div className="flex gap-2 pt-2">
                        <AlertCircle className="w-3.5 h-3.5 text-muted-foreground flex-shrink-0 mt-0.5" />
                        <div className="space-y-0.5">
                          <p className="text-xs font-medium text-foreground leading-tight">
                            Upload your bill to unlock detailed insights
                          </p>
                          <p className="text-[11px] text-muted-foreground leading-tight">
                            Insights are generated by analyzing your uploaded bill data. Manual inputs do not support detailed insights.
                          </p>
                        </div>
                      </div>
                    )}
                  </div>
                </Card>
              </div>
            </div>
          )}

          {/* Monthly insights card is now inline with KPI cards above */}
        </div>
      </div>

      {/* Formula Modal */}
      <Dialog open={showFormulaModal} onOpenChange={setShowFormulaModal}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Info className="w-5 h-5 text-accent" />
              Slot Calculation Details
            </DialogTitle>
            <DialogDescription>
              Transparency into how this slot's costs were calculated
            </DialogDescription>
          </DialogHeader>
          {selectedSlot && (
            <div className="space-y-4 text-sm">
              <div className="grid grid-cols-2 gap-4 p-4 bg-muted/30 rounded-lg">
                <div>
                  <p className="text-muted-foreground">Date</p>
                  <p className="font-medium">{selectedSlot.date}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Interval</p>
                  <p className="font-medium font-mono">{selectedSlot.interval}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Slot Energy</p>
                  <p className="font-medium">{selectedSlot.slot_kwh} kWh</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Hour / Block</p>
                  <p className="font-medium">{selectedSlot.hour}:00 / Block {selectedSlot.block}</p>
                </div>
              </div>

              <div className="space-y-3">
                <div className="p-3 border rounded-lg">
                  <p className="text-muted-foreground text-xs mb-1">DISCOM Cost Formula</p>
                  <code className="text-xs bg-muted px-2 py-1 rounded">
                    {selectedSlot.slot_kwh} kWh × ₹{selectedSlot.discom_rate}/kWh = ₹{selectedSlot.actual_cost}
                  </code>
                </div>

                <div className="p-3 border rounded-lg">
                  <p className="text-muted-foreground text-xs mb-1">Predicted IEX Price</p>
                  <code className="text-xs bg-muted px-2 py-1 rounded">
                    ₹{selectedSlot.pred_price_kwh}/kWh (from ML model)
                  </code>
                </div>

                <div className="p-3 border rounded-lg border-success/50">
                  <p className="text-muted-foreground text-xs mb-1">Recommended Source: <span className="text-success font-medium">{selectedSlot.rec_source}</span></p>
                  <code className="text-xs bg-muted px-2 py-1 rounded">
                    {selectedSlot.rec_source === 'OA' 
                      ? `OA is cheaper: ₹${selectedSlot.pred_price_kwh} < ₹${selectedSlot.discom_rate}`
                      : `DISCOM is cheaper: ₹${selectedSlot.discom_rate} ≤ ₹${selectedSlot.pred_price_kwh}`
                    }
                  </code>
                </div>

                <div className="p-3 border rounded-lg bg-success/10">
                  <p className="text-muted-foreground text-xs mb-1">Slot Saving</p>
                  <code className="text-xs bg-muted px-2 py-1 rounded">
                    ₹{selectedSlot.actual_cost} - ₹{selectedSlot.rec_cost} = ₹{selectedSlot.slot_saving}
                  </code>
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Calculator;
