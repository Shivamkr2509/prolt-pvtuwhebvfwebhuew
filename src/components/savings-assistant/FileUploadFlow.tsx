import { useState, useCallback } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Upload, X, FileText, ArrowLeft, Zap, Building2, CalendarDays, Edit3, Plus, CheckCircle2, ChevronDown, ChevronUp } from "lucide-react";
import { FileMapping, ParsedBillData, ParsedOABillData, OASlotData } from "./types";
import { useToast } from "@/hooks/use-toast";
import { MonthYearPicker } from "@/components/MonthYearPicker";

interface FileUploadFlowProps {
  fileMappings: FileMapping[];
  onFilesChange: (mappings: FileMapping[]) => void;
  onBack: () => void;
  onPreview: () => void;
  usesOA?: boolean;
  onEntriesReady?: (entries: any[]) => void;
  savedMonths?: UploadedMonthEntry[];
  onMonthsChange?: (months: UploadedMonthEntry[]) => void;
}

type UploadStep = 'upload' | 'review' | 'months-list';
type OAInputMode = 'upload' | 'manual';

interface UploadedMonthEntry {
  id: string;
  month: string;
  discomTod: { tod1: string; tod2: string; tod3: string; tod4: string };
  discomBillAmount: string;
  peakDemand: string;
  peakDemandUnit: 'kva' | 'kw';
  oaTod: { tod1: string; tod2: string; tod3: string; tod4: string };
  oaTotalBill: string;
  oaInputMode: OAInputMode;
  expanded: boolean;
}

// Parse DISCOM CSV content (ToD format)
function parseCSVContent(content: string): ParsedBillData | null {
  const lines = content.split('\n').map(line => line.trim()).filter(line => line);
  const data: ParsedBillData = { tod1: '', tod2: '', tod3: '', tod4: '', billAmount: '' };
  for (const line of lines) {
    const parts = line.split(',').map(p => p.trim());
    if (parts.length < 2) continue;
    const key = parts[0].toLowerCase().replace(/[_\s-]/g, '');
    const value = parts[1];
    if (/tod1|tod1kwh/.test(key)) data.tod1 = value;
    else if (/tod2|tod2kwh/.test(key)) data.tod2 = value;
    else if (/tod3|tod3kwh/.test(key)) data.tod3 = value;
    else if (/tod4|tod4kwh/.test(key)) data.tod4 = value;
    else if (/totalbill|billamount|bill|total|amount/.test(key)) data.billAmount = value;
  }
  return (data.tod1 || data.tod2 || data.tod3 || data.tod4 || data.billAmount) ? data : null;
}

