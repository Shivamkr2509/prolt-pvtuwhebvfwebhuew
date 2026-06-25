import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { ConsumerMetadata } from "./types";
import { Building2, CalendarIcon } from "lucide-react";
import { format, parse, isValid } from "date-fns";
import { cn } from "@/lib/utils";
import { useState } from "react";

const MIN_CONNECTION_DATE = new Date(1950, 0, 1);

function parseISO(iso?: string): Date | undefined {
  if (!iso) return undefined;
  const d = new Date(iso);
  return isValid(d) ? d : undefined;
}

function toISO(d: Date) {
  return format(d, "yyyy-MM-dd");
}

function DateOfConnectionField({
  value,
  onChange,
  size = "default",
}: {
  value?: string;
  onChange: (iso: string) => void;
  size?: "default" | "compact";
}) {
  const selected = parseISO(value);
  const [typed, setTyped] = useState<string>(selected ? format(selected, "dd-MM-yyyy") : "");
  const [error, setError] = useState<string>("");
  const today = new Date();

  const validate = (d: Date): string => {
    if (d > today) return "Future dates are not allowed";
    if (d < MIN_CONNECTION_DATE) return "Date cannot be before 01-Jan-1950";
    return "";
  };

  const commitTyped = (raw: string) => {
    setTyped(raw);
    if (!raw) {
      setError("");
      onChange("");
      return;
    }
    const parsed = parse(raw, "dd-MM-yyyy", new Date());
    if (!isValid(parsed)) {
      setError("Use DD-MM-YYYY format");
      return;
    }
    const err = validate(parsed);
    setError(err);
    if (!err) onChange(toISO(parsed));
  };

  const triggerCls = size === "compact" ? "h-8 text-xs" : "h-10 text-sm";
  const iconCls = size === "compact" ? "h-3.5 w-3.5" : "h-4 w-4";

  return (
    <div className="space-y-1">
      <div className="flex">
        <Input
          placeholder="DD-MM-YYYY"
          value={typed}
          onChange={(e) => commitTyped(e.target.value)}
          className={cn(triggerCls, "rounded-r-none")}
        />
        <Popover>
          <PopoverTrigger asChild>
            <Button
              type="button"
              variant="outline"
              className={cn(triggerCls, "rounded-l-none border-l-0 px-2")}
              aria-label="Open calendar"
            >
              <CalendarIcon className={iconCls} />
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-auto p-0" align="end">
            <Calendar
              mode="single"
              selected={selected}
              defaultMonth={selected ?? today}
              onSelect={(d) => {
                if (!d) return;
                const err = validate(d);
                setError(err);
                if (!err) {
                  onChange(toISO(d));
                  setTyped(format(d, "dd-MM-yyyy"));
                }
              }}
              disabled={(d) => d > today || d < MIN_CONNECTION_DATE}
              fromDate={MIN_CONNECTION_DATE}
              toDate={today}
              initialFocus
              className={cn("p-3 pointer-events-auto")}
            />
          </PopoverContent>
        </Popover>
      </div>
      {error && <p className="text-[11px] text-destructive">{error}</p>}
    </div>
  );
}


interface ConsumerMetadataCardProps {
  metadata: ConsumerMetadata;
  onChange: (metadata: ConsumerMetadata) => void;
  compact?: boolean;
  onEdit?: () => void;
}

const DISCOMS = [
  { value: "dvvnl", label: "DVVNL" },
  { value: "mvvnl", label: "MVVNL" },
  { value: "pvvnl", label: "PVVNL" },
  { value: "puvvnl", label: "PuVVNL" },
  { value: "kesco", label: "KESCO" },
];

const DISCOMS_FULL = [
  { value: "dvvnl", label: "Dakshinanchal Vidyut Vitaran Nigam Limited (DVVNL)" },
  { value: "mvvnl", label: "Madhyanchal Vidyut Vitaran Nigam Limited (MVVNL)" },
  { value: "pvvnl", label: "Pashchimanchal Vidyut Vitaran Nigam Limited (PVVNL)" },
  { value: "puvvnl", label: "Purvanchal Vidyut Vitaran Nigam Limited (PuVVNL)" },
  { value: "kesco", label: "Kanpur Electricity Supply Company (KESCO)" },
];

const TARIFFS = [
  { value: "hv1", label: "HV-1" },
  { value: "hv2", label: "HV-2" },
];

const HV1_CATEGORIES = [
  { value: "a", label: "Commercial Loads / Private Institutions / Non-Domestic Bulk Power" },
  { value: "b", label: "Public Institutions, Registered Societies, Residential Colonies / Townships, Residential Multi-Storied Buildings" },
];

const VOLTAGE_LEVELS = [
  { value: "11", label: "11 kV" },
  { value: "33", label: "33 kV" },
];

