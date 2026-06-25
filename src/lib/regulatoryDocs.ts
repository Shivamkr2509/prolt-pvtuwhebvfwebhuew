export const REG_CATEGORIES = [
  "Circular",
  "Regulation",
  "Business Rules",
  "Tariff Order",
  "FPPA",
  "Petition",
  "Suo Moto Proceeding",
  "Letter / Application",
  "Transmission Losses",
  "Amendments",
  "CTU",
  "STU",
  "Distribution / Wheeling Charges",
  "ISTS Losses",
  "Wheeling Losses",
] as const;
export type RegCategory = (typeof REG_CATEGORIES)[number];

export const REG_STATUSES = ["Enabled", "Disabled", "Expired", "Archived", "Upcoming"] as const;
export type RegStatus = (typeof REG_STATUSES)[number];

export interface RegDocVersion {
  at: string;
  by: string;
  change: string;
}

export interface RegDoc {
  id: string;
  name: string;
  subject: string;
  category: RegCategory;
  financialYear: string; // e.g. "FY 25-26"
  releaseDate: string; // ISO date
  implementationDate?: string;
  endDate?: string;
  validFrom: string;
  validTo: string;
  description?: string;
  fileName: string;
  fileSize: string;
  uploader: string;
  createdAt: string;
  updatedAt: string;
  archived: boolean;
  archivedAt?: string;
  archivedBy?: string;
  manualStatus?: "Enabled" | "Disabled"; // enable/disable toggle
  showToCustomer: boolean;
  notificationDays: number; // 7/15/30/custom
  notificationExpiresAt: string; // ISO
  versions: RegDocVersion[];
}

const STORE_KEY = "regulatoryDocRepository";
const LEGACY_KEY = "techDocRepository";

const FY_LIST = ["FY 22-23", "FY 23-24", "FY 24-25", "FY 25-26", "FY 26-27"];

export const FY_OPTIONS = FY_LIST;

const isoDays = (base: Date, daysAhead: number) => {
  const d = new Date(base);
  d.setDate(d.getDate() + daysAhead);
  return d.toISOString();
};

const seedDocs = (): RegDoc[] => {
  const now = new Date();
  const mk = (
    p: Partial<RegDoc> & Pick<RegDoc, "name" | "subject" | "category" | "financialYear">,
  ): RegDoc => ({
    id: crypto.randomUUID(),
    fileName: p.name,
    fileSize: "1.4 MB",
    uploader: "Arjun M.",
    releaseDate: isoDays(now, -45),
    validFrom: isoDays(now, -40),
    validTo: isoDays(now, 320),
    createdAt: isoDays(now, -45),
    updatedAt: isoDays(now, -10),
    archived: false,
    showToCustomer: true,
    notificationDays: 30,
    notificationExpiresAt: isoDays(now, -15),
    description: "",
    versions: [],
    ...p,
  });

  return [
    mk({
      name: "SERC Tariff Order FY 25-26.pdf",
      subject: "Annual Retail Supply Tariff Determination",
      category: "Tariff Order",
      financialYear: "FY 25-26",
      releaseDate: isoDays(now, -90),
      implementationDate: isoDays(now, -60),
      validFrom: isoDays(now, -60),
      validTo: isoDays(now, 305),
      fileSize: "2.4 MB",
    }),
    mk({
      name: "OA Circular No. 45 - Banking Charges.pdf",
      subject: "Open Access Banking Charges Revision",
      category: "Circular",
      financialYear: "FY 25-26",
      uploader: "Priya S.",
      fileSize: "890 KB",
    }),
    mk({
      name: "Wheeling Loss Methodology 2025.pdf",
      subject: "Methodology for Computation of Wheeling Losses",
      category: "Wheeling Losses",
      financialYear: "FY 25-26",
      uploader: "Nidhi S.",
      fileSize: "1.1 MB",
    }),
    mk({
      name: "FPPA Recovery Q3.pdf",
      subject: "Fuel & Power Purchase Adjustment - Q3 Recovery",
      category: "FPPA",
      financialYear: "FY 25-26",
      uploader: "Rahul K.",
      fileSize: "560 KB",
    }),
    mk({
      name: "Cross Subsidy Surcharge Amendment.pdf",
      subject: "CSS Amendment Notification 2026",
      category: "Amendments",
      financialYear: "FY 25-26",
      uploader: "Arjun M.",
      fileSize: "3.2 MB",
      validFrom: isoDays(now, 15),
      validTo: isoDays(now, 380),
    }),
    mk({
      name: "Petition No. 124 of 2024.pdf",
      subject: "Petition for True-up of ARR FY 23-24",
      category: "Petition",
      financialYear: "FY 23-24",
      uploader: "Arjun M.",
      validTo: isoDays(now, -30),
    }),
    mk({
      name: "ISTS Loss Allocation Order.pdf",
      subject: "Inter-State Transmission Loss Allocation",
      category: "ISTS Losses",
      financialYear: "FY 24-25",
      uploader: "Nidhi S.",
    }),
  ];
};

