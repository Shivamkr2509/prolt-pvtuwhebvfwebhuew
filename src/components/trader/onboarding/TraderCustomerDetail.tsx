import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { 
  ArrowLeft, 
  Building2, 
  Zap, 
  MapPin, 
  Gauge, 
  Download,
  FileText,
  TrendingUp,
  PieChart
} from "lucide-react";
import { ProcessedCustomer } from "../types";
import { PieChart as RechartsPie, Pie, Cell, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Legend } from "recharts";

interface TraderCustomerDetailProps {
  customer: ProcessedCustomer;
  onBack: () => void;
}

export function TraderCustomerDetail({ customer, onBack }: TraderCustomerDetailProps) {
  const totalConsumption = customer.months.reduce((sum, m) => sum + m.totalConsumptionKwh, 0);
  
  const sourceData = [
    { name: 'DISCOM', value: 100 - customer.oaPercentActual, fill: 'hsl(var(--chart-1))' },
    { name: 'OA', value: customer.oaPercentActual, fill: 'hsl(var(--chart-2))' },
  ];

  const recommendedSourceData = [
    { name: 'DISCOM', value: 100 - customer.oaPercentRecommended, fill: 'hsl(var(--chart-1))' },
    { name: 'OA', value: customer.oaPercentRecommended, fill: 'hsl(var(--chart-2))' },
  ];

  const monthlyData = customer.months.map(m => ({
    month: new Date(m.month + "-01").toLocaleDateString('en-US', { month: 'short' }),
    actual: m.actualTotalSpend,
    recommended: m.recommendedTotalSpend,
    savings: m.savingsOpportunity,
  }));

  const handleDownload = (type: string) => {
    // Dummy download - in real app would generate actual file
    const link = document.createElement('a');
    link.href = '#';
    link.download = `${customer.customerId}_${type}.pdf`;
    // For demo, just show toast
    alert(`Downloading ${type} for ${customer.customerId}`);
  };

  return (
    <div className="max-w-7xl mx-auto p-6">
      {/* Header */}
      <div className="flex items-center gap-4 mb-6">
        <Button variant="ghost" size="icon" onClick={onBack}>
          <ArrowLeft className="w-5 h-5" />
        </Button>
        <div className="flex-1">
          <h1 className="text-2xl font-bold text-foreground">{customer.customerName}</h1>
          <p className="text-muted-foreground">Customer ID: {customer.customerId}</p>
        </div>
        <Badge variant="outline" className="text-lg px-4 py-1">
          {customer.monthsAvailable} Months
        </Badge>
      </div>

      {/* Customer Metadata Card */}
      <Card className="mb-6">
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Building2 className="w-5 h-5" />
            Customer Summary
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
            <div>
              <p className="text-sm text-muted-foreground">State</p>
              <p className="font-medium flex items-center gap-1">
                <MapPin className="w-4 h-4" />
                {customer.state}
              </p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">DISCOM</p>
              <p className="font-medium">{customer.discom}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Category</p>
              <p className="font-medium">{customer.category}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Voltage Level</p>
              <p className="font-medium">{customer.voltageLevel} kV</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Sanctioned Load</p>
              <p className="font-medium flex items-center gap-1">
                <Gauge className="w-4 h-4" />
                {customer.sanctionedLoadMw} MW
              </p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Total Consumption</p>
              <p className="font-medium">{totalConsumption.toLocaleString()} kWh</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Bill Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <Card>
          <CardContent className="pt-6">
            <p className="text-sm text-muted-foreground">Actual Spend</p>
            <p className="text-2xl font-bold">₹{customer.actualSpend.toLocaleString()}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <p className="text-sm text-muted-foreground">Prolt Optimized</p>
            <p className="text-2xl font-bold text-secondary">₹{customer.recommendedSpend.toLocaleString()}</p>
          </CardContent>
        </Card>
        <Card className="bg-green-50 dark:bg-green-950/20 border-green-200 dark:border-green-800">
          <CardContent className="pt-6">
            <p className="text-sm text-muted-foreground">Savings Opportunity</p>
            <p className="text-2xl font-bold text-green-600">₹{customer.savingsOpportunity.toLocaleString()}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <p className="text-sm text-muted-foreground">Savings %</p>
            <p className="text-2xl font-bold">
              {((customer.savingsOpportunity / customer.actualSpend) * 100).toFixed(1)}%
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        {/* Source Mix Comparison */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <PieChart className="w-5 h-5" />
              DISCOM vs OA Mix
            </CardTitle>
            <CardDescription>Actual vs Recommended energy source distribution</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-center text-sm font-medium mb-2">Actual</p>
                <ResponsiveContainer width="100%" height={150}>
                  <RechartsPie>
                    <Pie
                      data={sourceData}
                      cx="50%"
                      cy="50%"
                      innerRadius={30}
                      outerRadius={60}
                      dataKey="value"
                    >
                      {sourceData.map((entry, index) => (
                        <Cell key={index} fill={entry.fill} />
                      ))}
                    </Pie>
                  </RechartsPie>
                </ResponsiveContainer>
                <p className="text-center text-sm text-muted-foreground">
                  OA: {customer.oaPercentActual}%
                </p>
              </div>
              <div>
                <p className="text-center text-sm font-medium mb-2">Recommended</p>
                <ResponsiveContainer width="100%" height={150}>
                  <RechartsPie>
                    <Pie
                      data={recommendedSourceData}
                      cx="50%"
                      cy="50%"
                      innerRadius={30}
                      outerRadius={60}
                      dataKey="value"
                    >
                      {recommendedSourceData.map((entry, index) => (
                        <Cell key={index} fill={entry.fill} />
                      ))}
                    </Pie>
                  </RechartsPie>
                </ResponsiveContainer>
                <p className="text-center text-sm text-secondary font-medium">
                  OA: {customer.oaPercentRecommended}%
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Monthly Savings Chart */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <TrendingUp className="w-5 h-5" />
              Monthly Cost Comparison
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={monthlyData}>
                <XAxis dataKey="month" />
                <YAxis tickFormatter={(v) => `₹${(v/1000).toFixed(0)}k`} />
                <Tooltip formatter={(value: number) => `₹${value.toLocaleString()}`} />
                <Legend />
                <Bar dataKey="actual" name="Actual" fill="hsl(var(--chart-1))" />
                <Bar dataKey="recommended" name="Recommended" fill="hsl(var(--secondary))" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Monthly Breakdown Table */}
      <Card className="mb-6">
        <CardHeader>
          <CardTitle className="text-lg">Monthly Breakdown</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Month</TableHead>
                <TableHead className="text-right">Consumption (kWh)</TableHead>
                <TableHead className="text-right">Actual DISCOM</TableHead>
                <TableHead className="text-right">Actual OA</TableHead>
                <TableHead className="text-right">Total Actual</TableHead>
                <TableHead className="text-right">Recommended</TableHead>
                <TableHead className="text-right">Savings</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {customer.months.map((month) => (
                <TableRow key={month.month}>
                  <TableCell className="font-medium">
                    {new Date(month.month + "-01").toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
                  </TableCell>
                  <TableCell className="text-right">{month.totalConsumptionKwh.toLocaleString()}</TableCell>
                  <TableCell className="text-right">₹{month.actualDiscomBill.toLocaleString()}</TableCell>
                  <TableCell className="text-right">₹{month.actualOaBill.toLocaleString()}</TableCell>
                  <TableCell className="text-right font-medium">₹{month.actualTotalSpend.toLocaleString()}</TableCell>
                  <TableCell className="text-right text-secondary font-medium">₹{month.recommendedTotalSpend.toLocaleString()}</TableCell>
                  <TableCell className="text-right text-green-600 font-medium">₹{month.savingsOpportunity.toLocaleString()}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Download Section */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Download className="w-5 h-5" />
            Downloadable Reports
          </CardTitle>
          <CardDescription>Download detailed analysis reports for this customer</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            <Button variant="outline" onClick={() => handleDownload('actual_oa_bill')}>
              <FileText className="w-4 h-4 mr-2 text-amber-500" />
              Actual OA Bill (PDF)
            </Button>
            <Button variant="outline" onClick={() => handleDownload('generated_oa_settlement')}>
              <FileText className="w-4 h-4 mr-2 text-green-500" />
              Generated OA Settlement (PDF)
            </Button>
            <Button variant="outline" onClick={() => handleDownload('proposed_oa_settlement')}>
              <FileText className="w-4 h-4 mr-2 text-secondary" />
              Proposed OA Settlement (PDF)
            </Button>
            <Button variant="outline" onClick={() => handleDownload('discom_reconciliation')}>
              <FileText className="w-4 h-4 mr-2 text-blue-500" />
              DISCOM Reconciliation (CSV)
            </Button>
            <Button variant="outline" onClick={() => handleDownload('slot_level')}>
              <FileText className="w-4 h-4 mr-2 text-purple-500" />
              Slot-level Analysis (CSV)
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
