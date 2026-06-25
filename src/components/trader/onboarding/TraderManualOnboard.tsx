import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { ArrowLeft, Plus, Trash2, ChevronDown, ChevronUp, Upload, FileText, Save } from "lucide-react";
import { MonthYearPicker } from "@/components/MonthYearPicker";
import { TraderCustomer, TraderCustomerMonth } from "../types";
import { toast } from "@/hooks/use-toast";

interface TraderManualOnboardProps {
  onBack: () => void;
  onSave: (customer: TraderCustomer) => void;
  onSaveAndAddAnother: (customer: TraderCustomer) => void;
}

const UP_DISCOMS = [
  { value: "DVVNL", label: "Dakshinanchal Vidyut Vitaran Nigam Limited (DVVNL)" },
  { value: "MVVNL", label: "Madhyanchal Vidyut Vitaran Nigam Limited (MVVNL)" },
  { value: "PVVNL", label: "Pashchimanchal Vidyut Vitaran Nigam Limited (PVVNL)" },
  { value: "PuVVNL", label: "Purvanchal Vidyut Vitaran Nigam Limited (PuVVNL)" },
  { value: "KESCO", label: "Kanpur Electricity Supply Company (KESCO)" },
];

const generateId = () => Math.random().toString(36).substr(2, 9);

const createEmptyMonth = (): TraderCustomerMonth => ({
  id: generateId(),
  month: "",
  totalBillAmount: 0,
  billedUnitsKwh: 0,
  tod1Kwh: 0,
  tod2Kwh: 0,
  tod3Kwh: 0,
  tod4Kwh: 0,
  avgDailyDemandKw: 0,
});

