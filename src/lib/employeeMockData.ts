// Mock data for the Employee Command Center

export interface CustomerRecord {
  id: string;
  companyName: string;
  location: string;
  businessType: string;
  sanctionedLoadKVA: number;
  balanceAmount: number; // negative = owes trader
  overdueDays: number;
  gstin: string;
  address: string;
  state: string;
  stateCode: string;
  contactName: string;
  contactEmail: string;
  contactPhone: string;
}

export interface TransactionRecord {
  id: string;
  date: string;
  iexTransactionId: string;
  energyUnitsMU: number;
  ratePerUnit: number;
  totalAmount: number;
  customerId: string;
}

export type InvoiceStatus = "generated" | "due" | "overdue" | "paid";

export interface InvoiceRecord {
  id: string;
  invoiceNo: string;
  customerId: string;
  customerName: string;
  billingPeriod: string;
  generatedDate: string;
  dueDate: string;
  totalMU: number;
  totalAmount: number;
  grandTotal: number;
  status: InvoiceStatus;
  lineItems: InvoiceLineItem[];
}

export interface InvoiceLineItem {
  description: string;
  hsnSac: string;
  quantity: number;
  rate: number;
  amount: number;
}

const CUSTOMERS_KEY = "employeeCustomers";
const INVOICES_KEY = "employeeInvoices";

export const seedCustomers = (): CustomerRecord[] => {
  const existing = localStorage.getItem(CUSTOMERS_KEY);
  if (existing) return JSON.parse(existing);

  const customers: CustomerRecord[] = [
    { id: "c1", companyName: "Eppeltone Engineers Ltd", location: "Greater Noida, UP", businessType: "Manufacturing", sanctionedLoadKVA: 2500, balanceAmount: -520000, overdueDays: 45, gstin: "09AABCE3004A1ZH", address: "G-91 U.P.S.I.D.C. Industrial Area, Site V, Surajpur Kasna Road, Greater Noida-201306", state: "Uttar Pradesh", stateCode: "09", contactName: "Rajesh Sharma", contactEmail: "rajesh@eppeltone.com", contactPhone: "9876543210" },
    { id: "c2", companyName: "Sunrise Steel Industries", location: "Faridabad, HR", businessType: "Steel", sanctionedLoadKVA: 5000, balanceAmount: -180000, overdueDays: 12, gstin: "06AABCS1234B1ZQ", address: "Plot 45, Industrial Area, Sector 24, Faridabad-121005", state: "Haryana", stateCode: "06", contactName: "Amit Gupta", contactEmail: "amit@sunrisesteel.in", contactPhone: "9812345678" },
    { id: "c3", companyName: "Bharat Textiles Pvt Ltd", location: "Surat, GJ", businessType: "Textile", sanctionedLoadKVA: 1800, balanceAmount: 0, overdueDays: 0, gstin: "24AABCB5678C1ZR", address: "Survey No 132, GIDC Pandesara, Surat-394221", state: "Gujarat", stateCode: "24", contactName: "Priya Patel", contactEmail: "priya@bharattextiles.com", contactPhone: "9898765432" },
    { id: "c4", companyName: "Rajasthan Cement Works", location: "Jaipur, RJ", businessType: "Cement", sanctionedLoadKVA: 8000, balanceAmount: -950000, overdueDays: 60, gstin: "08AABCR9012D1ZS", address: "NH-48, Ajmer Road, Jaipur-302006", state: "Rajasthan", stateCode: "08", contactName: "Vikram Singh", contactEmail: "vikram@rajcement.com", contactPhone: "9414567890" },
    { id: "c5", companyName: "KP Auto Components", location: "Pune, MH", businessType: "Automotive", sanctionedLoadKVA: 3200, balanceAmount: -75000, overdueDays: 8, gstin: "27AABCK3456E1ZT", address: "Plot C-12, Chakan MIDC, Pune-410501", state: "Maharashtra", stateCode: "27", contactName: "Kiran Pawar", contactEmail: "kiran@kpauto.in", contactPhone: "9823456789" },
    { id: "c6", companyName: "Ganga Pharma Industries", location: "Hyderabad, TG", businessType: "Pharma", sanctionedLoadKVA: 1500, balanceAmount: -320000, overdueDays: 30, gstin: "36AABCG7890F1ZU", address: "IDA Nacharam, Hyderabad-500076", state: "Telangana", stateCode: "36", contactName: "Srinivas Reddy", contactEmail: "srinivas@gangapharma.com", contactPhone: "9848123456" },
    { id: "c7", companyName: "Northern Agro Foods", location: "Ludhiana, PB", businessType: "Food Processing", sanctionedLoadKVA: 2000, balanceAmount: 0, overdueDays: 0, gstin: "03AABCN2345G1ZV", address: "Focal Point Phase 8, Ludhiana-141010", state: "Punjab", stateCode: "03", contactName: "Harpreet Kaur", contactEmail: "harpreet@northernagro.com", contactPhone: "9876012345" },
    { id: "c8", companyName: "Deccan Polymers Ltd", location: "Chennai, TN", businessType: "Plastics", sanctionedLoadKVA: 4500, balanceAmount: -1250000, overdueDays: 75, gstin: "33AABCD6789H1ZW", address: "SIDCO Industrial Estate, Ambattur, Chennai-600098", state: "Tamil Nadu", stateCode: "33", contactName: "Murugan K", contactEmail: "murugan@deccanpolymers.in", contactPhone: "9840567890" },
  ];

  localStorage.setItem(CUSTOMERS_KEY, JSON.stringify(customers));
  return customers;
};

