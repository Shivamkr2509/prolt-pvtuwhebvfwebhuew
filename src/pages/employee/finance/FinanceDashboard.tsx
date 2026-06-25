import { useState, useMemo } from "react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { FileText, Users, CheckCircle2, IndianRupee, AlertTriangle } from "lucide-react";
import CustomerMasterTable from "@/components/employee/finance/CustomerMasterTable";
import { getCustomers, getInvoices, seedCustomers } from "@/lib/employeeMockData";
import { format } from "date-fns";

const FinanceDashboard = () => {
  const [period, setPeriod] = useState("mtd");
  const customers = useMemo(() => { seedCustomers(); return getCustomers(); }, []);
  const invoices = getInvoices();

  const now = new Date();
  const currentMonth = format(now, "yyyy-MM");

  const monthInvoices = invoices.filter(inv => inv.generatedDate.startsWith(currentMonth));
  const paidInvoices = invoices.filter(inv => inv.status === "paid");
  const activeDebtors = customers.filter(c => c.balanceAmount < 0);
  const mtdCollections = paidInvoices.reduce((sum, inv) => sum + inv.grandTotal, 0);
  const totalPending = customers.reduce((sum, c) => sum + Math.abs(Math.min(c.balanceAmount, 0)), 0);

  const kpis = [
    { label: "Monthly Invoices", value: monthInvoices.length, icon: FileText, color: "text-secondary" },
    { label: "Active Debtors", value: activeDebtors.length, icon: Users, color: "text-warning" },
    { label: "Cleared Invoices", value: paidInvoices.length, icon: CheckCircle2, color: "text-green-500" },
    { label: "MTD Collections", value: `₹${(mtdCollections / 100000).toFixed(1)}L`, icon: IndianRupee, color: "text-secondary" },
    { label: "Pending Receivables", value: `₹${(totalPending / 100000).toFixed(1)}L`, icon: AlertTriangle, color: "text-destructive" },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <h1 className="text-2xl font-bold text-foreground">Finance Dashboard</h1>
        <Select value={period} onValueChange={setPeriod}>
          <SelectTrigger className="w-40"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="mtd">Month-to-Date</SelectItem>
            <SelectItem value="jan">January 2026</SelectItem>
            <SelectItem value="dec">December 2025</SelectItem>
            <SelectItem value="nov">November 2025</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
        {kpis.map(kpi => (
          <Card key={kpi.label} className="p-4 space-y-2">
            <div className="flex items-center gap-2">
              <kpi.icon className={`w-4 h-4 ${kpi.color}`} />
              <span className="text-xs text-muted-foreground">{kpi.label}</span>
            </div>
            <div className="text-2xl font-bold tabular-nums text-foreground">{kpi.value}</div>
          </Card>
        ))}
      </div>

      {/* Customer Master */}
      <div>
        <h2 className="text-lg font-semibold text-foreground mb-3">Customer Master</h2>
        <CustomerMasterTable customers={customers} />
      </div>
    </div>
  );
};

export default FinanceDashboard;
