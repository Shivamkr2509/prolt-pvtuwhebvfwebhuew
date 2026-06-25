import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { ProltLogo } from "@/components/ProltLogo";
import { ThemeToggle } from "@/components/ThemeToggle";
import ProfileMenu from "@/components/ProfileMenu";
import { ArrowLeft, RefreshCw, Briefcase, TrendingUp, Wifi, WifiOff, CreditCard } from "lucide-react";
import { isAuthenticated, getUserType } from "@/lib/auth";
import { useToast } from "@/hooks/use-toast";
import { Badge } from "@/components/ui/badge";

import { IEXPriceChart } from "@/components/trader/dashboard/IEXPriceChart";
import { MarketSegmentsTicker } from "@/components/trader/dashboard/MarketSegmentsTicker";
import { MarketMoversWidgets } from "@/components/trader/dashboard/MarketMoversWidgets";
import { CreditWatchPanel } from "@/components/trader/dashboard/CreditWatchPanel";
import { PricePredictionChart } from "@/components/trader/dashboard/PricePredictionChart";
import { CreditBalanceManager } from "@/components/trader/dashboard/CreditBalanceManager";
import { generateMarketIntelligenceData } from "@/components/trader/dashboard/mockMarketData";
import { MarketIntelligenceData } from "@/components/trader/types";
import { supabase } from "@/integrations/supabase/client";
import { useIEXWebSocket } from "@/hooks/useIEXWebSocket";

export default function MarketIntelligence() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [data, setData] = useState<MarketIntelligenceData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<Date>(new Date());
  const [showCreditManager, setShowCreditManager] = useState(false);
  
  // WebSocket for real-time updates
  const { isConnected, segments: wsSegments, latestMCP, lastUpdate: wsLastUpdate } = useIEXWebSocket(true);
  
  // Update segments from WebSocket
  useEffect(() => {
    if (wsSegments.length > 0 && data) {
      setData(prev => prev ? { ...prev, marketSegments: wsSegments } : prev);
    }
  }, [wsSegments]);
  
  // Update last updated from WebSocket
  useEffect(() => {
    if (wsLastUpdate) {
      setLastUpdated(wsLastUpdate);
    }
  }, [wsLastUpdate]);
  const fetchMarketData = useCallback(async (showToast = false) => {
    try {
      // Try to fetch from edge function first
      const { data: apiData, error } = await supabase.functions.invoke('fetch-iex-prices', {
        body: { action: 'getAll' }
      });

      if (error) {
        console.log('Edge function not available, using mock data');
        const mockData = generateMarketIntelligenceData();
        setData(mockData);
      } else {
        // Transform API response to match our types
        const transformedData: MarketIntelligenceData = {
          mcpToday: apiData.mcpToday || [],
          mcpYesterday: apiData.mcpYesterday || [],
          mcpPredicted: apiData.mcpToday?.map((p: any) => ({ ...p, price: p.price * (0.95 + Math.random() * 0.1) })) || [],
          marketSegments: apiData.marketSegments || [],
          topBuyers: apiData.topBuyers || [],
          topSellers: apiData.topSellers || [],
          creditAlerts: generateMarketIntelligenceData().creditAlerts, // Use mock for credit alerts
          lastUpdated: new Date(apiData.lastUpdated || Date.now()),
        };
        setData(transformedData);
      }

      setLastUpdated(new Date());
      if (showToast) {
        toast({ title: "Market Data Refreshed", description: "Latest prices loaded" });
      }
    } catch (err) {
      console.error('Error fetching market data:', err);
      const mockData = generateMarketIntelligenceData();
      setData(mockData);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, [toast]);

  useEffect(() => {
    if (!isAuthenticated()) {
      navigate('/login', { replace: true });
      return;
    }
    if (getUserType() !== 'trader') {
      navigate('/dashboard', { replace: true });
      return;
    }
    fetchMarketData();
    
    // Auto-refresh every 5 minutes
    const interval = setInterval(() => fetchMarketData(), 5 * 60 * 1000);
    return () => clearInterval(interval);
  }, [navigate, fetchMarketData]);

  const handleRefresh = () => {
    setIsRefreshing(true);
    fetchMarketData(true);
  };

  if (isLoading || !data) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin w-8 h-8 border-2 border-cockpit-profit border-t-transparent rounded-full mx-auto mb-4" />
          <p className="text-muted-foreground">Loading market intelligence...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background font-outfit">
      {/* Market Segments Ticker */}
      <MarketSegmentsTicker segments={data.marketSegments} />

      {/* Header */}
      <header className="sticky top-0 z-40 bg-card/95 backdrop-blur-sm border-b border-border">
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
            {/* WebSocket Status */}
            <Badge 
              variant="outline" 
              className={isConnected 
                ? "border-emerald-500/30 text-emerald-400 bg-emerald-500/10" 
                : "border-amber-500/30 text-amber-400 bg-amber-500/10"
              }
            >
              {isConnected ? <Wifi className="w-3 h-3 mr-1" /> : <WifiOff className="w-3 h-3 mr-1" />}
              {isConnected ? 'Live' : 'Reconnecting'}
            </Badge>
            <Button
              variant="ghost"
              size="sm"
              onClick={handleRefresh}
              disabled={isRefreshing}
              className="text-muted-foreground hover:text-cockpit-profit"
            >
              <RefreshCw className={`w-4 h-4 mr-2 ${isRefreshing ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
            <ThemeToggle />
            <ProfileMenu />
          </div>
        </div>
      </header>

      {/* Hero Banner */}
      <div className="bg-card border-b border-border">
        <div className="max-w-[1600px] mx-auto px-4 md:px-6 py-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-cockpit-profit/10">
                <TrendingUp className="w-6 h-6 text-cockpit-profit" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-foreground">Market Watch & Credit Watch</h1>
                <p className="text-sm text-muted-foreground">
                  Last updated: {lastUpdated.toLocaleTimeString()}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Button
                onClick={() => setShowCreditManager(!showCreditManager)}
                variant={showCreditManager ? "default" : "outline"}
                className={showCreditManager 
                  ? "bg-cockpit-profit text-black hover:bg-cockpit-profit/90"
                  : "border-cockpit-profit/30 text-cockpit-profit hover:bg-cockpit-profit/10"
                }
              >
                <CreditCard className="w-4 h-4 mr-2" />
                Credit Manager
              </Button>
              <Button 
                onClick={() => navigate('/trader-profit-dashboard')}
                variant="outline"
                className="border-cockpit-profit/30 text-cockpit-profit hover:bg-cockpit-profit/10"
              >
                <Briefcase className="w-4 h-4 mr-2" />
                Portfolio Analysis
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <main className="max-w-[1600px] mx-auto px-4 md:px-6 py-6 space-y-6">
        {/* Credit Balance Manager (toggleable) */}
        {showCreditManager && (
          <CreditBalanceManager />
        )}
        
        {/* IEX Price Chart */}
        <IEXPriceChart 
          todayData={data.mcpToday}
          yesterdayData={data.mcpYesterday}
          predictedData={data.mcpPredicted}
        />

        {/* AI Price Prediction */}
        <PricePredictionChart mcpData={data.mcpToday} />

        {/* Market Movers + Credit Watch */}
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_400px] gap-6">
          <MarketMoversWidgets 
            buyers={data.topBuyers} 
            sellers={data.topSellers} 
          />
          <CreditWatchPanel 
            alerts={data.creditAlerts}
            onPauseTrade={(id) => console.log('Pause trade:', id)}
            onSendReminder={(id, method) => console.log('Send reminder:', id, method)}
          />
        </div>
      </main>
    </div>
  );
}