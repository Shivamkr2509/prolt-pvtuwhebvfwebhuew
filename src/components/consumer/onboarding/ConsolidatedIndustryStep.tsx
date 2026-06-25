import { useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { MonthYearCalendar } from "@/components/consumer/MonthYearCalendar";
import { BillExtractionOverlay, ExtractionStatus } from "@/components/consumer/BillExtractionOverlay";
import { ConnectionDetailsSkeleton } from "./FormFieldSkeleton";
import { 
  ArrowRight, ArrowLeft, Factory, MapPin, Zap, FileCheck, 
  CheckCircle2, XCircle, Loader2, Building2, Sparkles, User, Phone, Mail, CalendarIcon, Info, Navigation, ExternalLink, Upload
} from "lucide-react";
import { 
  SUPPLY_VOLTAGES, 
  IndustryFormData, createEmptyIndustryFormData,
  calculateProfileCompletion,
  AVAILABLE_STATES,
  OWNERSHIP_TYPES, PAN_ENTITY_TYPES, validatePANNumber,
  getDistrictsForState, getCitiesForState, getDiscomsForState
} from "@/lib/profileUtils";
import { supabase } from "@/integrations/supabase/client";
import { ExtractedBillData } from "./BillUploadCard";
import { format } from "date-fns";
import { cn } from "@/lib/utils";
import { AutocompleteInput } from "@/components/ui/autocomplete-input";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { toast } from "sonner";

interface ConsolidatedIndustryStepProps {
  industries: IndustryFormData[];
  profileData: {
    gst_number: string;
    gst_verified: boolean;
    gst_legal_name: string;
    gst_principal_address: string;
    pan_number: string;
    uses_open_access: boolean | null;
    oa_start_date: string;
    trader_company_name: string;
    trader_rm_name: string;
    trader_contact_phone: string;
    trader_contact_email: string;
  };
  onUpdateIndustries: (industries: IndustryFormData[]) => void;
  onUpdateProfile: (data: Partial<ConsolidatedIndustryStepProps['profileData']>) => void;
  onNext: () => void;
  onBack?: () => void;
  onProgressUpdate?: (newPercentage: number) => void;
}

// Enhanced GST validation with format breakdown
const validateGSTFormat = (gst: string): { valid: boolean; message: string } => {
  if (!gst) return { valid: true, message: '' };
  
  const gstUpper = gst.toUpperCase();
  
  // GST format: 2 digits (state) + 5 chars (PAN first 5) + 4 digits (PAN next 4) + 1 char (PAN last) + 1 char (entity) + Z + 1 checksum
  const gstRegex = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;
  
  if (gstUpper.length < 15) {
    return { valid: false, message: `GST number must be 15 characters (currently ${gstUpper.length})` };
  }
  
  if (!gstRegex.test(gstUpper)) {
    return { 
      valid: false, 
      message: 'Invalid GST format. Expected: 08ABCDE9999F1Z8 (State Code + PAN + Entity + Z + Checksum)' 
    };
  }
  
  // Validate state code (01-38)
  const stateCode = parseInt(gstUpper.substring(0, 2), 10);
  if (stateCode < 1 || stateCode > 38) {
    return { valid: false, message: 'Invalid state code (first 2 digits must be 01-38)' };
  }
  
  return { valid: true, message: '' };
};

const ConsolidatedIndustryStep = ({ 
  industries, 
  profileData,
  onUpdateIndustries,
  onUpdateProfile,
  onNext, 
  onBack,
  onProgressUpdate
}: ConsolidatedIndustryStepProps) => {
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isVerifyingGST, setIsVerifyingGST] = useState(false);
  const [autoFilledFields, setAutoFilledFields] = useState<Set<string>>(new Set());
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [extractionStatus, setExtractionStatus] = useState<ExtractionStatus>('idle');
  const [mapModalOpen, setMapModalOpen] = useState(false);
  const [tempLat, setTempLat] = useState('');
  const [tempLong, setTempLong] = useState('');
  const [isDraggingFile, setIsDraggingFile] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  const EXTRACTION_TIMEOUT = 30000; // 30 seconds

  // File processing helpers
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

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    
    const file = files[0];
    
    if (file.type !== 'application/pdf') {
      toast.error('Please upload a PDF file only');
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      toast.error('File size must be less than 10MB');
      return;
    }

    setExtractionStatus('extracting');
    abortControllerRef.current = new AbortController();

    try {
      const base64 = await fileToBase64(file);
      
      // Race between the API call and timeout
      const result = await Promise.race([
        supabase.functions.invoke('parse-utility-bill', {
          body: { pdf_base64: base64 }
        }),
        new Promise<never>((_, reject) => 
          setTimeout(() => reject(new Error('Extraction timeout')), EXTRACTION_TIMEOUT)
        )
      ]);

      // Check if aborted
      if (abortControllerRef.current?.signal.aborted) {
        return;
      }

      const { data, error } = result as { data: any; error: any };

      if (error) throw error;

      if (data.success && data.data) {
        handleBillDataExtracted(data.data);
        setExtractionStatus('idle');
        toast.success('Bill data extracted successfully!');
      } else {
        throw new Error(data.message || 'Failed to extract bill data');
      }
    } catch (error) {
      // Don't show error if cancelled
      if (abortControllerRef.current?.signal.aborted) {
        setExtractionStatus('idle');
        return;
      }
      console.error('Bill parsing error:', error);
      setExtractionStatus('error');
    } finally {
      // Reset file input so same file can be selected again
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleCancelExtraction = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    setExtractionStatus('idle');
    toast.info('Extraction cancelled');
  };

  const handleRetryExtraction = () => {
    setExtractionStatus('idle');
    fileInputRef.current?.click();
  };

  const handleDismissOverlay = () => {
    setExtractionStatus('idle');
  };

  // Drag and drop handlers for autofill button
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDraggingFile(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDraggingFile(false);
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDraggingFile(false);

    const files = e.dataTransfer.files;
    if (!files || files.length === 0) return;

    const file = files[0];

    if (file.type !== 'application/pdf') {
      toast.error('Please drop a PDF file only');
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      toast.error('File size must be less than 10MB');
      return;
    }

    // Process the file using existing logic
    setExtractionStatus('extracting');
    abortControllerRef.current = new AbortController();

    try {
      const base64 = await fileToBase64(file);

      const result = await Promise.race([
        supabase.functions.invoke('parse-utility-bill', {
          body: { pdf_base64: base64 }
        }),
        new Promise<never>((_, reject) =>
          setTimeout(() => reject(new Error('Extraction timeout')), EXTRACTION_TIMEOUT)
        )
      ]);

      if (abortControllerRef.current?.signal.aborted) {
        return;
      }

      const { data, error } = result as { data: any; error: any };

      if (error) throw error;

      if (data.success && data.data) {
        handleBillDataExtracted(data.data);
        setExtractionStatus('idle');
        toast.success('Bill data extracted successfully!');
      } else {
        throw new Error(data.message || 'Failed to extract bill data');
      }
    } catch (error) {
      if (abortControllerRef.current?.signal.aborted) {
        setExtractionStatus('idle');
        return;
      }
      console.error('Bill parsing error:', error);
      setExtractionStatus('error');
    }
  };

  const currentIndustry = industries[0] || createEmptyIndustryFormData();

  // Get state-specific data
  const stateDistricts = getDistrictsForState(currentIndustry.state);
  const stateCities = getCitiesForState(currentIndustry.state);
  const stateDISCOMs = getDiscomsForState(currentIndustry.state);

  const updateCurrentIndustry = (field: string, value: string | boolean) => {
    const updated = [...industries];
    updated[0] = { ...currentIndustry, [field]: value };
    
    // Clear dependent fields when state changes
    if (field === 'state') {
      updated[0] = { 
        ...updated[0], 
        discom: '', 
        district: '', 
        city_town: '' 
      };
    }
    
    onUpdateIndustries(updated);
    if (errors[field]) {
      setErrors({ ...errors, [field]: '' });
    }
    if (typeof value === 'string' && autoFilledFields.has(field)) {
      const newAutoFilled = new Set(autoFilledFields);
      newAutoFilled.delete(field);
      setAutoFilledFields(newAutoFilled);
    }
  };

  const handleBillDataExtracted = (data: ExtractedBillData) => {
    const updated = [...industries];
    const newAutoFilled = new Set<string>();
    
    // Auto-fill Factory Name from bill
    if (data.factory_name) {
      updated[0] = { ...updated[0], industry_name: data.factory_name };
      newAutoFilled.add('industry_name');
    }
    
    // Auto-fill Tariff Code from bill
    if (data.tariff_code) {
      updated[0] = { ...updated[0], tariff: data.tariff_code };
      newAutoFilled.add('tariff');
    }
    
    if (data.discom_name) {
      const allDiscoms = [...getDiscomsForState("Uttar Pradesh"), ...getDiscomsForState("Maharashtra")];
      const matchedDiscom = allDiscoms.find(d => 
        d.toLowerCase().includes(data.discom_name.toLowerCase()) ||
        data.discom_name.toLowerCase().includes(d.toLowerCase().split(' ')[0])
      );
      if (matchedDiscom) {
        updated[0] = { ...updated[0], discom: matchedDiscom };
        newAutoFilled.add('discom');
      }
    }
    
    if (data.voltage_level) {
      const matchedVoltage = SUPPLY_VOLTAGES.find(v => 
        data.voltage_level.includes(v.replace(' ', '')) ||
        v.includes(data.voltage_level)
      );
      if (matchedVoltage) {
        updated[0] = { ...updated[0], voltage_level: matchedVoltage };
        newAutoFilled.add('voltage_level');
      }
    }
    
    if (data.sanctioned_load) {
      updated[0] = { ...updated[0], sanctioned_load: data.sanctioned_load };
      newAutoFilled.add('sanctioned_load');
    }
    
    if (data.consumer_number) {
      updated[0] = { ...updated[0], consumer_number: data.consumer_number };
      newAutoFilled.add('consumer_number');
    }
    
    if (data.meter_number) {
      updated[0] = { ...updated[0], meter_number: data.meter_number };
      newAutoFilled.add('meter_number');
    }
    
    if (data.billing_address) {
      updated[0] = { ...updated[0], address: data.billing_address };
      newAutoFilled.add('address');
    }
    
    if (data.state) {
      // Match state from available states
      const matchedState = AVAILABLE_STATES.find(s => 
        s.toLowerCase().includes(data.state.toLowerCase())
      );
      if (matchedState) {
        updated[0] = { ...updated[0], state: matchedState };
        newAutoFilled.add('state');
      }
    }
    
    if (data.district) {
      const stateToCheck = updated[0].state || "Uttar Pradesh";
      const districts = getDistrictsForState(stateToCheck);
      const matchedDistrict = districts.find(d => 
        d.toLowerCase() === data.district.toLowerCase()
      );
      if (matchedDistrict) {
        updated[0] = { ...updated[0], district: matchedDistrict };
        newAutoFilled.add('district');
      }
    }
    
    if (data.pin_code) {
      updated[0] = { ...updated[0], pin_code: data.pin_code };
      newAutoFilled.add('pin_code');
    }
    
    onUpdateIndustries(updated);
    setAutoFilledFields(newAutoFilled);
    
    // Calculate and report new completion percentage after OCR auto-fill
    if (onProgressUpdate) {
      const newCompletion = calculateProfileCompletion(profileData as any, updated);
      onProgressUpdate(newCompletion);
    }
  };

  const verifyGST = async () => {
    const validation = validateGSTFormat(profileData.gst_number);
    if (!validation.valid) {
      setErrors({ ...errors, gst_number: validation.message });
      return;
    }

    setIsVerifyingGST(true);

    try {
      const { data: result, error } = await supabase.functions.invoke('verify-gst', {
        body: { gst_number: profileData.gst_number }
      });

      if (error) throw error;

      if (result.success) {
        onUpdateProfile({
          gst_verified: true,
          gst_legal_name: result.legal_name,
          gst_principal_address: result.principal_address
        });
      } else {
        setErrors({ ...errors, gst_number: result.message || 'GST verification failed' });
      }
    } catch (error) {
      console.error('GST verification error:', error);
      setErrors({ ...errors, gst_number: 'Unable to verify GST' });
    } finally {
      setIsVerifyingGST(false);
    }
  };

  const handleOAChoice = (value: string) => {
    const usesOA = value === 'yes';
    onUpdateProfile({ 
      uses_open_access: usesOA,
      oa_start_date: usesOA ? profileData.oa_start_date : '',
      trader_company_name: usesOA ? profileData.trader_company_name : '',
      trader_rm_name: usesOA ? profileData.trader_rm_name : '',
      trader_contact_phone: usesOA ? profileData.trader_contact_phone : '',
      trader_contact_email: usesOA ? profileData.trader_contact_email : '',
    });
    if (errors.oa) setErrors({ ...errors, oa: '' });
  };

  const handleDateSelect = (date: Date | undefined) => {
    if (date) {
      onUpdateProfile({ oa_start_date: format(date, 'yyyy-MM-dd') });
      setCalendarOpen(false);
      if (errors.oa_start_date) setErrors({ ...errors, oa_start_date: '' });
    }
  };

  const handleMapConfirm = () => {
    updateCurrentIndustry('latitude', tempLat);
    updateCurrentIndustry('longitude', tempLong);
    setMapModalOpen(false);
  };

  const openMapModal = () => {
    setTempLat(currentIndustry.latitude || '');
    setTempLong(currentIndustry.longitude || '');
    setMapModalOpen(true);
  };

  const validate = (): boolean => {
    const newErrors: Record<string, string> = {};

    // Connection Details - Mandatory fields
    if (!currentIndustry.industry_name?.trim()) {
      newErrors.industry_name = "Factory name is required";
    }
    if (!currentIndustry.address?.trim()) {
      newErrors.address = "Address is required";
    }
    if (!currentIndustry.state) {
      newErrors.state = "State is required";
    }
    if (!currentIndustry.discom) {
      newErrors.discom = "DISCOM is required";
    }
    if (!currentIndustry.city_town?.trim()) {
      newErrors.city_town = "City/Town is required";
    }
    if (!currentIndustry.district?.trim()) {
      newErrors.district = "District is required";
    }
    if (!currentIndustry.voltage_level) {
      newErrors.voltage_level = "Supply voltage is required";
    }
    if (!currentIndustry.tariff?.trim()) {
      newErrors.tariff = "Tariff is required";
    }
    if (!currentIndustry.sanctioned_load?.trim()) {
      newErrors.sanctioned_load = "Sanctioned load is required";
    }
    if (!currentIndustry.consumer_number?.trim()) {
      newErrors.consumer_number = "Account No. is required";
    }
    if (!currentIndustry.meter_number?.trim()) {
      newErrors.meter_number = "Meter No. is required";
    }

    // Factory Contact - Mandatory fields
    if (!currentIndustry.contact_name?.trim()) {
      newErrors.contact_name = "Contact person name is required";
    }
    if (!currentIndustry.contact_phone?.trim()) {
      newErrors.contact_phone = "Phone number is required";
    }

    // GST validation - MANDATORY
    if (!profileData.gst_number?.trim()) {
      newErrors.gst_number = "GST number is required";
    } else {
      const gstValidation = validateGSTFormat(profileData.gst_number);
      if (!gstValidation.valid) {
        newErrors.gst_number = gstValidation.message;
      }
    }

    // PAN validation - MANDATORY
    if (!profileData.pan_number?.trim()) {
      newErrors.pan_number = "PAN number is required";
    } else {
      const panValidation = validatePANNumber(profileData.pan_number);
      if (!panValidation.valid) {
        newErrors.pan_number = panValidation.message;
      }
    }

    // OA Status
    if (profileData.uses_open_access === null) {
      newErrors.oa = "Please select whether you use Open Access";
    }
    if (profileData.uses_open_access && !profileData.oa_start_date) {
      newErrors.oa_start_date = "Please select when you started using OA";
    }

    // Billing Address - Mandatory if different
    if (!currentIndustry.billing_address_same) {
      if (!currentIndustry.billing_city_town?.trim()) {
        newErrors.billing_city_town = "Billing city/town is required";
      }
      if (!currentIndustry.billing_district?.trim()) {
        newErrors.billing_district = "Billing district is required";
      }
      if (!currentIndustry.billing_state?.trim()) {
        newErrors.billing_state = "Billing state is required";
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleNext = () => {
    if (validate()) {
      onNext();
    }
  };

  const renderAutoFilledBadge = (field: string) => {
    if (autoFilledFields.has(field)) {
      return (
        <Badge variant="secondary" className="ml-2 text-xs gap-1">
          <Sparkles className="w-3 h-3" />
          Auto-filled
        </Badge>
      );
    }
    return null;
  };

  const RequiredStar = () => <span className="text-destructive">*</span>;

  // Get combined coordinates string
  const coordinatesValue = currentIndustry.latitude && currentIndustry.longitude 
    ? `${currentIndustry.latitude}, ${currentIndustry.longitude}` 
    : '';

  const handleCoordinatesChange = (value: string) => {
    const parts = value.split(',').map(s => s.trim());
    if (parts.length === 2 && parts[0] && parts[1]) {
      updateCurrentIndustry('latitude', parts[0]);
      updateCurrentIndustry('longitude', parts[1]);
    } else if (value === '') {
      updateCurrentIndustry('latitude', '');
      updateCurrentIndustry('longitude', '');
    }
  };

  // Show skeleton when extracting
  const isExtracting = extractionStatus === 'extracting';

  return (
    <div className="space-y-4">
      {/* Two Column Layout: Connection Details (Left ~58%) + Factory Contact (Right ~42%) */}
      <div className="grid grid-cols-1 lg:grid-cols-[1.4fr_1fr] gap-4">
        {/* LEFT COLUMN: Connection Details */}
        <Card className={cn(isExtracting && "opacity-60 pointer-events-none")}>
          <CardHeader className="pb-4">
            <CardTitle className="flex items-center gap-2 text-base">
              <Factory className="w-4 h-4" />
              Basic Information
            </CardTitle>
            <CardDescription className="text-xs">
              {isExtracting ? "Extracting bill data..." : "Enter your factory/connection details"}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Show skeleton during extraction */}
            {isExtracting ? (
              <ConnectionDetailsSkeleton />
            ) : (
              <>
                {/* Hidden file input for direct upload */}
                <input
                  type="file"
                  ref={fileInputRef}
                  accept="application/pdf"
                  onChange={handleFileSelect}
                  className="hidden"
                />
            
            {/* State, DISCOM and Autofill Button - First Row */}
            <div className="grid grid-cols-[1fr_1fr_auto] gap-3 items-end">
              <div className="space-y-1.5">
                <Label htmlFor="state" className="text-sm">
                  State <RequiredStar />
                  {renderAutoFilledBadge('state')}
                </Label>
                <Select 
                  value={currentIndustry.state} 
                  onValueChange={(value) => updateCurrentIndustry('state', value)}
                >
                  <SelectTrigger className={cn("h-9", errors.state && "border-destructive")}>
                    <SelectValue placeholder="Select state" />
                  </SelectTrigger>
                  <SelectContent>
                    {AVAILABLE_STATES.map((state) => (
                      <SelectItem key={state} value={state}>{state}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {errors.state && <p className="text-xs text-destructive">{errors.state}</p>}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="discom" className="text-sm">
                  DISCOM <RequiredStar />
                  {renderAutoFilledBadge('discom')}
                </Label>
                <Select 
                  value={currentIndustry.discom} 
                  onValueChange={(value) => updateCurrentIndustry('discom', value)}
                  disabled={!currentIndustry.state}
                >
                  <SelectTrigger className={cn("h-9", errors.discom && "border-destructive")}>
                    <SelectValue placeholder={currentIndustry.state ? "Select DISCOM" : "Select state first"} />
                  </SelectTrigger>
                  <SelectContent>
                    {stateDISCOMs.map((discom) => (
                      <SelectItem key={discom} value={discom}>{discom}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {errors.discom && <p className="text-xs text-destructive">{errors.discom}</p>}
              </div>
              {/* Autofill Button - Click or Drag & Drop */}
              <div
                onDragOver={handleDragOver}
                onDragEnter={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                className={cn(
                  "transition-all duration-200 rounded-md",
                  isDraggingFile && "ring-2 ring-secondary ring-offset-2 ring-offset-background"
                )}
              >
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isExtracting}
                  className={cn(
                    "gap-2 text-xs h-9 whitespace-nowrap transition-all duration-200",
                    isDraggingFile && "border-secondary bg-secondary/10 border-dashed border-2"
                  )}
                >
                  <Upload className={cn("w-3 h-3", isDraggingFile && "animate-bounce")} />
                  {isDraggingFile ? "Drop PDF Here" : "Autofill with DISCOM Bill"}
                </Button>
              </div>
            </div>

            {/* Factory Name and Ownership Type */}
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="industry_name" className="text-sm">
                  Factory Name <RequiredStar />
                  {renderAutoFilledBadge('industry_name')}
                </Label>
                <Input
                  id="industry_name"
                  placeholder="e.g., ABC Manufacturing"
                  value={currentIndustry.industry_name || ''}
                  onChange={(e) => updateCurrentIndustry('industry_name', e.target.value)}
                  className={cn("h-9", errors.industry_name && "border-destructive")}
                />
                {errors.industry_name && <p className="text-xs text-destructive">{errors.industry_name}</p>}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="ownership_type" className="text-sm">Ownership Type</Label>
                <Select 
                  value={currentIndustry.ownership_type || 'Private'} 
                  onValueChange={(value) => updateCurrentIndustry('ownership_type', value)}
                >
                  <SelectTrigger className="h-9">
                    <SelectValue placeholder="Select" />
                  </SelectTrigger>
                  <SelectContent>
                    {OWNERSHIP_TYPES.map((type) => (
                      <SelectItem key={type} value={type}>{type}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Address Line 1 */}
            <div className="space-y-1.5">
              <Label htmlFor="address" className="text-sm flex items-center gap-1">
                <MapPin className="w-3 h-3" />
                Address Line 1 <RequiredStar />
                {renderAutoFilledBadge('address')}
              </Label>
              <Input
                id="address"
                placeholder="Street address, area, landmark"
                value={currentIndustry.address || ''}
                onChange={(e) => updateCurrentIndustry('address', e.target.value)}
                className={cn("h-9", errors.address && "border-destructive")}
              />
              {errors.address && <p className="text-xs text-destructive">{errors.address}</p>}
            </div>

            {/* Address Line 2 */}
            <div className="space-y-1.5">
              <Label htmlFor="address_line_2" className="text-sm">Address Line 2</Label>
              <Input
                id="address_line_2"
                placeholder="Additional address details (optional)"
                value={currentIndustry.address_line_2 || ''}
                onChange={(e) => updateCurrentIndustry('address_line_2', e.target.value)}
                className="h-9"
              />
            </div>

            {/* City, District, PIN */}
            <div className="grid grid-cols-3 gap-2">
              <div className="space-y-1.5">
                <Label htmlFor="city_town" className="text-sm">
                  City/Town <RequiredStar />
                </Label>
                <AutocompleteInput
                  value={currentIndustry.city_town || ''}
                  onValueChange={(value) => updateCurrentIndustry('city_town', value)}
                  options={stateCities}
                  placeholder="Search..."
                  emptyMessage="No city found"
                  error={!!errors.city_town}
                />
                {errors.city_town && <p className="text-xs text-destructive">{errors.city_town}</p>}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="district" className="text-sm">
                  District <RequiredStar />
                  {renderAutoFilledBadge('district')}
                </Label>
                <AutocompleteInput
                  value={currentIndustry.district || ''}
                  onValueChange={(value) => updateCurrentIndustry('district', value)}
                  options={stateDistricts}
                  placeholder="Search..."
                  emptyMessage="No district found"
                  error={!!errors.district}
                />
                {errors.district && <p className="text-xs text-destructive">{errors.district}</p>}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="pin_code" className="text-sm">
                  PIN Code {renderAutoFilledBadge('pin_code')}
                </Label>
                <Input
                  id="pin_code"
                  placeholder="6-digit"
                  value={currentIndustry.pin_code || ''}
                  onChange={(e) => {
                    const value = e.target.value.replace(/\D/g, '').slice(0, 6);
                    updateCurrentIndustry('pin_code', value);
                  }}
                  className="h-9"
                />
              </div>
            </div>

            {/* Billing Address - immediately after City/District/PIN */}
            <div className="space-y-3 pt-3 border-t border-border/30">
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="billing_address_same"
                  checked={currentIndustry.billing_address_same}
                  onCheckedChange={(checked) => updateCurrentIndustry('billing_address_same', Boolean(checked))}
                />
                <Label htmlFor="billing_address_same" className="cursor-pointer text-sm">
                  Billing address is same as factory address
                </Label>
              </div>

              {!currentIndustry.billing_address_same && (
                <div className="space-y-3 animate-in fade-in slide-in-from-top-2 duration-200 pl-6 border-l-2 border-border/50">
                  <div className="space-y-1.5">
                    <Label htmlFor="billing_address_line_1" className="text-sm">Billing Address</Label>
                    <Input
                      id="billing_address_line_1"
                      placeholder="Street address"
                      value={currentIndustry.billing_address_line_1 || ''}
                      onChange={(e) => updateCurrentIndustry('billing_address_line_1', e.target.value)}
                      className="h-9"
                    />
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <div className="space-y-1.5">
                      <Label className="text-sm">City <RequiredStar /></Label>
                      <AutocompleteInput
                        value={currentIndustry.billing_city_town || ''}
                        onValueChange={(value) => updateCurrentIndustry('billing_city_town', value)}
                        options={stateCities}
                        placeholder="City..."
                        emptyMessage="No city"
                        error={!!errors.billing_city_town}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-sm">District <RequiredStar /></Label>
                      <AutocompleteInput
                        value={currentIndustry.billing_district || ''}
                        onValueChange={(value) => updateCurrentIndustry('billing_district', value)}
                        options={stateDistricts}
                        placeholder="District..."
                        emptyMessage="No district"
                        error={!!errors.billing_district}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-sm">PIN Code</Label>
                      <Input
                        id="billing_pin_code"
                        placeholder="6-digit"
                        value={currentIndustry.billing_pin_code || ''}
                        onChange={(e) => {
                          const value = e.target.value.replace(/\D/g, '').slice(0, 6);
                          updateCurrentIndustry('billing_pin_code', value);
                        }}
                        className="h-9"
                      />
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-sm">State <RequiredStar /></Label>
                    <Select 
                      value={currentIndustry.billing_state || ''} 
                      onValueChange={(value) => updateCurrentIndustry('billing_state', value)}
                    >
                      <SelectTrigger className={cn("h-9", errors.billing_state && "border-destructive")}>
                        <SelectValue placeholder="Select State" />
                      </SelectTrigger>
                      <SelectContent>
                        {AVAILABLE_STATES.map((state) => (
                          <SelectItem key={state} value={state}>{state}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {errors.billing_state && <p className="text-xs text-destructive">{errors.billing_state}</p>}
                  </div>
                </div>
              )}
            </div>

            {/* Supply Voltage, Tariff, Sanctioned Load */}
            <div className="grid grid-cols-3 gap-2">
              <div className="space-y-1.5">
                <Label htmlFor="voltage_level" className="text-sm">
                  Supply Voltage <RequiredStar />
                  {renderAutoFilledBadge('voltage_level')}
                </Label>
                <Select 
                  value={currentIndustry.voltage_level || ''} 
                  onValueChange={(value) => updateCurrentIndustry('voltage_level', value)}
                >
                  <SelectTrigger className={cn("h-9", errors.voltage_level && "border-destructive")}>
                    <SelectValue placeholder="Select" />
                  </SelectTrigger>
                  <SelectContent>
                    {SUPPLY_VOLTAGES.map((level) => (
                      <SelectItem key={level} value={level}>{level}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {errors.voltage_level && <p className="text-xs text-destructive">{errors.voltage_level}</p>}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="tariff" className="text-sm">
                  Tariff <RequiredStar />
                  {renderAutoFilledBadge('tariff')}
                </Label>
                <Input
                  id="tariff"
                  placeholder="e.g., HT-1A"
                  value={currentIndustry.tariff || ''}
                  onChange={(e) => updateCurrentIndustry('tariff', e.target.value)}
                  className={cn("h-9", errors.tariff && "border-destructive")}
                />
                {errors.tariff && <p className="text-xs text-destructive">{errors.tariff}</p>}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="sanctioned_load" className="text-sm">
                  Load (kVA) <RequiredStar />
                  {renderAutoFilledBadge('sanctioned_load')}
                </Label>
                <Input
                  id="sanctioned_load"
                  placeholder="e.g., 500"
                  value={currentIndustry.sanctioned_load || ''}
                  onChange={(e) => updateCurrentIndustry('sanctioned_load', e.target.value)}
                  className={cn("h-9", errors.sanctioned_load && "border-destructive")}
                />
                {errors.sanctioned_load && <p className="text-xs text-destructive">{errors.sanctioned_load}</p>}
              </div>
            </div>

            {/* Account No., Meter No. */}
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="consumer_number" className="text-sm">
                  Account No. <RequiredStar />
                  {renderAutoFilledBadge('consumer_number')}
                </Label>
                <Input
                  id="consumer_number"
                  placeholder="From bill"
                  value={currentIndustry.consumer_number || ''}
                  onChange={(e) => updateCurrentIndustry('consumer_number', e.target.value)}
                  className={cn("h-9", errors.consumer_number && "border-destructive")}
                />
                {errors.consumer_number && <p className="text-xs text-destructive">{errors.consumer_number}</p>}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="meter_number" className="text-sm">
                  Meter No. <RequiredStar />
                  {renderAutoFilledBadge('meter_number')}
                </Label>
                <Input
                  id="meter_number"
                  placeholder="From bill"
                  value={currentIndustry.meter_number || ''}
                  onChange={(e) => updateCurrentIndustry('meter_number', e.target.value)}
                  className={cn("h-9", errors.meter_number && "border-destructive")}
                />
                {errors.meter_number && <p className="text-xs text-destructive">{errors.meter_number}</p>}
              </div>
            </div>

            {/* Coordinates - Single field with Map button */}
            <div className="grid grid-cols-3 gap-2">
              <div className="col-span-2 space-y-1.5">
                <Label htmlFor="coordinates" className="text-sm flex items-center gap-1">
                  <Navigation className="w-3 h-3" />
                  Coordinates (Optional)
                </Label>
                <Input
                  id="coordinates"
                  placeholder="e.g., 26.8467, 80.9462"
                  value={coordinatesValue}
                  onChange={(e) => handleCoordinatesChange(e.target.value)}
                  className="h-9"
                />
              </div>
              <div className="flex items-end">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-9 w-full gap-1 text-xs"
                  onClick={openMapModal}
                >
                  <MapPin className="w-3 h-3" />
                  Map
                </Button>
              </div>
            </div>

            {/* GST & PAN moved up - removed OA section from here */}

            {/* GST & PAN - At the end of Connection Details */}
            <div className="pt-4 border-t border-border/30 space-y-4">
              {/* GST Verification */}
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <FileCheck className="w-4 h-4" />
                  <Label className="font-medium text-sm">GST Number <RequiredStar /></Label>
                  <TooltipProvider>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Info className="w-3 h-3 text-muted-foreground cursor-help" />
                      </TooltipTrigger>
                      <TooltipContent className="max-w-xs">
                        <p className="text-xs">Format: 08ABCDE9999F1Z8</p>
                      </TooltipContent>
                    </Tooltip>
                  </TooltipProvider>
                </div>
                <div className="flex gap-2">
                  <Input
                    placeholder="GST Number (15 characters)"
                    value={profileData.gst_number}
                    onChange={(e) => {
                      const value = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 15);
                      onUpdateProfile({ 
                        gst_number: value,
                        gst_verified: false,
                        gst_legal_name: '',
                        gst_principal_address: ''
                      });
                      if (errors.gst_number) setErrors({ ...errors, gst_number: '' });
                    }}
                    className={cn(
                      "font-mono uppercase h-9",
                      errors.gst_number && "border-destructive",
                      profileData.gst_verified && "border-primary"
                    )}
                    maxLength={15}
                  />
                  <Button
                    onClick={verifyGST}
                    disabled={isVerifyingGST || !profileData.gst_number || profileData.gst_verified}
                    variant={profileData.gst_verified ? "secondary" : "default"}
                    size="sm"
                    className="h-9"
                  >
                    {isVerifyingGST ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : profileData.gst_verified ? (
                      <CheckCircle2 className="w-4 h-4 text-primary" />
                    ) : (
                      "Verify"
                    )}
                  </Button>
                </div>
                {errors.gst_number && (
                  <p className="text-xs text-destructive flex items-center gap-1">
                    <XCircle className="w-3 h-3" />
                    {errors.gst_number}
                  </p>
                )}
                {profileData.gst_verified && (
                  <div className="p-2 rounded-lg bg-primary/10 border border-primary/30">
                    <div className="flex items-center gap-2 text-primary mb-0.5">
                      <CheckCircle2 className="w-3 h-3" />
                      <span className="font-medium text-xs">GST Verified</span>
                    </div>
                    <p className="text-sm font-medium">{profileData.gst_legal_name}</p>
                    <p className="text-xs text-muted-foreground">{profileData.gst_principal_address}</p>
                  </div>
                )}
              </div>

              {/* PAN Number */}
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="pan_number" className="text-sm flex items-center gap-1">
                    PAN Number <RequiredStar />
                    <TooltipProvider>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Info className="w-3 h-3 text-muted-foreground cursor-help" />
                        </TooltipTrigger>
                        <TooltipContent className="max-w-xs">
                          <p className="text-xs">Format: AAAAA9999A</p>
                        </TooltipContent>
                      </Tooltip>
                    </TooltipProvider>
                  </Label>
                  <Input
                    id="pan_number"
                    placeholder="e.g., ABCCS1234K"
                    value={profileData.pan_number || ''}
                    onChange={(e) => {
                      const value = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 10);
                      onUpdateProfile({ pan_number: value });
                      if (errors.pan_number) setErrors({ ...errors, pan_number: '' });
                    }}
                    className={cn("h-9 font-mono", errors.pan_number && "border-destructive")}
                    maxLength={10}
                  />
                  {errors.pan_number && <p className="text-xs text-destructive">{errors.pan_number}</p>}
                </div>
                <div className="flex items-end pb-1">
                  {profileData.pan_number && profileData.pan_number.length >= 4 && (
                    <Badge variant="outline" className="text-xs text-muted-foreground">
                      {PAN_ENTITY_TYPES[profileData.pan_number.charAt(3) as keyof typeof PAN_ENTITY_TYPES] || 'Unknown entity'}
                    </Badge>
                  )}
                </div>
              </div>
            </div>
              </>
            )}
          </CardContent>
        </Card>

        {/* RIGHT COLUMN: Factory Contact Details + Trader Info (if OA) */}
        <div className="space-y-4">
          <Card>
            <CardHeader className="pb-4">
              <CardTitle className="flex items-center gap-2 text-base">
                <User className="w-4 h-4" />
                Factory Contact Details
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="contact_name" className="text-sm">Contact Person Name <RequiredStar /></Label>
                <Input
                  id="contact_name"
                  placeholder="Full name"
                  value={currentIndustry.contact_name || ''}
                  onChange={(e) => updateCurrentIndustry('contact_name', e.target.value)}
                  className={cn("h-9", errors.contact_name && "border-destructive")}
                />
                {errors.contact_name && <p className="text-xs text-destructive">{errors.contact_name}</p>}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="contact_email" className="text-sm flex items-center gap-1">
                    <Mail className="w-3 h-3" />
                    Email
                  </Label>
                  <Input
                    id="contact_email"
                    type="email"
                    placeholder="contact@example.com"
                    value={currentIndustry.contact_email || ''}
                    onChange={(e) => updateCurrentIndustry('contact_email', e.target.value)}
                    className="h-9"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="contact_phone" className="text-sm flex items-center gap-1">
                    <Phone className="w-3 h-3" />
                    Phone <RequiredStar />
                  </Label>
                  <Input
                    id="contact_phone"
                    placeholder="10-digit mobile"
                    value={currentIndustry.contact_phone || ''}
                    onChange={(e) => {
                      const value = e.target.value.replace(/\D/g, '').slice(0, 10);
                      updateCurrentIndustry('contact_phone', value);
                    }}
                    className={cn("h-9", errors.contact_phone && "border-destructive")}
                    maxLength={10}
                  />
                  {errors.contact_phone && <p className="text-xs text-destructive">{errors.contact_phone}</p>}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="contact_alternate_phone" className="text-sm">Alternate Phone</Label>
                  <Input
                    id="contact_alternate_phone"
                    placeholder="Optional"
                    value={currentIndustry.contact_alternate_phone || ''}
                    onChange={(e) => {
                      const value = e.target.value.replace(/\D/g, '').slice(0, 10);
                      updateCurrentIndustry('contact_alternate_phone', value);
                    }}
                    className="h-9"
                    maxLength={10}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="contact_whatsapp" className="text-sm">WhatsApp</Label>
                  <Input
                    id="contact_whatsapp"
                    placeholder="Optional"
                    value={currentIndustry.contact_whatsapp || ''}
                    onChange={(e) => {
                      const value = e.target.value.replace(/\D/g, '').slice(0, 10);
                      updateCurrentIndustry('contact_whatsapp', value);
                    }}
                    className="h-9"
                    maxLength={10}
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Open Access Status Card */}
          <Card>
            <CardHeader className="pb-4">
              <CardTitle className="flex items-center gap-2 text-base">
                <Zap className="w-4 h-4" />
                Open Access (OA) Status
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <Label className="text-sm">Do you currently use Open Access? <RequiredStar /></Label>
              <RadioGroup
                value={profileData.uses_open_access === null ? '' : profileData.uses_open_access ? 'yes' : 'no'}
                onValueChange={handleOAChoice}
                className="space-y-2"
              >
                <div className={cn(
                  "flex items-center space-x-3 p-3 rounded-lg border transition-colors cursor-pointer",
                  profileData.uses_open_access === true ? 'bg-primary/5 border-primary' : 'bg-background'
                )}>
                  <RadioGroupItem value="yes" id="oa-yes" />
                  <Label htmlFor="oa-yes" className="flex-1 cursor-pointer">
                    <div className="font-medium text-sm">Yes, I use Open Access</div>
                    <p className="text-xs text-muted-foreground">I have an existing OA arrangement</p>
                  </Label>
                </div>
                <div className={cn(
                  "flex items-center space-x-3 p-3 rounded-lg border transition-colors cursor-pointer",
                  profileData.uses_open_access === false ? 'bg-primary/5 border-primary' : 'bg-background'
                )}>
                  <RadioGroupItem value="no" id="oa-no" />
                  <Label htmlFor="oa-no" className="flex-1 cursor-pointer">
                    <div className="font-medium text-sm">No, I don't use Open Access</div>
                    <p className="text-xs text-muted-foreground">I'm interested in exploring OA options</p>
                  </Label>
                </div>
              </RadioGroup>
              {errors.oa && <p className="text-xs text-destructive">{errors.oa}</p>}

              {/* OA Start Date - Show if Yes */}
              {profileData.uses_open_access === true && (
                <div className="pt-3 border-t animate-in fade-in slide-in-from-top-2 duration-200">
                  <Label className="text-sm">Since when are you using OA? <RequiredStar /></Label>
                  <Popover open={calendarOpen} onOpenChange={setCalendarOpen}>
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        className={cn(
                          "w-full justify-start text-left font-normal h-9 mt-1.5",
                          !profileData.oa_start_date && "text-muted-foreground",
                          errors.oa_start_date && "border-destructive"
                        )}
                      >
                        <CalendarIcon className="mr-2 h-4 w-4" />
                        {profileData.oa_start_date ? format(new Date(profileData.oa_start_date), "PPP") : "Select date"}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0 pointer-events-auto" align="start">
                      <MonthYearCalendar
                        selected={profileData.oa_start_date ? new Date(profileData.oa_start_date) : undefined}
                        onSelect={handleDateSelect}
                        disabled={(date) => date > new Date()}
                        fromYear={2015}
                        toYear={new Date().getFullYear()}
                      />
                    </PopoverContent>
                  </Popover>
                  {errors.oa_start_date && <p className="text-xs text-destructive mt-1">{errors.oa_start_date}</p>}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Trader Information - Show only if OA = Yes */}
          {profileData.uses_open_access === true && (
            <Card className="animate-in fade-in slide-in-from-top-2 duration-200">
              <CardHeader className="pb-4">
                <CardTitle className="flex items-center gap-2 text-base">
                  <Building2 className="w-4 h-4" />
                  Trader Information
                </CardTitle>
                <CardDescription className="text-xs">
                  Details of your current OA trader/aggregator
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label htmlFor="trader_company_name" className="text-sm">Trader Company</Label>
                    <Input
                      id="trader_company_name"
                      placeholder="Company name"
                      value={profileData.trader_company_name}
                      onChange={(e) => onUpdateProfile({ trader_company_name: e.target.value })}
                      className="h-9"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="trader_rm_name" className="text-sm">RM Name</Label>
                    <Input
                      id="trader_rm_name"
                      placeholder="Relationship Manager"
                      value={profileData.trader_rm_name}
                      onChange={(e) => onUpdateProfile({ trader_rm_name: e.target.value })}
                      className="h-9"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label htmlFor="trader_contact_phone" className="text-sm flex items-center gap-1">
                      <Phone className="w-3 h-3" />
                      Phone
                    </Label>
                    <Input
                      id="trader_contact_phone"
                      placeholder="Phone number"
                      value={profileData.trader_contact_phone}
                      onChange={(e) => onUpdateProfile({ trader_contact_phone: e.target.value })}
                      className="h-9"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="trader_contact_email" className="text-sm flex items-center gap-1">
                      <Mail className="w-3 h-3" />
                      Email
                    </Label>
                    <Input
                      id="trader_contact_email"
                      type="email"
                      placeholder="Email address"
                      value={profileData.trader_contact_email}
                      onChange={(e) => onUpdateProfile({ trader_contact_email: e.target.value })}
                      className="h-9"
                    />
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>

      {/* Actions */}
      <div className="flex flex-col sm:flex-row gap-3 pt-2">
        {onBack && (
          <Button variant="ghost" onClick={onBack} className="sm:w-auto">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back
          </Button>
        )}
        <div className="flex-1" />
        <Button onClick={handleNext} className="gap-2">
          Continue to Bill Management
          <ArrowRight className="w-4 h-4" />
        </Button>
      </div>

      {/* Map Location Picker Modal */}
      <Dialog open={mapModalOpen} onOpenChange={setMapModalOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <MapPin className="w-5 h-5" />
              Select Location
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">
              Find your factory location on Google Maps, then copy the coordinates here.
            </p>
            
            {/* Map Placeholder with link */}
            <div className="aspect-video bg-muted rounded-lg border flex items-center justify-center">
              <div className="text-center p-6">
                <MapPin className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
                <Button variant="outline" asChild className="gap-2">
                  <a 
                    href={`https://www.google.com/maps/search/${encodeURIComponent(currentIndustry.address || currentIndustry.city_town || 'India')}`} 
                    target="_blank" 
                    rel="noopener noreferrer"
                  >
                    <ExternalLink className="w-4 h-4" />
                    Open Google Maps
                  </a>
                </Button>
                <p className="text-xs text-muted-foreground mt-2">
                  Right-click on your location → "What's here?" to get coordinates
                </p>
              </div>
            </div>
            
            {/* Manual coordinate entry */}
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-sm">Latitude</Label>
                <Input 
                  value={tempLat}
                  onChange={(e) => setTempLat(e.target.value)}
                  placeholder="e.g., 26.8467"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-sm">Longitude</Label>
                <Input 
                  value={tempLong}
                  onChange={(e) => setTempLong(e.target.value)}
                  placeholder="e.g., 80.9462"
                />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setMapModalOpen(false)}>Cancel</Button>
            <Button onClick={handleMapConfirm}>
              Confirm Location
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Bill Extraction Overlay */}
      <BillExtractionOverlay
        isOpen={extractionStatus !== 'idle'}
        status={extractionStatus}
        onCancel={handleCancelExtraction}
        onRetry={handleRetryExtraction}
        onDismiss={handleDismissOverlay}
      />
    </div>
  );
};

export default ConsolidatedIndustryStep;
