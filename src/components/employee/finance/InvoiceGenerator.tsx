import { Button } from "@/components/ui/button";
import { FileText } from "lucide-react";
import { toast } from "sonner";
import { logEmployeeAction } from "@/lib/employeeAuth";
import { saveInvoice, getCustomers, getInvoices, type TransactionRecord, type InvoiceLineItem, type InvoiceRecord } from "@/lib/employeeMockData";
import { generateInvoicePDF } from "./InvoicePDF";

interface Props {
  customerId: string;
  customerName: string;
  month: string;
  transactions: TransactionRecord[];
  totalMU: number;
  totalAmount: number;
  savings: number;
}

const InvoiceGenerator = ({ customerId, customerName, month, transactions, totalMU, totalAmount, savings }: Props) => {

  const handleGenerate = () => {
    if (transactions.length === 0) { toast.error("No transactions for this period"); return; }

    const customers = getCustomers();
    const customer = customers.find(c => c.id === customerId);
    if (!customer) return;

    const avgRate = totalAmount / (totalMU * 1000000);
    const traderMargin = avgRate + 0.02;
    const energyAmount = +(traderMargin * totalMU * 1000000).toFixed(2);

    const savingsCommission = +(savings * 0.05).toFixed(2);

    const lineItems: InvoiceLineItem[] = [
      { description: "Energy Units Traded (MU)", hsnSac: "99613", quantity: +totalMU.toFixed(4), rate: +traderMargin.toFixed(4), amount: energyAmount },
      { description: "Savings Performance Commission (5%)", hsnSac: "99839", quantity: 1, rate: savingsCommission, amount: savingsCommission },
    ];

    // arrears
    if (customer.balanceAmount < 0) {
      lineItems.push({
        description: "Previous Closing Balance (Arrears)",
        hsnSac: "—",
        quantity: 1,
        rate: Math.abs(customer.balanceAmount),
        amount: Math.abs(customer.balanceAmount),
      });
    }

    const subTotal = lineItems.reduce((s, li) => s + li.amount, 0);
    const igst = +(subTotal * 0.18).toFixed(2);
    const grandTotal = +(subTotal + igst).toFixed(2);

    // auto invoice number
    const existing = getInvoices();
    const seqNum = existing.length + 124;
    const invoiceNo = `PST/25-26/${String(seqNum).padStart(4, "0")}`;

    const invoice: InvoiceRecord = {
      id: crypto.randomUUID(),
      invoiceNo,
      customerId,
      customerName,
      billingPeriod: month,
      generatedDate: new Date().toISOString().split("T")[0],
      totalMU,
      totalAmount,
      grandTotal,
      status: "generated",
      dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split("T")[0],
      lineItems,
    };

    saveInvoice(invoice);
    logEmployeeAction("Invoice Generated", `${invoiceNo} for ${customerName} — ₹${grandTotal.toLocaleString()}`, "success");

    // Generate PDF
    generateInvoicePDF(invoice, customer);

    // Notification: invoice generated
    toast.success(`Invoice ${invoiceNo} generated and downloaded`, {
      description: `${customerName} • ₹${grandTotal.toLocaleString()} • ${month}`,
      duration: 6000,
    });

    // Simulate email notification trigger
    logEmployeeAction("Email Triggered", `Invoice notification sent to ${customer.contactEmail} for ${invoiceNo}`, "success");
    setTimeout(() => {
      toast.info(`📧 Notification sent to ${customer.contactEmail}`, { duration: 4000 });
    }, 1500);
  };

  return (
    <Button onClick={handleGenerate} className="bg-secondary hover:bg-secondary/90 text-secondary-foreground">
      <FileText className="w-4 h-4 mr-2" /> Generate Invoice
    </Button>
  );
};

export default InvoiceGenerator;
