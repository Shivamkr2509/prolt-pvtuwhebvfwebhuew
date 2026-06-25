import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { ProltLogo } from "@/components/ProltLogo";
import { ThemeToggle } from "@/components/ThemeToggle";
import ProfileMenu from "@/components/ProfileMenu";
import { ArrowLeft, Briefcase, UserPlus, TrendingUp, Activity, Home, Terminal, Users, BarChart2 } from "lucide-react";
import { ResourceCenterDropdown } from "@/components/ResourceCenterDropdown";
import { isAuthenticated, getUserType } from "@/lib/auth";

import {
  TradingKPIStrip,
  BidSuccessDonut,
  CustomerInsightTable,
  SlotConsumptionChart,
  TimeDurationSelector,
  generateFintechDashboardData,
  generateActionAlerts,
} from "@/components/trader/dashboard";
import { 
  FintechPortfolioAnalytics, 
  FintechConsumerData,
  ActionAlert,
} from "@/components/trader/types";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Badge } from "@/components/ui/badge";
import { MapPin, Zap, Battery, AlertTriangle, Calendar, ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { TimeDuration, DateRange, getDateRangeForDuration, getDurationLabel } from "@/lib/dateRangeUtils";

export default function TraderDashboard() {
  const navigate = useNavigate();
  const [analytics, setAnalytics] = useState<FintechPortfolioAnalytics | null>(null);
  const [alerts, setAlerts] = useState<ActionAlert[]>([]);
  const [selectedConsumer, setSelectedConsumer] = useState<FintechConsumerData | null>(null);
  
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
  useEffect(() => {
    if (!isAuthenticated()) {
      navigate('/login', { replace: true });
      return;
    }
    if (getUserType() !== 'trader') {
      navigate('/dashboard', { replace: true });
      return;
    }

    // Generate mock fintech data
    const mockData = generateFintechDashboardData();
    setAnalytics(mockData);
    setAlerts(generateActionAlerts(mockData.consumers));
  }, [navigate]);

  const handleConsumerClick = (consumer: FintechConsumerData) => {
    setSelectedConsumer(consumer);
  };

  const formatCurrency = (value: number) => {
    if (value >= 100000) return `₹${(value / 100000).toFixed(1)}L`;
    if (value >= 1000) return `₹${(value / 1000).toFixed(1)}K`;
    return `₹${value}`;
  };

  const formatEnergy = (value: number) => {
    if (value >= 1000) return `${(value / 1000).toFixed(1)} MWh`;
    return `${value.toFixed(0)} kWh`;
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'online':
        return 'bg-cockpit-profit';
      case 'offline':
        return 'bg-muted-foreground';
      case 'alarm':
        return 'bg-destructive';
      default:
        return 'bg-muted-foreground';
    }
  };

  const getRiskBadgeClass = (status: string): string => {
    switch (status) {
      case 'Stable':
        return 'bg-cockpit-profit/10 text-cockpit-profit border-cockpit-profit/30';
      case 'Volatile':
        return 'bg-amber-500/10 text-amber-600 border-amber-500/30';
      case 'Tariff Risk':
        return 'bg-destructive/10 text-destructive border-destructive/30';
      default:
        return '';
    }
  };

  if (!analytics) {
    return (
      <div className="min-h-screen bg-card dark:bg-background flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin w-8 h-8 border-2 border-cockpit-profit border-t-transparent rounded-full mx-auto mb-4" />
          <p className="text-muted-foreground">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-card dark:bg-background font-outfit">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-white dark:bg-background/95 backdrop-blur-sm border-b border-border dark:border-border/40">
        <div className="max-w-[1600px] mx-auto px-4 md:px-6 py-3 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => navigate("/")}
              className="text-muted-foreground hover:text-foreground dark:hover:text-foreground"
            >
              <ArrowLeft className="w-4 h-4 mr-1" />
              <Home className="w-4 h-4" />
            </Button>
            <div className="h-6 w-px bg-border dark:bg-border" />
            <div onClick={() => navigate("/")} className="cursor-pointer">
              <ProltLogo size="md" />
            </div>
          </div>
          <div className="flex items-center gap-3">
            <ResourceCenterDropdown />
            <ThemeToggle />
            <ProfileMenu />
          </div>
        </div>
      </header>

      {/* Hero Banner */}
      <div className="bg-white dark:bg-background border-b border-border dark:border-border/40">
        <div className="max-w-[1600px] mx-auto px-4 md:px-6 py-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-cockpit-profit/10">
                <Briefcase className="w-6 h-6 text-cockpit-profit" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-foreground dark:text-foreground">Energy Trader Dashboard</h1>
                <p className="text-sm text-muted-foreground">
                  Portfolio analytics and optimization opportunities
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <TimeDurationSelector
                value={selectedDuration}
                onChange={handleDurationChange}
              />
              <div className="h-6 w-px bg-border hidden md:block" />
              <Button 
                onClick={() => navigate('/trader-command-center')}
                variant="outline"
                size="sm"
                className="border-primary text-primary hover:bg-primary/10"
              >
                <Terminal className="w-4 h-4 mr-2" />
                <span className="hidden lg:inline">Command Center</span>
              </Button>
              <Button 
                onClick={() => navigate('/customer-approval')}
                variant="outline"
                size="sm"
                className="border-accent text-accent hover:bg-accent/10"
              >
                <Users className="w-4 h-4 mr-2" />
                <span className="hidden lg:inline">Customer Approval</span>
              </Button>
              <Button 
                onClick={() => navigate('/market-pulse')}
                variant="outline"
                size="sm"
                className="border-secondary text-secondary hover:bg-secondary/10"
              >
                <BarChart2 className="w-4 h-4 mr-2" />
                <span className="hidden lg:inline">Market Pulse</span>
              </Button>
              <div className="h-6 w-px bg-border hidden md:block" />
              <Button 
                onClick={() => navigate('/market-watch')}
                variant="outline"
                size="sm"
                className="border-secondary text-secondary hover:bg-secondary/10"
              >
                <Activity className="w-4 h-4 mr-2" />
                <span className="hidden lg:inline">Market Watch</span>
              </Button>
              <Button 
                onClick={() => navigate('/trader-profit-dashboard')}
                variant="outline"
                size="sm"
                className="border-primary text-primary hover:bg-primary/10"
              >
                <TrendingUp className="w-4 h-4 mr-2" />
                <span className="hidden lg:inline">Portfolio Analysis</span>
              </Button>
              <Button 
                onClick={() => navigate('/trader-onboarding')}
                size="sm"
                className="bg-primary hover:bg-primary/90 text-primary-foreground"
              >
                <UserPlus className="w-4 h-4 mr-2" />
                <span className="hidden lg:inline">New Consumer</span>
              </Button>
            </div>
          </div>
          {/* Date Range Label */}
          <div className="mt-2 text-xs text-muted-foreground">
            Showing data for: <span className="font-medium text-foreground">{dateRange.label}</span>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <main className="max-w-[1600px] mx-auto px-4 md:px-6 py-6 space-y-6">
        {/* Section A: Trading KPIs Strip */}
        <section>
          <TradingKPIStrip analytics={analytics} />
        </section>

        {/* Section B: Bid Success + Top Actions */}
        <section className="grid grid-cols-1 lg:grid-cols-[350px_1fr] gap-6">
          <BidSuccessDonut 
            successRate={analytics.bidSuccessRate} 
            failureRate={analytics.bidFailureRate} 
          />
          <div className="bg-white dark:bg-card rounded-xl border border-border dark:border-border/60 p-5">
            <h3 className="text-sm font-semibold text-foreground dark:text-foreground mb-4">Quick Stats</h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div>
                <p className="text-xs text-muted-foreground mb-1">Total Consumers</p>
                <p className="text-xl font-bold text-foreground dark:text-foreground">{analytics.totalConsumers}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground mb-1">Connected Load</p>
                <p className="text-xl font-bold text-foreground dark:text-foreground">{analytics.totalConnectedLoadMw.toFixed(1)} MW</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground mb-1">Avg Effective Tariff</p>
                <p className="text-xl font-bold text-foreground dark:text-foreground">₹{analytics.avgEffectiveTariff.toFixed(2)}/kWh</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground mb-1">OA Enabled</p>
                <p className="text-xl font-bold text-foreground dark:text-foreground">{analytics.consumersWithOaEnabled}/{analytics.totalConsumers}</p>
              </div>
            </div>
          </div>
        </section>

        {/* Section C: Customer Insight Table */}
        <section>
          <CustomerInsightTable 
            consumers={analytics.fintechConsumers}
            onRowClick={handleConsumerClick}
          />
        </section>
      </main>

      {/* Consumer Detail Side Panel */}
      <Sheet open={!!selectedConsumer} onOpenChange={() => setSelectedConsumer(null)}>
        <SheetContent className="w-full sm:max-w-2xl overflow-y-auto bg-white dark:bg-card">
          {selectedConsumer && (
            <>
              <SheetHeader className="pb-4 border-b border-border dark:border-border">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <span className={cn(
                      "w-3 h-3 rounded-full",
                      getStatusColor(selectedConsumer.status),
                      selectedConsumer.status !== 'offline' && "animate-pulse"
                    )} />
                    <SheetTitle className="text-xl text-foreground dark:text-foreground">
                      {selectedConsumer.name}
                    </SheetTitle>
                  </div>
                  <Badge 
                    variant="outline"
                    className={`text-xs ${getRiskBadgeClass(selectedConsumer.riskStatus)}`}
                  >
                    {selectedConsumer.riskStatus}
                  </Badge>
                </div>
                <div className="flex items-center gap-4 text-sm text-muted-foreground mt-2">
                  <div className="flex items-center gap-1">
                    <MapPin className="w-4 h-4" />
                    <span>{selectedConsumer.state} • {selectedConsumer.discom}</span>
                  </div>
                  <span>•</span>
                  <span>{selectedConsumer.category} / {selectedConsumer.voltageLevel}</span>
                </div>
              </SheetHeader>

              <div className="py-6 space-y-6">
                {/* Quick Stats */}
                <div className="grid grid-cols-3 gap-4">
                  <div className="bg-cockpit-profit/5 rounded-xl p-4 border border-cockpit-profit/20">
                    <div className="flex items-center gap-2 mb-2">
                      <Zap className="w-4 h-4 text-cockpit-profit" />
                      <span className="text-xs text-muted-foreground">Bid Efficiency</span>
                    </div>
                    <p className="text-2xl font-bold text-cockpit-profit">{selectedConsumer.bidEfficiencyScore}</p>
                    <p className="text-xs text-muted-foreground mt-1">out of 100</p>
                  </div>

                  <div className="bg-secondary/5 rounded-xl p-4 border border-secondary/20">
                    <div className="flex items-center gap-2 mb-2">
                      <Battery className="w-4 h-4 text-secondary" />
                      <span className="text-xs text-muted-foreground">Monthly Spend</span>
                    </div>
                    <p className="text-2xl font-bold text-foreground dark:text-foreground">
                      {formatCurrency(selectedConsumer.monthlySpend)}
                    </p>
                    <p className="text-xs text-muted-foreground mt-1">Current month</p>
                  </div>

                  <div className="bg-cockpit-profit/5 rounded-xl p-4 border border-cockpit-profit/20">
                    <div className="flex items-center gap-2 mb-2">
                      <TrendingUp className="w-4 h-4 text-cockpit-profit" />
                      <span className="text-xs text-muted-foreground">Realized Savings</span>
                    </div>
                    <p className="text-2xl font-bold text-cockpit-profit">
                      {formatCurrency(selectedConsumer.realizedSavings)}
                    </p>
                    <p className="text-xs text-muted-foreground mt-1">{selectedConsumer.realizedSavingsPercent}% of spend</p>
                  </div>
                </div>

                {/* Date Navigation */}
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-foreground dark:text-foreground">
                    Slot-Level Consumption
                  </h3>
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Button variant="ghost" size="icon" className="h-8 w-8">
                      <ChevronLeft className="w-4 h-4" />
                    </Button>
                    <div className="flex items-center gap-1">
                      <Calendar className="w-4 h-4" />
                      <span>24/12/2024</span>
                    </div>
                    <Button variant="ghost" size="icon" className="h-8 w-8">
                      <ChevronRight className="w-4 h-4" />
                    </Button>
                  </div>
                </div>

                {/* 15-Min Slot Chart */}
                <SlotConsumptionChart data={selectedConsumer.slotData15min} />

                {/* Key Metrics */}
                <div className="grid grid-cols-2 gap-6">
                  <div className="space-y-3">
                    <h4 className="text-sm font-semibold text-foreground dark:text-foreground">Financial Metrics</h4>
                    <div className="space-y-2">
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">Monthly Bill</span>
                        <span className="font-medium text-foreground dark:text-foreground">{formatCurrency(selectedConsumer.monthlySpend)}</span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">Effective Tariff</span>
                        <span className="font-medium text-foreground dark:text-foreground">₹{selectedConsumer.effectiveTariff.toFixed(2)}/kWh</span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">Optimized Spend</span>
                        <span className="font-medium text-cockpit-profit">{formatCurrency(selectedConsumer.optimizedSpend)}</span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">Savings Potential</span>
                        <span className="font-bold text-cockpit-profit">
                          {formatCurrency(selectedConsumer.savingsOpportunity)} ({selectedConsumer.savingsPercent}%)
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-3">
                    <h4 className="text-sm font-semibold text-foreground dark:text-foreground">Consumption Summary</h4>
                    <div className="space-y-2">
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">Daily</span>
                        <span className="font-medium text-foreground dark:text-foreground">{formatEnergy(selectedConsumer.dailyConsumptionKwh)}</span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">Weekly</span>
                        <span className="font-medium text-foreground dark:text-foreground">{selectedConsumer.weeklyConsumptionMwh} MWh</span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">Monthly</span>
                        <span className="font-medium text-foreground dark:text-foreground">{selectedConsumer.monthlyConsumptionMwh} MWh</span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">OA Penetration</span>
                        <span className="font-medium text-foreground dark:text-foreground">{selectedConsumer.oaPenetrationPercent}%</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Risk Indicators */}
                {(selectedConsumer.demandLimitRisk !== 'safe' || selectedConsumer.arrearsAmount > 0 || selectedConsumer.missingBills || selectedConsumer.missingOaData) && (
                  <div className="bg-amber-500/10 rounded-xl p-4 border border-amber-500/30">
                    <div className="flex items-center gap-2 mb-3">
                      <AlertTriangle className="w-4 h-4 text-amber-600" />
                      <span className="text-sm font-medium text-amber-600">Attention Required</span>
                    </div>
                    <ul className="space-y-2 text-sm text-muted-foreground">
                      {selectedConsumer.demandLimitRisk !== 'safe' && (
                        <li>• Demand utilization at {selectedConsumer.demandUtilizationPercent}% - {selectedConsumer.demandLimitRisk === 'critical' ? 'Exceeding' : 'Approaching'} limit</li>
                      )}
                      {selectedConsumer.arrearsAmount > 0 && (
                        <li>• Outstanding arrears: {formatCurrency(selectedConsumer.arrearsAmount)}</li>
                      )}
                      {selectedConsumer.missingBills && (
                        <li>• Missing DISCOM bill data</li>
                      )}
                      {selectedConsumer.missingOaData && (
                        <li>• Missing OA settlement data</li>
                      )}
                      {selectedConsumer.estimatedPenalty > 0 && (
                        <li>• Estimated accuracy fine exposure: {formatCurrency(selectedConsumer.estimatedPenalty)}</li>
                      )}
                    </ul>
                  </div>
                )}
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}
