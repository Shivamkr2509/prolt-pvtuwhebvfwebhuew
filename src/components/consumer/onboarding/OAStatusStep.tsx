import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ArrowRight, ArrowLeft, Zap, Building2, User, Phone, Mail, Gauge } from "lucide-react";

interface OAStatusStepProps {
  data: {
    uses_open_access: boolean | null;
    oa_duration: string;
    trader_company_name: string;
    trader_contact_name: string;
    trader_contact_phone: string;
    trader_contact_email: string;
    discom_meter_number: string;
  };
  onUpdate: (data: Partial<OAStatusStepProps['data']>) => void;
  onNext: () => void;
  onBack: () => void;
}

const OA_DURATION_OPTIONS = [
  { value: '< 6 months', label: 'Less than 6 months' },
  { value: '6-12 months', label: '6-12 months' },
  { value: '1 year', label: '1 year or more' },
];

const OAStatusStep = ({ data, onUpdate, onNext, onBack }: OAStatusStepProps) => {
  const [errors, setErrors] = useState<Record<string, string>>({});

  const handleOAChoice = (value: string) => {
    const usesOA = value === 'yes';
    onUpdate({ 
      uses_open_access: usesOA,
      oa_duration: usesOA ? data.oa_duration : '',
      trader_company_name: usesOA ? data.trader_company_name : '',
      trader_contact_name: usesOA ? data.trader_contact_name : '',
      trader_contact_phone: usesOA ? data.trader_contact_phone : '',
      trader_contact_email: usesOA ? data.trader_contact_email : '',
    });
    setErrors({});
  };

  const validate = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (data.uses_open_access === null) {
      newErrors.oa = "Please select whether you use Open Access";
    }

    if (data.uses_open_access === true && !data.oa_duration) {
      newErrors.oa_duration = "Please select how long you've been on OA";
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
    <div className="max-w-xl mx-auto">
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2 text-sm text-muted-foreground mb-2">
            <span className="w-6 h-6 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-xs font-medium">4</span>
            <span>Step 4 of 7</span>
          </div>
          <CardTitle className="flex items-center gap-2">
            <Zap className="w-5 h-5" />
            Open Access (OA) Status
          </CardTitle>
          <CardDescription>
            Tell us about your Open Access usage and energy metering
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* OA Choice */}
          <div className="space-y-4">
            <Label>Do you currently use Open Access? <span className="text-destructive">*</span></Label>
            <RadioGroup
              value={data.uses_open_access === null ? '' : data.uses_open_access ? 'yes' : 'no'}
              onValueChange={handleOAChoice}
              className="space-y-3"
            >
              <div className={`flex items-center space-x-3 p-4 rounded-lg border transition-colors ${data.uses_open_access === true ? 'bg-primary/5 border-primary' : 'bg-background'}`}>
                <RadioGroupItem value="yes" id="oa-yes" />
                <Label htmlFor="oa-yes" className="flex-1 cursor-pointer">
                  <div className="font-medium">Yes, I use Open Access</div>
                  <p className="text-sm text-muted-foreground">I have an existing OA arrangement</p>
                </Label>
              </div>
              <div className={`flex items-center space-x-3 p-4 rounded-lg border transition-colors ${data.uses_open_access === false ? 'bg-primary/5 border-primary' : 'bg-background'}`}>
                <RadioGroupItem value="no" id="oa-no" />
                <Label htmlFor="oa-no" className="flex-1 cursor-pointer">
                  <div className="font-medium">No, I don't use Open Access</div>
                  <p className="text-sm text-muted-foreground">I'm interested in exploring OA options</p>
                </Label>
              </div>
            </RadioGroup>
            {errors.oa && (
              <p className="text-sm text-destructive">{errors.oa}</p>
            )}
          </div>

          {/* OA Details (if Yes) */}
          {data.uses_open_access === true && (
            <div className="space-y-6 animate-in fade-in slide-in-from-top-2 duration-200">
              {/* Duration */}
              <div className="space-y-2">
                <Label htmlFor="oa_duration">
                  How long have you been on OA? <span className="text-destructive">*</span>
                </Label>
                <Select
                  value={data.oa_duration}
                  onValueChange={(value) => {
                    onUpdate({ oa_duration: value });
                    if (errors.oa_duration) setErrors({ ...errors, oa_duration: '' });
                  }}
                >
                  <SelectTrigger className={errors.oa_duration ? "border-destructive" : ""}>
                    <SelectValue placeholder="Select duration" />
                  </SelectTrigger>
                  <SelectContent>
                    {OA_DURATION_OPTIONS.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {errors.oa_duration && (
                  <p className="text-sm text-destructive">{errors.oa_duration}</p>
                )}
              </div>

              {/* Trader Information */}
              <div className="pt-4 border-t">
                <div className="flex items-center gap-2 mb-4">
                  <Building2 className="w-4 h-4 text-muted-foreground" />
                  <Label className="font-medium">Current Trader Information (Optional)</Label>
                </div>
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="trader_company" className="text-sm text-muted-foreground">Trader Company Name</Label>
                    <Input
                      id="trader_company"
                      placeholder="e.g., ABC Energy Trading Pvt Ltd"
                      value={data.trader_company_name}
                      onChange={(e) => onUpdate({ trader_company_name: e.target.value })}
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="trader_contact" className="flex items-center gap-1 text-sm text-muted-foreground">
                        <User className="w-3 h-3" />
                        RM / Contact Name
                      </Label>
                      <Input
                        id="trader_contact"
                        placeholder="Contact person name"
                        value={data.trader_contact_name}
                        onChange={(e) => onUpdate({ trader_contact_name: e.target.value })}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="trader_phone" className="flex items-center gap-1 text-sm text-muted-foreground">
                        <Phone className="w-3 h-3" />
                        Phone / Email
                      </Label>
                      <Input
                        id="trader_phone"
                        placeholder="Phone or email"
                        value={data.trader_contact_phone}
                        onChange={(e) => onUpdate({ trader_contact_phone: e.target.value })}
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* DISCOM Meter Number */}
          <div className="pt-4 border-t">
            <div className="flex items-center gap-2 mb-4">
              <Gauge className="w-4 h-4 text-muted-foreground" />
              <Label className="font-medium">DISCOM Meter Number</Label>
            </div>
            <div className="space-y-2">
              <Input
                placeholder="Enter your DISCOM meter number"
                value={data.discom_meter_number}
                onChange={(e) => onUpdate({ discom_meter_number: e.target.value.toUpperCase() })}
                className="font-mono"
              />
              <p className="text-xs text-muted-foreground">
                This meter number will be used to fetch your consumption readings for the dashboard
              </p>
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

export default OAStatusStep;
