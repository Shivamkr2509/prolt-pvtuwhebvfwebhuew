import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Building2, MapPin, Loader2 } from "lucide-react";
import { ProltLogo } from "@/components/ProltLogo";
import { supabase } from "@/integrations/supabase/client";
import { isAuthenticated } from "@/lib/auth";
import { toast } from "sonner";
import { motion } from "framer-motion";

const INDIAN_STATES = [
  "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chhattisgarh",
  "Goa", "Gujarat", "Haryana", "Himachal Pradesh", "Jharkhand", "Karnataka",
  "Kerala", "Madhya Pradesh", "Maharashtra", "Manipur", "Meghalaya", "Mizoram",
  "Nagaland", "Odisha", "Punjab", "Rajasthan", "Sikkim", "Tamil Nadu",
  "Telangana", "Tripura", "Uttar Pradesh", "Uttarakhand", "West Bengal",
  "Delhi", "Jammu & Kashmir", "Ladakh",
];

const InitialSetup = () => {
  const navigate = useNavigate();
  const [isLoading, setIsLoading] = useState(false);
  const [formData, setFormData] = useState({
    companyName: "",
    addressLine: "",
    state: "",
    city: "",
    pinCode: "",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    const checkAuth = async () => {
      const { data: sessionData } = await supabase.auth.getSession();
      if (!sessionData.session?.user && !isAuthenticated()) {
        navigate("/login", { replace: true });
        return;
      }

      // Check if user already completed initial setup
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        const { data: profile } = await supabase
          .from("consumer_profiles")
          .select("id")
          .eq("user_id", user.id)
          .maybeSingle();

        if (profile) {
          navigate("/dashboard", { replace: true });
          return;
        }
      }
    };
    checkAuth();
  }, [navigate]);

  const validate = () => {
    const newErrors: Record<string, string> = {};
    if (!formData.companyName.trim()) newErrors.companyName = "Company name is required";
    if (!formData.addressLine.trim()) newErrors.addressLine = "Address is required";
    if (!formData.state) newErrors.state = "State is required";
    if (!formData.city.trim()) newErrors.city = "City is required";
    if (!formData.pinCode || !/^\d{6}$/.test(formData.pinCode)) newErrors.pinCode = "Enter a valid 6-digit pin code";
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    setIsLoading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        // Demo mode - save to localStorage
        localStorage.setItem("initialSetupData", JSON.stringify(formData));
      localStorage.setItem('initialSetupCompleted', 'true');
        toast.success("Setup complete!");
        navigate("/dashboard", { replace: true });
        return;
      }

      // Generate a customer ID
      const timestamp = Date.now().toString(36).toUpperCase();
      const random = Math.random().toString(36).substring(2, 5).toUpperCase();
      const customerId = `PROLT-C-${timestamp}${random}`;

      // Create consumer profile
      const { data: profile, error: profileError } = await supabase
        .from("consumer_profiles")
        .insert({
          user_id: user.id,
          customer_id: customerId,
          full_name: formData.companyName,
          email: user.email || "",
          phone: "",
        })
        .select()
        .single();

      if (profileError) throw profileError;

      // Create industry entry with address details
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
            discom: "N/A",
            is_primary: true,
          });

        if (industryError) throw industryError;
      }

      localStorage.setItem('initialSetupCompleted', 'true');
      toast.success("Setup complete! Welcome to your dashboard.");
      navigate("/dashboard", { replace: true });
    } catch (err: any) {
      console.error("Setup error:", err);
      toast.error(err.message || "Failed to save. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  const updateField = (field: string, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: "" }));
  };

  return (
    <div className="min-h-screen bg-background font-outfit flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="w-full max-w-lg"
      >
        <div className="flex justify-center mb-6">
          <ProltLogo size="lg" />
        </div>

        <Card className="border-border">
          <CardHeader className="text-center pb-4">
            <CardTitle className="text-xl font-semibold">Welcome! Let's get you started</CardTitle>
            <p className="text-sm text-muted-foreground mt-1">
              Tell us about your company so we can personalize your experience.
            </p>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Company Name */}
              <div className="space-y-1.5">
                <Label htmlFor="companyName" className="flex items-center gap-1.5">
                  <Building2 className="w-3.5 h-3.5" />
                  Company Name <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="companyName"
                  placeholder="e.g. Acme Industries Pvt. Ltd."
                  value={formData.companyName}
                  onChange={(e) => updateField("companyName", e.target.value)}
                  maxLength={100}
                />
                {errors.companyName && <p className="text-xs text-destructive">{errors.companyName}</p>}
              </div>

              {/* Address Line */}
              <div className="space-y-1.5">
                <Label htmlFor="addressLine" className="flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5" />
                  Address Line <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="addressLine"
                  placeholder="e.g. Plot No. 12, Industrial Area Phase-II"
                  value={formData.addressLine}
                  onChange={(e) => updateField("addressLine", e.target.value)}
                  maxLength={200}
                />
                {errors.addressLine && <p className="text-xs text-destructive">{errors.addressLine}</p>}
              </div>

              {/* State & City */}
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="state">
                    State <span className="text-destructive">*</span>
                  </Label>
                  <select
                    id="state"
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
                  <Label htmlFor="city">
                    City <span className="text-destructive">*</span>
                  </Label>
                  <Input
                    id="city"
                    placeholder="e.g. Noida"
                    value={formData.city}
                    onChange={(e) => updateField("city", e.target.value)}
                    maxLength={50}
                  />
                  {errors.city && <p className="text-xs text-destructive">{errors.city}</p>}
                </div>
              </div>

              {/* Pin Code */}
              <div className="space-y-1.5">
                <Label htmlFor="pinCode">
                  Pin Code <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="pinCode"
                  placeholder="e.g. 201301"
                  value={formData.pinCode}
                  onChange={(e) => updateField("pinCode", e.target.value.replace(/\D/g, "").slice(0, 6))}
                  maxLength={6}
                  inputMode="numeric"
                />
                {errors.pinCode && <p className="text-xs text-destructive">{errors.pinCode}</p>}
              </div>

              <Button
                type="submit"
                className="w-full mt-2"
                size="lg"
                disabled={isLoading}
              >
                {isLoading && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                Continue to Dashboard
              </Button>
            </form>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
};

export default InitialSetup;
