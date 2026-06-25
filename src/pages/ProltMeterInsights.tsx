import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { format } from "date-fns";
import { toast } from "sonner";
import {
  ArrowLeft, Zap, Shield, Clock, HelpCircle, CheckCircle, Info,
  ChevronLeft, ChevronRight, Search, Calendar, TrendingUp, BarChart2,
  Activity, Gauge, Radio, TrendingDown, RefreshCw
} from "lucide-react";
import { ThemeToggle } from "@/components/ThemeToggle";
import ProfileMenu from "@/components/ProfileMenu";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer, Brush
} from "recharts";
import "./ProltMeterInsights.css";

// Dynamic snapshot data depending on preview mode (Live, Stable, Unstable)
const SNAPSHOTS = {
  live: {
    kpi: {
      activePower: "145.2",
      apparentPower: "152.4",
      reactivePower: "48.6",
      powerFactor: "0.95",
      frequency: "50.02",
      peakDemand: "182",
      peakDemandTime: "12:18"
    },
    powerQuality: {
      vUnbalance: 0.8,
      iUnbalance: 2.4,
      phaseStability: 91.7
    },
    phase: {
      voltage: { r: "219.4", y: "210.0", b: "203.8" },
      current: { r: "307.5", y: "312.4", b: "290.4" },
      powerFactor: { r: "0.94", y: "0.96", b: "0.95" }
    }
  },
  stable: {
    kpi: {
      activePower: "145.2",
      apparentPower: "145.0",
      reactivePower: "145.1",
      powerFactor: "0.99",
      frequency: "50.00",
      peakDemand: "120",
      peakDemandTime: "10:30 AM"
    },
    powerQuality: {
      vUnbalance: 0.5,
      iUnbalance: 1.0,
      phaseStability: 99.5
    },
    phase: {
      voltage: { r: "220.0", y: "220.2", b: "219.8" },
      current: { r: "200.0", y: "201.0", b: "200.5" },
      powerFactor: { r: "0.99", y: "0.99", b: "0.99" }
    }
  },
  unstable: {
    kpi: {
      activePower: "145.2",
      apparentPower: "210.5",
      reactivePower: "80.4",
      powerFactor: "0.78",
      frequency: "48.50",
      peakDemand: "245",
      peakDemandTime: "02:45 PM"
    },
    powerQuality: {
      vUnbalance: 4.8,
      iUnbalance: 6.2,
      phaseStability: 74.2
    },
    phase: {
      voltage: { r: "190.4", y: "245.0", b: "180.8" },
      current: { r: "390.5", y: "412.4", b: "190.4" },
      powerFactor: { r: "0.74", y: "0.82", b: "0.78" }
    }
  }
};

interface ParameterDefinition {
  title: string;
  unit: string;
  analogyTitle?: string;
  analogyText?: string;
  analogyImage?: string;
  whatIsIt: string;
  whyItMatters: string;
  stableRange: string;
  actionList: string[];
  trackGradient: string;
  labels: { min: string; mid?: string; max: string };
  calcPos: (val: number) => number;
}

interface MeterAlert {
  id: string;
  title: string;
  timestamp: string;
  severity: "critical" | "warning";
}

interface ProfileColumn {
  key: string;
  label: string;
}

interface ProfileConfig {
  title: string;
  downloadName: string;
  columns: ProfileColumn[];
  rows: Record<string, string>[];
}

const PARAM_GUIDES: Record<string, ParameterDefinition> = {
  activePower: {
    title: "Active Power",
    unit: "kW",
    whatIsIt: "Active Power (kW) is the actual working energy used by your equipment to perform useful work. Billing will be in case of low use less than 75%, you have to pay according to 75% and after that according to usage and penalty will be charged for over use.",
    whyItMatters: "Monitoring active power helps you track actual energy usage and identify inefficient equipment running unnecessarily.",
    stableRange: "Low: less than 10%. Underutilized: 10% to 75%. Optimal: 75-100%.",
    actionList: [
      "Review your APFC panel and install capacitor banks if needed.",
      "Review baseline power during non-working hours.",
      "Identify high-consuming machinery.",
      "Implement scheduled shutdowns for idle equipment."
    ],
    trackGradient: "linear-gradient(90deg, var(--warn) 0%, var(--good) 75%, var(--danger) 100%)",
    labels: { min: "Low (<10%)", mid: "Optimal (75-100%)", max: "Overload (>100%)" },
    calcPos: (val) => Math.min(100, Math.max(0, (val / 500) * 100))
  },
  apparentPower: {
    title: "Apparent Power",
    unit: "kVA",
    whatIsIt: "Apparent Power (kVA) is the total power supplied by the grid, combining both Active and Reactive power. Monthly bill is calculated based on this by DISCOM.",
    whyItMatters: "Your utility billing contract demand is based on Apparent Power. Exceeding your sanctioned kVA results in penalties.",
    stableRange: "Keep below your sanctioned contract demand.",
    actionList: [
      "Monitor kVA closely to avoid demand penalties.",
      "Improve power factor to reduce apparent power.",
      "Stagger heavy motor startups."
    ],
    trackGradient: "linear-gradient(90deg, var(--good) 0%, var(--warn) 75%, var(--danger) 100%)",
    labels: { min: "Low", mid: "Sanctioned", max: "Penalty" },
    calcPos: (val) => Math.min(100, Math.max(0, (val / 500) * 100))
  },
  reactivePower: {
    title: "Reactive Power",
    unit: "kVAr",
    whatIsIt: "Reactive Power (kVAr) is the non-working power required to build magnetic fields in motors and transformers. It should be minimum.",
    whyItMatters: "High reactive power indicates inefficiency and lowers your Power Factor, leading to higher apparent power (kVA) and potential utility penalties.",
    stableRange: "Keep as low as possible. Ideally near zero for 1.0 PF.",
    actionList: [
      "Install or check APFC capacitor banks.",
      "Turn off unloaded motors.",
      "Use high-efficiency motors."
    ],
    trackGradient: "linear-gradient(90deg, var(--good) 0%, var(--warn) 40%, var(--danger) 100%)",
    labels: { min: "Low", mid: "Warn", max: "High" },
    calcPos: (val) => Math.min(100, Math.max(0, (val / 200) * 100))
  },
  powerFactor: {
    title: "Power Factor (PF Lag)",
    unit: "",
    analogyTitle: "The Beer Mug Analogy (Active vs. Reactive Power)",
    analogyImage: "/assets/beer_mug.png",
    analogyText: "Like a beer mug, the liquid is Active Power (kW) doing real work. The foam is Reactive Power (kVAr) which is wasted energy. The whole mug is Apparent Power (kVA). Your goal is more liquid, less foam (Power Factor closer to 1.0)!",
    whatIsIt: "Power Factor (PF) is the ratio of active working power to apparent total power. It measures how effectively you use the supplied electricity.",
    whyItMatters: "A low PF (below 0.95) means your plant is pulling excessive current, causing heat loss. Grid utilities charge heavy reactive penalties for low PF, while maintaining an excellent PF (0.95 - 1.00) yields bill rebates.",
    stableRange: "Poor: below 0.90. Good: 0.90 to 0.95. Excellent: 0.95 to 1.00.",
    actionList: [
      "Review your APFC panel and install capacitor banks if needed.",
      "Check if Automatic Power Factor Correction (APFC) panels are switched ON.",
      "Audit APFC capacitor banks to replace degraded or aged capacitors.",
      "Identify highly inductive loads (unloaded motors, welder circuits) when PF drops."
    ],
    trackGradient: "linear-gradient(90deg, var(--danger) 0%, var(--warn) 60%, #8FE38F 80%, var(--good) 95%, #F7A928 100%)",
    labels: { min: "Poor (<0.90)", mid: "Marginal (0.92)", max: "Excellent (1.00)" },
    calcPos: (val) => {
      if (val < 0) return 98; // Overcompensated
      return Math.min(100, Math.max(0, ((val - 0.70) / 0.32) * 100));
    }
  },
  frequency: {
    title: "Frequency",
    unit: "Hz",
    whatIsIt: "Frequency is the speed at which alternating current (AC) cycles back and forth per second. The grid standard in India is 50 Hz.",
    whyItMatters: "Frequency deviations suggest major imbalances in grid supply and demand. Heavy deviations can alter motor speeds and damage precision gear.",
    stableRange: "Stable: 50 ± 3 Hz.",
    actionList: [
      "Report grid frequency fluctuations to DISCOM.",
      "Verify backup generator governor settings if frequency drifts under load.",
      "Check voltage stabilizers on sensitive microprocessor units."
    ],
    trackGradient: "linear-gradient(90deg, var(--danger) 0%, var(--warn) 20%, var(--good) 50%, var(--warn) 80%, var(--danger) 100%)",
    labels: { min: "Low (49.0Hz)", mid: "Stable (50.0Hz)", max: "High (51.0Hz)" },
    calcPos: (val) => Math.min(100, Math.max(0, ((val - 49) / 2) * 100))
  },
  peakDemand: {
    title: "Peak Demand (Max Demand)",
    unit: "kVA",
    whatIsIt: "Peak Demand represents the maximum electrical power drawn by your facility. Ideal range: 75-100% of sanctioned demand. Billing tolerance: ±10.",
    whyItMatters: "Exceeding your contract demand results in immediate DISCOM bill penalties. It also strains plant switchgear and transformer capacities.",
    stableRange: "Maintaining load between 75-100% of sanctioned demand is ideal.",
    actionList: [
      "Stagger start times of large motor loads to distribute startup surges.",
      "Use demand controller alarms to trip non-essential loads when approaching limit.",
      "Consult engineering to review upgrading contract demand if consistently exceeding limits."
    ],
    trackGradient: "linear-gradient(90deg, var(--good) 0%, var(--warn) 75%, var(--danger) 100%)",
    labels: { min: "Low", mid: "Sanctioned", max: "Excess" },
    calcPos: (val) => Math.min(100, Math.max(0, ((val - 50) / 200) * 100))
  },
  vUnbalance: {
    title: "Voltage Unbalance (V-UNBAL)",
    unit: "%",
    whatIsIt: "Voltage Unbalance calculates the difference in voltage pressure among the three active phases. Ideally, all phases should carry equal voltage.",
    whyItMatters: "Even small voltage imbalances generate substantial heating in motor windings, reducing motor operating lifespan and increasing electrical losses.",
    stableRange: "2.0%",
    actionList: [
      "Ensure plant single-phase loads are balanced equally across R, Y, and B lines.",
      "Inspect contacts on main breakers for high-resistance corroded contacts.",
      "Liaise with DISCOM if unbalance persists under low plant load."
    ],
    trackGradient: "linear-gradient(90deg, var(--good) 0%, var(--warn) 40%, var(--danger) 100%)",
    labels: { min: "Balanced (0%)", mid: "Warn (2.0%)", max: "Critical (6.0%)" },
    calcPos: (val) => Math.min(100, Math.max(0, (val / 6) * 100))
  },
  iUnbalance: {
    title: "Current Unbalance (I-UNBAL)",
    unit: "%",
    whatIsIt: "Current Unbalance measures the load imbalance (amperage current draw difference) across the three active electrical phases.",
    whyItMatters: "Unbalanced currents cause local heating in transformer lines, neutral line loading, and efficiency degradation in three-phase equipment.",
    stableRange: "Good: 1.5% or less. Warning: 1.5% to 5.0%. Critical: above 5.0%.",
    actionList: [
      "Redistribute single-phase equipment loads at the main distribution board.",
      "Check phase circuits for loose terminations or failed fuses.",
      "Audit motor running currents under full machine load."
    ],
    trackGradient: "linear-gradient(90deg, var(--good) 0%, var(--warn) 30%, var(--danger) 100%)",
    labels: { min: "Balanced (0%)", mid: "Warn (1.5%)", max: "Critical (6.0%)" },
    calcPos: (val) => Math.min(100, Math.max(0, (val / 6) * 100))
  },
  phaseStability: {
    title: "Phase Stability (Power Availability)",
    unit: "%",
    whatIsIt: "Phase Stability is the percentage of time that all three phases remain active and operational, measuring total power availability.",
    whyItMatters: "Low availability indicates unstable lines and frequent power trips. This disrupts plant operation, increases scrap rates, and forces diesel generator usage.",
    stableRange: "Good: 95.0% or higher. Warning: 85.0% to 95.0%. Critical: below 85.0%.",
    actionList: [
      "Analyze historical power trips to correlate with DISCOM supply maintenance.",
      "Ensure onsite backup power systems (diesel generators or UPS) are functional.",
      "Consult utility engineers if short micro-outages are frequent."
    ],
    trackGradient: "linear-gradient(90deg, var(--danger) 0%, var(--warn) 40%, var(--good) 100%)",
    labels: { min: "Unstable (50%)", mid: "Warn (85%)", max: "Stable (100%)" },
    calcPos: (val) => Math.min(100, Math.max(0, ((val - 50) / 50) * 100))
  }
};

const ACTIVE_ALERTS: MeterAlert[] = [
  { id: "alert-1", title: "Magnetic Interference", timestamp: "12-03-2026 08:14:20", severity: "critical" },
  { id: "alert-2", title: "PT Miss", timestamp: "12-03-2026 08:14:20", severity: "critical" },
  { id: "alert-3", title: "High Voltage", timestamp: "12-03-2026 08:14:20", severity: "warning" },
  { id: "alert-4", title: "Voltage Unbalance", timestamp: "12-03-2026 08:14:20", severity: "critical" },
  { id: "alert-5", title: "Current Reversal", timestamp: "12-03-2026 08:14:20", severity: "critical" },
  { id: "alert-6", title: "CT Open", timestamp: "12-03-2026 08:14:20", severity: "critical" },
  { id: "alert-7", title: "Current Unbalance", timestamp: "12-03-2026 08:14:20", severity: "critical" },
  { id: "alert-8", title: "Power Failure", timestamp: "12-03-2026 08:14:20", severity: "warning" },
  { id: "alert-9", title: "Neutral Disturbance", timestamp: "12-03-2026 08:14:20", severity: "critical" },
  { id: "alert-10", title: "Meter Cover Open", timestamp: "12-03-2026 08:14:20", severity: "critical" },
  { id: "alert-11", title: "Reverse Power", timestamp: "12-03-2026 08:14:20", severity: "warning" },
  { id: "alert-12", title: "Phase Sequence Error", timestamp: "12-03-2026 08:14:20", severity: "critical" }
];

