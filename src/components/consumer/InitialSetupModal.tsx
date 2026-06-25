import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Building2, MapPin, Loader2, User, Phone } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { STATE_DISCOM_MAP } from "@/lib/onboardingConfig";
import { Checkbox } from "@/components/ui/checkbox";

const INDIAN_STATES = ["Uttar Pradesh"];

interface InitialSetupModalProps {
  open: boolean;
  onComplete: () => void;
}

export const InitialSetupModal = ({ open, onComplete }: InitialSetupModalProps) => {
  const [isLoading, setIsLoading] = useState(false);
  const [formData, setFormData] = useState({
    companyName: "",
    addressLine: "",
    addressLine2: "",
    state: "Uttar Pradesh",
    city: "",
    pinCode: "",
    discom: "",
    contactName: "",
    alternatePhone: "",
  });
  // Prototype: customer auth account values are auto-filled (locked).
  const prefilledName = "Rajesh Kumar";
  const prefilledPhone = "+91 9876543210";
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [consentChecked, setConsentChecked] = useState(false);


  const availableDiscoms = formData.state ? (STATE_DISCOM_MAP[formData.state] || []) : [];

  const validate = () => {
    const newErrors: Record<string, string> = {};
    if (!formData.companyName.trim()) newErrors.companyName = "Company name is required";
    if (!formData.addressLine.trim()) newErrors.addressLine = "Address is required";
    if (!formData.state) newErrors.state = "State is required";
    if (!formData.city.trim()) newErrors.city = "City is required";
    if (!formData.pinCode || !/^\d{6}$/.test(formData.pinCode)) newErrors.pinCode = "Enter a valid 6-digit pin code";
    if (!formData.discom) newErrors.discom = "DISCOM is required";
    if (formData.alternatePhone && !/^\d{10}$/.test(formData.alternatePhone)) newErrors.alternatePhone = "Enter a valid 10-digit phone number";
    if (!consentChecked) newErrors.consent = "You must agree to the Terms of Use and Privacy Policy to continue.";
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const isFormValid = formData.companyName.trim() && formData.addressLine.trim() && formData.state && formData.city.trim() && /^\d{6}$/.test(formData.pinCode) && formData.discom && consentChecked;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    setIsLoading(true);
    try {
      // Always persist the form data so downstream onboarding flow (Dashboard
      // tracker + /request-status) can consume it consistently in the prototype.
      const persisted = {
        ...formData,
        prefilledName,
        prefilledPhone,
      };
      localStorage.setItem("initialSetupData", JSON.stringify(persisted));
      localStorage.setItem("initialSetupCompleted", "true");

      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        const timestamp = Date.now().toString(36).toUpperCase();
        const random = Math.random().toString(36).substring(2, 5).toUpperCase();
        const customerId = `PROLT-C-${timestamp}${random}`;

        const { data: profile, error: profileError } = await supabase
          .from("consumer_profiles")
          .insert({
            user_id: user.id,
            customer_id: customerId,
            full_name: formData.companyName,
            email: user.email || "",
            phone: formData.alternatePhone || "",
          })
          .select()
          .single();

        if (profileError) throw profileError;

        if (profile) {
          const { error: industryError } = await supabase
            .from("consumer_industries")
            .insert({
              profile_id: profile.id,
              industry_name: formData.companyName,
              address: formData.addressLine,
              state: formData.state,
              city_town: formData.city,
              pin_code: formData.pinCode,
              discom: formData.discom,
              is_primary: true,
              contact_name: formData.contactName || null,
              contact_alternate_phone: formData.alternatePhone || null,
            });

          if (industryError) throw industryError;
        }
      }

      toast.success("Request submitted! Our sales team will contact you soon.");
      onComplete();
    } catch (err: any) {
      console.error("Setup error:", err);
      // Even on backend errors, allow the prototype flow to continue.
      toast.success("Request submitted! Our sales team will contact you soon.");
      onComplete();
    } finally {
      setIsLoading(false);
    }
  };


  const updateField = (field: string, value: string) => {
    setFormData((prev) => {
      const updated = { ...prev, [field]: value };
      // Reset discom when state changes
      if (field === 'state') updated.discom = '';
      return updated;
    });
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: "" }));
  };

  return (
    <Dialog open={open} onOpenChange={() => {}}>
      <DialogContent
        className="sm:max-w-lg [&>button]:hidden"
        onInteractOutside={(e) => e.preventDefault()}
        onEscapeKeyDown={(e) => e.preventDefault()}
      >
        <DialogHeader className="text-center pb-2">
          <DialogTitle className="text-xl font-semibold">Request Prolt Meter Installation</DialogTitle>
          <DialogDescription className="text-sm text-muted-foreground mt-1">
            Please share your company details so our sales team can connect with you and process your installation request.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Prefilled user info (read-only) */}
          <div className="space-y-2">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="flex items-center gap-1.5 text-muted-foreground">
                  <User className="w-3.5 h-3.5" />
                  Name
                </Label>
                <Input
                  value={prefilledName}
                  readOnly
                  disabled
                  className="bg-muted/50 cursor-not-allowed"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="flex items-center gap-1.5 text-muted-foreground">
                  <Phone className="w-3.5 h-3.5" />
                  Phone
                </Label>
                <Input
                  value={prefilledPhone}
                  readOnly
                  disabled
                  className="bg-muted/50 cursor-not-allowed"
                />
              </div>
            </div>
            <p className="text-[11px] text-muted-foreground italic leading-snug">
              These details are auto-filled from the customer signup account.
            </p>
          </div>


          {/* Alternate Details Section */}
          <div className="rounded-lg border border-border/40 p-3 space-y-3">
            <h4 className="text-sm font-semibold text-foreground">Alternate Details</h4>
            <div className="space-y-3">
              <div className="space-y-1.5">
                <Label htmlFor="modal-contactName" className="flex items-center gap-1.5">
                  <User className="w-3.5 h-3.5" />
                  Contact Name <span className="text-muted-foreground text-xs">(optional)</span>
                </Label>
                <Input
                  id="modal-contactName"
                  placeholder="e.g. Rajesh Kumar"
                  value={formData.contactName}
                  onChange={(e) => updateField("contactName", e.target.value)}
                  maxLength={100}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="modal-alternatePhone" className="flex items-center gap-1.5">
                  <Phone className="w-3.5 h-3.5" />
                  Phone <span className="text-muted-foreground text-xs">(optional)</span>
                </Label>
                <Input
                  id="modal-alternatePhone"
                  placeholder="e.g. 9876543210"
                  value={formData.alternatePhone}
                  onChange={(e) => updateField("alternatePhone", e.target.value.replace(/\D/g, "").slice(0, 10))}
                  maxLength={10}
                  inputMode="numeric"
                />
                {errors.alternatePhone && <p className="text-xs text-destructive">{errors.alternatePhone}</p>}
              </div>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="modal-companyName" className="flex items-center gap-1.5">
              <Building2 className="w-3.5 h-3.5" />
              Company Name <span className="text-destructive">*</span>
            </Label>
            <Input
              id="modal-companyName"
              placeholder="e.g. Acme Industries Pvt. Ltd."
              value={formData.companyName}
              onChange={(e) => updateField("companyName", e.target.value)}
              maxLength={100}
            />
            {errors.companyName && <p className="text-xs text-destructive">{errors.companyName}</p>}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="modal-addressLine" className="flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5" />
              Company Address Line 1 <span className="text-destructive">*</span>
            </Label>
            <Input
              id="modal-addressLine"
              placeholder="e.g. Plot No. 12, Industrial Area Phase-II"
              value={formData.addressLine}
              onChange={(e) => updateField("addressLine", e.target.value)}
              maxLength={200}
            />
            {errors.addressLine && <p className="text-xs text-destructive">{errors.addressLine}</p>}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="modal-addressLine2" className="flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5" />
              Company Address Line 2 <span className="text-muted-foreground text-xs">(optional)</span>
            </Label>
            <Input
              id="modal-addressLine2"
              placeholder="e.g. Near Sector 63 Metro Station"
              value={formData.addressLine2}
              onChange={(e) => updateField("addressLine2", e.target.value)}
              maxLength={200}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="modal-city">
              City <span className="text-destructive">*</span>
            </Label>
            <Input
              id="modal-city"
              placeholder="e.g. Noida"
              value={formData.city}
              onChange={(e) => updateField("city", e.target.value)}
              maxLength={50}
            />
            {errors.city && <p className="text-xs text-destructive">{errors.city}</p>}
          </div>


          <div className="space-y-1.5">
            <Label htmlFor="modal-state">
              State <span className="text-destructive">*</span>
            </Label>
            <select
              id="modal-state"
              value={formData.state}
              onChange={(e) => updateField("state", e.target.value)}
              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            >
              <option value="">Select State</option>
              {INDIAN_STATES.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
            {errors.state && <p className="text-xs text-destructive">{errors.state}</p>}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="modal-pinCode">
              Pin Code <span className="text-destructive">*</span>
            </Label>
            <Input
              id="modal-pinCode"
              placeholder="e.g. 201301"
              value={formData.pinCode}
              onChange={(e) => updateField("pinCode", e.target.value.replace(/\D/g, "").slice(0, 6))}
              maxLength={6}
              inputMode="numeric"
            />
            {errors.pinCode && <p className="text-xs text-destructive">{errors.pinCode}</p>}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="modal-discom">
              DISCOM <span className="text-destructive">*</span>
            </Label>
            <select
              id="modal-discom"
              value={formData.discom}
              onChange={(e) => updateField("discom", e.target.value)}
              disabled={!formData.state || availableDiscoms.length === 0}
              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:opacity-50"
            >
              <option value="">{!formData.state ? "Select state first" : "Select DISCOM"}</option>
              {availableDiscoms.map((d) => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>
            {errors.discom && <p className="text-xs text-destructive">{errors.discom}</p>}
          </div>

          {/* Consent Checkbox */}
          <div className="mt-5 space-y-1.5">
            <div className="flex items-start gap-3">
              <Checkbox
                id="modal-consent"
                checked={consentChecked}
                onCheckedChange={(checked) => {
                  setConsentChecked(checked === true);
                  if (checked) setErrors((prev) => ({ ...prev, consent: "" }));
                }}
                className="mt-0.5"
              />
              <label
                htmlFor="modal-consent"
                className="text-xs text-muted-foreground leading-relaxed cursor-pointer select-none"
              >
                By continuing, you agree to the{" "}
                <a
                  href="/terms-of-service"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-primary underline underline-offset-2 hover:text-primary/80"
                  onClick={(e) => e.stopPropagation()}
                >
                  Terms of Use
                </a>{" "}
                and{" "}
                <a
                  href="/privacy-policy"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-primary underline underline-offset-2 hover:text-primary/80"
                  onClick={(e) => e.stopPropagation()}
                >
                  Privacy Policy
                </a>
                .
              </label>
            </div>
            {errors.consent && (
              <p className="text-xs text-destructive pl-7">{errors.consent}</p>
            )}
          </div>

          <Button
            type="submit"
            className="w-full mt-2"
            size="lg"
            disabled={isLoading || !isFormValid}
          >
            {isLoading && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
            Submit Request to Sales Team
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
};