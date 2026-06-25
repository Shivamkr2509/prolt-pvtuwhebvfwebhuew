import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Calendar, IndianRupee, Zap, AlertTriangle, Clock, CircleDollarSign, Info } from "lucide-react";

interface BillingSummaryCardProps {
  billDate?: string;
  billMonth?: string;
  netBilledUnits?: number;
  payableAmount?: number;
  energyCharges?: number;
  miscCharges?: number;
  netCurrentBill?: number;
  arrearAmount?: number;
  currentLPSC?: number;
}

function KpiItem({
  icon,
  label,
  value,
  highlight = false,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  highlight?: boolean;
}) {
  return (
    <div
      className={`flex flex-col gap-1 p-3.5 rounded-lg border ${
        highlight
          ? "border-primary/40 bg-primary/5"
          : "border-border/40 bg-muted/30"
      }`}
    >
      <div className="flex items-center gap-1.5 text-muted-foreground">
        {icon}
        <span className="text-[11px]">{label}</span>
      </div>
      <span
        className={`text-base font-bold font-outfit ${
          highlight ? "text-primary" : "text-foreground"
        }`}
      >
        {value}
      </span>
    </div>
  );
}

export function BillingSummaryCard({
  billDate = "06-Dec-2025",
  billMonth = "December 2025",
  netBilledUnits = 334680,
  payableAmount = 8186105,
  energyCharges = 2389231,
  miscCharges = 148854,
  netCurrentBill = 3097699,
  arrearAmount = 5088406,
  currentLPSC = 34330,
}: BillingSummaryCardProps) {
  return (
    <Card className="border-0 shadow-lg">
      <CardHeader className="pb-2">
        <CardTitle className="text-lg flex items-center gap-2">
          <IndianRupee className="w-5 h-5 text-primary" />
          Billing Summary
        </CardTitle>
        <p className="text-xs text-muted-foreground">
          What is the bill and what are its components?
        </p>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
          <KpiItem
            icon={<Calendar className="w-4 h-4" />}
            label="Bill Month"
            value={billMonth}
          />
          <KpiItem
            icon={<Calendar className="w-4 h-4" />}
            label="Bill Date"
            value={billDate}
          />
          <KpiItem
            icon={<Zap className="w-4 h-4" />}
            label="Billed Units"
            value={`${netBilledUnits.toLocaleString()} kWh`}
          />
          <KpiItem
            icon={<IndianRupee className="w-4 h-4" />}
            label="Amount Payable"
            value={`₹${payableAmount.toLocaleString()}`}
            highlight
          />
          <KpiItem
            icon={<CircleDollarSign className="w-4 h-4" />}
            label="Energy Charges"
            value={`₹${energyCharges.toLocaleString()}`}
          />
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-3">
          <KpiItem
            icon={<Info className="w-4 h-4" />}
            label="Misc Charges"
            value={`₹${miscCharges.toLocaleString()}`}
          />
          <KpiItem
            icon={<IndianRupee className="w-4 h-4" />}
            label="Net Current Bill"
            value={`₹${netCurrentBill.toLocaleString()}`}
          />
          <KpiItem
            icon={<AlertTriangle className="w-4 h-4" />}
            label="Arrear Amount"
            value={`₹${arrearAmount.toLocaleString()}`}
          />
          <KpiItem
            icon={<Clock className="w-4 h-4" />}
            label="Current LPSC"
            value={`₹${currentLPSC.toLocaleString()}`}
          />
        </div>
      </CardContent>
    </Card>
  );
}