const migrateLegacy = (): RegDoc[] | null => {
  const legacy = localStorage.getItem(LEGACY_KEY);
  if (!legacy) return null;
  try {
    const parsed: Array<{
      id: string;
      name: string;
      category: string;
      uploadDate: string;
      fileSize: string;
      uploader: string;
    }> = JSON.parse(legacy);
    const now = new Date();
    return parsed.map((d) => ({
      id: d.id,
      name: d.name,
      fileName: d.name,
      subject: d.name.replace(/\.[^.]+$/, ""),
      category: (d.category === "Regulations"
        ? "Regulation"
        : d.category === "Circulars"
        ? "Circular"
        : "Business Rules") as RegCategory,
      financialYear: "FY 25-26",
      releaseDate: d.uploadDate,
      validFrom: d.uploadDate,
      validTo: isoDays(now, 365),
      fileSize: d.fileSize,
      uploader: d.uploader,
      createdAt: d.uploadDate,
      updatedAt: d.uploadDate,
      archived: false,
      showToCustomer: true,
      notificationDays: 30,
      notificationExpiresAt: isoDays(new Date(d.uploadDate), 30),
      description: "",
      versions: [],
    }));
  } catch {
    return null;
  }
};

const migrateDocRecord = (d: RegDoc): RegDoc => {
  const ms = (d.manualStatus as unknown as string) === "Active"
    ? "Enabled"
    : (d.manualStatus as unknown as string) === "Inactive"
    ? "Disabled"
    : d.manualStatus;
  return { ...d, manualStatus: ms as RegDoc["manualStatus"] };
};

export const loadRegDocs = (): RegDoc[] => {
  const raw = localStorage.getItem(STORE_KEY);
  if (raw) {
    try {
      const parsed = (JSON.parse(raw) as RegDoc[]).map(migrateDocRecord);
      localStorage.setItem(STORE_KEY, JSON.stringify(parsed));
      return parsed;
    } catch {
      // fall through
    }
  }
  const migrated = migrateLegacy();
  const initial = migrated ?? seedDocs();
  localStorage.setItem(STORE_KEY, JSON.stringify(initial));
  return initial;
};

export const saveRegDocs = (docs: RegDoc[]) =>
  localStorage.setItem(STORE_KEY, JSON.stringify(docs));

export const computeStatus = (doc: RegDoc): RegStatus => {
  if (doc.archived) return "Archived";
  if (doc.manualStatus === "Disabled") return "Disabled";
  const now = Date.now();
  const from = new Date(doc.validFrom).getTime();
  const to = new Date(doc.validTo).getTime();
  if (now < from) return "Upcoming";
  if (now > to) return "Expired";
  return "Enabled";
};

export const statusBadgeClasses: Record<RegStatus, string> = {
  Enabled: "bg-emerald-500/15 text-emerald-600 border-emerald-500/30",
  Disabled: "bg-muted text-muted-foreground border-border",
  Expired: "bg-destructive/15 text-destructive border-destructive/30",
  Archived: "bg-muted text-muted-foreground border-border",
  Upcoming: "bg-amber-500/15 text-amber-600 border-amber-500/30",
};

export const categoryBadgeClasses: Record<string, string> = {
  Circular: "bg-secondary/15 text-secondary border-secondary/30",
  Regulation: "bg-primary/15 text-primary border-primary/30",
  "Business Rules": "bg-amber-500/15 text-amber-600 border-amber-500/30",
  "Tariff Order": "bg-violet-500/15 text-violet-600 border-violet-500/30",
  FPPA: "bg-cyan-500/15 text-cyan-600 border-cyan-500/30",
  Petition: "bg-pink-500/15 text-pink-600 border-pink-500/30",
  "Suo Moto Proceeding": "bg-rose-500/15 text-rose-600 border-rose-500/30",
  "Letter / Application": "bg-blue-500/15 text-blue-600 border-blue-500/30",
  "Transmission Losses": "bg-orange-500/15 text-orange-600 border-orange-500/30",
  Amendments: "bg-fuchsia-500/15 text-fuchsia-600 border-fuchsia-500/30",
  CTU: "bg-teal-500/15 text-teal-600 border-teal-500/30",
  STU: "bg-indigo-500/15 text-indigo-600 border-indigo-500/30",
  "Distribution / Wheeling Charges": "bg-lime-600/15 text-lime-700 border-lime-600/30",
  "ISTS Losses": "bg-yellow-500/15 text-yellow-700 border-yellow-500/30",
  "Wheeling Losses": "bg-green-500/15 text-green-600 border-green-500/30",
};

export const formatDate = (iso?: string) => {
  if (!iso) return "—";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
};

export const exportDocsCSV = (docs: RegDoc[]) => {
  const header = [
    "Document Name",
    "Subject",
    "Category",
    "Financial Year",
    "Release Date",
    "Implementation Date",
    "End Date",
    "Valid From",
    "Valid To",
    "Status",
    "Uploader",
    "Created",
    "Updated",
  ];
  const rows = docs.map((d) => [
    d.name,
    d.subject,
    d.category,
    d.financialYear,
    formatDate(d.releaseDate),
    formatDate(d.implementationDate),
    formatDate(d.endDate),
    formatDate(d.validFrom),
    formatDate(d.validTo),
    computeStatus(d),
    d.uploader,
    formatDate(d.createdAt),
    formatDate(d.updatedAt),
  ]);
  const csv = [header, ...rows]
    .map((r) => r.map((c) => `"${String(c ?? "").replace(/"/g, '""')}"`).join(","))
    .join("\n");
  const blob = new Blob([csv], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `regulatory-documents-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
};

export const isVisibleToCustomer = (doc: RegDoc) =>
  doc.showToCustomer && Date.now() < new Date(doc.notificationExpiresAt).getTime();
