import { useState, useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Download, ArrowUpDown, ChevronLeft, ChevronRight } from "lucide-react";
import { format, parse } from "date-fns";
import jsPDF from "jspdf";

interface Invoice {
  invoiceNo: string;
  period: string; // "Jan 2026" format
  generatedDate: string; // ISO date
  amount: number;
  status: "Generated" | "Paid";
}

const mockInvoices: Invoice[] = [
  { invoiceNo: "INV-2026-001", period: "Jan 2026", generatedDate: "2026-02-01", amount: 127500, status: "Paid" },
  { invoiceNo: "INV-2026-002", period: "Feb 2026", generatedDate: "2026-02-10", amount: 98200, status: "Generated" },
  { invoiceNo: "INV-2025-011", period: "Nov 2025", generatedDate: "2025-12-02", amount: 145000, status: "Paid" },
  { invoiceNo: "INV-2025-012", period: "Dec 2025", generatedDate: "2026-01-03", amount: 112800, status: "Paid" },
  { invoiceNo: "INV-2025-010", period: "Oct 2025", generatedDate: "2025-11-01", amount: 135600, status: "Paid" },
  { invoiceNo: "INV-2025-009", period: "Sep 2025", generatedDate: "2025-10-02", amount: 118400, status: "Paid" },
  { invoiceNo: "INV-2025-008", period: "Aug 2025", generatedDate: "2025-09-01", amount: 142300, status: "Paid" },
  { invoiceNo: "INV-2025-007", period: "Jul 2025", generatedDate: "2025-08-01", amount: 109700, status: "Paid" },
];

type SortField = "invoiceNo" | "period" | "generatedDate" | "amount" | "status";
type SortDirection = "asc" | "desc";

const ITEMS_PER_PAGE = 10;

const uniquePeriods = Array.from(new Set(mockInvoices.map(i => i.period)));

export const InvoiceRepository = () => {
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [periodFilter, setPeriodFilter] = useState<string>("all");
  const [sortField, setSortField] = useState<SortField>("generatedDate");
  const [sortDirection, setSortDirection] = useState<SortDirection>("desc");
  const [currentPage, setCurrentPage] = useState(1);

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDirection(prev => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortField(field);
      setSortDirection("desc");
    }
    setCurrentPage(1);
  };

  const filteredAndSorted = useMemo(() => {
    let result = [...mockInvoices];

    if (statusFilter !== "all") {
      result = result.filter(i => i.status === statusFilter);
    }
    if (periodFilter !== "all") {
      result = result.filter(i => i.period === periodFilter);
    }

    result.sort((a, b) => {
      let cmp = 0;
      switch (sortField) {
        case "invoiceNo":
          cmp = a.invoiceNo.localeCompare(b.invoiceNo);
          break;
        case "period":
          cmp = new Date(a.generatedDate).getTime() - new Date(b.generatedDate).getTime();
          break;
        case "generatedDate":
          cmp = new Date(a.generatedDate).getTime() - new Date(b.generatedDate).getTime();
          break;
        case "amount":
          cmp = a.amount - b.amount;
          break;
        case "status":
          cmp = a.status.localeCompare(b.status);
          break;
      }
      return sortDirection === "asc" ? cmp : -cmp;
    });

    return result;
  }, [statusFilter, periodFilter, sortField, sortDirection]);

  const totalPages = Math.max(1, Math.ceil(filteredAndSorted.length / ITEMS_PER_PAGE));
  const paginatedData = filteredAndSorted.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  );

  const handleDownload = (invoice: Invoice) => {
    const doc = new jsPDF();
    doc.setFontSize(18);
    doc.text("Invoice", 20, 25);
    doc.setFontSize(11);
    doc.text(`Invoice No: ${invoice.invoiceNo}`, 20, 45);
    doc.text(`Period: ${invoice.period}`, 20, 55);
    doc.text(`Generated: ${format(new Date(invoice.generatedDate), "dd MMM yyyy")}`, 20, 65);
    doc.text(`Amount: ₹${invoice.amount.toLocaleString("en-IN")}`, 20, 75);
    doc.text(`Status: ${invoice.status}`, 20, 85);
    doc.save(`${invoice.invoiceNo}.pdf`);
  };

  const SortableHeader = ({ field, children }: { field: SortField; children: React.ReactNode }) => (
    <TableHead
      className="cursor-pointer select-none hover:bg-muted/50 transition-colors"
      onClick={() => handleSort(field)}
    >
      <div className="flex items-center gap-1">
        {children}
        <ArrowUpDown className={`w-3 h-3 ${sortField === field ? "text-foreground" : "text-muted-foreground/50"}`} />
      </div>
    </TableHead>
  );

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <CardTitle className="text-base">Invoices</CardTitle>
          <div className="flex items-center gap-2">
            <Select value={statusFilter} onValueChange={(v) => { setStatusFilter(v); setCurrentPage(1); }}>
              <SelectTrigger className="w-[130px] h-8 text-xs">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="Generated">Generated</SelectItem>
                <SelectItem value="Paid">Paid</SelectItem>
              </SelectContent>
            </Select>
            <Select value={periodFilter} onValueChange={(v) => { setPeriodFilter(v); setCurrentPage(1); }}>
              <SelectTrigger className="w-[140px] h-8 text-xs">
                <SelectValue placeholder="Period" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Periods</SelectItem>
                {uniquePeriods.map(p => (
                  <SelectItem key={p} value={p}>{p}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <SortableHeader field="invoiceNo">Invoice No.</SortableHeader>
                <SortableHeader field="period">Period</SortableHeader>
                <SortableHeader field="generatedDate">Generated</SortableHeader>
                <SortableHeader field="amount">Amount (INR)</SortableHeader>
                <SortableHeader field="status">Status</SortableHeader>
                <TableHead className="text-right">Download</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {paginatedData.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center text-muted-foreground py-8">
                    No invoices found
                  </TableCell>
                </TableRow>
              ) : (
                paginatedData.map((invoice) => (
                  <TableRow key={invoice.invoiceNo}>
                    <TableCell className="font-medium">{invoice.invoiceNo}</TableCell>
                    <TableCell>{invoice.period}</TableCell>
                    <TableCell>{format(new Date(invoice.generatedDate), "dd MMM yyyy")}</TableCell>
                    <TableCell>₹{invoice.amount.toLocaleString("en-IN")}</TableCell>
                    <TableCell>
                      <Badge
                        className={
                          invoice.status === "Paid"
                            ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/20"
                            : "bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/20"
                        }
                      >
                        {invoice.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-muted-foreground hover:text-foreground"
                        onClick={() => handleDownload(invoice)}
                      >
                        <Download className="w-4 h-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between mt-4 text-sm text-muted-foreground">
            <span>
              Showing {(currentPage - 1) * ITEMS_PER_PAGE + 1}–
              {Math.min(currentPage * ITEMS_PER_PAGE, filteredAndSorted.length)} of {filteredAndSorted.length}
            </span>
            <div className="flex items-center gap-1">
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7"
                disabled={currentPage === 1}
                onClick={() => setCurrentPage(p => p - 1)}
              >
                <ChevronLeft className="w-4 h-4" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7"
                disabled={currentPage === totalPages}
                onClick={() => setCurrentPage(p => p + 1)}
              >
                <ChevronRight className="w-4 h-4" />
              </Button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
};
