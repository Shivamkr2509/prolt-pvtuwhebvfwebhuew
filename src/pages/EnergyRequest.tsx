import { useState, useEffect, useMemo, useRef } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { format, addDays, startOfDay, isToday, isTomorrow } from "date-fns";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { isAuthenticated } from "@/lib/auth";
import { ThemeToggle } from "@/components/ThemeToggle";
import ProfileMenu from "@/components/ProfileMenu";
import { ProltLogo } from "@/components/ProltLogo";
import { EnergyRequestHistory } from "@/components/consumer/EnergyRequestHistory";
import { EnergyRequestConfirmModal } from "@/components/consumer/EnergyRequestConfirmModal";
import { TODSlotGrid, initializeSlots, getTODBlocks } from "@/components/consumer/TODSlotGrid";
import type { SlotValue, SlotChangeEntry, SlotChangeHistory } from "@/components/consumer/TODSlotGrid";
import { generateTODForecast7Days } from "@/lib/consumerDashboardData";
import { useIEXWebSocket } from "@/hooks/useIEXWebSocket";
import { 
  ArrowLeft, Calendar as CalendarIcon, Zap, Send, Save, 
  Clock, TrendingUp, AlertCircle, CheckCircle2, ExternalLink,
  AlertTriangle, Activity, Wifi, WifiOff, X, History
} from "lucide-react";
import { cn } from "@/lib/utils";

interface FormErrors {
  todSlots?: string;
  rtmTimeSlot?: string;
  rtmLoadMW?: string;
}

// Generate 30-minute time slot options
function generate30MinTimeSlots(): string[] {
  const slots: string[] = [];
  for (let hour = 0; hour < 24; hour++) {
    const h1 = hour.toString().padStart(2, '0');
    const h2 = hour === 23 ? '00' : (hour + 1).toString().padStart(2, '0');
    slots.push(`${h1}:00 - ${h1}:30`);
    slots.push(`${h1}:30 - ${hour === 23 ? '00' : h2}:00`);
  }
  return slots;
}

// Prefill slots from 7-day demand forecast data for a given date
function prefillSlotsFromForecast(dateStr: string): SlotValue[] {
  const forecast = generateTODForecast7Days();
  const dayForecast = forecast.days.find(d => d.date === dateStr);
  const baseSlots = initializeSlots();
  
  if (!dayForecast) return baseSlots;
  
  const blocks = getTODBlocks();
  
  // Distribute each TOD forecast evenly across its 15-min slots
  for (const block of blocks) {
    // Map forecast TOD names to our block names
    // The forecast uses Off-Peak/Normal/Peak/Super Peak, we need to map to TOD-1/2/3/4
    const slotsInBlock = baseSlots.filter(s => s.todName === block.name);
    if (slotsInBlock.length === 0) continue;
    
    // Sum up forecast kWh that falls in this block's hours
    let totalForecastKwh = 0;
    for (const todSlot of dayForecast.todSlots) {
      // Parse the start hour of the forecast slot
      const startHour = parseInt(todSlot.startTime.split(':')[0], 10);
      const endHour = parseInt(todSlot.endTime.split(':')[0], 10);
      
      // Check overlap between forecast slot hours and block hours
      let overlapHours = 0;
      for (const blockHour of block.hours) {
        // Check if blockHour falls within the forecast slot range
        if (endHour > startHour) {
          if (blockHour >= startHour && blockHour < endHour) overlapHours++;
        } else {
          // Wraps midnight
          if (blockHour >= startHour || blockHour < endHour) overlapHours++;
        }
      }
      
      if (overlapHours > 0 && todSlot.predictedKwh > 0) {
        // Portion of this forecast slot that belongs to this block
        const totalSlotHours = endHour > startHour ? (endHour - startHour) : (24 - startHour + endHour);
        totalForecastKwh += (todSlot.predictedKwh * overlapHours) / totalSlotHours;
      }
    }
    
    // Convert kWh to MW per 15-min slot
    // Total kWh across all slots in block, each slot = 0.25 hours
    // kWh = MW * hours => MW = kWh / hours
    // Per slot: MW = (totalForecastKwh / numSlots) / 0.25
    const perSlotKwh = totalForecastKwh / slotsInBlock.length;
    const perSlotMW = perSlotKwh / (1000 * 0.25); // kWh to MWh, then divide by 0.25h
    
    for (const slot of slotsInBlock) {
      const roundedMW = Math.round(perSlotMW * 100) / 100; // 2 decimal places
      baseSlots[slot.slotIndex] = {
        ...baseSlots[slot.slotIndex],
        loadMW: roundedMW,
        forecastMW: roundedMW,
        isEdited: false,
      };
    }
  }
  
  return baseSlots;
}

