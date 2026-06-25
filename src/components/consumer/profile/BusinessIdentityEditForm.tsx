import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { ProfileEditForm } from "./ProfileEditForm";
import { BusinessIdentityFormData } from "./types";
import { GlowPillBadge } from "./GlowPillBadge";
import { cn } from "@/lib/utils";
import { CheckCircle2, Loader2 } from "lucide-react";

interface BusinessIdentityEditFormProps {
  initialData: BusinessIdentityFormData;
  onBack: () => void;
  onSave: (data: BusinessIdentityFormData) => Promise<void>;
}

export const BusinessIdentityEditForm = ({
  initialData,
  onBack,
  onSave,
}: BusinessIdentityEditFormProps) => {
  const [formData, setFormData] = useState<BusinessIdentityFormData>(initialData);
  const [originalData] = useState<BusinessIdentityFormData>(initialData);
  const [modifiedFields, setModifiedFields] = useState<Set<string>>(new Set());
  const [savedFields, setSavedFields] = useState<Set<string>>(new Set());
  const [isSaving, setIsSaving] = useState(false);
  const [isVerifyingGST, setIsVerifyingGST] = useState(false);

  const handleFieldChange = (field: keyof BusinessIdentityFormData, value: string | boolean) => {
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

  const getFieldClassName = (field: keyof BusinessIdentityFormData) => {
    if (savedFields.has(field)) {
      return "border-success bg-success/10 ring-2 ring-success/20";
    }
    if (modifiedFields.has(field)) {
      return "border-warning bg-warning/10 ring-2 ring-warning/20";
    }
    return "";
  };

  const handleVerifyGST = async () => {
    if (!formData.gstin || formData.gstin.length < 15) {
      return;
    }
    setIsVerifyingGST(true);
    try {
      // Simulate GST verification
      await new Promise((resolve) => setTimeout(resolve, 1500));
      handleFieldChange("gstVerified", true);
    } finally {
      setIsVerifyingGST(false);
    }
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
      title="Business Identity"
      onBack={onBack}
      onSave={handleSave}
      isSaving={isSaving}
      hasChanges={modifiedFields.size > 0}
    >
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* GSTIN */}
        <div className="space-y-2 md:col-span-2">
          <Label className="flex items-center gap-2">
            GSTIN
            {formData.gstVerified && (
              <GlowPillBadge variant="success">Verified</GlowPillBadge>
            )}
          </Label>
          <div className="flex gap-2">
            <Input
              value={formData.gstin}
              onChange={(e) => handleFieldChange("gstin", e.target.value.toUpperCase())}
              className={cn("transition-all duration-300 flex-1", getFieldClassName("gstin"))}
              placeholder="22AAAAA0000A1Z5"
              maxLength={15}
            />
            {!formData.gstVerified && (
              <Button
                type="button"
                variant="outline"
                onClick={handleVerifyGST}
                disabled={isVerifyingGST || !formData.gstin || formData.gstin.length < 15}
                className="gap-2"
              >
                {isVerifyingGST ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <CheckCircle2 className="w-4 h-4" />
                )}
                Verify
              </Button>
            )}
          </div>
        </div>

        {/* PAN */}
        <div className="space-y-2 md:col-span-2">
          <Label>PAN Number</Label>
          <Input
            value={formData.pan}
            onChange={(e) => handleFieldChange("pan", e.target.value.toUpperCase())}
            className={cn("transition-all duration-300", getFieldClassName("pan"))}
            placeholder="ABCDE1234F"
            maxLength={10}
          />
        </div>
      </div>
    </ProfileEditForm>
  );
};