export const getCustomers = (): CustomerRecord[] => {
  const data = localStorage.getItem(CUSTOMERS_KEY);
  return data ? JSON.parse(data) : seedCustomers();
};

export const updateCustomer = (id: string, updates: Partial<CustomerRecord>) => {
  const customers = getCustomers();
  const idx = customers.findIndex((c) => c.id === id);
  if (idx >= 0) {
    customers[idx] = { ...customers[idx], ...updates };
    localStorage.setItem(CUSTOMERS_KEY, JSON.stringify(customers));
  }
};

// Generate mock transactions for a customer & month
export const getTransactionsForMonth = (
  customerId: string,
  month: string // "2026-01"
): TransactionRecord[] => {
  const key = `emp_txn_${customerId}_${month}`;
  const existing = localStorage.getItem(key);
  if (existing) return JSON.parse(existing);

  const [year, m] = month.split("-").map(Number);
  const daysInMonth = new Date(year, m, 0).getDate();
  const txnCount = 8 + Math.floor(Math.random() * 7); // 8-14 txns
  const txns: TransactionRecord[] = [];

  for (let i = 0; i < txnCount; i++) {
    const day = 1 + Math.floor(Math.random() * daysInMonth);
    const mu = +(0.05 + Math.random() * 0.25).toFixed(4);
    const rate = +(3.5 + Math.random() * 2.5).toFixed(2);
    txns.push({
      id: crypto.randomUUID(),
      date: `${year}-${String(m).padStart(2, "0")}-${String(day).padStart(2, "0")}`,
      iexTransactionId: `IEX${year}${String(m).padStart(2, "0")}${String(i + 1).padStart(4, "0")}`,
      energyUnitsMU: mu,
      ratePerUnit: rate,
      totalAmount: +(mu * rate * 1000000).toFixed(2), // MU to units
      customerId,
    });
  }

  txns.sort((a, b) => a.date.localeCompare(b.date));
  localStorage.setItem(key, JSON.stringify(txns));
  return txns;
};

