// Status-aware tooltip copy for live electrical parameters.
// Each helper returns: definition (what & why), current state read-out,
// and (when not Good) a concrete insight + improvement advice.
// Wired into <InfoTooltip description={...} financialImpact={...} /> on
// the Prolt Meter Insights screen.

export type Severity = "good" | "warn" | "critical";

export interface ParamTooltip {
  severity: Severity;
  statusLabel: string;
  description: React.ReactNode;
  financialImpact?: React.ReactNode;
}

import * as React from "react";

const wrap = (
  whatItIs: string,
  targetRange: string,
  currentLine: string,
  insight?: string,
  advice?: string,
): React.ReactNode =>
  React.createElement(
    "div",
    { className: "space-y-1" },
    React.createElement("div", null, whatItIs),
    React.createElement(
      "div",
      { className: "text-white/80" },
      React.createElement("span", { className: "text-white/60" }, "Target: "),
      targetRange,
    ),
    React.createElement(
      "div",
      { className: "text-white/80" },
      React.createElement("span", { className: "text-white/60" }, "Current: "),
      currentLine,
    ),
    insight &&
      React.createElement(
        "div",
        { className: "pt-1 border-t border-white/10" },
        React.createElement("strong", null, "Insight: "),
        insight,
      ),
    advice &&
      React.createElement(
        "div",
        null,
        React.createElement("strong", null, "How to improve: "),
        advice,
      ),
  );

// ---------- Power Factor ----------
// PF<=0 Over-Compensated · 0.99-1.0 Excellent · 0.95-0.99 Good ·
// 0.90-0.95 Marginal · <0.90 Poor
export const getPowerFactorTooltip = (pf: number): ParamTooltip => {
  const what =
    "Power Factor (PF) measures how efficiently electrical power is converted into useful work. A low PF means more current is drawn for the same load.";
  const target = "0.95 – 1.00 (DISCOM penalty band typically <0.90)";

  if (pf <= 0) {
    return {
      severity: "critical",
      statusLabel: "Over-Compensated",
      description: wrap(
        what,
        target,
        `${pf.toFixed(2)} — leading PF, capacitor bank over-correcting.`,
        "Over-compensation pushes voltage up and can damage capacitors and motors.",
        "Switch off / stage down the capacitor bank, add an APFC controller, or reduce fixed kVAr at low load.",
      ),
      financialImpact: "Avoid capacitor bank failure (₹40k–₹2L) and DISCOM leading-PF penalty.",
    };
  }
  if (pf >= 0.99) {
    return {
      severity: "good",
      statusLabel: "Excellent",
      description: wrap(what, target, `${pf.toFixed(2)} — near-unity, ideal.`),
      financialImpact: "Maximum PF incentive on bill (typically 0.5–7%).",
    };
  }
  if (pf >= 0.95) {
    return {
      severity: "good",
      statusLabel: "Good",
      description: wrap(what, target, `${pf.toFixed(2)} — within healthy range.`),
      financialImpact: "Eligible for partial PF incentive; no penalty.",
    };
  }
  if (pf >= 0.90) {
    return {
      severity: "warn",
      statusLabel: "Marginal",
      description: wrap(
        what,
        target,
        `${pf.toFixed(2)} — close to penalty threshold.`,
        "Reactive load is rising; you'll start losing PF incentive soon.",
        "Add ~25–50 kVAr of APFC capacitors; check if any large motor is running unloaded.",
      ),
      financialImpact: "Loss of PF incentive ≈ 1–3% of the energy bill.",
    };
  }
  return {
    severity: "critical",
    statusLabel: "Poor",
    description: wrap(
      what,
      target,
      `${pf.toFixed(2)} — below DISCOM penalty band.`,
      "You are paying for reactive power and drawing extra current — cables and transformer overheat.",
      "Install / re-tune APFC panel, replace failed capacitor steps, balance loads across phases.",
    ),
    financialImpact: "DISCOM penalty up to 27% of energy charges + higher I²R losses.",
  };
};

