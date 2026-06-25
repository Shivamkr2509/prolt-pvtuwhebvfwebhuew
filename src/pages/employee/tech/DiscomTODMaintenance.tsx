import { useState, useMemo, useEffect } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Save, Sun, Snowflake, History, RotateCcw } from "lucide-react";
import {
  getAvailableStates,
  getCurrentTOD, appendTODRevision, getTODRevisions,
  getCurrentBillConstants, appendBillConstantsRevision, getBillConstantsRevisions,
  validateTODNonOverlap, validateRevision,
  HV2_DEFAULTS,
  type TariffType, type SupplyType, type HV1SupplyType, type TODSlotRate,
} from "@/lib/techMockData";
import { logEmployeeAction, getEmployeeAuth } from "@/lib/employeeAuth";
import { toast } from "sonner";

const TARIFFS: TariffType[] = ["HV-1", "HV-2"];
const HV1_SUPPLIES: HV1SupplyType[] = ["11kV", "Above 11kV"];
const HV2_SUPPLIES: SupplyType[] = ["11kV", "33kV", "66kV", "132kV"];

const todayISO = () => new Date().toISOString().slice(0, 10);

const HV1_BILL_FIELDS = [
  { key: "fixedCharges",  label: "Fixed Charges",  unit: "₹/kVA/month" },
  { key: "energyCharges", label: "Energy Charges", unit: "₹/kVAh" },
  { key: "fppaCharges",   label: "FPPA Charges",   unit: "₹/kWh", freq: "monthly" },
];

const HV2_BILL_FIELDS = [
  { key: "demandCharges", label: "Demand Charges", unit: "₹/kVA/month" },
  { key: "energyCharges", label: "Energy Charges", unit: "₹/kVAh" },
  { key: "fppaCharges",   label: "FPPA Charges",   unit: "₹/kWh", freq: "monthly" },
];

const defaultTODSlots = (season: "summer" | "winter"): TODSlotRate[] => season === "summer" ? [
  { slotName: "TOD 1 (Peak)",            timeRange: "06:00 - 09:00 & 18:00 - 22:00", rate: 1.20 },
  { slotName: "TOD 2 (Normal)",          timeRange: "09:00 - 18:00",                  rate: 1.00 },
  { slotName: "TOD 3 (Off-Peak)",        timeRange: "22:00 - 24:00",                  rate: 0.85 },
  { slotName: "TOD 4 (Super Off-Peak)",  timeRange: "00:00 - 06:00",                  rate: 0.75 },
] : [
  { slotName: "TOD 1 (Peak)",            timeRange: "06:00 - 09:00 & 17:00 - 21:00", rate: 1.15 },
  { slotName: "TOD 2 (Normal)",          timeRange: "09:00 - 17:00",                  rate: 1.00 },
  { slotName: "TOD 3 (Off-Peak)",        timeRange: "21:00 - 24:00",                  rate: 0.85 },
  { slotName: "TOD 4 (Super Off-Peak)",  timeRange: "00:00 - 06:00",                  rate: 0.75 },
];