const EnergyRequest = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const tomorrow = startOfDay(addDays(new Date(), 1));
  const today = startOfDay(new Date());
  
  // IEX WebSocket connection for live market price
  const { isConnected: isIEXConnected, latestMCP, mcpHistory } = useIEXWebSocket(true);
  
  const [marketType, setMarketType] = useState<'DAM' | 'RTM'>('DAM');
  
  // DAM: tomorrow only
  const [selectedDates] = useState<Date[]>(() => {
    return [startOfDay(addDays(new Date(), 1))];
  });
  const [activeDateIndex, setActiveDateIndex] = useState(0);
  const [dayTODValues, setDayTODValues] = useState<Map<string, SlotValue[]>>(new Map());
  
  // RTM-specific state
  const [rtmDeliveryDate, setRtmDeliveryDate] = useState<Date>(today);
  const [rtmTimeSlot, setRtmTimeSlot] = useState<string>('');
  const [rtmLoadMW, setRtmLoadMW] = useState<number>(0);
  const [rtmMaxPrice, setRtmMaxPrice] = useState<string>('');
  const [gateClosureMinutes, setGateClosureMinutes] = useState<number>(12);
  const [gateClosureSeconds, setGateClosureSeconds] = useState<number>(45);
  
  // Unit toggle: MW or kW
  const [loadUnit, setLoadUnit] = useState<'MW' | 'kW'>('MW');

  // Common state
  const [priority, setPriority] = useState<'low' | 'medium' | 'high'>('medium');
  const [remarks, setRemarks] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [profileId, setProfileId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState('create');
  const [deskStatus] = useState<'active' | 'inactive'>('active');
  const [isLoadingProfile, setIsLoadingProfile] = useState(true);
  const [editingRequestId, setEditingRequestId] = useState<string | null>(null);

  // Form validation state
  const [formErrors, setFormErrors] = useState<FormErrors>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  
  // Confirmation modal state
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [pendingAction, setPendingAction] = useState<'submit' | 'draft' | null>(null);
  const [historyRefreshKey, setHistoryRefreshKey] = useState(0);

  // Slot change history tracking
  const [slotChangeHistoryMap, setSlotChangeHistoryMap] = useState<Map<string, SlotChangeHistory>>(new Map());
  const previousSlotSnapshot = useRef<Map<string, number[]>>(new Map());

  const timeSlots = generate30MinTimeSlots();

  // Initialize all 7 days with forecast-prefilled values
  useEffect(() => {
    const newMap = new Map<string, SlotValue[]>();
    for (const date of selectedDates) {
      const dateKey = format(date, 'yyyy-MM-dd');
      if (!dayTODValues.has(dateKey)) {
        newMap.set(dateKey, prefillSlotsFromForecast(dateKey));
      }
    }
    if (newMap.size > 0) {
      setDayTODValues(prev => {
        const merged = new Map(prev);
        for (const [k, v] of newMap) merged.set(k, v);
        return merged;
      });
      // Take initial snapshot for change tracking
      for (const [k, v] of newMap) {
        previousSlotSnapshot.current.set(k, v.map(s => s.loadMW));
      }
    }
  }, []);

  // Get current active day's TOD slots
  const currentDateKey = format(selectedDates[activeDateIndex] || tomorrow, 'yyyy-MM-dd');
  const todSlots = dayTODValues.get(currentDateKey) || initializeSlots();

  // Live market price from WebSocket or fallback
  const liveMarketPrice = useMemo(() => {
    if (latestMCP?.price) return latestMCP.price;
    return 4850;
  }, [latestMCP]);
  
  const priceChange = useMemo(() => {
    if (mcpHistory.length >= 2) {
      const current = mcpHistory[mcpHistory.length - 1]?.price || 0;
      const previous = mcpHistory[mcpHistory.length - 2]?.price || current;
      if (previous > 0) return ((current - previous) / previous) * 100;
    }
    return 0;
  }, [mcpHistory]);

  // Form validation logic
  const validateForm = (): boolean => {
    const errors: FormErrors = {};
    if (marketType === 'DAM') {
      if (aggregatedTotalLoadMW === 0) {
        errors.todSlots = 'Please enter load values for at least one TOD slot';
      }
    } else {
      if (!rtmTimeSlot) errors.rtmTimeSlot = 'Please select a time slot';
      if (rtmLoadMW === 0) errors.rtmLoadMW = 'Please enter a load value';
    }
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleFieldBlur = (field: string) => {
    setTouched(prev => ({ ...prev, [field]: true }));
  };

  // Check authentication and get profile
  useEffect(() => {
    let isMounted = true;
    const loadProfile = async () => {
      if (!isAuthenticated()) {
        navigate("/login", { replace: true });
        return;
      }
      try {
        const { data: { session } } = await supabase.auth.getSession();
        const user = session?.user;
        if (user) {
          const { data: profileData } = await supabase
            .from("consumer_profiles")
            .select("id")
            .eq("user_id", user.id)
            .maybeSingle();
          if (isMounted && profileData) setProfileId(profileData.id);
        }
      } catch (error) {
        console.error("Error fetching profile:", error);
      } finally {
        if (isMounted) setIsLoadingProfile(false);
      }
    };
    loadProfile();
    return () => { isMounted = false; };
  }, [navigate]);

  // Gate closure countdown timer for RTM
  useEffect(() => {
    if (marketType !== 'RTM') return;
    const interval = setInterval(() => {
      setGateClosureSeconds(prev => {
        if (prev <= 0) {
          setGateClosureMinutes(m => m > 0 ? m - 1 : 12);
          return 59;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [marketType]);

  // Calculate aggregated totals across all selected days
  const aggregatedTotalLoadMW = useMemo(() => {
    let total = 0;
    for (const date of selectedDates) {
      const key = format(date, 'yyyy-MM-dd');
      const slots = dayTODValues.get(key) || [];
      total += slots.reduce((sum, s) => sum + s.loadMW, 0);
    }
    return total;
  }, [selectedDates, dayTODValues]);

  const durationDays = selectedDates.length;
  const totalEnergyMWh = useMemo(() => {
    let total = 0;
    for (const date of selectedDates) {
      const key = format(date, 'yyyy-MM-dd');
      const slots = dayTODValues.get(key) || [];
      total += slots.reduce((sum, s) => sum + s.loadMW * 0.25, 0);
    }
    return total;
  }, [selectedDates, dayTODValues]);
  const estimatedCost = Math.round(totalEnergyMWh * 3500);

  // RTM calculations
  const rtmEnergyMWh = rtmLoadMW * 0.5;
  const rtmEstimatedCost = Math.round(rtmEnergyMWh * liveMarketPrice);

  // Conversion helpers
  const toDisplayUnit = (mw: number) => loadUnit === 'kW' ? mw * 1000 : mw;
  const fromDisplayUnit = (val: number) => loadUnit === 'kW' ? val / 1000 : val;
  const unitLabel = loadUnit;

  // Current day's total load for display
  const currentDayTotalLoad = todSlots.reduce((sum, s) => sum + s.loadMW, 0);

  // Handle request to open confirmation modal
  const handleRequestSubmit = (asDraft: boolean = false) => {
    if (isLoadingProfile) {
      toast.info("Loading your profile, please wait...");
      return;
    }
    setTouched({ todSlots: true, rtmTimeSlot: true, rtmLoadMW: true });
    if (!validateForm()) return;
    if (asDraft) {
      executeSubmit(true);
      return;
    }
    setPendingAction('submit');
    setShowConfirmModal(true);
  };

  const handleConfirmedSubmit = () => {
    setShowConfirmModal(false);
    executeSubmit(false);
  };

  // Execute the actual submission - one entry per date
  const executeSubmit = async (asDraft: boolean) => {
    setIsSubmitting(true);

    try {
      if (marketType === 'DAM') {
        const existingRequests: any[] = JSON.parse(localStorage.getItem('demo_energy_requests') || '[]');
        
        for (const date of selectedDates) {
          const dateStr = format(date, 'yyyy-MM-dd');
          const slots = dayTODValues.get(dateStr) || initializeSlots();
          const todSlotsData = slots.map(s => ({ slotIndex: s.slotIndex, timeLabel: s.timeLabel, loadMW: s.loadMW, todName: s.todName, forecastMW: s.forecastMW, isEdited: s.isEdited }));
          const totalLoad = slots.reduce((sum, s) => sum + s.loadMW, 0);

          const existingIndex = existingRequests.findIndex(
            r => r.delivery_date_start === dateStr
          );

          const requestEntry = {
            id: editingRequestId && selectedDates.length === 1 
              ? editingRequestId 
              : (existingIndex >= 0 ? existingRequests[existingIndex].id : crypto.randomUUID()),
            delivery_date_start: dateStr,
            delivery_date_end: dateStr,
            market_type: marketType,
            tod_slots: todSlotsData,
            total_load_mw: totalLoad,
            load_unit: loadUnit,
            priority,
            remarks,
            status: asDraft ? 'draft' : 'pending',
            created_at: existingIndex >= 0 ? existingRequests[existingIndex].created_at : new Date().toISOString(),
            updated_at: new Date().toISOString()
          };

          if (existingIndex >= 0) {
            existingRequests[existingIndex] = requestEntry;
          } else {
            existingRequests.unshift(requestEntry);
          }
        }

        localStorage.setItem('demo_energy_requests', JSON.stringify(existingRequests));

        if (asDraft) {
          // Capture slot change history on draft save
          const now = new Date().toISOString();
          setSlotChangeHistoryMap(prev => {
            const updated = new Map(prev);
            for (const date of selectedDates) {
              const dateStr = format(date, 'yyyy-MM-dd');
              const currentSlots = dayTODValues.get(dateStr) || [];
              const snapshot = previousSlotSnapshot.current.get(dateStr) || [];
              const existing: SlotChangeHistory = updated.get(dateStr) || {};

              for (let i = 0; i < currentSlots.length; i++) {
                const prevMW = snapshot[i] ?? 0;
                const currMW = currentSlots[i].loadMW;
                if (Math.abs(prevMW - currMW) > 0.0001) {
                  if (!existing[i]) existing[i] = [];
                  existing[i].push({ timestamp: now, fromMW: prevMW, toMW: currMW });
                }
              }
              updated.set(dateStr, existing);
              // Update snapshot to current values
              previousSlotSnapshot.current.set(dateStr, currentSlots.map(s => s.loadMW));
            }
            return updated;
          });

          toast.success("Draft saved successfully");
        } else {
          toast.success("Request sent to trader successfully!", {
            description: `${selectedDates.length} day(s) submitted. Trader has been notified.`
          });
          toast.info("📤 Notification sent to trader", {
            description: editingRequestId ? "Request Updated" : "New Request",
            duration: 3000
          });
        }
      } else {
        const demoRequest = {
          id: crypto.randomUUID(),
          delivery_date_start: format(rtmDeliveryDate, 'yyyy-MM-dd'),
          delivery_date_end: format(rtmDeliveryDate, 'yyyy-MM-dd'),
          market_type: marketType,
          tod_slots: [{ slotName: rtmTimeSlot, loadMW: rtmLoadMW }],
          total_load_mw: rtmLoadMW,
          priority,
          remarks: rtmMaxPrice ? `Max Price: ₹${rtmMaxPrice}/MWh | ${remarks}` : remarks,
          status: asDraft ? 'draft' : 'pending',
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        };
        const existing = JSON.parse(localStorage.getItem('demo_energy_requests') || '[]');
        existing.unshift(demoRequest);
        localStorage.setItem('demo_energy_requests', JSON.stringify(existing));

        if (!asDraft) {
          toast.success("Request sent to trader successfully!");
          toast.info("📤 Notification sent to trader", { description: "New Request", duration: 3000 });
        } else {
          toast.success("Draft saved successfully");
        }
      }

      if (asDraft) {
        // Stay on the create tab — don't navigate away
        setHistoryRefreshKey(prev => prev + 1);
      } else {
        resetForm();
        setHistoryRefreshKey(prev => prev + 1);
        setActiveTab('history');
      }
    } catch (error) {
      console.error("Error submitting request:", error);
      toast.error("Failed to submit request. Please try again.");
    } finally {
      setIsSubmitting(false);
      setPendingAction(null);
    }
  };

  const resetForm = () => {
    setActiveDateIndex(0);
    setLoadUnit('MW');
    // Re-prefill all 7 days from forecast
    const newMap = new Map<string, SlotValue[]>();
    for (const date of selectedDates) {
      const dateKey = format(date, 'yyyy-MM-dd');
      newMap.set(dateKey, prefillSlotsFromForecast(dateKey));
    }
    setDayTODValues(newMap);
    setRemarks('');
    setFormErrors({});
    setTouched({});
    setEditingRequestId(null);
    setRtmLoadMW(0);
    setRtmTimeSlot('');
    setRtmMaxPrice('');
  };

  // Handle edit from history
  const handleEditRequest = (request: any) => {
    const date = new Date(request.delivery_date_start + 'T00:00:00');
    // Find the index of this date in selectedDates
    const dateIndex = selectedDates.findIndex(d => format(d, 'yyyy-MM-dd') === request.delivery_date_start);
    if (dateIndex >= 0) {
      setActiveDateIndex(dateIndex);
    }
    setEditingRequestId(request.id);
    setLoadUnit(request.load_unit || 'MW');

    const dateKey = request.delivery_date_start;
    const todSlotsData = request.tod_slots as any[];
    
    let loadedSlots: SlotValue[];
    if (todSlotsData.length > 0 && todSlotsData[0].todName) {
      loadedSlots = todSlotsData as SlotValue[];
    } else {
      loadedSlots = initializeSlots();
    }

    setDayTODValues(prev => new Map(prev).set(dateKey, loadedSlots));
    setPriority(request.priority || 'medium');
    setRemarks(request.remarks || '');
    setMarketType(request.market_type === 'RTM' ? 'RTM' : 'DAM');
    setActiveTab('create');
  };

  // RTM disabled days
  const rtmDisabledDays = (date: Date) => {
    return !isToday(date) && !isTomorrow(date);
  };

  // Get summary values
  const getSummaryValues = () => {
    if (marketType === 'RTM') {
      return {
        market: 'Real-Time (RTM)',
        deliveryPeriod: rtmTimeSlot 
          ? `${isToday(rtmDeliveryDate) ? 'Today' : 'Tomorrow'}, ${format(rtmDeliveryDate, 'dd MMM')} / ${rtmTimeSlot}`
          : 'Select time slot',
        duration: '30 min',
        totalLoad: `${rtmLoadMW.toFixed(2)} MW`,
        totalEnergy: `${rtmEnergyMWh.toFixed(2)} MWh`,
        estimatedCost: rtmEstimatedCost
      };
    }
    const dateList = selectedDates.map(d => format(d, 'dd MMM')).join(', ');
    const displayLoad = toDisplayUnit(aggregatedTotalLoadMW);
    return {
      market: 'Day-Ahead (DAM)',
      deliveryPeriod: dateList,
      duration: `${durationDays} day${durationDays > 1 ? 's' : ''}`,
      totalLoad: `${displayLoad.toFixed(loadUnit === 'kW' ? 0 : 1)} ${unitLabel}`,
      totalEnergy: `${totalEnergyMWh.toFixed(1)} MWh`,
      estimatedCost: estimatedCost
    };
  };

  const summaryValues = getSummaryValues();
  const isSubmitDisabled = marketType === 'DAM' 
    ? (isSubmitting || aggregatedTotalLoadMW === 0)
    : (isSubmitting || rtmLoadMW === 0 || !rtmTimeSlot);

  return (
    <div className="min-h-screen bg-background font-outfit flex flex-col">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-background/95 backdrop-blur-sm border-b border-border px-4 lg:px-6 h-14 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={() => navigate("/consumer-home")} className="h-8 w-8">
            <ArrowLeft className="w-4 h-4" />
          </Button>
          <ProltLogo size="sm" onClick={() => navigate("/")} />
          <span className="text-muted-foreground hidden sm:inline">|</span>
          <h1 className="text-base font-medium text-foreground hidden sm:block">Energy Request</h1>
        </div>
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <ProfileMenu />
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1">
        <div className="container max-w-6xl mx-auto pt-3 px-4">
          <div className="flex items-center justify-between mb-3">
            {/* Market Type Pill Toggle */}
            <div className="flex items-center gap-2">
              <span className="text-xs text-muted-foreground">Market:</span>
              <div className="flex items-center bg-muted rounded-md p-0.5">
                {(['DAM', 'RTM', 'GDAM'] as const).map((type) => (
                  <button
                    key={type}
                    onClick={() => type === 'DAM' && setMarketType('DAM')}
                    disabled={type !== 'DAM'}
                    className={cn(
                      "px-3 py-1 text-xs font-semibold rounded transition-colors",
                      marketType === type
                        ? "bg-primary text-primary-foreground shadow-sm"
                        : type === 'DAM'
                          ? "text-muted-foreground hover:text-foreground"
                          : "text-muted-foreground/40 cursor-not-allowed"
                    )}
                  >
                    {type}
                  </button>
                ))}
              </div>
            </div>
            {/* View History Toggle */}
            <Button
              variant={activeTab === 'history' ? 'default' : 'outline'}
              size="sm"
              className="h-8 gap-1.5 text-xs"
              onClick={() => setActiveTab(activeTab === 'history' ? 'create' : 'history')}
            >
              <History className="w-3.5 h-3.5" />
              {activeTab === 'history' ? 'Create' : 'History'}
            </Button>
          </div>
        </div>
        <div className="container max-w-6xl mx-auto py-3 px-4">
          {activeTab === 'history' ? (
            <EnergyRequestHistory 
              profileId={profileId} 
              key={historyRefreshKey} 
              onEditRequest={handleEditRequest}
              onHistoryChange={() => setHistoryRefreshKey(prev => prev + 1)}
            />
          ) : (
            <div className="grid gap-3 lg:grid-cols-[1fr_320px]">
              {/* Left: Request Form */}
              <div className="space-y-3">
                {/* Conditional Form Based on Market Type */}
                {marketType === 'DAM' ? (
                  <>
                    {/* DAM: Next Day Load Schedule */}
                    <Card>
                      <CardHeader className="pb-2 pt-3 px-3">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <CalendarIcon className="w-4 h-4 text-primary" />
                            <CardTitle className="text-sm">Next Day Load Schedule</CardTitle>
                            {editingRequestId && (
                              <Badge variant="outline" className="text-[10px] border-primary/50 text-primary">
                                Editing
                              </Badge>
                            )}
                          </div>
                          <div className="flex items-center gap-2">
                            {/* MW/kW Toggle */}
                            <div className="flex items-center gap-1 bg-muted rounded-md p-0.5">
                              <button
                                onClick={() => setLoadUnit('MW')}
                                className={cn(
                                  "px-2 py-0.5 text-[10px] font-semibold rounded transition-colors",
                                  loadUnit === 'MW' ? "bg-primary text-primary-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
                                )}
                              >
                                MW
                              </button>
                              <button
                                onClick={() => setLoadUnit('kW')}
                                className={cn(
                                  "px-2 py-0.5 text-[10px] font-semibold rounded transition-colors",
                                  loadUnit === 'kW' ? "bg-primary text-primary-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
                                )}
                              >
                                kW
                              </button>
                            </div>
                          </div>
                        </div>
                      </CardHeader>
                      <CardContent className="space-y-2 px-3 pb-3">
                        {/* Single date + total display */}
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                            <CalendarIcon className="w-3 h-3" />
                            📅 {format(selectedDates[0], 'EEE, dd MMM yyyy')} (Tomorrow)
                            <Badge variant="secondary" className="text-[9px] ml-1">Forecast Prefilled</Badge>
                          </div>
                          <span className="text-xs text-muted-foreground">
                            Total: <span className="font-semibold text-foreground tabular-nums">{toDisplayUnit(currentDayTotalLoad).toFixed(loadUnit === 'kW' ? 0 : 2)} {unitLabel}</span>
                          </span>
                        </div>

                        {/* TOD Slots - horizontal strip */}
                        <TODSlotGrid
                          slots={todSlots}
                          onSlotsChange={(newSlots) => {
                            setDayTODValues(prev => new Map(prev).set(currentDateKey, newSlots));
                            if (formErrors.todSlots) {
                              setFormErrors(prev => ({ ...prev, todSlots: undefined }));
                            }
                          }}
                          loadUnit={loadUnit}
                          slotChangeHistory={slotChangeHistoryMap.get(currentDateKey)}
                          onSlotEdited={(slotIndex, fromMW, toMW) => {
                            const now = new Date().toISOString();
                            setSlotChangeHistoryMap(prev => {
                              const updated = new Map(prev);
                              const existing: SlotChangeHistory = updated.get(currentDateKey) || {};
                              if (!existing[slotIndex]) existing[slotIndex] = [];
                              existing[slotIndex].push({ timestamp: now, fromMW, toMW });
                              updated.set(currentDateKey, { ...existing });
                              return updated;
                            });
                          }}
                        />
                        {touched.todSlots && formErrors.todSlots && (
                          <p className="text-xs text-destructive flex items-center gap-1 mt-1">
                            <AlertCircle className="w-3 h-3" />
                            {formErrors.todSlots}
                          </p>
                        )}
                      </CardContent>
                    </Card>

                    {/* DAM: Priority & Remarks - inline */}
                    <Card>
                      <CardContent className="pt-3 pb-3 px-3">
                        <div className="grid grid-cols-2 gap-3">
                          <div className="space-y-1">
                            <Label className="text-xs">Priority</Label>
                            <Select value={priority} onValueChange={(v: 'low' | 'medium' | 'high') => setPriority(v)}>
                              <SelectTrigger className="h-8 text-sm"><SelectValue /></SelectTrigger>
                              <SelectContent>
                                <SelectItem value="low">Low</SelectItem>
                                <SelectItem value="medium">Medium</SelectItem>
                                <SelectItem value="high">High</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                          <div className="space-y-1">
                            <Label className="text-xs">Remarks</Label>
                            <Textarea
                              value={remarks}
                              onChange={(e) => setRemarks(e.target.value)}
                              placeholder="Instructions for trader..."
                              rows={1}
                              className="text-sm min-h-[32px] resize-none"
                            />
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  </>
                ) : (
                  <>
                    {/* RTM section - unchanged */}
                    <Card className="border-primary/30 bg-gradient-to-br from-primary/5 to-transparent">
                      <CardHeader className="pb-3">
                        <div className="flex items-center justify-between">
                          <CardTitle className="text-base flex items-center gap-2">
                            <Activity className="w-4 h-4 text-primary" />
                            Real-Time Market (RTM)
                          </CardTitle>
                          <Button variant="link" size="sm" className="text-xs text-primary p-0 h-auto">
                            View Market Rules <ExternalLink className="w-3 h-3 ml-1" />
                          </Button>
                        </div>
                        <CardDescription>
                          Spot market for immediate energy delivery within the current hour.
                        </CardDescription>
                      </CardHeader>
                    </Card>

                    <Card>
                      <CardHeader className="pb-3">
                        <CardTitle className="text-base flex items-center gap-2">
                          <CalendarIcon className="w-4 h-4 text-primary" />
                          Delivery Timing
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        <div className="grid gap-4 sm:grid-cols-2">
                          <div className="space-y-2">
                            <Label>Delivery Date</Label>
                            <Popover>
                              <PopoverTrigger asChild>
                                <Button variant="outline" className="w-full justify-start text-left font-normal">
                                  <CalendarIcon className="mr-2 h-4 w-4" />
                                  {isToday(rtmDeliveryDate) ? 'Today' : 'Tomorrow'}, {format(rtmDeliveryDate, "dd MMM yyyy")}
                                </Button>
                              </PopoverTrigger>
                              <PopoverContent className="w-auto p-0" align="start">
                                <Calendar
                                  mode="single"
                                  selected={rtmDeliveryDate}
                                  onSelect={(date) => date && setRtmDeliveryDate(date)}
                                  disabled={rtmDisabledDays}
                                  initialFocus
                                  className="pointer-events-auto"
                                />
                              </PopoverContent>
                            </Popover>
                          </div>
                          <div className="space-y-2">
                            <Label>30-Min Time Slot</Label>
                            <Select 
                              value={rtmTimeSlot} 
                              onValueChange={(val) => {
                                setRtmTimeSlot(val);
                                if (formErrors.rtmTimeSlot) setFormErrors(prev => ({ ...prev, rtmTimeSlot: undefined }));
                              }}
                            >
                              <SelectTrigger 
                                className={cn(touched.rtmTimeSlot && formErrors.rtmTimeSlot && "border-destructive")}
                                onBlur={() => handleFieldBlur('rtmTimeSlot')}
                              >
                                <SelectValue placeholder="Select time slot" />
                              </SelectTrigger>
                              <SelectContent className="max-h-60">
                                {timeSlots.map((slot) => (
                                  <SelectItem key={slot} value={slot}>{slot}</SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                            {touched.rtmTimeSlot && formErrors.rtmTimeSlot && (
                              <p className="text-sm text-destructive flex items-center gap-1">
                                <AlertCircle className="w-4 h-4" />
                                {formErrors.rtmTimeSlot}
                              </p>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center justify-between p-3 rounded-lg bg-destructive/10 border border-destructive/30">
                          <div className="flex items-center gap-2">
                            <AlertTriangle className="w-4 h-4 text-destructive" />
                            <span className="text-sm font-medium text-destructive">Market Gate Closure</span>
                          </div>
                          <Badge variant="outline" className="border-destructive/50 text-destructive font-mono">
                            Closes in {gateClosureMinutes.toString().padStart(2, '0')}:{gateClosureSeconds.toString().padStart(2, '0')}
                          </Badge>
                        </div>
                      </CardContent>
                    </Card>

                    <Card>
                      <CardHeader className="pb-3">
                        <CardTitle className="text-base flex items-center gap-2">
                          <TrendingUp className="w-4 h-4 text-primary" />
                          Load Requirement
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        <div className="grid gap-4 sm:grid-cols-2">
                          <div className="space-y-2">
                            <Label>Load (MW)</Label>
                            <div className="relative">
                              <Input
                                type="number"
                                step="0.01"
                                min="0"
                                value={rtmLoadMW || ''}
                                onChange={(e) => {
                                  setRtmLoadMW(parseFloat(e.target.value) || 0);
                                  if (formErrors.rtmLoadMW) setFormErrors(prev => ({ ...prev, rtmLoadMW: undefined }));
                                }}
                                onBlur={() => handleFieldBlur('rtmLoadMW')}
                                placeholder="0.00"
                                className={cn("pr-12", touched.rtmLoadMW && formErrors.rtmLoadMW && "border-destructive")}
                              />
                              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">MW</span>
                            </div>
                            {touched.rtmLoadMW && formErrors.rtmLoadMW && (
                              <p className="text-sm text-destructive flex items-center gap-1">
                                <AlertCircle className="w-4 h-4" />{formErrors.rtmLoadMW}
                              </p>
                            )}
                          </div>
                          <div className="space-y-2">
                            <Label>Calculated Energy</Label>
                            <div className="h-10 px-3 py-2 rounded-md border border-input bg-muted/50 flex items-center justify-between">
                              <span className="text-sm text-muted-foreground">Energy (MWh)</span>
                              <span className="font-medium">{rtmEnergyMWh.toFixed(2)} MWh</span>
                            </div>
                          </div>
                        </div>
                        {/* Live Market Price Widget */}
                        <div className="p-4 rounded-lg bg-gradient-to-br from-primary/10 to-primary/5 border border-primary/30">
                          <div className="flex items-center justify-between mb-2">
                            <span className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Live Market Price (IEX)</span>
                            <div className="flex items-center gap-1">
                              {isIEXConnected ? (
                                <><Wifi className="w-3 h-3 text-primary" /><span className="text-xs text-primary">Connected</span></>
                              ) : (
                                <><WifiOff className="w-3 h-3 text-muted-foreground" /><span className="text-xs text-muted-foreground">Offline</span></>
                              )}
                            </div>
                          </div>
                          <div className="flex items-center gap-3">
                            <span className="text-2xl font-bold text-foreground">₹{liveMarketPrice.toFixed(0)}</span>
                            <span className="text-sm text-muted-foreground">/MWh</span>
                            <Badge variant="outline" className={cn("ml-auto", priceChange >= 0 ? "border-primary/50 text-primary" : "border-destructive/50 text-destructive")}>
                              {priceChange >= 0 ? '↗' : '↘'} {Math.abs(priceChange).toFixed(1)}%
                            </Badge>
                          </div>
                          <div className="mt-3 flex items-end gap-0.5 h-6">
                            {(mcpHistory.length > 0 ? mcpHistory.slice(-12).map(m => m.price) : [40, 55, 45, 60, 50, 70, 65, 75, 68, 72, 78, 85]).map((price, i, arr) => {
                              const maxP = Math.max(...arr.map(p => typeof p === 'number' ? p : 0));
                              const minP = Math.min(...arr.map(p => typeof p === 'number' ? p : 0));
                              const range = maxP - minP || 1;
                              const height = ((typeof price === 'number' ? price : 0) - minP) / range * 100;
                              return <div key={i} className="flex-1 bg-primary/60 rounded-sm" style={{ height: `${Math.max(10, height)}%` }} />;
                            })}
                          </div>
                        </div>
                      </CardContent>
                    </Card>

                    <Card>
                      <CardHeader className="pb-3">
                        <CardTitle className="text-base">Bid Preferences</CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        <div className="grid gap-4 sm:grid-cols-2">
                          <div className="space-y-2">
                            <Label>Bid Priority</Label>
                            <Select value={priority} onValueChange={(v: 'low' | 'medium' | 'high') => setPriority(v)}>
                              <SelectTrigger><SelectValue /></SelectTrigger>
                              <SelectContent>
                                <SelectItem value="low">Low Priority</SelectItem>
                                <SelectItem value="medium">Medium Priority</SelectItem>
                                <SelectItem value="high">High Priority</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                          <div className="space-y-2">
                            <Label>Max Price (₹/MWh)</Label>
                            <div className="relative">
                              <Input type="number" step="10" min="0" value={rtmMaxPrice} onChange={(e) => setRtmMaxPrice(e.target.value)} placeholder="e.g. 5000" className="pr-16" />
                              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">₹/MWh</span>
                            </div>
                          </div>
                        </div>
                        <div className="space-y-2">
                          <Label>Remarks for Trader</Label>
                          <Textarea value={remarks} onChange={(e) => setRemarks(e.target.value)} placeholder="Any special instructions for the trader..." rows={3} />
                        </div>
                      </CardContent>
                    </Card>
                  </>
                )}
              </div>

              {/* Right: Request Summary Sidebar */}
              <div className="lg:sticky lg:top-[3.5rem] h-fit z-10">
                <Card className="border-primary/30 bg-gradient-to-br from-primary/5 to-transparent">
                  <CardHeader className="pb-2 pt-3 px-3">
                    <CardTitle className="text-base">Request Summary</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3 px-3 pb-3">
                    {/* Desk Status */}
                    <div className="flex items-center justify-between p-2 rounded-lg bg-background/50">
                      <span className="text-xs text-muted-foreground">Desk Status</span>
                      <Badge variant={deskStatus === 'active' ? 'default' : 'secondary'} className={cn("text-[10px]", deskStatus === 'active' ? 'bg-primary' : '')}>
                        {deskStatus === 'active' ? (<><CheckCircle2 className="w-3 h-3 mr-1" /> Active</>) : (<><AlertCircle className="w-3 h-3 mr-1" /> Inactive</>)}
                      </Badge>
                    </div>

                    {/* Summary Items */}
                    <div className="space-y-2 text-sm">
                      <div className="flex justify-between items-center">
                        <span className="text-muted-foreground text-xs">Market Type</span>
                        <Badge variant="outline" className="text-[10px]">{summaryValues.market}</Badge>
                      </div>
                      <div className="flex justify-between items-start">
                        <span className="text-muted-foreground text-xs">
                          {marketType === 'RTM' ? 'Delivery Slot' : 'Delivery Period'}
                        </span>
                        <span className="text-xs font-medium text-foreground text-right max-w-[160px]">
                          {summaryValues.deliveryPeriod}
                        </span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-muted-foreground text-xs">Duration</span>
                        <span className="text-xs font-medium text-foreground">{summaryValues.duration}</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-muted-foreground text-xs">Total Load</span>
                        <span className="text-xs font-semibold text-foreground tabular-nums">{summaryValues.totalLoad}</span>
                      </div>
                      
                      <div className="border-t border-border pt-2 mt-2">
                        <div className="flex justify-between items-center">
                          <span className="text-muted-foreground text-xs">Total Energy</span>
                          <span className="text-base font-bold text-foreground tabular-nums">{summaryValues.totalEnergy}</span>
                        </div>
                        <div className="flex justify-between items-center mt-1">
                          <span className="text-muted-foreground text-xs">Est. Cost</span>
                          <span className="text-sm font-semibold text-primary tabular-nums">
                            ₹{new Intl.NumberFormat('en-IN').format(summaryValues.estimatedCost)}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Action Buttons */}
                    <div className="space-y-2 pt-3">
                      <Button className="w-full gap-2" size="default" onClick={() => handleRequestSubmit(false)} disabled={isSubmitDisabled}>
                        <Send className="w-4 h-4" />
                        {editingRequestId ? 'Update & Send' : (marketType === 'RTM' ? 'Send RTM Request' : 'Send to Trader')}
                      </Button>
                      <Button variant="outline" className="w-full gap-2" size="sm" onClick={() => handleRequestSubmit(true)} disabled={isSubmitting}>
                        <Save className="w-3.5 h-3.5" />
                        Save Draft
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          )}
        </div>
      </main>

      {/* Confirmation Modal */}
      <EnergyRequestConfirmModal
        open={showConfirmModal}
        onOpenChange={setShowConfirmModal}
        onConfirm={handleConfirmedSubmit}
        marketType={marketType}
        summaryData={summaryValues}
        isSubmitting={isSubmitting}
      />
    </div>
  );
};

export default EnergyRequest;
