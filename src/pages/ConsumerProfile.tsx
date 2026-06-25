import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Building2, MessageSquarePlus, Settings, ArrowLeft, HelpCircle, Phone, Info, LogOut, FileText, Zap, UserCheck } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { ProltLogo } from "@/components/ProltLogo";
import { Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { ThemeToggle } from "@/components/ThemeToggle";
import { getSharedDemoData } from "@/lib/sharedProfileData";
import { isAuthenticated, getUserType } from "@/lib/auth";
import { motion } from "framer-motion";
import { calculateProfileCompletion, createEmptyIndustryFormData, IndustryFormData } from "@/lib/profileUtils";
import {
  ProfileViewCard,
  ProfileViewData,
  RaiseRequestModal,
  SupportTicketList,
  AccountSettingsCard,
  CircularProfileCompletion,
} from "@/components/consumer/profile";

const ConsumerProfile = () => {
  const navigate = useNavigate();
  const [isLoading, setIsLoading] = useState(true);
  const [profileId, setProfileId] = useState<string | null>(null);
  const [profileData, setProfileData] = useState<ProfileViewData | null>(null);
  const [completionPercentage, setCompletionPercentage] = useState(0);
  const [showRaiseRequest, setShowRaiseRequest] = useState(false);
  const [ticketRefresh, setTicketRefresh] = useState(0);
  const [showAccountSettings, setShowAccountSettings] = useState(false);
  const [showAllCards, setShowAllCards] = useState(false);

  useEffect(() => {
    const loadProfile = async () => {
      const { data: sessionData } = await supabase.auth.getSession();
      const hasBackendSession = !!sessionData.session?.user;
      const hasDemoAuth = isAuthenticated();

      if (!hasBackendSession && !hasDemoAuth) {
        navigate("/login?redirect=/consumer-profile", { replace: true });
        return;
      }

      if (getUserType() === "trader") {
        navigate("/trader-dashboard", { replace: true });
        return;
      }

      try {
        const { data: { user } } = await supabase.auth.getUser();
        
        // Demo mode fallback
        if (!user) {
          const sharedDemoData = getSharedDemoData();
          const industry = sharedDemoData.industries[0];
          
          setProfileData({
            companyName: industry?.industry_name || "",
            contactPersonName: sharedDemoData.profile.full_name,
            designation: "Owner",
            primaryPhone: sharedDemoData.profile.phone,
            alternatePhone: "",
            primaryEmail: sharedDemoData.profile.email,
            alternateEmail: "",
            landline: "",
            address: industry?.address || "",
            city: industry?.city_town || "",
            district: industry?.district || "",
            state: industry?.state || "",
            pinCode: industry?.pin_code || "",
            websiteUrl: "",
            facebookUrl: "",
            googleBusinessUrl: "",

            gstin: sharedDemoData.profile.gst_number,
            gstVerified: sharedDemoData.profile.gst_verified,
            pan: "ABCCS1234K",

            connectionState: industry?.state || "",
            discom: industry?.discom || "",
            voltageLevel: industry?.voltage_level || "",
            tariff: industry?.tariff || "",
            sanctionedLoad: industry?.sanctioned_load || "",
            meterNumber: industry?.meter_number || "",
            accountNumber: industry?.consumer_number || "",
            usesOpenAccess: sharedDemoData.profile.uses_open_access ?? false,

            traderCompany: "Prolt Energy Pvt. Ltd.",
            traderRM: sharedDemoData.profile.trader_rm_name || "Amit Sharma",
            traderPhone: sharedDemoData.profile.trader_contact_phone || "+91 98765 43210",
            traderEmail: sharedDemoData.profile.trader_contact_email || "amit.sharma@prolt.in",
            traderWhatsapp: "+91 98765 43210",
          });
          setProfileId("demo");
          setCompletionPercentage(65);
          setIsLoading(false);
          return;
        }

        // Load from database
        const { data: existingProfile, error: profileError } = await supabase
          .from("consumer_profiles")
          .select("*")
          .eq("user_id", user.id)
          .maybeSingle();

        if (profileError) throw profileError;

        if (!existingProfile) {
          navigate("/consumer-onboarding", { replace: true });
          return;
        }

        const { data: existingIndustries } = await supabase
          .from("consumer_industries")
          .select("*")
          .eq("profile_id", existingProfile.id);

        const industry = existingIndustries?.[0];

        setProfileData({
          companyName: industry?.industry_name || "",
          contactPersonName: existingProfile.full_name || "",
          designation: "Owner",
          primaryPhone: existingProfile.phone || (industry as any)?.contact_phone || "",
          alternatePhone: (industry as any)?.contact_alternate_phone || "",
          primaryEmail: existingProfile.email || (industry as any)?.contact_email || "",
          alternateEmail: "",
          landline: "",
          address: industry?.address || "",
          city: (industry as any)?.city_town || "",
          district: industry?.district || "",
          state: industry?.state || "",
          pinCode: industry?.pin_code || "",
          websiteUrl: "",
          facebookUrl: "",
          googleBusinessUrl: "",

          gstin: existingProfile.gst_number || "",
          gstVerified: existingProfile.gst_verified ?? false,
          pan: (existingProfile as any)?.pan_number || "",

          connectionState: industry?.state || "",
          discom: industry?.discom || "",
          voltageLevel: industry?.voltage_level || "",
          tariff: (industry as any)?.tariff || "",
          sanctionedLoad: industry?.sanctioned_load || "",
          meterNumber: industry?.meter_number || "",
          accountNumber: industry?.consumer_number || "",
          usesOpenAccess: existingProfile.uses_open_access ?? false,

          traderCompany: "Prolt Energy Pvt. Ltd.",
          traderRM: (existingProfile as any)?.trader_rm_name || "Amit Sharma",
          traderPhone: existingProfile.trader_contact_phone || "+91 98765 43210",
          traderEmail: existingProfile.trader_contact_email || "amit.sharma@prolt.in",
          traderWhatsapp: (existingProfile as any)?.trader_whatsapp || "+91 98765 43210",
        });

        setProfileId(existingProfile.id);
        
        // Calculate completion percentage
        const industryFormData: IndustryFormData = {
          ...createEmptyIndustryFormData(),
          industry_name: industry?.industry_name || '',
          address: industry?.address || '',
          state: industry?.state || '',
          discom: industry?.discom || '',
          voltage_level: industry?.voltage_level || '',
          tariff: (industry as any)?.tariff || '',
          sanctioned_load: industry?.sanctioned_load || '',
          consumer_number: industry?.consumer_number || '',
          meter_number: industry?.meter_number || '',
          city_town: (industry as any)?.city_town || '',
          district: industry?.district || '',
          pin_code: industry?.pin_code || '',
          contact_name: (industry as any)?.contact_name || '',
          contact_phone: (industry as any)?.contact_phone || '',
          contact_email: (industry as any)?.contact_email || '',
        };
        const completion = calculateProfileCompletion(existingProfile as any, [industryFormData]);
        setCompletionPercentage(completion);
        
        setIsLoading(false);
      } catch (e) {
        console.error(e);
        toast.error("Unable to load profile");
        setIsLoading(false);
      }
    };

    loadProfile();
  }, [navigate]);

  // Calculate completed/incomplete sections based on data
  const getCompletedSections = () => {
    if (!profileData) return { completed: [], incomplete: [] };
    
    const completed: string[] = [];
    const incomplete: string[] = [];
    
    // Company Details
    if (profileData.companyName && profileData.contactPersonName && profileData.primaryPhone) {
      completed.push("Company Details");
    } else {
      incomplete.push("Company Details");
    }
    
    // Company Identity
    if (profileData.gstin) {
      completed.push("Company Identity");
    } else {
      incomplete.push("Company Identity");
    }
    
    // Power Connection
    if (profileData.connectionState && profileData.discom) {
      completed.push("Power Connection");
    } else {
      incomplete.push("Power Connection");
    }
    
    // Prolt RM Details
    if (profileData.traderRM) {
      completed.push("Prolt RM Details");
    } else {
      incomplete.push("Prolt RM Details");
    }
    
    return { completed, incomplete };
  };

  if (isLoading || !profileData) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="animate-pulse text-muted-foreground">Loading...</div>
      </div>
    );
  }

  const { completed, incomplete } = getCompletedSections();

  return (
    <div className="min-h-screen bg-background font-outfit">
      {/* Global Header */}
      <header className="bg-card border-b border-border px-4 lg:px-8 py-3 sticky top-0 z-50">
        <div className="wide-container">
          <div className="flex items-center justify-between">
            {/* Left: Back + Logo + Page Title */}
            <div className="flex items-center gap-3">
              <Button
                variant="ghost"
                size="icon"
                onClick={() => navigate(-1)}
                className="text-muted-foreground hover:text-foreground hover:bg-muted h-8 w-8"
              >
                <ArrowLeft className="w-4 h-4" />
              </Button>
              <ProltLogo className="h-7" />
              <div className="hidden sm:flex items-center gap-3">
                <span className="text-muted-foreground/40">|</span>
                <span className="text-foreground font-medium">Consumer Profile</span>
              </div>
            </div>

            {/* Right: Nav Links + Icons */}
            <div className="flex items-center gap-1 sm:gap-2">
              <Link
                to="/about"
                className="hidden md:flex items-center gap-1.5 px-3 py-1.5 text-sm text-muted-foreground hover:text-foreground hover:bg-muted rounded-md transition-colors"
              >
                <Info className="w-4 h-4" />
                About
              </Link>
              <Link
                to="/contact"
                className="hidden md:flex items-center gap-1.5 px-3 py-1.5 text-sm text-muted-foreground hover:text-foreground hover:bg-muted rounded-md transition-colors"
              >
                <Phone className="w-4 h-4" />
                Contact
              </Link>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => navigate("/help")}
                className="text-muted-foreground hover:text-foreground hover:bg-muted h-9 w-9"
              >
                <HelpCircle className="w-4 h-4" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setShowAccountSettings(!showAccountSettings)}
                className="text-muted-foreground hover:text-foreground hover:bg-muted h-9 w-9"
              >
                <Settings className="w-4 h-4" />
              </Button>
              <ThemeToggle />
            </div>
          </div>
        </div>
      </header>

      <div className="wide-container py-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
        >
          {/* Main Container with dark background */}
          <div className="bg-card/50 rounded-2xl border border-border p-4 md:p-6">
            {/* Main Grid with Left Column */}
            <div className="grid grid-cols-1 lg:grid-cols-[280px_1fr] gap-6">
              {/* Left Column - Profile Completion, Account Settings, Raise Request, Tickets */}
              <div className="space-y-6">
                {/* Circular Profile Completion */}
                <div className="bg-card rounded-xl border border-border p-4">
                  <CircularProfileCompletion
                    percentage={completionPercentage}
                    completedSections={completed}
                    incompleteSections={incomplete}
                  />
                </div>

                {/* Account Settings Link */}
                <button
                  onClick={() => setShowAccountSettings(!showAccountSettings)}
                  className="w-full flex items-center gap-3 px-4 py-3 rounded-lg bg-card border border-border hover:bg-muted/50 transition-colors text-left"
                >
                  <Settings className="w-5 h-5 text-secondary" />
                  <span className="text-sm font-medium text-foreground">Account Settings</span>
                </button>

                {/* Account Settings Expanded */}
                {showAccountSettings && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    className="overflow-hidden"
                  >
                    <AccountSettingsCard />
                  </motion.div>
                )}

                {/* Raise a Request Button */}
                <Button
                  onClick={() => setShowRaiseRequest(true)}
                  className="w-full gap-2 bg-secondary text-secondary-foreground hover:bg-secondary/90"
                  size="lg"
                >
                  <MessageSquarePlus className="w-4 h-4" />
                  Raise a Request
                </Button>

                {/* Support Tickets */}
                <SupportTicketList refreshTrigger={ticketRefresh} />
              </div>

              {/* Right Column - Company Info + Account Settings only */}
              <div className="space-y-4">
                {/* Toggle for showing all details */}
                <div className="flex items-center justify-between bg-card rounded-lg border border-border px-4 py-3">
                  <span className="text-sm font-medium text-foreground">Show all details</span>
                  <Switch checked={showAllCards} onCheckedChange={setShowAllCards} />
                </div>

                {showAllCards ? (
                  /* Expanded: 2x2 grid */
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Company Details */}
                    <ProfileViewCard
                      title="Company Details"
                      icon={Building2}
                      onEdit={() => {}}
                      hideEditButton={true}
                      data={[
                        { label: "Company Name", value: profileData.companyName },
                        { label: "Contact Person Name", value: profileData.contactPersonName },
                        { label: "Phone Number", value: profileData.primaryPhone, verified: true },
                        { label: "Email", value: profileData.primaryEmail, verified: true },
                        { label: "Address", value: [profileData.address, profileData.city, profileData.district, profileData.state, profileData.pinCode].filter(Boolean).join(", ") },
                      ]}
                    />

                    {/* Company Identity */}
                    <ProfileViewCard
                      title="Company Identity"
                      icon={FileText}
                      onEdit={() => {}}
                      hideEditButton={true}
                      data={[
                        { label: "GSTIN", value: profileData.gstin, verified: profileData.gstVerified },
                        { label: "PAN Number", value: profileData.pan },
                        { label: "License Number", value: (profileData as any).licenseNumber || "—" },
                      ]}
                    />

                    {/* Power Connection */}
                    <ProfileViewCard
                      title="Power Connection"
                      icon={Zap}
                      onEdit={() => {}}
                      hideEditButton={true}
                      data={[
                        { label: "State", value: profileData.connectionState },
                        { label: "DISCOM", value: profileData.discom },
                        { label: "Supply Voltage", value: profileData.voltageLevel },
                        { label: "Tariff", value: profileData.tariff },
                        { label: "Sanctioned Load", value: profileData.sanctionedLoad },
                        { label: "Meter Number", value: profileData.meterNumber },
                        { label: "Account Number", value: profileData.accountNumber },
                        { label: "Open Access", value: profileData.usesOpenAccess ? "Yes" : "No" },
                      ]}
                    />

                    {/* Prolt RM Details */}
                    <ProfileViewCard
                      title="Prolt RM Details"
                      icon={UserCheck}
                      onEdit={() => {}}
                      hideEditButton={true}
                      data={[
                        { label: "RM Name", value: profileData.traderRM },
                        { label: "Email", value: profileData.traderEmail },
                        { label: "Phone", value: profileData.traderPhone },
                        { label: "WhatsApp", value: profileData.traderWhatsapp },
                      ]}
                    />
                  </div>
                ) : (
                  /* Compact: single card */
                  <ProfileViewCard
                    title="Company Details"
                    icon={Building2}
                    onEdit={() => {}}
                    hideEditButton={true}
                      data={[
                        { label: "Company Name", value: profileData.companyName },
                        { label: "Contact Person Name", value: profileData.contactPersonName },
                        { label: "Phone Number", value: profileData.primaryPhone, verified: true },
                        { label: "Email", value: profileData.primaryEmail, verified: true },
                        { label: "Address", value: [profileData.address, profileData.city, profileData.district, profileData.state, profileData.pinCode].filter(Boolean).join(", ") },
                      ]}
                  />
                )}
              </div>
            </div>
          </div>
        </motion.div>
      </div>

      {/* Raise Request Modal */}
      <RaiseRequestModal
        open={showRaiseRequest}
        onOpenChange={setShowRaiseRequest}
        onTicketCreated={() => setTicketRefresh((prev) => prev + 1)}
      />
    </div>
  );
};

export default ConsumerProfile;
