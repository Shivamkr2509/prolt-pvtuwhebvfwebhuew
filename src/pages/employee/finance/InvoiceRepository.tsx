import { useState, useMemo, useEffect } from "react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Search, Download, Upload } from "lucide-react";
import { getInvoices, updateInvoiceStatus, getCustomers, processOverdueInvoices, type InvoiceStatus } from "@/lib/employeeMockData";
import { logEmployeeAction } from "@/lib/employeeAuth";
import { generateInvoicePDF } from "@/components/employee/finance/InvoicePDF";
import { toast } from "sonner";
import { format } from "date-fns";

const STATUS_COLORS: Record<InvoiceStatus, string> = {
  generated: "bg-blue-500/15 text-blue-500 border-blue-500/30",
  due: "bg-amber-500/15 text-amber-500 border-amber-500/30",
  overdue: "bg-destructive/15 text-destructive border-destructive/30",
  paid: "bg-green-500/15 text-green-500 border-green-500/30",
};

const STATUS_LABELS: Record<InvoiceStatus, string> = {
  generated: "Generated",
  due: "Due",
  overdue: "Overdue",
  paid: "Paid",
};

const PERIOD_OPTIONS = [
  { value: "all", label: "All Periods" },
  { value: "2026-02", label: "Feb 2026" },
  { value: "2026-01", label: "Jan 2026" },
  { value: "2025-12", label: "Dec 2025" },
  { value: "2025-11", label: "Nov 2025" },
  { value: "2025-10", label: "Oct 2025" },
];

const InvoiceRepository = () => {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [periodFilter, setPeriodFilter] = useState<string>("all");
  const [refreshKey, setRefreshKey] = useState(0);

  // Process overdue invoices on load
  useEffect(() => {
    const overdueIds = processOverdueInvoices();
    if (overdueIds.length > 0) {
      overdueIds.forEach((id) => {
        const invoices = getInvoices();
        const inv = invoices.find((i) => i.id === id);
        if (inv) {
          logEmployeeAction("Invoice Overdue", `${inv.customerName} — ₹${inv.grandTotal.toLocaleString()} auto-marked overdue`, "success", {
            category: "Invoice-Overdue",
          });
        }
      });
      setRefreshKey((k) => k + 1);
      toast.warning(`${overdueIds.length} invoice(s) auto-marked as overdue`);
    }
  }, []);

  const invoices = useMemo(() => getInvoices(), [refreshKey]);
  const customers = useMemo(() => getCustomers(), [refreshKey]);

  const filtered = useMemo(() => {
    let list = invoices;
    if (search) {
      const q = search.toLowerCase();
      list = list.filter(i => i.customerName.toLowerCase().includes(q) || i.invoiceNo.toLowerCase().includes(q));
    }
    if (statusFilter !== "all") {
      list = list.filter(i => i.status === statusFilter);
    }
    if (periodFilter !== "all") {
      list = list.filter(i => i.billingPeriod === periodFilter);
    }
    return list;
  }, [invoices, search, statusFilter, periodFilter]);

  const handleStatusChange = (invoiceId: string, newStatus: InvoiceStatus) => {
    const inv = invoices.find(i => i.id === invoiceId);
    if (!inv) return;

    updateInvoiceStatus(invoiceId, newStatus);
    logEmployeeAction(
      `Invoice ${STATUS_LABELS[newStatus]}`,
      `${inv.customerName} — ₹${inv.grandTotal.toLocaleString()} marked as ${newStatus}`,
      "success",
      { category: newStatus === "overdue" ? "Invoice-Overdue" : undefined }
    );
    toast.success(`Invoice marked as ${STATUS_LABELS[newStatus]}`, {
      description: `${inv.customerName} • ₹${inv.grandTotal.toLocaleString()}`,
    });
    setRefreshKey(k => k + 1);
  };

  const handleDownload = (invoice: typeof invoices[0]) => {
    const customer = customers.find(c => c.id === invoice.customerId);
    if (customer) generateInvoicePDF(invoice, customer);
  };

  const handleUploadInvoice = () => {
    toast.info("Invoice upload feature — attach PDF/scan of physical invoice", { duration: 3000 });
  };

  // Status counts for filter badges
  const statusCounts = useMemo(() => {
    const counts: Record<string, number> = { all: invoices.length };
    invoices.forEach(i => { counts[i.status] = (counts[i.status] || 0) + 1; });
    return counts;
  }, [invoices]);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <h1 className="text-2xl font-bold text-foreground">Invoice Repository</h1>
        <div className="flex items-center gap-3">
          <Button size="sm" variant="outline" onClick={handleUploadInvoice} className="gap-1.5">
            <Upload className="w-3.5 h-3.5" /> Upload Invoice
          </Button>
          <div className="relative w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search invoices..." className="pl-9" />
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="flex items-center gap-3 flex-wrap">
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-44 h-8 text-xs">
            <SelectValue placeholder="Filter by status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Statuses ({statusCounts.all || 0})</SelectItem>
            {(["generated", "due", "overdue", "paid"] as InvoiceStatus[]).map((s) => (
              <SelectItem key={s} value={s}>{STATUS_LABELS[s]} ({statusCounts[s] || 0})</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={periodFilter} onValueChange={setPeriodFilter}>
          <SelectTrigger className="w-40 h-8 text-xs">
            <SelectValue placeholder="Filter by period" />
          </SelectTrigger>
          <SelectContent>
            {PERIOD_OPTIONS.map((p) => (
              <SelectItem key={p.value} value={p.value}>{p.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <Card className="overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Invoice No</TableHead>
              <TableHead>Customer</TableHead>
              <TableHead>Period</TableHead>
              <TableHead>Generated</TableHead>
              <TableHead>Due Date</TableHead>
              <TableHead className="text-right">Amount (₹)</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="w-[140px]">Action</TableHead>
              <TableHead className="w-[60px]" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.length === 0 ? (
              <TableRow><TableCell colSpan={9} className="text-center text-muted-foreground py-12">No invoices found</TableCell></TableRow>
            ) : filtered.map(inv => (
              <TableRow key={inv.id}>
                <TableCell className="font-mono text-xs">{inv.invoiceNo}</TableCell>
                <TableCell className="font-medium text-sm">{inv.customerName}</TableCell>
                <TableCell className="text-sm">{inv.billingPeriod}</TableCell>
                <TableCell className="tabular-nums text-xs">{format(new Date(inv.generatedDate), "dd MMM yyyy")}</TableCell>
                <TableCell className="tabular-nums text-xs">{inv.dueDate ? format(new Date(inv.dueDate), "dd MMM yyyy") : "—"}</TableCell>
                <TableCell className="text-right tabular-nums font-medium">₹{inv.grandTotal.toLocaleString()}</TableCell>
                <TableCell>
                  <Badge variant="outline" className={STATUS_COLORS[inv.status]}>
                    {STATUS_LABELS[inv.status]}
                  </Badge>
                </TableCell>
                <TableCell>
                  {inv.status !== "paid" && (
                    <Select
                      value={inv.status}
                      onValueChange={(v) => handleStatusChange(inv.id, v as InvoiceStatus)}
                    >
                      <SelectTrigger className="h-7 text-xs w-[120px]">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {(["generated", "due", "paid"] as InvoiceStatus[]).map((s) => (
                          <SelectItem key={s} value={s}>{STATUS_LABELS[s]}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                </TableCell>
                <TableCell>
                  <Button size="icon" variant="ghost" onClick={() => handleDownload(inv)} className="h-7 w-7">
                    <Download className="w-3.5 h-3.5" />
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>
    </div>
  );
};

export default InvoiceRepository;
