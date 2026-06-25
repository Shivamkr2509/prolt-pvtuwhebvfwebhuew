import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { isAuthenticated, getUserType } from "@/lib/auth";
import { ThemeToggle } from "@/components/ThemeToggle";
import { NotificationBell } from "@/components/consumer/NotificationBell";

import ProfileMenu from "@/components/ProfileMenu";
import { 
  EnergyUsageTimeline,
  SavingsAchievedCard,
  FutureSavingsCard,
  EstimatedBillCard
} from "@/components/consumer";
import { TODForecastChart, WINTER_TOD } from "@/components/consumer/TODForecastChart";
import { MarketWatchWidget } from "@/components/consumer/MarketWatchWidget";

import { ProfileDetailsCard } from "@/components/consumer/ProfileDetailsCard";
import { NewsAlertsPanel } from "@/components/consumer/NewsAlertsPanel";
import { CriticalAlarmsCard } from "@/components/consumer/CriticalAlarmsCard";
import { WeatherWidget } from "@/components/consumer/WeatherWidget";
import { LiveMeterKPIWidget } from "@/components/consumer/LiveMeterKPIWidget";

import { generateConsumerDashboardData, generateTODForecast7Days } from "@/lib/consumerDashboardData";
import { ConsumerDashboardData, TODForecast7Day } from "@/components/consumer/types";
import { useLiveMeterData } from "@/hooks/useLiveMeterData";
import { supabase } from "@/integrations/supabase/client";
import { getSharedDemoData } from "@/lib/sharedProfileData";
import { 
  HelpCircle, Settings, ArrowLeft, FileText, Gauge, Files, 
  Calculator, TrendingUp, ChevronDown, Zap, Send,
  Info, Phone, Wallet, BookOpen, Scale, Scroll, BarChart3, ShieldCheck
} from "lucide-react";
import { ProltLogo } from "@/components/ProltLogo";
import { cn } from "@/lib/utils";