// Parse OA CSV content
function parseOACSVContent(content: string): ParsedOABillData | null {
  const lines = content.split('\n').map(line => line.trim()).filter(line => line);
  if (lines.length < 2) return null;
  const headers = lines[0].toLowerCase().split(',').map(h => h.trim().replace(/['"]/g, ''));
  const hasOAHeaders = headers.some(h => h.includes('delivery_date') || h.includes('period_start') || h.includes('qty_mw') || h.includes('rate_mwh'));
  if (!hasOAHeaders) return null;
  const dateIdx = headers.findIndex(h => h.includes('delivery_date') || h === 'date');
  const startIdx = headers.findIndex(h => h.includes('period_start') || h === 'start');
  const endIdx = headers.findIndex(h => h.includes('period_end') || h === 'end');
  const qtyIdx = headers.findIndex(h => h.includes('qty_mw') || h === 'qty' || h === 'mw');
  const rateIdx = headers.findIndex(h => h.includes('rate_mwh') || h === 'rate');
  const amountIdx = headers.findIndex(h => h.includes('amount') || h === 'total');
  if (dateIdx === -1 || qtyIdx === -1) return null;
  const slots: OASlotData[] = [];
  let totalMwh = 0, totalSpend = 0;
  for (let i = 1; i < lines.length; i++) {
    const parts = lines[i].split(',').map(p => p.trim().replace(/['"]/g, ''));
    const qtyMw = parseFloat(parts[qtyIdx]) || 0;
    const rateMwh = rateIdx !== -1 ? parseFloat(parts[rateIdx]) || 0 : 0;
    const amount = amountIdx !== -1 ? parseFloat(parts[amountIdx]) || (qtyMw * rateMwh / 4) : (qtyMw * rateMwh / 4);
    slots.push({ deliveryDate: parts[dateIdx] || '', periodStart: startIdx !== -1 ? parts[startIdx] : '', periodEnd: endIdx !== -1 ? parts[endIdx] : '', qtyMw, rateMwh, amount });
    totalMwh += qtyMw * 0.25;
    totalSpend += amount;
  }
  return { slots, totalMwh, totalSpend, totalUnits: totalMwh * 1000 };
}

function getDaysInMonth(monthISO: string): number {
  if (!monthISO) return 30;
  const [year, month] = monthISO.split('-').map(Number);
  return new Date(year, month, 0).getDate();
}

function formatMonthLabel(monthISO: string): string {
  if (!monthISO) return '';
  const [year, month] = monthISO.split('-');
  const date = new Date(parseInt(year), parseInt(month) - 1);
  return date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
}

function emptyTod() { return { tod1: '', tod2: '', tod3: '', tod4: '' }; }

const TOD_SLOTS = [
  { key: 'tod1' as const, label: 'TOD-1', range: '05:00 – 11:00' },
  { key: 'tod2' as const, label: 'TOD-2', range: '11:00 – 17:00' },
  { key: 'tod3' as const, label: 'TOD-3', range: '17:00 – 23:00' },
  { key: 'tod4' as const, label: 'TOD-4', range: '23:00 – 05:00' },
];

interface ReviewEditFormProps {
  title: string;
  usesOA: boolean;
  discomTod: { tod1: string; tod2: string; tod3: string; tod4: string };
  onDiscomTodChange: (key: string, value: string) => void;
  peakDemand: string;
  onPeakDemandChange: (v: string) => void;
  peakDemandUnit: 'kva' | 'kw';
  onPeakDemandUnitChange: (v: 'kva' | 'kw') => void;
  discomBillAmount: string;
  onDiscomBillAmountChange: (v: string) => void;
  oaTod: { tod1: string; tod2: string; tod3: string; tod4: string };
  onOaTodChange: (key: string, value: string) => void;
  oaTotalBill: string;
  onOaTotalBillChange: (v: string) => void;
  onConfirm: () => void;
}

function UnitToggle({ options, value, onChange }: { options: { label: string; value: string }[]; value: string; onChange: (v: string) => void }) {
  return (
    <div className="flex rounded-md overflow-hidden border border-border text-xs font-medium">
      {options.map(opt => (
        <button
          key={opt.value}
          type="button"
          onClick={() => onChange(opt.value)}
          className={`px-2.5 py-1 transition-colors ${value === opt.value ? 'bg-accent text-accent-foreground' : 'bg-background text-muted-foreground hover:bg-muted'}`}
        >
          {opt.label}
        </button>
      ))}
    </div>
  );
}

function ReviewEditForm({
  title, usesOA,
  discomTod, onDiscomTodChange,
  peakDemand, onPeakDemandChange,
  peakDemandUnit, onPeakDemandUnitChange,
  discomBillAmount, onDiscomBillAmountChange,
  oaTod, onOaTodChange,
  oaTotalBill, onOaTotalBillChange,
  onConfirm,
}: ReviewEditFormProps) {
  const [discomUnit, setDiscomUnit] = useState<'kwh' | 'mwh'>('kwh');
  const [oaUnit, setOaUnit] = useState<'kwh' | 'mwh'>('kwh');

  const toDisplay = (val: string, unit: 'kwh' | 'mwh') => {
    if (!val) return '';
    return unit === 'mwh' ? (parseFloat(val) / 1000).toFixed(3) : val;
  };
  const fromDisplay = (val: string, unit: 'kwh' | 'mwh') => {
    if (!val) return '';
    return unit === 'mwh' ? String(Math.round(parseFloat(val) * 1000)) : val;
  };

  return (
    <Card className="border-0 shadow-lg">
      <CardHeader>
        <CardTitle className="text-xl flex items-center gap-2">
          <Edit3 className="w-5 h-5 text-accent" />
          {title}
        </CardTitle>
        <p className="text-sm text-muted-foreground">Verify and correct the extracted values below</p>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* DISCOM TOD Section */}
        <div className="space-y-3 rounded-xl border border-border/50 bg-muted/10 p-4">
          <div className="flex items-center justify-between">
            <p className="text-sm font-semibold text-foreground">
              {usesOA ? 'Total Monthly Consumption with OA' : 'Total Monthly Consumption'}
            </p>
            <UnitToggle
              options={[{ label: 'kWh', value: 'kwh' }, { label: 'MWh', value: 'mwh' }]}
              value={discomUnit}
              onChange={(v) => setDiscomUnit(v as 'kwh' | 'mwh')}
            />
          </div>
          <div className="grid grid-cols-4 gap-3">
            {TOD_SLOTS.map(({ key, label, range }) => (
              <div key={key} className="space-y-1.5">
                <Label className="text-xs font-medium text-foreground">{label}</Label>
                <Input
                  type="number"
                  placeholder="0"
                  value={toDisplay((discomTod as any)[key], discomUnit)}
                  onChange={(e) => onDiscomTodChange(key, fromDisplay(e.target.value, discomUnit))}
                />
                <p className="text-[10px] text-accent font-medium">{range}</p>
              </div>
            ))}
          </div>
        </div>

        {/* OA Consumption (only if usesOA) */}
        {usesOA && (
          <div className="space-y-3 rounded-xl border border-border/50 bg-muted/10 p-4">
            <div className="flex items-center justify-between">
              <p className="text-sm font-semibold text-foreground">OA Consumption</p>
              <UnitToggle
                options={[{ label: 'kWh', value: 'kwh' }, { label: 'MWh', value: 'mwh' }]}
                value={oaUnit}
                onChange={(v) => setOaUnit(v as 'kwh' | 'mwh')}
              />
            </div>
            <div className="grid grid-cols-4 gap-3">
              {TOD_SLOTS.map(({ key, label, range }) => (
                <div key={key} className="space-y-1.5">
                  <Label className="text-xs font-medium text-foreground">{label}</Label>
                  <Input
                    type="number"
                    placeholder="0"
                    value={toDisplay((oaTod as any)[key], oaUnit)}
                    onChange={(e) => onOaTodChange(key, fromDisplay(e.target.value, oaUnit))}
                  />
                  <p className="text-[10px] text-accent font-medium">{range}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Peak Demand */}
        <div className="rounded-xl border border-border/50 bg-muted/10 p-4 space-y-2">
          <p className="text-sm font-semibold text-foreground">Peak Demand</p>
          <div className="flex items-center gap-3">
            <Input
              type="number"
              placeholder="e.g., 500"
              value={peakDemand}
              onChange={(e) => onPeakDemandChange(e.target.value)}
              className="flex-1"
            />
            <UnitToggle
              options={[{ label: 'kW', value: 'kw' }, { label: 'MW', value: 'mw' }]}
              value={peakDemandUnit}
              onChange={(v) => onPeakDemandUnitChange(v as 'kva' | 'kw')}
            />
          </div>
        </div>

        {/* Bill Amounts */}
        <div className={`grid gap-4 ${usesOA ? 'grid-cols-2' : 'grid-cols-1'}`}>
          <div className="rounded-xl border border-border/50 bg-muted/10 p-4 space-y-2">
            <p className="text-sm font-semibold text-foreground">Total {usesOA ? 'DISCOM ' : ''}Bill Amount (₹) *</p>
            <Input
              type="number"
              placeholder="e.g., 250000"
              value={discomBillAmount}
              onChange={(e) => onDiscomBillAmountChange(e.target.value)}
            />
          </div>
          {usesOA && (
            <div className="rounded-xl border border-border/50 bg-muted/10 p-4 space-y-2">
              <p className="text-sm font-semibold text-foreground">Total OA Bill (₹) *</p>
              <Input
                type="number"
                placeholder="e.g., 100000"
                value={oaTotalBill}
                onChange={(e) => onOaTotalBillChange(e.target.value)}
              />
            </div>
          )}
        </div>

        <Button onClick={onConfirm} className="w-full bg-accent hover:bg-accent/90 text-accent-foreground" size="lg">
          <CheckCircle2 className="w-4 h-4 mr-2" />
          Confirm This Month
        </Button>
      </CardContent>
    </Card>
  );
}

interface InlineMonthEditFormProps {
  entry: UploadedMonthEntry;
  usesOA: boolean;
  onDiscomTodChange: (k: string, v: string) => void;
  onPeakDemandChange: (v: string) => void;
  onPeakDemandUnitChange: (v: 'kva' | 'kw') => void;
  onDiscomBillAmountChange: (v: string) => void;
  onOaTodChange: (k: string, v: string) => void;
  onOaTotalBillChange: (v: string) => void;
}

function InlineMonthEditForm({ entry, usesOA, onDiscomTodChange, onPeakDemandChange, onPeakDemandUnitChange, onDiscomBillAmountChange, onOaTodChange, onOaTotalBillChange }: InlineMonthEditFormProps) {
  const [discomUnit, setDiscomUnit] = useState<'kwh' | 'mwh'>('kwh');
  const [oaUnit, setOaUnit] = useState<'kwh' | 'mwh'>('kwh');

  const toDisplay = (val: string, unit: 'kwh' | 'mwh') => {
    if (!val) return '';
    return unit === 'mwh' ? (parseFloat(val) / 1000).toFixed(3) : val;
  };
  const fromDisplay = (val: string, unit: 'kwh' | 'mwh') => {
    if (!val) return '';
    return unit === 'mwh' ? String(Math.round(parseFloat(val) * 1000)) : val;
  };

  return (
    <div className="p-4 space-y-4">
      {/* DISCOM TOD Section */}
      <div className="space-y-3 rounded-xl border border-border/50 bg-muted/10 p-4">
        <div className="flex items-center justify-between">
          <p className="text-sm font-semibold text-foreground">
            {usesOA ? 'Total Monthly Consumption with OA' : 'Total Monthly Consumption'}
          </p>
          <UnitToggle
            options={[{ label: 'kWh', value: 'kwh' }, { label: 'MWh', value: 'mwh' }]}
            value={discomUnit}
            onChange={(v) => setDiscomUnit(v as 'kwh' | 'mwh')}
          />
        </div>
        <div className="grid grid-cols-4 gap-3">
          {TOD_SLOTS.map(({ key, label, range }) => (
            <div key={key} className="space-y-1.5">
              <Label className="text-xs font-medium text-foreground">{label}</Label>
              <Input
                type="number"
                placeholder="0"
                value={toDisplay(entry.discomTod[key], discomUnit)}
                onChange={(e) => onDiscomTodChange(key, fromDisplay(e.target.value, discomUnit))}
              />
              <p className="text-[10px] text-accent font-medium">{range}</p>
            </div>
          ))}
        </div>
      </div>

      {/* OA Consumption */}
      {usesOA && (
        <div className="space-y-3 rounded-xl border border-border/50 bg-muted/10 p-4">
          <div className="flex items-center justify-between">
            <p className="text-sm font-semibold text-foreground">OA Consumption</p>
            <UnitToggle
              options={[{ label: 'kWh', value: 'kwh' }, { label: 'MWh', value: 'mwh' }]}
              value={oaUnit}
              onChange={(v) => setOaUnit(v as 'kwh' | 'mwh')}
            />
          </div>
          <div className="grid grid-cols-4 gap-3">
            {TOD_SLOTS.map(({ key, label, range }) => (
              <div key={key} className="space-y-1.5">
                <Label className="text-xs font-medium text-foreground">{label}</Label>
                <Input
                  type="number"
                  placeholder="0"
                  value={toDisplay(entry.oaTod[key], oaUnit)}
                  onChange={(e) => onOaTodChange(key, fromDisplay(e.target.value, oaUnit))}
                />
                <p className="text-[10px] text-accent font-medium">{range}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Peak Demand */}
      <div className="rounded-xl border border-border/50 bg-muted/10 p-4 space-y-2">
        <p className="text-sm font-semibold text-foreground">Peak Demand</p>
        <div className="flex items-center gap-3">
          <Input
            type="number"
            placeholder="e.g., 500"
            value={entry.peakDemand}
            onChange={(e) => onPeakDemandChange(e.target.value)}
            className="flex-1"
          />
          <UnitToggle
            options={[{ label: 'kW', value: 'kw' }, { label: 'MW', value: 'mw' }]}
            value={entry.peakDemandUnit}
            onChange={(v) => onPeakDemandUnitChange(v as 'kva' | 'kw')}
          />
        </div>
      </div>

      {/* Bill Amounts */}
      <div className={`grid gap-4 ${usesOA ? 'grid-cols-2' : 'grid-cols-1'}`}>
        <div className="rounded-xl border border-border/50 bg-muted/10 p-4 space-y-2">
          <p className="text-sm font-semibold text-foreground">Total {usesOA ? 'DISCOM ' : ''}Bill Amount (₹) *</p>
          <Input
            type="number"
            placeholder="e.g., 250000"
            value={entry.discomBillAmount}
            onChange={(e) => onDiscomBillAmountChange(e.target.value)}
          />
        </div>
        {usesOA && (
          <div className="rounded-xl border border-border/50 bg-muted/10 p-4 space-y-2">
            <p className="text-sm font-semibold text-foreground">Total OA Bill (₹) *</p>
            <Input
              type="number"
              placeholder="e.g., 100000"
              value={entry.oaTotalBill}
              onChange={(e) => onOaTotalBillChange(e.target.value)}
            />
          </div>
        )}
      </div>
    </div>
  );
}

export function FileUploadFlow({ fileMappings, onFilesChange, onBack, onPreview, usesOA = false, onEntriesReady, savedMonths = [], onMonthsChange }: FileUploadFlowProps) {
  const [uploadStep, setUploadStep] = useState<UploadStep>(() => savedMonths.length > 0 ? 'months-list' : 'upload');
  const [selectedMonth, setSelectedMonth] = useState('');
  const [discomFile, setDiscomFile] = useState<File | null>(null);
  const [oaFiles, setOaFiles] = useState<File[]>([]);
  const [isDragOverDiscom, setIsDragOverDiscom] = useState(false);
  const [isDragOverOA, setIsDragOverOA] = useState(false);
  const [oaInputMode, setOaInputMode] = useState<OAInputMode>('upload');
  const { toast } = useToast();

  // Editable values for current month being reviewed
  const [discomTod, setDiscomTod] = useState(emptyTod());
  const [discomBillAmount, setDiscomBillAmount] = useState('');
  const [peakDemand, setPeakDemand] = useState('');
  const [peakDemandUnit, setPeakDemandUnit] = useState<'kva' | 'kw'>('kva');
  const [oaTod, setOaTod] = useState(emptyTod());
  const [oaTotalBill, setOaTotalBill] = useState('');

  // Months state — synced with parent
  const [uploadedMonths, setUploadedMonthsLocal] = useState<UploadedMonthEntry[]>(savedMonths);

  const setUploadedMonths = (updater: UploadedMonthEntry[] | ((prev: UploadedMonthEntry[]) => UploadedMonthEntry[])) => {
    setUploadedMonthsLocal(prev => {
      const next = typeof updater === 'function' ? updater(prev) : updater;
      onMonthsChange?.(next);
      return next;
    });
  };

  const updateMonth = (id: string, patch: Partial<UploadedMonthEntry>) => {
    setUploadedMonths(prev => prev.map(m => m.id === id ? { ...m, ...patch } : m));
  };

  const updateMonthDiscomTod = (id: string, key: string, value: string) => {
    setUploadedMonths(prev => prev.map(m => m.id === id ? { ...m, discomTod: { ...m.discomTod, [key]: value } } : m));
  };

  const updateMonthOaTod = (id: string, key: string, value: string) => {
    setUploadedMonths(prev => prev.map(m => m.id === id ? { ...m, oaTod: { ...m.oaTod, [key]: value } } : m));
  };

  const daysInMonth = getDaysInMonth(selectedMonth);

  const resetCurrentMonthState = () => {
    setSelectedMonth('');
    setDiscomFile(null);
    setOaFiles([]);
    setDiscomTod(emptyTod());
    setDiscomBillAmount('');
    setPeakDemand('');
    setPeakDemandUnit('kva');
    setOaTod(emptyTod());
    setOaTotalBill('');
    setOaInputMode('upload');
  };

  const handleDiscomFile = useCallback(async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const file = files[0];
    setDiscomFile(file);
    toast({ title: "PDF Uploaded", description: "Please verify and fill in the extracted values in the next step." });
  }, [toast]);

  const handleOAFiles = useCallback(async (files: FileList | null) => {
    if (!files) return;
    const newFiles = Array.from(files);
    const combined = [...oaFiles, ...newFiles].slice(0, daysInMonth);
    setOaFiles(combined);
    let totalOaTod1 = 0, totalOaTod2 = 0, totalOaTod3 = 0, totalOaTod4 = 0, totalBill = 0;
    for (const f of combined) {
      try {
        const content = await f.text();
        const parsed = parseOACSVContent(content);
        if (parsed) {
          for (const slot of parsed.slots) {
            const hour = parseInt(slot.periodStart?.split(':')[0] || '0');
            const kwhValue = slot.qtyMw * 250;
            if (hour >= 5 && hour < 11) totalOaTod1 += kwhValue;
            else if (hour >= 11 && hour < 17) totalOaTod2 += kwhValue;
            else if (hour >= 17 && hour < 23) totalOaTod3 += kwhValue;
            else totalOaTod4 += kwhValue;
            totalBill += slot.amount;
          }
        }
      } catch (e) { console.error('Error parsing OA CSV:', e); }
    }
    setOaTod({
      tod1: Math.round(totalOaTod1).toString(),
      tod2: Math.round(totalOaTod2).toString(),
      tod3: Math.round(totalOaTod3).toString(),
      tod4: Math.round(totalOaTod4).toString(),
    });
    setOaTotalBill(Math.round(totalBill).toString());
    toast({ title: "OA Reports Parsed", description: `${combined.length} file(s) processed.` });
  }, [oaFiles, daysInMonth, toast]);

  const handleProceedToReview = () => setUploadStep('review');

  const handleConfirmMonth = () => {
    const entry: UploadedMonthEntry = {
      id: Date.now().toString(),
      month: selectedMonth,
      discomTod: { ...discomTod },
      discomBillAmount,
      peakDemand,
      peakDemandUnit,
      oaTod: { ...oaTod },
      oaTotalBill,
      oaInputMode,
      expanded: false,
    };
    setUploadedMonths(prev => [...prev, entry]);
    resetCurrentMonthState();
    setUploadStep('months-list');
  };

  const handleAddAnotherMonth = () => {
    resetCurrentMonthState();
    setUploadStep('upload');
  };

  const handleFinalPreview = () => {
    const allEntries = uploadedMonths;
    const mappings: FileMapping[] = allEntries.map(e => ({
      id: e.id,
      file: new File([], 'manual'),
      detectedMonth: e.month,
      selectedMonth: e.month,
      fileType: 'discom' as const,
      parsedData: {
        tod1: e.discomTod.tod1,
        tod2: e.discomTod.tod2,
        tod3: e.discomTod.tod3,
        tod4: e.discomTod.tod4,
        billAmount: e.discomBillAmount,
      },
      hasDiscomBill: true,
      hasOaBill: usesOA && (e.oaInputMode === 'manual' ? !!(e.oaTod.tod1 || e.oaTod.tod2) : true),
    }));

    // Build extended entries for OA data
    const extendedEntries = allEntries.map(e => ({
      id: e.id,
      month: e.month,
      tod1: e.discomTod.tod1,
      tod2: e.discomTod.tod2,
      tod3: e.discomTod.tod3,
      tod4: e.discomTod.tod4,
      billAmount: e.discomBillAmount,
      expanded: true,
      peakDemand: e.peakDemand,
      peakDemandUnit: e.peakDemandUnit,
      oaTod1: e.oaTod.tod1,
      oaTod2: e.oaTod.tod2,
      oaTod3: e.oaTod.tod3,
      oaTod4: e.oaTod.tod4,
      oaBillAmount: e.oaTotalBill,
    }));

    onFilesChange(mappings);
    if (onEntriesReady) {
      onEntriesReady(extendedEntries);
    } else {
      onPreview();
    }
  };

  const toggleMonthExpanded = (id: string) => {
    setUploadedMonths(prev => prev.map(m => m.id === id ? { ...m, expanded: !m.expanded } : m));
  };

  const removeMonth = (id: string) => {
    setUploadedMonths(prev => prev.filter(m => m.id !== id));
  };

  const alreadySelectedMonths = uploadedMonths.map(m => m.month);

  return (
    <div className="space-y-6">
      <Button
        variant="ghost"
        onClick={
          uploadStep === 'upload' && uploadedMonths.length === 0 ? onBack :
          uploadStep === 'upload' ? () => setUploadStep('months-list') :
          uploadStep === 'review' ? () => setUploadStep('upload') :
          () => { /* months-list: back goes to welcome */ onBack(); }
        }
        className="gap-2 text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="w-4 h-4" />
        Back
      </Button>

      {/* ── Step: Upload (month picker + file zones inline) ── */}
      {uploadStep === 'upload' && (
        <>
          {/* Already-added months summary + option to view/add */}
          {uploadedMonths.length > 0 && (
            <div className="flex items-center justify-between rounded-xl border border-border/60 bg-muted/20 px-4 py-3">
              <div className="flex items-center gap-2 flex-wrap">
                <CheckCircle2 className="w-4 h-4 text-accent shrink-0" />
                <span className="text-sm font-medium">{uploadedMonths.length} month{uploadedMonths.length > 1 ? 's' : ''} added:</span>
                {uploadedMonths.map(m => (
                  <Badge key={m.id} variant="secondary" className="text-xs">{formatMonthLabel(m.month)}</Badge>
                ))}
              </div>
              <Button variant="ghost" size="sm" className="text-xs shrink-0" onClick={() => setUploadStep('months-list')}>
                View all
              </Button>
            </div>
          )}

        <Card className="border-0 shadow-lg">
          <CardHeader>
            <CardTitle className="text-xl flex items-center gap-2">
              <CalendarDays className="w-5 h-5 text-accent" />
              {uploadedMonths.length > 0 ? 'Add Another Month' : 'Upload Your Bills'}
            </CardTitle>
            <p className="text-sm text-muted-foreground">Select the billing month and upload your files below</p>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Month picker */}
            <MonthYearPicker
              value={selectedMonth}
              onChange={setSelectedMonth}
              minMonth={(() => { const d = new Date(); d.setMonth(d.getMonth() - 11); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; })()}
              maxMonth={`${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, '0')}`}
            />
            {selectedMonth && alreadySelectedMonths.includes(selectedMonth) && (
              <p className="text-xs text-muted-foreground">⚠ You have already added data for {formatMonthLabel(selectedMonth)}.</p>
            )}

            {/* Upload zones — appear immediately after month is selected */}
            {selectedMonth && (
              <div className="space-y-4 border-t border-border/50 pt-4">
                {/* DISCOM Upload */}
                <div className="space-y-2">
                  <Label className="text-sm font-medium flex items-center gap-2">
                    <Building2 className="w-4 h-4 text-primary" />
                    DISCOM Monthly Bill (PDF only)
                  </Label>
                  <div
                    className={`border-2 border-dashed rounded-xl p-6 text-center transition-all cursor-pointer ${isDragOverDiscom ? 'border-accent bg-accent/5' : 'border-border hover:border-accent/50 hover:bg-muted/30'}`}
                    onDragOver={(e) => { e.preventDefault(); setIsDragOverDiscom(true); }}
                    onDragLeave={() => setIsDragOverDiscom(false)}
                    onDrop={(e) => { e.preventDefault(); setIsDragOverDiscom(false); handleDiscomFile(e.dataTransfer.files); }}
                    onClick={() => document.getElementById('discom-file-input')?.click()}
                  >
                    <input id="discom-file-input" type="file" accept=".pdf" className="hidden" onChange={(e) => handleDiscomFile(e.target.files)} />
                    {discomFile ? (
                      <div className="flex items-center justify-center gap-3">
                        <FileText className="w-5 h-5 text-accent" />
                        <span className="text-sm font-medium">{discomFile.name}</span>
                        <Button variant="ghost" size="icon" className="h-6 w-6" onClick={(e) => { e.stopPropagation(); setDiscomFile(null); setDiscomTod(emptyTod()); setDiscomBillAmount(''); }}>
                          <X className="w-4 h-4" />
                        </Button>
                      </div>
                    ) : (
                      <>
                        <Upload className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
                        <p className="text-sm text-muted-foreground">Drop DISCOM bill PDF here, or click to browse</p>
                      </>
                    )}
                  </div>
                </div>

                {/* OA Section */}
                {usesOA && (
                  <div className="space-y-3">
                    <Label className="text-sm font-medium flex items-center gap-2">
                      <Zap className="w-4 h-4 text-accent" />
                      Open Access Data
                    </Label>
                    {/* Toggle: Upload vs Manual */}
                    <div className="flex items-center gap-1 rounded-lg border border-border p-1 bg-muted/30 w-fit">
                      <button
                        type="button"
                        className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${oaInputMode === 'upload' ? 'bg-accent text-accent-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'}`}
                        onClick={() => setOaInputMode('upload')}
                      >
                        Upload Daily Reports
                      </button>
                      <button
                        type="button"
                        className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${oaInputMode === 'manual' ? 'bg-accent text-accent-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'}`}
                        onClick={() => setOaInputMode('manual')}
                      >
                        Enter OA Manually
                      </button>
                    </div>

                    {oaInputMode === 'upload' && (
                      <div className="space-y-2">
                        <div
                          className={`border-2 border-dashed rounded-xl p-6 text-center transition-all cursor-pointer ${isDragOverOA ? 'border-accent bg-accent/5' : 'border-border hover:border-accent/50 hover:bg-muted/30'}`}
                          onDragOver={(e) => { e.preventDefault(); setIsDragOverOA(true); }}
                          onDragLeave={() => setIsDragOverOA(false)}
                          onDrop={(e) => { e.preventDefault(); setIsDragOverOA(false); handleOAFiles(e.dataTransfer.files); }}
                          onClick={() => document.getElementById('oa-file-input')?.click()}
                        >
                          <input id="oa-file-input" type="file" accept=".csv" multiple className="hidden" onChange={(e) => handleOAFiles(e.target.files)} />
                          <Upload className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
                          <p className="text-sm text-muted-foreground">Drop daily obligation CSV files here or click to browse</p>
                          <p className="text-xs text-muted-foreground mt-1">{oaFiles.length}/{daysInMonth} files uploaded for {formatMonthLabel(selectedMonth)}</p>
                        </div>
                        {oaFiles.length > 0 && (
                          <div className="space-y-1 max-h-28 overflow-y-auto">
                            {oaFiles.map((f, i) => (
                              <div key={i} className="flex items-center gap-2 text-xs p-1.5 bg-muted/30 rounded">
                                <FileText className="w-3 h-3 text-accent" />
                                <span className="truncate flex-1">{f.name}</span>
                                <Button variant="ghost" size="icon" className="h-5 w-5" onClick={() => setOaFiles(oaFiles.filter((_, idx) => idx !== i))}>
                                  <X className="w-3 h-3" />
                                </Button>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}

                    {oaInputMode === 'manual' && (
                      <div className="rounded-xl border border-border/60 bg-muted/20 p-4 space-y-3">
                        <p className="text-xs text-muted-foreground">Enter OA TOD consumption and bill amount manually for {formatMonthLabel(selectedMonth)}</p>
                        <div className="grid grid-cols-2 gap-3">
                          {(['tod1', 'tod2', 'tod3', 'tod4'] as const).map((key, i) => (
                            <div key={key} className="space-y-1">
                              <Label className="text-xs">TOD{i + 1} kWh</Label>
                              <Input type="number" placeholder="0" value={oaTod[key]} onChange={(e) => setOaTod(prev => ({ ...prev, [key]: e.target.value }))} />
                            </div>
                          ))}
                        </div>
                        <div className="space-y-1">
                          <Label className="text-xs">OA Bill Amount (₹)</Label>
                          <Input type="number" placeholder="e.g., 120000" value={oaTotalBill} onChange={(e) => setOaTotalBill(e.target.value)} />
                        </div>
                      </div>
                    )}
                  </div>
                )}

                <Button
                  onClick={handleProceedToReview}
                  disabled={!discomFile}
                  className="w-full bg-accent hover:bg-accent/90 text-accent-foreground"
                  size="lg"
                >
                  Review Extracted Values
                </Button>
              </div>
            )}
           </CardContent>
        </Card>
        </>
      )}

      {/* ── Step: Review (ManualEntry-style layout, pre-filled) ── */}
      {uploadStep === 'review' && (
        <ReviewEditForm
          title={`Review & Edit Values — ${formatMonthLabel(selectedMonth)}`}
          usesOA={usesOA}
          discomTod={discomTod}
          onDiscomTodChange={(k, v) => setDiscomTod(prev => ({ ...prev, [k]: v }))}
          peakDemand={peakDemand}
          onPeakDemandChange={setPeakDemand}
          peakDemandUnit={peakDemandUnit}
          onPeakDemandUnitChange={setPeakDemandUnit}
          discomBillAmount={discomBillAmount}
          onDiscomBillAmountChange={setDiscomBillAmount}
          oaTod={oaTod}
          onOaTodChange={(k, v) => setOaTod(prev => ({ ...prev, [k]: v }))}
          oaTotalBill={oaTotalBill}
          onOaTotalBillChange={setOaTotalBill}
          onConfirm={handleConfirmMonth}
        />
      )}

      {/* ── Step: Months List (editable collapsible cards) ── */}
      {uploadStep === 'months-list' && (
        <div className="space-y-4">
          <Card className="border-0 shadow-lg">
            <CardHeader>
              <CardTitle className="text-xl flex items-center gap-2">
                <Edit3 className="w-5 h-5 text-accent" />
                Review & Edit Values ({uploadedMonths.length} {uploadedMonths.length === 1 ? 'month' : 'months'})
              </CardTitle>
              <p className="text-sm text-muted-foreground">Expand any month to edit its values before previewing</p>
            </CardHeader>
            <CardContent className="space-y-3">
              {uploadedMonths.map((entry) => (
                <div key={entry.id} className="rounded-xl border border-border/60 bg-muted/10 overflow-hidden">
                  {/* Collapsible header */}
                  <div
                    className="flex items-center justify-between p-4 cursor-pointer hover:bg-muted/20 transition-colors"
                    onClick={() => toggleMonthExpanded(entry.id)}
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-accent/10 flex items-center justify-center">
                        <CalendarDays className="w-4 h-4 text-accent" />
                      </div>
                      <div>
                        <p className="font-medium text-sm">{formatMonthLabel(entry.month)}</p>
                        <p className="text-xs text-muted-foreground">
                          DISCOM: ₹{entry.discomBillAmount || '—'}
                          {usesOA && ` · OA: ₹${entry.oaTotalBill || '—'}`}
                          {entry.peakDemand && ` · Peak: ${entry.peakDemand} ${entry.peakDemandUnit.toUpperCase()}`}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 text-destructive hover:text-destructive"
                        onClick={(e) => { e.stopPropagation(); removeMonth(entry.id); }}
                      >
                        <X className="w-4 h-4" />
                      </Button>
                      {entry.expanded
                        ? <ChevronUp className="w-4 h-4 text-muted-foreground" />
                        : <ChevronDown className="w-4 h-4 text-muted-foreground" />}
                    </div>
                  </div>

                  {/* Editable inline form */}
                  {entry.expanded && (
                    <div className="border-t border-border/40">
                      <InlineMonthEditForm
                        entry={entry}
                        usesOA={usesOA}
                        onDiscomTodChange={(k, v) => updateMonthDiscomTod(entry.id, k, v)}
                        onPeakDemandChange={(v) => updateMonth(entry.id, { peakDemand: v })}
                        onPeakDemandUnitChange={(v) => updateMonth(entry.id, { peakDemandUnit: v })}
                        onDiscomBillAmountChange={(v) => updateMonth(entry.id, { discomBillAmount: v })}
                        onOaTodChange={(k, v) => updateMonthOaTod(entry.id, k, v)}
                        onOaTotalBillChange={(v) => updateMonth(entry.id, { oaTotalBill: v })}
                      />
                    </div>
                  )}
                </div>
              ))}

              {uploadedMonths.length === 0 && (
                <p className="text-sm text-muted-foreground text-center py-4">No months added yet.</p>
              )}
            </CardContent>
          </Card>

          <div className="flex flex-col gap-3">
            <Button
              variant="outline"
              onClick={handleAddAnotherMonth}
              className="w-full gap-2"
              size="lg"
            >
              <Plus className="w-4 h-4" />
              Add Another Month
            </Button>
            <Button
              onClick={handleFinalPreview}
              disabled={uploadedMonths.length === 0}
              className="w-full bg-accent hover:bg-accent/90 text-accent-foreground"
              size="lg"
            >
              Preview All Inputs
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
