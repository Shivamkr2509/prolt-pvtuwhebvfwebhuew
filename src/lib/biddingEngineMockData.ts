import type { Slot96, SlotDay, SlotStatus, AuditEntry } from "@/components/trader/types";

// Use en-dash (U+2013) so the time range is a single non-breaking token
function timeWindow(i: number): string {
  const h = Math.floor(i / 4);
  const m = (i % 4) * 15;
  const h2 = Math.floor((i + 1) / 4);
  const m2 = ((i + 1) % 4) * 15;
  const fmt = (hh: number, mm: number) =>
    `${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}`;
  return `${fmt(h, m)}\u2013${fmt(h2, m2)}`;
}

// Realistic load curve: low at night, peak in afternoon
function loadCurve(i: number): number {
  const hour = i / 4;
  const base = 3.5;
  if (hour < 6) return +(base + Math.random() * 0.5).toFixed(2);
  if (hour < 10) return +(base + 1.5 + Math.random() * 1).toFixed(2);
  if (hour < 14) return +(base + 3 + Math.random() * 1.5).toFixed(2);
  if (hour < 18) return +(base + 2.5 + Math.random() * 1.2).toFixed(2);
  if (hour < 22) return +(base + 1.8 + Math.random() * 0.8).toFixed(2);
  return +(base + 0.3 + Math.random() * 0.5).toFixed(2);
}

// Realistic price curve: peaks during high demand hours
function priceCurve(i: number): number {
  const hour = i / 4;
  const base = 3.2;
  if (hour < 6) return +(base - 0.5 + Math.random() * 0.4).toFixed(2);
  if (hour < 10) return +(base + 1 + Math.random() * 0.6).toFixed(2);
  if (hour < 14) return +(base + 2.5 + Math.random() * 1.5).toFixed(2);
  if (hour < 18) return +(base + 2 + Math.random() * 1).toFixed(2);
  if (hour < 22) return +(base + 0.8 + Math.random() * 0.5).toFixed(2);
  return +(base - 0.3 + Math.random() * 0.3).toFixed(2);
}

