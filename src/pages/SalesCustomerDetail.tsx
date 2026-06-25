import { useState, useMemo, useCallback } from "react";
import { MOCK_TICKETS, STAGE_TO_PIPELINE } from "@/lib/salesRBACData";
import { useParams, useNavigate, useLocation } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { ThemeToggle } from "@/components/ThemeToggle";
import { ProltLogo } from "@/components/ProltLogo";
import ProfileMenu from "@/components/ProfileMenu";
import { GlowPillBadge, GlowPillVariant } from "@/components/consumer/profile/GlowPillBadge";
import {
  ArrowLeft, Mail, Phone, MapPin, Zap, Building2, Check,
  ClipboardCheck, Settings2, HardHat, Wrench, CheckCircle2,
  Phone as PhoneIcon, Send, AlertTriangle
} from "lucide-react";
import { format } from "date-fns";
import { cn } from "@/lib/utils";
import ConsolidatedIndustryStep from "@/components/consumer/onboarding/ConsolidatedIndustryStep";
import BillUploadStep from "@/components/consumer/onboarding/BillUploadStep";
import OnboardingProgressBar from "@/components/employee/sales/OnboardingProgressBar";
import CustomerAuditLog from "@/components/employee/sales/CustomerAuditLog";
import { IndustryFormData, createEmptyIndustryFormData } from "@/lib/profileUtils";
import {
  ONBOARDING_STAGES, statusToOnboardingStage,
  isDroppedAllowed, addAuditEntry, type OnboardingStage, type StepSubStatus,
  STEP_SUB_STATUS_LABELS
} from "@/lib/salesMockData";
import { Progress } from "@/components/ui/progress";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { logEmployeeAction } from "@/lib/employeeAuth";

type SalesStatus = 'submitted' | 'contact_scheduled' | 'under_processing' | 'ready_for_installation' | 'installation' | 'active';

const STATUS_LABELS: Record<SalesStatus, string> = {
  submitted: 'Submitted',
  contact_scheduled: 'Contact Scheduled',
  under_processing: 'Under Processing',
  ready_for_installation: 'Ready for Installation',
  installation: 'Installation',
  active: 'Active',
};

const STATUS_PILL_VARIANT: Record<SalesStatus, GlowPillVariant> = {
  submitted: 'info',
  contact_scheduled: 'warning',
  under_processing: 'warning',
  ready_for_installation: 'info',
  installation: 'warning',
  active: 'success',
};

const TIMELINE_STEPS = [
  { id: 'submitted', label: 'Submitted', icon: ClipboardCheck },
  { id: 'contact_scheduled', label: 'Contact Scheduled', icon: PhoneIcon },
  { id: 'under_processing', label: 'Under Processing', icon: Settings2 },
  { id: 'ready_for_installation', label: 'Ready for Installation', icon: HardHat },
  { id: 'installation', label: 'Installation', icon: Wrench },
  { id: 'active', label: 'Active', icon: CheckCircle2 },
];

interface CustomerData {
  id: string;
  requestId: string;
  name: string;
  location: string;
  status: SalesStatus;
  capacity: string;
  joinedDate: string;
  email: string;
  phone: string;
  utilityName: string;
  region: string;
  state: string;
  salesCrm: string;
  statusHistory: { status: SalesStatus; updatedAt: string }[];
}

