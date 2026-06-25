// Market Snapshot mock data + aggregation helpers (DAM/RTM)
// Deterministic seeded generation for a 2-year window. 96 blocks/day.

export type MarketType = "DAM" | "RTM";

export interface BlockRow {
  date: string;        // YYYY-MM-DD
  hour: number;        // 0..23
  sessionId: string;   // session label
  timeBlock: string;   // e.g. "00:00 - 00:15"
  block: number;       // 1..96
  purchaseBidMW: number;
  sellBidMW: number;
  mcvMW: number;
  finalScheduledMW: number;
  mcpRsMWh: number;
}

// Simple seeded PRNG (mulberry32)
const seeded = (seed: number) => {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

const dateKey = (d: Date) => d.toISOString().slice(0, 10);
const pad = (n: number) => String(n).padStart(2, "0");

const blockToTime = (b: number) => {
  const m = (b - 1) * 15;
  const sh = Math.floor(m / 60);
  const sm = m % 60;
  const em = m + 15;
  const eh = Math.floor(em / 60) % 24;
  const emm = em % 60;
  return `${pad(sh)}:${pad(sm)} - ${pad(eh)}:${pad(emm)}`;
};

// Build dataset lazily, cached per market
const cache: Partial<Record<MarketType, BlockRow[]>> = {};

const generate = (market: MarketType): BlockRow[] => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const start = new Date(today);
  start.setDate(start.getDate() - 365 * 2);
  const end = new Date(today);
  end.setDate(end.getDate() + 1); // include today + tomorrow placeholder (tomorrow handled as empty)

  const seed = market === "DAM" ? 11_017 : 92_417;
  const rnd = seeded(seed);
  const rows: BlockRow[] = [];

  const baseMcp = market === "DAM" ? 4200 : 4600;
  const baseVol = market === "DAM" ? 6500 : 4200;

  for (let d = new Date(start); d < end; d.setDate(d.getDate() + 1)) {
    const dk = dateKey(d);
    // Skip "tomorrow" — leave empty per spec
    for (let b = 1; b <= 96; b++) {
      const hour = Math.floor((b - 1) / 4);
      // diurnal shape
      const peak = Math.sin(((hour - 6) / 24) * Math.PI * 2) * 0.35 + 1;
      const noise = 0.85 + rnd() * 0.3;
      const purchase = baseVol * peak * noise * (1 + (rnd() - 0.5) * 0.1);
      const sell = baseVol * peak * (0.9 + rnd() * 0.2);
      const mcv = Math.min(purchase, sell) * (0.85 + rnd() * 0.1);
      const scheduled = mcv * (0.95 + rnd() * 0.05);
      const mcp = baseMcp * peak * (0.7 + rnd() * 0.6);
      rows.push({
        date: dk,
        hour,
        sessionId: `S${pad(((b - 1) % 4) + 1)}`,
        timeBlock: blockToTime(b),
        block: b,
        purchaseBidMW: +purchase.toFixed(2),
        sellBidMW: +sell.toFixed(2),
        mcvMW: +mcv.toFixed(2),
        finalScheduledMW: +scheduled.toFixed(2),
        mcpRsMWh: +mcp.toFixed(2),
      });
    }
  }
  return rows;
};

export const getMarketRows = (market: MarketType): BlockRow[] => {
  if (!cache[market]) cache[market] = generate(market);
  return cache[market]!;
};

// ---------- Aggregation helpers ----------

export interface AggRow {
  // labels
  date?: string;
  hour?: number;
  sessionId?: string;
  timeBlock?: string;
  year?: number;
  week?: number;
  month?: number;
  monthLabel?: string;
  yearLabel?: string;
  // metrics
  purchaseBidMW: number;
  sellBidMW: number;
  mcvMW: number;
  finalScheduledMW: number;
  mcpRsMWh: number;
  weightedMcp?: number;
}

const sumGroup = (rows: BlockRow[]): Omit<AggRow, "date" | "hour"> => {
  const purchase = rows.reduce((a, r) => a + r.purchaseBidMW, 0);
  const sell = rows.reduce((a, r) => a + r.sellBidMW, 0);
  const mcv = rows.reduce((a, r) => a + r.mcvMW, 0);
  const sched = rows.reduce((a, r) => a + r.finalScheduledMW, 0);
  const mcpAvg = rows.length ? rows.reduce((a, r) => a + r.mcpRsMWh, 0) / rows.length : 0;
  const wnum = rows.reduce((a, r) => a + r.mcpRsMWh * r.mcvMW, 0);
  const weighted = mcv > 0 ? wnum / mcv : 0;
  return {
    purchaseBidMW: +purchase.toFixed(2),
    sellBidMW: +sell.toFixed(2),
    mcvMW: +mcv.toFixed(2),
    finalScheduledMW: +sched.toFixed(2),
    mcpRsMWh: +mcpAvg.toFixed(2),
    weightedMcp: +weighted.toFixed(2),
  };
};

