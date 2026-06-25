import { useState, useMemo } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Pencil, Save, Globe, History, Info, X } from "lucide-react";
import {
  getIEXFee, saveIEXFee,
  getAvailableStates,
  LANDED_PARAM_REGISTRY,
  appendParameterRevision,
  getParameterRevisions,
  getCurrentParameter,
  validateRevision,
  type TariffType,
  type SupplyType,
  type LandedParamName,
} from "@/lib/techMockData";
import { logEmployeeAction, getEmployeeAuth } from "@/lib/employeeAuth";
import { toast } from "sonner";
import MarketSnapshot from "@/components/employee/tech/MarketSnapshot";

const SUPPLIES: SupplyType[] = ["11kV", "33kV", "66kV", "132kV"];
const TARIFFS: TariffType[] = ["HV-1", "HV-2"];

const freqColor = (f: string) =>
  f === "weekly" ? "bg-blue-500/15 text-blue-500 border-blue-500/30" :
  f === "monthly" ? "bg-amber-500/15 text-amber-500 border-amber-500/30" :
  "bg-muted text-muted-foreground border-border";

const todayISO = () => new Date().toISOString().slice(0, 10);

const LandedCostEngine = () => {
  const states = getAvailableStates();
  const [state, setState] = useState(states[0] || "");
  const [tariff, setTariff] = useState<TariffType>("HV-1");
  const [supply, setSupply] = useState<SupplyType>("11kV");

  // Tick to refresh after revisions are appended
  const [tick, setTick] = useState(0);
  const refresh = () => setTick((t) => t + 1);

  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<Record<string, string>>({});
  const [effectiveFrom, setEffectiveFrom] = useState(todayISO());
  const [remarks, setRemarks] = useState("");

  const currentValues = useMemo(() => {
    const map: Record<string, number | null> = {};
    LANDED_PARAM_REGISTRY.forEach((p) => {
      map[p.key] = getCurrentParameter(state, tariff, supply, p.key);
    });
    return map;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state, tariff, supply, tick]);

  const [historyParam, setHistoryParam] = useState<LandedParamName | null>(null);
  const historyRows = useMemo(
    () => historyParam
      ? getParameterRevisions({ module: "LandedCost", state, tariffType: tariff, supplyType: supply, parameterKey: historyParam })
      : [],
    [historyParam, state, tariff, supply, tick]
  );

  const startEdit = () => {
    const d: Record<string, string> = {};
    LANDED_PARAM_REGISTRY.forEach((p) => {
      const v = currentValues[p.key];
      d[p.key] = v == null ? "" : String(v);
    });
    setDraft(d);
    setEffectiveFrom(todayISO());
    setRemarks("");
    setEditing(true);
  };

  const handleSave = () => {
    const auth = getEmployeeAuth();
    const updatedBy = auth?.email || auth?.id || "unknown";
    let changes = 0;
    let lastError = "";

    for (const meta of LANDED_PARAM_REGISTRY) {
      const isNA = meta.na132kV && supply === "132kV";
      const newRaw = isNA ? "0" : (draft[meta.key] ?? "");
      if (newRaw === "") continue;
      const newVal = parseFloat(newRaw);
      const oldVal = currentValues[meta.key];
      if (oldVal != null && oldVal === newVal) continue;

      const existing = getParameterRevisions({
        module: "LandedCost", state, tariffType: tariff, supplyType: supply, parameterKey: meta.key,
      });
      const v = validateRevision(newVal, meta.isPercent, effectiveFrom, existing);
      if (!v.ok) { lastError = `${meta.label}: ${v.error}`; continue; }

      appendParameterRevision({
        module: "LandedCost",
        state, tariffType: tariff, supplyType: supply,
        parameterName: meta.label, parameterKey: meta.key,
        oldValue: oldVal, newValue: newVal,
        effectiveFrom, updatedBy: updatedBy, remarks: remarks || `${meta.freq} update`,
      });
      logEmployeeAction("Parameter Update", `${meta.label} | ${state} | ${tariff} | ${supply}`, "success", {
        category: "Tech-LandedCost", oldValue: String(oldVal ?? "—"), newValue: String(newVal),
      });
      changes++;
    }

    if (lastError && changes === 0) { toast.error("Save blocked", { description: lastError }); return; }
    if (changes === 0) { toast.info("No changes to save"); setEditing(false); return; }
    toast.success(`${changes} revision(s) saved`, { description: `${state} · ${tariff} · ${supply}` });
    setEditing(false);
    refresh();
  };

  // IEX
  const [iexFee, setIexFee] = useState(getIEXFee);
  const [editingIEX, setEditingIEX] = useState(false);

  const saveIEX = () => {
    const oldFee = getIEXFee();
    if (oldFee !== iexFee) {
      const auth = getEmployeeAuth();
      saveIEXFee(iexFee);
      appendParameterRevision({
        module: "IEX", state: "ALL",
        parameterName: "IEX Exchange Fee", parameterKey: "iexFee",
        oldValue: oldFee, newValue: iexFee,
        effectiveFrom: todayISO(),
        updatedBy: auth?.email || auth?.id || "unknown",
        remarks: "Pan-India",
      });
      logEmployeeAction("Parameter Update", "IEX Exchange Fee", "success", {
        category: "Tech-LandedCost", oldValue: String(oldFee), newValue: String(iexFee),
      });
    }
    setEditingIEX(false);
    toast.success("IEX Fee saved");
  };

  return (
    <TooltipProvider>
      <div className="space-y-6">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Open Access Charges Configuration</h1>
            <p className="text-sm text-muted-foreground mt-1">Tariff- and supply-aware Open Access charges with append-only revision history and live market snapshots</p>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <Select value={state} onValueChange={(v) => { setState(v); setEditing(false); }}>
              <SelectTrigger className="w-44 h-9 text-sm"><SelectValue /></SelectTrigger>
              <SelectContent>
                {states.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={tariff} onValueChange={(v) => { setTariff(v as TariffType); setEditing(false); }}>
              <SelectTrigger className="w-32 h-9 text-sm"><SelectValue /></SelectTrigger>
              <SelectContent>
                {TARIFFS.map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={supply} onValueChange={(v) => { setSupply(v as SupplyType); setEditing(false); }}>
              <SelectTrigger className="w-28 h-9 text-sm"><SelectValue /></SelectTrigger>
              <SelectContent>
                {SUPPLIES.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Current Parameters */}
        <Card className="bg-card/80 border-border/40 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold text-foreground">Current Parameters — {state} · {tariff} · {supply}</h3>
              <p className="text-[11px] text-muted-foreground mt-0.5">Values are versioned. Each save creates a new historical record.</p>
            </div>
            {!editing ? (
              <Button variant="outline" size="sm" onClick={startEdit} className="gap-1.5">
                <Pencil className="w-3.5 h-3.5" /> Edit
              </Button>
            ) : (
              <div className="flex gap-2">
                <Button variant="ghost" size="sm" onClick={() => setEditing(false)} className="gap-1">
                  <X className="w-3.5 h-3.5" /> Cancel
                </Button>
                <Button size="sm" onClick={handleSave} className="gap-1.5 bg-secondary hover:bg-secondary/90 text-secondary-foreground">
                  <Save className="w-3.5 h-3.5" /> Save Revision
                </Button>
              </div>
            )}
          </div>

          {editing && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 rounded-md border border-dashed border-border/60 bg-muted/30">
              <div className="space-y-1">
                <Label className="text-xs text-muted-foreground">Effective From</Label>
                <Input type="date" value={effectiveFrom} onChange={(e) => setEffectiveFrom(e.target.value)} className="h-8 text-xs" />
              </div>
              <div className="space-y-1">
                <Label className="text-xs text-muted-foreground">Remarks (optional)</Label>
                <Input value={remarks} onChange={(e) => setRemarks(e.target.value)} placeholder="Why is this changing?" className="h-8 text-xs" />
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {LANDED_PARAM_REGISTRY.map((p) => {
              const isNA = p.na132kV && supply === "132kV";
              const cur = currentValues[p.key];
              return (
                <div key={p.key} className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <Label className="text-xs text-muted-foreground">{p.label} ({p.unit})</Label>
                    <div className="flex items-center gap-1">
                      <Badge variant="outline" className={`text-[9px] px-1.5 py-0 ${freqColor(p.freq)}`}>{p.freq}</Badge>
                      {isNA && (
                        <Tooltip>
                          <TooltipTrigger asChild><Info className="w-3 h-3 text-muted-foreground" /></TooltipTrigger>
                          <TooltipContent><p className="text-xs">Not applicable for 132 kV supply</p></TooltipContent>
                        </Tooltip>
                      )}
                    </div>
                  </div>
                  <Input
                    type="number" step="0.01"
                    value={editing ? (isNA ? "0" : (draft[p.key] ?? "")) : (cur == null ? "" : cur)}
                    placeholder={cur == null && !editing ? "—" : undefined}
                    onChange={(e) => setDraft((d) => ({ ...d, [p.key]: e.target.value }))}
                    disabled={!editing || isNA}
                    className="h-9 tabular-nums"
                  />
                  <button
                    type="button"
                    onClick={() => setHistoryParam(historyParam === p.key ? null : p.key)}
                    className="text-[10px] text-muted-foreground hover:text-foreground inline-flex items-center gap-1"
                  >
                    <History className="w-3 h-3" /> {historyParam === p.key ? "Hide" : "View"} history
                  </button>
                </div>
              );
            })}
          </div>

          {historyParam && (
            <div className="border-t border-border/40 pt-4 mt-2">
              <div className="flex items-center justify-between mb-2">
                <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  Revision Timeline — {LANDED_PARAM_REGISTRY.find((p) => p.key === historyParam)?.label}
                </h4>
                <span className="text-[10px] text-muted-foreground">{historyRows.length} records</span>
              </div>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="h-8 text-xs">Effective</TableHead>
                    <TableHead className="h-8 text-xs">Old → New</TableHead>
                    <TableHead className="h-8 text-xs">Updated By</TableHead>
                    <TableHead className="h-8 text-xs">Updated At</TableHead>
                    <TableHead className="h-8 text-xs">Remarks</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {historyRows.length === 0 && (
                    <TableRow><TableCell colSpan={5} className="text-center text-xs text-muted-foreground py-4">No revisions yet.</TableCell></TableRow>
                  )}
                  {historyRows.map((r) => (
                    <TableRow key={r.id}>
                      <TableCell className="text-xs tabular-nums py-2">{r.effectiveFrom}</TableCell>
                      <TableCell className="text-xs tabular-nums py-2">
                        <span className="text-muted-foreground">{r.oldValue ?? "—"}</span>
                        <span className="mx-1">→</span>
                        <span className="font-semibold">{String(r.newValue)}</span>
                      </TableCell>
                      <TableCell className="text-xs py-2">{r.updatedBy}</TableCell>
                      <TableCell className="text-xs tabular-nums text-muted-foreground py-2">{new Date(r.updatedAt).toLocaleString()}</TableCell>
                      <TableCell className="text-xs text-muted-foreground py-2">{r.remarks || "—"}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </Card>

        {/* IEX Fee */}
        <Card className="bg-card/80 border-border/40 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Globe className="w-4 h-4 text-secondary" />
              <h3 className="text-sm font-semibold text-foreground">Global — IEX Exchange Fee</h3>
            </div>
            {!editingIEX ? (
              <Button variant="outline" size="sm" onClick={() => setEditingIEX(true)} className="gap-1.5">
                <Pencil className="w-3.5 h-3.5" /> Edit
              </Button>
            ) : (
              <Button size="sm" onClick={saveIEX} className="gap-1.5 bg-secondary hover:bg-secondary/90 text-secondary-foreground">
                <Save className="w-3.5 h-3.5" /> Save
              </Button>
            )}
          </div>
          <div className="max-w-xs space-y-1.5">
            <Label className="text-xs text-muted-foreground">Exchange Fee (₹/kWh)</Label>
            <Input type="number" step="0.01" value={iexFee} onChange={(e) => setIexFee(parseFloat(e.target.value) || 0)} disabled={!editingIEX} className="h-9 tabular-nums" />
            <p className="text-[10px] text-muted-foreground">Pan-India. Updates are stored in the unified audit log.</p>
          </div>
        </Card>

        {/* Market Snapshot */}
        <MarketSnapshot />
      </div>
    </TooltipProvider>
  );
};

export default LandedCostEngine;
