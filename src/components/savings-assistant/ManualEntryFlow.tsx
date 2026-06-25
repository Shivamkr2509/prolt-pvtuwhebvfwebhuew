import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { ArrowLeft, Plus, ChevronDown, ChevronUp, Trash2, Info } from "lucide-react";
import { Tooltip, TooltipTrigger, TooltipContent, TooltipProvider } from "@/components/ui/tooltip";
import { ManualMonthEntry } from "./types";
import { MonthYearPicker } from "@/components/MonthYearPicker";

interface ManualEntryFlowProps {
  entries: ManualMonthEntry[];
  onEntriesChange: (entries: ManualMonthEntry[]) => void;
  onBack: () => void;
  onPreview: () => void;
  usesOA?: boolean;
  compact?: boolean;
  tariff?: 'hv1' | 'hv2';
}

const TOD_SLOTS = [
  { key: 1, label: "TOD-1", legend: "05:00 – 11:00" },
  { key: 2, label: "TOD-2", legend: "11:00 – 17:00" },
  { key: 3, label: "TOD-3", legend: "17:00 – 23:00" },
  { key: 4, label: "TOD-4", legend: "23:00 – 05:00" },
];

function UnitToggle({ value, onChange, options }: { value: string; onChange: (v: string) => void; options: [string, string] }) {
  return (
    <div className="flex items-center gap-0.5 rounded-md border border-border p-0.5 bg-muted/30">
      {options.map((opt) => (
        <button
          key={opt}
          type="button"
          className={`px-2 py-0.5 text-[11px] font-medium rounded transition-colors ${value === opt ? 'bg-accent text-accent-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'}`}
          onClick={() => onChange(opt)}
        >
          {opt}
        </button>
      ))}
    </div>
  );
}

