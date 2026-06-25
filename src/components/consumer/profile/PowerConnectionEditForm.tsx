import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { ProfileEditForm } from "./ProfileEditForm";
import { PowerConnectionFormData } from "./types";
import { SUPPLY_VOLTAGES, getDiscomsForState } from "@/lib/profileUtils";
import { cn } from "@/lib/utils";

const STATE_DISCOM_MAP: Record<string, string[]> = {
  "Uttar Pradesh": ["UPPCL", "DVVNL", "MVVNL", "PVVNL", "KESCO", "Noida Power"],
  "Maharashtra": ["MSEDCL", "BEST", "Tata Power Mumbai", "Adani Electricity Mumbai"],
  "Gujarat": ["UGVCL", "PGVCL", "MGVCL", "DGVCL", "Torrent Power"],
  "Rajasthan": ["JVVNL", "AVVNL", "JdVVNL"],
  "Tamil Nadu": ["TANGEDCO"],
  "Karnataka": ["BESCOM", "MESCOM", "CESC", "HESCOM", "GESCOM"],
  "Andhra Pradesh": ["APSPDCL", "APEPDCL"],
  "Telangana": ["TSSPDCL", "TSNPDCL"],
  "Madhya Pradesh": ["MPMKVVCL", "MPPKVVCL"],
  "Punjab": ["PSPCL"],
  "Haryana": ["UHBVN", "DHBVN"],
  "West Bengal": ["WBSEDCL", "CESC Kolkata"],
  "Bihar": ["SBPDCL", "NBPDCL"],
  "Odisha": ["TPCODL", "TPNODL", "TPSODL", "TPWODL"],
  "Jharkhand": ["JBVNL"],
  "Chhattisgarh": ["CSPDCL"],
  "Assam": ["APDCL"],
  "Kerala": ["KSEB"],
  "Delhi": ["BSES Rajdhani", "BSES Yamuna", "Tata Power Delhi", "NDPL"],
};

const AVAILABLE_STATES = Object.keys(STATE_DISCOM_MAP);

interface PowerConnectionEditFormProps {
  initialData: PowerConnectionFormData;
  onBack: () => void;
  onSave: (data: PowerConnectionFormData) => Promise<void>;
}

