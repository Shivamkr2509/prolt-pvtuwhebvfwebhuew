import { useState, useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { MapPin, Building2, Zap, IndianRupee, TrendingUp, User, FileText, Download, Activity, BarChart3 } from "lucide-react";
import { getCustomers, getTransactionsForMonth, getSavingsForMonth, getInvoices, type CustomerRecord } from "@/lib/employeeMockData";
import { getCustomerMetrics, getCustomerDailyAnalytics, getAvailableMonths, type CustomerMetrics } from "@/lib/techMockData";
import { generateInvoicePDF } from "@/components/employee/finance/InvoicePDF";
import { cn } from "@/lib/utils";
import { format } from "date-fns";
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";

interface Props {
  customerId: string;
}

const months = getAvailableMonths();

const UnifiedCustomerDetail = ({ customerId }: Props) => {
  const [month, setMonth] = useState(months[0]);
  const customer = useMemo(() => getCustomers().find(c => c.id === customerId), [customerId]);
  const metrics = useMemo(() => getCustomerMetrics(month).find(m => m.customerId === customerId), [customerId, month]);
  const txns = useMemo(() => getTransactionsForMonth(customerId, month), [customerId, month]);
  const savings = getSavingsForMonth(customerId, month);
  const dailyData = useMemo(() => getCustomerDailyAnalytics(customerId, month), [customerId, month]);
  const invoices = useMemo(() => getInvoices().filter(i => i.customerId === customerId), [customerId]);

  if (!customer) return <div className="text-center py-12 text-muted-foreground">Customer not found</div>;

  const totalMU = txns.reduce((s, t) => s + t.energyUnitsMU, 0);
  const totalAmount = txns.reduce((s, t) => s + t.totalAmount, 0);
  const outstandingInvoices = invoices.filter(i => i.status !== "paid");
  const paidInvoices = invoices.filter(i => i.status === "paid");
  const outstandingAmount = outstandingInvoices.reduce((s, i) => s + i.grandTotal, 0);
  const paidAmount = paidInvoices.reduce((s, i) => s + i.grandTotal, 0);

  return (
    <div className="space-y-6">
      {/* Month Selector */}
      <div className="flex justify-end">
        <Select value={month} onValueChange={setMonth}>
          <SelectTrigger className="w-40 h-9 text-sm">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {months.map(m => <SelectItem key={m} value={m}>{m}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      {/* Section 1: Dashboard Stats */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-medium flex items-center gap-2"><Activity className="w-4 h-4 text-secondary" /> Dashboard Stats</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="text-center">
              <div className="text-xs text-muted-foreground">Energy Traded</div>
              <div className="text-xl font-bold tabular-nums">{metrics?.energyTradedMU.toFixed(3) || "—"} MU</div>
            </div>
            <div className="text-center">
              <div className="text-xs text-muted-foreground">Money Saved</div>
              <div className="text-xl font-bold tabular-nums text-green-500">₹{metrics?.moneySaved.toLocaleString() || "0"}</div>
            </div>
            <div className="text-center">
              <div className="text-xs text-muted-foreground">Opportunity Lost</div>
              <div className="text-xl font-bold tabular-nums text-amber-500">₹{metrics?.opportunityLost.toLocaleString() || "0"}</div>
            </div>
            <div className="text-center">
              <div className="text-xs text-muted-foreground">Status</div>
              <Badge className={metrics?.isActive ? "bg-green-500/15 text-green-500" : "bg-muted text-muted-foreground"}>{metrics?.isActive ? "Active" : "Inactive"}</Badge>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Section 2: Financial Stats */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-medium flex items-center gap-2"><IndianRupee className="w-4 h-4 text-secondary" /> Financial Stats — {month}</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-3 gap-4">
            <div className="text-center p-3 rounded-lg bg-muted/30">
              <div className="text-xs text-muted-foreground">Total Amount</div>
              <div className="text-lg font-bold tabular-nums">₹{totalAmount.toLocaleString()}</div>
            </div>
            <div className="text-center p-3 rounded-lg bg-muted/30">
              <div className="text-xs text-muted-foreground">Total Energy</div>
              <div className="text-lg font-bold tabular-nums">{totalMU.toFixed(3)} MU</div>
            </div>
            <div className="text-center p-3 rounded-lg bg-muted/30">
              <div className="text-xs text-muted-foreground">Savings Achieved</div>
              <div className="text-lg font-bold tabular-nums text-green-500">₹{savings.toLocaleString()}</div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Section 3: Usage Stats */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-medium flex items-center gap-2"><BarChart3 className="w-4 h-4 text-secondary" /> Usage Stats</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <p className="text-xs text-muted-foreground mb-2">Daily Energy Traded (MU)</p>
              <ResponsiveContainer width="100%" height={180}>
                <LineChart data={dailyData}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-border/30" />
                  <XAxis dataKey="date" tick={false} />
                  <YAxis tick={{ fontSize: 10 }} />
                  <Tooltip contentStyle={{ fontSize: 11 }} />
                  <Line type="monotone" dataKey="energyTraded" stroke="hsl(var(--secondary))" strokeWidth={1.5} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
            <div>
              <p className="text-xs text-muted-foreground mb-2">Daily Savings (₹)</p>
              <ResponsiveContainer width="100%" height={180}>
                <LineChart data={dailyData}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-border/30" />
                  <XAxis dataKey="date" tick={false} />
                  <YAxis tick={{ fontSize: 10 }} />
                  <Tooltip contentStyle={{ fontSize: 11 }} />
                  <Line type="monotone" dataKey="moneySaved" stroke="#22c55e" strokeWidth={1.5} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Section 4: Invoice Balance */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-medium flex items-center gap-2"><FileText className="w-4 h-4 text-secondary" /> Invoice Balance</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
            <div className="text-center p-3 rounded-lg bg-destructive/5">
              <div className="text-xs text-muted-foreground">Outstanding</div>
              <div className="text-lg font-bold tabular-nums text-destructive">₹{outstandingAmount.toLocaleString()}</div>
              <div className="text-[10px] text-muted-foreground">{outstandingInvoices.length} invoices</div>
            </div>
            <div className="text-center p-3 rounded-lg bg-green-500/5">
              <div className="text-xs text-muted-foreground">Paid</div>
              <div className="text-lg font-bold tabular-nums text-green-500">₹{paidAmount.toLocaleString()}</div>
              <div className="text-[10px] text-muted-foreground">{paidInvoices.length} invoices</div>
            </div>
            <div className="text-center p-3 rounded-lg bg-muted/30">
              <div className="text-xs text-muted-foreground">Account Balance</div>
              <div className={cn("text-lg font-bold tabular-nums", customer.balanceAmount < 0 ? "text-destructive" : "text-green-500")}>
                {customer.balanceAmount < 0 ? `-₹${Math.abs(customer.balanceAmount).toLocaleString()}` : "₹0"}
              </div>
            </div>
            <div className="text-center p-3 rounded-lg bg-muted/30">
              <div className="text-xs text-muted-foreground">Overdue Days</div>
              <div className={cn("text-lg font-bold", customer.overdueDays > 0 ? "text-destructive" : "text-foreground")}>{customer.overdueDays}</div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Section 5: Profile & Connection Details */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-medium flex items-center gap-2"><User className="w-4 h-4 text-secondary" /> Profile & Connection Details</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
            <div className="space-y-2">
              <div className="flex items-center gap-2"><Building2 className="w-3.5 h-3.5 text-muted-foreground" /> <span className="text-muted-foreground">Business:</span> <span className="font-medium">{customer.businessType}</span></div>
              <div className="flex items-center gap-2"><Zap className="w-3.5 h-3.5 text-muted-foreground" /> <span className="text-muted-foreground">Sanctioned Load:</span> <span className="font-medium">{customer.sanctionedLoadKVA} kVA</span></div>
              <div className="flex items-center gap-2"><MapPin className="w-3.5 h-3.5 text-muted-foreground" /> <span className="text-muted-foreground">Location:</span> <span className="font-medium">{customer.location}</span></div>
              <div><span className="text-muted-foreground">GSTIN:</span> <span className="font-mono text-xs">{customer.gstin}</span></div>
            </div>
            <div className="space-y-2">
              <div><span className="text-muted-foreground">Contact:</span> <span className="font-medium">{customer.contactName}</span></div>
              <div><span className="text-muted-foreground">Phone:</span> <span className="font-medium">{customer.contactPhone}</span></div>
              <div><span className="text-muted-foreground">Email:</span> <span className="font-medium">{customer.contactEmail}</span></div>
              <div><span className="text-muted-foreground">Address:</span> <span className="text-xs">{customer.address}</span></div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Section 6: Reports */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-medium flex items-center gap-2"><Download className="w-4 h-4 text-secondary" /> Reports</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex gap-3 flex-wrap">
            {invoices.slice(0, 5).map(inv => (
              <Button key={inv.id} variant="outline" size="sm" className="gap-1.5 text-xs" onClick={() => {
                generateInvoicePDF(inv, customer);
              }}>
                <FileText className="w-3 h-3" /> {inv.invoiceNo}
              </Button>
            ))}
            {invoices.length === 0 && <p className="text-sm text-muted-foreground">No invoices available for download.</p>}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default UnifiedCustomerDetail;
