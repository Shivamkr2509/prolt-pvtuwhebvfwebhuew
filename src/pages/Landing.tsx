import { useState, useEffect, useRef, MouseEvent } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { isAuthenticated, getUserType } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { ThemeToggle } from "@/components/ThemeToggle";
import { ProltLogo } from "@/components/ProltLogo";
import { ProltLoaderAnimation } from "@/components/ProltLoaderAnimation";
import ProfileMenu from "@/components/ProfileMenu";

import {
  TrendingUp,
  BarChart3,
  Shield,
  Zap,
  Building2,
  ChevronRight,
  Star,
  ArrowRight,
  ArrowLeft,
  Mail,
  Phone,
  MapPin,
  Linkedin,
  Twitter,
  Youtube,
  Sparkles,
  Eye,
  FileText,
  ChevronDown,
  LayoutDashboard,
  ArrowDown,
  FlaskConical,
  Settings2,
  Loader2,
} from "lucide-react";
import { useUser, useIsReturningUser } from "@/contexts/UserContext";
import {
  ConsumerSavingsSnapshot,
  TraderRevenueCockpit,
  SolutionSection,
  LandingStateToggle,
  FirstTimeUserLanding,
  ReturningUserLanding,
  MobileNav,
  ScrollIndicator,
  ScrollToTop,
  FeatureCardsSection,
} from "@/components/landing";
import type { LandingState } from "@/components/landing";

import { HeroBackground } from "@/components/HeroBackground";
import { ImmersiveHero } from "@/components/landing/ImmersiveHero";


// Sample data for demo purposes
const SAMPLE_FORM_DATA = {
  state: "up",
  discom: "dvvnl",
  customerType: "hv2",
  hv1Category: "",
  voltageLevel: "33",
  month: "october",
  sanctionedLoad: "2.5",
  tod1Units: "45000",
  tod2Units: "62000",
  tod3Units: "38000",
  tod4Units: "18000",
  monthlyBilledUnits: "",
};

// HV-1 tariff rates: { fixedCharge (Rs/kVA/month), energyCharge (Rs/kVAh) }
const HV1_TARIFF: Record<string, { at11kV: { fixed: number; energy: number }; above11kV: { fixed: number; energy: number } }> = {
  a: {
    at11kV: { fixed: 430, energy: 8.32 },
    above11kV: { fixed: 400, energy: 8.12 },
  },
  b: {
    at11kV: { fixed: 380, energy: 7.70 },
    above11kV: { fixed: 360, energy: 7.50 },
  },
};

const fadeInUp = {
  hidden: { opacity: 0, y: 40 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.8 } },
};

const staggerContainer = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.2 },
  },
};

const scaleIn = {
  hidden: { opacity: 0, scale: 0.95 },
  visible: { opacity: 1, scale: 1, transition: { duration: 0.6 } },
};

const LANDING_STEPS = [
  { title: "Analyzing your energy profile...", duration: 2500 },
  { title: "Fetching IEX price patterns...", duration: 2000 },
  { title: "Mapping consumption to ToD slots...", duration: 2500 },
  { title: "Computing DISCOM costs...", duration: 2000 },
  { title: "Simulating OA opportunities...", duration: 3000 },
  { title: "Optimizing OA/DISCOM mix...", duration: 2500 },
  { title: "Generating savings estimate...", duration: 2500 },
];

// Month to Season mapping
const SUMMER_MONTHS = ["april", "may", "june", "july", "august", "september"];

// Voltage-based base energy charge rates (Rs/kVah) and demand charges (Rs/kVA/month)
const VOLTAGE_BASE_RATES: Record<string, { energyRate: number; demandCharge: number }> = {
  "11": { energyRate: 7.1, demandCharge: 300 }, // Up to 11 kV
  "33": { energyRate: 6.8, demandCharge: 290 }, // Above 11 kV up to 66 kV
  "66": { energyRate: 6.8, demandCharge: 290 }, // Above 11 kV up to 66 kV
  "132": { energyRate: 6.4, demandCharge: 280 }, // Above 66 kV up to 132 kV
};

const getSeason = (month: string) => {
  return SUMMER_MONTHS.includes(month) ? "summer" : "winter";
};

