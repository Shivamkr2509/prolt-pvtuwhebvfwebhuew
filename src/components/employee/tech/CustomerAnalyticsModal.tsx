import { useState, useMemo } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { getCustomerDailyAnalytics, getAvailableMonths } from "@/lib/techMockData";
import { getCustomers } from "@/lib/employeeMockData";

interface CustomerAnalyticsModalProps {
  customerId: string | null;
  open: boolean;
  onClose: () => void;
}

const chartConfig = [
  { key: "energyTraded", label: "Energy Traded (MU)", color: "hsl(var(--secondary))" },
  { key: "moneySpent", label: "Money Spent (₹)", color: "hsl(var(--warning))" },
  { key: "moneySaved", label: "Money Saved (₹)", color: "hsl(142 76% 36%)" },
  { key: "opportunityLost", label: "Opportunity Lost (₹)", color: "hsl(var(--destructive))" },
];

const fmtDate = (d: string) => {
  const day = d.split("-")[2];
  return day;
};

const CustomerAnalyticsModal = ({ customerId, open, onClose }: CustomerAnalyticsModalProps) => {
  const months = getAvailableMonths();
  const [month, setMonth] = useState(months[0]);

  const customer = useMemo(
    () => (customerId ? getCustomers().find((c) => c.id === customerId) : null),
    [customerId]
  );

  const data = useMemo(
    () => (customerId ? getCustomerDailyAnalytics(customerId, month) : []),
    [customerId, month]
  );

  if (!customer) return null;

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-6xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center justify-between flex-wrap gap-2">
            <span>{customer.companyName} — Daily Analytics</span>
            <Select value={month} onValueChange={setMonth}>
              <SelectTrigger className="w-36 h-8 text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {months.map((m) => (
                  <SelectItem key={m} value={m}>{m}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </DialogTitle>
        </DialogHeader>
        <div className="grid md:grid-cols-2 gap-4 mt-2">
          {chartConfig.map((cfg) => (
            <div key={cfg.key} className="space-y-2">
              <h4 className="text-xs font-semibold text-muted-foreground">{cfg.label}</h4>
              <ResponsiveContainer width="100%" height={200}>
                <LineChart data={data}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis dataKey="date" tickFormatter={fmtDate} tick={{ fontSize: 10 }} stroke="hsl(var(--muted-foreground))" />
                  <YAxis tick={{ fontSize: 10 }} stroke="hsl(var(--muted-foreground))" />
                  <Tooltip
                    contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8, fontSize: 12 }}
                    labelFormatter={(l) => `Date: ${l}`}
                  />
                  <Line type="monotone" dataKey={cfg.key} stroke={cfg.color} strokeWidth={2} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default CustomerAnalyticsModal;