export function ManualEntryFlow({ entries, onEntriesChange, onBack, onPreview, usesOA = false, compact = false, tariff = 'hv2' }: ManualEntryFlowProps) {
  const isHv1 = tariff === 'hv1';
  const [consumptionUnit, setConsumptionUnit] = useState<'kWh' | 'MWh'>('kWh');

  const handleConsumptionUnitChange = (newUnit: string) => {
    const from = consumptionUnit;
    const to = newUnit as 'kWh' | 'MWh';
    if (from === to) return;

    const factor = to === 'MWh' ? 0.001 : 1000;
    const todFields = ['tod1', 'tod2', 'tod3', 'tod4', 'oaTod1', 'oaTod2', 'oaTod3', 'oaTod4'] as const;

    const converted = entries.map((e) => {
      const updated = { ...e };
      todFields.forEach((f) => {
        const val = (updated as any)[f];
        if (val && val !== '') {
          (updated as any)[f] = (parseFloat(val) * factor).toFixed(to === 'MWh' ? 3 : 0);
        }
      });
      return updated;
    });

    onEntriesChange(converted);
    setConsumptionUnit(to);
  };

  const addMonth = () => {
    if (entries.length >= 12) return;
    const newEntry: ManualMonthEntry = {
      id: Date.now().toString(),
      month: "",
      tod1: "",
      tod2: "",
      tod3: "",
      tod4: "",
      billAmount: "",
      expanded: true,
      peakDemandUnit: 'kw',
    };
    const updated = entries.map(e => ({ ...e, expanded: false }));
    onEntriesChange([...updated, newEntry]);
  };

  const updateEntry = (id: string, field: keyof ManualMonthEntry, value: string | boolean | undefined) => {
    onEntriesChange(
      entries.map(e => e.id === id ? { ...e, [field]: value } : e)
    );
  };

  const toggleExpand = (id: string) => {
    onEntriesChange(
      entries.map(e => e.id === id ? { ...e, expanded: !e.expanded } : e)
    );
  };

  const removeEntry = (id: string) => {
    onEntriesChange(entries.filter(e => e.id !== id));
  };

  const isValid = entries.length > 0 && entries.every(e => {
    const hasMonth = !!e.month;
    if (!hasMonth) return false;
    if (isHv1) {
      return !!(e.monthlyBilledUnits && parseFloat(e.monthlyBilledUnits) > 0);
    }
    const hasTod = !!(e.tod1 || e.tod2 || e.tod3 || e.tod4);
    const hasBill = !!e.billAmount;
    if (!hasTod || !hasBill) return false;
    if (usesOA) {
      const hasOaTod = !!(e.oaTod1 || e.oaTod2 || e.oaTod3 || e.oaTod4);
      const hasOaBill = !!e.oaBillAmount;
      return hasOaTod && hasOaBill;
    }
    return true;
  });

  const formatMonthLabel = (monthISO: string) => {
    if (!monthISO) return "Select month";
    const [year, month] = monthISO.split("-");
    const date = new Date(parseInt(year), parseInt(month) - 1);
    return date.toLocaleDateString("en-US", { month: "short", year: "numeric" });
  };

  const getTooltipText = (prefix: '' | 'oa') =>
    prefix === 'oa'
      ? 'Enter total OA consumption as per your Daily Obligation Report or Settlement Report for each TOD.'
      : 'Enter total monthly consumption values as per your DISCOM electricity bill for each TOD.';

  const renderTodRow = (entry: ManualMonthEntry, prefix: '' | 'oa', heading: string, showUnitToggle: boolean) => (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5">
          <span className="text-sm font-semibold text-foreground">{heading}</span>
          <TooltipProvider delayDuration={150}>
            <Tooltip>
              <TooltipTrigger asChild>
                <Info className="w-3.5 h-3.5 text-muted-foreground cursor-pointer hover:text-foreground transition-colors" />
              </TooltipTrigger>
              <TooltipContent className="max-w-[250px] text-xs" side="top">
                {getTooltipText(prefix)}
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        </div>
        {showUnitToggle && (
          <UnitToggle value={consumptionUnit} onChange={handleConsumptionUnitChange} options={['kWh', 'MWh']} />
        )}
      </div>
      <div className="grid grid-cols-4 gap-2">
        {TOD_SLOTS.map(({ key, label, legend }) => {
          const field = prefix ? `${prefix}Tod${key}` : `tod${key}`;
          return (
            <div key={key} className="space-y-0.5">
              <Label className="text-xs font-medium">{label}</Label>
              <Input
                type="number"
                placeholder="0"
                value={(entry as any)[field] || ""}
                onChange={(e) => updateEntry(entry.id, field as keyof ManualMonthEntry, e.target.value)}
                className="h-8 text-sm"
              />
              <p className="text-[11px] text-muted-foreground">{legend}</p>
            </div>
          );
        })}
      </div>
    </div>
  );

  return (
    <div className="space-y-6">
      {!compact && (
        <Button
          variant="ghost"
          onClick={onBack}
          className="gap-2 text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="w-4 h-4" />
          Back
        </Button>
      )}

      <Card className="border-0 shadow-lg">
        <CardHeader className={compact ? "pb-2 py-2 px-4" : ""}>
          <CardTitle className={compact ? "text-base" : "text-xl"}>
            {isHv1 ? 'Enter Monthly Consumption' : 'Enter ToD Consumption'}
          </CardTitle>
          <p className={`${compact ? "text-xs" : "text-sm"} text-muted-foreground`}>
            {isHv1
              ? 'Add monthly billed units (kVAh) for each billing month'
              : 'Add monthly consumption data for each Time-of-Day period'}
          </p>
        </CardHeader>
        <CardContent className="space-y-4">
          {entries.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <p>No months added yet. Click below to add your first month.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {entries.map((entry) => (
                <Collapsible
                  key={entry.id}
                  open={entry.expanded}
                  onOpenChange={() => toggleExpand(entry.id)}
                >
                  <div className="border rounded-lg overflow-hidden">
                    <CollapsibleTrigger asChild>
                      <div className="flex items-center justify-between p-3 bg-muted/30 cursor-pointer hover:bg-muted/50 transition-colors">
                        <div className="flex items-center gap-3">
                          {entry.expanded ? (
                            <ChevronUp className="w-4 h-4 text-muted-foreground" />
                          ) : (
                            <ChevronDown className="w-4 h-4 text-muted-foreground" />
                          )}
                          <span className="font-medium">
                            {entry.month ? formatMonthLabel(entry.month) : "New Month"}
                          </span>
                          {!entry.expanded && entry.month && (
                            <span className="text-sm text-muted-foreground">
                              {isHv1
                                ? `${(parseFloat(entry.monthlyBilledUnits || "0")).toLocaleString()} kVAh`
                                : `${parseFloat(entry.tod1 || "0") + parseFloat(entry.tod2 || "0") +
                                   parseFloat(entry.tod3 || "0") + parseFloat(entry.tod4 || "0")} ${consumptionUnit}`}
                            </span>
                          )}
                        </div>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={(e) => { e.stopPropagation(); removeEntry(entry.id); }}
                          className="text-muted-foreground hover:text-destructive h-7 w-7"
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </CollapsibleTrigger>

                    <CollapsibleContent>
                      <div className={`${compact ? 'p-3 space-y-3' : 'p-3 space-y-3'} border-t`}>
                        {/* Month Selection */}
                        <div className="space-y-1">
                          <Label className="text-xs">Month</Label>
                          <MonthYearPicker
                            value={entry.month}
                            onChange={(value: string) => updateEntry(entry.id, "month", value)}
                            minMonth={(() => { const d = new Date(); d.setMonth(d.getMonth() - 11); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; })()}
                            maxMonth={`${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, '0')}`}
                          />
                        </div>

                        {entry.month && isHv1 && (
                          <div className="space-y-3">
                            <div className="space-y-1">
                              <Label className="text-xs">
                                Monthly Billed Units (kVAh) <span className="text-destructive">*</span>
                              </Label>
                              <Input
                                type="number"
                                placeholder="Enter Monthly Billed Units"
                                value={entry.monthlyBilledUnits || ""}
                                onChange={(e) => updateEntry(entry.id, "monthlyBilledUnits", e.target.value)}
                                className="h-8 text-sm"
                              />
                            </div>

                            <div className="space-y-1">
                              <Label className="text-xs">Peak Demand</Label>
                              <div className="relative">
                                <Input
                                  type="number"
                                  placeholder="Enter Peak Demand"
                                  value={entry.peakDemand || ""}
                                  onChange={(e) => updateEntry(entry.id, "peakDemand", e.target.value)}
                                  className="h-8 text-sm pr-20"
                                />
                                <div className="absolute right-1 top-1/2 -translate-y-1/2">
                                  <UnitToggle
                                    value={entry.peakDemandUnit || 'kw'}
                                    onChange={(v) => updateEntry(entry.id, "peakDemandUnit", v)}
                                    options={['kW', 'MW']}
                                  />
                                </div>
                              </div>
                            </div>

                            <div className="space-y-1">
                              <Label className="text-xs">Total Bill Amount (₹)</Label>
                              <Input
                                type="number"
                                placeholder="Enter Total Bill Amount"
                                value={entry.billAmount}
                                onChange={(e) => updateEntry(entry.id, "billAmount", e.target.value)}
                                className="h-8 text-sm"
                              />
                            </div>
                          </div>
                        )}

                        {entry.month && !isHv1 && (
                          <>
                            {/* Row 1: Total Consumption */}
                            {renderTodRow(
                              entry,
                              '',
                              usesOA ? 'Total Monthly Consumption with OA' : 'Total Monthly Consumption',
                              true
                            )}

                            {/* Row 2: OA Consumption (only when OA) */}
                            {usesOA && renderTodRow(entry, 'oa', 'OA Consumption', false)}

                            {/* Peak Demand with inline unit toggle */}
                            <div className="pt-2 border-t border-border/50 space-y-3">
                              <div className="space-y-1">
                                <Label className="text-xs">Peak Demand</Label>
                                <div className="relative">
                                  <Input
                                    type="number"
                                    placeholder="e.g., 500"
                                    value={entry.peakDemand || ""}
                                    onChange={(e) => updateEntry(entry.id, "peakDemand", e.target.value)}
                                    className="h-8 text-sm pr-20"
                                  />
                                  <div className="absolute right-1 top-1/2 -translate-y-1/2">
                                    <UnitToggle
                                      value={entry.peakDemandUnit || 'kw'}
                                      onChange={(v) => updateEntry(entry.id, "peakDemandUnit", v)}
                                      options={['kW', 'MW']}
                                    />
                                  </div>
                                </div>
                              </div>

                              {/* Bill Amounts side by side */}
                              {usesOA ? (
                                <div className="grid grid-cols-2 gap-3">
                                  <div className="space-y-1">
                                    <Label className="text-xs">
                                      Total DISCOM Bill (₹) <span className="text-destructive">*</span>
                                    </Label>
                                    <Input
                                      type="number"
                                      placeholder="e.g., 250000"
                                      value={entry.billAmount}
                                      onChange={(e) => updateEntry(entry.id, "billAmount", e.target.value)}
                                      className="h-8 text-sm"
                                    />
                                  </div>
                                  <div className="space-y-1">
                                    <Label className="text-xs">
                                      Total OA Bill (₹) <span className="text-destructive">*</span>
                                    </Label>
                                    <Input
                                      type="number"
                                      placeholder="e.g., 100000"
                                      value={entry.oaBillAmount || ""}
                                      onChange={(e) => updateEntry(entry.id, "oaBillAmount", e.target.value)}
                                      className="h-8 text-sm"
                                    />
                                  </div>
                                </div>
                              ) : (
                                <div className="space-y-1">
                                  <Label className="text-xs">
                                    Total Bill Amount (₹) <span className="text-destructive">*</span>
                                  </Label>
                                  <Input
                                    type="number"
                                    placeholder="e.g., 250000"
                                    value={entry.billAmount}
                                    onChange={(e) => updateEntry(entry.id, "billAmount", e.target.value)}
                                    className="h-8 text-sm"
                                  />
                                </div>
                              )}
                            </div>
                          </>
                        )}
                      </div>
                    </CollapsibleContent>
                  </div>
                </Collapsible>
              ))}
            </div>
          )}

          <Button
            variant="outline"
            onClick={addMonth}
            disabled={entries.length >= 12}
            className="w-full gap-2"
          >
            <Plus className="w-4 h-4" />
            Add Month
          </Button>

          <Button
            onClick={onPreview}
            disabled={!isValid}
            className="w-full bg-accent hover:bg-accent/90 text-accent-foreground"
            size="lg"
          >
            Preview Inputs
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
