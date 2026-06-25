import { useEffect, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ArrowLeft, Lightbulb } from "lucide-react";
import { ThemeToggle } from "@/components/ThemeToggle";
import ProfileMenu from "@/components/ProfileMenu";
import NotificationCenter from "@/components/NotificationCenter";
import { ProltLogo } from "@/components/ProltLogo";
import { isAuthenticated } from "@/lib/auth";
import { formatMonthLabel, parseMonthISO } from "@/lib/calculatorUtils";

// Import all insight components
import { CostStructureBreakdown } from "@/components/insights/CostStructureBreakdown";
import { OADISCOMMix } from "@/components/insights/OADISCOMMix";
import { SlotLevelHeatmap } from "@/components/insights/SlotLevelHeatmap";
import { SanctionedLoadGauge } from "@/components/insights/SanctionedLoadGauge";
import { OASettlementSankey } from "@/components/insights/OASettlementSankey";
import { EstimatedSavingsBar } from "@/components/insights/EstimatedSavingsBar";
import { ConsumptionPattern } from "@/components/insights/ConsumptionPattern";
import { TariffSensitivitySlider } from "@/components/insights/TariffSensitivitySlider";

interface MonthlyData {
  monthISO: string;
  actualCost: number;
  recCost: number;
  savings: number;
  savingsPercent: number;
  oaShare: number;
  totalUnits: number;
  tod1: number;
  tod2: number;
  tod3: number;
  tod4: number;
  sanctionedLoad: number;
  category: string;
  hasOaBill?: boolean;
}

