import jsPDF from "jspdf";
import type { InvoiceRecord, CustomerRecord } from "@/lib/employeeMockData";

const SELLER = {
  name: "Probus Smart Things Private Limited",
  address: "Head Office: D-4/5, Second Floor, Rana Pratap Bagh, Delhi-110007",
  gstin: "07AAJCP1743P1Z1",
  pan: "AAJCP1743P",
  cin: "U74999DL2020PTC370000",
  state: "Delhi",
  stateCode: "07",
};

function numberToWords(n: number): string {
  const ones = ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine",
    "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen"];
  const tens = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];
  if (n === 0) return "Zero";
  const crore = Math.floor(n / 10000000);
  const lakh = Math.floor((n % 10000000) / 100000);
  const thousand = Math.floor((n % 100000) / 1000);
  const hundred = Math.floor((n % 1000) / 100);
  const rem = Math.floor(n % 100);
  let str = "";
  if (crore > 0) str += numberToWords(crore) + " Crore ";
  if (lakh > 0) str += numberToWords(lakh) + " Lakh ";
  if (thousand > 0) str += numberToWords(thousand) + " Thousand ";
  if (hundred > 0) str += ones[hundred] + " Hundred ";
  if (rem > 0) {
    if (rem < 20) str += ones[rem];
    else str += tens[Math.floor(rem / 10)] + " " + ones[rem % 10];
  }
  return str.trim();
}

export function generateInvoicePDF(invoice: InvoiceRecord, customer: CustomerRecord) {
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const pw = 210;
  const margin = 15;
  const cw = pw - 2 * margin;
  let y = margin;

  const drawLine = (y1: number) => { doc.setDrawColor(100); doc.setLineWidth(0.3); doc.line(margin, y1, pw - margin, y1); };

  // Title
  doc.setFontSize(14);
  doc.setFont("helvetica", "bold");
  doc.text("TAX INVOICE", pw / 2, y, { align: "center" });
  y += 8;
  drawLine(y); y += 4;

  // Seller
  doc.setFontSize(11);
  doc.text(SELLER.name, margin, y);
  y += 5;
  doc.setFontSize(8);
  doc.setFont("helvetica", "normal");
  doc.text(SELLER.address, margin, y); y += 4;
  doc.text(`GSTIN: ${SELLER.gstin}  |  PAN: ${SELLER.pan}  |  CIN: ${SELLER.cin}`, margin, y); y += 4;
  doc.text(`State: ${SELLER.state}, Code: ${SELLER.stateCode}`, margin, y); y += 6;
  drawLine(y); y += 4;

  // Invoice meta
  doc.setFontSize(9);
  doc.setFont("helvetica", "bold");
  doc.text(`Invoice No: ${invoice.invoiceNo}`, margin, y);
  doc.text(`Date: ${invoice.generatedDate}`, pw - margin, y, { align: "right" });
  y += 6;
  drawLine(y); y += 4;

  // Buyer
  doc.setFont("helvetica", "bold");
  doc.text("Buyer (Bill to):", margin, y); y += 4;
  doc.setFont("helvetica", "normal");
  doc.text(customer.companyName, margin, y); y += 4;
  doc.text(customer.address, margin, y, { maxWidth: cw }); y += 8;
  doc.text(`GSTIN: ${customer.gstin}`, margin, y); y += 4;
  doc.text(`State: ${customer.state}, Code: ${customer.stateCode}`, margin, y); y += 6;
  drawLine(y); y += 4;

  // Line items table header
  const cols = [margin, margin + 8, margin + 95, margin + 120, margin + 140, margin + 160];
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  doc.text("SI", cols[0], y);
  doc.text("Description", cols[1], y);
  doc.text("HSN/SAC", cols[2], y);
  doc.text("Qty", cols[3], y);
  doc.text("Rate", cols[4], y);
  doc.text("Amount", cols[5], y);
  y += 2; drawLine(y); y += 4;

  doc.setFont("helvetica", "normal");
  let subTotal = 0;
  invoice.lineItems.forEach((li, idx) => {
    doc.text(String(idx + 1), cols[0], y);
    doc.text(li.description, cols[1], y, { maxWidth: 82 });
    doc.text(li.hsnSac, cols[2], y);
    doc.text(li.quantity.toFixed(4), cols[3], y);
    doc.text(`₹${li.rate.toFixed(2)}`, cols[4], y);
    doc.text(`₹${li.amount.toLocaleString()}`, cols[5], y);
    subTotal += li.amount;
    y += 6;
  });

  drawLine(y); y += 4;

  // IGST
  const igst = +(subTotal * 0.18).toFixed(2);
  doc.text("IGST @ 18%", cols[1], y);
  doc.text(`₹${igst.toLocaleString()}`, cols[5], y);
  y += 6;
  drawLine(y); y += 4;

  // Total
  const grandTotal = subTotal + igst;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.text("Grand Total", cols[1], y);
  doc.text(`₹${grandTotal.toLocaleString()}`, cols[5], y);
  y += 8;

  // Amount in words
  doc.setFontSize(8);
  doc.setFont("helvetica", "normal");
  const rupees = Math.floor(grandTotal);
  const paise = Math.round((grandTotal - rupees) * 100);
  doc.text(`Amount Chargeable (in words): Indian Rupees ${numberToWords(rupees)}${paise > 0 ? ` and ${numberToWords(paise)} Paise` : ""} Only`, margin, y);
  y += 8;
  drawLine(y); y += 4;

  // HSN Summary
  doc.setFont("helvetica", "bold");
  doc.text("HSN/SAC", margin, y);
  doc.text("Taxable Value", margin + 50, y);
  doc.text("Rate", margin + 90, y);
  doc.text("IGST Amount", margin + 115, y);
  y += 2; drawLine(y); y += 4;
  doc.setFont("helvetica", "normal");
  invoice.lineItems.filter(li => li.hsnSac !== "—").forEach(li => {
    doc.text(li.hsnSac, margin, y);
    doc.text(`₹${li.amount.toLocaleString()}`, margin + 50, y);
    doc.text("18%", margin + 90, y);
    doc.text(`₹${(li.amount * 0.18).toFixed(2)}`, margin + 115, y);
    y += 5;
  });
  y += 4; drawLine(y); y += 6;

  // Footer
  doc.setFontSize(7);
  doc.text(`Company's PAN: ${SELLER.pan}`, margin, y); y += 4;
  doc.text("Declaration: We declare that this Tax Invoice shows the actual price of the goods/services described", margin, y);
  doc.text("and that all particulars are true and correct.", margin, y + 3);
  y += 10;
  doc.setFont("helvetica", "bold");
  doc.text(`for ${SELLER.name}`, pw - margin, y, { align: "right" }); y += 8;
  doc.text("Authorised Signatory", pw - margin, y, { align: "right" }); y += 6;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(6);
  doc.text("SUBJECT TO NEW DELHI JURISDICTION  |  This is a Computer Generated Invoice", pw / 2, y, { align: "center" });

  doc.save(`${invoice.invoiceNo.replace(/\//g, "_")}.pdf`);
}