const getVoltageStatus = (valStr: string): { status: string; bandClass: string } => {
  const val = parseFloat(valStr);
  const isLowClass = val < 80;

  if (isLowClass) {
    if (val < 45.6) return { status: "Critical Low", bandClass: "danger" };
    if (val > 50.4) return { status: "Higher Limit", bandClass: "danger" };
    return { status: "Normal range", bandClass: "" };
  } else {
    if (val < 137.75) return { status: "Critical Low", bandClass: "danger" };
    if (val > 152.25) return { status: "Higher Limit", bandClass: "danger" };
    return { status: "Normal range", bandClass: "" };
  }
};

const getDynamicVoltageGuide = (valStr: string, phaseName: string): ParameterDefinition => {
  const val = parseFloat(valStr);
  const isLowClass = val < 80;

  if (isLowClass) {
    return {
      title: `${phaseName} Average Voltage`,
      unit: "kV",
      whatIsIt: `${phaseName} measures the average voltage pressure between the phases. Currently operating in a lower voltage range (48 kV class).`,
      whyItMatters: "Electrical equipment needs stable voltage pressure. If voltage drops too low, motors work harder, overheat, and draw excess current. If it spikes too high, it can destroy sensitive electronic controls.",
      stableRange: "Target stable range: 48 kV ± 5% (between 45.6 kV and 50.4 kV).",
      actionList: [
        "Verify tap changer switch states on transformer terminals.",
        "Confirm load distribution matches phase capacity.",
        "Ensure line voltage is steady under startup current draw."
      ],
      trackGradient: "linear-gradient(90deg, var(--danger) 0%, var(--warn) 30%, var(--good) 50%, var(--warn) 70%, var(--danger) 100%)",
      labels: { min: "Low (30kV)", mid: "Target (48kV)", max: "High (70kV)" },
      calcPos: (v) => Math.min(100, Math.max(0, ((v - 30) / 40) * 100))
    };
  } else {
    return {
      title: `${phaseName} Average Voltage`,
      unit: "kV",
      whatIsIt: `${phaseName} measures the average voltage pressure between the phases. Currently operating in a standard high-voltage range (145 kV class).`,
      whyItMatters: "Electrical equipment needs stable voltage pressure to prevent motor overheating and electronic component damage.",
      stableRange: "Target stable range: 145 kV ± 5% (between 137.75 kV and 152.25 kV).",
      actionList: [
        "Check grid supply logs with DISCOM if voltages dip below 135 kV.",
        "Ensure transformer tap settings are configured correctly.",
        "Review heavy load start schedules if voltage drops occur."
      ],
      trackGradient: "linear-gradient(90deg, var(--danger) 0%, var(--warn) 30%, var(--good) 50%, var(--warn) 70%, var(--danger) 100%)",
      labels: { min: "Low (100kV)", mid: "Target (145kV)", max: "High (200kV)" },
      calcPos: (v) => Math.min(100, Math.max(0, ((v - 100) / 100) * 100))
    };
  }
};

const INITIAL_TABLE_DATA = [
  { time: "09:30", feeder: "PM_01", type: "Interval", currentR: "214 A", voltageRY: "219.4", pf: "0.95", kvah: "152.4", meaning: "Efficient power use; continue monitoring." },
  { time: "11:00", feeder: "PM_01", type: "Interval", currentR: "238 A", voltageRY: "221.0", pf: "0.94", kvah: "182.0", meaning: "Load increased; compare with production schedule." },
  { time: "17:30", feeder: "PM_01", type: "Peak", currentR: "307 A", voltageRY: "223.5", pf: "0.91", kvah: "214.5", meaning: "Cost-sensitive hour; review shiftable operations." },
  { time: "23:30", feeder: "PM_01", type: "Off peak", currentR: "144 A", voltageRY: "218.8", pf: "0.96", kvah: "91.2", meaning: "Lower cost period; good candidate for flexible loads." }
];

// Reference Stacked Bars and Peak demand values for Component 146
const MOCK_30_DAYS_DAILY = Array.from({ length: 30 }, (_, i) => {
  const day = i + 1;
  const isTarget = day === 18; // 18th April highlighted in screenshot
  return {
    day: `${day}th Apr`,
    dayNum: day,
    tod1: isTarget ? 753 : Math.round(500 + Math.random() * 300),
    tod2: isTarget ? 412 : Math.round(200 + Math.random() * 250),
    tod3: isTarget ? 901 : Math.round(600 + Math.random() * 350),
    tod4: isTarget ? 184 : Math.round(100 + Math.random() * 150),
    tod5: isTarget ? 120 : Math.round(50 + Math.random() * 100),
    tod6: isTarget ? 150 : Math.round(60 + Math.random() * 110),
    tod7: isTarget ? 80 : Math.round(40 + Math.random() * 70),
    tod8: isTarget ? 90 : Math.round(40 + Math.random() * 80),
    peak: isTarget ? 277 : Math.round(220 + Math.random() * 70),
    peakTime: isTarget
      ? "13:15"
      : [
        "06:30", // TOD-1 (Off Peak)
        "11:45", // TOD-2 (Normal)
        "14:30", // TOD-2 (Normal)
        "20:15", // TOD-3 (Peak)
        "01:00", // TOD-3 (Peak)
        "04:00"  // TOD-4 (Normal)
      ][i % 6]
  };
});

const TOD_METADATA: Record<number, { id: number; name: string; period: string; color: string }> = {
  1: { id: 1, name: "TOD-1", period: "Off Peak", color: "#378A00" },
  2: { id: 2, name: "TOD-2", period: "Normal", color: "#2E51FF" },
  3: { id: 3, name: "TOD-3", period: "Peak", color: "#FD9C00" },
  4: { id: 4, name: "TOD-4", period: "Normal", color: "#9FB0FF" },
  5: { id: 5, name: "TOD-5", period: "", color: "#8FE38F" },
  6: { id: 6, name: "TOD-6", period: "", color: "#C9F2C9" },
  7: { id: 7, name: "TOD-7", period: "", color: "#F76C6C" },
  8: { id: 8, name: "TOD-8", period: "", color: "#FCD0D0" }
};

const TOD_BARS_DATA = [
  { id: 1, value: 7850, percent: 27, height: "120px", color: "#378A00", time: "05:00-10:00", label: "Off Peak" },
  { id: 2, value: 12100, percent: 42, height: "185px", color: "#2E51FF", time: "10:00-19:00", label: "Normal" },
  { id: 3, value: 6240, percent: 22, height: "100px", color: "#FD9C00", time: "19:00-03:00", label: "Peak" },
  { id: 4, value: 2590, percent: 9, height: "70px", color: "#9FB0FF", time: "03:00-05:00", label: "Normal" }
];

const getTodInfoByTime = (timeStr: string) => {
  if (!timeStr) return TOD_METADATA[1];
  const [hourStr, minStr] = timeStr.split(":");
  const hour = parseInt(hourStr, 10);
  const minutes = hour * 60 + parseInt(minStr || "0", 10);

  // TOD-1 (Off Peak): 05:00-10:00 -> 300 to 600 minutes
  // TOD-2 (Normal): 10:00-19:00 -> 600 to 1140 minutes
  // TOD-3 (Peak): 19:00-03:00 -> 1140 to 1440 (19:00 to 24:00) and 0 to 180 (00:00 to 03:00) minutes
  // TOD-4 (Normal): 03:00-05:00 -> 180 to 300 minutes

  if (minutes >= 300 && minutes < 600) {
    return TOD_METADATA[1];
  } else if (minutes >= 600 && minutes < 1140) {
    return TOD_METADATA[2];
  } else if (minutes >= 1140 || minutes < 180) {
    return TOD_METADATA[3];
  } else {
    return TOD_METADATA[4];
  }
};

const renderTooltipRow = (id: number, valueStr: string) => {
  const meta = TOD_METADATA[id] || { id, name: `TOD-${id}`, period: "", color: "#ECF1F7" };
  const label = meta.period ? `${meta.name} (${meta.period}):` : `${meta.name}:`;
  return (
    <div className="tooltip-row" style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
      <span style={{ display: "flex", alignItems: "center", gap: "6px" }}>
        <span
          style={{
            display: "inline-block",
            width: "7px",
            height: "7px",
            borderRadius: "50%",
            backgroundColor: meta.color,
            flexShrink: 0
          }}
        />
        <span style={{ color: "#B2C3DF" }}>{label}</span>
      </span>
      <strong style={{ color: "#39FF14" }}>{valueStr}</strong>
    </div>
  );
};

// Last 12 months peak demand data (from Folder 1 screenshot)
const MOCK_12_MONTHS_PEAK = [
  { month: "May 25", value: 250, day: "10th May", time: "14:15" },
  { month: "Jun 25", value: 290, day: "12th Jun", time: "16:45" },
  { month: "Jul 25", value: 310, day: "20th Jul", time: "15:00" },
  { month: "Aug 25", value: 330, day: "14th Aug", time: "13:20" },
  { month: "Sep 25", value: 365, day: "09th Sep", time: "14:35" },
  { month: "Oct 25", value: 350, day: "22nd Oct", time: "12:10" },
  { month: "Nov 25", value: 368, day: "18th Nov", time: "15:15" },
  { month: "Dec 25", value: 340, day: "25th Dec", time: "11:55" },
  { month: "Jan 26", value: 320, day: "19th Jan", time: "14:00" },
  { month: "Feb 26", value: 345, day: "05th Feb", time: "13:30" },
  { month: "Mar 26", value: 330, day: "21st Mar", time: "16:10" },
  { month: "Apr 26", value: 356, day: "18th Apr", time: "13:15" } // Highlighted in screenshot
];

const MOCK_12_MONTHS_CONSUMPTION = [
  { month: "May 25", tod1: 500, tod2: 300, tod3: 600, tod4: 100 },
  { month: "Jun 25", tod1: 520, tod2: 310, tod3: 620, tod4: 110 },
  { month: "Jul 25", tod1: 550, tod2: 330, tod3: 650, tod4: 120 },
  { month: "Aug 25", tod1: 580, tod2: 350, tod3: 700, tod4: 130 },
  { month: "Sep 25", tod1: 600, tod2: 370, tod3: 750, tod4: 140 },
  { month: "Oct 25", tod1: 620, tod2: 380, tod3: 780, tod4: 150 },
  { month: "Nov 25", tod1: 650, tod2: 400, tod3: 800, tod4: 160 },
  { month: "Dec 25", tod1: 680, tod2: 410, tod3: 820, tod4: 170 },
  { month: "Jan 26", tod1: 700, tod2: 420, tod3: 850, tod4: 180 },
  { month: "Feb 26", tod1: 720, tod2: 430, tod3: 880, tod4: 190 },
  { month: "Mar 26", tod1: 740, tod2: 440, tod3: 890, tod4: 195 },
  { month: "Apr 26", tod1: 753, tod2: 412, tod3: 901, tod4: 184 } // Highlighted Month (April 2026)
];

const INSTANT_PROFILE_COLUMNS: ProfileColumn[] = [
  { key: "meterNumber", label: "Meter Number" },
  { key: "meterReadDatetime", label: "Meter Read Datetime" },
  { key: "serverTime", label: "Server Time" },
  { key: "timestamp", label: "Timestamp" },
  { key: "phaseVoltageR", label: "Phase Voltage R" },
  { key: "phaseVoltageY", label: "Phase Voltage Y" },
  { key: "phaseVoltageB", label: "Phase Voltage B" },
  { key: "phaseCurrentR", label: "Phase Current R" },
  { key: "phaseCurrentY", label: "Phase Current Y" },
  { key: "phaseCurrentB", label: "Phase Current B" },
  { key: "powerFactorR", label: "Power Factor R" },
  { key: "powerFactorY", label: "Power Factor Y" },
  { key: "powerFactorB", label: "Power Factor B" },
  { key: "averagePowerFactor", label: "Average Power Factor" },
  { key: "frequency", label: "Frequency" },
  { key: "activePower", label: "Active Power" },
  { key: "reactivePower", label: "Reactive Power" },
  { key: "apparentPower", label: "Apparent Power" },
  { key: "cumPowerOnDur", label: "Cum Power On Dur" },
  { key: "cumPowerOffDur", label: "Cum Power Off Dur" }
];

const LOAD_PROFILE_COLUMNS: ProfileColumn[] = [
  { key: "meterNumber", label: "Meter Number" },
  { key: "datetimeSlot", label: "Datetime Slot" },
  { key: "serverTime", label: "Server Time" },
  { key: "avgVoltR", label: "Avg Volt R" },
  { key: "avgVoltY", label: "Avg Volt Y" },
  { key: "avgVoltB", label: "Avg Volt B" },
  { key: "avgCurrR", label: "Avg Curr R" },
  { key: "avgCurrY", label: "Avg Curr Y" },
  { key: "avgCurrB", label: "Avg Curr B" },
  { key: "blockActiveEnergy", label: "Block Active Energy" },
  { key: "blockApparentEnergy", label: "Block Apparent Energy" },
  { key: "avgFreq", label: "Avg Freq" }
];

const BILLING_PROFILE_COLUMNS: ProfileColumn[] = [
  { key: "meterNumber", label: "Meter Number" },
  { key: "b2Datetime", label: "B2 Datetime" },
  { key: "serverTime", label: "Server Time" },
  { key: "cumActiveEnergy", label: "Cum Active Energy" },
  { key: "cumApparentEnergy", label: "Cum Apparent Energy" },
  { key: "activePowerMd", label: "Active Power Md" },
  { key: "apparentPowerMd", label: "Apparent Power Md" }
];