const DiscomTODMaintenance = () => {
  const states = getAvailableStates();
  const [state, setState] = useState(states[0] || "");
  const [tariff, setTariff] = useState<TariffType>("HV-1");
  const [supply, setSupply] = useState<SupplyType | HV1SupplyType>("11kV");
  const [season, setSeason] = useState<"summer" | "winter">("summer");
  const [tick, setTick] = useState(0);
  const refresh = () => setTick((t) => t + 1);

  const supplyOptions = (tariff === "HV-1" ? HV1_SUPPLIES : HV2_SUPPLIES) as readonly string[];
  // Reset supply when tariff changes if not in options
  useEffect(() => {
    if (!supplyOptions.includes(supply as string)) setSupply(supplyOptions[0] as SupplyType | HV1SupplyType);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tariff]);

  /* ─── TOD ─── */
  const currentSlots = useMemo(() => {
    const found = getCurrentTOD(state, tariff, supply, season);
    return found.length ? found : defaultTODSlots(season);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state, tariff, supply, season, tick]);

  const [todDraft, setTodDraft] = useState<TODSlotRate[]>(currentSlots);
  const [todEffective, setTodEffective] = useState(todayISO());
  useEffect(() => { setTodDraft(currentSlots); }, [currentSlots]);

  const updateTodRate = (idx: number, rate: number) => {
    setTodDraft((d) => d.map((s, i) => (i === idx ? { ...s, rate } : s)));
  };

  const saveTOD = () => {
    const nonOverlap = validateTODNonOverlap(todDraft);
    if (!nonOverlap.ok) { toast.error("Validation failed", { description: nonOverlap.error }); return; }
    if (todDraft.some((s) => s.rate < 0)) { toast.error("Validation failed", { description: "Rates cannot be negative" }); return; }
    const existing = getTODRevisions({ state, tariffType: tariff, supplyType: supply, season });
    if (existing.some((r) => r.effectiveFrom === todEffective)) {
      toast.error("Validation failed", { description: "A TOD revision already exists for this effective date" });
      return;
    }
    const auth = getEmployeeAuth();
    appendTODRevision({
      state, tariffType: tariff, supplyType: supply, season,
      slots: todDraft, effectiveFrom: todEffective,
      updatedBy: auth?.email || auth?.id || "unknown",
      remarks: `${season} schedule update`,
    });
    logEmployeeAction("TOD Schedule Update", `${state} | ${tariff} | ${supply} | ${season}`, "success", {
      category: "Tech-TOD",
      newValue: todDraft.map((s) => `${s.slotName}:${s.rate}`).join(", "),
    });
    toast.success("TOD revision saved");
    refresh();
  };

  /* ─── Bill Constants ─── */
  const billFields = tariff === "HV-1" ? HV1_BILL_FIELDS : HV2_BILL_FIELDS;
  const currentBill = useMemo(() => {
    const cur = getCurrentBillConstants(state, tariff, supply);
    if (cur) return cur;
    if (tariff === "HV-2" && (supply as string) in HV2_DEFAULTS) {
      const def = HV2_DEFAULTS[supply as SupplyType];
      return { demandCharges: def.demandCharges, energyCharges: def.energyCharges, fppaCharges: 0 };
    }
    return billFields.reduce((acc, f) => ({ ...acc, [f.key]: 0 }), {} as Record<string, number>);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state, tariff, supply, tick]);

  const [billDraft, setBillDraft] = useState<Record<string, number>>(currentBill);
  const [billEffective, setBillEffective] = useState(todayISO());
  useEffect(() => { setBillDraft(currentBill); }, [currentBill]);

  const resetToDefaults = () => {
    if (tariff === "HV-2" && (supply as string) in HV2_DEFAULTS) {
      const def = HV2_DEFAULTS[supply as SupplyType];
      setBillDraft((d) => ({ ...d, demandCharges: def.demandCharges, energyCharges: def.energyCharges }));
      toast.info("Reset demand & energy charges to HV-2 defaults");
    }
  };

  const saveBill = () => {
    for (const f of billFields) {
      const v = billDraft[f.key];
      const r = validateRevision(v, false, billEffective, []);
      if (!r.ok) { toast.error(`${f.label}: ${r.error}`); return; }
    }
    const existing = getBillConstantsRevisions({ state, tariffType: tariff, supplyType: supply });
    if (existing.some((r) => r.effectiveFrom === billEffective)) {
      toast.error("A revision already exists for this effective date"); return;
    }
    const auth = getEmployeeAuth();
    appendBillConstantsRevision({
      state, tariffType: tariff, supplyType: supply,
      fields: billDraft, effectiveFrom: billEffective,
      updatedBy: auth?.email || auth?.id || "unknown",
    });
    logEmployeeAction("Bill Constants Update", `${state} | ${tariff} | ${supply}`, "success", {
      category: "Tech-BillCalc",
      newValue: Object.entries(billDraft).map(([k, v]) => `${k}:${v}`).join(", "),
    });
    toast.success("Bill constants revision saved");
    refresh();
  };

  /* ─── History feeds ─── */
  const todHistory = useMemo(
    () => getTODRevisions({ state, tariffType: tariff, supplyType: supply, season }),
    [state, tariff, supply, season, tick]
  );
  const billHistory = useMemo(
    () => getBillConstantsRevisions({ state, tariffType: tariff, supplyType: supply }),
    [state, tariff, supply, tick]
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-foreground">DISCOM Bill & TOD Maintenance</h1>
          <p className="text-sm text-muted-foreground mt-1">Tariff- & supply-aware schedules with append-only revision history</p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <Select value={state} onValueChange={setState}>
            <SelectTrigger className="w-44 h-9 text-sm"><SelectValue /></SelectTrigger>
            <SelectContent>{states.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
          </Select>
          <Select value={tariff} onValueChange={(v) => setTariff(v as TariffType)}>
            <SelectTrigger className="w-32 h-9 text-sm"><SelectValue /></SelectTrigger>
            <SelectContent>{TARIFFS.map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent>
          </Select>
          <Select value={supply as string} onValueChange={(v) => setSupply(v as SupplyType | HV1SupplyType)}>
            <SelectTrigger className="w-36 h-9 text-sm"><SelectValue /></SelectTrigger>
            <SelectContent>{supplyOptions.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
          </Select>
        </div>
      </div>

      <Tabs defaultValue="tod">
        <TabsList>
          <TabsTrigger value="tod">TOD Schedule</TabsTrigger>
          <TabsTrigger value="bill">Bill Constants</TabsTrigger>
        </TabsList>

        {/* TOD Tab */}
        <TabsContent value="tod" className="space-y-4 mt-4">
          <Card className="bg-card/80 border-border/40 p-5 space-y-4">
            <div className="flex items-center justify-between flex-wrap gap-3">
              <div>
                <h3 className="text-sm font-semibold">TOD Rates — {state} · {tariff} · {supply}</h3>
                <p className="text-[11px] text-muted-foreground mt-0.5">
                  Summer 01-Apr → 30-Sep · Winter 01-Oct → 31-Mar
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Button variant={season === "summer" ? "default" : "outline"} size="sm"
                  className={season === "summer" ? "bg-secondary hover:bg-secondary/90 text-secondary-foreground gap-1.5" : "gap-1.5"}
                  onClick={() => setSeason("summer")}>
                  <Sun className="w-3.5 h-3.5" /> Summer
                </Button>
                <Button variant={season === "winter" ? "default" : "outline"} size="sm"
                  className={season === "winter" ? "bg-secondary hover:bg-secondary/90 text-secondary-foreground gap-1.5" : "gap-1.5"}
                  onClick={() => setSeason("winter")}>
                  <Snowflake className="w-3.5 h-3.5" /> Winter
                </Button>
              </div>
            </div>

            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Slot</TableHead>
                  <TableHead>Time Window</TableHead>
                  <TableHead className="text-right w-40">Rate Modifier (×)</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {todDraft.map((s, i) => (
                  <TableRow key={i}>
                    <TableCell className="font-medium text-sm">{s.slotName}</TableCell>
                    <TableCell className="text-sm text-muted-foreground font-mono">{s.timeRange}</TableCell>
                    <TableCell className="text-right">
                      <Input type="number" step="0.01" value={s.rate}
                        onChange={(e) => updateTodRate(i, parseFloat(e.target.value) || 0)}
                        className="h-8 w-28 ml-auto tabular-nums text-right" />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>

            <div className="flex items-end justify-between flex-wrap gap-3">
              <div className="space-y-1 max-w-xs flex-1">
                <Label className="text-xs text-muted-foreground">Effective From</Label>
                <Input type="date" value={todEffective} onChange={(e) => setTodEffective(e.target.value)} className="h-8 text-xs" />
              </div>
              <Button size="sm" onClick={saveTOD} className="gap-1.5 bg-secondary hover:bg-secondary/90 text-secondary-foreground">
                <Save className="w-3.5 h-3.5" /> Save Revision
              </Button>
            </div>

            {/* Revision Timeline */}
            <div className="border-t border-border/40 pt-4 mt-4 space-y-3">
              <div className="flex items-center gap-2">
                <History className="w-4 h-4 text-muted-foreground" />
                <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Revision Timeline</h4>
                <span className="text-[10px] text-muted-foreground">{todHistory.length} records</span>
              </div>
              {todHistory.length === 0 ? (
                <p className="text-xs text-muted-foreground">No revisions yet for this combination.</p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="h-8 text-xs">Effective</TableHead>
                      <TableHead className="h-8 text-xs">Rates</TableHead>
                      <TableHead className="h-8 text-xs">Updated By</TableHead>
                      <TableHead className="h-8 text-xs">Updated At</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {todHistory.map((r) => (
                      <TableRow key={r.id}>
                        <TableCell className="text-xs tabular-nums py-2">{r.effectiveFrom}</TableCell>
                        <TableCell className="text-xs py-2 font-mono">{r.slots.map((s) => `${s.slotName.split(" ")[0]}:${s.rate}`).join("  ")}</TableCell>
                        <TableCell className="text-xs py-2">{r.updatedBy}</TableCell>
                        <TableCell className="text-xs tabular-nums text-muted-foreground py-2">{new Date(r.updatedAt).toLocaleString()}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </div>
          </Card>
        </TabsContent>

        {/* Bill Constants Tab */}
        <TabsContent value="bill" className="space-y-4 mt-4">
          <Card className="bg-card/80 border-border/40 p-5 space-y-4">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <h3 className="text-sm font-semibold">Bill Constants — {state} · {tariff} · {supply}</h3>
              {tariff === "HV-2" && (
                <Button variant="outline" size="sm" onClick={resetToDefaults} className="gap-1.5 h-8 text-xs">
                  <RotateCcw className="w-3 h-3" /> Reset to HV-2 Default
                </Button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {billFields.map((f) => (
                <div key={f.key} className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <Label className="text-xs text-muted-foreground">{f.label} ({f.unit})</Label>
                    {"freq" in f && f.freq && (
                      <Badge variant="outline" className="text-[9px] px-1.5 py-0 bg-amber-500/15 text-amber-500 border-amber-500/30">{f.freq}</Badge>
                    )}
                  </div>
                  <Input type="number" step="0.01"
                    value={billDraft[f.key] ?? 0}
                    onChange={(e) => setBillDraft((d) => ({ ...d, [f.key]: parseFloat(e.target.value) || 0 }))}
                    className="h-9 tabular-nums" />
                </div>
              ))}
            </div>

            <div className="flex items-end justify-between flex-wrap gap-3">
              <div className="space-y-1 max-w-xs flex-1">
                <Label className="text-xs text-muted-foreground">Effective From</Label>
                <Input type="date" value={billEffective} onChange={(e) => setBillEffective(e.target.value)} className="h-8 text-xs" />
              </div>
              <Button size="sm" onClick={saveBill} className="gap-1.5 bg-secondary hover:bg-secondary/90 text-secondary-foreground">
                <Save className="w-3.5 h-3.5" /> Save Revision
              </Button>
            </div>

            {/* Revision Timeline */}
            <div className="border-t border-border/40 pt-4 mt-4 space-y-3">
              <div className="flex items-center gap-2">
                <History className="w-4 h-4 text-muted-foreground" />
                <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Revision Timeline</h4>
                <span className="text-[10px] text-muted-foreground">{billHistory.length} records</span>
              </div>
              {billHistory.length === 0 ? (
                <p className="text-xs text-muted-foreground">No revisions yet.</p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="h-8 text-xs">Effective</TableHead>
                      <TableHead className="h-8 text-xs">Snapshot</TableHead>
                      <TableHead className="h-8 text-xs">Updated By</TableHead>
                      <TableHead className="h-8 text-xs">Updated At</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {billHistory.map((r) => (
                      <TableRow key={r.id}>
                        <TableCell className="text-xs tabular-nums py-2">{r.effectiveFrom}</TableCell>
                        <TableCell className="text-xs py-2 font-mono">{Object.entries(r.fields).map(([k, v]) => `${k}:${v}`).join("  ")}</TableCell>
                        <TableCell className="text-xs py-2">{r.updatedBy}</TableCell>
                        <TableCell className="text-xs tabular-nums text-muted-foreground py-2">{new Date(r.updatedAt).toLocaleString()}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </div>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default DiscomTODMaintenance;