export function ConsumerMetadataCard({ metadata, onChange, compact = false, onEdit }: ConsumerMetadataCardProps) {
  const updateField = (field: keyof ConsumerMetadata, value: string | boolean) => {
    onChange({ ...metadata, [field]: value });
  };

  const validateSanctionedLoad = (value: string) => {
    const num = parseFloat(value);
    if (isNaN(num)) return "";
    if (num < 0.01) return "0.01";
    if (num > 1000) return "1000";
    return value;
  };

  const discomList = compact ? DISCOMS : DISCOMS_FULL;

  if (compact) {
    return (
      <Card className="border-0 shadow-lg">
        <CardHeader className="pb-2 pt-3 px-3">
          <CardTitle className="text-sm flex items-center gap-1.5">
            <Building2 className="w-4 h-4 text-accent" />
            <span className="flex-1">Consumer Details</span>
            {onEdit && (
              <button
                onClick={onEdit}
                className="text-xs font-medium text-primary hover:text-primary/80 transition-colors"
              >
                Edit
              </button>
            )}
          </CardTitle>
        </CardHeader>
        <CardContent className="px-3 pb-3 space-y-2.5">
          <div className="space-y-2.5">
            <div className="space-y-1">
              <Label className="text-xs">State</Label>
              <Select value={metadata.state} onValueChange={(v) => updateField("state", v)}>
                <SelectTrigger className="h-8 text-xs">
                  <SelectValue placeholder="Select state" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="UP">Uttar Pradesh</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1">
              <Label className="text-xs">DISCOM</Label>
              <Select value={metadata.discom} onValueChange={(v) => updateField("discom", v)}>
                <SelectTrigger className="h-8 text-xs">
                  <SelectValue placeholder="Select DISCOM" />
                </SelectTrigger>
                <SelectContent>
                  {discomList.map((d) => (
                    <SelectItem key={d.value} value={d.value}>{d.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <Label className="text-xs">Tariff</Label>
                <Select
                  value={metadata.tariff || "hv2"}
                  onValueChange={(v) => onChange({ ...metadata, tariff: v as any, hv1Category: v === "hv1" ? (metadata.hv1Category || "") : "" })}
                >
                  <SelectTrigger className="h-8 text-xs">
                    <SelectValue placeholder="Tariff" />
                  </SelectTrigger>
                  <SelectContent>
                    {TARIFFS.map((t) => (
                      <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1">
                <Label className="text-xs">Voltage</Label>
                <Select value={metadata.voltageLevel} onValueChange={(v) => updateField("voltageLevel", v)}>
                  <SelectTrigger className="h-8 text-xs">
                    <SelectValue placeholder="Voltage" />
                  </SelectTrigger>
                  <SelectContent>
                    {VOLTAGE_LEVELS.map((v) => (
                      <SelectItem key={v.value} value={v.value}>{v.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {(metadata.tariff || "hv2") === "hv1" && (
              <div className="space-y-1">
                <Label className="text-xs">Consumer Category</Label>
                <Select
                  value={metadata.hv1Category || ""}
                  onValueChange={(v) => updateField("hv1Category", v)}
                >
                  <SelectTrigger className="h-8 text-xs">
                    <SelectValue placeholder="Select category" />
                  </SelectTrigger>
                  <SelectContent>
                    {HV1_CATEGORIES.map((c) => (
                      <SelectItem key={c.value} value={c.value} className="text-xs whitespace-normal">
                        {c.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            <div className="space-y-1">
              <Label className="text-xs">Electricity Duty Applicable?</Label>
              <div className="flex gap-1.5 h-8 items-center">
                <Button
                  type="button"
                  size="sm"
                  variant={metadata.electricityDutyApplicable === true ? "default" : "outline"}
                  className={`h-7 text-xs flex-1 ${metadata.electricityDutyApplicable === true ? "bg-accent text-accent-foreground hover:bg-accent/90" : ""}`}
                  onClick={() => updateField("electricityDutyApplicable", true)}
                >
                  Yes
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant={metadata.electricityDutyApplicable === false ? "default" : "outline"}
                  className={`h-7 text-xs flex-1 ${metadata.electricityDutyApplicable === false ? "bg-accent text-accent-foreground hover:bg-accent/90" : ""}`}
                  onClick={() => updateField("electricityDutyApplicable", false)}
                >
                  No
                </Button>
              </div>
            </div>


            <div className="space-y-1">
              <Label className="text-xs" htmlFor="sanctioned-load-compact">Sanctioned Load (MW)</Label>
              <Input
                id="sanctioned-load-compact"
                type="number"
                step="0.01"
                min="0.01"
                max="1000"
                placeholder="e.g., 2.5"
                value={metadata.sanctionedLoad}
                onChange={(e) => updateField("sanctionedLoad", validateSanctionedLoad(e.target.value))}
                className="h-8 text-xs"
              />
            </div>

            <div className="space-y-1">
              <Label className="text-xs">Using OA?</Label>
              <div className="flex gap-1.5 h-8 items-center">
                <Button
                  type="button"
                  size="sm"
                  variant={metadata.usesOA ? "default" : "outline"}
                  className={`h-7 text-xs flex-1 ${metadata.usesOA ? "bg-accent text-accent-foreground hover:bg-accent/90" : ""}`}
                  onClick={() => updateField("usesOA", true)}
                >
                  Yes
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant={!metadata.usesOA ? "default" : "outline"}
                  className={`h-7 text-xs flex-1 ${!metadata.usesOA ? "bg-accent text-accent-foreground hover:bg-accent/90" : ""}`}
                  onClick={() => updateField("usesOA", false)}
                >
                  No
                </Button>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-0 shadow-lg">
      <CardHeader className="pb-3 pt-4 px-4">
        <CardTitle className="text-base flex items-center gap-2">
          <Building2 className="w-5 h-5 text-accent" />
          Consumer Details
        </CardTitle>
      </CardHeader>
      <CardContent className="px-4 pb-4 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          <div className="space-y-1.5">
            <Label className="text-sm">State</Label>
            <Select value={metadata.state} onValueChange={(v) => updateField("state", v)}>
              <SelectTrigger>
                <SelectValue placeholder="Select state" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="UP">Uttar Pradesh</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label className="text-sm">DISCOM</Label>
            <Select value={metadata.discom} onValueChange={(v) => updateField("discom", v)}>
              <SelectTrigger>
                <SelectValue placeholder="Select DISCOM" />
              </SelectTrigger>
              <SelectContent>
                {DISCOMS_FULL.map((d) => (
                  <SelectItem key={d.value} value={d.value}>{d.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label className="text-sm">Tariff</Label>
            <Select
              value={metadata.tariff || "hv2"}
              onValueChange={(v) => onChange({ ...metadata, tariff: v as any, hv1Category: v === "hv1" ? (metadata.hv1Category || "") : "" })}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select tariff" />
              </SelectTrigger>
              <SelectContent>
                {TARIFFS.map((t) => (
                  <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {(metadata.tariff || "hv2") === "hv1" && (
            <div className="space-y-1.5 sm:col-span-2 lg:col-span-3">
              <Label className="text-sm">Consumer Category</Label>
              <Select
                value={metadata.hv1Category || ""}
                onValueChange={(v) => updateField("hv1Category", v)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select category" />
                </SelectTrigger>
                <SelectContent>
                  {HV1_CATEGORIES.map((c) => (
                    <SelectItem key={c.value} value={c.value} className="whitespace-normal">
                      {c.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          <div className="space-y-1.5">
            <Label className="text-sm">Voltage Level</Label>
            <Select value={metadata.voltageLevel} onValueChange={(v) => updateField("voltageLevel", v)}>
              <SelectTrigger>
                <SelectValue placeholder="Select voltage" />
              </SelectTrigger>
              <SelectContent>
                {VOLTAGE_LEVELS.map((v) => (
                  <SelectItem key={v.value} value={v.value}>{v.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label className="text-sm">Electricity Duty Applicable?</Label>
            <div className="flex gap-2 h-10 items-center">
              <Button
                type="button"
                size="sm"
                variant={metadata.electricityDutyApplicable === true ? "default" : "outline"}
                className={metadata.electricityDutyApplicable === true ? "bg-accent text-accent-foreground hover:bg-accent/90 flex-1" : "flex-1"}
                onClick={() => updateField("electricityDutyApplicable", true)}
              >
                Yes
              </Button>
              <Button
                type="button"
                size="sm"
                variant={metadata.electricityDutyApplicable === false ? "default" : "outline"}
                className={metadata.electricityDutyApplicable === false ? "bg-accent text-accent-foreground hover:bg-accent/90 flex-1" : "flex-1"}
                onClick={() => updateField("electricityDutyApplicable", false)}
              >
                No
              </Button>
            </div>
          </div>


          <div className="space-y-1.5">
            <Label htmlFor="sanctioned-load" className="text-sm">Sanctioned Load (MW)</Label>
            <Input
              id="sanctioned-load"
              type="number"
              step="0.01"
              min="0.01"
              max="1000"
              placeholder="e.g., 2.5"
              value={metadata.sanctionedLoad}
              onChange={(e) => updateField("sanctionedLoad", validateSanctionedLoad(e.target.value))}
            />
          </div>

          <div className="space-y-1.5">
            <Label className="text-sm">Currently Using OA?</Label>
            <div className="flex gap-2 h-10 items-center">
              <Button
                type="button"
                size="sm"
                variant={metadata.usesOA ? "default" : "outline"}
                className={metadata.usesOA ? "bg-accent text-accent-foreground hover:bg-accent/90 flex-1" : "flex-1"}
                onClick={() => updateField("usesOA", true)}
              >
                Yes
              </Button>
              <Button
                type="button"
                size="sm"
                variant={!metadata.usesOA ? "default" : "outline"}
                className={!metadata.usesOA ? "bg-accent text-accent-foreground hover:bg-accent/90 flex-1" : "flex-1"}
                onClick={() => updateField("usesOA", false)}
              >
                No
              </Button>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