const MonthlyInsights = () => {
  const navigate = useNavigate();
  const { monthISO } = useParams<{ monthISO: string }>();
  const [searchParams] = useSearchParams();
  const [monthData, setMonthData] = useState<MonthlyData | null>(null);

  useEffect(() => {
    if (!isAuthenticated()) {
      navigate('/login');
      return;
    }

    // Load data from localStorage
    const insightsData = localStorage.getItem('monthlyInsightsData');
    if (insightsData && monthISO) {
      try {
        const data = JSON.parse(insightsData);
        if (data.monthISO === monthISO) {
          setMonthData(data);
        }
      } catch (e) {
        console.error('Error parsing monthly insights data:', e);
      }
    }
  }, [navigate, monthISO]);

  const handleBack = () => {
    // Navigate back to calculator - overall section for 'overall', monthly for specific month
    if (monthISO === 'overall') {
      navigate('/calculator?section=overall');
    } else {
      navigate(`/calculator?section=monthly&month=${monthISO}`);
    }
  };

  if (!monthData || !monthISO) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Card className="p-8 text-center">
          <p className="text-muted-foreground mb-4">No data available for this month</p>
          <Button onClick={() => navigate('/calculator')}>Back to Calculator</Button>
        </Card>
      </div>
    );
  }

  const isOverall = monthISO === 'overall';
  const { month: monthNum } = isOverall ? { month: 1 } : parseMonthISO(monthISO);
  const monthLabel = isOverall ? 'All Months (Overall)' : formatMonthLabel(monthISO);

  // Calculate estimated max demand from consumption data (typically 70-80% of sanctioned load)
  const estimatedMaxDemand = monthData.sanctionedLoad * 0.75;

  return (
    <div className="min-h-screen bg-background font-outfit">
      {/* Navigation */}
      <nav className="border-b border-border/40 bg-card/80 backdrop-blur-sm sticky top-0 z-50">
        <div className="container mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="sm" onClick={handleBack} className="text-foreground hover:text-accent">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Monthly View
            </Button>
            <ProltLogo size="lg" onClick={() => navigate("/")} />
          </div>
          <div className="flex items-center gap-3">
            <NotificationCenter />
            <ThemeToggle />
            <ProfileMenu />
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <div className="bg-gradient-to-br from-[hsl(159,67%,12%)] via-[hsl(159,60%,18%)] to-[hsl(178,80%,25%)] dark:from-[hsl(159,67%,8%)] dark:via-[hsl(159,60%,14%)] dark:to-[hsl(178,70%,20%)] py-8">
        <div className="container mx-auto px-6">
          <div className="max-w-4xl mx-auto text-center">
            <h1 className="text-3xl md:text-4xl font-bold mb-2 font-display text-[hsl(60,62%,96%)]">
              Insights for {monthLabel}
            </h1>
            <p className="text-lg text-[hsl(60,40%,85%)] mb-4 font-body">
              Detailed analysis of your energy consumption and savings opportunities
            </p>
            <div className="flex items-center justify-center gap-6 text-sm">
              <div className="bg-[hsl(60,62%,96%)]/10 px-4 py-2 rounded-lg">
                <span className="text-[hsl(60,40%,80%)]">Actual Cost: </span>
                <span className="text-[hsl(60,62%,96%)] font-semibold">₹{monthData.actualCost.toLocaleString()}</span>
              </div>
              <div className="bg-[hsl(142,70%,60%)]/20 px-4 py-2 rounded-lg">
                <span className="text-[hsl(60,40%,80%)]">Potential Savings: </span>
                <span className="text-[hsl(142,70%,60%)] font-semibold">₹{monthData.savings.toLocaleString()}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content - 8 Insight Cards */}
      <div className="container mx-auto px-6 py-8">
        <Card className="border-0 shadow-lg bg-gradient-to-r from-accent/5 to-success/5 mb-6">
          <CardHeader className="pb-2">
            <CardTitle className="text-xl flex items-center gap-2">
              <Lightbulb className="w-6 h-6 text-accent" />
              Complete Monthly Analysis
            </CardTitle>
            <p className="text-sm text-muted-foreground">
              All insights for {monthLabel} based on your bill data
            </p>
          </CardHeader>
        </Card>

        <div className="grid gap-6 md:grid-cols-2">
          {/* 1. Cost Structure Breakdown */}
          <CostStructureBreakdown 
            totalBill={monthData.actualCost} 
            discomOnly={false}
          />
          
          {/* 2. OA vs DISCOM Mix */}
          <OADISCOMMix 
            actualOaPercent={0} // No OA bills uploaded - actual is 0
            actualDiscomPercent={100}
            recommendedOaPercent={Math.min(monthData.oaShare + 15, monthData.category === 'energy_intensive' ? 80 : 50)}
            maxOaAllowed={monthData.category === 'energy_intensive' ? 80 : 50}
          />
          
          {/* 3. Slot-Level Heatmap (Correlogram) */}
          <SlotLevelHeatmap 
            month={monthNum}
            avgConsumption={monthData.tod1 + monthData.tod2 + monthData.tod3 + monthData.tod4} 
          />
          
          {/* 4. Sanctioned Load Efficiency */}
          <SanctionedLoadGauge 
            sanctionedLoad={monthData.sanctionedLoad}
            estimatedMaxDemand={estimatedMaxDemand}
            fixedChargePerUnit={350}
          />
          
          {/* 5. Estimated Savings Bar */}
          <EstimatedSavingsBar 
            actualBill={monthData.actualCost}
            possibleBill={monthData.recCost}
            monthLabel={monthLabel}
          />
          
          {/* 6. Consumption Pattern */}
          <ConsumptionPattern monthLabel={monthLabel} />
          
          {/* 7. Tariff Sensitivity */}
          <TariffSensitivitySlider 
            currentBill={monthData.actualCost}
            currentRate={6.5}
          />
          
          {/* 8. OA Settlement Transparency - Only show if user uploaded OA bill */}
          {monthData.hasOaBill && (
            <div className="md:col-span-2">
              <OASettlementSankey 
                discomCharges={monthData.actualCost * 0.6}
                oaEnergyCharges={monthData.actualCost * 0.25}
                transmissionCharges={monthData.actualCost * 0.15}
                totalBill={monthData.actualCost}
                anomalies={[]}
              />
            </div>
          )}
        </div>

        {/* Back Button */}
        <div className="mt-8 text-center">
          <Button variant="outline" onClick={() => navigate('/calculator?section=overall')} className="px-8">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Calculator
          </Button>
        </div>
      </div>
    </div>
  );
};

export default MonthlyInsights;