// Get ToD config with voltage-adjusted rates
const getTodConfig = (month: string, voltageLevel: string = "11") => {
  const voltageConfig = VOLTAGE_BASE_RATES[voltageLevel] || VOLTAGE_BASE_RATES["11"];
  const baseRate = voltageConfig.energyRate;
  const isSummer = getSeason(month) === "summer";

  // ToD adjustments: Peak +15%, Normal 0%, Off-Peak -15%
  const peakRate = baseRate * 1.15;
  const normalRate = baseRate;
  const offPeakRate = baseRate * 0.85;

  if (isSummer) {
    return {
      tod1: { label: "Off Peak (05:00-10:00)", rate: offPeakRate, type: "off-peak" },
      tod2: { label: "Normal (10:00-19:00)", rate: normalRate, type: "normal" },
      tod3: { label: "Peak (19:00-03:00)", rate: peakRate, type: "peak" },
      tod4: { label: "Normal (03:00-05:00)", rate: normalRate, type: "normal" },
    };
  } else {
    return {
      tod1: { label: "Normal (05:00-11:00)", rate: normalRate, type: "normal" },
      tod2: { label: "Normal (11:00-17:00)", rate: normalRate, type: "normal" },
      tod3: { label: "Peak (17:00-23:00)", rate: peakRate, type: "peak" },
      tod4: { label: "Off-Peak (23:00-05:00)", rate: offPeakRate, type: "off-peak" },
    };
  }
};

