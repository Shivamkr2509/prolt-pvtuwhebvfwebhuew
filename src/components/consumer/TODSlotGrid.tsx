import { useMemo, useState } from "react";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { Zap, Pencil, ChevronDown } from "lucide-react";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { HoverCard, HoverCardTrigger, HoverCardContent } from "@/components/ui/hover-card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { format as formatDate } from "date-fns";

interface TODBlock {
  name: string;
  label: string;
  timeRange: string;
  hours: number[]; // start hours (24h)
}

export interface SlotValue {
  slotIndex: number; // 0-95
  timeLabel: string; // "05:00-05:15"
  loadMW: number;
  todName: string;
  forecastMW?: number;
  isEdited?: boolean;
}

export interface SlotChangeEntry {
  timestamp: string;
  fromMW: number;
  toMW: number;
}

export type SlotChangeHistory = Record<number, SlotChangeEntry[]>;

interface TODSlotGridProps {
  slots: SlotValue[];
  onSlotsChange: (slots: SlotValue[]) => void;
  loadUnit: "MW" | "kW";
  slotChangeHistory?: SlotChangeHistory;
  onSlotEdited?: (slotIndex: number, fromMW: number, toMW: number) => void;
}

function getTODBlocks(): TODBlock[] {
  return [
    { name: "TOD-1", label: "TOD-1", timeRange: "05:00–11:00", hours: [5, 6, 7, 8, 9, 10] },
    { name: "TOD-2", label: "TOD-2", timeRange: "11:00–17:00", hours: [11, 12, 13, 14, 15, 16] },
    { name: "TOD-3", label: "TOD-3", timeRange: "17:00–23:00", hours: [17, 18, 19, 20, 21, 22] },
    { name: "TOD-4", label: "TOD-4", timeRange: "23:00–05:00", hours: [23, 0, 1, 2, 3, 4] },
  ];
}

function hourSlotIndex(hour: number, quarter: number): number {
  return hour * 4 + quarter;
}

function formatTime(hour: number, min: number): string {
  return `${hour.toString().padStart(2, "0")}:${min.toString().padStart(2, "0")}`;
}

function nextHour(h: number): number {
  return (h + 1) % 24;
}

export function initializeSlots(): SlotValue[] {
  const blocks = getTODBlocks();
  const slots: SlotValue[] = Array.from({ length: 96 }, (_, i) => {
    const hour = Math.floor(i / 4);
    const quarter = i % 4;
    const startMin = quarter * 15;
    const endMin = (quarter + 1) * 15;
    const timeLabel =
      endMin === 60
        ? `${formatTime(hour, startMin)}-${formatTime(nextHour(hour), 0)}`
        : `${formatTime(hour, startMin)}-${formatTime(hour, endMin)}`;

    const todName = blocks.find((b) => b.hours.includes(hour))?.name || "TOD-1";
    return { slotIndex: i, timeLabel, loadMW: 0, todName, forecastMW: undefined, isEdited: false };
  });
  return slots;
}

export { getTODBlocks };

const ACTIVE_COLOR = "#14b8a6";
const todColors: Record<string, { hex: string; bg: string; bgExpanded: string; text: string; border: string }> = {
  "TOD-1": { hex: ACTIVE_COLOR, bg: "rgba(20,184,166,0.08)", bgExpanded: "rgba(20,184,166,0.05)", text: "text-teal-500", border: "border-teal-500" },
  "TOD-2": { hex: ACTIVE_COLOR, bg: "rgba(20,184,166,0.08)", bgExpanded: "rgba(20,184,166,0.05)", text: "text-teal-500", border: "border-teal-500" },
  "TOD-3": { hex: ACTIVE_COLOR, bg: "rgba(20,184,166,0.08)", bgExpanded: "rgba(20,184,166,0.05)", text: "text-teal-500", border: "border-teal-500" },
  "TOD-4": { hex: ACTIVE_COLOR, bg: "rgba(20,184,166,0.08)", bgExpanded: "rgba(20,184,166,0.05)", text: "text-teal-500", border: "border-teal-500" },
};

