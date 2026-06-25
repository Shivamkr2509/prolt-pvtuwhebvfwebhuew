import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { isAuthenticated, getUserType } from "@/lib/auth";
import { supabase } from "@/integrations/supabase/client";
import { 
  generateCustomerId, 
  generateTicketNumber, 
  calculateProfileCompletion,
  IndustryFormData,
  createEmptyIndustryFormData
} from "@/lib/profileUtils";
import {
  OnboardingLayout,
  ConsolidatedProfileStep,
  ConsolidatedIndustryStep,
  BillUploadStep,
  CompletionStep
} from "@/components/consumer/onboarding";
import { toast } from "sonner";

type OnboardingStep = 'industry' | 'bills' | 'complete';

const ConsumerOnboarding = () => {
  const navigate = useNavigate();
  const [currentStep, setCurrentStep] = useState<OnboardingStep>('industry');
  const [isLoading, setIsLoading] = useState(true);
  const [customerId, setCustomerId] = useState('');
  const [meterTicketNumber, setMeterTicketNumber] = useState('');
  
  // Profile data
  const [profileData, setProfileData] = useState({
    full_name: '',
    email: '',
    phone: '',
    has_parent_company: false,
    parent_company_name: '',
    gst_number: '',
    gst_verified: false,
    gst_legal_name: '',
    gst_principal_address: '',
    pan_number: 'ABCCS1234K', // Auto-filled demo PAN
    has_prolt_meter: null as boolean | null,
    prolt_meter_number: '',
    meter_ticket_submitted: false,
    uses_open_access: null as boolean | null,
    oa_start_date: '',
    trader_company_name: '',
    trader_rm_name: '',
    trader_contact_phone: '',
    trader_contact_email: '',
  });
  
  // Industries data
  const [industries, setIndustries] = useState<IndustryFormData[]>([createEmptyIndustryFormData()]);

  // Check authentication and existing profile
  useEffect(() => {
    const checkAuth = async () => {
      const { data: sessionData } = await supabase.auth.getSession();
      const hasBackendSession = !!sessionData.session?.user;
      const hasDemoAuth = isAuthenticated();

      if (!hasBackendSession && !hasDemoAuth) {
        navigate("/login?redirect=/consumer-onboarding", { replace: true });
        return;
      }

      if (getUserType() === 'trader') {
        navigate("/trader-dashboard", { replace: true });
        return;
      }

      // Check if profile already exists
      const { data: { user } } = await supabase.auth.getUser();

      // Demo-mode: allow user to proceed through UI without a backend session.
      if (!user) {
        setCustomerId('PROLT-C-DEMO');
        setIsLoading(false);
        return;
      }

      {
        const { data: existingProfile } = await supabase
          .from('consumer_profiles')
          .select('*')
          .eq('user_id', user.id)
          .maybeSingle();

        if (existingProfile?.onboarding_completed) {
          navigate("/consumer-home", { replace: true });
          return;
        }

        if (existingProfile) {
          // Populate existing data
          setCustomerId(existingProfile.customer_id);
          setProfileData({
            full_name: existingProfile.full_name || '',
            email: existingProfile.email || '',
            phone: existingProfile.phone || '',
            has_parent_company: existingProfile.has_parent_company || false,
            parent_company_name: existingProfile.parent_company_name || '',
            gst_number: existingProfile.gst_number || '',
            gst_verified: existingProfile.gst_verified || false,
            gst_legal_name: existingProfile.gst_legal_name || '',
            gst_principal_address: existingProfile.gst_principal_address || '',
            pan_number: (existingProfile as any).pan_number || 'ABCCS1234K',
            has_prolt_meter: existingProfile.has_prolt_meter,
            prolt_meter_number: existingProfile.prolt_meter_number || '',
            meter_ticket_submitted: false,
            uses_open_access: existingProfile.uses_open_access,
            oa_start_date: (existingProfile as any).oa_start_date || '',
            trader_company_name: existingProfile.trader_company_name || '',
            trader_rm_name: (existingProfile as any).trader_rm_name || '',
            trader_contact_phone: existingProfile.trader_contact_phone || '',
            trader_contact_email: existingProfile.trader_contact_email || '',
          });

          // Load existing industries
          const { data: existingIndustries } = await supabase
            .from('consumer_industries')
            .select('*')
            .eq('profile_id', existingProfile.id);

          if (existingIndustries && existingIndustries.length > 0) {
            setIndustries(existingIndustries.map(ind => ({
              ...createEmptyIndustryFormData(),
              id: ind.id,
              industry_name: ind.industry_name,
              address: ind.address,
              address_line_2: (ind as any).address_line_2 || '',
              city_town: (ind as any).city_town || '',
              state: ind.state,
              district: ind.district || '',
              pin_code: ind.pin_code || '',
              division: ind.division || '',
              sub_division: ind.sub_division || '',
              discom: ind.discom,
              voltage_level: ind.voltage_level || '',
              tariff: (ind as any).tariff || '',
              sanctioned_load: ind.sanctioned_load || '',
              consumer_number: ind.consumer_number || '',
              meter_number: ind.meter_number || '',
              contact_name: (ind as any).contact_name || '',
              contact_email: (ind as any).contact_email || '',
              contact_phone: (ind as any).contact_phone || '',
              contact_alternate_phone: (ind as any).contact_alternate_phone || '',
              contact_whatsapp: (ind as any).contact_whatsapp || '',
              billing_address_same: (ind as any).billing_address_same ?? true,
              billing_address_line_1: (ind as any).billing_address_line_1 || '',
              billing_address_line_2: (ind as any).billing_address_line_2 || '',
              billing_city_town: (ind as any).billing_city_town || '',
              billing_district: (ind as any).billing_district || '',
              billing_state: (ind as any).billing_state || '',
              billing_pin_code: (ind as any).billing_pin_code || '',
              is_primary: ind.is_primary || false
            })));
          }
        } else {
          // Generate new customer ID
          setCustomerId(generateCustomerId());
          // Pre-fill email from auth
          setProfileData(prev => ({ ...prev, email: user.email || '' }));
        }
      }
      
      setIsLoading(false);
    };

    checkAuth();
  }, [navigate]);

  const updateProfileData = (data: Partial<typeof profileData>) => {
    setProfileData(prev => ({ ...prev, ...data }));
  };

  const saveProfile = async (complete: boolean = false) => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const completion = calculateProfileCompletion(profileData as any, industries.filter(i => i.industry_name));

    const profilePayload = {
      user_id: user.id,
      customer_id: customerId,
      full_name: profileData.full_name,
      email: profileData.email,
      phone: profileData.phone,
      has_parent_company: profileData.has_parent_company,
      parent_company_name: profileData.parent_company_name || null,
      gst_number: profileData.gst_number || null,
      gst_verified: profileData.gst_verified,
      gst_legal_name: profileData.gst_legal_name || null,
      gst_principal_address: profileData.gst_principal_address || null,
      has_prolt_meter: profileData.has_prolt_meter,
      prolt_meter_number: profileData.prolt_meter_number || null,
      uses_open_access: profileData.uses_open_access,
      oa_start_date: profileData.oa_start_date || null,
      trader_company_name: profileData.trader_company_name || null,
      trader_rm_name: profileData.trader_rm_name || null,
      trader_contact_phone: profileData.trader_contact_phone || null,
      trader_contact_email: profileData.trader_contact_email || null,
      profile_completion_percentage: completion,
      onboarding_completed: complete
    };

    // Upsert profile
    const { data: profile, error: profileError } = await supabase
      .from('consumer_profiles')
      .upsert(profilePayload, { onConflict: 'user_id' })
      .select()
      .single();

    if (profileError) {
      console.error('Error saving profile:', profileError);
      toast.error('Failed to save profile');
      return null;
    }

    // Save industries
    if (profile) {
      // Delete existing industries first
      await supabase
        .from('consumer_industries')
        .delete()
        .eq('profile_id', profile.id);

      // Insert new industries
      const validIndustries = industries.filter(i => i.industry_name && i.address && i.state && i.discom);
      if (validIndustries.length > 0) {
        const industriesPayload = validIndustries.map((ind, index) => ({
          profile_id: profile.id,
          industry_name: ind.industry_name,
          address: ind.address,
          address_line_2: ind.address_line_2 || null,
          city_town: ind.city_town || null,
          state: ind.state,
          district: ind.district || null,
          pin_code: ind.pin_code || null,
          division: ind.division || null,
          sub_division: ind.sub_division || null,
          discom: ind.discom,
          voltage_level: ind.voltage_level || null,
          tariff: ind.tariff || null,
          sanctioned_load: ind.sanctioned_load || null,
          consumer_number: ind.consumer_number || null,
          meter_number: ind.meter_number || null,
          contact_name: ind.contact_name || null,
          contact_email: ind.contact_email || null,
          contact_phone: ind.contact_phone || null,
          contact_alternate_phone: ind.contact_alternate_phone || null,
          contact_whatsapp: ind.contact_whatsapp || null,
          billing_address_same: ind.billing_address_same,
          billing_address_line_1: ind.billing_address_line_1 || null,
          billing_address_line_2: ind.billing_address_line_2 || null,
          billing_city_town: ind.billing_city_town || null,
          billing_district: ind.billing_district || null,
          billing_state: ind.billing_state || null,
          billing_pin_code: ind.billing_pin_code || null,
          bill_source: ind.bill_source || 'manual',
          is_primary: index === 0
        }));

        const { error: industryError } = await supabase
          .from('consumer_industries')
          .insert(industriesPayload);

        if (industryError) {
          console.error('Error saving industries:', industryError);
        }
      }
    }

    return profile;
  };

  const submitMeterTicket = async (): Promise<string> => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      // Demo mode - generate a demo ticket number
      const demoTicketNumber = `PROLT-MR-DEMO${Date.now().toString().slice(-6)}`;
      setMeterTicketNumber(demoTicketNumber);
      toast.success(`Demo Ticket ${demoTicketNumber} created!`);
      return demoTicketNumber;
    }

    // First save the profile to get the profile ID
    const profile = await saveProfile();
    if (!profile) throw new Error('Failed to save profile');

    const ticketNumber = generateTicketNumber();
    
    const { error } = await supabase
      .from('meter_request_tickets')
      .insert({
        profile_id: profile.id,
        ticket_number: ticketNumber,
        status: 'pending',
        notes: `Meter installation request from ${profileData.full_name}`
      });

    if (error) {
      console.error('Error submitting ticket:', error);
      toast.error('Failed to submit request');
      throw error;
    }

    setMeterTicketNumber(ticketNumber);
    toast.success(`Ticket ${ticketNumber} submitted successfully!`);
    return ticketNumber;
  };

  const handleSkip = async () => {
    await saveProfile(false);
    navigate("/consumer-home", { replace: true });
  };

  const handleComplete = async () => {
    await saveProfile(true);
    setCurrentStep('complete');
  };

  const completionPercentage = calculateProfileCompletion(profileData as any, industries.filter(i => i.industry_name));

  // Step configuration for the layout
  const steps = [
    { id: 'industry', label: 'Basic Information', completed: currentStep === 'bills' || currentStep === 'complete', active: currentStep === 'industry' },
    { id: 'bills', label: 'Bill Management', completed: currentStep === 'complete', active: currentStep === 'bills' }
  ];

  const currentStepIndex = currentStep === 'industry' ? 0 : 1;

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="animate-pulse text-muted-foreground">Loading...</div>
      </div>
    );
  }


  // Completion screen doesn't use the layout
  if (currentStep === 'complete') {
    return (
      <CompletionStep
        profileData={profileData}
        industriesCount={industries.filter(i => i.industry_name).length}
        completionPercentage={completionPercentage}
        onGoToDashboard={() => navigate("/consumer-home", { replace: true })}
        onEditProfile={() => navigate("/consumer-profile")}
      />
    );
  }

  return (
    <OnboardingLayout
      steps={steps}
      currentStepIndex={currentStepIndex}
      completionPercentage={completionPercentage}
      customerId={customerId}
    >
      {currentStep === 'industry' && (
        <ConsolidatedIndustryStep
          industries={industries}
          profileData={{
            gst_number: profileData.gst_number,
            gst_verified: profileData.gst_verified,
            gst_legal_name: profileData.gst_legal_name,
            gst_principal_address: profileData.gst_principal_address,
            pan_number: profileData.pan_number,
            uses_open_access: profileData.uses_open_access,
            oa_start_date: profileData.oa_start_date,
            trader_company_name: profileData.trader_company_name,
            trader_rm_name: profileData.trader_rm_name,
            trader_contact_phone: profileData.trader_contact_phone,
            trader_contact_email: profileData.trader_contact_email,
          }}
          onUpdateIndustries={setIndustries}
          onUpdateProfile={updateProfileData}
          onNext={() => setCurrentStep('bills')}
        />
      )}

      {currentStep === 'bills' && (
        <BillUploadStep
          usesOpenAccess={profileData.uses_open_access === true}
          onNext={handleComplete}
          onBack={() => setCurrentStep('industry')}
        />
      )}
    </OnboardingLayout>
  );
};

export default ConsumerOnboarding;
