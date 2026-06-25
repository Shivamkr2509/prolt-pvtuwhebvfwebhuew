export const NEWS_CATEGORIES = [
  "Market Update",
  "Tariff Change",
  "Regulatory Update",
  "Exchange Notice",
  "OA Charges",
  "FPPA Update",
  "Transmission Loss",
  "Policy Update",
  "Advisory",
  "Emergency Notification",
  "Scheduled Maintenance",
  "General Announcement",
] as const;
export type NewsCategory = (typeof NEWS_CATEGORIES)[number];

export const TARGET_AUDIENCES = [
  "All Customers",
  "State-wise",
  "DISCOM-wise",
  "Consumer Category wise",
  "OA Consumers only",
  "Specific Customer Groups",
] as const;
export type TargetAudience = (typeof TARGET_AUDIENCES)[number];

export type NewsStatus = "Enabled" | "Disabled" | "Draft" | "Expired" | "Upcoming" | "Archived";

export interface MarketNews {
  id: string;
  title: string;
  subject: string;
  description: string;
  category: NewsCategory;
  releaseDate: string;
  validFrom: string;
  validTo: string;
  pushToDashboard: boolean;
  popupNotification: boolean;
  highPriority: boolean;
  showInBell: boolean;
  targetAudience: TargetAudience;
  targetDetail?: string;
  manualStatus: "Enabled" | "Disabled";
  isDraft: boolean;
  archived: boolean;
  archivedAt?: string;
  archivedBy?: string;
  createdBy: string;
  updatedBy: string;
  createdAt: string;
  updatedAt: string;
}

const STORE_KEY = "marketNewsRepository";

const isoDays = (base: Date, daysAhead: number) => {
  const d = new Date(base);
  d.setDate(d.getDate() + daysAhead);
  return d.toISOString();
};

const seedNews = (): MarketNews[] => {
  const now = new Date();
  const mk = (p: Partial<MarketNews> & Pick<MarketNews, "title" | "subject" | "category">): MarketNews => ({
    id: crypto.randomUUID(),
    description: "",
    releaseDate: isoDays(now, -3),
    validFrom: isoDays(now, -3),
    validTo: isoDays(now, 27),
    pushToDashboard: true,
    popupNotification: false,
    highPriority: false,
    showInBell: true,
    targetAudience: "All Customers",
    manualStatus: "Enabled",
    isDraft: false,
    archived: false,
    createdBy: "Arjun M.",
    updatedBy: "Arjun M.",
    createdAt: isoDays(now, -3),
    updatedAt: isoDays(now, -1),
    ...p,
  });
  return [
    mk({
      title: "SERC Tariff Hike Notification FY 25-26",
      subject: "Retail tariff revision effective from 1 April 2026",
      category: "Tariff Change",
      description: "The State Electricity Regulatory Commission has issued the annual tariff order revising HT-II industrial tariff by 4.2%.",
      highPriority: true,
    }),
    mk({
      title: "IEX DAM Bid Window Extended",
      subject: "Day-Ahead Market bid submission window extended by 30 mins",
      category: "Exchange Notice",
      description: "IEX has extended the Day-Ahead Market bid submission window by 30 minutes to accommodate higher participation.",
    }),
    mk({
      title: "FPPA Q4 Adjustment Announced",
      subject: "Fuel & Power Purchase Adjustment for Q4 FY 25-26",
      category: "FPPA Update",
      description: "FPPA charges for Q4 stand revised. Open Access consumers should review the updated landed cost.",
      targetAudience: "OA Consumers only",
    }),
    mk({
      title: "Scheduled IT Maintenance — 25 May 2026",
      subject: "Portal will be unavailable from 01:00 to 03:00 IST",
      category: "Scheduled Maintenance",
      description: "Portal services including bidding, insights, and bill uploads will be unavailable for two hours.",
      popupNotification: true,
    }),
  ];
};

// Migrate legacy Active/Inactive values to Enabled/Disabled
const migrateRecord = (n: MarketNews): MarketNews => {
  const ms = (n.manualStatus as unknown as string) === "Active"
    ? "Enabled"
    : (n.manualStatus as unknown as string) === "Inactive"
    ? "Disabled"
    : n.manualStatus;
  return { ...n, manualStatus: ms as MarketNews["manualStatus"] };
};

export const loadMarketNews = (): MarketNews[] => {
  const raw = localStorage.getItem(STORE_KEY);
  if (raw) {
    try {
      const parsed = JSON.parse(raw) as MarketNews[];
      const migrated = parsed.map(migrateRecord);
      localStorage.setItem(STORE_KEY, JSON.stringify(migrated));
      return migrated;
    } catch { /* fall through */ }
  }
  const initial = seedNews();
  localStorage.setItem(STORE_KEY, JSON.stringify(initial));
  return initial;
};

export const saveMarketNews = (items: MarketNews[]) =>
  localStorage.setItem(STORE_KEY, JSON.stringify(items));

export const computeNewsStatus = (n: MarketNews): NewsStatus => {
  if (n.archived) return "Archived";
  if (n.isDraft) return "Draft";
  if (n.manualStatus === "Disabled") return "Disabled";
  const now = Date.now();
  const from = new Date(n.validFrom).getTime();
  const to = new Date(n.validTo).getTime();
  if (now < from) return "Upcoming";
  if (now > to) return "Expired";
  return "Enabled";
};

export const newsStatusBadge: Record<NewsStatus, string> = {
  Enabled: "bg-emerald-500/15 text-emerald-600 border-emerald-500/30",
  Disabled: "bg-muted text-muted-foreground border-border",
  Draft: "bg-amber-500/15 text-amber-600 border-amber-500/30",
  Expired: "bg-destructive/15 text-destructive border-destructive/30",
  Upcoming: "bg-blue-500/15 text-blue-600 border-blue-500/30",
  Archived: "bg-muted text-muted-foreground border-border",
};

export const newsCategoryBadge: Record<string, string> = {
  "Market Update": "bg-secondary/15 text-secondary border-secondary/30",
  "Tariff Change": "bg-violet-500/15 text-violet-600 border-violet-500/30",
  "Regulatory Update": "bg-primary/15 text-primary border-primary/30",
  "Exchange Notice": "bg-cyan-500/15 text-cyan-600 border-cyan-500/30",
  "OA Charges": "bg-lime-600/15 text-lime-700 border-lime-600/30",
  "FPPA Update": "bg-amber-500/15 text-amber-600 border-amber-500/30",
  "Transmission Loss": "bg-orange-500/15 text-orange-600 border-orange-500/30",
  "Policy Update": "bg-fuchsia-500/15 text-fuchsia-600 border-fuchsia-500/30",
  Advisory: "bg-teal-500/15 text-teal-600 border-teal-500/30",
  "Emergency Notification": "bg-destructive/15 text-destructive border-destructive/30",
  "Scheduled Maintenance": "bg-indigo-500/15 text-indigo-600 border-indigo-500/30",
  "General Announcement": "bg-blue-500/15 text-blue-600 border-blue-500/30",
};

export const formatNewsDate = (iso?: string) => {
  if (!iso) return "—";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
};

export const isPublishedToCustomer = (n: MarketNews) => {
  if (n.archived || n.isDraft || n.manualStatus === "Disabled") return false;
  if (!n.pushToDashboard) return false;
  const now = Date.now();
  return now >= new Date(n.validFrom).getTime() && now <= new Date(n.validTo).getTime();
};