const Landing = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const forcePublic = new URLSearchParams(location.search).get("view") === "public";
  const demoState = new URLSearchParams(location.search).get("demo") as LandingState | null;
  const { userState } = useUser();
  const isReturning = useIsReturningUser();

  // Demo toggle state
  const [showDemoToggle, setShowDemoToggle] = useState(false);
  const [currentDemoState, setCurrentDemoState] = useState<LandingState>(demoState || "unlogged");

  const [useSampleData, setUseSampleData] = useState(false);
  const [formData, setFormData] = useState({
    state: "",
    discom: "",
    customerType: "",
    hv1Category: "",
    voltageLevel: "",
    month: "",
    sanctionedLoad: "",
    tod1Units: "",
    tod2Units: "",
    tod3Units: "",
    tod4Units: "",
    monthlyBilledUnits: "",
  });
  const [showResults, setShowResults] = useState(false);
  const [isCalculating, setIsCalculating] = useState(false);
  const [progressPercent, setProgressPercent] = useState(0);
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [showScrollIndicator, setShowScrollIndicator] = useState(true);
  const [results, setResults] = useState({ current: 0, optimized: 0, savings: 0, unitsConsumed: 0 });
  const cancelledRef = useRef(false);
  const [buttonProcessing, setButtonProcessing] = useState(false);

  // Update URL when demo state changes
  const handleDemoStateChange = (state: LandingState) => {
    setCurrentDemoState(state);
    navigate(`/?demo=${state}`, { replace: true });
  };

  // Handle sample data toggle
  const handleSampleDataToggle = (checked: boolean) => {
    setUseSampleData(checked);
    if (checked) {
      setFormData(SAMPLE_FORM_DATA);
      toast.info("Industry-standard parameters applied.");
    } else {
      setFormData({
        state: "",
        discom: "",
        customerType: "",
        hv1Category: "",
        voltageLevel: "",
        month: "",
        sanctionedLoad: "",
        tod1Units: "",
        tod2Units: "",
        tod3Units: "",
        tod4Units: "",
        monthlyBilledUnits: "",
      });
    }
  };

  // Auto-hide scroll indicator after 6 seconds
  useEffect(() => {
    const timer = setTimeout(() => {
      setShowScrollIndicator(false);
    }, 6000);
    return () => clearTimeout(timer);
  }, []);

  const voltageCharges: Record<string, number> = {
    "11": 1,
    "22": 2,
    "33": 3,
    "66": 5,
    "110": 9,
    "132": 11,
    "220": 18,
  };

  const handleCalculate = () => {
    const missingFields: string[] = [];
    if (!formData.state) missingFields.push("State");
    if (!formData.discom) missingFields.push("DISCOM");
    if (!formData.customerType) missingFields.push("Tariff");
    if (formData.customerType === "hv1" && !formData.hv1Category) missingFields.push("Consumer Category");
    if (!formData.voltageLevel) missingFields.push("Voltage Level");
    if (!formData.month) missingFields.push("Month");
    if (!formData.sanctionedLoad) missingFields.push("Sanctioned Load");
    if (formData.customerType === "hv2") {
      if (!formData.tod1Units) missingFields.push("ToD-1 Units");
      if (!formData.tod2Units) missingFields.push("ToD-2 Units");
      if (!formData.tod3Units) missingFields.push("ToD-3 Units");
      if (!formData.tod4Units) missingFields.push("ToD-4 Units");
    } else if (formData.customerType === "hv1") {
      if (!formData.monthlyBilledUnits) missingFields.push("Monthly Billed Units");
    }

    if (missingFields.length > 0) {
      toast.error(`Please fill in all required fields: ${missingFields.join(", ")}`);
      return;
    }

    setButtonProcessing(true);

    setTimeout(() => {
      setButtonProcessing(false);
      // Start calculating animation with 7-step progress
      setIsCalculating(true);
      setProgressPercent(0);
      setCurrentStepIndex(0);
      cancelledRef.current = false;

      const totalDuration = LANDING_STEPS.reduce((sum, step) => sum + step.duration, 0);
      let elapsedTime = 0;

      // Progress through steps
      const runSteps = async () => {
        for (let i = 0; i < LANDING_STEPS.length; i++) {
          if (cancelledRef.current) return;

          setCurrentStepIndex(i);
          const stepDuration = LANDING_STEPS[i].duration;
          const startProgress = (elapsedTime / totalDuration) * 100;
          const endProgress = ((elapsedTime + stepDuration) / totalDuration) * 100;

          // Animate progress within this step
          const startTime = Date.now();
          while (Date.now() - startTime < stepDuration) {
            if (cancelledRef.current) return;
            const stepProgress = (Date.now() - startTime) / stepDuration;
            const currentProgress = startProgress + (endProgress - startProgress) * stepProgress;
            setProgressPercent(Math.min(currentProgress, 100));
            await new Promise((resolve) => setTimeout(resolve, 50));
          }

          elapsedTime += stepDuration;
        }

        // Complete calculation
        if (!cancelledRef.current) {
          setProgressPercent(100);

          const sanctionedLoad = parseFloat(formData.sanctionedLoad) || 0;
          let currentCost = 0;
          let optimizedCost = 0;
          let totalUnits = 0;

          if (formData.customerType === "hv1") {
            // HV-1: flat fixed + energy charges, no ToD
            const category = formData.hv1Category === "b" ? "b" : "a";
            const isAt11kV = formData.voltageLevel === "11";
            const rates = isAt11kV ? HV1_TARIFF[category].at11kV : HV1_TARIFF[category].above11kV;
            // Sanctioned load entered in MW → convert to kVA (approx 1 MW = 1000 kVA)
            const sanctionedLoadKVA = sanctionedLoad * 1000;
            const billedUnits = parseFloat(formData.monthlyBilledUnits) || 0;
            totalUnits = billedUnits;
            currentCost = rates.fixed * sanctionedLoadKVA + rates.energy * billedUnits;
            // Prolt optimization: ~12% reduction on energy charges
            const optimizedRate = rates.energy * 0.88;
            optimizedCost = rates.fixed * sanctionedLoadKVA + optimizedRate * billedUnits;
          } else {
            // HV-2: existing ToD-based flow
            const todConfig = getTodConfig(formData.month, formData.voltageLevel);
            const tod1 = parseFloat(formData.tod1Units) || 0;
            const tod2 = parseFloat(formData.tod2Units) || 0;
            const tod3 = parseFloat(formData.tod3Units) || 0;
            const tod4 = parseFloat(formData.tod4Units) || 0;
            totalUnits = tod1 + tod2 + tod3 + tod4;

            const voltageConfig = VOLTAGE_BASE_RATES[formData.voltageLevel] || VOLTAGE_BASE_RATES["11"];
            const demandCharge = sanctionedLoad * voltageConfig.demandCharge;

            const energyCost =
              tod1 * todConfig.tod1.rate +
              tod2 * todConfig.tod2.rate +
              tod3 * todConfig.tod3.rate +
              tod4 * todConfig.tod4.rate;
            currentCost = energyCost + demandCharge;

            const optimizedRate = 4.8;
            const optimizedDemandCharge = demandCharge * 0.85;
            optimizedCost = totalUnits * optimizedRate + optimizedDemandCharge;
          }

          const savings = currentCost - optimizedCost;

          setResults({
            current: Math.round(currentCost),
            optimized: Math.round(optimizedCost),
            savings: Math.round(savings),
            unitsConsumed: Math.round(totalUnits),
          });

          setTimeout(() => {
            setIsCalculating(false);
            setShowResults(true);
          }, 500);
        }
      };

      runSteps();
    }, 500);
  };

  const handleSignupClick = () => {
    // Save both form data and results to localStorage
    localStorage.setItem("landingCalculatorData", JSON.stringify(formData));
    localStorage.setItem("landingCalculatorResults", JSON.stringify(results));

    // If user is already logged in, navigate directly to dashboard with upload step
    if (isAuthenticated()) {
      // Save sanctioned load to be pre-populated in dashboard
      localStorage.setItem("landingSanctionedLoad", formData.sanctionedLoad);
      navigate("/consumer-home");
    } else {
      navigate("/login?tab=signup&from=calculator");
    }
  };

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (!el) return;
    el.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const handleAnchorNav = (e: MouseEvent<HTMLAnchorElement>, id: string) => {
    e.preventDefault();
    scrollToSection(id);
    window.history.replaceState(null, "", `#${id}`);
  };

  const scrollToEstimator = () => {
    scrollToSection("estimator");
  };

  const valuePillars = [
    {
      icon: TrendingUp,
      title: "Predictive Pricing",
      description:
        "AI model trained on years of Energy Exchange + DISCOM price behavior to forecast optimal buying windows.",
    },
    {
      icon: FileText,
      title: "Regulatory Clarity",
      description: "Full breakdown of STU, SLDC, CTU charges with links to official sources. No hidden costs.",
    },
    {
      icon: Eye,
      title: "Transparent Bills",
      description: "See exactly how your bills are calculated, slot by slot. Complete visibility, no black box.",
    },
  ];

  // If demo mode is active, show the appropriate demo view
  if (demoState && !forcePublic) {
    if (currentDemoState === "first-time") {
      return (
        <>
          {/* Demo Toggle Button */}
          <Button
            variant="outline"
            size="sm"
            className="fixed top-4 right-4 z-[70] gap-2 bg-card/90 backdrop-blur-xl border-secondary/50"
            onClick={() => setShowDemoToggle(!showDemoToggle)}
          >
            <Settings2 className="w-4 h-4" />
            <Badge variant="secondary" className="bg-secondary/20 text-secondary border-0 text-xs">
              DEV
            </Badge>
          </Button>
          <AnimatePresence>
            {showDemoToggle && (
              <LandingStateToggle
                currentState={currentDemoState}
                onChange={handleDemoStateChange}
                onClose={() => setShowDemoToggle(false)}
              />
            )}
          </AnimatePresence>
          <FirstTimeUserLanding />
        </>
      );
    }

    if (currentDemoState === "returning") {
      return (
        <>
          {/* Demo Toggle Button */}
          <Button
            variant="outline"
            size="sm"
            className="fixed top-4 right-4 z-[70] gap-2 bg-card/90 backdrop-blur-xl border-secondary/50"
            onClick={() => setShowDemoToggle(!showDemoToggle)}
          >
            <Settings2 className="w-4 h-4" />
            <Badge variant="secondary" className="bg-secondary/20 text-secondary border-0 text-xs">
              DEV
            </Badge>
          </Button>
          <AnimatePresence>
            {showDemoToggle && (
              <LandingStateToggle
                currentState={currentDemoState}
                onChange={handleDemoStateChange}
                onClose={() => setShowDemoToggle(false)}
              />
            )}
          </AnimatePresence>
          <ReturningUserLanding />
        </>
      );
    }
  }

  // Show personalized view for returning users (unless forcing public marketing view)
  const shouldShowPersonalized = userState.isLoggedIn && isReturning && !forcePublic && !demoState;
  if (shouldShowPersonalized) {
    return (
      <div className="min-h-screen bg-background text-foreground font-outfit">
        <div className="fixed top-4 right-4 z-50">
          <Button
            variant="outline"
            size="sm"
            className="border-border/50"
            onClick={() => navigate("/?view=public", { replace: true })}
          >
            View Public Site
          </Button>
        </div>
        {userState.userType === "trader" ? <TraderRevenueCockpit /> : <ConsumerSavingsSnapshot />}
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background text-foreground font-outfit film-grain">
      {/* Demo Toggle Button - only shown when demo param exists */}
      {demoState && (
        <>
          <Button
            variant="outline"
            size="sm"
            className="fixed top-4 right-4 z-[70] gap-2 bg-card/90 backdrop-blur-xl border-secondary/50"
            onClick={() => setShowDemoToggle(!showDemoToggle)}
          >
            <Settings2 className="w-4 h-4" />
            <Badge variant="secondary" className="bg-secondary/20 text-secondary border-0 text-xs">
              DEV
            </Badge>
          </Button>
          <AnimatePresence>
            {showDemoToggle && (
              <LandingStateToggle
                currentState={currentDemoState}
                onChange={handleDemoStateChange}
                onClose={() => setShowDemoToggle(false)}
              />
            )}
          </AnimatePresence>
        </>
      )}

      {/* Glassmorphism Navigation */}
      <nav className="glass-nav fixed top-0 left-0 right-0 z-50">
        <div className="container mx-auto px-4 md:px-6 py-3 md:py-4 flex items-center justify-between">
          <div className="flex items-center gap-6 md:gap-10">
            <ProltLogo size="lg" onClick={() => navigate("/")} />
            <div className="hidden lg:flex items-center gap-8 text-sm font-medium font-cta tracking-wide">
              <Link to="/about" className="text-secondary hover:text-secondary/80 transition-colors duration-300">
                About Us
              </Link>
              <Link to="/contact" className="text-secondary hover:text-secondary/80 transition-colors duration-300">
                Contact Us
              </Link>
            </div>
          </div>
          <div className="flex items-center gap-2 md:gap-3">
            {/* Desktop only items */}
            <div className="hidden lg:flex items-center gap-3">
              <ThemeToggle />
              {isAuthenticated() ? (
                <>
                  <Button
                    variant="outline"
                    size="sm"
                    className="gap-2 border-border/50 hover:border-secondary/50"
                    onClick={() => navigate(getUserType() === "trader" ? "/trader-dashboard" : "/consumer-home")}
                  >
                    <LayoutDashboard className="w-4 h-4" />
                    Dashboard
                  </Button>
                  <ProfileMenu />
                </>
              ) : (
                <Button
                  variant="secondary"
                  size="sm"
                  className="glow-button font-medium"
                  onClick={() => navigate("/login?tab=login")}
                >
                  Login
                </Button>
              )}
            </div>

            {/* Mobile hamburger menu */}
            <MobileNav onAnchorNav={handleAnchorNav} />
          </div>
        </div>
      </nav>

      {/* Immersive HUD Hero — Prolt brand cover */}
      <ImmersiveHero
        onPrimaryCta={() => {
          if (isAuthenticated() && getUserType() === "consumer") {
            navigate("/dashboard");
          } else {
            scrollToEstimator();
          }
        }}
      />


      {/* Scroll to Top Button */}
      <ScrollToTop threshold={500} />

      {/* The Problem Section */}
      <section
        id="how-it-works"
        className="py-12 bg-muted/20 scroll-mt-24"
      >
        <div className="container mx-auto px-6">
          <motion.div
            className="max-w-4xl mx-auto text-center"
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "-100px" }}
            variants={staggerContainer}
          >
            <motion.p variants={fadeInUp} className="text-base uppercase tracking-[0.3em] text-muted-foreground font-semibold mb-4">
              The Problem
            </motion.p>
            <motion.h2 variants={fadeInUp} className="text-4xl md:text-5xl lg:text-6xl font-bold mb-5 leading-tight">
              No Access to <span className="text-accent">cheap & green</span> energy, No transparency and "0" Visibility.
            </motion.h2>
            <motion.p variants={fadeInUp} className="text-xl text-muted-foreground max-w-2xl mx-auto leading-relaxed">
              Computes and Manages the best available energy source for the given load at the given time of day for the
              consumer and dispatches the same choosing the right source, at the right time, at the best possible
              prices.
            </motion.p>

            {/* How It Works Steps */}
            <motion.div className="grid md:grid-cols-3 gap-6 mt-8" variants={staggerContainer}>
              {[
                { step: "01", title: "Upload Your Bills", desc: "DISCOM + OA monthly data" },
                { step: "02", title: "Prolt Analyzes", desc: "OA patterns & TOD mapping" },
                { step: "03", title: "See Your Savings", desc: "Slot-by-slot optimization" },
              ].map((item, index) => (
                <motion.div key={index} variants={fadeInUp} className="group">
                  <div className="text-7xl font-bold text-secondary/10 mb-4 group-hover:text-secondary/20 transition-colors duration-500">
                    {item.step}
                  </div>
                  <h3 className="text-xl font-semibold mb-2">{item.title}</h3>
                  <p className="text-sm text-muted-foreground">{item.desc}</p>
                </motion.div>
              ))}
            </motion.div>
          </motion.div>
        </div>
      </section>

      {/* Solution Section - Consumer & Trader Preview Cards */}
      <SolutionSection />

      {/* Feature Cards Section */}
      <FeatureCardsSection />

      {/* Trial Estimator Section */}
      <section id="estimator" className="py-10 scroll-mt-24">
        <div className="container mx-auto px-6">
          <motion.div
            className="text-center mb-10"
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "-100px" }}
            variants={fadeInUp}
          >
            <h2 className="text-3xl md:text-4xl font-bold mb-4">See Your Real Savings Potential</h2>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              Instant projection based on your current grid and tariff structure.
            </p>
          </motion.div>

          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "-100px" }}
            variants={scaleIn}
          >
            <Card className="max-w-2xl mx-auto bg-muted/40 backdrop-blur-xl border-border/50 p-6 lg:p-8">
              {isCalculating ? (
                <motion.div className="space-y-6 py-8" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                  <div className="text-center mb-2">
                    <h3 className="text-2xl md:text-3xl font-bold text-foreground tracking-tight">
                      Engineering Your Energy Profile
                    </h3>
                  </div>
                  <div className="flex justify-center mb-2">
                    <ProltLoaderAnimation size="lg" />
                  </div>
                  <div className="space-y-4">
                    <Progress value={progressPercent} className="h-2" />
                    <div className="text-center">
                      <p className="text-lg font-medium text-foreground mb-1">
                        {LANDING_STEPS[currentStepIndex]?.title}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        Step {currentStepIndex + 1} of {LANDING_STEPS.length}
                      </p>
                    </div>
                    <div className="flex justify-center gap-2 mt-4">
                      {LANDING_STEPS.map((_, index) => (
                        <div
                          key={index}
                          className={`w-2 h-2 rounded-full transition-colors ${
                            index < currentStepIndex
                              ? "bg-secondary"
                              : index === currentStepIndex
                                ? "bg-secondary animate-pulse"
                                : "bg-muted"
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                </motion.div>
              ) : !showResults ? (
                <div className="space-y-4">
                  {/* Industrial Baseline Toggle */}
                  <div className="flex items-center justify-between p-3 bg-muted/40 rounded-lg border border-border/50 border-l-2 border-l-primary">
                    <div className="flex items-center gap-2">
                      <div className="relative flex h-2 w-2">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75" />
                        <span className="relative inline-flex rounded-full h-2 w-2 bg-primary" />
                      </div>
                      <span className="text-sm font-medium font-mono tracking-wide">Run with Industrial Baseline Data</span>
                    </div>
                    <Switch checked={useSampleData} onCheckedChange={handleSampleDataToggle} />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label className="text-muted-foreground">State</Label>
                      <Select value={formData.state} onValueChange={(v) => setFormData({ ...formData, state: v })}>
                        <SelectTrigger className="mt-1.5 bg-background/50 border-border">
                          <SelectValue placeholder="Select state" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="up">Uttar Pradesh</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label className="text-muted-foreground">DISCOM</Label>
                      <Select value={formData.discom} onValueChange={(v) => setFormData({ ...formData, discom: v })}>
                        <SelectTrigger className="mt-1.5 bg-background/50 border-border">
                          <SelectValue placeholder="Select DISCOM" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="dvvnl">DVVNL</SelectItem>
                          <SelectItem value="mvvnl">MVVNL</SelectItem>
                          <SelectItem value="pvvnl">PVVNL</SelectItem>
                          <SelectItem value="puvvnl">PuVVNL</SelectItem>
                          <SelectItem value="kesco">KESCO</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label className="text-muted-foreground">Tariff</Label>
                      <Select
                        value={formData.customerType}
                        onValueChange={(v) => setFormData({ ...formData, customerType: v, hv1Category: "" })}
                      >
                        <SelectTrigger className="mt-1.5 bg-background/50 border-border">
                          <SelectValue placeholder="Select tariff" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="hv1">HV-1</SelectItem>
                          <SelectItem value="hv2">HV-2</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label className="text-muted-foreground">Voltage Level (kV)</Label>
                      <Select
                        value={formData.voltageLevel}
                        onValueChange={(v) => setFormData({ ...formData, voltageLevel: v })}
                      >
                        <SelectTrigger className="mt-1.5 bg-background/50 border-border">
                          <SelectValue placeholder="Select voltage" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="11">11 kV</SelectItem>
                          <SelectItem value="33">33 kV</SelectItem>
                          <SelectItem value="66">66 kV</SelectItem>
                          <SelectItem value="132">132 kV</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  {formData.customerType === "hv1" && (
                    <div>
                      <Label className="text-muted-foreground">Consumer Category</Label>
                      <Select
                        value={formData.hv1Category}
                        onValueChange={(v) => setFormData({ ...formData, hv1Category: v })}
                      >
                        <SelectTrigger className="mt-1.5 bg-background/50 border-border">
                          <SelectValue placeholder="Select consumer category" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="a">Commercial Loads / Private Institutions / Non-Domestic Bulk Power</SelectItem>
                          <SelectItem value="b">Public Institutions / Registered Societies / Residential Colonies / Townships / Residential Multi-Storied Buildings</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label className="text-muted-foreground">Month</Label>
                      <Select value={formData.month} onValueChange={(v) => setFormData({ ...formData, month: v })}>
                        <SelectTrigger className="mt-1.5 bg-background/50 border-border">
                          <SelectValue placeholder="Select month" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="january">January</SelectItem>
                          <SelectItem value="february">February</SelectItem>
                          <SelectItem value="march">March</SelectItem>
                          <SelectItem value="april">April</SelectItem>
                          <SelectItem value="may">May</SelectItem>
                          <SelectItem value="june">June</SelectItem>
                          <SelectItem value="july">July</SelectItem>
                          <SelectItem value="august">August</SelectItem>
                          <SelectItem value="september">September</SelectItem>
                          <SelectItem value="october">October</SelectItem>
                          <SelectItem value="november">November</SelectItem>
                          <SelectItem value="december">December</SelectItem>
                        </SelectContent>
                      </Select>
                      {formData.month && (
                        <p className="text-xs text-muted-foreground mt-1">
                          {getSeason(formData.month) === "summer" ? "Summer" : "Winter"} rates apply
                        </p>
                      )}
                    </div>
                    <div>
                      <Label className="text-muted-foreground">Sanctioned Load (MW)</Label>
                      <Input
                        type="number"
                        placeholder="e.g., 1.5"
                        value={formData.sanctionedLoad}
                        onChange={(e) => setFormData({ ...formData, sanctionedLoad: e.target.value })}
                        className="mt-1.5 bg-background/50 border-border"
                      />
                    </div>
                  </div>

                  {/* Billed Units Section */}
                  {formData.customerType === "hv2" && (
                    <div className="space-y-3 pt-2">
                      <Label className="text-muted-foreground font-medium">Billed Units (kVah)</Label>
                      <p className="text-xs text-muted-foreground/80 font-mono tracking-wide">
                        Configure your ToD-wise consumption to align with local tariff structures.
                      </p>
                      {formData.month && formData.voltageLevel && (
                        (() => {
                          const todConfig = getTodConfig(formData.month, formData.voltageLevel);
                          return (
                            <div className="grid grid-cols-2 gap-3">
                              <div>
                                <Label className="text-xs text-muted-foreground">
                                  ToD-1: {todConfig.tod1.label} @ ₹{todConfig.tod1.rate.toFixed(2)}
                                </Label>
                                <Input
                                  type="number"
                                  placeholder="Units"
                                  value={formData.tod1Units}
                                  onChange={(e) => setFormData({ ...formData, tod1Units: e.target.value })}
                                  className="mt-1 bg-background/50 border-border"
                                />
                              </div>
                              <div>
                                <Label className="text-xs text-muted-foreground">
                                  ToD-2: {todConfig.tod2.label} @ ₹{todConfig.tod2.rate.toFixed(2)}
                                </Label>
                                <Input
                                  type="number"
                                  placeholder="Units"
                                  value={formData.tod2Units}
                                  onChange={(e) => setFormData({ ...formData, tod2Units: e.target.value })}
                                  className="mt-1 bg-background/50 border-border"
                                />
                              </div>
                              <div>
                                <Label className="text-xs text-muted-foreground">
                                  ToD-3: {todConfig.tod3.label} @ ₹{todConfig.tod3.rate.toFixed(2)}
                                </Label>
                                <Input
                                  type="number"
                                  placeholder="Units"
                                  value={formData.tod3Units}
                                  onChange={(e) => setFormData({ ...formData, tod3Units: e.target.value })}
                                  className="mt-1 bg-background/50 border-border"
                                />
                              </div>
                              <div>
                                <Label className="text-xs text-muted-foreground">
                                  ToD-4: {todConfig.tod4.label} @ ₹{todConfig.tod4.rate.toFixed(2)}
                                </Label>
                                <Input
                                  type="number"
                                  placeholder="Units"
                                  value={formData.tod4Units}
                                  onChange={(e) => setFormData({ ...formData, tod4Units: e.target.value })}
                                  className="mt-1 bg-background/50 border-border"
                                />
                              </div>
                            </div>
                          );
                        })()
                      )}
                    </div>
                  )}

                  {formData.customerType === "hv1" && (
                    <div className="pt-2">
                      <Label className="text-muted-foreground font-medium">Monthly Billed Units (kVAh)</Label>
                      <Input
                        type="number"
                        placeholder="Enter total monthly billed units"
                        value={formData.monthlyBilledUnits}
                        onChange={(e) => setFormData({ ...formData, monthlyBilledUnits: e.target.value })}
                        className="mt-1.5 bg-background/50 border-border"
                      />
                    </div>
                  )}

                  <Button
                    variant="accent"
                    className="w-full py-6 mt-4 relative overflow-hidden"
                    onClick={handleCalculate}
                    disabled={buttonProcessing}
                  >
                    {buttonProcessing ? (
                      <span className="flex items-center gap-2">
                        <Loader2 className="w-5 h-5 animate-spin" />
                        Processing...
                      </span>
                    ) : (
                      <>
                        Generate Preliminary Audit
                        <ChevronRight className="ml-2 w-5 h-5" />
                      </>
                    )}
                  </Button>
                </div>
              ) : (
                <motion.div
                  className="space-y-6"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5 }}
                >
                  {/* Hero Savings Block */}
                  <div className="text-center mb-6">
                    <p className="text-[11px] font-mono text-primary/80 tracking-[0.18em] uppercase mb-2">
                      <span className="inline-block w-1.5 h-1.5 rounded-full bg-primary mr-2 align-middle animate-pulse" />
                      Preliminary Audit
                    </p>
                    <p className="text-muted-foreground mb-3 text-sm tracking-wide uppercase">Your Estimated Monthly Savings</p>

                    {/* Glowing Hero Amount */}
                    <p className="text-5xl font-bold text-foreground hero-amount-glow">
                      ₹{results.savings.toLocaleString()}
                    </p>
                  </div>

                  {/* Comparison Cards */}
                  <div className="grid grid-cols-2 gap-4">
                    <Card className="bg-accent/10 border-accent/20 p-4 text-center rounded-md">
                      <p className="text-sm text-muted-foreground mb-1">DISCOM-Only Cost</p>
                      <p className="text-2xl font-bold text-accent">₹{results.current.toLocaleString()}</p>
                    </Card>
                    <Card className="bg-secondary/10 border-success/30 p-4 text-center rounded-md win-glow">
                      <p className="text-sm text-muted-foreground mb-1">With Prolt Energy Mix</p>
                      <p className="text-2xl font-bold text-secondary">₹{results.optimized.toLocaleString()}</p>
                    </Card>
                  </div>

                  {/* Upfront Disclaimer */}
                  <p className="text-sm text-center text-muted-foreground italic px-3 leading-relaxed">
                    Calculations are based on regional baselines and standard ToD patterns. For a <span className="font-bold not-italic text-foreground">Precision-Grade Audit</span> tailored to your actual data, utilize our full assistant below.
                  </p>

                  {/* Conversion CTA */}
                  <div className="bg-card border border-border/60 rounded-md p-5 text-center shadow-sm">
                    <p className="text-base font-semibold text-foreground mb-1">
                      Ready to Eliminate the Guesswork?
                    </p>
                    <p className="text-xs text-muted-foreground mb-4">
                      Sync your actual data for 100% accuracy.
                    </p>
                    <Button
                      className="w-full bg-success text-success-foreground hover:bg-success/90 hover:scale-[1.03] shadow-lg shadow-success/25 transition-all duration-300 rounded-md font-semibold tracking-wide text-sm"
                      onClick={handleSignupClick}
                    >
                      Unlock Hidden Savings →
                    </Button>
                  </div>

                  {/* Secondary Link */}
                  <button
                    className="w-full text-center text-sm text-muted-foreground hover:text-foreground underline underline-offset-4 transition-colors"
                    onClick={() => setShowResults(false)}
                  >
                    ← Calculate Again
                  </button>
                </motion.div>
              )}
            </Card>
          </motion.div>
        </div>
      </section>

      {/* Testimonials Section */}
      <section id="testimonials" className="py-10">
        <div className="container mx-auto px-6">
          <motion.div
            className="text-center mb-8"
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "-100px" }}
            variants={fadeInUp}
          >
            <h2 className="text-3xl md:text-4xl font-bold mb-4">Proven Results, Tangible Savings</h2>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              See how leading industrial players are transforming their energy costs with Prolt.
            </p>
          </motion.div>

          <motion.div
            className="grid md:grid-cols-2 gap-8 max-w-4xl mx-auto"
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "-100px" }}
            variants={staggerContainer}
          >
            <motion.div variants={fadeInUp}>
              <Card className="bg-card/60 border-border/40 p-6 h-full hover:shadow-lg hover:shadow-secondary/10 transition-all">
                <div className="flex items-center gap-1 mb-4">
                  {[...Array(5)].map((_, i) => (
                    <Star key={i} className="w-4 h-4 fill-accent text-accent" />
                  ))}
                </div>
                <p className="text-muted-foreground mb-4 italic">
                  "Prolt helped us reduce our electricity costs by 35% in the first quarter. The transparent breakdown
                  of charges gave our CFO complete visibility."
                </p>
                <div>
                  <p className="font-semibold">Rajesh Kumar</p>
                  <p className="text-sm text-muted-foreground">Operations Head, Aggarwal Rice Industries</p>
                </div>
              </Card>
            </motion.div>

            <motion.div variants={fadeInUp}>
              <Card className="bg-card/60 border-border/40 p-6 h-full hover:shadow-lg hover:shadow-secondary/10 transition-all">
                <div className="flex items-center gap-1 mb-4">
                  {[...Array(5)].map((_, i) => (
                    <Star key={i} className="w-4 h-4 fill-accent text-accent" />
                  ))}
                </div>
                <p className="text-muted-foreground mb-4 italic">
                  "The predictive trading model consistently beats our previous procurement strategy. We're saving ₹4+
                  lakhs monthly on a 500kVA load."
                </p>
                <div>
                  <p className="font-semibold">Priya Sharma</p>
                  <p className="text-sm text-muted-foreground">Plant Manager, Arce Industries</p>
                </div>
              </Card>
            </motion.div>
          </motion.div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-10 bg-gradient-to-br from-secondary/5 via-transparent to-accent/5">
        <div className="container mx-auto px-6 text-center">
          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "-100px" }}
            variants={fadeInUp}
          >
            <h2 className="text-3xl md:text-4xl font-bold mb-4">Ready to Optimize Your Energy Costs?</h2>
            <p className="text-muted-foreground mb-8 max-w-xl mx-auto">
              Join hundreds of industrial consumers who are achieving significant savings on their electricity bills with Prolt's intelligent energy optimization platform.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Button size="lg" variant="accent" className="px-8" onClick={() => navigate("/login?tab=signup")}>
                Get Started Free
                <ArrowRight className="ml-2 w-5 h-5" />
              </Button>
              <Button
                size="lg"
                variant="outline"
                onClick={() => navigate(isAuthenticated() ? "/consumer-home" : "/login?redirect=/consumer-home")}
              >
                <Sparkles className="w-4 h-4 mr-2" />
                Try Savings Assistant
              </Button>
            </div>
          </motion.div>
        </div>
      </section>
    </div>
  );
};

export default Landing;
