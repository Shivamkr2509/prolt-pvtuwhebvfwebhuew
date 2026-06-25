import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ArrowRight, ArrowLeft, Factory, Plus, Trash2, MapPin } from "lucide-react";
import { INDIAN_STATES, DISCOMS, VOLTAGE_LEVELS, ConsumerIndustry } from "@/lib/profileUtils";

interface IndustryFormData {
  industry_name: string;
  address: string;
  state: string;
  district: string;
  pin_code: string;
  division: string;
  sub_division: string;
  discom: string;
  voltage_level: string;
  sanctioned_load: string;
}

const emptyIndustry: IndustryFormData = {
  industry_name: '',
  address: '',
  state: '',
  district: '',
  pin_code: '',
  division: '',
  sub_division: '',
  discom: '',
  voltage_level: '',
  sanctioned_load: '',
};

interface IndustryDetailsStepProps {
  industries: IndustryFormData[];
  hasParentCompany: boolean;
  onUpdate: (industries: IndustryFormData[]) => void;
  onNext: () => void;
  onBack: () => void;
}

const IndustryDetailsStep = ({ 
  industries, 
  hasParentCompany, 
  onUpdate, 
  onNext, 
  onBack
}: IndustryDetailsStepProps) => {
  const [activeIndex, setActiveIndex] = useState(0);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const currentIndustry = industries[activeIndex] || emptyIndustry;

  const updateCurrentIndustry = (field: keyof IndustryFormData, value: string) => {
    const updated = [...industries];
    updated[activeIndex] = { ...currentIndustry, [field]: value };
    onUpdate(updated);
    if (errors[field]) {
      setErrors({ ...errors, [field]: '' });
    }
  };

  const addIndustry = () => {
    onUpdate([...industries, { ...emptyIndustry }]);
    setActiveIndex(industries.length);
  };

  const removeIndustry = (index: number) => {
    if (industries.length <= 1) return;
    const updated = industries.filter((_, i) => i !== index);
    onUpdate(updated);
    if (activeIndex >= updated.length) {
      setActiveIndex(updated.length - 1);
    }
  };

  const validate = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!currentIndustry.industry_name.trim()) {
      newErrors.industry_name = "Industry/Factory name is required";
    }
    if (!currentIndustry.address.trim()) {
      newErrors.address = "Address is required";
    }
    if (!currentIndustry.state) {
      newErrors.state = "State is required";
    }
    if (!currentIndustry.discom) {
      newErrors.discom = "DISCOM is required";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleNext = () => {
    if (validate()) {
      onNext();
    }
  };

  return (
    <div className="max-w-2xl mx-auto">
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2 text-sm text-muted-foreground mb-2">
            <span className="w-6 h-6 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-xs font-medium">3</span>
            <span>Step 3 of 7</span>
          </div>
          <CardTitle className="flex items-center gap-2">
            <Factory className="w-5 h-5" />
            Industry/Factory Details
          </CardTitle>
          <CardDescription>
            {hasParentCompany 
              ? "Add details for each of your industrial units" 
              : "Enter your industry/factory details"}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Industry Tabs (for multiple industries) */}
          {hasParentCompany && (
            <div className="flex flex-wrap gap-2 pb-4 border-b">
              {industries.map((ind, index) => (
                <Button
                  key={index}
                  variant={activeIndex === index ? "secondary" : "outline"}
                  size="sm"
                  onClick={() => setActiveIndex(index)}
                  className="gap-2"
                >
                  {ind.industry_name || `Industry ${index + 1}`}
                  {industries.length > 1 && (
                    <Trash2 
                      className="w-3 h-3 text-muted-foreground hover:text-destructive" 
                      onClick={(e) => {
                        e.stopPropagation();
                        removeIndustry(index);
                      }}
                    />
                  )}
                </Button>
              ))}
              <Button
                variant="ghost"
                size="sm"
                onClick={addIndustry}
                className="gap-1"
              >
                <Plus className="w-4 h-4" />
                Add Industry
              </Button>
            </div>
          )}

          {/* Industry Form */}
          <div className="grid gap-4">
            {/* Industry Name */}
            <div className="space-y-2">
              <Label htmlFor="industry_name">
                Industry/Factory Name <span className="text-destructive">*</span>
              </Label>
              <Input
                id="industry_name"
                placeholder="e.g., ABC Manufacturing Unit"
                value={currentIndustry.industry_name}
                onChange={(e) => updateCurrentIndustry('industry_name', e.target.value)}
                className={errors.industry_name ? "border-destructive" : ""}
              />
              {errors.industry_name && (
                <p className="text-sm text-destructive">{errors.industry_name}</p>
              )}
            </div>

            {/* Address */}
            <div className="space-y-2">
              <Label htmlFor="address" className="flex items-center gap-2">
                <MapPin className="w-4 h-4" />
                Full Address <span className="text-destructive">*</span>
              </Label>
              <Input
                id="address"
                placeholder="Street address, area, landmark"
                value={currentIndustry.address}
                onChange={(e) => updateCurrentIndustry('address', e.target.value)}
                className={errors.address ? "border-destructive" : ""}
              />
              {errors.address && (
                <p className="text-sm text-destructive">{errors.address}</p>
              )}
            </div>

            {/* State & District */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="state">
                  State <span className="text-destructive">*</span>
                </Label>
                <Select 
                  value={currentIndustry.state} 
                  onValueChange={(value) => updateCurrentIndustry('state', value)}
                >
                  <SelectTrigger className={errors.state ? "border-destructive" : ""}>
                    <SelectValue placeholder="Select state" />
                  </SelectTrigger>
                  <SelectContent>
                    {INDIAN_STATES.map((state) => (
                      <SelectItem key={state} value={state}>{state}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {errors.state && (
                  <p className="text-sm text-destructive">{errors.state}</p>
                )}
              </div>
              <div className="space-y-2">
                <Label htmlFor="district">District</Label>
                <Input
                  id="district"
                  placeholder="Enter district"
                  value={currentIndustry.district}
                  onChange={(e) => updateCurrentIndustry('district', e.target.value)}
                />
              </div>
            </div>

            {/* Pin Code & Division */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label htmlFor="pin_code">Pin Code</Label>
                <Input
                  id="pin_code"
                  placeholder="6-digit pin"
                  value={currentIndustry.pin_code}
                  onChange={(e) => {
                    const value = e.target.value.replace(/\D/g, '').slice(0, 6);
                    updateCurrentIndustry('pin_code', value);
                  }}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="division">Division</Label>
                <Input
                  id="division"
                  placeholder="Division name"
                  value={currentIndustry.division}
                  onChange={(e) => updateCurrentIndustry('division', e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="sub_division">Sub Division</Label>
                <Input
                  id="sub_division"
                  placeholder="Sub division"
                  value={currentIndustry.sub_division}
                  onChange={(e) => updateCurrentIndustry('sub_division', e.target.value)}
                />
              </div>
            </div>

            {/* DISCOM */}
            <div className="space-y-2">
              <Label htmlFor="discom">
                DISCOM <span className="text-destructive">*</span>
              </Label>
              <Select 
                value={currentIndustry.discom} 
                onValueChange={(value) => updateCurrentIndustry('discom', value)}
              >
                <SelectTrigger className={errors.discom ? "border-destructive" : ""}>
                  <SelectValue placeholder="Select your DISCOM" />
                </SelectTrigger>
                <SelectContent>
                  {DISCOMS.map((discom) => (
                    <SelectItem key={discom} value={discom}>{discom}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.discom && (
                <p className="text-sm text-destructive">{errors.discom}</p>
              )}
            </div>

            {/* Voltage Level & Sanctioned Load */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="voltage_level">Voltage Level</Label>
                <Select 
                  value={currentIndustry.voltage_level} 
                  onValueChange={(value) => updateCurrentIndustry('voltage_level', value)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select voltage" />
                  </SelectTrigger>
                  <SelectContent>
                    {VOLTAGE_LEVELS.map((level) => (
                      <SelectItem key={level} value={level}>{level}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="sanctioned_load">Sanctioned Load (kVA)</Label>
                <Input
                  id="sanctioned_load"
                  placeholder="e.g., 500"
                  value={currentIndustry.sanctioned_load}
                  onChange={(e) => updateCurrentIndustry('sanctioned_load', e.target.value)}
                />
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="flex flex-col sm:flex-row gap-3 pt-4">
            <Button 
              variant="ghost" 
              onClick={onBack}
              className="sm:w-auto"
            >
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back
            </Button>
            <div className="flex-1" />
            <Button 
              onClick={handleNext}
              className="sm:w-auto gap-2"
            >
              Continue
              <ArrowRight className="w-4 h-4" />
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default IndustryDetailsStep;