function SlotChangeHoverCard({ slot, entries, loadUnit }: { slot: SlotValue; entries: SlotChangeEntry[]; loadUnit: "MW" | "kW" }) {
  const toDisplay = (mw: number) => (loadUnit === "kW" ? mw * 1000 : mw);
  const unitLabel = loadUnit;
  const sortedEntries = [...entries].reverse(); // latest first

  return (
    <div className="space-y-2">
      <div className="space-y-1">
        <p className="text-xs font-semibold text-foreground">{slot.timeLabel.replace("-", " – ")}</p>
        <div className="flex items-center justify-between text-[11px]">
          <span className="text-muted-foreground">Current Value</span>
          <span className="font-medium tabular-nums">{toDisplay(slot.loadMW).toFixed(loadUnit === "kW" ? 0 : 2)} {unitLabel}</span>
        </div>
        {slot.forecastMW !== undefined && slot.forecastMW > 0 && (
          <div className="flex items-center justify-between text-[11px]">
            <span className="text-muted-foreground">Predicted Value</span>
            <span className="font-medium tabular-nums text-amber-600">{toDisplay(slot.forecastMW).toFixed(loadUnit === "kW" ? 0 : 2)} {unitLabel}</span>
          </div>
        )}
      </div>
      <div className="border-t border-border pt-2">
        <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wide mb-1.5">Change History</p>
        <ScrollArea className="max-h-[280px]">
          <div className="space-y-1.5 pr-2">
            {sortedEntries.map((entry, i) => (
              <div key={i} className="flex items-center justify-between gap-2 rounded-md bg-muted/50 px-2 py-1.5">
                <span className="text-[10px] text-muted-foreground tabular-nums whitespace-nowrap">
                  {formatDate(new Date(entry.timestamp), "dd/MM/yyyy HH:mm")}
                </span>
                <span className="text-[11px] text-foreground tabular-nums whitespace-nowrap">
                  {toDisplay(entry.fromMW).toFixed(loadUnit === "kW" ? 0 : 2)} → {toDisplay(entry.toMW).toFixed(loadUnit === "kW" ? 0 : 2)} {unitLabel}
                </span>
              </div>
            ))}
          </div>
        </ScrollArea>
      </div>
    </div>
  );
}