export const PowerConnectionEditForm = ({
  initialData,
  onBack,
  onSave,
}: PowerConnectionEditFormProps) => {
  const [formData, setFormData] = useState<PowerConnectionFormData>(initialData);
  const [originalData] = useState<PowerConnectionFormData>(initialData);
  const [modifiedFields, setModifiedFields] = useState<Set<string>>(new Set());
  const [savedFields, setSavedFields] = useState<Set<string>>(new Set());
  const [isSaving, setIsSaving] = useState(false);

  const handleFieldChange = (field: keyof PowerConnectionFormData, value: string | boolean) => {
    setFormData((prev) => {
      const updated = { ...prev, [field]: value };
      // Reset DISCOM when state changes
      if (field === "state") {
        updated.discom = "";
      }
      return updated;
    });
    
    if (originalData[field] !== value) {
      setModifiedFields((prev) => new Set(prev).add(field));
    } else {
      setModifiedFields((prev) => {
        const next = new Set(prev);
        next.delete(field);
        return next;
      });
    }
  };

  const getFieldClassName = (field: keyof PowerConnectionFormData) => {
    if (savedFields.has(field)) {
      return "border-success bg-success/10 ring-2 ring-success/20";
    }
    if (modifiedFields.has(field)) {
      return "border-warning bg-warning/10 ring-2 ring-warning/20";
    }
    return "";
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      await onSave(formData);
      setSavedFields(new Set(modifiedFields));
      setModifiedFields(new Set());
      setTimeout(() => {
        setSavedFields(new Set());
        onBack();
      }, 1500);
    } catch (error) {
      console.error("Failed to save:", error);
    } finally {
      setIsSaving(false);
    }
  };

  const availableDiscoms = formData.state ? STATE_DISCOM_MAP[formData.state] || [] : [];

  return (
    <ProfileEditForm
      title="Power Connection"
      onBack={onBack}
      onSave={handleSave}
      isSaving={isSaving}
      hasChanges={modifiedFields.size > 0}
    >
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* State */}
        <div className="space-y-2">
          <Label>State *</Label>
          <Select
            value={formData.state}
            onValueChange={(value) => handleFieldChange("state", value)}
          >
            <SelectTrigger className={cn("transition-all duration-300", getFieldClassName("state"))}>
              <SelectValue placeholder="Select state" />
            </SelectTrigger>
            <SelectContent>
              {AVAILABLE_STATES.map((state) => (
                <SelectItem key={state} value={state}>{state}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* DISCOM */}
        <div className="space-y-2">
          <Label>DISCOM *</Label>
          <Select
            value={formData.discom}
            onValueChange={(value) => handleFieldChange("discom", value)}
            disabled={!formData.state}
          >
            <SelectTrigger className={cn("transition-all duration-300", getFieldClassName("discom"))}>
              <SelectValue placeholder={formData.state ? "Select DISCOM" : "Select state first"} />
            </SelectTrigger>
            <SelectContent>
              {availableDiscoms.map((discom) => (
                <SelectItem key={discom} value={discom}>{discom}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Voltage Level */}
        <div className="space-y-2">
          <Label>Supply Voltage</Label>
          <Select
            value={formData.voltageLevel}
            onValueChange={(value) => handleFieldChange("voltageLevel", value)}
          >
            <SelectTrigger className={cn("transition-all duration-300", getFieldClassName("voltageLevel"))}>
              <SelectValue placeholder="Select voltage" />
            </SelectTrigger>
            <SelectContent>
              {SUPPLY_VOLTAGES.map((v) => (
                <SelectItem key={v} value={v}>{v}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Tariff */}
        <div className="space-y-2">
          <Label>Tariff Category</Label>
          <Input
            value={formData.tariff}
            onChange={(e) => handleFieldChange("tariff", e.target.value)}
            className={cn("transition-all duration-300", getFieldClassName("tariff"))}
            placeholder="e.g., HT-1, LT-2"
          />
        </div>

        {/* Sanctioned Load */}
        <div className="space-y-2">
          <Label>Sanctioned Load (kVA)</Label>
          <Input
            value={formData.sanctionedLoad}
            onChange={(e) => handleFieldChange("sanctionedLoad", e.target.value)}
            className={cn("transition-all duration-300", getFieldClassName("sanctionedLoad"))}
            placeholder="e.g., 500"
          />
        </div>

        {/* Meter Number */}
        <div className="space-y-2">
          <Label>Meter Number</Label>
          <Input
            value={formData.meterNumber}
            onChange={(e) => handleFieldChange("meterNumber", e.target.value)}
            className={cn("transition-all duration-300", getFieldClassName("meterNumber"))}
            placeholder="DISCOM meter number"
          />
        </div>

        {/* Account Number */}
        <div className="space-y-2">
          <Label>Account Number</Label>
          <Input
            value={formData.accountNumber}
            onChange={(e) => handleFieldChange("accountNumber", e.target.value)}
            className={cn("transition-all duration-300", getFieldClassName("accountNumber"))}
            placeholder="DISCOM account/consumer number"
          />
        </div>

        {/* Open Access Toggle */}
        <div className="space-y-2 md:col-span-2">
          <div className="flex items-center justify-between p-4 rounded-lg border border-border bg-muted/30">
            <div>
              <Label className="text-base">Open Access Status</Label>
              <p className="text-sm text-muted-foreground mt-1">
                Enable if you purchase power through Open Access
              </p>
            </div>
            <Switch
              checked={formData.usesOpenAccess}
              onCheckedChange={(checked) => handleFieldChange("usesOpenAccess", checked)}
            />
          </div>
        </div>
      </div>
    </ProfileEditForm>
  );
};
