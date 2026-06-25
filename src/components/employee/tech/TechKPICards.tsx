import { Card } from "@/components/ui/card";
import { Users, UserCheck, UserX, Activity, Zap, IndianRupee } from "lucide-react";
import type { DashboardKPIs } from "@/lib/techMockData";

interface TechKPICardsProps {
  kpis: DashboardKPIs;
}

const formatCurrency = (v: number) =>
  v >= 1e7
    ? `₹${(v / 1e7).toFixed(2)} Cr`
    : v >= 1e5
    ? `₹${(v / 1e5).toFixed(1)} L`
    : `₹${v.toLocaleString("en-IN")}`;

const cards = (k: DashboardKPIs) => [
  { label: "Total Customers", value: String(k.totalCustomers), icon: Users, color: "text-foreground", sub: `${k.activeCustomers} active · ${k.inactiveCustomers} inactive` },
  { label: "Active Customers", value: String(k.activeCustomers), icon: UserCheck, color: "text-green-500", sub: `${((k.activeCustomers / k.totalCustomers) * 100).toFixed(0)}% of fleet` },
  { label: "Inactive Customers", value: String(k.inactiveCustomers), icon: UserX, color: "text-destructive", sub: "Require follow-up" },
  { label: "Monthly Active Users", value: String(k.mau), icon: Activity, color: "text-secondary", sub: "Platform logins (MTD)" },
  { label: "Energy Traded (MTD)", value: `${k.totalEnergyMTD.toFixed(2)} MU`, icon: Zap, color: "text-green-500", sub: `${k.uniqueTradingCustomers} unique customers` },
  { label: "Monetary Txns (MTD)", value: formatCurrency(k.totalMonetaryMTD), icon: IndianRupee, color: "text-secondary", sub: "Total throughput" },
];

const TechKPICards = ({ kpis }: TechKPICardsProps) => (
  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
    {cards(kpis).map((c) => (
      <Card key={c.label} className="p-3.5 space-y-1 bg-card/80 border-border/40">
        <div className="flex items-center gap-1.5">
          <c.icon className={`w-3.5 h-3.5 ${c.color}`} />
          <span className="text-[11px] text-muted-foreground">{c.label}</span>
        </div>
        <div className="text-xl font-bold tabular-nums text-foreground">{c.value}</div>
        <div className="text-[10px] text-muted-foreground">{c.sub}</div>
      </Card>
    ))}
  </div>
);

export default TechKPICards;