export function TODSlotGrid({ slots, onSlotsChange, loadUnit, slotChangeHistory, onSlotEdited }: TODSlotGridProps) {
  const blocks = useMemo(() => getTODBlocks(), []);
  const [expandedTOD, setExpandedTOD] = useState<string>("TOD-1");

  const toDisplay = (mw: number) => (loadUnit === "kW" ? mw * 1000 : mw);
  const fromDisplay = (val: number) => (loadUnit === "kW" ? val / 1000 : val);

  const handleChange = (slotIndex: number, rawValue: string) => {
    const parsed = parseInt(rawValue, 10);
    const val = isNaN(parsed) ? 0 : Math.max(0, parsed);
    const newSlots = [...slots];
    const slot = newSlots[slotIndex];
    const prevMW = slot.loadMW;
    const newLoadMW = fromDisplay(val);
    const isEdited = slot.forecastMW !== undefined && newLoadMW !== slot.forecastMW;
    newSlots[slotIndex] = { ...slot, loadMW: newLoadMW, isEdited };
    onSlotsChange(newSlots);
    if (Math.abs(prevMW - newLoadMW) > 0.0001 && onSlotEdited) {
      onSlotEdited(slotIndex, prevMW, newLoadMW);
    }
  };

  const todTotals = useMemo(() => {
    const map: Record<string, number> = {};
    for (const b of blocks) map[b.name] = 0;
    for (const s of slots) {
      if (map[s.todName] !== undefined) map[s.todName] += s.loadMW;
    }
    return map;
  }, [slots, blocks]);

  const hourTotal = (hour: number) => {
    let sum = 0;
    for (let q = 0; q < 4; q++) {
      sum += slots[hourSlotIndex(hour, q)]?.loadMW || 0;
    }
    return sum;
  };

  const todEditedCount = useMemo(() => {
    const map: Record<string, number> = {};
    for (const b of blocks) map[b.name] = 0;
    for (const s of slots) {
      if (s.isEdited && map[s.todName] !== undefined) map[s.todName]++;
    }
    return map;
  }, [slots, blocks]);

  const toggleTOD = (name: string) => {
    setExpandedTOD(name);
  };

  return (
    <TooltipProvider>
      <div className="space-y-3">
        {/* Horizontal 4-TOD Summary Strip */}
        <div className="grid grid-cols-4 gap-2">
          {blocks.map((block) => {
            const todTotal = todTotals[block.name] || 0;
            const editedCount = todEditedCount[block.name] || 0;
            const isExpanded = expandedTOD === block.name;
            const colors = todColors[block.name];
            const hasAnyExpanded = !!expandedTOD;
            return (
              <button
                key={block.name}
                type="button"
                onClick={() => toggleTOD(block.name)}
                className={cn(
                  "relative rounded-lg border p-2.5 text-left transition-all duration-200",
                  isExpanded
                    ? "shadow-md scale-[1.02] border-l-4"
                    : "bg-card/80 hover:bg-muted/60 border-border/40",
                  !isExpanded && hasAnyExpanded && "opacity-70"
                )}
                style={isExpanded ? {
                  backgroundColor: colors.bg,
                  borderLeftColor: colors.hex,
                  borderTopColor: `${colors.hex}33`,
                  borderRightColor: `${colors.hex}33`,
                  borderBottomColor: `${colors.hex}33`,
                } : undefined}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className={cn(
                    "text-xs text-foreground transition-all",
                    isExpanded ? "font-bold" : "font-semibold"
                  )} style={isExpanded ? { color: colors.hex } : undefined}>
                    {block.label}
                  </span>
                  <ChevronDown className={cn(
                    "w-3.5 h-3.5 text-muted-foreground transition-transform duration-200",
                    isExpanded && "rotate-180"
                  )} style={isExpanded ? { color: colors.hex } : undefined} />
                </div>
                <div className="text-[10px] text-muted-foreground mb-1.5">{block.timeRange}</div>
                <div className="text-sm font-bold tabular-nums text-foreground">
                  {toDisplay(todTotal).toFixed(loadUnit === "kW" ? 0 : 2)} {loadUnit}
                </div>
                {isExpanded && (
                  <Badge
                    className="mt-1.5 text-[9px] px-1.5 py-0 border-0"
                    style={{ backgroundColor: `${colors.hex}20`, color: colors.hex }}
                  >
                    Currently Editing
                  </Badge>
                )}
                {editedCount > 0 && (
                  <Badge variant="secondary" className="absolute top-1.5 right-6 text-[9px] px-1 py-0 gap-0.5">
                    <Pencil className="w-2 h-2" />
                    {editedCount}
                  </Badge>
                )}
              </button>
            );
          })}
        </div>

        {/* Expanded TOD Section - always show the selected one */}
        {blocks.filter(b => expandedTOD === b.name).map((block) => {
          const todTotal = todTotals[block.name] || 0;
          const colors = todColors[block.name];
          return (
            <div
              key={`expanded-${block.name}`}
              className="rounded-lg border border-border/40 p-3 border-l-4 animate-fade-in"
              style={{
                backgroundColor: colors.bgExpanded,
                borderLeftColor: colors.hex,
              }}
            >
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <Zap className="w-3.5 h-3.5" style={{ color: colors.hex }} />
                  <span className="text-xs font-semibold">{block.label} ({block.timeRange})</span>
                </div>
                <Badge
                  variant="outline"
                  className="text-xs tabular-nums border-0"
                  style={{ backgroundColor: `${colors.hex}18`, color: colors.hex }}
                >
                  Subtotal: {toDisplay(todTotal).toFixed(loadUnit === "kW" ? 0 : 2)} {loadUnit}
                </Badge>
              </div>
              <div className="grid grid-cols-6 gap-1.5">
                {block.hours.map((hour) => {
                  const hTotal = hourTotal(hour);
                  const hourLabel = `${formatTime(hour, 0)}-${formatTime(nextHour(hour), 0)}`;
                  return (
                    <div
                      key={`${block.name}-${hour}`}
                      className="rounded-md border border-border bg-muted/30 p-1.5 space-y-1"
                    >
                      <div className="text-[10px] font-medium text-center text-muted-foreground border-b border-border pb-1">
                        {hourLabel}
                      </div>
                      {[0, 1, 2, 3].map((q) => {
                        const idx = hourSlotIndex(hour, q);
                        const slot = slots[idx];
                        if (!slot) return null;
                        const displayVal = toDisplay(slot.loadMW);
                        const hasForecast = slot.forecastMW !== undefined && slot.forecastMW > 0;
                        const forecastDisplay = hasForecast ? toDisplay(slot.forecastMW!) : 0;
                        const historyEntries = slotChangeHistory?.[idx];
                        const hasHistory = historyEntries && historyEntries.length > 0;

                        const slotContent = (
                          <div className="space-y-0">
                            <span className="text-[9px] text-muted-foreground leading-none">{slot.timeLabel}</span>
                            <div className="relative">
                              <Input
                                type="number"
                                min="0"
                                step="1"
                                value={displayVal || ""}
                                onChange={(e) => handleChange(idx, e.target.value)}
                                placeholder="Load"
                                className={cn(
                                  "h-6 text-[11px] px-1.5",
                                  slot.isEdited && "border-amber-500/60 bg-amber-500/5",
                                  hasHistory && "ring-1 ring-primary/30"
                                )}
                              />
                              {slot.isEdited && hasForecast && (
                                <Tooltip>
                                  <TooltipTrigger asChild>
                                    <span className="absolute right-1 top-1/2 -translate-y-1/2 text-[8px] text-amber-600 font-medium cursor-help">
                                      F:{forecastDisplay.toFixed(0)}
                                    </span>
                                  </TooltipTrigger>
                                  <TooltipContent side="top" className="text-xs">
                                    Forecast: {forecastDisplay.toFixed(loadUnit === "kW" ? 0 : 2)} {loadUnit}
                                  </TooltipContent>
                                </Tooltip>
                              )}
                            </div>
                            {slot.isEdited && !hasForecast && (
                              <div className="flex items-center gap-0.5">
                                <Pencil className="w-2 h-2 text-amber-500" />
                                <span className="text-[8px] text-amber-600">edited</span>
                              </div>
                            )}
                          </div>
                        );

                        if (hasHistory) {
                          return (
                            <HoverCard key={idx} openDelay={200} closeDelay={100}>
                              <HoverCardTrigger asChild>
                                {slotContent}
                              </HoverCardTrigger>
                              <HoverCardContent
                                side="right"
                                align="start"
                                className="w-56 rounded-xl shadow-lg p-3"
                              >
                                <SlotChangeHoverCard slot={slot} entries={historyEntries} loadUnit={loadUnit} />
                              </HoverCardContent>
                            </HoverCard>
                          );
                        }

                        return <div key={idx}>{slotContent}</div>;
                      })}
                      <div className="text-[10px] font-semibold text-center pt-0.5 border-t border-border text-foreground">
                        {toDisplay(hTotal).toFixed(loadUnit === "kW" ? 0 : 2)} {loadUnit}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </TooltipProvider>
  );
}
