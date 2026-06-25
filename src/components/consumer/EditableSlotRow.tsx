import { useState, useCallback } from "react";
import { TableCell, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { HoverCard, HoverCardContent, HoverCardTrigger } from "@/components/ui/hover-card";
import { RotateCcw, AlertTriangle, Pencil, Lock, History, SkipForward } from "lucide-react";
import type { Slot96, SlotDay, SlotStatus } from "@/components/trader/types";
import type { BidUnit } from "@/contexts/BiddingEngineContext";
import { cn } from "@/lib/utils";
import { format } from "date-fns";

interface EditableSlotRowProps {
  slot: Slot96;
  day: SlotDay;
  unit: BidUnit;
  onUpdateSlot: (day: SlotDay, index: number, field: "proposed_bid_vol" | "proposed_bid_price", value: number) => void;
  onRevertToAI: (day: SlotDay, index: number) => void;
  isLocked: boolean;
  /** RTM tab: slots with index < this value are inside the 4-hr gate closure (locked) */
  rtmEarliestSlot?: number;
  /** RTM tab: block number (1–48) for this slot pair; undefined on Yesterday/Tomorrow tabs */
  blockId?: number;
}

const PENALTY_RATE_PER_MWH = 150;

// ── Row background colour based on EXECUTION STATUS, manual override, and RTM block grouping ──
function getRowClass(slot: Slot96, blockId?: number): string {
  // Manual override wins visually (amber) — unless slot is fully executed/frozen
  if (slot.is_manual_override && slot.status !== "Executed") return "bg-amber-500/10";
  // Status-based tint
  let statusClass = "";
  switch (slot.status) {
    case "Executed":
    case "Confirmed":
      statusClass = "bg-secondary/5"; break;
    case "Partially Excluded":
    case "Partially Cleared":
      statusClass = "bg-orange-500/8"; break;
    case "Excluded":
    case "Not Cleared":
    case "RTM Eligible":
      statusClass = "bg-destructive/5"; break;
  }
  // RTM block alternation: even blocks get a subtle muted tint on top for visual grouping
  if (statusClass === "" && blockId !== undefined) {
    return blockId % 2 === 0 ? "bg-muted/20" : "";
  }
  return statusClass;
}

// ── Status badge — ONLY shows DAM/RTM execution outcomes ────────────────────
function getExecutionStatusBadge(status: SlotStatus): { label: string; cls: string } | null {
  switch (status) {
    case "Executed":
    case "Confirmed":
      return {
        label: "Executed",
        cls: "border-secondary/60 text-secondary bg-secondary/10",
      };
    case "Partially Excluded":
    case "Partially Cleared":
      return {
        label: "Partially Excluded",
        cls: "border-orange-500/60 text-orange-600 bg-orange-500/10",
      };
    case "Excluded":
    case "Not Cleared":
    case "RTM Eligible":
      return {
        label: "Excluded",
        cls: "border-destructive/60 text-destructive bg-destructive/10",
      };
    default:
      // Draft / Placed / Hedged → no execution status badge
      return null;
  }
}

// ── Per-slot editability ─────────────────────────────────────────────────────
function isSlotEditable(slot: Slot96, isLocked: boolean, day: SlotDay, rtmEarliestSlot?: number): boolean {
  if (isLocked) return false;
  if (day === "yesterday") return false;
  if (slot.status === "Executed" || slot.status === "Confirmed" || slot.status === "Placed") return false;
  // RTM gate: TODAY tab locks slots within the 4-hr minimum lead-time window
  // (Today = RTM procurement for today's delivery; gate closes 4 hrs before each delivery block)
  if (day === "today" && rtmEarliestSlot !== undefined && slot.index < rtmEarliestSlot) return false;
  return true;
}

function fieldLabel(field: "proposed_bid_vol" | "proposed_bid_price"): string {
  return field === "proposed_bid_vol" ? "Traded Qty" : "Bid Price";
}

export function EditableSlotRow({ slot, day, unit, onUpdateSlot, onRevertToAI, isLocked, rtmEarliestSlot, blockId }: EditableSlotRowProps) {
  const [editingField, setEditingField] = useState<"vol" | "price" | null>(null);
  const [editValue, setEditValue] = useState("");

  const multiplier = unit === "kW" ? 1000 : 1;
  const unitLabel = unit;

  const displayLoad = +(slot.load_forecast_mw * multiplier).toFixed(unit === "kW" ? 0 : 2);
  const displayBidVol = +(slot.proposed_bid_vol * multiplier).toFixed(unit === "kW" ? 0 : 2);
  const displayCleared = slot.cleared_bid_units !== undefined
    ? +(slot.cleared_bid_units * multiplier).toFixed(unit === "kW" ? 0 : 2)
    : undefined;

  const priceDeviation = slot.proposed_bid_price - slot.ai_price_forecast;
  const isPriceLowered = slot.is_manual_override && priceDeviation < 0;
  const projectedPenalty = isPriceLowered
    ? Math.round(Math.abs(priceDeviation) * slot.proposed_bid_vol * PENALTY_RATE_PER_MWH / 100)
    : 0;

  const editable = isSlotEditable(slot, isLocked, day, rtmEarliestSlot);
  // RTM gate: TODAY tab slot is within the 4-hr minimum lead-time window (locked)
  const isRtmGateClosed = day === "today" && rtmEarliestSlot !== undefined && slot.index < rtmEarliestSlot;

  // Forecast-skip: demand already satisfied by cleared energy
  const isForecastSatisfied =
    slot.cleared_bid_units !== undefined &&
    slot.cleared_bid_units >= slot.load_forecast_mw * 0.95;

  // Edit history
  const hasHistory = (slot.slot_edit_history?.length ?? 0) > 0;
  const latestEdit = hasHistory
    ? [...(slot.slot_edit_history ?? [])].sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime())[0]
    : null;

  const handleStartEdit = useCallback(
    (field: "vol" | "price") => {
      if (!editable) return;
      setEditingField(field);
      const rawValue = field === "vol" ? slot.proposed_bid_vol : slot.proposed_bid_price;
      setEditValue(String(rawValue));
    },
    [editable, slot.proposed_bid_vol, slot.proposed_bid_price]
  );

  const handleCommit = useCallback(
    (field: "vol" | "price") => {
      const num = parseFloat(editValue);
      if (!isNaN(num) && num >= 0) {
        const rawValue = unit === "kW" && field === "vol" ? num / 1000 : num;
        const rounded = Math.round(rawValue * 100) / 100;
        const currentValue = field === "vol" ? slot.proposed_bid_vol : slot.proposed_bid_price;
        if (rounded !== currentValue) {
          onUpdateSlot(day, slot.index, field === "vol" ? "proposed_bid_vol" : "proposed_bid_price", rounded);
        }
      }
      setEditingField(null);
    },
    [editValue, unit, day, slot.index, slot.proposed_bid_vol, slot.proposed_bid_price, onUpdateSlot]
  );

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent, field: "vol" | "price") => {
      if (e.key === "Enter") handleCommit(field);
      if (e.key === "Escape") setEditingField(null);
    },
    [handleCommit]
  );

  const manualCellClass = slot.is_manual_override ? "border-l-2 border-l-amber-500/60" : "";
  const editableHint = editable && !editingField ? "cursor-pointer group/cell" : "";
  const lockedOpacity = (day === "yesterday" || slot.status === "Executed" || slot.status === "Confirmed") ? "opacity-80" : "";

  // ── Source cell (Prolt vs Manual) ────────────────────────────────────────
  const sourceBadge = slot.is_manual_override ? (
    <HoverCard openDelay={150} closeDelay={100}>
      <HoverCardTrigger asChild>
        <Badge
          className="text-xs border cursor-pointer border-amber-500/60 text-amber-600 bg-amber-500/10 hover:bg-amber-500/20 gap-1"
        >
          Manual
          {latestEdit && (
            <span className="text-[10px] text-amber-500/80 font-normal ml-0.5">
              {format(latestEdit.timestamp, "HH:mm")}
            </span>
          )}
          {hasHistory && <History className="h-2.5 w-2.5 ml-0.5" />}
        </Badge>
      </HoverCardTrigger>
      <HoverCardContent side="right" align="start" className="w-72 p-3 text-xs">
        <p className="font-semibold mb-1.5 flex items-center gap-1">
          <History className="h-3.5 w-3.5 text-amber-500" />
          Edit History — Slot {slot.index}
        </p>
        <p className="text-muted-foreground mb-2 text-[11px]">
          Manually edited
        </p>
        <div className="space-y-1">
          {[...(slot.slot_edit_history ?? [])].reverse().map((entry, idx) => (
            <div key={idx} className="grid grid-cols-[40px_1fr] gap-2 font-mono items-center">
              <span className="text-muted-foreground text-[10px]">
                {format(entry.timestamp, "HH:mm")}
              </span>
              <span className="text-foreground text-[11px]">
                {fieldLabel(entry.field)}{" "}
                <span className="text-destructive">{entry.field === "proposed_bid_vol" ? `${+(entry.prev * multiplier).toFixed(unit === "kW" ? 0 : 2)} ${unitLabel}` : `₹${entry.prev}`}</span>
                {" → "}
                <span className="text-secondary">{entry.field === "proposed_bid_vol" ? `${+(entry.next * multiplier).toFixed(unit === "kW" ? 0 : 2)} ${unitLabel}` : `₹${entry.next}`}</span>
              </span>
            </div>
          ))}
        </div>
      </HoverCardContent>
    </HoverCard>
  ) : (
    <Badge className="text-xs border border-border text-muted-foreground bg-transparent">
      Prolt
    </Badge>
  );

  // ── Execution status badge (Status column) ───────────────────────────────
  const executionBadge = getExecutionStatusBadge(slot.status);

  // ── Cleared Quantity cell (special for Partially Excluded) ───────────────
  const clearedQtyCell = (() => {
    if ((slot.status === "Partially Excluded" || slot.status === "Partially Cleared") && displayCleared !== undefined) {
      const remainingMW = +(slot.load_forecast_mw - (slot.cleared_bid_units ?? 0)).toFixed(2);
      const displayRemaining = +(remainingMW * multiplier).toFixed(unit === "kW" ? 0 : 2);
      return (
        <span className="text-[11px] leading-snug">
          <span className="text-secondary font-mono">{displayCleared} {unitLabel}</span>
          <span className="text-muted-foreground"> cleared</span>
          <br />
          <span className="text-accent font-mono">+{displayRemaining} {unitLabel}</span>
          <span className="text-muted-foreground"> RTM</span>
        </span>
      );
    }
    if (displayCleared !== undefined && slot.status !== "Draft") {
      return (
        <span>
          {displayCleared}
          <span className="text-xs ml-0.5">{unitLabel}</span>
        </span>
      );
    }
    return <span className="text-muted-foreground/30">—</span>;
  })();

  return (
    <TableRow className={cn(getRowClass(slot, blockId), lockedOpacity)}>
      {/* # */}
      <TableCell className="text-center text-xs text-muted-foreground w-10">
        {isRtmGateClosed ? (
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <span className="inline-flex items-center gap-0.5 cursor-default text-muted-foreground/40">
                  {slot.index}
                  <Lock className="h-2.5 w-2.5" />
                </span>
              </TooltipTrigger>
              <TooltipContent side="right" className="text-xs max-w-[240px]">
                <p className="font-medium">RTM gate closed</p>
                <p>Delivery within the 4-hour minimum lead time. This block cannot be edited.</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        ) : isForecastSatisfied ? (
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <span className="inline-flex items-center gap-0.5 cursor-default text-muted-foreground/50">
                  {slot.index}
                  <SkipForward className="h-2.5 w-2.5" />
                </span>
              </TooltipTrigger>
              <TooltipContent side="right" className="text-xs max-w-[220px]">
                <p className="font-medium">Bid skipped</p>
                <p>Existing cleared energy already satisfies projected demand for this slot.</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        ) : (
          <span className="font-mono text-xs text-muted-foreground">{slot.index}</span>
        )}
      </TableCell>

      {/* Block ID — RTM tab only; shows block number B1–B48 with sync tooltip */}
      <TableCell className="text-center text-xs text-muted-foreground w-12">
        {blockId !== undefined ? (
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <span className="font-mono font-medium text-xs cursor-default select-none">
                  B{blockId}
                </span>
              </TooltipTrigger>
              <TooltipContent side="right" className="text-xs max-w-[210px]">
                <p className="font-medium">RTM delivery block B{blockId}</p>
                <p className="mt-0.5">RTM bids are placed per 30-min delivery block (2 × 15-min slots). Editing this slot applies the bid to both slots in Block B{blockId}.</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        ) : (
          <span className="text-muted-foreground/30">—</span>
        )}
      </TableCell>

      {/* Delivery Period */}
      <TableCell className="font-mono text-sm whitespace-nowrap min-w-[108px]">{slot.time_window}</TableCell>

      {/* Load */}
      <TableCell className="text-right font-mono text-sm">
        {displayLoad}
        <span className="text-muted-foreground text-xs ml-0.5">{unitLabel}</span>
      </TableCell>

      {/* Prolt Price */}
      <TableCell className="text-right font-mono text-sm">
        ₹{slot.ai_price_forecast}
      </TableCell>

      {/* Source */}
      <TableCell className="text-center">
        {sourceBadge}
      </TableCell>

      {/* Traded Quantity (editable) */}
      <TableCell className={cn("text-right font-mono text-sm", manualCellClass, editableHint)}>
        {editable && editingField === "vol" ? (
          <Input
            type="number"
            value={editValue}
            onChange={(e) => setEditValue(e.target.value)}
            onBlur={() => handleCommit("vol")}
            onKeyDown={(e) => handleKeyDown(e, "vol")}
            className="h-7 w-20 text-right font-mono text-sm ml-auto"
            autoFocus
            min={0}
            step={unit === "kW" ? 100 : 0.1}
          />
        ) : (
          <span
            className={cn("inline-flex items-center gap-1", editable ? "cursor-pointer hover:underline" : "")}
            onClick={() => handleStartEdit("vol")}
          >
            {displayBidVol}
            <span className="text-muted-foreground text-xs">{unitLabel}</span>
            {editable && (
              <Pencil className="h-3 w-3 text-muted-foreground opacity-0 group-hover/cell:opacity-100 transition-opacity" />
            )}
            {!editable && day !== "yesterday" && slot.status !== "Draft" && (
              <Lock className="h-3 w-3 text-muted-foreground/40" />
            )}
          </span>
        )}
      </TableCell>

      {/* Bid Price (editable) */}
      <TableCell className={cn("text-right font-mono text-sm", manualCellClass, editableHint)}>
        {editable && editingField === "price" ? (
          <Input
            type="number"
            value={editValue}
            onChange={(e) => setEditValue(e.target.value)}
            onBlur={() => handleCommit("price")}
            onKeyDown={(e) => handleKeyDown(e, "price")}
            className="h-7 w-20 text-right font-mono text-sm ml-auto"
            autoFocus
            min={0}
            step={0.01}
          />
        ) : (
          <span
            className={cn("inline-flex items-center gap-1", editable ? "cursor-pointer hover:underline" : "")}
            onClick={() => handleStartEdit("price")}
          >
            ₹{slot.proposed_bid_price}
            {editable && (
              <Pencil className="h-3 w-3 text-muted-foreground opacity-0 group-hover/cell:opacity-100 transition-opacity" />
            )}
          </span>
        )}
        {isPriceLowered && (
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <span className="inline-flex items-center ml-1">
                  <AlertTriangle className="h-3.5 w-3.5 text-destructive" />
                </span>
              </TooltipTrigger>
              <TooltipContent side="left" className="max-w-[260px] text-xs">
                <p className="font-medium text-destructive">Cost of Deviation</p>
                <p>
                  Lowering price may result in non-clearance and a projected penalty of{" "}
                  <span className="font-bold font-mono">₹{projectedPenalty.toLocaleString("en-IN")}</span>.
                </p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        )}
      </TableCell>

      {/* Cleared Quantity */}
      <TableCell className="text-right font-mono text-sm text-muted-foreground">
        {clearedQtyCell}
      </TableCell>

      {/* Cleared Price */}
      <TableCell className="text-right font-mono text-sm text-muted-foreground">
        {slot.cleared_price !== undefined && slot.status !== "Draft" ? (
          <span>₹{slot.cleared_price}</span>
        ) : (
          <span className="text-muted-foreground/30">—</span>
        )}
      </TableCell>

      {/* Status — execution outcomes only */}
      <TableCell className="text-center">
        {executionBadge ? (
          <Badge className={cn("text-xs border", executionBadge.cls)}>
            {executionBadge.label}
          </Badge>
        ) : (
          <span className="text-muted-foreground/30 text-xs">—</span>
        )}
      </TableCell>

      {/* Revert */}
      <TableCell className="text-center">
        {slot.is_manual_override && !isLocked && day !== "yesterday" && (
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-6 w-6"
                  onClick={() => onRevertToAI(day, slot.index)}
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </Button>
              </TooltipTrigger>
              <TooltipContent side="left" className="text-xs">
                Revert to Prolt Recommendation
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        )}
      </TableCell>
    </TableRow>
  );
}