const ConsumerHome = () => {
  const navigate = useNavigate();
  const [dashboardData, setDashboardData] = useState<ConsumerDashboardData | null>(null);
  const [todForecast, setTodForecast] = useState<TODForecast7Day | null>(null);
  const [selectedMonth, setSelectedMonth] = useState<Date>(new Date());
  const [usesOpenAccess, setUsesOpenAccess] = useState<boolean>(true);
  const [profileCompletion, setProfileCompletion] = useState<number>(65);
  const [profileLoaded, setProfileLoaded] = useState<boolean>(false);
  const [profileId, setProfileId] = useState<string | null>(null);
  const [oaStartDate, setOaStartDate] = useState<string | null>(null);
  
  const sharedDemoData = getSharedDemoData();
  const [industries, setIndustries] = useState<any[]>(sharedDemoData.industries);
  const [profile, setProfile] = useState<any>({
    full_name: sharedDemoData.profile.full_name,
    email: sharedDemoData.profile.email,
    uses_open_access: sharedDemoData.profile.uses_open_access,
    gst_number: sharedDemoData.profile.gst_number,
    gst_verified: sharedDemoData.profile.gst_verified
  });
  const liveData = useLiveMeterData();

  // Check authentication and fetch user profile
  useEffect(() => {
    let isMounted = true;

    const loadProfile = async () => {
      if (!isAuthenticated()) {
        navigate("/login", { replace: true });
        return;
      }

      if (getUserType() === 'trader') {
        navigate("/trader-dashboard", { replace: true });
        return;
      }

      try {
        const { data: { session } } = await supabase.auth.getSession();
        const user = session?.user;
        
        if (user) {
          const { data: profileData } = await supabase
            .from("consumer_profiles")
            .select("*")
            .eq("user_id", user.id)
            .maybeSingle();

          if (isMounted && profileData) {
            setProfile(profileData);
            setProfileId(profileData.id);
            setUsesOpenAccess(profileData.uses_open_access ?? false);
            setProfileCompletion(profileData.profile_completion_percentage ?? 0);
            setOaStartDate(profileData.oa_start_date ?? null);

            const { data: industriesData } = await supabase
              .from("consumer_industries")
              .select("*")
              .eq("profile_id", profileData.id);

            if (isMounted) {
              setIndustries(industriesData || []);
            }
          }
        }
        if (isMounted) setProfileLoaded(true);
      } catch (error) {
        console.error("Error fetching profile:", error);
        if (isMounted) setProfileLoaded(true);
      }
    };

    loadProfile();
    return () => { isMounted = false; };
  }, [navigate]);

  useEffect(() => {
    const data = generateConsumerDashboardData();
    setDashboardData(data);
    setTodForecast(generateTODForecast7Days());
  }, []);

  // Live welcome time
  const [welcomeTime, setWelcomeTime] = useState(new Date());
  useEffect(() => {
    const interval = setInterval(() => setWelcomeTime(new Date()), 1000);
    return () => clearInterval(interval);
  }, []);

  if (!dashboardData || !dashboardData.energyTimeline) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="animate-pulse text-muted-foreground">Loading...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background font-outfit flex flex-col">
      {/* ─── SINGLE CONSOLIDATED HEADER ─── */}
      <header className="shrink-0 bg-card/95 backdrop-blur-sm border-b border-border px-4 lg:px-6 h-12 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={() => navigate("/")} className="h-8 w-8">
            <ArrowLeft className="w-4 h-4" />
          </Button>
          <ProltLogo size="sm" onClick={() => navigate("/")} />
        </div>
        
        <div className="flex items-center gap-1">
          {/* Action Center Dropdown - quick access to consumer tools */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="sm" className="gap-1.5 text-muted-foreground hover:text-foreground text-xs">
                <BookOpen className="w-3.5 h-3.5" />
                <span className="hidden md:inline">Action Center</span>
                <ChevronDown className="w-3 h-3" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-52">
              <DropdownMenuItem onClick={() => {
                localStorage.setItem('insightsExplorerData', JSON.stringify({
                  billData: dashboardData?.energyTimeline,
                  selectedDate: selectedMonth.toISOString(),
                  sourceRoute: '/consumer-home',
                  usesOpenAccess,
                  profile: {
                    sanctionedLoad: industries[0]?.sanctioned_load ? parseInt(industries[0].sanctioned_load) : 2500,
                    category: industries[0]?.voltage_level?.includes('33') ? 'HT Industrial' : 'LT Industrial'
                  }
                }));
                navigate("/insights");
              }}>
                <FileText className="w-4 h-4 mr-2" />
                Bill Insights
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => navigate("/prolt-meter-insights")}>
                <Gauge className="w-4 h-4 mr-2" />
                Prolt Meter
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => navigate("/bills-documents")}>
                <Files className="w-4 h-4 mr-2" />
                Bills & Docs
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => navigate("/reports")}>
                <BarChart3 className="w-4 h-4 mr-2" />
                Reports
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => navigate("/savings-assistant")}>
                <Calculator className="w-4 h-4 mr-2" />
                Savings Assistant
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => navigate("/statements")}>
                <Wallet className="w-4 h-4 mr-2" />
                Statements
              </DropdownMenuItem>
              {usesOpenAccess && (
                <DropdownMenuItem onClick={() => navigate("/energy-request")}>
                  <Send className="w-4 h-4 mr-2" />
                  Create Request
                </DropdownMenuItem>
              )}
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => navigate('/resource-center')}>
                <BookOpen className="w-4 h-4 mr-2" />
                Resource Center
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => navigate('/business-rules')}>
                <Scroll className="w-4 h-4 mr-2" />
                Business Rules
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          <Button variant="ghost" size="sm" className="hidden md:flex gap-1.5 text-muted-foreground hover:text-foreground text-xs" onClick={() => navigate("/help")}>
            <HelpCircle className="w-3.5 h-3.5" />
            <span>Help</span>
          </Button>
          <Button variant="ghost" size="sm" className="hidden md:flex gap-1.5 text-muted-foreground hover:text-foreground text-xs" onClick={() => navigate("/about")}>
            <Info className="w-3.5 h-3.5" />
            <span>About</span>
          </Button>
          <Button variant="ghost" size="sm" className="hidden md:flex gap-1.5 text-muted-foreground hover:text-foreground text-xs" onClick={() => navigate("/contact")}>
            <Phone className="w-3.5 h-3.5" />
            <span>Contact</span>
          </Button>
          <Button variant="ghost" size="sm" className="hidden md:flex gap-1.5 text-muted-foreground hover:text-foreground text-xs" onClick={() => navigate("/customer-approval")}>
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Bid Approval</span>
          </Button>

          <NotificationBell />
          <ThemeToggle />
          <ProfileMenu />
        </div>
      </header>

      {/* ─── COMPACT WELCOME ROW ─── */}
      <div className="shrink-0 px-4 lg:px-6 h-8 border-b border-border/30 bg-muted/20 flex items-center justify-between">
        <p className="text-xs text-muted-foreground">
          Welcome back, <span className="font-medium text-foreground">{profile.full_name || 'User'}</span>
        </p>
        <p className="text-xs text-muted-foreground font-mono tabular-nums">
          {welcomeTime.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })}
          {' '}
          {welcomeTime.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false })}
        </p>
      </div>

      {/* ─── THREE COLUMN LAYOUT with scroll-snap ─── */}
      <div className="flex-1 pb-12">
        <div className="dashboard-wide px-4 lg:px-6">
          <div className="flex gap-4 lg:gap-5 items-start">
            
            {/* LEFT SIDEBAR */}
            <aside className="hidden lg:block w-[250px] 2xl:w-[270px] shrink-0 py-3">
              <div className="sticky top-0 space-y-3">
                <div className="bg-card/80 rounded-lg border border-border/40 p-3 shadow-sm">
                  <ProfileDetailsCard 
                    profile={profile}
                    industry={industries[0] || null}
                    profileCompletion={profileCompletion}
                  />
                </div>
                <Card className="rounded-lg border border-border/50 shadow-sm overflow-hidden">
                  <WeatherWidget 
                    location={industries[0]?.city_town || "Lucknow"}
                    state={industries[0]?.state || "Uttar Pradesh"}
                  />
                </Card>
                <Card className="rounded-lg border border-border/50 shadow-sm">
                  <CriticalAlarmsCard />
                </Card>
              </div>
            </aside>

            {/* CENTER CONTENT */}
            <main className="flex-1 min-w-0 py-3">
              {/* ── FIRST FOLD: Load Consumed Today ── */}
              <div className="flex flex-col">
                <Card className="rounded-lg border border-border/50 shadow-sm">
                  <EnergyUsageTimeline 
                    data={dashboardData.energyTimeline}
                    selectedDate={selectedMonth}
                    onDateChange={setSelectedMonth}
                    liveData={liveData}
                    usesOpenAccess={usesOpenAccess}
                    compact
                  />
                </Card>
              </div>

              {/* KPI Summary Cards */}
              <h2 className="text-lg font-semibold text-foreground pt-3">Energy Cost Overview</h2>
              <div className={cn(
                "grid gap-3 shrink-0 pt-3",
                usesOpenAccess 
                  ? "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3" 
                  : "grid-cols-1 sm:grid-cols-2"
              )}>
                {usesOpenAccess && dashboardData.savingsAchieved && (
                  <SavingsAchievedCard data={dashboardData.savingsAchieved} compact />
                )}
                {dashboardData.futureSavings && (
                  <FutureSavingsCard data={dashboardData.futureSavings} usesOpenAccess={usesOpenAccess} compact />
                )}
                {dashboardData.estimatedBillData && (
                  <EstimatedBillCard data={dashboardData.estimatedBillData} usesOpenAccess={usesOpenAccess} compact />
                )}
              </div>

              {/* ── SECOND FOLD: 7-Day Demand Forecast ── */}
              <div className="flex flex-col gap-3 pt-3 pb-3">
                <Card className="rounded-lg border border-border/50 shadow-sm p-4">
                  {todForecast && (
                    <TODForecastChart 
                      data={todForecast}
                      onCreateRequest={usesOpenAccess ? () => navigate('/energy-request') : undefined}
                      compact
                    />
                  )}
                </Card>
              </div>

              {/* Mobile: sidebar content */}
              <div className="lg:hidden space-y-3 pt-3 pb-10">
                <CriticalAlarmsCard />
                <WeatherWidget 
                  location={industries[0]?.city_town || "Lucknow"}
                  state={industries[0]?.state || "Uttar Pradesh"}
                />
                <NewsAlertsPanel 
                  usesOpenAccess={usesOpenAccess}
                  pendingBillsCount={2}
                  profileCompletion={profileCompletion}
                />
              </div>
            </main>

            {/* RIGHT SIDEBAR */}
            <aside className="hidden lg:block w-[250px] 2xl:w-[270px] shrink-0 py-3">
              <div className="sticky top-0 space-y-3">
              <LiveMeterKPIWidget 
                liveData={liveData}
                onClick={() => navigate("/prolt-meter-insights")}
              />
              <MarketWatchWidget />
              
              <NewsAlertsPanel 
                usesOpenAccess={usesOpenAccess}
                pendingBillsCount={2}
                profileCompletion={profileCompletion}
              />
              </div>
            </aside>
            
          </div>
        </div>
      </div>
      
    </div>
  );
};

export default ConsumerHome;
