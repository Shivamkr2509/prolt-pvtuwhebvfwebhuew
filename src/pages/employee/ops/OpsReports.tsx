import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { MOCK_TRADE_RECORDS } from "@/lib/opsRBACData";
import { useOpsTickets } from "@/contexts/OpsTicketContext";
import { Download, FileText } from "lucide-react";

const OpsReports = () => {
  const [reportType, setReportType] = useState("daily");
  const [customerFilter, setCustomerFilter] = useState("all");

  const customers = [...new Set(MOCK_TRADE_RECORDS.map(t => t.customerName))];
  const filtered = MOCK_TRADE_RECORDS.filter(t => customerFilter === "all" || t.customerName === customerFilter);

  const handleCSVExport = () => {
    const headers = "ID,Customer,State,DISCOM,Volume MW,Date,Status,Savings Lakhs\n";
    const rows = filtered.map(r => `${r.id},${r.customerName},${r.state},${r.discom},${r.volumeMW},${r.executedDate},${r.status},${r.savingsLakhs}`).join("\n");
    const blob = new Blob([headers + rows], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = `trade_report_${reportType}.csv`; a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground font-outfit">Reports</h1>
          <p className="text-sm text-muted-foreground">Generate trade & operations reports</p>
        </div>
        <Button variant="outline" size="sm" onClick={handleCSVExport} className="text-xs">
          <Download className="w-3.5 h-3.5 mr-1.5" /> Export CSV
        </Button>
      </div>

      <div className="flex flex-wrap gap-3">
        <Select value={reportType} onValueChange={setReportType}>
          <SelectTrigger className="w-36 h-9 text-xs"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="daily">Day-wise</SelectItem>
            <SelectItem value="monthly">Monthly</SelectItem>
          </SelectContent>
        </Select>
        <Select value={customerFilter} onValueChange={setCustomerFilter}>
          <SelectTrigger className="w-52 h-9 text-xs"><SelectValue placeholder="All Customers" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Customers</SelectItem>
            {customers.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base flex items-center gap-2"><FileText className="w-4 h-4" /> Trade Report — {reportType === "daily" ? "Day-wise" : "Monthly"}</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="text-xs">ID</TableHead>
                  <TableHead className="text-xs">Customer</TableHead>
                  <TableHead className="text-xs">State</TableHead>
                  <TableHead className="text-xs">DISCOM</TableHead>
                  <TableHead className="text-xs text-right">Volume (MW)</TableHead>
                  <TableHead className="text-xs">Date</TableHead>
                  <TableHead className="text-xs text-center">Status</TableHead>
                  <TableHead className="text-xs text-right">Savings (₹L)</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map(r => (
                  <TableRow key={r.id} className="hover:bg-muted/50">
                    <TableCell className="text-xs font-mono">{r.id}</TableCell>
                    <TableCell className="text-sm font-medium">{r.customerName}</TableCell>
                    <TableCell className="text-xs">{r.state}</TableCell>
                    <TableCell className="text-xs font-mono">{r.discom}</TableCell>
                    <TableCell className="text-sm text-right font-mono">{r.volumeMW}</TableCell>
                    <TableCell className="text-xs font-mono">{new Date(r.executedDate).toLocaleDateString("en-IN")}</TableCell>
                    <TableCell className="text-center">
                      <span className={`text-[10px] font-medium ${r.status === "Executed" ? "text-emerald-600" : "text-amber-600"}`}>{r.status}</span>
                    </TableCell>
                    <TableCell className="text-sm text-right font-mono">{r.savingsLakhs > 0 ? `₹${r.savingsLakhs}` : "—"}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default OpsReports;