const MIDNIGHT_PROFILE_COLUMNS: ProfileColumn[] = [
  { key: "meterNumber", label: "Meter Number" },
  { key: "d6SnapDatetime", label: "D6 snap Datetime" },
  { key: "serverTime", label: "Server Time" },
  { key: "cumActiveEnergy", label: "Cum Active Energy" },
  { key: "cumApparentEnergy", label: "Cum Apparent Energy" }
];

const MOCK_INSTANT_PROFILE_ROWS = Array.from({ length: 100 }, (_, i) => {
  const index = i + 1;
  const minute = `${10 + (i % 50)}`.padStart(2, "0");
  const second = `${20 + (i % 30)}`.padStart(2, "0");
  return {
    meterNumber: "MTR001",
    meterReadDatetime: `16-03-2026 01:${minute}:${second}`,
    serverTime: `16-03-2026 01:${minute}:${second}`,
    timestamp: `${1770000000 + i}`,
    phaseVoltageR: `${(229.1 + (i % 4) * 0.2).toFixed(2)}`,
    phaseVoltageY: `${(230.4 + (i % 5) * 0.2).toFixed(2)}`,
    phaseVoltageB: `${(228.7 + (i % 3) * 0.25).toFixed(2)}`,
    phaseCurrentR: `${(21.2 + (i % 6) * 0.31).toFixed(3)}`,
    phaseCurrentY: `${(20.8 + (i % 5) * 0.28).toFixed(3)}`,
    phaseCurrentB: `${(19.9 + (i % 4) * 0.35).toFixed(3)}`,
    powerFactorR: `${(0.97 - (i % 3) * 0.01).toFixed(3)}`,
    powerFactorY: `${(0.98 - (i % 4) * 0.01).toFixed(3)}`,
    powerFactorB: `${(0.96 - (i % 2) * 0.01).toFixed(3)}`,
    averagePowerFactor: `${(0.97 - (i % 3) * 0.005).toFixed(3)}`,
    frequency: `${(49.94 + (i % 4) * 0.01).toFixed(2)}`,
    activePower: `${(100.2 + (i % 7) * 0.55).toFixed(2)}`,
    reactivePower: `${(25.1 + (i % 6) * 0.34).toFixed(2)}`,
    apparentPower: `${(103.6 + (i % 5) * 0.42).toFixed(2)}`,
    cumPowerOnDur: `${2400 + i}`,
    cumPowerOffDur: `${120 + (i % 12)}`
  };
});

const MOCK_LOAD_PROFILE_ROWS = Array.from({ length: 100 }, (_, i) => {
  const slotHour = `${i % 24}`.padStart(2, "0");
  return {
    meterNumber: "MTR001",
    datetimeSlot: `16-03-2026 ${slotHour}:00 - ${slotHour}:15`,
    serverTime: `16-03-2026 ${slotHour}:16:00`,
    avgVoltR: `${(228.9 + (i % 6) * 0.3).toFixed(2)}`,
    avgVoltY: `${(229.8 + (i % 5) * 0.25).toFixed(2)}`,
    avgVoltB: `${(228.1 + (i % 4) * 0.28).toFixed(2)}`,
    avgCurrR: `${(18.2 + (i % 8) * 0.45).toFixed(3)}`,
    avgCurrY: `${(17.8 + (i % 7) * 0.42).toFixed(3)}`,
    avgCurrB: `${(17.1 + (i % 6) * 0.38).toFixed(3)}`,
    blockActiveEnergy: `${(42.3 + (i % 9) * 1.25).toFixed(2)}`,
    blockApparentEnergy: `${(44.1 + (i % 9) * 1.33).toFixed(2)}`,
    avgFreq: `${(49.95 + (i % 3) * 0.01).toFixed(2)}`
  };
});

const MOCK_BILLING_PROFILE_ROWS = Array.from({ length: 100 }, (_, i) => ({
  meterNumber: "MTR001",
  b2Datetime: `${`${(i % 28) + 1}`.padStart(2, "0")}-03-2026 00:00:00`,
  serverTime: `${`${(i % 28) + 1}`.padStart(2, "0")}-03-2026 00:05:00`,
  cumActiveEnergy: `${(15420.5 + i * 7.4).toFixed(2)}`,
  cumApparentEnergy: `${(16102.8 + i * 7.9).toFixed(2)}`,
  activePowerMd: `${(182.4 + (i % 8) * 1.8).toFixed(2)}`,
  apparentPowerMd: `${(190.2 + (i % 8) * 1.9).toFixed(2)}`
}));

const MOCK_MIDNIGHT_PROFILE_ROWS = Array.from({ length: 100 }, (_, i) => ({
  meterNumber: "MTR001",
  d6SnapDatetime: `${`${(i % 28) + 1}`.padStart(2, "0")}-03-2026 00:00:00`,
  serverTime: `${`${(i % 28) + 1}`.padStart(2, "0")}-03-2026 00:02:00`,
  cumActiveEnergy: `${(15380.3 + i * 6.8).toFixed(2)}`,
  cumApparentEnergy: `${(16041.4 + i * 7.1).toFixed(2)}`
}));

const PROFILE_CONFIGS: Record<string, ProfileConfig> = {
  "Instant Data": {
    title: "Instant Profile Data",
    downloadName: "MTR001_InstantProfileData.csv",
    columns: INSTANT_PROFILE_COLUMNS,
    rows: MOCK_INSTANT_PROFILE_ROWS
  },
  Load: {
    title: "Load Profile Data",
    downloadName: "MTR001_LoadProfileData.csv",
    columns: LOAD_PROFILE_COLUMNS,
    rows: MOCK_LOAD_PROFILE_ROWS
  },
  Billing: {
    title: "Billing Profile Data",
    downloadName: "MTR001_BillingProfileData.csv",
    columns: BILLING_PROFILE_COLUMNS,
    rows: MOCK_BILLING_PROFILE_ROWS
  },
  Midnight: {
    title: "Midnight Profile Data",
    downloadName: "MTR001_MidnightProfileData.csv",
    columns: MIDNIGHT_PROFILE_COLUMNS,
    rows: MOCK_MIDNIGHT_PROFILE_ROWS
  }
};

const GRAPH_X_LABELS = [
  "16/03 00:00", "16/03 10:16", "16/03 20:49", "17/03 08:25", "17/03 17:17",
  "18/03 02:42", "18/03 13:10", "18/03 21:41", "19/03 07:23", "19/03 17:10",
  "20/03 03:41", "20/03 13:31", "21/03 00:12", "21/03 10:05", "21/03 21:48",
  "22/03 08:09", "22/03 18:07", "23/03 04:48", "23/03 23:43"
];

const PARAM_CHIPS_DEFINITIONS = [
  { key: "r_current_v", label: "R Current [V]" },
  { key: "y_current_v", label: "Y Current [V]" },
  { key: "b_current_v", label: "B Current [V]" },
  { key: "r_voltage_a", label: "R Voltage [A]" },
  { key: "y_voltage_a", label: "Y Voltage [A]" },
  { key: "b_voltage_a", label: "B Voltage [A]" },
  { key: "active_power_kw", label: "Active Power [kW]" },
  { key: "reactive_power_kvar_1", label: "Reactive Power [kVAr]" },
  { key: "reactive_power_kvar_2", label: "Reactive Power [kVAr]" },
  { key: "apparent_power_kva", label: "Apparent Power [kVA]" },
  { key: "average_power_factor", label: "Average Power Factor" },
  { key: "r_phase_power_factor", label: "R Phase Power Factor" },
  { key: "reactive_power_kvar_3", label: "Reactive Power {kVAr}" },
  { key: "y_phase_power_factor", label: "Y Phase Power Factor" },
  { key: "b_phase_power_factor", label: "B Phase Power Factor" },
  { key: "frequency_hz", label: "Frequency (Hz)" }
];

const getLegendLabel = (key: string): string => {
  const map: Record<string, string> = {
    r_current_v: "R Voltage (V)",
    y_current_v: "Y Voltage (V)",
    b_current_v: "B Voltage (V)",
    r_voltage_a: "R Current (A)",
    y_voltage_a: "Y Current (A)",
    b_voltage_a: "B Current (A)",
    active_power_kw: "Active Power (kW)",
    reactive_power_kvar_1: "Reactive Power (kVAr)",
    reactive_power_kvar_2: "Reactive Power (kVAr)",
    reactive_power_kvar_3: "Reactive Power (kVAr)",
    apparent_power_kva: "Apparent Power (kVA)",
    average_power_factor: "Average Power Factor",
    r_phase_power_factor: "R Phase Power Factor",
    y_phase_power_factor: "Y Phase Power Factor",
    b_phase_power_factor: "B Phase Power Factor",
    frequency_hz: "Frequency (Hz)"
  };
  return map[key] || key;
};

const generateWaveform = (paramKey: string) => {
  let seed1 = 0;
  let seed2 = 1.0;
  let seed3 = 0;
  for (let i = 0; i < paramKey.length; i++) {
    const charCode = paramKey.charCodeAt(i);
    seed1 += charCode;
    seed2 *= (charCode / 100);
    seed3 += charCode * i;
  }

  const offset1 = (seed1 % 10) / 10 * Math.PI;
  const freq1 = 0.08 + (seed3 % 5) * 0.02;
  const offset2 = (seed3 % 8) / 8 * Math.PI;
  const freq2 = 0.4 + (seed1 % 4) * 0.1;
  const freq3 = 1.5 + (seed3 % 6) * 0.25;

  const points = [];
  for (let j = 0; j < 150; j++) {
    const x = 45 + j * (820 / 149);
    // Base wave between 1.0 and 11.0
    let rawVal = 6.5 + 2.5 * Math.sin(j * freq1 + offset1) + 1.8 * Math.cos(j * freq2 + offset2) + 0.8 * Math.sin(j * freq3);
    // Clamp to [0.2, 11.8]
    rawVal = Math.min(11.8, Math.max(0.2, rawVal));

    // Scale value to Y coordinate: Y = 20 + ((12 - rawVal) / 12) * 180
    const y = 20 + ((12 - rawVal) / 12) * 180;
    points.push({ x, y, value: rawVal });
  }
  return points;
};

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