export const aggregateHourly = (rows: BlockRow[]): AggRow[] => {
  const m = new Map<string, BlockRow[]>();
  rows.forEach((r) => {
    const k = `${r.date}|${r.hour}`;
    if (!m.has(k)) m.set(k, []);
    m.get(k)!.push(r);
  });
  return Array.from(m.entries())
    .map(([k, group]) => {
      const [date, hour] = k.split("|");
      return { date, hour: Number(hour), ...sumGroup(group) };
    })
    .sort((a, b) => (a.date! + a.hour!).localeCompare(b.date! + b.hour!));
};

export const aggregateDaily = (rows: BlockRow[]): AggRow[] => {
  const m = new Map<string, BlockRow[]>();
  rows.forEach((r) => {
    if (!m.has(r.date)) m.set(r.date, []);
    m.get(r.date)!.push(r);
  });
  return Array.from(m.entries())
    .map(([date, group]) => ({ date, ...sumGroup(group) }))
    .sort((a, b) => a.date!.localeCompare(b.date!));
};

const isoWeek = (d: Date): { year: number; week: number } => {
  const date = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const dayNum = date.getUTCDay() || 7;
  date.setUTCDate(date.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(date.getUTCFullYear(), 0, 1));
  const week = Math.ceil(((+date - +yearStart) / 86400000 + 1) / 7);
  return { year: date.getUTCFullYear(), week };
};

export const aggregateWeekly = (rows: BlockRow[]): AggRow[] => {
  const m = new Map<string, BlockRow[]>();
  rows.forEach((r) => {
    const { year, week } = isoWeek(new Date(r.date));
    const k = `${year}|${week}`;
    if (!m.has(k)) m.set(k, []);
    m.get(k)!.push(r);
  });
  return Array.from(m.entries())
    .map(([k, group]) => {
      const [year, week] = k.split("|").map(Number);
      return { year, week, ...sumGroup(group) };
    })
    .sort((a, b) => a.year! - b.year! || a.week! - b.week!);
};

const MONTHS = ["January","February","March","April","May","June","July","August","September","October","November","December"];

export const aggregateMonthly = (rows: BlockRow[]): AggRow[] => {
  const m = new Map<string, BlockRow[]>();
  rows.forEach((r) => {
    const dt = new Date(r.date);
    const k = `${dt.getFullYear()}|${dt.getMonth()}`;
    if (!m.has(k)) m.set(k, []);
    m.get(k)!.push(r);
  });
  return Array.from(m.entries())
    .map(([k, group]) => {
      const [year, month] = k.split("|").map(Number);
      return { year, month: month + 1, monthLabel: MONTHS[month], ...sumGroup(group) };
    })
    .sort((a, b) => a.year! - b.year! || a.month! - b.month!);
};

export const aggregateYearly = (rows: BlockRow[], mode: "calendar" | "financial"): AggRow[] => {
  const m = new Map<string, BlockRow[]>();
  rows.forEach((r) => {
    const dt = new Date(r.date);
    let label: string;
    if (mode === "calendar") {
      label = String(dt.getFullYear());
    } else {
      const y = dt.getMonth() >= 3 ? dt.getFullYear() : dt.getFullYear() - 1;
      label = `${y}-${y + 1}`;
    }
    if (!m.has(label)) m.set(label, []);
    m.get(label)!.push(r);
  });
  return Array.from(m.entries())
    .map(([yearLabel, group]) => ({ yearLabel, ...sumGroup(group) }))
    .sort((a, b) => a.yearLabel!.localeCompare(b.yearLabel!));
};

// ---------- Filtering ----------

export type IntervalType = "15min" | "hourly" | "daily" | "weekly" | "monthly" | "yearly";

const addDays = (d: Date, n: number) => {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
};

export const filterByDateRange = (rows: BlockRow[], from: string, to: string) =>
  rows.filter((r) => r.date >= from && r.date <= to);

export const presetRange = (preset: string): { from: string; to: string } | null => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const tk = dateKey(today);
  switch (preset) {
    case "Yesterday": {
      const y = dateKey(addDays(today, -1));
      return { from: y, to: y };
    }
    case "Today":
      return { from: tk, to: tk };
    case "Tomorrow":
      return { from: dateKey(addDays(today, 1)), to: dateKey(addDays(today, 1)) };
    case "Last 8 Days":
      return { from: dateKey(addDays(today, -7)), to: tk };
    case "Last 31 Days":
      return { from: dateKey(addDays(today, -30)), to: tk };
    default:
      return null;
  }
};

// CSV export
export const toCSV = (headers: string[], rows: (string | number)[][]) => {
  const esc = (v: string | number) => {
    const s = String(v);
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return [headers.map(esc).join(","), ...rows.map((r) => r.map(esc).join(","))].join("\n");
};

export const downloadFile = (filename: string, content: string, mime: string) => {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
};