// ---------- Frequency ----------
// 49.90–50.05 Stable · 49.50–49.90 or 50.05–50.20 Fluctuating · else Critical
export const getFrequencyTooltip = (hz: number): ParamTooltip => {
  const what =
    "Grid Frequency reflects supply-demand balance on the grid. Indian grid nominal is 50 Hz.";
  const target = "49.90 – 50.05 Hz (IEGC band)";

  if (hz >= 49.9 && hz <= 50.05) {
    return {
      severity: "good",
      statusLabel: "Stable",
      description: wrap(what, target, `${hz.toFixed(2)} Hz — within IEGC band.`),
      financialImpact: "No DSM (deviation) charges; equipment runs at rated speed.",
    };
  }
  if ((hz >= 49.5 && hz < 49.9) || (hz > 50.05 && hz <= 50.2)) {
    return {
      severity: "warn",
      statusLabel: "Fluctuating",
      description: wrap(
        what,
        target,
        `${hz.toFixed(2)} Hz — outside IEGC band but recoverable.`,
        "Motors run slightly off-speed; sensitive electronics may trip on transient spikes.",
        "Enable UPS / line conditioner for critical loads, log the event time and raise with DISCOM if recurring.",
      ),
      financialImpact: "Minor productivity loss on speed-sensitive processes.",
    };
  }
  return {
    severity: "critical",
    statusLabel: "Critical",
    description: wrap(
      what,
      target,
      `${hz.toFixed(2)} Hz — severe deviation.`,
      "High risk of motor stalling, VFD trips, and protective relay operation.",
      "Move critical loads to DG / UPS, escalate to DISCOM immediately, review under-frequency relay settings.",
    ),
    financialImpact: "Process downtime ₹/min as per OEE; possible equipment damage.",
  };
};

// ---------- Voltage Unbalance ----------
// ≤2% Good · ≤5% Warn · >5% Critical
export const getVUnbalanceTooltip = (val: number): ParamTooltip => {
  const what =
    "Voltage Unbalance = max deviation of phase voltage from the average ÷ average × 100. It shows how evenly the three phases are supplied.";
  const target = "≤ 2.0% (IEEE 1159 / CEA recommended)";

  if (val <= 2.0) {
    return {
      severity: "good",
      statusLabel: "Good",
      description: wrap(what, target, `${val.toFixed(2)}% — well-balanced supply.`),
      financialImpact: "Motors operate at rated efficiency.",
    };
  }
  if (val <= 5.0) {
    return {
      severity: "warn",
      statusLabel: "Warn",
      description: wrap(
        what,
        target,
        `${val.toFixed(2)}% — developing imbalance.`,
        "Each 1% voltage unbalance can cut motor efficiency by ~2% and increase winding temperature by ~8 °C.",
        "Re-balance single-phase loads across R/Y/B, check incoming transformer tap, log to DISCOM.",
      ),
      financialImpact: "Higher kWh consumption + faster insulation aging.",
    };
  }
  return {
    severity: "critical",
    statusLabel: "Critical",
    description: wrap(
      what,
      target,
      `${val.toFixed(2)}% — severe imbalance.`,
      "Motor de-rating is mandatory above 5%; continued operation will burn windings.",
      "De-rate motors per NEMA MG-1 curve, urgently fix loose neutral/HT joint, escalate to DISCOM.",
    ),
    financialImpact: "Motor rewind ₹15k–₹2L per unit + unplanned downtime.",
  };
};