const ProltMeterInsights = () => {
  const navigate = useNavigate();

  // Interactive state variables
  const [tooltipPreviewMode, setTooltipPreviewMode] = useState<"live" | "stable" | "unstable">("live");
  const [lastUpdated, setLastUpdated] = useState(new Date());
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Selected parameter guides modal state
  const [selectedGuideParam, setSelectedGuideParam] = useState<string | null>(null);
  const [isAlertsModalOpen, setIsAlertsModalOpen] = useState(false);

  // Read preview snapshot data
  const currentSnapshot = SNAPSHOTS[tooltipPreviewMode];
  const visibleAlerts = ACTIVE_ALERTS.slice(0, 3);

  const [consumptionPeakTab, setConsumptionPeakTab] = useState<"consumption" | "peak">("consumption");
  const [todBandsOption, setTodBandsOption] = useState<4 | 6 | 8>(4);
  const [hoveredDailyBar, setHoveredDailyBar] = useState<number | null>(null);
  const [dailyChartMonth, setDailyChartMonth] = useState("Apr 2026");

  // Trend Chart States
  const [trendDay, setTrendDay] = useState<"Today" | "Yesterday">("Today");
  const [trendMetric, setTrendMetric] = useState<"V" | "I(A)" | "Power" | "Energy">("V");

  // MOCK DATA for Trend Graph
  const MOCK_TREND_DATA = [
    { time: "00:00", r: 10, y: 240, b: 10 },
    { time: "01:00", r: 8, y: 230, b: 10 },
    { time: "02:00", r: 15, y: 245, b: 10 },
    { time: "03:00", r: 12, y: 230, b: -5 },
    { time: "04:00", r: 18, y: 238, b: 0 },
    { time: "05:00", r: 25, y: 240, b: -5 },
    { time: "06:00", r: 40, y: 220, b: 25 },
    { time: "07:00", r: 100, y: 195, b: 35 },
    { time: "08:00", r: 40, y: -20, b: 85 },
    { time: "09:00", r: 80, y: 120, b: 40 },
    { time: "10:00", r: -5, y: -50, b: 15 },
    { time: "11:00", r: -5, y: -90, b: 35 },
    { time: "12:00", r: -20, y: -70, b: 30 }
  ];


  // 12 Months widget hover states
  const [hoveredMonthBar, setHoveredMonthBar] = useState<number | null>(null);
  const [hoveredMonthlyBar, setHoveredMonthlyBar] = useState<number | null>(null);
  const [hoveredTodBar, setHoveredTodBar] = useState<number | null>(null);

  // Component 143 states (Profile filters & custom pickers)
  const [profileType, setProfileType] = useState("Instant Data");
  const [fromDateTime, setFromDateTime] = useState("17-03-2026 | 12:30 PM");
  const [toDateTime, setToDateTime] = useState("24-03-2026 | 05:30 PM");
  const [isApplied, setIsApplied] = useState(false);
  const [isFromPickerOpen, setIsFromPickerOpen] = useState(false);
  const [isToPickerOpen, setIsToPickerOpen] = useState(false);

  // Custom picker inner values
  const [fromPickerDay, setFromPickerDay] = useState(17);
  const [fromPickerMonth, setFromPickerMonth] = useState(2);
  const [fromPickerYear, setFromPickerYear] = useState(2026);
  const [fromPickerTime, setFromPickerTime] = useState("12:30 PM");

  const [toPickerDay, setToPickerDay] = useState(24);
  const [toPickerMonth, setToPickerMonth] = useState(2);
  const [toPickerYear, setToPickerYear] = useState(2026);
  const [toPickerTime, setToPickerTime] = useState("05:30 PM");

  const getDaysInMonth = (year: number, month: number) => new Date(year, month + 1, 0).getDate();

  const handlePrevFromMonth = () => {
    if (fromPickerMonth === 0) { setFromPickerMonth(11); setFromPickerYear(y => y - 1); }
    else setFromPickerMonth(m => m - 1);
  };
  const handleNextFromMonth = () => {
    if (fromPickerMonth === 11) { setFromPickerMonth(0); setFromPickerYear(y => y + 1); }
    else setFromPickerMonth(m => m + 1);
  };
  const handlePrevToMonth = () => {
    if (toPickerMonth === 0) { setToPickerMonth(11); setToPickerYear(y => y - 1); }
    else setToPickerMonth(m => m - 1);
  };
  const handleNextToMonth = () => {
    if (toPickerMonth === 11) { setToPickerMonth(0); setToPickerYear(y => y + 1); }
    else setToPickerMonth(m => m + 1);
  };

  // Table rows limit and paging
  const [rowsLimit, setRowsLimit] = useState(10);
  const [tableSearch, setTableSearch] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [showTimeSeriesGraph, setShowTimeSeriesGraph] = useState(true);

  // Parameter chips selector for time series graph (Max 3)
  const [selectedParams, setSelectedParams] = useState<string[]>(["r_voltage_a", "y_voltage_a", "b_voltage_a"]);
  const currentProfileConfig = PROFILE_CONFIGS[profileType] ?? PROFILE_CONFIGS["Instant Data"];

  // Refresh trigger (Get Latest Data)
  const handleGetLatestData = () => {
    setIsRefreshing(true);
    setTimeout(() => {
      setLastUpdated(new Date());
      setIsRefreshing(false);
      toast.success("Meter data retrieved successfully!");
    }, 1200);
  };

  // CSV table export
  const handleCSVDownload = () => {
    const headers = currentProfileConfig.columns.map((column) => column.label);
    const rows = filteredGridData.map((row) =>
      currentProfileConfig.columns.map((column) => row[column.key] ?? "")
    );
    const csvContent = "data:text/csv;charset=utf-8,"
      + [headers.join(","), ...rows.map(e => e.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", currentProfileConfig.downloadName);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success("CSV file downloaded successfully!");
  };

  // Copy-to-clipboard functionality for KPI insights chips
  const handleCopyText = (title: string, text: string) => {
    navigator.clipboard.writeText(`${title}: ${text}`);
    toast.success(`Copied "${title}" to clipboard`);
  };

  // Filter and paginate profile data grid
  const filteredGridData = currentProfileConfig.rows.filter(row => {
    const query = tableSearch.toLowerCase();
    if (!query) return true;
    return currentProfileConfig.columns.some((column) =>
      String(row[column.key] ?? "").toLowerCase().includes(query)
    );
  });

  const paginatedGridData = filteredGridData.slice(
    (currentPage - 1) * rowsLimit,
    currentPage * rowsLimit
  );

  const totalPages = Math.ceil(filteredGridData.length / rowsLimit) || 1;

  useEffect(() => {
    setCurrentPage(1);
  }, [profileType, tableSearch, rowsLimit]);

  // Custom date range selectors apply trigger
  const handleApplyRange = () => {
    const fMonth = fromPickerMonth < 9 ? "0" + (fromPickerMonth + 1) : fromPickerMonth + 1;
    const fDay = fromPickerDay < 10 ? "0" + fromPickerDay : fromPickerDay;
    setFromDateTime(`${fDay}-${fMonth}-${fromPickerYear} | ${fromPickerTime}`);

    const tMonth = toPickerMonth < 9 ? "0" + (toPickerMonth + 1) : toPickerMonth + 1;
    const tDay = toPickerDay < 10 ? "0" + toPickerDay : toPickerDay;
    setToDateTime(`${tDay}-${tMonth}-${toPickerYear} | ${toPickerTime}`);

    setIsApplied(true);
    setIsFromPickerOpen(false);
    setIsToPickerOpen(false);
    toast.success("Date range filters applied!");
  };

  // Multiselect parameters handler (max 3 selection)
  const handleToggleParameter = (param: string) => {
    if (selectedParams.includes(param)) {
      setSelectedParams(selectedParams.filter(p => p !== param));
    } else {
      if (selectedParams.length >= 3) {
        toast.warning("You can select a maximum of 3 parameters for comparison.");
      } else {
        setSelectedParams([...selectedParams, param]);
      }
    }
  };

  // Semicircular arc gauge renderer (matches Component 146 & Frame 427319721)
  const renderSemicircularGauge = (label: string, valStr: string, type: string) => {
    let status = "GOOD";
    let activeSegment = 3; // 1: left, 2: middle, 3: right
    let angle = 28; // 28deg (right), 90deg (middle), 152deg (left)

    const val = parseFloat(valStr);

    if (type === "vUnbalance") {
      if (tooltipPreviewMode === "live" || tooltipPreviewMode === "unstable") {
        status = "DANGER";
        activeSegment = 1;
        angle = 152;
      } else {
        status = "GOOD";
        activeSegment = 3;
        angle = 28;
      }
    } else if (type === "iUnbalance") {
      if (tooltipPreviewMode === "live") {
        status = "WARNING";
        activeSegment = 2;
        angle = 90;
      } else if (tooltipPreviewMode === "unstable") {
        status = "DANGER";
        activeSegment = 1;
        angle = 152;
      } else {
        status = "GOOD";
        activeSegment = 3;
        angle = 28;
      }
    } else if (type === "phaseStability") {
      if (tooltipPreviewMode === "unstable") {
        status = "DANGER";
        activeSegment = 1;
        angle = 152;
      } else {
        status = "GOOD";
        activeSegment = 3;
        angle = 28;
      }
    }

    const rad = angle * Math.PI / 180;
    const cx = 80;
    const cy = 85;
    const r = 65;
    const cxDot = cx + r * Math.cos(rad);
    const cyDot = cy - r * Math.sin(rad);
    const leftPath = "M 15 85 A 65 65 0 0 1 34.04 39.04";
    const midPath = "M 52.53 26.09 A 65 65 0 0 1 107.47 26.09";
    const rightPath = "M 125.96 39.04 A 65 65 0 0 1 145 85";

    const badgeClass = status === "DANGER" ? "danger" : (status === "WARNING" ? "warn" : "good");
    const activeColor = activeSegment === 1 ? "var(--danger)" : (activeSegment === 2 ? "var(--warn)" : "var(--good)");

    let captionText = label;
    if (type === "vUnbalance") {
      captionText = "V-UNBAL";
    } else if (type === "iUnbalance") {
      captionText = "I-UNBAL";
    } else if (type === "phaseStability") {
      captionText = "PWR AVAIL";
    }

    return (
      <article className="quality-card" onClick={() => setSelectedGuideParam(type)}>
        <div className="gauge-container">
          <svg className="semicircle-svg" width="160" height="95" viewBox="0 0 160 95">
            <path d={leftPath} fill="none" stroke={activeSegment === 1 ? "var(--danger)" : "#ECF1F7"} strokeWidth={activeSegment === 1 ? "14" : "8"} strokeLinecap="round" />
            <path d={midPath} fill="none" stroke={activeSegment === 2 ? "var(--warn)" : "#ECF1F7"} strokeWidth={activeSegment === 2 ? "14" : "8"} strokeLinecap="round" />
            <path d={rightPath} fill="none" stroke={activeSegment === 3 ? "var(--good)" : "#ECF1F7"} strokeWidth={activeSegment === 3 ? "14" : "8"} strokeLinecap="round" />
            <path d="M 28.1 82.3 A 52 52 0 0 1 131.9 82.3" fill="none" stroke="#D8E4EE" strokeWidth="1.5" strokeDasharray="1.5,3.5" />
            <circle cx={cxDot} cy={cyDot} r={6} fill="#fff" stroke={activeColor} strokeWidth="3" style={{ filter: "drop-shadow(0px 2px 4px rgba(0, 19, 86, 0.12))" }} />
          </svg>
          <div className="gauge-text-overlay">
            <strong className="gauge-value">{valStr}%</strong>
            <div className="gauge-caption">{captionText}</div>
          </div>
        </div>
        <div className="badge-wrap">
          <span className={`risk-tag ${badgeClass}`}>
            {status}
          </span>
        </div>
      </article>
    );
  };

  return (
    <div className="prolt-insights-page">
      <div className="app">
        {/* Scoped Topbar matching prototype design */}
        <header className="topbar">
          <div className="flex items-center gap-2">
            <button
              onClick={() => navigate("/consumer-home")}
              className="action-blue flex items-center justify-center p-1 w-7 h-7 min-h-0"
              style={{ background: "transparent", color: "var(--navy)" }}
              title="Go back to Home"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div className="brand">
              <span className="brand-mark"></span>Prolt
            </div>
          </div>
          <div className="breadcrumb">Meter MIS / Live Meter / 33 kV / Feeder PM-01</div>
          <div className="flex items-center gap-3">
            <button className="action-blue flex items-center gap-2" onClick={handleGetLatestData} disabled={isRefreshing}>
              <RefreshCw className={`w-4 h-4 ${isRefreshing ? "animate-spin" : ""}`} />
              {isRefreshing ? "Activating..." : "Get Latest Data"}
            </button>
            <ThemeToggle />
            <ProfileMenu />
          </div>
        </header>

        {/* Variant selector styled in prototype segment class */}
        <div className="flex items-center justify-end gap-2 my-2 pr-2">
          <span className="text-[11px] text-muted-foreground font-semibold">Variant:</span>
          <div className="segmented">
            <button className={tooltipPreviewMode === "live" ? "active" : ""} onClick={() => setTooltipPreviewMode("live")}>Live</button>
            <button className={tooltipPreviewMode === "stable" ? "active" : ""} onClick={() => setTooltipPreviewMode("stable")}>All Stable</button>
            <button className={tooltipPreviewMode === "unstable" ? "active" : ""} onClick={() => setTooltipPreviewMode("unstable")}>All Unstable</button>
          </div>
        </div>

        {/* Dashboard 2-column layout */}
        <main className="layout">
          <section className="main">
            <section className="card section-card" style={{ marginBottom: "12px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
                <h2 className="section-title" style={{ fontSize: "14px" }}>Real-Time Parameter Dashboard</h2>
                <span className="update" style={{ fontSize: "12px", color: "var(--muted)", fontFamily: "var(--mono)" }}>Updated {format(lastUpdated, "dd MMM yyyy, HH:mm:ss")} IST</span>
              </div>

              {/* KPI grid with 6 cards */}
              <div className="kpi-grid">
                <article className="kpi" onClick={() => setSelectedGuideParam("apparentPower")} style={{ paddingBottom: "12px" }}>
                  <div className="kpi-title flex justify-between w-full">
                    <span className="flex items-center text-[10px] font-bold text-muted-foreground tracking-wider uppercase"><Gauge className="w-3.5 h-3.5 mr-1.5" /> APPARENT POWER</span>
                    <button className="info" onClick={(e) => { e.stopPropagation(); setSelectedGuideParam("apparentPower"); }}>i</button>
                  </div>
                  <div className="kpi-value">{currentSnapshot.kpi.apparentPower} <small>kVA</small></div>
                </article>
                <article className="kpi" onClick={() => setSelectedGuideParam("activePower")} style={{ paddingBottom: "12px" }}>
                  <div className="kpi-title flex justify-between w-full">
                    <span className="flex items-center text-[10px] font-bold text-muted-foreground tracking-wider uppercase"><Activity className="w-3.5 h-3.5 mr-1.5" /> ACTIVE POWER</span>
                    <button className="info" onClick={(e) => { e.stopPropagation(); setSelectedGuideParam("activePower"); }}>i</button>
                  </div>
                  <div className="kpi-value">{currentSnapshot.kpi.activePower} <small>kW</small></div>
                </article>
                <article className="kpi" onClick={() => setSelectedGuideParam("reactivePower")} style={{ paddingBottom: "12px" }}>
                  <div className="kpi-title flex justify-between w-full">
                    <span className="flex items-center text-[10px] font-bold text-muted-foreground tracking-wider uppercase"><Activity className="w-3.5 h-3.5 mr-1.5" /> REACTIVE POWER</span>
                    <button className="info" onClick={(e) => { e.stopPropagation(); setSelectedGuideParam("reactivePower"); }}>i</button>
                  </div>
                  <div className="kpi-value">{currentSnapshot.kpi.reactivePower} <small>kVAr</small></div>
                </article>
                <article className="kpi" onClick={() => setSelectedGuideParam("powerFactor")}>
                  <div className="kpi-title flex justify-between w-full">
                    <span className="flex items-center text-[10px] font-bold text-muted-foreground tracking-wider uppercase"><Radio className="w-3.5 h-3.5 mr-1.5" /> AVG. POWER FACTOR</span>
                    <button className="info" onClick={(e) => { e.stopPropagation(); setSelectedGuideParam("powerFactor"); }}>i</button>
                  </div>
                  <div className="kpi-value">{currentSnapshot.kpi.powerFactor}</div>
                  <div className={`kpi-band ${tooltipPreviewMode === "unstable" ? "danger" : "good"}`}>
                    {tooltipPreviewMode === "unstable" ? "Inefficient" : "Good"}
                  </div>
                </article>
                <article className="kpi" onClick={() => setSelectedGuideParam("peakDemand")}>
                  <div className="kpi-title flex justify-between w-full">
                    <span className="flex items-center text-[10px] font-bold text-muted-foreground tracking-wider uppercase"><Gauge className="w-3.5 h-3.5 mr-1.5" /> MAX DEMAND</span>
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] text-muted-foreground font-medium bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded">@ {currentSnapshot.kpi.peakDemandTime}</span>
                      <button className="info" onClick={(e) => { e.stopPropagation(); setSelectedGuideParam("peakDemand"); }}>i</button>
                    </div>
                  </div>
                  <div className="kpi-value">{currentSnapshot.kpi.peakDemand} <small>kVA</small></div>
                  <div className={`kpi-band ${tooltipPreviewMode === "stable" ? "good" : "danger"}`}>
                    {tooltipPreviewMode === "stable" ? "NORMAL" : "HIGH"}
                  </div>
                </article>
                <article className="kpi" onClick={() => setSelectedGuideParam("frequency")}>
                  <div className="kpi-title flex justify-between w-full">
                    <span className="flex items-center text-[10px] font-bold text-muted-foreground tracking-wider uppercase"><Radio className="w-3.5 h-3.5 mr-1.5" /> FREQUENCY</span>
                    <button className="info" onClick={(e) => { e.stopPropagation(); setSelectedGuideParam("frequency"); }}>i</button>
                  </div>
                  <div className="kpi-value">{currentSnapshot.kpi.frequency} <small>Hz</small></div>
                  <div className={`kpi-band ${tooltipPreviewMode === "unstable" ? "danger" : "good"}`}>
                    {tooltipPreviewMode === "unstable" ? "DISTURBED" : "STABLE"}
                  </div>
                </article>
              </div>

              {/* Mini Summaries */}
              <div className="summary-grid">
                <div className="mini-summary" style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", paddingBottom: "12px" }}>
                  <h4 style={{ marginBottom: "12px" }}>Phase voltage</h4>
                  <div style={{ display: "flex", justifyContent: "space-between" }}>
                    <div style={{ textAlign: "center" }}>
                      <div style={{ fontSize: "10px", color: "var(--muted)", marginBottom: "4px", fontWeight: 700 }}><span className="phase-dot red" style={{ display: "inline-block", marginRight: "4px" }}></span>Phase R</div>
                      <strong style={{ fontSize: "14px", color: "var(--navy)", fontFamily: "var(--mono)" }}>{currentSnapshot.phase.voltage.r}</strong>
                    </div>
                    <div style={{ textAlign: "center" }}>
                      <div style={{ fontSize: "10px", color: "var(--muted)", marginBottom: "4px", fontWeight: 700 }}><span className="phase-dot orange" style={{ display: "inline-block", marginRight: "4px" }}></span>Phase Y</div>
                      <strong style={{ fontSize: "14px", color: "var(--navy)", fontFamily: "var(--mono)" }}>{currentSnapshot.phase.voltage.y}</strong>
                    </div>
                    <div style={{ textAlign: "center" }}>
                      <div style={{ fontSize: "10px", color: "var(--muted)", marginBottom: "4px", fontWeight: 700 }}><span className="phase-dot" style={{ display: "inline-block", marginRight: "4px" }}></span>Phase B</div>
                      <strong style={{ fontSize: "14px", color: "var(--navy)", fontFamily: "var(--mono)" }}>{currentSnapshot.phase.voltage.b}</strong>
                    </div>
                  </div>
                </div>
                <div className="mini-summary" style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", paddingBottom: "12px" }}>
                  <h4 style={{ marginBottom: "12px" }}>Phase current</h4>
                  <div style={{ display: "flex", justifyContent: "space-between" }}>
                    <div style={{ textAlign: "center" }}>
                      <div style={{ fontSize: "10px", color: "var(--muted)", marginBottom: "4px", fontWeight: 700 }}><span className="phase-dot red" style={{ display: "inline-block", marginRight: "4px" }}></span>Phase R</div>
                      <strong style={{ fontSize: "14px", color: "var(--navy)", fontFamily: "var(--mono)" }}>{currentSnapshot.phase.current.r}</strong>
                    </div>
                    <div style={{ textAlign: "center" }}>
                      <div style={{ fontSize: "10px", color: "var(--muted)", marginBottom: "4px", fontWeight: 700 }}><span className="phase-dot orange" style={{ display: "inline-block", marginRight: "4px" }}></span>Phase Y</div>
                      <strong style={{ fontSize: "14px", color: "var(--navy)", fontFamily: "var(--mono)" }}>{currentSnapshot.phase.current.y}</strong>
                    </div>
                    <div style={{ textAlign: "center" }}>
                      <div style={{ fontSize: "10px", color: "var(--muted)", marginBottom: "4px", fontWeight: 700 }}><span className="phase-dot" style={{ display: "inline-block", marginRight: "4px" }}></span>Phase B</div>
                      <strong style={{ fontSize: "14px", color: "var(--navy)", fontFamily: "var(--mono)" }}>{currentSnapshot.phase.current.b}</strong>
                    </div>
                  </div>
                </div>
                <div className="mini-summary" style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", paddingBottom: "12px" }}>
                  <h4 style={{ marginBottom: "12px" }}>Power factor</h4>
                  <div style={{ display: "flex", justifyContent: "space-between" }}>
                    <div style={{ textAlign: "center" }}>
                      <div style={{ fontSize: "10px", color: "var(--muted)", marginBottom: "4px", fontWeight: 700 }}><span className="phase-dot red" style={{ display: "inline-block", marginRight: "4px" }}></span>Phase R</div>
                      <strong style={{ fontSize: "14px", color: "var(--navy)", fontFamily: "var(--mono)" }}>{currentSnapshot.phase.powerFactor.r}</strong>
                    </div>
                    <div style={{ textAlign: "center" }}>
                      <div style={{ fontSize: "10px", color: "var(--muted)", marginBottom: "4px", fontWeight: 700 }}><span className="phase-dot orange" style={{ display: "inline-block", marginRight: "4px" }}></span>Phase Y</div>
                      <strong style={{ fontSize: "14px", color: "var(--navy)", fontFamily: "var(--mono)" }}>{currentSnapshot.phase.powerFactor.y}</strong>
                    </div>
                    <div style={{ textAlign: "center" }}>
                      <div style={{ fontSize: "10px", color: "var(--muted)", marginBottom: "4px", fontWeight: 700 }}><span className="phase-dot" style={{ display: "inline-block", marginRight: "4px" }}></span>Phase B</div>
                      <strong style={{ fontSize: "14px", color: "var(--navy)", fontFamily: "var(--mono)" }}>{currentSnapshot.phase.powerFactor.b}</strong>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* Power Consumption Trend Graph */}
            <section className="card section-card" style={{ marginBottom: "20px" }}>
              <div className="section-head" style={{ marginBottom: "20px", display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                <div>
                  <h2 className="section-title">
                    <TrendingUp className="w-5 h-5 text-blue-500 inline mr-2" />
                    Power Consumption Trend
                  </h2>
                  <p className="text-muted-foreground text-xs mt-1">Energy and phase measurements across 15-minute integration periods</p>
                </div>
                <div className="flex items-center gap-4">
                  <div className="segmented">
                    <button className={trendDay === "Today" ? "active" : ""} onClick={() => setTrendDay("Today")}>Today</button>
                    <button className={trendDay === "Yesterday" ? "active" : ""} onClick={() => setTrendDay("Yesterday")}>Yesterday</button>
                  </div>
                  <div className="segmented">
                    <button className={trendMetric === "V" ? "active" : ""} onClick={() => setTrendMetric("V")}>V</button>
                    <button className={trendMetric === "I(A)" ? "active" : ""} onClick={() => setTrendMetric("I(A)")}>I(A)</button>
                    <button className={trendMetric === "Power" ? "active" : ""} onClick={() => setTrendMetric("Power")}>Power</button>
                    <button className={trendMetric === "Energy" ? "active" : ""} onClick={() => setTrendMetric("Energy")}>Energy</button>
                  </div>
                </div>
              </div>

              <div style={{ width: "100%", height: "350px", position: "relative" }}>
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={MOCK_TREND_DATA} margin={{ top: 10, right: 0, left: -20, bottom: 20 }}>
                    <defs>
                      <linearGradient id="colorR" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#ef4444" stopOpacity={0.3} />
                        <stop offset="95%" stopColor="#ef4444" stopOpacity={0} />
                      </linearGradient>
                      <linearGradient id="colorY" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.3} />
                        <stop offset="95%" stopColor="#f59e0b" stopOpacity={0} />
                      </linearGradient>
                      <linearGradient id="colorB" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3} />
                        <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                    <XAxis dataKey="time" axisLine={{ stroke: '#94a3b8' }} tickLine={false} tick={{ fontSize: 11, fill: '#64748b' }} dy={10} ticks={['00:00', '03:00', '06:00', '09:00', '12:00']} />
                    <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#64748b' }} ticks={[-100, -50, 0, 50, 100, 150, 200]} domain={[-100, 200]} />
                    <RechartsTooltip />
                    <Area type="monotone" dataKey="y" stroke="#f59e0b" strokeWidth={2} fillOpacity={1} fill="url(#colorY)" activeDot={{ r: 6 }} />
                    <Area type="monotone" dataKey="r" stroke="#ef4444" strokeWidth={2} fillOpacity={1} fill="url(#colorR)" activeDot={{ r: 6 }} />
                    <Area type="monotone" dataKey="b" stroke="#3b82f6" strokeWidth={2} fillOpacity={1} fill="url(#colorB)" activeDot={{ r: 6 }} />
                  </AreaChart>
                </ResponsiveContainer>

                {/* Custom Live Marker at 12:00 */}
                <div style={{ position: "absolute", top: "15px", right: "10px", display: "flex", alignItems: "center", gap: "4px", color: "#ef4444", fontSize: "11px", fontWeight: 700, backgroundColor: "rgba(255, 255, 255, 0.9)", border: "1px solid rgba(239, 68, 68, 0.3)", padding: "2px 6px", borderRadius: "4px", boxShadow: "0 2px 4px rgba(0,0,0,0.05)" }}>
                  <span className="animate-pulse" style={{ display: "inline-block", width: "6px", height: "6px", backgroundColor: "#ef4444", borderRadius: "50%" }}></span> ((o)) 12:00
                </div>

                {/* Vertical Dashed Line at End */}
                <div style={{ position: "absolute", top: "10px", right: "0", bottom: "40px", borderRight: "1px dashed #ef4444" }}></div>

                {/* Custom Legend */}
                <div style={{ position: "absolute", bottom: "-10px", left: "0", right: "0", display: "flex", justifyContent: "center", gap: "24px", fontSize: "12px", color: "#64748b" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                    <div style={{ width: "8px", height: "8px", borderRadius: "50%", backgroundColor: "#ef4444" }}></div> Phase R
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                    <div style={{ width: "8px", height: "8px", borderRadius: "50%", backgroundColor: "#f59e0b" }}></div> Phase Y
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                    <div style={{ width: "8px", height: "8px", borderRadius: "50%", backgroundColor: "#3b82f6" }}></div> Phase B
                  </div>
                </div>
              </div>
            </section>

            {/* Power Quality Section Semicircular Gauges (Moved here below summaries) */}
            <section className="card section-card">
              <div className="section-head" style={{ marginBottom: "20px" }}>
                <h2 className="section-title">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-blue-500" style={{ display: "inline-block", verticalAlign: "middle" }}>
                    <rect x="2" y="7" width="20" height="12" rx="2" ry="2" />
                    <line x1="6" y1="7" x2="6" y2="5" />
                    <line x1="18" y1="7" x2="18" y2="5" />
                    <line x1="5" y1="13" x2="9" y2="13" />
                    <line x1="7" y1="11" x2="7" y2="15" />
                    <line x1="15" y1="13" x2="19" y2="13" />
                  </svg>
                  <span style={{ marginLeft: "8px", verticalAlign: "middle" }}>Power Quality</span>
                </h2>
              </div>
              <div className="power-quality">
                {renderSemicircularGauge("Voltage unbalance", String(currentSnapshot.powerQuality.vUnbalance), "vUnbalance")}
                {renderSemicircularGauge("Current unbalance", String(currentSnapshot.powerQuality.iUnbalance), "iUnbalance")}
                {renderSemicircularGauge("Phase stability", String(currentSnapshot.powerQuality.phaseStability), "phaseStability")}
              </div>
            </section>

            {/* Consumption Grid (2-column layout) */}
            <div className="consumption-grid">
              {/* Left Column */}
              <div className="consumption-grid-col">
                {/* TOD Consumption (KVAh) Widget */}
                <section className="card section-card">
                  <div className="section-head">
                    <div className="section-title">TOD Consumption (KVAh)</div>
                    <span className="text-muted-foreground text-xs font-semibold bg-[#F1F5F9] px-2 py-0.5 rounded">MTD: 1-22 Jan 2026</span>
                  </div>

                  <div className="tod-chart-viewport" style={{ height: "250px", display: "flex", justifyContent: "space-around", alignItems: "flex-end", padding: "30px 20px 20px", position: "relative" }}>
                    {TOD_BARS_DATA.map((bar, idx) => {
                      const isLeft = idx >= 2;
                      return (
                        <div
                          key={bar.id}
                          className="tod-bar-column"
                          onMouseEnter={() => setHoveredTodBar(idx)}
                          onMouseLeave={() => setHoveredTodBar(null)}
                          style={{
                            position: "relative",
                            opacity: hoveredTodBar === null || hoveredTodBar === idx ? 1 : 0.4,
                            transition: "opacity 0.2s"
                          }}
                        >
                          <div className="tod-bar-track" style={{ height: bar.height, background: bar.color }}></div>
                          <span className="tod-axis-time">{bar.time}</span>
                          <strong className="tod-axis-label" style={{ display: "block", textAlign: "center", lineHeight: "1.3", marginTop: "4px" }}>
                            TOD-{bar.id}<br />({bar.label})
                          </strong>
                          {hoveredTodBar === idx && (
                            <div
                              style={{
                                position: "absolute",
                                top: "50%",
                                transform: "translateY(-50%)",
                                background: "#000000",
                                color: "#ffffff",
                                padding: "10px 12px",
                                borderRadius: "8px",
                                boxShadow: "0 10px 24px rgba(0, 0, 0, 0.3)",
                                zIndex: 200,
                                width: "180px",
                                textAlign: "left",
                                pointerEvents: "none",
                                fontFamily: "var(--hanken)",
                                fontSize: "12px",
                                animation: "fadeIn 0.15s ease-out",
                                left: isLeft ? "auto" : "calc(100% + 12px)",
                                right: isLeft ? "calc(100% + 12px)" : "auto"
                              }}
                            >
                              <div
                                style={{
                                  position: "absolute",
                                  top: "50%",
                                  transform: "translateY(-50%)",
                                  width: 0,
                                  height: 0,
                                  borderStyle: "solid",
                                  borderWidth: "6px",
                                  borderColor: isLeft
                                    ? "transparent transparent transparent #000000"
                                    : "transparent #000000 transparent transparent",
                                  left: isLeft ? "auto" : "-12px",
                                  right: isLeft ? "-12px" : "auto"
                                }}
                              />
                              <div style={{ color: "#8C8C8C", fontSize: "11px", fontWeight: 600, marginBottom: "4px" }}>
                                Consumption
                              </div>
                              <div style={{ height: "1px", backgroundColor: "rgba(255,255,255,0.15)", margin: "6px 0" }}></div>
                              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontFamily: "var(--mono)", fontWeight: 700 }}>
                                <span style={{ color: "#39FF14" }}>
                                  {bar.value.toLocaleString()} kVAh
                                </span>
                                <span style={{ color: "#39FF14" }}>
                                  ({bar.percent}%)
                                </span>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </section>

                {/* Monthly Consumption (KVAh) Widget */}
                <section className="card section-card" style={{ position: "relative" }}>
                  <div className="section-head">
                    <div className="section-title">
                      <Calendar className="w-4 h-4 text-blue-500 inline mr-1" /> Monthly Consumption (KVAh)
                    </div>
                    <span className="text-muted-foreground text-xs font-semibold">Last 12 months</span>
                  </div>

                  {/* Tooltip rendered outside scrollable viewport */}
                  {hoveredMonthlyBar !== null && (() => {
                    const mData = MOCK_12_MONTHS_CONSUMPTION[hoveredMonthlyBar];
                    const leftPercent = 4.2 + (hoveredMonthlyBar / 11) * 91.6;
                    const totalC = mData.tod1 + mData.tod2 + mData.tod3 + mData.tod4;
                    const p1 = Math.round((mData.tod1 / totalC) * 100);
                    const p2 = Math.round((mData.tod2 / totalC) * 100);
                    const p3 = Math.round((mData.tod3 / totalC) * 100);
                    const p4 = 100 - (p1 + p2 + p3);

                    const isLeftHalf = hoveredMonthlyBar < 6;
                    const transformStyle = isLeftHalf ? "translateX(56px)" : "translateX(calc(-100% - 56px))";
                    const tooltipClass = isLeftHalf ? "chart-tooltip-bubble tooltip-right" : "chart-tooltip-bubble tooltip-left";

                    return (
                      <div
                        className={tooltipClass}
                        style={{
                          left: `${leftPercent}%`,
                          top: "60px",
                          bottom: "auto",
                          transform: transformStyle
                        }}
                      >
                        <div className="tooltip-day-header">{mData.month === "Apr 26" ? "April, 2026" : mData.month}</div>
                        <div className="tooltip-divider"></div>
                        <div className="tooltip-body-list">
                          {renderTooltipRow(1, `${mData.tod1} kVAh (${p1}%)`)}
                          {renderTooltipRow(2, `${mData.tod2} kVAh (${p2}%)`)}
                          {renderTooltipRow(3, `${mData.tod3} kVAh (${p3}%)`)}
                          {renderTooltipRow(4, `${mData.tod4} kVAh (${p4}%)`)}
                          <div className="tooltip-divider"></div>
                          <div className="tooltip-row total"><span>Consumption:</span><strong>{totalC.toLocaleString()} kVAh (100%)</strong></div>
                        </div>
                      </div>
                    );
                  })()}

                  <div className="months-chart-viewport">
                    <div className="months-chart-grid">
                      {MOCK_12_MONTHS_CONSUMPTION.map((mData, idx) => {
                        const isHovered = hoveredMonthlyBar === idx;
                        const scale = 2500;
                        const h1 = (mData.tod1 / scale) * 100;
                        const h2 = (mData.tod2 / scale) * 100;
                        const h3 = (mData.tod3 / scale) * 100;
                        const h4 = (mData.tod4 / scale) * 100;
                        const totalH = h1 + h2 + h3 + h4;
                        const heightStyle = `${totalH}%`;

                        return (
                          <div
                            key={idx}
                            className={`month-column ${isHovered ? "hovered" : ""}`}
                            onMouseEnter={() => setHoveredMonthlyBar(idx)}
                            onMouseLeave={() => setHoveredMonthlyBar(null)}
                            style={{ opacity: hoveredMonthlyBar === null || hoveredMonthlyBar === idx ? 1 : 0.4, transition: "opacity 0.2s" }}
                          >
                            <div className="month-bar-track" style={{ height: heightStyle }}>
                              <div className="stacked-bar-fill" style={{ height: "100%" }}>
                                <div className="bar-segment seg-tod1" style={{ height: `${(h1 / totalH) * 100}%` }}></div>
                                <div className="bar-segment seg-tod2" style={{ height: `${(h2 / totalH) * 100}%` }}></div>
                                <div className="bar-segment seg-tod3" style={{ height: `${(h3 / totalH) * 100}%` }}></div>
                                <div className="bar-segment seg-tod4" style={{ height: `${(h4 / totalH) * 100}%` }}></div>
                              </div>
                            </div>
                            <span className="month-axis-label">{mData.month}</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div className="chart-footer-kpis">
                    <div className="footer-kpi-block">
                      <span className="label">This Month</span>
                      <strong className="value">12,145 <small>kVAh</small></strong>
                    </div>
                    <div className="footer-kpi-block">
                      <span className="label">Avg/Month</span>
                      <strong className="value">13,089 <small>kVAh</small></strong>
                    </div>
                    <div className="footer-kpi-block">
                      <span className="label">YTD Total</span>
                      <strong className="value">1,45,958 <small>kVAh</small></strong>
                    </div>
                  </div>
                </section>
              </div>

              {/* Right Column */}
              <div className="consumption-grid-col">
                {/* Component 146 - Power Daily Consumption / Daily Peak stacked bar chart */}
                <section className="card section-card" style={{ position: "relative" }}>
                  <div className="section-head">
                    <div className="flex items-center gap-2">
                      <div className="segmented">
                        <button
                          className={consumptionPeakTab === "consumption" ? "active" : ""}
                          onClick={() => setConsumptionPeakTab("consumption")}
                        >
                          Daily Consumption
                        </button>
                        <button
                          className={consumptionPeakTab === "peak" ? "active" : ""}
                          onClick={() => setConsumptionPeakTab("peak")}
                        >
                          Daily Peak
                        </button>
                      </div>

                    </div>
                    <div className="flex items-center gap-2">
                      <button className="nav-arrow" onClick={() => toast.info("Viewing previous period")}><ChevronLeft className="w-3.5 h-3.5" /></button>
                      <span className="month-nav-label">{dailyChartMonth}</span>
                      <button className="nav-arrow" onClick={() => toast.info("Viewing next period")}><ChevronRight className="w-3.5 h-3.5" /></button>
                    </div>
                  </div>

                  {/* Tooltip rendered outside scrollable viewport to prevent overflow clipping */}
                  {hoveredDailyBar !== null && (() => {
                    const dayData = MOCK_30_DAYS_DAILY[hoveredDailyBar];
                    const leftPercent = 3.5 + (hoveredDailyBar / 29) * 93;

                    const isLeftHalf = hoveredDailyBar < 15;
                    const transformStyle = isLeftHalf ? "translateX(56px)" : "translateX(calc(-100% - 56px))";
                    const tooltipClass = isLeftHalf ? "chart-tooltip-bubble tooltip-right" : "chart-tooltip-bubble tooltip-left";

                    return (
                      <div
                        className={tooltipClass}
                        style={{
                          left: `${leftPercent}%`,
                          top: "60px",
                          bottom: "auto",
                          transform: transformStyle
                        }}
                      >
                        <div className="tooltip-day-header">{dayData.dayNum}th April</div>
                        <div className="tooltip-divider"></div>
                        {consumptionPeakTab === "consumption" ? (
                          <div className="tooltip-body-list">
                            {renderTooltipRow(1, `${dayData.tod1} kVAh`)}
                            {renderTooltipRow(2, `${dayData.tod2} kVAh`)}
                            {renderTooltipRow(3, `${dayData.tod3} kVAh`)}
                            {renderTooltipRow(4, `${dayData.tod4} kVAh`)}
                            {todBandsOption >= 6 && (
                              <>
                                {renderTooltipRow(5, `${dayData.tod5} kVAh`)}
                                {renderTooltipRow(6, `${dayData.tod6} kVAh`)}
                              </>
                            )}
                            {todBandsOption === 8 && (
                              <>
                                {renderTooltipRow(7, `${dayData.tod7} kVAh`)}
                                {renderTooltipRow(8, `${dayData.tod8} kVAh`)}
                              </>
                            )}
                            <div className="tooltip-divider"></div>
                            <div className="tooltip-row total"><span>Consumption:</span><strong>{dayData.tod1 + dayData.tod2 + dayData.tod3 + dayData.tod4 + (dayData.tod5 || 0) + (dayData.tod6 || 0) + (dayData.tod7 || 0) + (dayData.tod8 || 0)} kVAh</strong></div>
                          </div>
                        ) : (() => {
                          const todInfo = getTodInfoByTime(dayData.peakTime);
                          return (
                            <div className="tooltip-body-list">
                              <div className="tooltip-row"><span>Peak Demand:</span><strong>{dayData.peak} kVA</strong></div>
                              <div className="tooltip-row"><span>Peak Time:</span><strong>{dayData.peakTime}</strong></div>
                              <div className="tooltip-row" style={{ display: "flex", justifyContent: "flex-start", alignItems: "center", gap: "6px", marginTop: "4px" }}>
                                <span
                                  style={{
                                    display: "inline-block",
                                    width: "8px",
                                    height: "8px",
                                    borderRadius: "50%",
                                    backgroundColor: todInfo.color,
                                    flexShrink: 0
                                  }}
                                />
                                <span style={{ color: "#FFF", fontWeight: 700, fontSize: "10px" }}>
                                  {todInfo.name} ({todInfo.period})
                                </span>
                              </div>
                            </div>
                          );
                        })()}
                      </div>
                    );
                  })()}

                  {/* Bar Chart Container */}
                  <div className="bar-chart-viewport">
                    <div className="bar-chart-grid">
                      {MOCK_30_DAYS_DAILY.map((dayData, idx) => {
                        const isHovered = hoveredDailyBar === idx;
                        let heightStyle = "0%";
                        let barContent = null;

                        if (consumptionPeakTab === "consumption") {
                          const scale = 3000;
                          const h1 = (dayData.tod1 / scale) * 100;
                          const h2 = (dayData.tod2 / scale) * 100;
                          const h3 = (dayData.tod3 / scale) * 100;
                          const h4 = (dayData.tod4 / scale) * 100;
                          const h5 = todBandsOption >= 6 ? (dayData.tod5 / scale) * 100 : 0;
                          const h6 = todBandsOption >= 6 ? (dayData.tod6 / scale) * 100 : 0;
                          const h7 = todBandsOption === 8 ? (dayData.tod7 / scale) * 100 : 0;
                          const h8 = todBandsOption === 8 ? (dayData.tod8 / scale) * 100 : 0;

                          const totalH = h1 + h2 + h3 + h4 + h5 + h6 + h7 + h8;
                          heightStyle = `${totalH}%`;

                          barContent = (
                            <div className="stacked-bar-fill" style={{ height: "100%" }}>
                              <div className="bar-segment seg-tod1" style={{ height: `${(h1 / totalH) * 100}%` }}></div>
                              <div className="bar-segment seg-tod2" style={{ height: `${(h2 / totalH) * 100}%` }}></div>
                              <div className="bar-segment seg-tod3" style={{ height: `${(h3 / totalH) * 100}%` }}></div>
                              <div className="bar-segment seg-tod4" style={{ height: `${(h4 / totalH) * 100}%` }}></div>
                              {todBandsOption >= 6 && <div className="bar-segment seg-tod5" style={{ height: `${(h5 / totalH) * 100}%` }}></div>}
                              {todBandsOption >= 6 && <div className="bar-segment seg-tod6" style={{ height: `${(h6 / totalH) * 100}%` }}></div>}
                              {todBandsOption === 8 && <div className="bar-segment seg-tod7" style={{ height: `${(h7 / totalH) * 100}%` }}></div>}
                              {todBandsOption === 8 && <div className="bar-segment seg-tod8" style={{ height: `${(h8 / totalH) * 100}%` }}></div>}
                            </div>
                          );
                        } else {
                          const peakH = (dayData.peak / 350) * 100;
                          heightStyle = `${peakH}%`;
                          barContent = <div className="solid-bar-fill"></div>;
                        }

                        return (
                          <div
                            key={idx}
                            className={`bar-column ${isHovered ? "hovered" : ""}`}
                            onMouseEnter={() => setHoveredDailyBar(idx)}
                            onMouseLeave={() => setHoveredDailyBar(null)}
                            style={{ opacity: hoveredDailyBar === null || hoveredDailyBar === idx ? 1 : 0.4, transition: "opacity 0.2s" }}
                          >
                            <div className="bar-track" style={{ height: heightStyle }}>
                              {barContent}
                            </div>
                            <div className="bar-axis-label">{dayData.dayNum === 1 || dayData.dayNum === 15 || dayData.dayNum === 30 ? dayData.dayNum : ""}</div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* KPI Details Below Chart */}
                  <div className="chart-footer-kpis">
                    {consumptionPeakTab === "consumption" ? (
                      <>
                        <div className="footer-kpi-block">
                          <span className="label">Today</span>
                          <strong className="value">2,145 <small>kVAh</small></strong>
                        </div>
                        <div className="footer-kpi-block">
                          <span className="label">Avg/Day</span>
                          <strong className="value">2,089 <small>kVAh</small></strong>
                        </div>
                        <div className="footer-kpi-block">
                          <span className="label">MTD Total</span>
                          <strong className="value">45,958 <small>kVAh</small></strong>
                        </div>
                      </>
                    ) : (
                      <>
                        <div className="footer-kpi-block">
                          <span className="label">Min Peak</span>
                          <strong className="value">256 <small>kVA</small></strong>
                        </div>
                        <div className="footer-kpi-block">
                          <span className="label">Avg Peak</span>
                          <strong className="value">273.3 <small>kVA</small></strong>
                        </div>
                        <div className="footer-kpi-block">
                          <span className="label">Max Peak</span>
                          <strong className="value">295.2 <small>kVA</small></strong>
                        </div>
                      </>
                    )}
                  </div>
                </section>

                {/* Peak Demand (KVA) Last 12 Months Widget */}
                <section className="card section-card" style={{ position: "relative" }}>
                  <div className="section-head">
                    <div className="section-title">
                      <TrendingUp className="w-4 h-4 text-blue-500 inline mr-1" /> Peak Demand (KVA)
                    </div>
                    <span className="text-muted-foreground text-xs font-semibold">Last 12 months</span>
                  </div>

                  {/* Tooltip rendered outside scrollable viewport */}
                  {hoveredMonthBar !== null && (() => {
                    const m = MOCK_12_MONTHS_PEAK[hoveredMonthBar];
                    const leftPercent = 4.2 + (hoveredMonthBar / 11) * 91.6;

                    const isLeftHalf = hoveredMonthBar < 6;
                    const transformStyle = isLeftHalf ? "translateX(56px)" : "translateX(calc(-100% - 56px))";
                    const tooltipClass = isLeftHalf ? "chart-tooltip-bubble months-bubble tooltip-right" : "chart-tooltip-bubble months-bubble tooltip-left";

                    return (
                      <div
                        className={tooltipClass}
                        style={{
                          left: `${leftPercent}%`,
                          top: "60px",
                          bottom: "auto",
                          transform: transformStyle
                        }}
                      >
                        <div className="tooltip-day-header">{m.month}</div>
                        <div className="tooltip-divider"></div>
                        <div className="tooltip-body-list">
                          <div className="tooltip-row"><span>Peak Demand:</span><strong>{m.value} kVA</strong></div>
                          <div className="tooltip-row"><span>Day:</span><strong>{m.day}</strong></div>
                          <div className="tooltip-row"><span>Time:</span><strong>{m.time}</strong></div>
                        </div>
                      </div>
                    );
                  })()}

                  <div className="months-chart-viewport">
                    <div className="months-chart-grid">
                      {MOCK_12_MONTHS_PEAK.map((m, idx) => {
                        const isHovered = hoveredMonthBar === idx;
                        const height = `${(m.value / 400) * 100}%`;
                        return (
                          <div
                            key={idx}
                            className="month-column"
                            onMouseEnter={() => setHoveredMonthBar(idx)}
                            onMouseLeave={() => setHoveredMonthBar(null)}
                            style={{ opacity: hoveredMonthBar === null || hoveredMonthBar === idx ? 1 : 0.4, transition: "opacity 0.2s" }}
                          >
                            <div className="month-bar-track" style={{ height }}>
                              <div className="month-bar-fill"></div>
                            </div>
                            <span className="month-axis-label">{m.month}</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div className="chart-footer-kpis">
                    <div className="footer-kpi-block">
                      <span className="label">Max Peak</span>
                      <strong className="value">378 <small>kVA</small></strong>
                    </div>
                    <div className="footer-kpi-block">
                      <span className="label">Avg Peak</span>
                      <strong className="value">327 <small>kVA</small></strong>
                    </div>
                    <div className="footer-kpi-block">
                      <span className="label">Latest Peak</span>
                      <strong className="value">305 <small>kVA</small></strong>
                    </div>
                  </div>
                </section>
              </div>
            </div>

            {/* Component 143 - Advanced Meter Profile Data and Date Picker selectors */}
            <section className="card section-card">
              <div className="section-head-filters">
                <div className="filters-grid">
                  <div className="filter-item">
                    <label className="filter-label">Profile</label>
                    <select
                      value={profileType}
                      onChange={(e) => setProfileType(e.target.value)}
                      className="profile-select-control"
                    >
                      <option>Instant Data</option>
                      <option>Load</option>
                      <option>Billing</option>
                      <option>Midnight</option>
                    </select>
                  </div>

                  {/* From Picker */}
                  <div className="filter-item" style={{ position: "relative" }}>
                    <label className="filter-label">From</label>
                    <button
                      onClick={() => { setIsFromPickerOpen(!isFromPickerOpen); setIsToPickerOpen(false); }}
                      className="datetime-picker-trigger"
                    >
                      <Calendar className="w-3.5 h-3.5 text-muted-foreground mr-1.5" />
                      {fromDateTime}
                    </button>

                    {isFromPickerOpen && (
                      <div className="custom-calendar-popover">
                        <div className="calendar-header">
                          <button className="nav-arrow" onClick={handlePrevFromMonth}>&lt;</button>
                          <div style={{ display: "flex", gap: "4px" }}>
                            <Select value={String(fromPickerMonth)} onValueChange={(v) => setFromPickerMonth(Number(v))}>
                              <SelectTrigger className="w-[100px] h-6 text-xs bg-white border-line">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent side="top" className="max-h-[130px]">
                                {MONTHS.map((m, i) => <SelectItem key={i} value={String(i)} className="text-xs">{m}</SelectItem>)}
                              </SelectContent>
                            </Select>
                            <Select value={String(fromPickerYear)} onValueChange={(v) => setFromPickerYear(Number(v))}>
                              <SelectTrigger className="w-[75px] h-6 text-xs bg-white border-line">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent side="top" className="max-h-[130px]">
                                {Array.from({ length: 21 }, (_, i) => 2020 + i).map(y => <SelectItem key={y} value={String(y)} className="text-xs">{y}</SelectItem>)}
                              </SelectContent>
                            </Select>
                          </div>
                          <button className="nav-arrow" onClick={handleNextFromMonth}>&gt;</button>
                        </div>
                        <div className="calendar-weekdays">
                          <span>Su</span><span>Mo</span><span>Tu</span><span>We</span><span>Th</span><span>Fr</span><span>Sa</span>
                        </div>
                        <div className="calendar-days">
                          {Array.from({ length: getDaysInMonth(fromPickerYear, fromPickerMonth) }, (_, i) => {
                            const d = i + 1;
                            const isSelected = d === fromPickerDay;
                            return (
                              <button
                                key={d}
                                className={`calendar-day ${isSelected ? 'selected' : ''}`}
                                onClick={() => setFromPickerDay(d)}
                              >
                                {d}
                              </button>
                            );
                          })}
                        </div>
                        <div className="time-select-wrap">
                          <label>Start Time</label>
                          <select
                            value={fromPickerTime}
                            onChange={(e) => setFromPickerTime(e.target.value)}
                            className="time-select-control"
                          >
                            <option>10:00 AM</option>
                            <option>11:00 AM</option>
                            <option>12:30 PM</option>
                            <option>01:30 PM</option>
                            <option>05:30 PM</option>
                          </select>
                        </div>
                        <button className="calendar-apply-btn" onClick={handleApplyRange}>Apply</button>
                      </div>
                    )}
                  </div>

                  {/* To Picker */}
                  <div className="filter-item" style={{ position: "relative" }}>
                    <label className="filter-label">To</label>
                    <button
                      onClick={() => { setIsToPickerOpen(!isToPickerOpen); setIsFromPickerOpen(false); }}
                      className="datetime-picker-trigger"
                    >
                      <Calendar className="w-3.5 h-3.5 text-muted-foreground mr-1.5" />
                      {toDateTime}
                    </button>

                    {isToPickerOpen && (
                      <div className="custom-calendar-popover">
                        <div className="calendar-header">
                          <button className="nav-arrow" onClick={handlePrevToMonth}>&lt;</button>
                          <div style={{ display: "flex", gap: "4px" }}>
                            <Select value={String(toPickerMonth)} onValueChange={(v) => setToPickerMonth(Number(v))}>
                              <SelectTrigger className="w-[100px] h-6 text-xs bg-white border-line">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent side="top" className="max-h-[130px]">
                                {MONTHS.map((m, i) => <SelectItem key={i} value={String(i)} className="text-xs">{m}</SelectItem>)}
                              </SelectContent>
                            </Select>
                            <Select value={String(toPickerYear)} onValueChange={(v) => setToPickerYear(Number(v))}>
                              <SelectTrigger className="w-[75px] h-6 text-xs bg-white border-line">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent side="top" className="max-h-[130px]">
                                {Array.from({ length: 21 }, (_, i) => 2020 + i).map(y => <SelectItem key={y} value={String(y)} className="text-xs">{y}</SelectItem>)}
                              </SelectContent>
                            </Select>
                          </div>
                          <button className="nav-arrow" onClick={handleNextToMonth}>&gt;</button>
                        </div>
                        <div className="calendar-weekdays">
                          <span>Su</span><span>Mo</span><span>Tu</span><span>We</span><span>Th</span><span>Fr</span><span>Sa</span>
                        </div>
                        <div className="calendar-days">
                          {Array.from({ length: getDaysInMonth(toPickerYear, toPickerMonth) }, (_, i) => {
                            const d = i + 1;
                            const isSelected = d === toPickerDay;
                            return (
                              <button
                                key={d}
                                className={`calendar-day ${isSelected ? 'selected' : ''}`}
                                onClick={() => setToPickerDay(d)}
                              >
                                {d}
                              </button>
                            );
                          })}
                        </div>
                        <div className="time-select-wrap">
                          <label>End Time</label>
                          <select
                            value={toPickerTime}
                            onChange={(e) => setToPickerTime(e.target.value)}
                            className="time-select-control"
                          >
                            <option>10:00 AM</option>
                            <option>11:00 AM</option>
                            <option>12:30 PM</option>
                            <option>01:30 PM</option>
                            <option>05:30 PM</option>
                          </select>
                        </div>
                        <button className="calendar-apply-btn" onClick={handleApplyRange}>Apply</button>
                      </div>
                    )}
                  </div>

                  {/* Apply Trigger */}
                  <button
                    onClick={handleApplyRange}
                    className={`apply-filters-button ${isApplied ? "applied" : ""}`}
                  >
                    {isApplied ? "Applied" : "Apply"}
                  </button>
                </div>
              </div>

              {/* Data Table Search and Count */}
              <div className="table-meta-bar">
                <div className="table-count-label">
                  <h3>{currentProfileConfig.title}</h3>
                  <span>Showing 1-{Math.min(rowsLimit, filteredGridData.length)} of {filteredGridData.length} records</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="table-search-input-wrap">
                    <Search className="w-3.5 h-3.5 search-icon" />
                    <input
                      type="text"
                      placeholder="Search"
                      value={tableSearch}
                      onChange={(e) => setTableSearch(e.target.value)}
                      className="search-control"
                    />
                  </div>
                  <button className="action-blue" onClick={handleCSVDownload}>Download CSV</button>
                </div>
              </div>

              {/* Scrollable Data Table Grid */}
              <div className="table-wrap">
                <table className="profile-grid-table">
                  <thead>
                    <tr>
                      {currentProfileConfig.columns.map((column) => (
                        <th key={column.key}>{column.label}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {paginatedGridData.map((row, idx) => (
                      <tr key={`${profileType}-${idx}`}>
                        {currentProfileConfig.columns.map((column) => (
                          <td key={column.key}>{row[column.key] ?? ""}</td>
                        ))}
                      </tr>
                    ))}
                    {paginatedGridData.length === 0 && (
                      <tr>
                        <td colSpan={currentProfileConfig.columns.length} className="text-center" style={{ color: "var(--muted)", padding: "20px" }}>
                          No matching records found.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              {/* Table Pagination Footer */}
              <div className="table-pagination-footer">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-muted-foreground">Rows:</span>
                  <select
                    value={rowsLimit}
                    onChange={(e) => { setRowsLimit(parseInt(e.target.value)); setCurrentPage(1); }}
                    className="rows-limit-select"
                  >
                    <option value={10}>10</option>
                    <option value={25}>25</option>
                    <option value={50}>50</option>
                    <option value={100}>100</option>
                  </select>
                </div>

                <div className="pagination-arrows">
                  <button
                    disabled={currentPage === 1}
                    onClick={() => setCurrentPage(currentPage - 1)}
                    className="arrow-btn"
                  >
                    &lt;
                  </button>
                  <span className="current-page-lbl">{currentPage}</span>
                  <button
                    disabled={currentPage === totalPages}
                    onClick={() => setCurrentPage(currentPage + 1)}
                    className="arrow-btn"
                  >
                    &gt;
                  </button>
                </div>

                <button
                  onClick={() => setShowTimeSeriesGraph(!showTimeSeriesGraph)}
                  className={`toggle-graph-button ${showTimeSeriesGraph ? "active" : ""}`}
                >
                  {showTimeSeriesGraph ? "Hide Graph" : "Show Graph"}
                </button>
              </div>

              {/* Time Series comparison graph (collapsible) */}
              {showTimeSeriesGraph && (
                <div className="comparison-graph-section animate-slide-down">
                  <div className="comparison-graph-header">
                    <div>
                      <h3>Time-Series Graph (3 parameters)</h3>
                      <p className="text-xs text-muted-foreground">Select up to 3 parameters for graph comparison:</p>
                    </div>
                    <button
                      className="action-blue text-xs py-1"
                      onClick={() => toast.success("Downloaded graph coordinates as CSV!")}
                    >
                      Download Graph Data (CSV)
                    </button>
                  </div>

                  {/* Parameter chips selector list */}
                  <div className="parameter-chips-container">
                    {PARAM_CHIPS_DEFINITIONS.map((chip) => {
                      const isSelected = selectedParams.includes(chip.key);
                      return (
                        <button
                          key={chip.key}
                          onClick={() => handleToggleParameter(chip.key)}
                          className={`param-chip ${isSelected ? "selected" : ""}`}
                        >
                          {chip.label} {isSelected && <span className="close-x">×</span>}
                        </button>
                      );
                    })}
                  </div>

                  {/* Lines graph display */}
                  <div className="svg-comparison-graph-wrap">
                    <svg viewBox="0 0 900 240" className="svg-comparison-graph" preserveAspectRatio="none">
                      {/* Horizontal Grid Lines and Labels */}
                      <text x="30" y="24" fontSize="9" fill="#94A3B8" textAnchor="end">12</text>
                      <line x1="45" y1="20" x2="865" y2="20" stroke="#EEF3F8" strokeWidth="1" />

                      <text x="30" y="69" fontSize="9" fill="#94A3B8" textAnchor="end">9</text>
                      <line x1="45" y1="65" x2="865" y2="65" stroke="#EEF3F8" strokeWidth="1" />

                      <text x="30" y="114" fontSize="9" fill="#94A3B8" textAnchor="end">6</text>
                      <line x1="45" y1="110" x2="865" y2="110" stroke="#EEF3F8" strokeWidth="1" />

                      <text x="30" y="159" fontSize="9" fill="#94A3B8" textAnchor="end">3</text>
                      <line x1="45" y1="155" x2="865" y2="155" stroke="#EEF3F8" strokeWidth="1" />

                      <text x="30" y="204" fontSize="9" fill="#94A3B8" textAnchor="end">0</text>
                      <line x1="45" y1="200" x2="865" y2="200" stroke="#94A3B8" strokeWidth="1.5" />

                      <line x1="45" y1="20" x2="45" y2="200" stroke="#EEF3F8" strokeWidth="1" />
                      <line x1="865" y1="20" x2="865" y2="200" stroke="#EEF3F8" strokeWidth="1" />

                      {/* Vertical Grid Lines and Labels */}
                      {GRAPH_X_LABELS.map((label, i) => {
                        const x = 45 + i * (820 / 18);
                        return (
                          <g key={i}>
                            <line
                              x1={x}
                              y1="20"
                              x2={x}
                              y2="200"
                              stroke="#EEF3F8"
                              strokeWidth="1"
                              strokeDasharray="3,3"
                            />
                            <line x1={x} y1="200" x2={x} y2="204" stroke="#94A3B8" strokeWidth="1" />
                            <text
                              x={x}
                              y="218"
                              fontSize="7.5"
                              fill="#94A3B8"
                              textAnchor="middle"
                              style={{ fontFamily: "var(--mono)", fontWeight: 500 }}
                            >
                              {label}
                            </text>
                          </g>
                        );
                      })}

                      {/* Waveform Lines */}
                      {selectedParams.map((param, index) => {
                        const points = generateWaveform(param);
                        const lineColors = ["#F70000", "#F7A928", "#2E51FF"];
                        const color = lineColors[index % lineColors.length];

                        const pathD = points.reduce((acc, p, idx) => {
                          return acc + `${idx === 0 ? "M" : "L"} ${p.x} ${p.y} `;
                        }, "");

                        return (
                          <path
                            key={param}
                            d={pathD}
                            fill="none"
                            stroke={color}
                            strokeWidth="1.5"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        );
                      })}
                    </svg>

                    {/* Legends */}
                    <div className="comparison-graph-legends">
                      {selectedParams.map((param, index) => {
                        const lineColors = ["#F70000", "#F7A928", "#2E51FF"];
                        const color = lineColors[index % lineColors.length];
                        return (
                          <span key={param} className="legend-span">
                            <i className="legend-marker" style={{ background: color }}></i>
                            {getLegendLabel(param)}
                          </span>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}
            </section>
          </section>

          {/* Right Rail Sidebar matching prototype */}
          <aside className="right-rail">
            <section className="active-alerts-panel">
              <div className="active-alerts-header">
                <div className="active-alerts-title-wrap">
                  <h3>Active Alerts</h3>
                  <span className="active-alerts-count">{ACTIVE_ALERTS.length}</span>
                </div>
                <button className="alerts-link-button" onClick={() => setIsAlertsModalOpen(true)}>
                  See all
                </button>
              </div>
              <div className="active-alerts-list">
                {visibleAlerts.map((alert) => (
                  <article key={alert.id} className={`active-alert-item ${alert.severity}`}>
                    <h4>{alert.title}</h4>
                    <p>{alert.timestamp}</p>
                  </article>
                ))}
              </div>
            </section>
            <section className="insight-card">
              <h3>Did you know?</h3>
              <p>A dashboard becomes more valuable when every KPI teaches the customer what action to take next. This reduces support calls and builds trust in the data.</p>
            </section>
            <section className="card details">
              <h3>Meter Details</h3>
              <div className="meter-photo"></div>
              <div className="detail-row"><span>Meter No.</span><span>PM_01_NC_DEMO</span></div>
              <div className="detail-row"><span>Location</span><span>Industrial Feeder</span></div>
              <div className="detail-row"><span>Consumer</span><span>Prolt Demo Site</span></div>
              <div className="detail-row"><span>Status</span><span style={{ color: "var(--good)" }}>Online</span></div>
              <div className="detail-row"><span>Reading</span><span>Live interval</span></div>
            </section>
            <section className="insight-card">
              <h3>Insight rules to add across KPIs</h3>
              <ul>
                <li>Show definition on info icon.</li>
                <li>Show status: Good, Review, Warning.</li>
                <li>Show impact: cost, reliability, equipment, billing.</li>
                <li>Show one recommended action.</li>
              </ul>
            </section>
          </aside>
        </main>
      </div>

      {isAlertsModalOpen && (
        <div className="prolt-modal-overlay alerts-overlay" onClick={() => setIsAlertsModalOpen(false)}>
          <div className="prolt-alerts-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header alerts-modal-header">
              <div className="active-alerts-title-wrap">
                <h2>Active Alerts</h2>
                <span className="active-alerts-count">{ACTIVE_ALERTS.length}</span>
              </div>
              <button className="modal-close" onClick={() => setIsAlertsModalOpen(false)} aria-label="Close alerts">
                X
              </button>
            </div>
            <div className="alerts-modal-body">
              {ACTIVE_ALERTS.map((alert) => (
                <article key={alert.id} className={`active-alert-item modal-alert-item ${alert.severity}`}>
                  <div>
                    <h4>{alert.title}</h4>
                    <p>{alert.timestamp}</p>
                  </div>
                  <span className={`alert-severity-chip ${alert.severity}`}>
                    {alert.severity === "critical" ? "CRITICAL" : "WARNING"}
                  </span>
                </article>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Interactive Explainer Modal */}
      {selectedGuideParam && (() => {
        let guide = PARAM_GUIDES[selectedGuideParam];
        if (!guide) return null;

        // Read current value based on parameter
        let currentVal = "";
        let statusBadge = "";
        let badgeStyle = { backgroundColor: "var(--soft-good)", color: "var(--good)" };

        if (selectedGuideParam === "activePower") {
          currentVal = currentSnapshot.kpi.activePower;
          statusBadge = tooltipPreviewMode === "unstable" ? "High" : "Optimal";
          badgeStyle = tooltipPreviewMode === "unstable" ? { backgroundColor: "var(--soft-danger)", color: "var(--danger)" } : { backgroundColor: "var(--soft-good)", color: "var(--good)" };
        } else if (selectedGuideParam === "apparentPower") {
          currentVal = currentSnapshot.kpi.apparentPower;
          statusBadge = tooltipPreviewMode === "stable" ? "Optimal" : "High";
          badgeStyle = tooltipPreviewMode === "stable" ? { backgroundColor: "var(--soft-good)", color: "var(--good)" } : { backgroundColor: "var(--soft-danger)", color: "var(--danger)" };
        } else if (selectedGuideParam === "reactivePower") {
          currentVal = currentSnapshot.kpi.reactivePower;
          statusBadge = tooltipPreviewMode === "unstable" ? "High" : "Optimal";
          badgeStyle = tooltipPreviewMode === "unstable" ? { backgroundColor: "var(--soft-danger)", color: "var(--danger)" } : { backgroundColor: "var(--soft-good)", color: "var(--good)" };
        } else if (selectedGuideParam === "powerFactor") {
          currentVal = currentSnapshot.kpi.powerFactor;
          const pf = parseFloat(currentVal);
          if (pf >= 0.95) { statusBadge = "Excellent"; badgeStyle = { backgroundColor: "var(--soft-good)", color: "var(--good)" }; }
          else if (pf >= 0.90) { statusBadge = "Good"; badgeStyle = { backgroundColor: "var(--soft-good)", color: "var(--good)" }; }
          else { statusBadge = "Critical"; badgeStyle = { backgroundColor: "var(--soft-danger)", color: "var(--danger)" }; }
        } else if (selectedGuideParam === "frequency") {
          currentVal = currentSnapshot.kpi.frequency;
          const f = parseFloat(currentVal);
          if (f >= 47 && f <= 53) { statusBadge = "Stable"; badgeStyle = { backgroundColor: "var(--soft-good)", color: "var(--good)" }; }
          else { statusBadge = "Critical Deviation"; badgeStyle = { backgroundColor: "var(--soft-danger)", color: "var(--danger)" }; }
        } else if (selectedGuideParam === "peakDemand") {
          currentVal = currentSnapshot.kpi.peakDemand;
          statusBadge = tooltipPreviewMode === "stable" ? "Good" : "Watch Load";
          badgeStyle = tooltipPreviewMode === "stable" ? { backgroundColor: "var(--soft-good)", color: "var(--good)" } : { backgroundColor: "var(--soft-warn)", color: "var(--warn)" };
        } else if (selectedGuideParam === "vUnbalance") {
          currentVal = String(currentSnapshot.powerQuality.vUnbalance);
          statusBadge = currentSnapshot.powerQuality.vUnbalance <= 2.0 ? "Good" : "Critical";
          badgeStyle = currentSnapshot.powerQuality.vUnbalance <= 2.0 ? { backgroundColor: "var(--soft-good)", color: "var(--good)" } : { backgroundColor: "var(--soft-danger)", color: "var(--danger)" };
        } else if (selectedGuideParam === "iUnbalance") {
          currentVal = String(currentSnapshot.powerQuality.iUnbalance);
          statusBadge = currentSnapshot.powerQuality.iUnbalance <= 1.5 ? "Good" : "Review";
          badgeStyle = currentSnapshot.powerQuality.iUnbalance <= 1.5 ? { backgroundColor: "var(--soft-good)", color: "var(--good)" } : { backgroundColor: "var(--soft-warn)", color: "var(--warn)" };
        } else if (selectedGuideParam === "phaseStability") {
          currentVal = String(currentSnapshot.powerQuality.phaseStability);
          statusBadge = currentSnapshot.powerQuality.phaseStability >= 95 ? "Stable" : "Outage Alert";
          badgeStyle = currentSnapshot.powerQuality.phaseStability >= 95 ? { backgroundColor: "var(--soft-good)", color: "var(--good)" } : { backgroundColor: "var(--soft-warn)", color: "var(--warn)" };
        }

        const floatVal = parseFloat(currentVal);
        const position = guide.calcPos(floatVal);

        return (
          <div className="prolt-modal-overlay" onClick={() => setSelectedGuideParam(null)}>
            <div className="prolt-guide-modal" onClick={(e) => e.stopPropagation()}>
              <div className="modal-header">
                <h2>{guide.title}</h2>
                <div className="flex items-center gap-2">
                  <span className="risk-tag" style={badgeStyle}>{statusBadge}</span>
                  <button className="modal-close" onClick={() => setSelectedGuideParam(null)}>×</button>
                </div>
              </div>
              <div className="modal-body">
                <div className="range-visualizer">
                  <div className="reading-box">
                    <span className="current-lbl">Current Load</span>
                    <span className="current-val">{currentVal} {guide.unit}</span>
                  </div>
                  <div className="range-track" style={{ background: guide.trackGradient }}>
                    <div className="range-marker" style={{ left: `${position}%` }}></div>
                  </div>
                  <div className="range-labels">
                    <span>{guide.labels.min}</span>
                    {guide.labels.mid && <span>{guide.labels.mid}</span>}
                    <span>{guide.labels.max}</span>
                  </div>
                </div>

                {guide.analogyTitle && (
                  <div className="insight-card" style={{ border: "1px solid #FFE3E3", background: "var(--soft-danger)" }}>
                    <h3 style={{ color: "var(--danger)" }}><Zap className="w-4 h-4 text-danger inline mr-1" /> {guide.analogyTitle}</h3>
                    {guide.analogyImage ? (
                      <div style={{ display: "flex", alignItems: "center", gap: "12px", marginTop: "8px" }}>
                        <img src={guide.analogyImage} alt="Analogy" style={{ width: "40%", maxHeight: "140px", objectFit: "contain" }} />
                        {guide.analogyText && (
                          <p style={{ color: "var(--ink)", fontSize: "11px", lineHeight: "1.4", flex: 1, margin: 0 }}>
                            {guide.analogyText}
                          </p>
                        )}
                      </div>
                    ) : (
                      <p style={{ color: "var(--ink)", fontSize: "12px", lineHeight: "1.4", marginTop: "8px", margin: 0 }}>
                        {guide.analogyText}
                      </p>
                    )}
                  </div>
                )}

                <div className="modal-section">
                  <h3>What is it?</h3>
                  <p>{guide.whatIsIt}</p>
                </div>

                <div className="modal-section">
                  <h3>Stable / Perfect Range</h3>
                  <div className="target-box">
                    {guide.stableRange}
                  </div>
                </div>

                <div className="modal-section">
                  <h3>Why it matters?</h3>
                  <p>{guide.whyItMatters}</p>
                </div>

                <div className="modal-section">
                  <h3>What should you do next?</h3>
                  <ul className="action-list">
                    {guide.actionList.map((act, i) => (
                      <li key={i}>{act}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
};

export default ProltMeterInsights;
