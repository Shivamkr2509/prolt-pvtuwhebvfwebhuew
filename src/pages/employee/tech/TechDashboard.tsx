import { useState, useMemo } from "react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import TechKPICards from "@/components/employee/tech/TechKPICards";
import CustomerInfraTable from "@/components/employee/tech/CustomerInfraTable";
import CustomerAnalyticsModal from "@/components/employee/tech/CustomerAnalyticsModal";
import { getDashboardKPIs, getCustomerMetrics, getAvailableMonths } from "@/lib/techMockData";

const TechDashboard = () => {
  const months = getAvailableMonths();
  const [month, setMonth] = useState(months[0]);
  const [analyticsCustomerId, setAnalyticsCustomerId] = useState<string | null>(null);

  const kpis = useMemo(() => getDashboardKPIs(month), [month]);
  const metrics = useMemo(() => getCustomerMetrics(month), [month]);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <h1 className="text-2xl font-bold text-foreground">Tech Command Center</h1>
        <Select value={month} onValueChange={setMonth}>
          <SelectTrigger className="w-40 h-9 text-sm">
            <SelectValue placeholder="Select month" />
          </SelectTrigger>
          <SelectContent>
            {months.map((m) => (
              <SelectItem key={m} value={m}>{m}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <TechKPICards kpis={kpis} />
      <CustomerInfraTable data={metrics} onViewAnalytics={setAnalyticsCustomerId} />
      <CustomerAnalyticsModal
        customerId={analyticsCustomerId}
        open={!!analyticsCustomerId}
        onClose={() => setAnalyticsCustomerId(null)}
      />
    </div>
  );
};

export default TechDashboard;