// ---------- Current Unbalance ----------
// ≤1.5% Good · ≤5% Warn · >5% Critical
export const getIUnbalanceTooltip = (val: number): ParamTooltip => {
  const what =
    "Current Unbalance = max deviation of phase current from the average ÷ average × 100. Indicates uneven load distribution across phases.";
  const target = "≤ 1.5%";

  if (val <= 1.5) {
    return {
      severity: "good",
      statusLabel: "Good",
      description: wrap(what, target, `${val.toFixed(2)}% — load is evenly distributed.`),
    };
  }
  if (val <= 5.0) {
    return {
      severity: "warn",
      statusLabel: "Warn",
      description: wrap(
        what,
        target,
        `${val.toFixed(2)}% — uneven loading.`,
        "Neutral starts carrying current, raising losses and tripping risk on the lightly loaded phase.",
        "Redistribute single-phase circuits, audit large 1-Φ loads, check for one-phasing on motor starters.",
      ),
      financialImpact: "Up to 5% higher I²R losses on the heavily loaded phase.",
    };
  }
  return {
    severity: "critical",
    statusLabel: "Critical",
    description: wrap(
      what,
      target,
      `${val.toFixed(2)}% — severe imbalance.`,
      "Motors overheat fast, neutral conductor may exceed rating, and cables age in months instead of years.",
      "Stop non-critical 1-Φ loads, immediately re-balance feeders, inspect contactors / fuses on weak phase.",
    ),
    financialImpact: "Cable / motor failure ₹50k+; safety hazard from hot neutral.",
  };
};

// ---------- Power Availability ----------
// ≥95 Good · ≥85 Warn · <85 Critical
export const getPwrAvailTooltip = (pct: number): ParamTooltip => {
  const what =
    "Power Availability = power-on duration ÷ (power-on + power-off duration) × 100. Measures supply reliability over the period.";
  const target = "≥ 95%";

  if (pct >= 95) {
    return {
      severity: "good",
      statusLabel: "Good",
      description: wrap(what, target, `${pct.toFixed(1)}% — reliable supply.`),
      financialImpact: "Minimal DG fuel cost; no production loss from outages.",
    };
  }
  if (pct >= 85) {
    return {
      severity: "warn",
      statusLabel: "Warn",
      description: wrap(
        what,
        target,
        `${pct.toFixed(1)}% — occasional outages detected.`,
        "Even short interruptions cause restart cycles and idle labour cost.",
        "Add auto-changeover to DG for critical loads, raise reliability ticket with DISCOM, review last-mile feeder.",
      ),
      financialImpact: "DG diesel cost rises; partial production hours lost.",
    };
  }
  return {
    severity: "critical",
    statusLabel: "Critical",
    description: wrap(
      what,
      target,
      `${pct.toFixed(1)}% — frequent / prolonged outages.`,
      "Operations are running mostly on backup; cost of supply is 2–3× grid cost.",
      "Escalate as Reliability SLA breach with DISCOM, evaluate dedicated feeder or rooftop solar + storage.",
    ),
    financialImpact: "Backup running cost + missed production targets — typically 5–15% of revenue.",
  };
};

// ---------- Active Power ----------
export const getActivePowerTooltip = (kw: number, sanctionedKVA: number): ParamTooltip => {
  const what =
    "Active Power (kW) is the real power doing useful work — what your machines actually convert to motion, heat or light.";
  const target = `Operate within sanctioned demand (${sanctionedKVA} kVA ±10%).`;
  const ratio = sanctionedKVA > 0 ? (kw / sanctionedKVA) * 100 : 0;
  if (ratio < 90) {
    return {
      severity: "good",
      statusLabel: "Normal",
      description: wrap(what, target, `${kw.toFixed(1)} kW — ${ratio.toFixed(0)}% of sanctioned.`),
      financialImpact: "Headroom available; no demand-overrun penalty.",
    };
  }
  if (ratio <= 110) {
    return {
      severity: "warn",
      statusLabel: "Near Limit",
      description: wrap(
        what,
        target,
        `${kw.toFixed(1)} kW — ${ratio.toFixed(0)}% of sanctioned.`,
        "You are within 10% of the contracted demand; a brief surge will trip into MD-overrun billing.",
        "Stagger heavy motor starts, schedule non-critical loads outside peak hour, or apply for a higher contract demand.",
      ),
      financialImpact: "Each MD overshoot is billed at 2× the demand rate for the whole month.",
    };
  }
  return {
    severity: "critical",
    statusLabel: "Overrun",
    description: wrap(
      what,
      target,
      `${kw.toFixed(1)} kW — ${ratio.toFixed(0)}% of sanctioned (overrun).`,
      "Demand has crossed the sanctioned ceiling; DISCOM will record an MD violation this billing cycle.",
      "Trip non-essential loads now, review staggering schedule, raise contract demand revision request.",
    ),
    financialImpact: "MD penalty 2× demand charge applies on the highest 15-min slot of the month.",
  };
};