export function generateSlotsForDay(day: SlotDay): Slot96[] {
  const now = new Date();
  const currentHour = now.getHours() + now.getMinutes() / 60;

  return Array.from({ length: 96 }, (_, i) => {
    const load = loadCurve(i);
    const price = priceCurve(i);
    const slotHour = i / 4;

    if (day === "yesterday") {
      // Yesterday: historical results — use DAM/RTM result labels
      const clearRoll = Math.random();
      let status: SlotStatus;
      let cleared_bid_units: number;
      const cleared_price = +(price * (0.95 + Math.random() * 0.1)).toFixed(2);

      if (clearRoll > 0.12) {
        status = "Executed";
        cleared_bid_units = +(load * (0.9 + Math.random() * 0.1)).toFixed(2);
      } else if (clearRoll > 0.05) {
        status = "Partially Excluded";
        cleared_bid_units = +(load * (0.4 + Math.random() * 0.4)).toFixed(2);
      } else {
        status = "Excluded";
        cleared_bid_units = 0;
      }

      return {
        index: i,
        time_window: timeWindow(i),
        load_forecast_mw: load,
        ai_price_forecast: price,
        proposed_bid_vol: load,
        proposed_bid_price: price,
        status,
        is_manual_override: false,
        cleared_bid_units,
        cleared_price,
        market_type: "DAM" as const,
        day,
      };
    }

    // ── Today → RTM delivery day (post-DAM state) ────────────────────────
    // DAM bids were placed YESTERDAY for today's delivery.
    // This tab shows today's delivery schedule:
    //   ~65% Executed (DAM cleared from yesterday, frozen)
    //   ~20% Partially Excluded (partial clearance, RTM remainder editable if within gate)
    //   ~15% Excluded (no DAM clearance, full RTM editable if within gate)
    // Past slots (before current time) are always frozen as Executed.
    if (day === "today") {
      const rtmRoll = Math.random();
      const isPastSlot = slotHour < now.getHours() + now.getMinutes() / 60;

      if (isPastSlot || rtmRoll > 0.35) {
        // Executed (DAM cleared from yesterday) — past slots always shown as executed
        const cleared_bid_units = +(load * (0.88 + Math.random() * 0.12)).toFixed(2);
        const cleared_price = +(price * (0.94 + Math.random() * 0.08)).toFixed(2);
        return {
          index: i,
          time_window: timeWindow(i),
          load_forecast_mw: load,
          ai_price_forecast: price,
          proposed_bid_vol: load,
          proposed_bid_price: price,
          status: "Executed" as SlotStatus,
          is_manual_override: false,
          cleared_bid_units,
          cleared_price,
          market_type: "DAM" as const,
          day,
        };
      } else if (rtmRoll > 0.15) {
        // Partially Excluded — DAM cleared some, remaining available for RTM today
        const clearedFraction = 0.25 + Math.random() * 0.45;
        const cleared_bid_units = +(load * clearedFraction).toFixed(2);
        const cleared_price = +(price * (0.91 + Math.random() * 0.09)).toFixed(2);
        const remaining = +(load - cleared_bid_units).toFixed(2);
        return {
          index: i,
          time_window: timeWindow(i),
          load_forecast_mw: load,
          ai_price_forecast: price,
          proposed_bid_vol: remaining, // editable RTM remainder
          proposed_bid_price: price,
          status: "Partially Excluded" as SlotStatus,
          is_manual_override: false,
          cleared_bid_units,
          cleared_price,
          market_type: "RTM" as const,
          day,
        };
      } else {
        // Excluded — full DAM non-clearance from yesterday, open for RTM procurement today
        return {
          index: i,
          time_window: timeWindow(i),
          load_forecast_mw: load,
          ai_price_forecast: price,
          proposed_bid_vol: load,
          proposed_bid_price: price,
          status: "Excluded" as SlotStatus,
          is_manual_override: false,
          market_type: "RTM" as const,
          day,
        };
      }
    }

    // ── Tomorrow → DAM bidding for tomorrow's delivery ─────────────────────
    // User places DAM bids today for tomorrow's delivery.
    // Phase-gated by time of day:
    //   Before 10:30 AM → Draft (editable)
    //   10:30 AM–2:00 PM → Placed/frozen (DAM market closed)
    //   After 2:00 PM   → DAM results with Executed/Partially Excluded/Excluded mix
    if (currentHour < 10.5) {
      // Before 10:30 AM → Draft, editable
      return {
        index: i,
        time_window: timeWindow(i),
        load_forecast_mw: load,
        ai_price_forecast: price,
        proposed_bid_vol: load,
        proposed_bid_price: price,
        status: "Draft" as SlotStatus,
        is_manual_override: false,
        market_type: "DAM" as const,
        day,
      };
    } else if (currentHour < 14) {
      // 10:30 AM – 2:00 PM → Placed/frozen
      return {
        index: i,
        time_window: timeWindow(i),
        load_forecast_mw: load,
        ai_price_forecast: price,
        proposed_bid_vol: load,
        proposed_bid_price: price,
        status: "Placed" as SlotStatus,
        is_manual_override: false,
        market_type: "DAM" as const,
        day,
      };
    } else {
      // After 2:00 PM → DAM results arrived
      const clearRoll = Math.random();
      let status: SlotStatus;
      let cleared_bid_units: number | undefined;
      let cleared_price: number | undefined;
      let market_type: "DAM" | "RTM" = "DAM";
      let proposed_bid_vol = load;

      if (clearRoll > 0.3) {
        status = "Executed";
        cleared_bid_units = +(load * (0.9 + Math.random() * 0.1)).toFixed(2);
        cleared_price = +(price * (0.95 + Math.random() * 0.1)).toFixed(2);
      } else if (clearRoll > 0.15) {
        const clearedFraction = 0.3 + Math.random() * 0.4;
        cleared_bid_units = +(load * clearedFraction).toFixed(2);
        cleared_price = +(price * (0.92 + Math.random() * 0.08)).toFixed(2);
        proposed_bid_vol = +(load - cleared_bid_units).toFixed(2);
        status = "Partially Excluded";
        market_type = "RTM";
      } else {
        status = "Excluded";
        market_type = "RTM";
      }

      return {
        index: i,
        time_window: timeWindow(i),
        load_forecast_mw: load,
        ai_price_forecast: price,
        proposed_bid_vol,
        proposed_bid_price: price,
        status,
        is_manual_override: false,
        cleared_bid_units,
        cleared_price,
        market_type,
        day,
      };
    }
  });
}

export function generateSlots(): Slot96[] {
  return generateSlotsForDay("today");
}

export function generateMCPHistory(): { time: string; mcp: number; ai: number }[] {
  return Array.from({ length: 96 }, (_, i) => {
    const hour = i / 4;
    const base = 3.2;
    let mcpBase: number;
    if (hour < 6) mcpBase = base - 0.5;
    else if (hour < 10) mcpBase = base + 1;
    else if (hour < 14) mcpBase = base + 2.5;
    else if (hour < 18) mcpBase = base + 2;
    else if (hour < 22) mcpBase = base + 0.8;
    else mcpBase = base - 0.3;

    const h = Math.floor(i / 4);
    const m = (i % 4) * 15;
    return {
      time: `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`,
      mcp: +(mcpBase + (Math.random() - 0.3) * 1.2).toFixed(2),
      ai: +(mcpBase + (Math.random() - 0.5) * 0.4).toFixed(2),
    };
  });
}

export function generateInitialAuditLog(): AuditEntry[] {
  const now = new Date();
  return [
    {
      id: "a1",
      timestamp: new Date(now.getTime() - 3600000),
      action: "System initialized 96-slot schedule",
      user: "System",
    },
    {
      id: "a2",
      timestamp: new Date(now.getTime() - 3000000),
      action: "AI price forecast loaded (Alpha v2.1)",
      user: "AI",
    },
    {
      id: "a3",
      timestamp: new Date(now.getTime() - 2400000),
      action: "Load forecast updated from meter telemetry",
      user: "System",
    },
  ];
}
