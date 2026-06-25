import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ProfileEditForm } from "./ProfileEditForm";
import { PrimaryDetailsFormData } from "./types";
import { INDIAN_STATES, getDistrictsForState, getCitiesForState } from "@/lib/profileUtils";
import { cn } from "@/lib/utils";
import { Phone, Mail } from "lucide-react";

interface PrimaryDetailsEditFormProps {
  initialData: PrimaryDetailsFormData;
  onBack: () => void;
  onSave: (data: PrimaryDetailsFormData) => Promise<void>;
}

export const PrimaryDetailsEditForm = ({
  initialData,
  onBack,
  onSave,
}: PrimaryDetailsEditFormProps) => {
  const [formData, setFormData] = useState<PrimaryDetailsFormData>(initialData);
  const [originalData] = useState<PrimaryDetailsFormData>(initialData);
  const [modifiedFields, setModifiedFields] = useState<Set<string>>(new Set());
  const [savedFields, setSavedFields] = useState<Set<string>>(new Set());
  const [isSaving, setIsSaving] = useState(false);

  const handleFieldChange = (field: keyof PrimaryDetailsFormData, value: string) => {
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

  const getFieldClassName = (field: keyof PrimaryDetailsFormData) => {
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

  const availableDistricts = formData.state ? getDistrictsForState(formData.state) : [];
  const availableCities = formData.state ? getCitiesForState(formData.state) : [];

  return (
    <ProfileEditForm
      title="Primary Details"
      onBack={onBack}
      onSave={handleSave}
      isSaving={isSaving}
      hasChanges={modifiedFields.size > 0}
    >
      {/* Contact Information - 3 columns x 2 rows */}
      <div className="space-y-6">
        <div>
          <h3 className="text-sm font-medium text-muted-foreground mb-4">Contact Information</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label>Company Name *</Label>
              <Input
                value={formData.companyName}
                onChange={(e) => handleFieldChange("companyName", e.target.value)}
                className={cn("transition-all duration-300", getFieldClassName("companyName"))}
                placeholder="Enter company name"
              />
            </div>

            <div className="space-y-2">
              <Label>Contact Person Name *</Label>
              <Input
                value={formData.contactPersonName}
                onChange={(e) => handleFieldChange("contactPersonName", e.target.value)}
                className={cn("transition-all duration-300", getFieldClassName("contactPersonName"))}
                placeholder="Full name"
              />
            </div>

            <div className="space-y-2">
              <Label className="flex items-center gap-2">
                <Phone className="w-3.5 h-3.5" />
                Primary Mobile *
              </Label>
              <Input
                value={formData.primaryMobile}
                onChange={(e) => handleFieldChange("primaryMobile", e.target.value)}
                className={cn("transition-all duration-300", getFieldClassName("primaryMobile"))}
                placeholder="+91 9876543210"
              />
            </div>

            <div className="space-y-2">
              <Label>Alternate Mobile</Label>
              <Input
                value={formData.alternateMobile}
                onChange={(e) => handleFieldChange("alternateMobile", e.target.value)}
                className={cn("transition-all duration-300", getFieldClassName("alternateMobile"))}
                placeholder="Optional"
              />
            </div>

            <div className="space-y-2">
              <Label className="flex items-center gap-2">
                <Mail className="w-3.5 h-3.5" />
                Primary Email *
              </Label>
              <Input
                type="email"
                value={formData.primaryEmail}
                onChange={(e) => handleFieldChange("primaryEmail", e.target.value)}
                className={cn("transition-all duration-300", getFieldClassName("primaryEmail"))}
                placeholder="contact@company.com"
              />
            </div>

            <div className="space-y-2">
              <Label>Alternate Email</Label>
              <Input
                type="email"
                value={formData.alternateEmail}
                onChange={(e) => handleFieldChange("alternateEmail", e.target.value)}
                className={cn("transition-all duration-300", getFieldClassName("alternateEmail"))}
                placeholder="Optional"
              />
            </div>
          </div>
        </div>

        {/* Address Information - 7 columns x 2 rows */}
        <div>
          <h3 className="text-sm font-medium text-muted-foreground mb-4">Address Information</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-4">
            <div className="space-y-2">
              <Label>Country</Label>
              <Input
                value={formData.country || "India"}
                className="bg-muted"
                disabled
              />
            </div>

            <div className="space-y-2">
              <Label>State *</Label>
              <Select
                value={formData.state}
                onValueChange={(value) => handleFieldChange("state", value)}
              >
                <SelectTrigger className={cn("transition-all duration-300", getFieldClassName("state"))}>
                  <SelectValue placeholder="Select" />
                </SelectTrigger>
                <SelectContent>
                  {INDIAN_STATES.map((state) => (
                    <SelectItem key={state} value={state}>{state}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>District</Label>
              <Select
                value={formData.district}
                onValueChange={(value) => handleFieldChange("district", value)}
                disabled={!formData.state}
              >
                <SelectTrigger className={cn("transition-all duration-300", getFieldClassName("district"))}>
                  <SelectValue placeholder="Select" />
                </SelectTrigger>
                <SelectContent>
                  {availableDistricts.map((district) => (
                    <SelectItem key={district} value={district}>{district}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>City *</Label>
              <Select
                value={formData.city}
                onValueChange={(value) => handleFieldChange("city", value)}
                disabled={!formData.state}
              >
                <SelectTrigger className={cn("transition-all duration-300", getFieldClassName("city"))}>
                  <SelectValue placeholder="Select" />
                </SelectTrigger>
                <SelectContent>
                  {availableCities.map((city) => (
                    <SelectItem key={city} value={city}>{city}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Pincode *</Label>
              <Input
                value={formData.pincode}
                onChange={(e) => handleFieldChange("pincode", e.target.value)}
                className={cn("transition-all duration-300", getFieldClassName("pincode"))}
                placeholder="6 digits"
                maxLength={6}
              />
            </div>

            <div className="space-y-2">
              <Label>Locality</Label>
              <Input
                value={formData.locality}
                onChange={(e) => handleFieldChange("locality", e.target.value)}
                className={cn("transition-all duration-300", getFieldClassName("locality"))}
                placeholder="Locality"
              />
            </div>

            <div className="space-y-2">
              <Label>Area/Street</Label>
              <Input
                value={formData.areaStreet}
                onChange={(e) => handleFieldChange("areaStreet", e.target.value)}
                className={cn("transition-all duration-300", getFieldClassName("areaStreet"))}
                placeholder="Street"
              />
            </div>

            <div className="space-y-2 md:col-span-2 lg:col-span-3">
              <Label>Building No/Floor *</Label>
              <Input
                value={formData.buildingNoFloor}
                onChange={(e) => handleFieldChange("buildingNoFloor", e.target.value)}
                className={cn("transition-all duration-300", getFieldClassName("buildingNoFloor"))}
                placeholder="Building/Floor details"
              />
            </div>
          </div>
        </div>
      </div>
    </ProfileEditForm>
  );
};
