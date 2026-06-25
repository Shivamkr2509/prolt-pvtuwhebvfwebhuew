import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ProfileEditForm } from "./ProfileEditForm";
import { TraderInfoFormData } from "./types";
import { cn } from "@/lib/utils";

interface TraderInfoEditFormProps {
  initialData: TraderInfoFormData;
  onBack: () => void;
  onSave: (data: TraderInfoFormData) => Promise<void>;
}

export const TraderInfoEditForm = ({
  initialData,
  onBack,
  onSave,
}: TraderInfoEditFormProps) => {
  const [formData, setFormData] = useState<TraderInfoFormData>(initialData);
  const [originalData] = useState<TraderInfoFormData>(initialData);
  const [modifiedFields, setModifiedFields] = useState<Set<string>>(new Set());
  const [savedFields, setSavedFields] = useState<Set<string>>(new Set());
  const [isSaving, setIsSaving] = useState(false);

  const handleFieldChange = (field: keyof TraderInfoFormData, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    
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

  const getFieldClassName = (field: keyof TraderInfoFormData) => {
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

  return (
    <ProfileEditForm
      title="Prolt RM Details"
      onBack={onBack}
      onSave={handleSave}
      isSaving={isSaving}
      hasChanges={modifiedFields.size > 0}
    >
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* RM Name */}
        <div className="space-y-2">
          <Label>RM Name *</Label>
          <Input
            value={formData.traderRM}
            onChange={(e) => handleFieldChange("traderRM", e.target.value)}
            className={cn("transition-all duration-300", getFieldClassName("traderRM"))}
            placeholder="Relationship Manager name"
          />
        </div>

        {/* Email */}
        <div className="space-y-2">
          <Label>Email</Label>
          <Input
            type="email"
            value={formData.traderEmail}
            onChange={(e) => handleFieldChange("traderEmail", e.target.value)}
            className={cn("transition-all duration-300", getFieldClassName("traderEmail"))}
            placeholder="rm@prolt.in"
          />
        </div>

        {/* Phone */}
        <div className="space-y-2">
          <Label>Phone</Label>
          <Input
            value={formData.traderPhone}
            onChange={(e) => handleFieldChange("traderPhone", e.target.value)}
            className={cn("transition-all duration-300", getFieldClassName("traderPhone"))}
            placeholder="+91 9876543210"
          />
        </div>

        {/* WhatsApp */}
        <div className="space-y-2">
          <Label>WhatsApp Number</Label>
          <Input
            value={formData.traderWhatsapp}
            onChange={(e) => handleFieldChange("traderWhatsapp", e.target.value)}
            className={cn("transition-all duration-300", getFieldClassName("traderWhatsapp"))}
            placeholder="+91 9876543210"
          />
        </div>
      </div>
    </ProfileEditForm>
  );
};