export function TraderManualOnboard({ onBack, onSave, onSaveAndAddAnother }: TraderManualOnboardProps) {
  const [customer, setCustomer] = useState<TraderCustomer>({
    id: generateId(),
    customerId: "",
    accountNumber: "",
    consumerName: "",
    state: "UP",
    discom: "",
    category: "Industrial",
    voltageLevel: "11",
    sanctionedLoadMw: 0,
    months: [createEmptyMonth()],
  });

  const [expandedMonths, setExpandedMonths] = useState<Set<string>>(new Set([customer.months[0].id]));

  const updateCustomer = (updates: Partial<TraderCustomer>) => {
    setCustomer(prev => ({ ...prev, ...updates }));
  };

  const updateMonth = (monthId: string, updates: Partial<TraderCustomerMonth>) => {
    setCustomer(prev => ({
      ...prev,
      months: prev.months.map(m => m.id === monthId ? { ...m, ...updates } : m),
    }));
  };

  const addMonth = () => {
    const newMonth = createEmptyMonth();
    setCustomer(prev => ({
      ...prev,
      months: [...prev.months, newMonth],
    }));
    setExpandedMonths(prev => new Set([...prev, newMonth.id]));
  };

  const removeMonth = (monthId: string) => {
    if (customer.months.length <= 1) {
      toast({ title: "Cannot remove", description: "At least one month is required", variant: "destructive" });
      return;
    }
    setCustomer(prev => ({
      ...prev,
      months: prev.months.filter(m => m.id !== monthId),
    }));
    setExpandedMonths(prev => {
      const next = new Set(prev);
      next.delete(monthId);
      return next;
    });
  };

  const toggleMonth = (monthId: string) => {
    setExpandedMonths(prev => {
      const next = new Set(prev);
      if (next.has(monthId)) {
        next.delete(monthId);
      } else {
        next.add(monthId);
      }
      return next;
    });
  };

  const handleFileUpload = (monthId: string, fileType: 'discom' | 'oa' | 'oaDaily', file: File | null) => {
    if (!file) return;
    const updates: Partial<TraderCustomerMonth> = {};
    if (fileType === 'discom') {
      updates.discomBillFile = file;
      updates.discomBillFilename = file.name;
    } else if (fileType === 'oa') {
      updates.oaBillFile = file;
      updates.oaBillFilename = file.name;
    } else {
      updates.oaDailyCsvFile = file;
      updates.oaDailyCsvFilename = file.name;
    }
    updateMonth(monthId, updates);
  };

  const validateCustomer = (): boolean => {
    if (!customer.customerId.trim()) {
      toast({ title: "Validation Error", description: "Customer ID is required", variant: "destructive" });
      return false;
    }
    if (!customer.consumerName.trim()) {
      toast({ title: "Validation Error", description: "Consumer Name is required", variant: "destructive" });
      return false;
    }
    if (!customer.discom) {
      toast({ title: "Validation Error", description: "DISCOM is required", variant: "destructive" });
      return false;
    }
    for (const month of customer.months) {
      if (!month.month) {
        toast({ title: "Validation Error", description: "All months must have a date selected", variant: "destructive" });
        return false;
      }
      if (month.tod1Kwh > 0 || month.tod2Kwh > 0 || month.tod3Kwh > 0 || month.tod4Kwh > 0) {
        if (month.totalBillAmount <= 0) {
          toast({ title: "Validation Error", description: "Total Bill Amount is required when TOD data is provided", variant: "destructive" });
          return false;
        }
      }
    }
    return true;
  };

  const handleSave = () => {
    if (validateCustomer()) {
      onSave(customer);
    }
  };

  const handleSaveAndAddAnother = () => {
    if (validateCustomer()) {
      onSaveAndAddAnother(customer);
      // Reset form
      setCustomer({
        id: generateId(),
        customerId: "",
        accountNumber: "",
        consumerName: "",
        state: "UP",
        discom: "",
        category: "Industrial",
        voltageLevel: "11",
        sanctionedLoadMw: 0,
        months: [createEmptyMonth()],
      });
      setExpandedMonths(new Set([customer.months[0].id]));
    }
  };

  return (
    <div className="max-w-4xl mx-auto p-6">
      {/* Header */}
      <div className="flex items-center gap-4 mb-6">
        <Button variant="ghost" size="icon" onClick={onBack}>
          <ArrowLeft className="w-5 h-5" />
        </Button>
        <div>
          <h1 className="text-2xl font-bold text-foreground">Add Customer Manually</h1>
          <p className="text-muted-foreground">Enter customer details and billing information</p>
        </div>
      </div>

      {/* Customer Metadata */}
      <Card className="mb-6">
        <CardHeader>
          <CardTitle className="text-lg">Customer Metadata</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label>Customer ID <span className="text-destructive">*</span></Label>
              <Input
                placeholder="e.g., CUST001"
                value={customer.customerId}
                onChange={(e) => updateCustomer({ customerId: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label>Account Number</Label>
              <Input
                placeholder="Optional"
                value={customer.accountNumber}
                onChange={(e) => updateCustomer({ accountNumber: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label>Consumer Name <span className="text-destructive">*</span></Label>
              <Input
                placeholder="e.g., ABC Industries Ltd"
                value={customer.consumerName}
                onChange={(e) => updateCustomer({ consumerName: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label>State</Label>
              <Select value={customer.state} onValueChange={(v) => updateCustomer({ state: v })}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="UP">Uttar Pradesh</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>DISCOM <span className="text-destructive">*</span></Label>
              <Select value={customer.discom} onValueChange={(v) => updateCustomer({ discom: v })}>
                <SelectTrigger>
                  <SelectValue placeholder="Select DISCOM" />
                </SelectTrigger>
                <SelectContent>
                  {UP_DISCOMS.map((d) => (
                    <SelectItem key={d.value} value={d.value}>{d.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Consumer Category</Label>
              <Select value={customer.category} onValueChange={(v) => updateCustomer({ category: v })}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Commercial">Commercial</SelectItem>
                  <SelectItem value="Industrial">Industrial</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Voltage Level (kV)</Label>
              <Select value={customer.voltageLevel} onValueChange={(v) => updateCustomer({ voltageLevel: v })}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="11">11 kV</SelectItem>
                  <SelectItem value="33">33 kV</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Sanctioned Load (MW)</Label>
              <Input
                type="number"
                step="0.1"
                min="0"
                placeholder="e.g., 2.5"
                value={customer.sanctionedLoadMw || ""}
                onChange={(e) => updateCustomer({ sanctionedLoadMw: parseFloat(e.target.value) || 0 })}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Monthly Inputs */}
      <Card className="mb-6">
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="text-lg">Monthly Inputs</CardTitle>
          <span className="text-sm text-muted-foreground">{customer.months.length} month(s) added</span>
        </CardHeader>
        <CardContent className="space-y-4">
          {customer.months.map((month, index) => (
            <Collapsible 
              key={month.id} 
              open={expandedMonths.has(month.id)}
              onOpenChange={() => toggleMonth(month.id)}
            >
              <div className="border rounded-lg">
                <CollapsibleTrigger asChild>
                  <div className="flex items-center justify-between p-4 cursor-pointer hover:bg-muted/50">
                    <div className="flex items-center gap-3">
                      {expandedMonths.has(month.id) ? (
                        <ChevronUp className="w-4 h-4" />
                      ) : (
                        <ChevronDown className="w-4 h-4" />
                      )}
                      <span className="font-medium">
                        {month.month ? new Date(month.month + "-01").toLocaleDateString('en-US', { month: 'long', year: 'numeric' }) : `Month ${index + 1}`}
                      </span>
                      {month.totalBillAmount > 0 && (
                        <span className="text-sm text-muted-foreground">
                          ₹{month.totalBillAmount.toLocaleString()}
                        </span>
                      )}
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={(e) => {
                        e.stopPropagation();
                        removeMonth(month.id);
                      }}
                      className="text-destructive hover:text-destructive"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </CollapsibleTrigger>
                <CollapsibleContent>
                  <div className="p-4 pt-0 border-t">
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                      <div className="space-y-2">
                        <Label>Month <span className="text-destructive">*</span></Label>
                        <MonthYearPicker
                          value={month.month}
                          onChange={(v) => updateMonth(month.id, { month: v })}
                          placeholder="Select month"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label>Total Bill Amount (₹) <span className="text-destructive">*</span></Label>
                        <Input
                          type="number"
                          min="0"
                          placeholder="e.g., 118500"
                          value={month.totalBillAmount || ""}
                          onChange={(e) => updateMonth(month.id, { totalBillAmount: parseFloat(e.target.value) || 0 })}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label>Billed Units (kWh)</Label>
                        <Input
                          type="number"
                          min="0"
                          placeholder="e.g., 64500"
                          value={month.billedUnitsKwh || ""}
                          onChange={(e) => updateMonth(month.id, { billedUnitsKwh: parseFloat(e.target.value) || 0 })}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label>TOD1 (kWh)</Label>
                        <Input
                          type="number"
                          min="0"
                          value={month.tod1Kwh || ""}
                          onChange={(e) => updateMonth(month.id, { tod1Kwh: parseFloat(e.target.value) || 0 })}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label>TOD2 (kWh)</Label>
                        <Input
                          type="number"
                          min="0"
                          value={month.tod2Kwh || ""}
                          onChange={(e) => updateMonth(month.id, { tod2Kwh: parseFloat(e.target.value) || 0 })}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label>TOD3 (kWh)</Label>
                        <Input
                          type="number"
                          min="0"
                          value={month.tod3Kwh || ""}
                          onChange={(e) => updateMonth(month.id, { tod3Kwh: parseFloat(e.target.value) || 0 })}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label>TOD4 (kWh)</Label>
                        <Input
                          type="number"
                          min="0"
                          value={month.tod4Kwh || ""}
                          onChange={(e) => updateMonth(month.id, { tod4Kwh: parseFloat(e.target.value) || 0 })}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label>Avg Daily Demand (kW)</Label>
                        <Input
                          type="number"
                          min="0"
                          placeholder="e.g., 450"
                          value={month.avgDailyDemandKw || ""}
                          onChange={(e) => updateMonth(month.id, { avgDailyDemandKw: parseFloat(e.target.value) || 0 })}
                        />
                      </div>
                    </div>

                    {/* File Uploads */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4">
                      <div className="space-y-2">
                        <Label className="text-sm">DISCOM Bill (PDF/CSV)</Label>
                        <div className="relative">
                          <Input
                            type="file"
                            accept=".pdf,.csv"
                            className="hidden"
                            id={`discom-${month.id}`}
                            onChange={(e) => handleFileUpload(month.id, 'discom', e.target.files?.[0] || null)}
                          />
                          <Button
                            variant="outline"
                            size="sm"
                            className="w-full justify-start"
                            onClick={() => document.getElementById(`discom-${month.id}`)?.click()}
                          >
                            {month.discomBillFilename ? (
                              <>
                                <FileText className="w-4 h-4 mr-2 text-blue-500" />
                                <span className="truncate">{month.discomBillFilename}</span>
                              </>
                            ) : (
                              <>
                                <Upload className="w-4 h-4 mr-2" />
                                Upload DISCOM
                              </>
                            )}
                          </Button>
                        </div>
                      </div>
                      <div className="space-y-2">
                        <Label className="text-sm">OA Bill (PDF/CSV)</Label>
                        <div className="relative">
                          <Input
                            type="file"
                            accept=".pdf,.csv"
                            className="hidden"
                            id={`oa-${month.id}`}
                            onChange={(e) => handleFileUpload(month.id, 'oa', e.target.files?.[0] || null)}
                          />
                          <Button
                            variant="outline"
                            size="sm"
                            className="w-full justify-start"
                            onClick={() => document.getElementById(`oa-${month.id}`)?.click()}
                          >
                            {month.oaBillFilename ? (
                              <>
                                <FileText className="w-4 h-4 mr-2 text-amber-500" />
                                <span className="truncate">{month.oaBillFilename}</span>
                              </>
                            ) : (
                              <>
                                <Upload className="w-4 h-4 mr-2" />
                                Upload OA
                              </>
                            )}
                          </Button>
                        </div>
                      </div>
                      <div className="space-y-2">
                        <Label className="text-sm">OA Daily CSV</Label>
                        <div className="relative">
                          <Input
                            type="file"
                            accept=".csv"
                            className="hidden"
                            id={`oadaily-${month.id}`}
                            onChange={(e) => handleFileUpload(month.id, 'oaDaily', e.target.files?.[0] || null)}
                          />
                          <Button
                            variant="outline"
                            size="sm"
                            className="w-full justify-start"
                            onClick={() => document.getElementById(`oadaily-${month.id}`)?.click()}
                          >
                            {month.oaDailyCsvFilename ? (
                              <>
                                <FileText className="w-4 h-4 mr-2 text-green-500" />
                                <span className="truncate">{month.oaDailyCsvFilename}</span>
                              </>
                            ) : (
                              <>
                                <Upload className="w-4 h-4 mr-2" />
                                Upload Daily
                              </>
                            )}
                          </Button>
                        </div>
                      </div>
                    </div>
                  </div>
                </CollapsibleContent>
              </div>
            </Collapsible>
          ))}

          <Button variant="outline" onClick={addMonth} className="w-full">
            <Plus className="w-4 h-4 mr-2" />
            Add Another Month
          </Button>
        </CardContent>
      </Card>

      {/* Action Buttons */}
      <div className="flex flex-col sm:flex-row gap-3 justify-end">
        <Button variant="outline" onClick={onBack}>
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back
        </Button>
        <Button variant="secondary" onClick={handleSaveAndAddAnother}>
          <Save className="w-4 h-4 mr-2" />
          Save & Add Another
        </Button>
        <Button onClick={handleSave}>
          <Save className="w-4 h-4 mr-2" />
          Save Customer
        </Button>
      </div>
    </div>
  );
}