export const seedInvoices = (): InvoiceRecord[] => {
  const existing = localStorage.getItem(INVOICES_KEY);
  if (existing) return JSON.parse(existing);

  const customers = getCustomers();
  const invoices: InvoiceRecord[] = [];
  const statuses: InvoiceStatus[] = ["paid", "paid", "paid", "due", "due", "overdue", "generated", "paid", "due", "overdue", "paid", "generated"];

  customers.forEach((c, ci) => {
    const count = ci < 4 ? 2 : 1; // first 4 customers get 2 invoices
    for (let j = 0; j < count; j++) {
      const monthOffset = j + 1;
      const genDate = new Date(2026, 3 - monthOffset, 5 + ci);
      const dueDate = new Date(genDate);
      dueDate.setDate(dueDate.getDate() + 15);
      const mu = +(0.3 + Math.random() * 1.2).toFixed(3);
      const rate = +(3.8 + Math.random() * 2).toFixed(2);
      const amount = +(mu * rate * 100000).toFixed(2); // in ₹
      const gst = +(amount * 0.18).toFixed(2);
      const grand = +(amount + gst).toFixed(2);
      const status = statuses[(ci * 2 + j) % statuses.length];
      const seqNum = invoices.length + 124;

      invoices.push({
        id: crypto.randomUUID(),
        invoiceNo: `PST/25-26/${String(seqNum).padStart(4, "0")}`,
        customerId: c.id,
        customerName: c.companyName,
        billingPeriod: `${genDate.getFullYear()}-${String(genDate.getMonth() + 1).padStart(2, "0")}`,
        generatedDate: genDate.toISOString().slice(0, 10),
        dueDate: dueDate.toISOString().slice(0, 10),
        totalMU: mu,
        totalAmount: amount,
        grandTotal: grand,
        status,
        lineItems: [
          { description: "Open Access Energy Supply", hsnSac: "996811", quantity: mu, rate, amount },
          { description: "IGST @18%", hsnSac: "996811", quantity: 1, rate: gst, amount: gst },
        ],
      });
    }
  });

  localStorage.setItem(INVOICES_KEY, JSON.stringify(invoices));
  return invoices;
};

export const getInvoices = (): InvoiceRecord[] => {
  const data = localStorage.getItem(INVOICES_KEY);
  return data ? JSON.parse(data) : seedInvoices();
};

export const saveInvoice = (invoice: InvoiceRecord) => {
  const invoices = getInvoices();
  invoices.unshift(invoice);
  localStorage.setItem(INVOICES_KEY, JSON.stringify(invoices));
};

export const updateInvoiceStatus = (invoiceId: string, status: InvoiceStatus) => {
  const invoices = getInvoices();
  const idx = invoices.findIndex((i) => i.id === invoiceId);
  if (idx >= 0) {
    invoices[idx].status = status;
    localStorage.setItem(INVOICES_KEY, JSON.stringify(invoices));
  }
};

// Check and auto-transition overdue invoices (>7 days past due)
export const processOverdueInvoices = (): string[] => {
  const invoices = getInvoices();
  const now = new Date();
  const overdueIds: string[] = [];

  invoices.forEach((inv) => {
    if (inv.status === "due" || inv.status === "generated") {
      const dueDate = new Date(inv.dueDate);
      const diffDays = Math.floor((now.getTime() - dueDate.getTime()) / (1000 * 60 * 60 * 24));
      if (diffDays > 7) {
        inv.status = "overdue";
        overdueIds.push(inv.id);
      }
    }
  });

  if (overdueIds.length > 0) {
    localStorage.setItem(INVOICES_KEY, JSON.stringify(invoices));
  }
  return overdueIds;
};

// Savings mock: returns savings for a customer in a given month
export const getSavingsForMonth = (customerId: string, month: string): number => {
  // deterministic pseudo-random based on customer id + month
  const seed = (customerId + month).split("").reduce((a, c) => a + c.charCodeAt(0), 0);
  return Math.round(50000 + (seed % 400) * 1000);
};