// ---------- Apparent Power ----------
export const getApparentPowerTooltip = (kva: number, kw: number): ParamTooltip => {
  const what =
    "Apparent Power (kVA) is the total power drawn from the grid — the vector sum of real (kW) and reactive (kVAr) power.";
  const target = "kVA should stay close to kW (high power factor).";
  const pf = kva > 0 ? kw / kva : 1;
  if (pf >= 0.95) {
    return {
      severity: "good",
      statusLabel: "Efficient",
      description: wrap(what, target, `${kva.toFixed(1)} kVA — efficient draw vs ${kw.toFixed(1)} kW.`),
      financialImpact: "Billing demand stays close to useful load.",
    };
  }
  if (pf >= 0.9) {
    return {
      severity: "warn",
      statusLabel: "Watch",
      description: wrap(
        what,
        target,
        `${kva.toFixed(1)} kVA vs ${kw.toFixed(1)} kW (PF ${pf.toFixed(2)}).`,
        "kVA is creeping above kW — reactive power is inflating your billing demand.",
        "Add APFC capacitors, switch off unloaded transformers and idle motors.",
      ),
      financialImpact: "Demand charges scale with kVA; expect ~5–10% bill inflation.",
    };
  }
  return {
    severity: "critical",
    statusLabel: "Inefficient",
    description: wrap(
      what,
      target,
      `${kva.toFixed(1)} kVA vs ${kw.toFixed(1)} kW (PF ${pf.toFixed(2)}).`,
      "Most of the current you are pulling is reactive — cables, transformer and DISCOM all bill you for it.",
      "Re-tune APFC panel urgently, replace failed capacitor steps and audit large idle motors.",
    ),
    financialImpact: "Higher kVA demand + PF penalty can add 10–25% to the energy bill.",
  };
};

// ---------- Reactive Power ----------
export const getReactivePowerTooltip = (kvar: number, kw: number): ParamTooltip => {
  const what =
    "Reactive Power (kVAr) is the power that oscillates between source and load to magnetise motors and transformers — it does no useful work.";
  const target = "Keep kVAr below ~30% of kW (i.e. PF ≥ 0.95).";
  const ratio = kw > 0 ? Math.abs(kvar) / kw : 0;
  if (ratio <= 0.33) {
    return {
      severity: "good",
      statusLabel: "Healthy",
      description: wrap(what, target, `${kvar.toFixed(1)} kVAr — ${(ratio * 100).toFixed(0)}% of kW.`),
      financialImpact: "Capacitor compensation is on point.",
    };
  }
  if (ratio <= 0.5) {
    return {
      severity: "warn",
      statusLabel: "Rising",
      description: wrap(
        what,
        target,
        `${kvar.toFixed(1)} kVAr — ${(ratio * 100).toFixed(0)}% of kW.`,
        "Reactive demand is rising; PF will dip below 0.95 if this continues.",
        "Stage in additional APFC capacitors, audit any newly added inductive loads.",
      ),
      financialImpact: "Loss of PF incentive likely next billing cycle.",
    };
  }
  return {
    severity: "critical",
    statusLabel: "Excessive",
    description: wrap(
      what,
      target,
      `${kvar.toFixed(1)} kVAr — ${(ratio * 100).toFixed(0)}% of kW.`,
      "Reactive load is dominating — extra current heats cables and trips DISCOM PF penalty.",
      "Restore APFC bank to full capacity, replace failed capacitor steps, switch off unloaded motors.",
    ),
    financialImpact: "PF penalty up to 27% of energy charges.",
  };
};

