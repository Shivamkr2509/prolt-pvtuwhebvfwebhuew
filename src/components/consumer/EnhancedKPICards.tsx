import { useState } from "react";
import { Card } from "@/components/ui/card";
import { 
  EnhancedConsumerKPIs, 
  HourlyUsage, 
  DailyUsageWithSavings, 
  MonthlyUsageWithSavings,
  TodayUsageDetail,
  MonthlyUsageDetail,
  YearlyUsageDetail
} from "./types";
import { Zap, Calendar, BarChart3, IndianRupee } from "lucide-react";
import { UsageTillNowDetailModal } from "./UsageTillNowDetailModal";
import { DailyConsumptionDetailModal } from "./DailyConsumptionDetailModal";
import { MonthlyConsumptionDetailModal } from "./MonthlyConsumptionDetailModal";

interface EnhancedKPICardsProps {
  kpis: EnhancedConsumerKPIs;
  hourlyUsage: HourlyUsage[];
  dailyUsage: DailyUsageWithSavings[];
  monthlyUsage: MonthlyUsageWithSavings[];
  todayUsageDetail?: TodayUsageDetail;
  monthlyUsageDetail?: MonthlyUsageDetail;
  yearlyUsageDetail?: YearlyUsageDetail;
}

export function EnhancedKPICards({ kpis, hourlyUsage, dailyUsage, monthlyUsage, todayUsageDetail, monthlyUsageDetail, yearlyUsageDetail }: EnhancedKPICardsProps) {
  const [showUsageDetail, setShowUsageDetail] = useState(false);
  const [showMTDDetail, setShowMTDDetail] = useState(false);
  const [showYTDDetail, setShowYTDDetail] = useState(false);

  const formatNumber = (num: number) => {
    if (num >= 100000) return `${(num / 100000).toFixed(1)}L`;
    if (num >= 1000) return `${(num / 1000).toFixed(1)}k`;
    return num.toLocaleString();
  };

  const formatCurrency = (num: number) => {
    if (num >= 100000) return `₹${(num / 100000).toFixed(1)}L`;
    if (num >= 1000) return `₹${(num / 1000).toFixed(1)}k`;
    return `₹${num.toLocaleString()}`;
  };

  const kpiCards = [
    {
      id: 'today',
      icon: Zap,
      title: 'Usage Till Now (Today)',
      value: `${formatNumber(kpis.usageTillNow)} kWh`,
      subtext: `Savings till now: ${formatCurrency(kpis.savingsTillNow)}`,
      onClick: () => setShowUsageDetail(true),
      clickable: true
    },
    {
      id: 'mtd',
      icon: Calendar,
      title: 'Daily Consumption (MTD)',
      value: `${formatNumber(kpis.dailyConsumptionMTD)} kWh`,
      subtext: `Savings this month: ${formatCurrency(kpis.savingsThisMonth)}`,
      onClick: () => setShowMTDDetail(true),
      clickable: true
    },
    {
      id: 'ytd',
      icon: BarChart3,
      title: 'Monthly Consumption (YTD)',
      value: `${formatNumber(kpis.monthlyConsumptionYTD)} kWh`,
      subtext: `Savings this year: ${formatCurrency(kpis.savingsThisYear)}`,
      onClick: () => setShowYTDDetail(true),
      clickable: true
    },
    {
      id: 'bill',
      icon: IndianRupee,
      title: 'Estimated Upcoming Bill',
      value: formatCurrency(kpis.estimatedBill),
      subtext: `Using PROLT, your estimated bill will be ${formatCurrency(kpis.estimatedBill)}, which is ${kpis.savingsPercent}% lower than your usual bill.`,
      additionalText: `Estimated savings: ${formatCurrency(kpis.estimatedSavings)}`,
      onClick: undefined,
      clickable: false
    }
  ];

  return (
    <>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {kpiCards.map((kpi) => (
          <Card
            key={kpi.id}
            className={`p-4 bg-card border-border/40 ${
              kpi.clickable 
                ? 'cursor-pointer hover:border-primary/40 hover:shadow-md transition-all duration-200' 
                : ''
            }`}
            onClick={kpi.onClick}
          >
            <div className="flex items-start gap-3">
              <div className="p-2 rounded-lg bg-primary/10">
                <kpi.icon className="w-5 h-5 text-primary" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs text-muted-foreground font-medium truncate">{kpi.title}</p>
                <p className="text-xl font-bold text-foreground mt-1">{kpi.value}</p>
                <p className="text-sm text-emerald-500 mt-1 line-clamp-2">{kpi.subtext}</p>
                {kpi.additionalText && (
                  <p className="text-sm font-semibold text-emerald-500 mt-1">{kpi.additionalText}</p>
                )}
              </div>
            </div>
            {kpi.clickable && (
              <p className="text-xs text-muted-foreground mt-3 text-right">Click for details →</p>
            )}
          </Card>
        ))}
      </div>

      {/* Usage Till Now Detail Modal */}
      {todayUsageDetail && (
        <UsageTillNowDetailModal
          isOpen={showUsageDetail}
          onClose={() => setShowUsageDetail(false)}
          data={todayUsageDetail}
        />
      )}

      {/* MTD Detail Modal */}
      {monthlyUsageDetail && (
        <DailyConsumptionDetailModal
          isOpen={showMTDDetail}
          onClose={() => setShowMTDDetail(false)}
          data={monthlyUsageDetail}
        />
      )}

      {/* YTD Detail Modal */}
      {yearlyUsageDetail && (
        <MonthlyConsumptionDetailModal
          isOpen={showYTDDetail}
          onClose={() => setShowYTDDetail(false)}
          data={yearlyUsageDetail}
        />
      )}
    </>
  );
}