const MOCK_CUSTOMERS: CustomerData[] = [
  { id: '1', requestId: 'PROLT-REQ-001', name: 'Tata Steel Works', location: 'Jamshedpur, Jharkhand', status: 'submitted', capacity: '5 MW', joinedDate: '2025-01-15', email: 'ops@tatasteel.com', phone: '9876543210', utilityName: 'JSEB', region: 'East', state: 'Jharkhand', salesCrm: 'Amit Sharma', statusHistory: [{ status: 'submitted', updatedAt: '2025-01-15T10:30:00Z' }] },
  { id: '2', requestId: 'PROLT-REQ-002', name: 'Reliance Industries', location: 'Surat, Gujarat', status: 'contact_scheduled', capacity: '12 MW', joinedDate: '2025-01-18', email: 'energy@ril.com', phone: '9876543211', utilityName: 'DGVCL', region: 'West', state: 'Gujarat', salesCrm: 'Priya Patel', statusHistory: [{ status: 'submitted', updatedAt: '2025-01-18T09:00:00Z' }, { status: 'contact_scheduled', updatedAt: '2025-01-20T14:15:00Z' }] },
  { id: '3', requestId: 'PROLT-REQ-003', name: 'Ambuja Cements', location: 'Ahmedabad, Gujarat', status: 'under_processing', capacity: '8 MW', joinedDate: '2025-01-20', email: 'plant@ambuja.com', phone: '9876543212', utilityName: 'UGVCL', region: 'West', state: 'Gujarat', salesCrm: 'Priya Patel', statusHistory: [{ status: 'submitted', updatedAt: '2025-01-20T08:00:00Z' }, { status: 'contact_scheduled', updatedAt: '2025-01-22T11:00:00Z' }, { status: 'under_processing', updatedAt: '2025-01-25T16:30:00Z' }] },
  { id: '4', requestId: 'PROLT-REQ-004', name: 'JSW Steel Ltd', location: 'Bellary, Karnataka', status: 'ready_for_installation', capacity: '15 MW', joinedDate: '2025-01-22', email: 'ops@jsw.com', phone: '9876543213', utilityName: 'HESCOM', region: 'South', state: 'Karnataka', salesCrm: 'Rajesh Kumar', statusHistory: [{ status: 'submitted', updatedAt: '2025-01-22T07:30:00Z' }, { status: 'contact_scheduled', updatedAt: '2025-01-24T10:00:00Z' }, { status: 'under_processing', updatedAt: '2025-01-28T09:00:00Z' }, { status: 'ready_for_installation', updatedAt: '2025-02-01T13:00:00Z' }] },
  { id: '5', requestId: 'PROLT-REQ-005', name: 'Ultratech Cement', location: 'Rajsamand, Rajasthan', status: 'installation', capacity: '10 MW', joinedDate: '2025-02-01', email: 'energy@ultratech.com', phone: '9876543214', utilityName: 'JDVVNL', region: 'North', state: 'Rajasthan', salesCrm: 'Vikram Singh', statusHistory: [{ status: 'submitted', updatedAt: '2025-02-01T09:00:00Z' }, { status: 'contact_scheduled', updatedAt: '2025-02-03T14:00:00Z' }, { status: 'under_processing', updatedAt: '2025-02-05T10:00:00Z' }, { status: 'ready_for_installation', updatedAt: '2025-02-08T11:30:00Z' }, { status: 'installation', updatedAt: '2025-02-10T08:00:00Z' }] },
  { id: '6', requestId: 'PROLT-REQ-006', name: 'Hindalco Industries', location: 'Renukoot, UP', status: 'active', capacity: '20 MW', joinedDate: '2024-12-10', email: 'power@hindalco.com', phone: '9876543215', utilityName: 'DVVNL', region: 'North', state: 'Uttar Pradesh', salesCrm: 'Neha Gupta', statusHistory: [{ status: 'submitted', updatedAt: '2024-12-10T08:00:00Z' }, { status: 'contact_scheduled', updatedAt: '2024-12-12T10:00:00Z' }, { status: 'under_processing', updatedAt: '2024-12-15T09:00:00Z' }, { status: 'ready_for_installation', updatedAt: '2024-12-20T14:00:00Z' }, { status: 'installation', updatedAt: '2024-12-25T08:00:00Z' }, { status: 'active', updatedAt: '2025-01-05T10:00:00Z' }] },
  { id: '7', requestId: 'PROLT-REQ-007', name: 'Grasim Industries', location: 'Nagda, MP', status: 'submitted', capacity: '6 MW', joinedDate: '2025-02-05', email: 'ops@grasim.com', phone: '9876543216', utilityName: 'MPMKVVCL', region: 'Central', state: 'Madhya Pradesh', salesCrm: 'Sanjay Verma', statusHistory: [{ status: 'submitted', updatedAt: '2025-02-05T11:00:00Z' }] },
  { id: '8', requestId: 'PROLT-REQ-008', name: 'ACC Limited', location: 'Thane, Maharashtra', status: 'contact_scheduled', capacity: '4 MW', joinedDate: '2025-02-08', email: 'plant@acc.com', phone: '9876543217', utilityName: 'MSEDCL', region: 'West', state: 'Maharashtra', salesCrm: 'Deepak Joshi', statusHistory: [{ status: 'submitted', updatedAt: '2025-02-08T09:30:00Z' }, { status: 'contact_scheduled', updatedAt: '2025-02-10T15:00:00Z' }] },
  { id: '9', requestId: 'PROLT-REQ-009', name: 'Vedanta Aluminium', location: 'Jharsuguda, Odisha', status: 'under_processing', capacity: '25 MW', joinedDate: '2025-01-28', email: 'ops@vedanta.com', phone: '9876543218', utilityName: 'WESCO', region: 'East', state: 'Odisha', salesCrm: 'Amit Sharma', statusHistory: [{ status: 'submitted', updatedAt: '2025-01-28T08:00:00Z' }, { status: 'contact_scheduled', updatedAt: '2025-01-30T12:00:00Z' }, { status: 'under_processing', updatedAt: '2025-02-02T10:00:00Z' }] },
  { id: '10', requestId: 'PROLT-REQ-010', name: 'Dalmia Bharat', location: 'Ariyalur, Tamil Nadu', status: 'active', capacity: '7 MW', joinedDate: '2024-11-15', email: 'energy@dalmia.com', phone: '9876543219', utilityName: 'TANGEDCO', region: 'South', state: 'Tamil Nadu', salesCrm: 'Rajesh Kumar', statusHistory: [{ status: 'submitted', updatedAt: '2024-11-15T09:00:00Z' }, { status: 'contact_scheduled', updatedAt: '2024-11-17T14:00:00Z' }, { status: 'under_processing', updatedAt: '2024-11-20T10:00:00Z' }, { status: 'ready_for_installation', updatedAt: '2024-11-25T11:00:00Z' }, { status: 'installation', updatedAt: '2024-12-01T08:00:00Z' }, { status: 'active', updatedAt: '2024-12-10T10:00:00Z' }] },
  { id: '11', requestId: 'PROLT-REQ-011', name: 'Shree Cement', location: 'Beawar, Rajasthan', status: 'ready_for_installation', capacity: '9 MW', joinedDate: '2025-02-10', email: 'ops@shreecement.com', phone: '9876543220', utilityName: 'AVVNL', region: 'North', state: 'Rajasthan', salesCrm: 'Vikram Singh', statusHistory: [{ status: 'submitted', updatedAt: '2025-02-10T09:00:00Z' }, { status: 'contact_scheduled', updatedAt: '2025-02-12T11:00:00Z' }, { status: 'under_processing', updatedAt: '2025-02-14T14:00:00Z' }, { status: 'ready_for_installation', updatedAt: '2025-02-18T10:00:00Z' }] },
  { id: '12', requestId: 'PROLT-REQ-012', name: 'Birla Corp', location: 'Satna, MP', status: 'submitted', capacity: '3 MW', joinedDate: '2025-02-12', email: 'plant@birlacorp.com', phone: '9876543221', utilityName: 'MPPKVVCL', region: 'Central', state: 'Madhya Pradesh', salesCrm: 'Sanjay Verma', statusHistory: [{ status: 'submitted', updatedAt: '2025-02-12T08:30:00Z' }] },
  { id: '13', requestId: 'PROLT-REQ-013', name: 'India Cements', location: 'Chennai, Tamil Nadu', status: 'installation', capacity: '11 MW', joinedDate: '2025-01-25', email: 'energy@indiacement.com', phone: '9876543222', utilityName: 'TANGEDCO', region: 'South', state: 'Tamil Nadu', salesCrm: 'Rajesh Kumar', statusHistory: [{ status: 'submitted', updatedAt: '2025-01-25T09:00:00Z' }, { status: 'contact_scheduled', updatedAt: '2025-01-27T13:00:00Z' }, { status: 'under_processing', updatedAt: '2025-01-30T10:00:00Z' }, { status: 'ready_for_installation', updatedAt: '2025-02-03T14:00:00Z' }, { status: 'installation', updatedAt: '2025-02-06T08:00:00Z' }] },
  { id: '14', requestId: 'PROLT-REQ-014', name: 'SAIL Bokaro', location: 'Bokaro, Jharkhand', status: 'active', capacity: '30 MW', joinedDate: '2024-10-01', email: 'ops@sail.com', phone: '9876543223', utilityName: 'JSEB', region: 'East', state: 'Jharkhand', salesCrm: 'Amit Sharma', statusHistory: [{ status: 'submitted', updatedAt: '2024-10-01T08:00:00Z' }, { status: 'contact_scheduled', updatedAt: '2024-10-03T10:00:00Z' }, { status: 'under_processing', updatedAt: '2024-10-07T09:00:00Z' }, { status: 'ready_for_installation', updatedAt: '2024-10-15T14:00:00Z' }, { status: 'installation', updatedAt: '2024-10-20T08:00:00Z' }, { status: 'active', updatedAt: '2024-11-01T10:00:00Z' }] },
  { id: '15', requestId: 'PROLT-REQ-015', name: 'Essar Steel', location: 'Hazira, Gujarat', status: 'under_processing', capacity: '18 MW', joinedDate: '2025-02-03', email: 'power@essar.com', phone: '9876543224', utilityName: 'DGVCL', region: 'West', state: 'Gujarat', salesCrm: 'Priya Patel', statusHistory: [{ status: 'submitted', updatedAt: '2025-02-03T09:00:00Z' }, { status: 'contact_scheduled', updatedAt: '2025-02-05T11:30:00Z' }, { status: 'under_processing', updatedAt: '2025-02-08T10:00:00Z' }] },
  { id: '16', requestId: 'PROLT-REQ-016', name: 'Jindal Stainless', location: 'Hisar, Haryana', status: 'contact_scheduled', capacity: '14 MW', joinedDate: '2025-02-06', email: 'energy@jindal.com', phone: '9876543225', utilityName: 'DHBVN', region: 'North', state: 'Haryana', salesCrm: 'Neha Gupta', statusHistory: [{ status: 'submitted', updatedAt: '2025-02-06T08:00:00Z' }, { status: 'contact_scheduled', updatedAt: '2025-02-09T14:00:00Z' }] },
];

