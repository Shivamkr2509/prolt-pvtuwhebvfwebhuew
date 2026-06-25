import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { ProltLogo } from "@/components/ProltLogo";
import { ThemeToggle } from "@/components/ThemeToggle";
import { ArrowLeft, RefreshCw, BarChart3 } from "lucide-react";
import { isAuthenticated, getUserType } from "@/lib/auth";
import { useToast } from "@/hooks/use-toast";
import {
  PortfolioAnalysisKPIStrip,
  CostSavingsSection,
  OAMetricsSection,
  ActionsNeededToday,
  TraderPerformanceScoreCard,
  ConsumerRankingSection,
  TimeDurationSelector,
  generateFintechDashboardData,
  generateProfitDashboardData,
} from "@/components/trader/dashboard";
import { ProfitAnalytics, FintechPortfolioAnalytics, FintechConsumerData } from "@/components/trader/types";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import { TimeDuration, DateRange, getDateRangeForDuration } from "@/lib/dateRangeUtils";

export default function TraderProfitDashboard() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [analytics, setAnalytics] = useState<ProfitAnalytics | null>(null);
  const [fintechData, setFintechData] = useState<FintechPortfolioAnalytics | null>(null);
  const [selectedConsumer, setSelectedConsumer] = useState<FintechConsumerData | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<Date>(new Date());
  
  // Load persisted duration from localStorage
  const getInitialDuration = (): TimeDuration => {
    const stored = localStorage.getItem('trader_time_duration');
    return (stored as TimeDuration) || 'last30days';
  };
  
  const [selectedDuration, setSelectedDuration] = useState<TimeDuration>(getInitialDuration);
  const [dateRange, setDateRange] = useState<DateRange>(() => getDateRangeForDuration(getInitialDuration()));

  const handleDurationChange = (duration: TimeDuration, range: DateRange) => {
    setSelectedDuration(duration);
    setDateRange(range);
    localStorage.setItem('trader_time_duration', duration);
  };

  const loadData = () => {
    const generatedFintechData = generateFintechDashboardData();
    const profitData = generateProfitDashboardData(generatedFintechData);
    setFintechData(generatedFintechData);
    setAnalytics(profitData);
    setLastUpdated(new Date());
  };

  useEffect(() => {
    if (!isAuthenticated()) {
      navigate('/login', { replace: true });
      return;
    }
    if (getUserType() !== 'trader') {
      navigate('/dashboard', { replace: true });
      return;
    }
    
    loadData();
  }, [navigate]);

  const handleRefresh = () => {
    setIsRefreshing(true);
    setTimeout(() => {
      loadData();
      setIsRefreshing(false);
      toast({ title: "Data refreshed", description: "Portfolio analysis updated." });
    }, 500);
  };

  const handleConsumerClick = (consumer: FintechConsumerData) => {
    setSelectedConsumer(consumer);
  };

  const formatCurrency = (value: number) => {
    if (value >= 100000) return `₹${(value / 100000).toFixed(1)}L`;
    if (value >= 1000) return `₹${(value / 1000).toFixed(1)}K`;
    return `₹${value}`;
  };

  if (!analytics || !fintechData) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin w-8 h-8 border-2 border-secondary border-t-transparent rounded-full mx-auto mb-4" />
          <p className="text-muted-foreground">Loading portfolio analysis...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background font-outfit">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-card border-b border-border">
        <div className="max-w-[1600px] mx-auto px-4 md:px-6 py-3 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => navigate("/trader-dashboard")}
              className="text-muted-foreground hover:text-foreground"
            >
              <ArrowLeft className="w-4 h-4 mr-2" />
              Dashboard
            </Button>
            <div className="h-6 w-px bg-border" />
            <div onClick={() => navigate("/")} className="cursor-pointer">
              <ProltLogo size="md" />
            </div>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-xs text-muted-foreground">
              Updated {lastUpdated.toLocaleTimeString()}
            </span>
            <ThemeToggle />
            <Button
              variant="outline"
              size="sm"
              onClick={handleRefresh}
            >
              <RefreshCw className={cn("w-4 h-4", isRefreshing && "animate-spin")} />
            </Button>
          </div>
        </div>
      </header>

      {/* Hero Banner */}
      <div className="bg-card border-b border-border">
        <div className="max-w-[1600px] mx-auto px-4 md:px-6 py-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-secondary/10">
                <BarChart3 className="w-6 h-6 text-secondary" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-foreground">Portfolio Analysis</h1>
                <p className="text-sm text-muted-foreground">Deep dive into portfolio performance and optimization opportunities</p>
              </div>
            </div>
            <TimeDurationSelector
              value={selectedDuration}
              onChange={handleDurationChange}
            />
          </div>
          {/* Date Range Label */}
          <div className="mt-2 text-xs text-muted-foreground">
            Showing data for: <span className="font-medium text-foreground">{dateRange.label}</span>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <main className="max-w-[1600px] mx-auto px-4 md:px-6 py-6 space-y-6">
        {/* Section A: Top KPIs */}
        <section>
          <PortfolioAnalysisKPIStrip analytics={analytics} fintechData={fintechData} />
        </section>

        {/* Section B: Cost & Savings + OA Metrics */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <CostSavingsSection analytics={fintechData} />
          <OAMetricsSection analytics={fintechData} />
        </div>

        {/* Section C: Actions + Performance Score */}
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_400px] gap-6">
          <ActionsNeededToday consumers={fintechData.fintechConsumers} maxActions={5} />
          <TraderPerformanceScoreCard analytics={fintechData} />
        </div>

        {/* Section D: Consumer Rankings */}
        <section>
          <ConsumerRankingSection 
            consumers={fintechData.fintechConsumers} 
            onConsumerClick={handleConsumerClick}
          />
        </section>
      </main>

      {/* Consumer Detail Side Panel */}
      <Sheet open={!!selectedConsumer} onOpenChange={() => setSelectedConsumer(null)}>
        <SheetContent className="w-full sm:max-w-xl overflow-y-auto bg-card">
          {selectedConsumer && (
            <>
              <SheetHeader className="pb-4 border-b border-border">
                <SheetTitle className="text-xl text-foreground">{selectedConsumer.name}</SheetTitle>
                <p className="text-sm text-muted-foreground">{selectedConsumer.state} • {selectedConsumer.discom}</p>
              </SheetHeader>
              <div className="py-6 space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="p-3 bg-muted/30 rounded-lg">
                    <p className="text-xs text-muted-foreground mb-1">Monthly Spend</p>
                    <p className="text-lg font-bold text-foreground">{formatCurrency(selectedConsumer.monthlySpend)}</p>
                  </div>
                  <div className="p-3 bg-cockpit-profit/10 rounded-lg">
                    <p className="text-xs text-muted-foreground mb-1">Savings Opportunity</p>
                    <p className="text-lg font-bold text-cockpit-profit">{formatCurrency(selectedConsumer.savingsOpportunity)}</p>
                  </div>
                  <div className="p-3 bg-muted/30 rounded-lg">
                    <p className="text-xs text-muted-foreground mb-1">OA Penetration</p>
                    <p className="text-lg font-bold text-foreground">{selectedConsumer.oaPenetrationPercent}%</p>
                  </div>
                  <div className="p-3 bg-muted/30 rounded-lg">
                    <p className="text-xs text-muted-foreground mb-1">Credit Rating</p>
                    <p className="text-lg font-bold text-foreground">{selectedConsumer.creditRating}</p>
                  </div>
                </div>
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}