// ---------- Max Demand ----------
export const getMaxDemandTooltip = (mdKVA: number, sanctionedKVA: number): ParamTooltip => {
  const what =
    "Max Demand is the highest 15-minute average kVA recorded in the billing cycle. DISCOMs bill demand at the higher of contracted or recorded MD.";
  const target = `≤ ${sanctionedKVA} kVA (contracted demand).`;
  const ratio = sanctionedKVA > 0 ? (mdKVA / sanctionedKVA) * 100 : 0;
  if (ratio < 90) {
    return {
      severity: "good",
      statusLabel: "Within Limit",
      description: wrap(what, target, `${mdKVA.toFixed(1)} kVA — ${ratio.toFixed(0)}% of sanctioned.`),
      financialImpact: "No MD overrun penalty for this cycle.",
    };
  }
  if (ratio <= 110) {
    return {
      severity: "warn",
      statusLabel: "Near Limit",
      description: wrap(
        what,
        target,
        `${mdKVA.toFixed(1)} kVA — ${ratio.toFixed(0)}% of sanctioned.`,
        "Within 10% of contract; one heavy slot can crystallise a higher billed demand.",
        "Stagger DG / motor starts, shift non-critical loads off peak slots.",
      ),
      financialImpact: "Each kVA above contract is billed for the full month.",
    };
  }
  return {
    severity: "critical",
    statusLabel: "Overrun",
    description: wrap(
      what,
      target,
      `${mdKVA.toFixed(1)} kVA — ${ratio.toFixed(0)}% of sanctioned (overrun).`,
      "MD overrun recorded — DISCOM will bill the breach at penal rate.",
      "Initiate MD shedding sequence; raise revision of contract demand.",
    ),
    financialImpact: "Overrun billed at 2× normal demand rate on the peak slot.",
  };
};

// ---------- Synthetic snapshots for variant preview ----------
export interface VariantSnapshot {
  powerFactor: { value: number };
  frequency: { value: number; unit: string };
  activePower: { value: number; unit: string; change: number };
  apparentPower: { value: number; unit: string; change: number };
  reactivePower: { value: number; unit: string; change: number };
  maxDemand: { value: number; unit: string };
}

export interface VariantPowerQuality {
  vUnbalance: number;
  iUnbalance: number;
  powerOn: number;
  powerOff: number;
}

export const STABLE_SNAPSHOT: VariantSnapshot = {
  powerFactor: { value: 0.99 },
  frequency: { value: 50.0, unit: "Hz" },
  activePower: { value: 142, unit: "kW", change: 1.2 },
  apparentPower: { value: 145, unit: "kVA", change: 1.0 },
  reactivePower: { value: 32, unit: "kVAr", change: -0.8 },
  maxDemand: { value: 168, unit: "kVA" },
};

export const STABLE_POWER_QUALITY: VariantPowerQuality = {
  vUnbalance: 0.6,
  iUnbalance: 1.0,
  powerOn: 23.7,
  powerOff: 0.3,
};

export const UNSTABLE_SNAPSHOT: VariantSnapshot = {
  powerFactor: { value: 0.87 },
  frequency: { value: 49.4, unit: "Hz" },
  activePower: { value: 198, unit: "kW", change: 4.8 },
  apparentPower: { value: 232, unit: "kVA", change: 5.2 },
  reactivePower: { value: 121, unit: "kVAr", change: 6.4 },
  maxDemand: { value: 224, unit: "kVA" },
};

export const UNSTABLE_POWER_QUALITY: VariantPowerQuality = {
  vUnbalance: 6.2,
  iUnbalance: 5.8,
  powerOn: 19.7,
  powerOff: 4.3,
};