const SalesCustomerDetailStandalone = ({ id }: { id: string }) => {
  const navigate = useNavigate();
  const dashboardPath = '/sales-dashboard';
  
  // Try MOCK_CUSTOMERS first, then fall back to RBAC tickets
  const customer = useMemo<CustomerData | undefined>(() => {
    const found = MOCK_CUSTOMERS.find(c => c.id === id);
    if (found) return found;
    
    // Fall back to salesRBACData tickets
    const ticket = MOCK_TICKETS.find(t => t.id === id);
    if (!ticket) return undefined;
    
    const stageToStatus: Record<string, SalesStatus> = {
      "Customer Onboarding": "submitted",
      "Contact Scheduled": "contact_scheduled",
      "Demo Scheduled": "contact_scheduled",
      "Document Collection": "under_processing",
      "Document Review": "under_processing",
      "Ready for Installation": "ready_for_installation",
      "Installed": "installation",
      "Active": "active",
    };
    
    const status = stageToStatus[ticket.currentStage] || "submitted";
    const history = ticket.stageHistory.map(sh => ({
      status: stageToStatus[sh.stage] || "submitted" as SalesStatus,
      updatedAt: sh.enteredAt,
    }));
    
    return {
      id: ticket.id,
      requestId: `PROLT-${ticket.id}`,
      name: ticket.customerName,
      location: `${ticket.discom}, ${ticket.state}`,
      status,
      capacity: `${ticket.sanctionedLoadMW} MW`,
      joinedDate: ticket.createdDate.split('T')[0],
      email: `contact@${ticket.customerName.toLowerCase().replace(/\s+/g, '')}.com`,
      phone: '9876500000',
      utilityName: ticket.discom,
      region: ticket.region,
      state: ticket.state,
      salesCrm: ticket.assigneeName,
      statusHistory: history,
    };
  }, [id]);

  const [onboardingStep, setOnboardingStep] = useState<'info' | 'bills'>('info');

  const storageKey = `sales_customer_${id}_industries`;
  const profileKey = `sales_customer_${id}_profile`;

  const [industries, setIndustries] = useState<IndustryFormData[]>(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      return saved ? JSON.parse(saved) : [createEmptyIndustryFormData()];
    } catch { return [createEmptyIndustryFormData()]; }
  });

  const [profileData, setProfileData] = useState(() => {
    try {
      const saved = localStorage.getItem(profileKey);
      return saved ? JSON.parse(saved) : {
        gst_number: '', gst_verified: false, gst_legal_name: '', gst_principal_address: '',
        pan_number: '', uses_open_access: null, oa_start_date: '',
        trader_company_name: '', trader_rm_name: '', trader_contact_phone: '', trader_contact_email: '',
      };
    } catch {
      return {
        gst_number: '', gst_verified: false, gst_legal_name: '', gst_principal_address: '',
        pan_number: '', uses_open_access: null, oa_start_date: '',
        trader_company_name: '', trader_rm_name: '', trader_contact_phone: '', trader_contact_email: '',
      };
    }
  });

  const handleUpdateIndustries = (updated: IndustryFormData[]) => {
    setIndustries(updated);
    localStorage.setItem(storageKey, JSON.stringify(updated));
  };

  const handleUpdateProfile = (updated: typeof profileData) => {
    setProfileData(updated);
    localStorage.setItem(profileKey, JSON.stringify(updated));
  };

  if (!customer) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center space-y-4">
          <p className="text-lg text-muted-foreground">Customer not found</p>
          <Button onClick={() => navigate(dashboardPath)}>Back to Dashboard</Button>
        </div>
      </div>
    );
  }

  const currentStepIndex = TIMELINE_STEPS.findIndex(s => s.id === customer.status);

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-40 border-b border-border bg-card/95 backdrop-blur-sm">
        <div className="flex items-center justify-between px-6 h-14">
          <div className="flex items-center gap-4">
            <ProltLogo size="md" onClick={() => navigate('/')} />
            <div className="h-6 w-px bg-border" />
            <Button variant="ghost" size="sm" onClick={() => navigate(dashboardPath)} className="gap-2 text-muted-foreground">
              <ArrowLeft className="w-4 h-4" /> Back to Dashboard
            </Button>
          </div>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <ProfileMenu />
          </div>
        </div>
      </header>

      <main className="max-w-[1600px] mx-auto px-6 py-6">
        <div className="flex items-center gap-3 mb-6">
          <h1 className="text-2xl font-bold text-foreground">{customer.name}</h1>
          <GlowPillBadge variant={STATUS_PILL_VARIANT[customer.status]}>
            {STATUS_LABELS[customer.status]}
          </GlowPillBadge>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-[340px_1fr] gap-6">
          {/* Left Sidebar */}
          <div className="space-y-6">
            <Card className="border-border bg-card">
              <CardContent className="p-6">
                <div className="flex flex-col items-center text-center mb-6">
                  <Avatar className="w-16 h-16 mb-3">
                    <AvatarFallback className="bg-secondary/20 text-secondary text-xl font-bold">
                      {customer.name.split(' ').map(w => w[0]).join('').slice(0, 2)}
                    </AvatarFallback>
                  </Avatar>
                  <h2 className="text-lg font-semibold text-foreground">{customer.name}</h2>
                  <p className="text-[13px] text-muted-foreground">Joined {format(new Date(customer.joinedDate), "MMM d, yyyy")}</p>
                </div>

                <div className="space-y-3 text-sm">
                  <div className="flex items-center gap-3 text-muted-foreground">
                    <Mail className="w-4 h-4 flex-shrink-0" />
                    <span className="truncate">{customer.email}</span>
                  </div>
                  <div className="flex items-center gap-3 text-muted-foreground">
                    <Phone className="w-4 h-4 flex-shrink-0" />
                    <span>+91 {customer.phone}</span>
                  </div>
                  <div className="flex items-center gap-3 text-muted-foreground">
                    <MapPin className="w-4 h-4 flex-shrink-0" />
                    <span>{customer.location}</span>
                  </div>
                  <div className="flex items-center gap-3 text-muted-foreground">
                    <Zap className="w-4 h-4 flex-shrink-0" />
                    <span>{customer.utilityName}</span>
                  </div>
                  <div className="flex items-center gap-3 text-muted-foreground">
                    <Building2 className="w-4 h-4 flex-shrink-0" />
                    <span>{customer.capacity}</span>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="border-border bg-card">
              <CardHeader className="pb-3">
                <CardTitle className="text-base font-semibold text-foreground">Activity Timeline</CardTitle>
              </CardHeader>
              <CardContent className="pt-0">
                <div className="relative">
                  <div className="absolute left-[15px] top-0 bottom-0 w-0.5 bg-border" />
                  <div className="space-y-4">
                    {TIMELINE_STEPS.map((step, index) => {
                      const isCompleted = index < currentStepIndex;
                      const isCurrent = index === currentStepIndex;
                      const isPending = index > currentStepIndex;
                      const StepIcon = step.icon;
                      const historyEntry = customer.statusHistory.find(h => h.status === step.id);

                      return (
                        <div key={step.id} className="relative flex items-start gap-3">
                          <div className={cn(
                            "relative z-10 flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center",
                            isCompleted && "bg-accent/20 text-accent",
                            isCurrent && "bg-secondary/20 text-secondary ring-2 ring-secondary/50",
                            isPending && "bg-muted text-muted-foreground"
                          )}>
                            <StepIcon className="w-3.5 h-3.5" />
                          </div>
                          <div className={cn("flex-1 pt-1", isPending && "opacity-40")}>
                            <p className={cn("text-sm font-medium", isCurrent ? "text-foreground" : "text-muted-foreground")}>
                              {step.label}
                            </p>
                            {historyEntry && (isCompleted || isCurrent) && (
                              <p className="text-[13px] text-muted-foreground mt-0.5">
                                {format(new Date(historyEntry.updatedAt), "MMM d, yyyy · h:mm a")}
                              </p>
                            )}
                          </div>
                          {isCompleted && <Check className="w-3.5 h-3.5 text-accent mt-2" />}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Right Content */}
          <div>
            {onboardingStep === 'info' ? (
              <ConsolidatedIndustryStep
                industries={industries}
                profileData={profileData}
                onUpdateIndustries={handleUpdateIndustries}
                onUpdateProfile={handleUpdateProfile}
                onNext={() => setOnboardingStep('bills')}
                onBack={() => navigate(dashboardPath)}
              />
            ) : (
              <BillUploadStep
                usesOpenAccess={profileData.uses_open_access === true}
                onNext={() => navigate(dashboardPath)}
                onBack={() => setOnboardingStep('info')}
              />
            )}
          </div>
        </div>
      </main>
    </div>
  );
};

/* Employee view: Top summary + Workflow Stepper + Sub-Status + Audit Log */
const SalesCustomerDetailEmployee = ({ id }: { id: string }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const fromPath = (location.state as any)?.from || "/employee/sales/leads";
  
  // Try MOCK_CUSTOMERS first, then fall back to RBAC tickets
  const customer = useMemo<CustomerData | undefined>(() => {
    const found = MOCK_CUSTOMERS.find(c => c.id === id);
    if (found) return found;
    
    const ticket = MOCK_TICKETS.find(t => t.id === id);
    if (!ticket) return undefined;
    
    const stageToStatus: Record<string, SalesStatus> = {
      "Customer Onboarding": "submitted",
      "Contact Scheduled": "contact_scheduled",
      "Demo Scheduled": "contact_scheduled",
      "Document Collection": "under_processing",
      "Document Review": "under_processing",
      "Ready for Installation": "ready_for_installation",
      "Installed": "installation",
      "Active": "active",
    };
    
    const status = stageToStatus[ticket.currentStage] || "submitted";
    const history = ticket.stageHistory.map(sh => ({
      status: stageToStatus[sh.stage] || "submitted" as SalesStatus,
      updatedAt: sh.enteredAt,
    }));
    
    return {
      id: ticket.id,
      requestId: `PROLT-${ticket.id}`,
      name: ticket.customerName,
      location: `${ticket.discom}, ${ticket.state}`,
      status,
      capacity: `${ticket.sanctionedLoadMW} MW`,
      joinedDate: ticket.createdDate.split('T')[0],
      email: `contact@${ticket.customerName.toLowerCase().replace(/\s+/g, '')}.com`,
      phone: '9876500000',
      utilityName: ticket.discom,
      region: ticket.region,
      state: ticket.state,
      salesCrm: ticket.assigneeName,
      statusHistory: history,
    };
  }, [id]);
  const [refreshKey, setRefreshKey] = useState(0);

  // Local pipeline state management
  const initialStage = customer ? statusToOnboardingStage(customer.status) : "customer_onboarding";
  const initialStageIdx = ONBOARDING_STAGES.findIndex(s => s.key === initialStage);

  const [currentStageKey, setCurrentStageKey] = useState<OnboardingStage>(initialStage);
  const [stepSubStatuses, setStepSubStatuses] = useState<Record<OnboardingStage, StepSubStatus>>(() => {
    const statuses = {} as Record<OnboardingStage, StepSubStatus>;
    ONBOARDING_STAGES.forEach((s, idx) => {
      if (idx < initialStageIdx) statuses[s.key] = "done";
      else if (idx === initialStageIdx) statuses[s.key] = "in_progress";
      else statuses[s.key] = "in_progress"; // future, won't show
    });
    return statuses;
  });

  const currentStageIdx = ONBOARDING_STAGES.findIndex(s => s.key === currentStageKey);
  const progressPercent = Math.round(((currentStageIdx + 1) / ONBOARDING_STAGES.length) * 100);

  // Sub-status modal state
  const [subStatusModal, setSubStatusModal] = useState<{ stage: OnboardingStage; newStatus: StepSubStatus } | null>(null);
  const [subStatusRemarks, setSubStatusRemarks] = useState("");

  // Document Review: "Send to Ops" modal
  const [sendToOpsModal, setSendToOpsModal] = useState(false);
  const [opsRemarks, setOpsRemarks] = useState("");

  if (!customer) {
    return (
      <div className="space-y-6">
        <Button variant="ghost" size="sm" onClick={() => navigate(fromPath)} className="text-muted-foreground">
          <ArrowLeft className="w-4 h-4 mr-2" /> Back to Portfolios
        </Button>
        <p className="text-center text-muted-foreground py-8">Customer not found</p>
      </div>
    );
  }

  const nextStage = currentStageIdx < ONBOARDING_STAGES.length - 1
    ? ONBOARDING_STAGES[currentStageIdx + 1].label
    : "Completed";

  const handleSubStatusChange = (stage: OnboardingStage, newStatus: StepSubStatus) => {
    if (newStatus === "dropped" && !isDroppedAllowed(stage)) {
      toast.error("Dropped status is not allowed after Installation");
      return;
    }
    setSubStatusModal({ stage, newStatus });
    setSubStatusRemarks("");
  };

  const confirmSubStatusChange = () => {
    if (!subStatusModal || !subStatusRemarks.trim()) {
      toast.error("Remarks are mandatory for all status changes");
      return;
    }
    const stageLabel = ONBOARDING_STAGES.find(s => s.key === subStatusModal.stage)?.label || subStatusModal.stage;
    const previousStatus = stepSubStatuses[subStatusModal.stage] || "in_progress";

    // Update sub-status for the current stage
    const newSubStatuses = { ...stepSubStatuses, [subStatusModal.stage]: subStatusModal.newStatus };

    if (subStatusModal.newStatus === "done") {
      // Mark current as done and advance to next stage
      if (currentStageIdx < ONBOARDING_STAGES.length - 1) {
        const nextStageKey = ONBOARDING_STAGES[currentStageIdx + 1].key;
        newSubStatuses[nextStageKey] = "in_progress";
        setCurrentStageKey(nextStageKey);
      } else {
        toast.success("🎉 Customer is now fully Active — Onboarding Complete!");
      }
    }
    // On Hold, In Progress, Dropped → stay on same stage

    setStepSubStatuses(newSubStatuses);

    addAuditEntry({
      customerId: id,
      action: `${stageLabel} status changed: ${STEP_SUB_STATUS_LABELS[previousStatus]} → ${STEP_SUB_STATUS_LABELS[subStatusModal.newStatus]} — "${subStatusRemarks.trim()}"`,
      employeeId: "EMP-S01",
      employeeName: customer.salesCrm || "Rajesh Kumar",
    });
    logEmployeeAction(
      `Step Status Change: ${stageLabel}`,
      `${customer.name}: ${STEP_SUB_STATUS_LABELS[previousStatus]} → ${STEP_SUB_STATUS_LABELS[subStatusModal.newStatus]}`,
      "success",
      { category: "Sales-Portfolio", oldValue: STEP_SUB_STATUS_LABELS[previousStatus], newValue: STEP_SUB_STATUS_LABELS[subStatusModal.newStatus] }
    );
    toast.success(`${stageLabel} → ${STEP_SUB_STATUS_LABELS[subStatusModal.newStatus]}`);
    setSubStatusModal(null);
    setRefreshKey(k => k + 1);
  };

  const handleSendToOps = () => {
    if (!opsRemarks.trim()) {
      toast.error("Remarks are mandatory");
      return;
    }
    addAuditEntry({
      customerId: id,
      action: `Document Review — Sent to Ops for Verification. "${opsRemarks.trim()}"`,
      employeeId: "EMP-S01",
      employeeName: "Rajesh Kumar",
    });
    logEmployeeAction(
      "Send to Ops",
      `${customer.name}: Documents sent for verification`,
      "success",
      { category: "Sales-Portfolio" }
    );
    toast.success("Documents sent to Ops for verification");
    setSendToOpsModal(false);
    setOpsRemarks("");
    setRefreshKey(k => k + 1);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="sm" onClick={() => navigate("/employee/sales/listings")} className="text-muted-foreground">
          <ArrowLeft className="w-4 h-4 mr-2" /> Back to Portfolios
        </Button>
        <h1 className="text-xl font-semibold text-foreground">{customer.name}</h1>
        <GlowPillBadge variant={STATUS_PILL_VARIANT[customer.status]}>
          {ONBOARDING_STAGES.find(s => s.key === currentStageKey)?.label || STATUS_LABELS[customer.status]}
        </GlowPillBadge>
      </div>

      {/* 8-Step Onboarding Progress Stepper */}
      <Card className="border-border bg-card">
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between">
            <CardTitle className="text-base font-semibold">Onboarding Pipeline</CardTitle>
            <span className="text-[13px] text-muted-foreground font-mono">{progressPercent}% Complete</span>
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          <OnboardingProgressBar currentStageKey={currentStageKey} stepSubStatuses={stepSubStatuses} />
          <Progress value={progressPercent} className="h-2" />
          <div className="flex items-center justify-between text-[13px]">
            <span className="text-muted-foreground">
              Current: <span className="text-foreground font-medium">{ONBOARDING_STAGES[currentStageIdx]?.label}</span>
            </span>
            <span className="text-muted-foreground">
              Next: <span className="text-foreground font-medium">{nextStage}</span>
            </span>
          </div>
        </CardContent>
      </Card>

      {/* Sub-Status Controls for Current Stage */}
      <Card className="border-border bg-card">
        <CardHeader className="pb-2">
          <CardTitle className="text-base font-semibold">Step Actions — {ONBOARDING_STAGES[currentStageIdx]?.label}</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-2">
            {(["in_progress", "on_hold", "done", "dropped"] as StepSubStatus[]).map(sub => {
              const disabled = sub === "dropped" && !isDroppedAllowed(currentStageKey);
              return (
                <Button
                  key={sub}
                  size="sm"
                  variant="outline"
                  disabled={disabled}
                  className={cn(
                    "text-[13px] gap-1.5",
                    sub === "in_progress" && "border-secondary/50 text-secondary hover:bg-secondary/10",
                    sub === "on_hold" && "border-yellow-500/50 text-yellow-600 hover:bg-yellow-500/10",
                    sub === "done" && "border-accent/50 text-accent hover:bg-accent/10",
                    sub === "dropped" && !disabled && "border-destructive/50 text-destructive hover:bg-destructive/10",
                    disabled && "opacity-40 cursor-not-allowed"
                  )}
                  onClick={() => handleSubStatusChange(currentStageKey, sub)}
                >
                  {STEP_SUB_STATUS_LABELS[sub]}
                  {disabled && <AlertTriangle className="w-3 h-3" />}
                </Button>
              );
            })}
          </div>
          {/* Document Review: Send to Ops CTA */}
          {currentStageKey === "document_review" && (
            <div className="mt-3 pt-3 border-t border-border">
              <Button
                size="sm"
                className="gap-1.5 bg-secondary text-secondary-foreground hover:bg-secondary/90"
                onClick={() => { setSendToOpsModal(true); setOpsRemarks(""); }}
              >
                <Send className="w-3.5 h-3.5" /> Send to Ops for Verification
              </Button>
              <p className="text-[13px] text-muted-foreground mt-1">
                If rejected → goes back to Document Collection. If approved → Ready for Installation.
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Customer Summary Card */}
      <Card className="border-border bg-card">
        <CardHeader className="pb-3">
          <CardTitle className="text-base font-semibold">Customer Summary</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="max-h-[400px] overflow-y-auto overflow-x-auto">
            <table className="w-full text-sm">
              <tbody>
                <tr className="border-b border-border/50">
                  <td className="px-3 py-2 text-muted-foreground font-medium w-36">Customer Name</td>
                  <td className="px-3 py-2 text-foreground">{customer.name}</td>
                  <td className="px-3 py-2 text-muted-foreground font-medium w-36">Request ID</td>
                  <td className="px-3 py-2 text-foreground font-mono text-[13px]">{customer.requestId}</td>
                </tr>
                <tr className="border-b border-border/50">
                  <td className="px-3 py-2 text-muted-foreground font-medium">Email</td>
                  <td className="px-3 py-2 text-foreground">{customer.email}</td>
                  <td className="px-3 py-2 text-muted-foreground font-medium">Phone</td>
                  <td className="px-3 py-2 text-foreground">+91 {customer.phone}</td>
                </tr>
                <tr className="border-b border-border/50">
                  <td className="px-3 py-2 text-muted-foreground font-medium">Region</td>
                  <td className="px-3 py-2 text-foreground">{customer.region}</td>
                  <td className="px-3 py-2 text-muted-foreground font-medium">State</td>
                  <td className="px-3 py-2 text-foreground">{customer.state}</td>
                </tr>
                <tr className="border-b border-border/50">
                  <td className="px-3 py-2 text-muted-foreground font-medium">DISCOM</td>
                  <td className="px-3 py-2 text-foreground">{customer.utilityName}</td>
                  <td className="px-3 py-2 text-muted-foreground font-medium">Sales CRM</td>
                  <td className="px-3 py-2 text-foreground">{customer.salesCrm}</td>
                </tr>
                <tr className="border-b border-border/50">
                  <td className="px-3 py-2 text-muted-foreground font-medium">Location</td>
                  <td className="px-3 py-2 text-foreground">{customer.location}</td>
                  <td className="px-3 py-2 text-muted-foreground font-medium">Capacity</td>
                  <td className="px-3 py-2 text-foreground font-medium">{customer.capacity}</td>
                </tr>
                <tr>
                  <td className="px-3 py-2 text-muted-foreground font-medium">Pending Action</td>
                  <td className="px-3 py-2 text-foreground font-medium text-secondary" colSpan={3}>{nextStage}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Audit Log */}
      <CustomerAuditLog key={refreshKey} customerId={id} />

      {/* Sub-Status Change Modal */}
      <Dialog open={!!subStatusModal} onOpenChange={(open) => !open && setSubStatusModal(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Update Step Status</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <p className="text-sm text-muted-foreground">
              Marking <span className="font-medium text-foreground">
                {subStatusModal && ONBOARDING_STAGES.find(s => s.key === subStatusModal.stage)?.label}
              </span> as <span className="font-medium text-foreground">
                {subStatusModal && STEP_SUB_STATUS_LABELS[subStatusModal.newStatus]}
              </span>
            </p>
            <div>
              <label className="text-sm font-medium">Remarks <span className="text-destructive">*</span></label>
              <Textarea
                value={subStatusRemarks}
                onChange={(e) => setSubStatusRemarks(e.target.value)}
                placeholder="Enter mandatory remarks for this status change..."
                className="mt-1"
                rows={3}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" size="sm" onClick={() => setSubStatusModal(null)}>Cancel</Button>
            <Button size="sm" onClick={confirmSubStatusChange} disabled={!subStatusRemarks.trim()}>Confirm</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Send to Ops Modal */}
      <Dialog open={sendToOpsModal} onOpenChange={setSendToOpsModal}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Send to Ops for Verification</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <p className="text-sm text-muted-foreground">
              Documents will be sent to the Operations team for verification. 
              If rejected, the ticket will return to <span className="font-medium text-foreground">Document Collection</span>.
            </p>
            <div>
              <label className="text-sm font-medium">Remarks <span className="text-destructive">*</span></label>
              <Textarea
                value={opsRemarks}
                onChange={(e) => setOpsRemarks(e.target.value)}
                placeholder="Add any notes for the Ops team..."
                className="mt-1"
                rows={3}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" size="sm" onClick={() => setSendToOpsModal(false)}>Cancel</Button>
            <Button size="sm" onClick={handleSendToOps} disabled={!opsRemarks.trim()}>
              <Send className="w-3.5 h-3.5 mr-1.5" /> Send
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

const SalesCustomerDetail = () => {
  const { id } = useParams<{ id: string }>();
  const location = useLocation();
  const isInsideEmployee = location.pathname.startsWith('/employee');

  if (isInsideEmployee) {
    return <SalesCustomerDetailEmployee id={id!} />;
  }

  return <SalesCustomerDetailStandalone id={id!} />;
};

export default SalesCustomerDetail;
